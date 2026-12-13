const fs=require('node:fs/promises'),path=require('node:path');
const {COPYFILE_EXCL}=require('node:fs').constants;
const {randomUUID,createHash}=require('node:crypto');
const {gunzip}=require('node:zlib');
const {promisify}=require('node:util');
const unzip=promisify(gunzip), MAX=16*1024*1024, SOURCE='https://github.com/Leroymilo/Litematicas';
const RAW='https://raw.githubusercontent.com/Leroymilo/Litematicas/c3dded074dc010d4d5ea7ba166323b74ebb176c7/redstone/';
const catalogue=[
 ['smelter','Автоматическая плавильня','Компактная плавильня с равномерной подачей топлива и предметов.','Smelter_V2.litematic','32ad9fe7ce61228f54e7b29ec58a7a225f9f1b8c137428c81e08f1524de92c28'],
 ['stairs','Скрытая лестница','Лестница шириной два блока, которая прячется в полу.','hidden_staircase.litematic','c0591a16fc44ada69f9ac4cff55606c5d6321591e424a8d8a222d68f01a851b7'],
 ['redcoder','Редстоун-декодер','Тиражируемый модуль декодера сигнала шириной два блока.','2w_ABtileable_redcoder.litematic','b862e3da3a0ec4b360ec324a6a658d46822e25106b90f1f4d99fdfcd431e71a7'],
].map(([id,title,description,filename,sha256])=>({id,title,description,filename,sha256}));
const hosts=new Set(['raw.githubusercontent.com','www.minecraft-schematics.com','minecraft-schematics.com','litematica.schematica.net']);
function safeName(name){
 if(typeof name!=='string'||name.length>140||!/\.litematic$/i.test(name)||/[<>:"/\\|?*\x00-\x1f]/.test(name)||/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\s|\.)/i.test(name)||!name.slice(0,-10).trim())throw Error('Нужно корректное имя файла с расширением .litematic.');
 return name;
}
function parseLink(value){
 let url,name;
 try{if(typeof value!=='string'||value.length>2048)throw Error();url=new URL(value.trim()); name=decodeURIComponent(url.pathname.split('/').pop());}catch{throw Error('Вставь прямую HTTPS-ссылку на файл .litematic.');}
 if(url.protocol!=='https:'||url.port||url.username||url.password||!hosts.has(url.hostname))throw Error('Поддерживаются прямые ссылки Minecraft Schematics, litematica.schematica.net и raw.githubusercontent.com. Из других источников импортируй скачанный файл.');
 return {url,filename:safeName(name)};
}
async function schemeFolder(root,create=false){
 const dir=path.join(root,'schematics');if(create)await fs.mkdir(dir,{recursive:true});
 const stat=await fs.lstat(dir).catch(e=>{if(!create&&e.code==='ENOENT')return null;throw e});
 if(!stat)return null;
 if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Папка schematics должна быть обычной директорией, а не ссылкой.');
 return dir;
}
async function list(root){
 const dir=await schemeFolder(root);if(!dir)return [];
 return (await fs.readdir(dir,{withFileTypes:true})).filter(e=>e.isFile()&&/\.litematic$/i.test(e.name)).map(e=>e.name).sort((a,b)=>a.localeCompare(b));
}
async function download(url){
 const res=await fetch(url,{signal:AbortSignal.timeout(45000),redirect:'error',credentials:'omit'}).catch(()=>{throw Error('Источник недоступен или перенаправляет запрос. Скачай файл в браузере и импортируй его.');});
 if(!res.ok||!res.body){await res.body?.cancel();throw Error(`Источник не выдал файл (HTTP ${res.status}). Попробуй импорт файла.`);}
 if(Number(res.headers.get('content-length'))>MAX){await res.body.cancel();throw Error('Схема больше 16 МБ.');}
 const reader=res.body.getReader(),chunks=[];let size=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;if((size+=value.length)>MAX)throw Error('Схема больше 16 МБ.');chunks.push(value);}}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 return Buffer.concat(chunks,size);
}
async function readLocal(file){
 const fd=await fs.open(file,'r');
 try{const stat=await fd.stat();if(!stat.isFile()||stat.size>MAX)throw Error('Выбери обычный файл .litematic размером до 16 МБ.');const bytes=Buffer.alloc(stat.size+1);let size=0;while(size<bytes.length){const {bytesRead}=await fd.read(bytes,size,bytes.length-size,null);if(!bytesRead)break;size+=bytesRead;}if(size!==stat.size)throw Error('Файл изменился во время чтения. Повтори импорт.');return bytes.subarray(0,size);}
 finally{await fd.close();}
}
async function save(root,filename,bytes){
 safeName(filename);if(bytes.length>MAX)throw Error('Схема больше 16 МБ.');
 const nbt=await unzip(bytes,{maxOutputLength:64*1024*1024}).catch(()=>null);
 if(!nbt||nbt[0]!==10||nbt[nbt.length-1]!==0||!nbt.includes(Buffer.from('\x0a\x00\x07Regions')))throw Error('Файл не похож на схему Litematica. Нужен .litematic, а не ZIP, .schem или HTML-страница.');
 const dir=await schemeFolder(root,true), tmp=path.join(dir,'.mao-schematic-'+randomUUID()+'.tmp');
 try{
  await fs.writeFile(tmp,bytes,{flag:'wx'});
  for(let n=0;n<100;n++){
   const name=n?filename.slice(0,-10)+` (${n+1}).litematic`:filename;
   const target=path.join(dir,name);
   try{
    await fs.link(tmp,target).catch(error=>{
     if(!['ENOTSUP','EOPNOTSUPP','ENOSYS','EPERM','EXDEV'].includes(error.code))throw error;
     return fs.copyFile(tmp,target,COPYFILE_EXCL); // External FAT/exFAT volumes lack hard links.
    });return name;
   }catch(e){if(e.code!=='EEXIST')throw e;}
  }
  throw Error('Слишком много файлов с таким именем.');
 }finally{await fs.unlink(tmp).catch(()=>{});}
}
async function install(root,id){
 const entry=catalogue.find(item=>item.id===id);if(!entry)throw Error('Схема не найдена в каталоге.');
 const bytes=await download(RAW+entry.filename);
 if(createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error('Контрольная сумма схемы не совпала.');
 return save(root,entry.filename,bytes);
}
function connect({ipcMain,win,getRoot,run,dialog,shell}){
 function handle(name,fn){ipcMain.handle('schematics:'+name,(e,...args)=>{
  if(e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('Недоступно');
  return fn(getRoot(),...args);
 });}
 handle('list',async root=>({catalogue:catalogue.map(({id,title,description,filename})=>({id,title,description,filename,author:'Leroymilo',source:SOURCE})),files:await list(root)}));
 handle('install',(root,id)=>run(()=>install(root,id)));
 handle('download',(root,value)=>run(async()=>{const {url,filename}=parseLink(value);return save(root,filename,await download(url));}));
 handle('import',root=>run(async()=>{
  const {canceled,filePaths}=await dialog.showOpenDialog(win,{title:'Импорт схемы Litematica',properties:['openFile'],filters:[{name:'Схемы Litematica',extensions:['litematic']}]});
  if(canceled||!filePaths[0])return null;
  const filename=safeName(path.basename(filePaths[0]));return save(root,filename,await readLocal(filePaths[0]));
 }));
 handle('open-folder',async root=>{const error=await shell.openPath(await schemeFolder(root,true));if(error)throw Error(error);});
}
module.exports={connect,list,save,install,parseLink};
