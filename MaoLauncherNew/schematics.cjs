// Litematica schematic catalogue for MaoLauncher.
// Packaged catalogue; files are fetched from the public GitHub mirror and
// verified by SHA-256 before they are saved into the game's schematics folder.
// Made with SteelRework — steelrework.com
const fs=require('node:fs/promises'),path=require('node:path');
const {COPYFILE_EXCL}=require('node:fs').constants;
const {randomUUID,createHash}=require('node:crypto');
const {gunzip}=require('node:zlib');
const {promisify}=require('node:util');
const unzip=promisify(gunzip),MAX=16*1024*1024;
const SOURCE="https://github.com/IfNullThenVoid/minecraft-litematica-schematics";
const RAW="https://raw.githubusercontent.com/IfNullThenVoid/minecraft-litematica-schematics/10451e867c0cf552f9ae3860f99358d16321e6d3/";
const catalogue=[{"id":"kiosk","title":"Киоск","description":"Небольшой уличный киоск с прилавком.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"kiosk.litematic","sha256":"70b33a527fc547933df8e3ec60da6756605d4daecb808913920db15818b7f205","size":857},{"id":"small-hut-1","title":"Небольшая хижина","description":"Компактный домик для выживания.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"small-hut-1.litematic","sha256":"413a9ead1677db12882970633e9ad2cbc97cefb395f05e22dadf1ff720552294","size":1118},{"id":"gazebo-and-bed","title":"Беседка со спальней","description":"Открытая беседка с кроватью для отдыха.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"gazebo-and-bed.litematic","sha256":"e03b58760570b13b1fd595eaeac8e8860526258348f23d35cd0081acd479670f","size":1023},{"id":"marble-gazebo","title":"Мраморная беседка","description":"Нарядная беседка из кварца и камня.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"marble-gazebo.litematic","sha256":"a70be0c97237f43e700c8056172602aa9120c2521d9a60ec797ba6be0c128083","size":1781},{"id":"four-kiosk-building","title":"Здание из четырёх киосков","description":"Торговое здание из соединённых киосков.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"four-kiosk-building.litematic","sha256":"ec67e2f000647a6b48ecf3305d25cd23931fae7ac6e1dbfa8fd1ccbad13d5ca8","size":4527},{"id":"japanese-lighthouse","title":"Японский маяк","description":"Маяк в японском стиле с тёплой подсветкой.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"japanese-lighthouse.litematic","sha256":"d644807db40df541e3c7f62b70238662135fbb50d75a480de07e027745185763","size":2875},{"id":"japanese-house-boat-large","title":"Японский дом-лодка","description":"Большой дом в японском стиле в форме лодки.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"japanese-house-boat-large.litematic","sha256":"c3f203b451870a489f3d2cfb0385673a12f6902d8f85fe8b737d3d70642f2bf2","size":3506},{"id":"japanese-house-boat-small","title":"Японский дом-лодка (малый)","description":"Малый дом в японском стиле в форме лодки.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"japanese-house-boat-small.litematic","sha256":"8ff476d0077ea254db0e3d5cd0031dd5b24b01917ec5a2caad6fda0547ad4e3c","size":1989},{"id":"haunted-house","title":"Дом с привидениями","description":"Жуткий домик для хэллоуинской атмосферы.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"haunted-house.litematic","sha256":"bebb3f6574655e0ab1a3a303e5994c3241961a9111d5cdca760803a2e5b2a0c0","size":1483},{"id":"taco-bell","title":"Тако Белл","description":"Забавная постройка фастфуда.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"taco-bell.litematic","sha256":"fdb7835058b3e7bcf8b39f1be15cd7d603e6f9676f5d912ec5fc06f09f1ab480","size":4501},{"id":"castle-wall-01","title":"Стена замка","description":"Зубчатая крепостная стена.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"castle-wall-01.litematic","sha256":"dfd847e3ba91aea954110344c561b5be174dfd7a7084fa66aeedf2c5d2ce87ea","size":1345},{"id":"fort-watchtower","title":"Сторожевая башня","description":"Башня для наблюдения на стене форта.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"fort-watchtower.litematic","sha256":"01fb28f7b3eb3263fd4d2e59c5690bfa98e5c757d08a48e6cdd0fa8c1f7a2297","size":2068},{"id":"fort-wall-gate","title":"Ворота форта","description":"Массивные ворота крепости.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"fort-wall-gate.litematic","sha256":"092eef096a3600ebe8e72c2766128d03199cfa23a209f940961e7d5d56dffd4f","size":22069},{"id":"fort-wall-corner","title":"Угол стены форта","description":"Угловой сегмент крепостной стены.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"fort-wall-corner.litematic","sha256":"74ea7571bca6179bb6157c64d1bfbb5cbdea66bd789628f55a549fafa680486b","size":17343},{"id":"fort-wall-segment","title":"Сегмент стены форта","description":"Прямой участок стены форта.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"fort-wall-segment.litematic","sha256":"c684c4fa4a95494751f77f69a4f90791be1440631d323d12c1f84b7905fee792","size":19927},{"id":"castle-tower-basin","title":"Башня замка с бассейном","description":"Башня с водоёмом у основания.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"castle-tower-basin.litematic","sha256":"ceb64963c17ad7468f0013c4c3465d7d1682aa93f6a6f04fc3766b800b37dfcf","size":35144},{"id":"archway-with-pool","title":"Арка с бассейном","description":"Декоративная арка, под которой бассейн.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"archway-with-pool.litematic","sha256":"9611f216c61567af71e9cfa339c488cac8f043610b648012a7db608845a4efe6","size":2492},{"id":"arch-sandstone","title":"Песчаниковая арка","description":"Аккуратная арка из песчаника.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"arch-sandstone.litematic","sha256":"57135d40cd02f5fb87f60bb6d11be40bfa1af4854d1e28425c4719e9dedfe33d","size":579},{"id":"roof-13-gambrel","title":"Мансардная крыша","description":"Готовая мансардная крыша для дома.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"roof-13-gambrel.litematic","sha256":"cc977d9a54320daf98f7093cbcfc7f44ce9f13a01c4bbbe451b71e136f2677dc","size":490},{"id":"nether-bridge","title":"Мост в Нижний мир","description":"Мост для перехода через лавовые озёра.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"nether-bridge.litematic","sha256":"8f02078c097637d4a22db71b94bcf1aefab2f3987aa9fe664fb09c5a2e6aad4c","size":2308},{"id":"shipwreck","title":"Затонувший корабль","description":"Старинный корабль-обломок для декора.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"shipwreck.litematic","sha256":"f98c2ec25ef8fa8f2491e79098548e31283d8b2d6e5ac94d6bded30a7a7b9467","size":1658},{"id":"frigate","title":"Фрегат","description":"Крупный парусный корабль.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"frigate.litematic","sha256":"ab09e5fbd5fd8dc8555e9572242c4644b1289b6a3c968ec6a523e77ebf6ad454","size":7991},{"id":"junk-boat","title":"Джонка","description":"Азиатская лодка с парусом.","author":"IfNullThenVoid","category":"Постройки","icon":"🏠","filename":"junk-boat.litematic","sha256":"a6f677511a19edf8fb652c188491dfe0fdc6d70936cc7a647a57959004078d0f","size":1125},{"id":"hidden-door-floor","title":"Скрытая дверь в полу","description":"Секретный проход, прячущийся в полу.","author":"IfNullThenVoid","category":"Редстоун","icon":"⚙️","filename":"hidden-door-floor.litematic","sha256":"876fa2f9987ff6586999cd155c5c6eb396c27f52cf5cdc9141b1677e92604700","size":1068},{"id":"castle-gate-auto-close","title":"Автоматические ворота","description":"Ворота, закрывающиеся сами после прохода.","author":"IfNullThenVoid","category":"Редстоун","icon":"⚙️","filename":"castle-gate-auto-close.litematic","sha256":"6cc102f027601656c2aa474e8982be04aa9173c24b3ca77029fc6f7e04b12647","size":1052},{"id":"redstone-gate","title":"Редстоун-ворота","description":"Механические ворота на редстоуне.","author":"IfNullThenVoid","category":"Редстоун","icon":"⚙️","filename":"redstone-gate.litematic","sha256":"f56eb20cb1c9c2704555e5fd427e1b97c9fd06392036079ee9a5fa5340cb2e3c","size":1168},{"id":"jukebox-timer","title":"Таймер на муз. блоке","description":"Компактный таймер с музыкальным блоком.","author":"IfNullThenVoid","category":"Редстоун","icon":"⚙️","filename":"jukebox-timer.litematic","sha256":"40f41fa91d2ccba814732eacc828b104c44a3abfda3153149e5bc85738df47af","size":640},{"id":"disco-dancefloor-large","title":"Танцпол-дискотека","description":"Большой танцпол с подсветкой.","author":"IfNullThenVoid","category":"Редстоун","icon":"⚙️","filename":"disco-dancefloor-large.litematic","sha256":"46c44ac94bfd4536ea41d7702f689cd4700f63cd6c1f293e58d02c1878df01f8","size":660},{"id":"clay-generator","title":"Генератор глины","description":"Автоматический генератор глины.","author":"IfNullThenVoid","category":"Редстоун","icon":"⚙️","filename":"clay-generator.litematic","sha256":"313097ea48d6ab87e62f05e254fcfc515cc98c964b4ee7f44431db335e20f2c4","size":1794},{"id":"stone-generator","title":"Генератор камня","description":"Компактный генератор камня.","author":"IfNullThenVoid","category":"Редстоун","icon":"⚙️","filename":"stone-generator.litematic","sha256":"2f73e4b97f33de19da13b9565533b09def8d41bee34b8bca0abf8a50aabda8eb","size":762},{"id":"mud-generator","title":"Генератор грязи","description":"Автоматический генератор грязи.","author":"IfNullThenVoid","category":"Редстоун","icon":"⚙️","filename":"mud-generator.litematic","sha256":"f231937832d893eaf40dcd9803ef090925e65ae8646e43fab1c1349928353019","size":760},{"id":"bee-and-crop-farm","title":"Ферма пчёл и культур","description":"Совмещённая ферма пчёл и растений.","author":"IfNullThenVoid","category":"Фермы","icon":"🌾","filename":"bee-and-crop-farm.litematic","sha256":"e2ff207ab6a2daf9c54b249e68919a1edff6814162e73af51b4b0d65889eac5e","size":19643},{"id":"iron-farm-ground","title":"Железная ферма (наземная)","description":"Наземная железная ферма.","author":"IfNullThenVoid","category":"Фермы","icon":"🌾","filename":"iron-farm-ground.litematic","sha256":"9e0a55c84c783136442967eb19eed533cfd58b039ca9dda768f6415690dd8cce","size":2161},{"id":"iron-farm-tree","title":"Железная ферма (дерево)","description":"Железная ферма, встроенная в дерево.","author":"IfNullThenVoid","category":"Фермы","icon":"🌾","filename":"iron-farm-tree.litematic","sha256":"6e1a941a7c3d4bf43b8a3a65ee2e924aab3a2cc373ee788c719ba936b9264fff","size":2930},{"id":"iron-farm-treehouse","title":"Железная ферма-домик","description":"Ферма железа в виде домика на дереве.","author":"IfNullThenVoid","category":"Фермы","icon":"🌾","filename":"iron-farm-treehouse.litematic","sha256":"faff4d6aedefde66ce3e765768b5e55481b2f43f1f70dfec50859ea29ba8a629","size":2570},{"id":"creeper-farm-snow-golem","title":"Ферма криперов","description":"Ферма криперов со снежным големом.","author":"IfNullThenVoid","category":"Фермы","icon":"🌾","filename":"creeper-farm-snow-golem.litematic","sha256":"9d117250b20c86701f5e8eb5e8fb5ffc96dbf83ac8b5460bbb86bc495c3fe0a6","size":3487},{"id":"farm-chicken","title":"Куриная ферма","description":"Автоматическая ферма курицы.","author":"IfNullThenVoid","category":"Фермы","icon":"🌾","filename":"farm-chicken.litematic","sha256":"d3731003d342b0f949336bef2be4cf1a7f4086c9faab4fce03e08e30d98fb19c","size":2994},{"id":"super-smelter-factory","title":"Супер-плавильня","description":"Большая фабрика автоматической плавки.","author":"IfNullThenVoid","category":"Фермы","icon":"🌾","filename":"super-smelter-factory.litematic","sha256":"8fe33451f281aa1b3d7121a6ac8d72838352e9212675c8a13483497fa4ec45c0","size":9498},{"id":"iron-traders-small","title":"Домик торговцев","description":"Небольшой дом для жителей-торговцев.","author":"IfNullThenVoid","category":"Торговля","icon":"🛒","filename":"iron-traders-small.litematic","sha256":"6cc5a1410443af44e1f66a2923fc997f530416bf9bc9c1cd2f23b241f768ea5f","size":4083},{"id":"trade-hall","title":"Торговый зал","description":"Зал с рабочими местами жителей.","author":"IfNullThenVoid","category":"Торговля","icon":"🛒","filename":"trade-hall.litematic","sha256":"a64b45fe8659a5961d230321e78f50c7a33792ca66a9e38d84dc56f74485edf9","size":3619},{"id":"trade-hall-large","title":"Большой торговый зал","description":"Просторный торговый зал.","author":"IfNullThenVoid","category":"Торговля","icon":"🛒","filename":"trade-hall-large.litematic","sha256":"8df56dcddb1e238641e52316c70d9005aafed9b1ef965d6373e1581f23233d4b","size":12304},{"id":"base-and-trade-hall","title":"База с торговым залом","description":"База, объединённая с торговым залом.","author":"IfNullThenVoid","category":"Торговля","icon":"🛒","filename":"base-and-trade-hall.litematic","sha256":"2bce708d943ca71587c82525d2d02418bea4b1b0cf8c962afbc3709b188faaee","size":23654},{"id":"storage-facility","title":"Складской комплекс","description":"Большой склад с сортировкой.","author":"IfNullThenVoid","category":"Торговля","icon":"🛒","filename":"storage-facility.litematic","sha256":"ead6fe769f7defa67829912b836c8c6af77af309506035953333ea91ba2b25e4","size":33434},{"id":"storage-facility-entrance","title":"Вход склада","description":"Оформленный вход в складской комплекс.","author":"IfNullThenVoid","category":"Торговля","icon":"🛒","filename":"storage-facility-entrance.litematic","sha256":"815f1c5d3c0c563acf70640663e3f765dfdc8cfd4c1d050318738f92c5f496c3","size":604}].map(item=>item);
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
async function assertLitematic(bytes){
 const nbt=await unzip(bytes,{maxOutputLength:64*1024*1024}).catch(()=>null);
 if(!nbt||nbt[0]!==10||nbt[nbt.length-1]!==0||!nbt.includes(Buffer.from('\x0a\x00\x07Regions')))throw Error('Файл не похож на схему Litematica. Нужен .litematic, а не ZIP, .schem или HTML-страница.');
}
async function save(root,filename,bytes){
 safeName(filename);if(bytes.length>MAX)throw Error('Схема больше 16 МБ.');
 await assertLitematic(bytes);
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
function encodePath(file){return file.split('/').map(encodeURIComponent).join('/')}
async function install(root,id){
 const entry=catalogue.find(item=>item.id===id);if(!entry)throw Error('Схема не найдена в каталоге.');
 const bytes=await download(RAW+encodePath(entry.filename));
 if(createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error('Контрольная сумма схемы не совпала.');
 return save(root,entry.filename,bytes);
}
// The catalogue the UI renders: metadata plus whether the file already exists.
async function view(root,files){
 return catalogue.map(({id,title,description,author,category,icon,filename,size})=>({id,title,description,author,category,icon,filename,size,source:SOURCE,installed:files.includes(filename)}));
}
function connect({ipcMain,win,getRoot,run,dialog,shell}){
 function handle(name,fn){ipcMain.handle('schematics:'+name,(e,...args)=>{
  if(e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('Недоступно');
  return fn(getRoot(),...args);
 });}
 handle('list',async root=>{const files=await list(root);return {items:await view(root,files),files,source:SOURCE};});
 handle('install',(root,id)=>run(()=>install(root,id)));
 handle('remove',(root,filename)=>run(async()=>{const dir=await schemeFolder(root);if(!dir)throw Error('Папка схем не найдена.');safeName(filename);await fs.rm(path.join(dir,filename),{force:true});return true}));
 handle('download',(root,value)=>run(async()=>{const {url,filename}=parseLink(value);return save(root,filename,await download(url));}));
 handle('import',root=>run(async()=>{
  const {canceled,filePaths}=await dialog.showOpenDialog(win,{title:'Импорт схемы Litematica',properties:['openFile'],filters:[{name:'Схемы Litematica',extensions:['litematic']}]});
  if(canceled||!filePaths[0])return null;
  const filename=safeName(path.basename(filePaths[0]));return save(root,filename,await readLocal(filePaths[0]));
 }));
 handle('open-folder',async root=>{const error=await shell.openPath(await schemeFolder(root,true));if(error)throw Error(error);});
}
module.exports={connect,list,save,install,parseLink,catalogue};
