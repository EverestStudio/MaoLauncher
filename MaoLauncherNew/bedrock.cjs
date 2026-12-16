// Bedrock Edition integration for MaoLauncher.
// Bedrock is distributed through the Microsoft Store, so the launcher installs,
// updates and launches the official package instead of loose files.
// Made with SteelRework — steelrework.com
const {spawn}=require('node:child_process');
const fs=require('node:fs/promises');
const path=require('node:path');

// "Minecraft for Windows" — the Bedrock package. ProductId in the Store.
const PRODUCT_ID='9NBLGGH2JHXJ';
const STORE_URL='ms-windows-store://pdp/?ProductId='+PRODUCT_ID;
const STORE_WEB='https://apps.microsoft.com/detail/'+PRODUCT_ID;
const BEDROCK_APPID='Microsoft.MinecraftUWP_8wekyb3d8bbwe!App';
const PACKAGE_FAMILY='Microsoft.MinecraftUWP_8wekyb3d8bbwe';

function runPowerShell(script){
 return new Promise((resolve,reject)=>{
  if(process.platform!=='win32')return reject(Error('Bedrock доступен только на Windows'));
  const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command',script],{windowsHide:true});
  let out='',err='';
  child.stdout.on('data',b=>out+=b.toString());
  child.stderr.on('data',b=>err+=b.toString());
  child.on('error',reject);
  child.on('exit',code=>code===0?resolve(out):reject(Error(err.trim()||('PowerShell код '+code))));
 });
}

// Detect the installed Bedrock package and its version.
async function detect(){
 if(process.platform!=='win32')return {installed:false,version:null};
 try{
  const out=await runPowerShell("$p=Get-AppxPackage -Name 'Microsoft.MinecraftUWP'; if($p){$p.Version.ToString()}else{''}");
  const v=(out||'').trim().split(/\r?\n/).pop().trim();
  if(/^\d+(\.\d+){1,3}$/.test(v))return {installed:true,version:v};
 }catch{}
 // Fallback: the package data folder exists even when PowerShell is restricted.
 try{
  const local=path.join(process.env.LOCALAPPDATA||'', 'Packages', PACKAGE_FAMILY);
  await fs.access(local);
  return {installed:true,version:null};
 }catch{}
 return {installed:false,version:null};
}

async function status(){
 if(process.platform!=='win32'){
  return {supported:false,installed:false,version:null,productId:PRODUCT_ID,storeUrl:STORE_WEB,reason:'Bedrock доступен только в Windows'};
 }
 const found=await detect();
 return {supported:true,installed:found.installed,version:found.version,productId:PRODUCT_ID,storeUrl:STORE_WEB};
}

// Install or update Bedrock through the Store. winget handles it silently;
// if winget is unavailable, the Store page opens for a one-click finish.
async function install(emit){
 const report=data=>{try{emit&&emit(data)}catch{}};
 if(process.platform!=='win32')throw Error('Bedrock доступен только в Windows');
 report({stage:'Проверка Microsoft Store',percent:5});
 try{
  report({stage:'Установка Minecraft Bedrock через Microsoft Store',percent:20});
  await new Promise((resolve,reject)=>{
   const child=spawn('winget',['install','--id',PRODUCT_ID,'--source','msstore','--accept-package-agreements','--accept-source-agreements','--disable-interactivity'],{windowsHide:true});
   let out='',err='';
   child.stdout.on('data',b=>out+=b.toString());
   child.stderr.on('data',b=>err+=b.toString());
   child.on('error',reject);
   child.on('exit',code=>code===0?resolve():reject(Error((err||out).trim().split(/\r?\n/).slice(-3).join(' ')||('winget код '+code))));
  });
  report({stage:'Bedrock установлен',percent:100});
  return {installed:true,method:'winget'};
 }catch(e){
  report({stage:'Открываю Microsoft Store',percent:60});
  await openStore();
  report({stage:'Заверши установку Bedrock в Microsoft Store',percent:100});
  return {installed:false,method:'store',opened:true,error:e.message};
 }
}

async function openStore(){
 if(process.platform!=='win32')throw Error('Bedrock доступен только в Windows');
 await new Promise((resolve,reject)=>{
  const child=spawn('cmd.exe',['/c','start','',STORE_URL],{windowsHide:true,detached:true});
  child.on('error',reject);
  child.on('spawn',()=>{child.unref();resolve()});
 });
}

// Launch Bedrock via its app entry. If it is absent, point the user to the Store.
async function launch(emit){
 if(process.platform!=='win32')throw Error('Bedrock доступен только в Windows');
 const found=await detect();
 if(!found.installed){
  emit&&emit({stage:'Bedrock не найден — открываю Microsoft Store',percent:50});
  await openStore();
  throw Error('Сначала установи Minecraft Bedrock из Microsoft Store');
 }
 emit&&emit({stage:'Запуск Minecraft Bedrock',percent:100});
 await new Promise((resolve,reject)=>{
  const child=spawn('explorer.exe',['shell:appsFolder\\'+BEDROCK_APPID],{windowsHide:true,detached:true});
  child.on('error',reject);
  child.on('spawn',()=>{child.unref();resolve()});
 });
 return {started:true,version:found.version};
}

module.exports={status,install,launch,openStore,PRODUCT_ID,BEDROCK_APPID,STORE_WEB};
