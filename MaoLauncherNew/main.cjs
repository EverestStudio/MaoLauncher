const {createNewsFeed}=require('./news-feed.cjs');
const {app,BrowserWindow,ipcMain,dialog,shell,Tray,Menu,nativeImage,screen}=require('electron');
const path=require('node:path'),fs=require('node:fs/promises'),os=require('node:os');
const {pingServer}=require('./ping.cjs');
const {launchGame}=require('./game.cjs');const {searchAddons,installAddon,listInstalled,removeAddon}=require('./addons.cjs');const {autoUpdater}=require('electron-updater');
const bedrock=require('./bedrock.cjs');
let win,tray,settings={},busy=false,game=null,logs=[],updateReady=false;
const clampMemory=value=>Number.isFinite(value)?Math.min(16384,Math.max(512,Math.round(value))):4096;
const release=require('./release.json');
if(process.env.MAO_TEST_HOME)app.setPath('userData',process.env.MAO_TEST_HOME);
const dataRoot=app.getPath('userData'),settingsFile=path.join(dataRoot,'settings.json');
function event(data){if(win&&!win.isDestroyed())win.webContents.send('event',data)}
function log(text){const clean=String(text).replace(/\x1b\[[0-9;]*m/g,'');logs.push(clean);if(logs.length>600)logs.shift();event({type:'log',text:clean});fs.appendFile(path.join(dataRoot,'launcher.log'),clean+'\n').catch(()=>{})}
let saveQueue=Promise.resolve();
async function writeSettings(){await fs.mkdir(dataRoot,{recursive:true});const tmp=settingsFile+'.tmp';await fs.writeFile(tmp,JSON.stringify(settings,null,2));await fs.rename(tmp,settingsFile)}
function save(){saveQueue=saveQueue.catch(()=>{}).then(writeSettings);return saveQueue}
function show(){if(!win||win.isDestroyed())return;win.setSkipTaskbar(false);if(win.isMinimized())win.restore();win.show();win.focus()}
async function checkUpdates(){if(!release.updateUrl){event({type:'update',message:'Адрес обновлений пока не настроен'});return {configured:false}}if(!app.isPackaged)return {configured:true,message:'Проверка доступна в установленном приложении'};await autoUpdater.checkForUpdates();return {configured:true}}
function register(name,fn){ipcMain.handle(name,(e,...args)=>{if(e.sender!==win.webContents)throw Error('Недоступно');return fn(...args)})}
if(!app.requestSingleInstanceLock({readyFile:process.env.MAO_READY_FILE}))app.quit();else{
 app.on('second-instance',(_e,_argv,_cwd,data)=>{if(win)show();if(data?.readyFile)fs.writeFile(data.readyFile,JSON.stringify({version:app.getVersion()})).catch(()=>{})});
 app.whenReady().then(async()=>{
  await fs.mkdir(dataRoot,{recursive:true});try{settings=JSON.parse(await fs.readFile(settingsFile,'utf8'))}catch{}settings.gameDir=settings.gameDir||path.join(dataRoot,'minecraft');settings.memory=clampMemory(settings.memory);
 const area=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;const width=Math.min(1264,Math.floor(area.width*.94)),height=Math.min(834,Math.floor(area.height*.94));const normalBounds={x:Math.round(area.x+(area.width-width)/2),y:Math.round(area.y+(area.height-height)/2),width,height};
 win=new BrowserWindow({...normalBounds,minWidth:Math.min(820,width),minHeight:Math.min(650,height),resizable:false,maximizable:false,frame:false,backgroundColor:'#101015',icon:path.join(__dirname,'assets/icon.png'),show:false,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.webContents.setWindowOpenHandler(({url})=>{if(/^https:\/\//.test(url))shell.openExternal(url);return {action:'deny'}});win.webContents.on('will-navigate',(e)=>e.preventDefault());win.once('ready-to-show',()=>{win.setBounds(normalBounds);win.show();if(process.env.MAO_READY_FILE)fs.writeFile(process.env.MAO_READY_FILE,JSON.stringify({version:app.getVersion()})).catch(()=>{})});
 tray=new Tray(nativeImage.createFromPath(path.join(__dirname,'assets/icon.png')).resize({width:24,height:24}));tray.setToolTip('MaoLauncher');tray.setContextMenu(Menu.buildFromTemplate([{label:'Открыть MaoLauncher',click:show},{label:'Выход',click:()=>app.quit()}]));tray.on('double-click',show);tray.on('click',show);
 const getNews=createNewsFeed(dataRoot);register('get-news',()=>getNews());
 register('info',()=>({version:app.getVersion(),appVersion:app.getVersion(),settings,gameDir:settings.gameDir,totalMemory:Math.floor(os.totalmem()/1048576),updateConfigured:!!release.updateUrl}));
 register('save',async data=>{if(!data||typeof data!=='object')return;const fields=['memory','args','theme','language','minimize','snow','sidebarCollapsed','edition'];for(const k of fields)if(typeof data[k]===(k==='memory'?'number':(k==='snow'||k==='sidebarCollapsed')?'boolean':'string'))settings[k]=k==='memory'?clampMemory(data[k]):data[k];if(Array.isArray(data.profiles))settings.profiles=data.profiles.filter(p=>p&&p.type==='offline'&&/^[A-Za-z0-9_]{3,16}$/.test(p.name)).slice(0,100).map(p=>({type:'offline',name:p.name,statsId:/^[a-f0-9]{32}$/.test(p.statsId)?p.statsId:undefined}));if(data.profile===null)settings.profile=null;else if(data.profile&&data.profile.type==='offline'&&/^[A-Za-z0-9_]{3,16}$/.test(data.profile.name))settings.profile=settings.profiles?.find(p=>p.name===data.profile.name)||{type:'offline',name:data.profile.name};await save()});
 register('toggle-maximize',()=>{if(win.isMaximized()){win.unmaximize();win.setBounds(normalBounds);return false}win.maximize();return true});
 register('confirm-delete',async name=>{if(typeof name!=='string'||!/^[A-Za-z0-9_]{3,16}$/.test(name))return false;const r=await dialog.showMessageBox(win,{type:'question',title:'Удаление профиля',message:'Удалить профиль '+name+'?',detail:'Файлы игры останутся на компьютере.',buttons:['Отмена','Удалить'],defaultId:0,cancelId:0,noLink:true});return r.response===1});
 const skinModelCache=new Map();
 register('skin-model',async name=>{if(typeof name!=='string'||!/^[A-Za-z0-9_]{3,16}$/.test(name))return null;const cached=skinModelCache.get(name.toLowerCase());if(cached&&Date.now()-cached.at<300000)return cached.skin;const get=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Скин недоступен');return r};try{const p=await(await get('https://api.mojang.com/users/profiles/minecraft/'+encodeURIComponent(name))).json();if(!/^[a-f0-9]{32}$/i.test(p.id))return null;const session=await(await get('https://sessionserver.mojang.com/session/minecraft/profile/'+p.id)).json();const property=session.properties?.find(p=>p.name==='textures');if(!property)return null;const skin=JSON.parse(Buffer.from(property.value,'base64').toString()).textures?.SKIN;if(!skin)return null;const url=new URL(skin.url);if(url.hostname!=='textures.minecraft.net')return null;url.protocol='https:';const bytes=Buffer.from(await(await get(url)).arrayBuffer());if(bytes.length>2097152||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')return null;const result={url:'data:image/png;base64,'+bytes.toString('base64'),model:skin.metadata?.model==='slim'?'slim':'default'};skinModelCache.set(name.toLowerCase(),{at:Date.now(),skin:result});return result}catch{return null}});
 register('profile-stats',async id=>{if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||!settings.profiles?.some(p=>p.statsId===id))throw Error('Профиль не найден');const dir=path.join(dataRoot,'player-sessions',id);let entries=[];try{entries=await fs.readdir(dir)}catch(e){if(e.code==='ENOENT')return {launches:0,seconds:0,last:0};throw e}let launches=0,seconds=0,last=0;for(const f of entries){if(!/^[a-f0-9-]{36}\.json$/.test(f))continue;const s=JSON.parse(await fs.readFile(path.join(dir,f),'utf8'));if(!Number.isSafeInteger(s.start)||!Number.isSafeInteger(s.seconds)||s.seconds<0)continue;launches++;seconds+=s.seconds;last=Math.max(last,s.start)}return {launches,seconds,last}});
 register('skin-face',async name=>{if(typeof name!=='string'||!/^[A-Za-z0-9_]{3,16}$/.test(name))return null;const urls=[];try{const response=await fetch('https://api.mojang.com/users/profiles/minecraft/'+encodeURIComponent(name),{signal:AbortSignal.timeout(7000)});if(response.ok){const profile=await response.json();if(/^[a-f0-9]{32}$/i.test(profile.id))urls.push('https://mc-heads.net/avatar/'+profile.id+'/128')}}catch{}urls.push('https://mc-heads.net/avatar/'+encodeURIComponent(name)+'/128','https://minotar.net/helm/'+encodeURIComponent(name)+'/128.png');for(const url of urls){try{const face=await fetch(url,{signal:AbortSignal.timeout(7000)});if(!face.ok||!(face.headers.get('content-type')||'').startsWith('image/'))continue;const bytes=Buffer.from(await face.arrayBuffer());if(!bytes.length||bytes.length>1048576)continue;return 'data:image/png;base64,'+bytes.toString('base64')}catch{}}return null});
 register('minimize',()=>{if(settings.minimize==='tray'&&tray&&!tray.isDestroyed()){win.setSkipTaskbar(true);win.hide()}else{win.setSkipTaskbar(false);win.minimize()}});register('close',()=>app.quit());
 register('open-folder',async()=>{await fs.mkdir(settings.gameDir,{recursive:true});const err=await shell.openPath(settings.gameDir);if(err)throw Error(err)});register('open-map',async()=>{await shell.openExternal('http://135.181.126.154:25602/')});
 register('bedrock-status',()=>bedrock.status());
 register('bedrock-install',async()=>{if(busy||game)throw Error('Дождись завершения игры или загрузки');busy=true;try{return await bedrock.install(d=>event({type:'bedrock-progress',...d}))}finally{busy=false}});
 register('bedrock-launch',async()=>{if(game)throw Error('Игра уже запущена');return bedrock.launch(d=>event({type:'bedrock-progress',...d}))});
 register('bedrock-store',()=>bedrock.openStore());
 register('choose-folder',async()=>{if(busy||game)throw Error('Дождись завершения игры или загрузки');const result=await dialog.showOpenDialog(win,{title:'Папка Minecraft',defaultPath:settings.gameDir,properties:['openDirectory','createDirectory']});if(!result.canceled){if(busy||game)throw Error('Дождись завершения игры или загрузки');settings.gameDir=result.filePaths[0];await save()}return settings.gameDir});
 register('ping',async()=>{try{return await pingServer()}catch(e){return {online:false,ms:null,players:null,max:null,error:e.message}}});
 register('logs',()=>logs.join('\n'));register('list-addons',()=>listInstalled(settings.gameDir));register('remove-addon',async(type,id)=>{if(busy||game)throw Error('Сначала закрой игру или дождись загрузки');busy=true;try{return await removeAddon(settings.gameDir,type,id)}finally{busy=false}});register('search-addons',async(type,query,page)=>searchAddons(type,query,page));
 require('./schematics.cjs').connect({ipcMain,win,dialog,shell,getRoot:()=>settings.gameDir,run:async fn=>{
  if(busy)throw Error('Дождись завершения другой задачи');
  busy=true;try{return await fn()}finally{busy=false}
 }});
 register('install-addon',async(type,projectId)=>{
  if(busy)throw Error('Дождись завершения запуска игры или другой загрузки');
  busy=true;
  try{
   const result=await installAddon(settings.gameDir,type,projectId,data=>event({type:'addon-progress',...data}));
   if(type==='mod'&&game){
    const en=settings.language==='en';
    dialog.showMessageBox(win,{type:'info',title:en?'Mod installed':'Мод установлен',message:en?'Restart Minecraft to load the new mod.':'Перезапусти Minecraft, чтобы новый мод заработал.'}).catch(e=>log(e.message));
   }
   return result;
  }finally{busy=false}
 });
 register('launch',async()=>{if(busy||game)throw Error('Игра уже запускается или работает');const profile=settings.profile;if(!profile||profile.type!=='offline')throw Error('Сначала создай офлайн-профиль');busy=true;try{game=await launchGame({root:settings.gameDir,dataRoot,statsId:profile.statsId,name:profile.name,memory:clampMemory(settings.memory),args:String(settings.args||'')},data=>event({type:'progress',...data}),log,()=>{game=null;event({type:'game-exit'})});event({type:'game-start'});return {started:true}}catch(e){log('Ошибка запуска: '+e.message);event({type:'launch-error',message:e.message});throw e}finally{busy=false}});
 register('check-updates',checkUpdates);register('install-update',()=>{if(!updateReady||busy||game)throw Error('Обновление пока недоступно или игра запущена');autoUpdater.quitAndInstall(false,true)});
 autoUpdater.autoDownload=true;autoUpdater.autoInstallOnAppQuit=false;
 if(release.updateUrl){if(!/^https:\/\//.test(release.updateUrl))throw Error('Update URL must use HTTPS');autoUpdater.setFeedURL({provider:'generic',url:release.updateUrl});}
 autoUpdater.on('checking-for-update',()=>event({type:'update',message:'Проверка обновлений…'}));autoUpdater.on('update-not-available',()=>event({type:'update',message:'Установлена последняя версия'}));autoUpdater.on('download-progress',p=>event({type:'update',message:`Обновление лаунчера: ${Math.floor(p.percent)}%`}));autoUpdater.on('update-downloaded',()=>{updateReady=true;event({type:'update',ready:true,message:'Обновление загружено. Можно перезапустить лаунчер.'})});autoUpdater.on('error',e=>{log('Обновление: '+e.message);event({type:'update',message:'Не удалось проверить обновления'})});
// Aggregate open launchers only. New anonymous session on every start.
if (app.isPackaged && !process.env.MAO_DISABLE_PRESENCE) {
 const session=require('node:crypto').randomBytes(16).toString('hex');
 const pulse=()=>fetch('https://maopickme.ru/mao-presence.php',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({session}),signal:AbortSignal.timeout(6000)}).then(r=>r.body?.cancel()).catch(()=>{});
 pulse();const timer=setInterval(pulse,45000);timer.unref();app.once('before-quit',()=>clearInterval(timer));
}
 await win.loadFile(path.join(__dirname,'ui/index.html'));log('MaoLauncher '+app.getVersion());if(release.updateUrl)checkUpdates().catch(e=>log(e.message));
 }).catch(e=>{dialog.showErrorBox('MaoLauncher',e.message);app.quit()});
 app.on('window-all-closed',()=>app.quit());app.on('before-quit',()=>tray?.destroy());
}
