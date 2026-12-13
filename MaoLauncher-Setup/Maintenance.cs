using System.Diagnostics;
using System.Text.Json;
using Microsoft.Win32;

namespace MaoLauncher.Setup;

internal static class Maintenance
{
    private const string Caption = "MaoLauncher";
    private const string SetupFile = "MaoLauncher-Setup.exe";
    private const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\MaoLauncher.MaoPickMe";
    private const string TempPrefix = "MaoLauncher-Uninstall-";
    private static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    private static readonly string Roaming = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
    private static readonly string Install = Path.Combine(Local, "Programs", "MaoLauncher");
    private static readonly string Setup = Path.Combine(Local, "Programs", "MaoLauncherSetup");
    private static readonly string Data = Path.Combine(Roaming, "MaoLauncher");
    private static readonly string SetupData = Path.Combine(Local, "MaoLauncherSetup");

    [STAThread]
    private static int Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        var remove = args.Contains("--uninstall", StringComparer.OrdinalIgnoreCase);
        var worker = remove && args.Contains("--uninstall-worker", StringComparer.OrdinalIgnoreCase);
        using var mutex = new Mutex(false, @"Local\MaoLauncher.Setup.Maintenance");
        bool acquired;
        try { acquired = mutex.WaitOne(worker ? TimeSpan.FromSeconds(20) : TimeSpan.Zero); }
        catch (AbandonedMutexException) { acquired = true; }
        if (!acquired)
        {
            Inform("Закрой другое окно установщика MaoLauncher и попробуй ещё раз.");
            if (worker) TryCleanWorker();
            return 1;
        }
        try
        {
            if (remove) return Uninstall();
            Application.Run(new SetupForm());
            RegisterInstalledApp();
            return 0;
        }
        catch (Exception error)
        {
            MessageBox.Show(error.Message, Caption, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
        finally
        {
            mutex.ReleaseMutex();
            if (worker) TryCleanWorker();
        }
    }

    private static void RegisterInstalledApp()
    {
        var setupExe = Path.Combine(Setup, SetupFile);
        var launcherExe = Path.Combine(Install, "MaoLauncher.exe");
        if (!File.Exists(setupExe) || !File.Exists(launcherExe)) return;
        using var key = Registry.CurrentUser.CreateSubKey(UninstallKey);
        key.SetValue("DisplayName", Caption);
        key.SetValue("Publisher", "MaoPickMe");
        key.SetValue("InstallLocation", Install);
        key.SetValue("DisplayIcon", launcherExe);
        key.SetValue("UninstallString", $"\"{setupExe}\" --uninstall");
        key.SetValue("NoModify", 1, RegistryValueKind.DWord);
        key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
        var version = Path.Combine(Install, "launcher.version");
        if (File.Exists(version)) key.SetValue("DisplayVersion", File.ReadAllText(version).Trim());
    }

    private static int Uninstall()
    {
        if (!Path.IsPathFullyQualified(Local) || !Path.IsPathFullyQualified(Roaming))
            throw new IOException("Windows не вернула пути к данным пользователя. Удаление остановлено.");
        var roots = new[] { Install, Install + ".old", Data, SetupData, Setup };
        var executable = Environment.ProcessPath ?? throw new InvalidOperationException("Не найден файл установщика.");
        if (roots.Any(root => IsWithin(executable, root)))
        {
            var temp = Directory.CreateTempSubdirectory(TempPrefix);
            var worker = Path.Combine(temp.FullName, SetupFile);
            File.Copy(executable, worker);
            // The new process waits until this copy of Setup exits and releases its files.
            using var process = Process.Start(new ProcessStartInfo(worker)
            {
                UseShellExecute = false,
                WorkingDirectory = temp.FullName,
                ArgumentList = { "--uninstall", "--uninstall-worker" }
            }) ?? throw new IOException("Не удалось запустить удаление.");
            return 0;
        }

        foreach (var root in roots) RejectLinks(root);
        var game = ReadGameFolder(out var notice);
        var targets = (game is null ? roots : new[] { game }.Concat(roots)).Where(Directory.Exists).ToArray();
        if (targets.Any(root => IsWithin(executable, root)))
            throw new IOException("Перемести установщик за пределы игровой папки и запусти удаление снова.");
        EnsureNotRunning();
        if (targets.Length != 0 && MessageBox.Show(
            "Будут безвозвратно удалены MaoLauncher, файлы игры, миры, моды и настройки в указанных папках:\n\n" +
            string.Join("\n", targets) + (notice is null ? "" : "\n\n" + notice) + "\n\nПродолжить?",
            Caption + " — полное удаление", MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) != DialogResult.Yes)
            return 0;
        EnsureNotRunning();
        foreach (var root in targets)
        {
            try { RejectLinks(root); if (Directory.Exists(root)) DeleteTree(root); }
            catch (Exception error) when (error is IOException or UnauthorizedAccessException)
            {
                throw new IOException($"Не удалось полностью удалить:\n{root}\n\nЗакрой Minecraft и MaoLauncher и повтори удаление.\n{error.Message}");
            }
        }
        RemoveDesktopShortcut();
        Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, throwOnMissingSubKey: false);
        Inform(notice is null ? "MaoLauncher и его игровые данные удалены." : "MaoLauncher удалён. Пользовательская папка игры оставлена без изменений.");
        return 0;
    }

    private static string? ReadGameFolder(out string? notice)
    {
        notice = null;
        var file = Path.Combine(Data, "settings.json");
        if (!File.Exists(file)) return null;
        string? configured;
        try
        {
            RejectLinks(file);
            using var json = JsonDocument.Parse(File.ReadAllText(file));
            configured = json.RootElement.TryGetProperty("gameDir", out var value) ? value.GetString() : null;
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException or JsonException or InvalidOperationException)
        {
            notice = "Не удалось прочитать настройки. Папки игры вне профиля MaoLauncher не будут удалены.";
            return null;
        }
        if (string.IsNullOrWhiteSpace(configured)) return null;
        try
        {
            // Never treat a relative, network or device path as a game directory.
            if (!Path.IsPathFullyQualified(configured) || configured.StartsWith(@"\\", StringComparison.Ordinal))
                throw new IOException();
            var folder = Path.TrimEndingDirectorySeparator(Path.GetFullPath(configured));
            if (IsWithin(folder, Data)) return null;
            RejectLinks(folder);
            if (!Directory.Exists(folder)) return null;
            var sharedMinecraft = Path.Combine(Roaming, ".minecraft");
            var systemPaths = new[] { sharedMinecraft,
                Environment.GetFolderPath(Environment.SpecialFolder.Windows),
                Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86) };
            var protectedPaths = new[] { Local, Roaming, Install, Setup, SetupData,
                Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
                Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
                Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments) }.Concat(systemPaths);
            if (protectedPaths.Any(p => p.Length > 0 && IsWithin(p, folder)) ||
                new[] { Install, Install + ".old", Setup, SetupData }.Any(p => IsWithin(folder, p)) ||
                systemPaths.Any(p => p.Length > 0 && IsWithin(folder, p)) ||
                new DriveInfo(Path.GetPathRoot(folder)!).DriveType != DriveType.Fixed)
                throw new IOException();
            var marker = Path.Combine(folder, ".mao-managed-mods.json");
            RejectLinks(marker);
            if (!File.Exists(marker)) throw new IOException();
            using var manifest = JsonDocument.Parse(File.ReadAllText(marker));
            if (!manifest.RootElement.TryGetProperty("files", out var files) || files.ValueKind != JsonValueKind.Array || files.GetArrayLength() == 0)
                throw new IOException();
            // A launcher marker alone is not enough: for example, a user might have
            // pointed the game at Downloads. Unknown top-level items make us keep it.
            var gameNames = new HashSet<string>(
                "assets config crash-reports data debug downloads libraries logs mods resourcepacks saves screenshots shaderpacks versions .fabric .iris .mao-addons.json .mao-managed-mods.json .mao-mod-backups .mao-mod-backup mod-backups options.txt optionsof.txt optionsshaders.txt servers.dat servers.dat_old usercache.json usernamecache.json command_history.txt realms_persistence.json hs_err_pid.log journeyMap journeymap XaeroWaypoints XaeroWorldMap litematica schematics replay_recordings resourcepacks_cache server-resource-packs".Split(' '),
                StringComparer.OrdinalIgnoreCase);
            if (!Directory.Exists(Path.Combine(folder, "versions")) ||
                Directory.EnumerateFileSystemEntries(folder).Any(entry => !gameNames.Contains(Path.GetFileName(entry))))
                throw new IOException();
            return folder;
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException or ArgumentException or NotSupportedException or JsonException or InvalidOperationException)
        {
            notice = "Эта папка не подтверждена как отдельная установка MaoLauncher и будет сохранена:\n" + configured;
            return null;
        }
    }

    private static bool IsWithin(string path, string root)
    {
        root = Path.TrimEndingDirectorySeparator(Path.GetFullPath(root));
        path = Path.TrimEndingDirectorySeparator(Path.GetFullPath(path));
        return string.Equals(path, root, StringComparison.OrdinalIgnoreCase) ||
            path.StartsWith(Path.EndsInDirectorySeparator(root) ? root : root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);
    }

    private static void RejectLinks(string path)
    {
        for (string? parent = path; parent is not null; parent = Path.GetDirectoryName(parent))
        {
            FileAttributes attributes;
            try { attributes = File.GetAttributes(parent); }
            catch (Exception error) when (error is FileNotFoundException or DirectoryNotFoundException) { continue; }
            if ((attributes & FileAttributes.ReparsePoint) != 0)
                throw new IOException("Удаление остановлено: обнаружена ссылка или перенаправление папки: " + parent);
        }
    }

    private static void DeleteTree(string path)
    {
        foreach (var entry in Directory.EnumerateFileSystemEntries(path))
        {
            var attributes = File.GetAttributes(entry);
            var directory = (attributes & FileAttributes.Directory) != 0;
            if ((attributes & FileAttributes.ReparsePoint) != 0)
            {
                if (directory) Directory.Delete(entry); else File.Delete(entry);
                continue;
            }
            if (directory) DeleteTree(entry);
            else
            {
                if ((attributes & FileAttributes.ReadOnly) != 0)
                    File.SetAttributes(entry, attributes & ~FileAttributes.ReadOnly);
                File.Delete(entry);
            }
        }
        Directory.Delete(path);
    }

    private static void EnsureNotRunning()
    {
        foreach (var name in new[] { "MaoLauncher", "java", "javaw" })
        foreach (var process in Process.GetProcessesByName(name))
        using (process)
        {
            string? executable;
            try { executable = process.MainModule?.FileName; }
            catch (System.ComponentModel.Win32Exception) { executable = null; }
            catch (InvalidOperationException) { continue; }
            if ((name == "MaoLauncher" && executable is null) ||
                (executable is not null && (IsWithin(executable, Install) || IsWithin(executable, Install + ".old") ||
                    IsWithin(executable, Path.Combine(Data, "runtime")))))
                throw new IOException("Сначала закрой Minecraft и MaoLauncher (в том числе в трее), затем повтори удаление.");
        }
    }

    private static void RemoveDesktopShortcut()
    {
        var file = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "MaoLauncher.lnk");
        if (!File.Exists(file)) return;
        var shellType = Type.GetTypeFromProgID("WScript.Shell");
        if (shellType is null) return;
        dynamic shell = Activator.CreateInstance(shellType)!;
        string target = shell.CreateShortcut(file).TargetPath;
        if (string.Equals(target, Path.Combine(Setup, SetupFile), StringComparison.OrdinalIgnoreCase) ||
            string.Equals(target, Path.Combine(Install, "MaoLauncher.exe"), StringComparison.OrdinalIgnoreCase))
            File.Delete(file);
    }

    private static void TryCleanWorker()
    {
        try
        {
            var worker = Environment.ProcessPath;
            var temp = worker is null ? null : Path.GetDirectoryName(worker);
            if (temp is null || !string.Equals(Path.GetDirectoryName(temp), Path.TrimEndingDirectorySeparator(Path.GetTempPath()), StringComparison.OrdinalIgnoreCase) ||
                !Path.GetFileName(temp).StartsWith(TempPrefix, StringComparison.Ordinal) ||
                !string.Equals(Path.GetFileName(worker), SetupFile, StringComparison.OrdinalIgnoreCase)) return;
            var powershell = Path.Combine(Environment.SystemDirectory, "WindowsPowerShell", "v1.0", "powershell.exe");
            var start = new ProcessStartInfo(powershell)
            {
                UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = Environment.SystemDirectory,
                ArgumentList = { "-NoProfile", "-NonInteractive", "-Command",
                    "Wait-Process -Id ([int]$env:MAO_WORKER_PID) -Timeout 20 -ErrorAction SilentlyContinue; [IO.File]::Delete($env:MAO_WORKER_EXE); [IO.Directory]::Delete([IO.Path]::GetDirectoryName($env:MAO_WORKER_EXE))" }
            };
            start.Environment["MAO_WORKER_PID"] = Environment.ProcessId.ToString();
            start.Environment["MAO_WORKER_EXE"] = worker;
            using var cleanup = Process.Start(start);
        }
        catch { /* A leftover temporary worker is safe to clean up later. */ }
    }

    private static void Inform(string message) => MessageBox.Show(message, Caption, MessageBoxButtons.OK, MessageBoxIcon.Information);
}
