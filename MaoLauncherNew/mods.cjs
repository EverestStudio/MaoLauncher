const fs=require('node:fs/promises'),path=require('node:path');
const manifest=require('./mods-manifest.json');
const personalBase='https://raw.githubusercontent.com/EverestStudio/MaoLauncher/25687b3d80147752f53cfb70e6a81b7a80ab6ea6/MaoLauncherNew/personal_mods/';
const personal=[
 ['MaoLauncher-Client-1.2.1-Fabric-26.2.jar','MaoLauncher-Client-1.2.1-Fabric-26.2 (1).jar',2835,'fbb59a949d604186d5f2b0677266d43c1abfdfbd7f9f5fea8f39574c660965f29a63b3d10eabd0cec6d063da7dfbd2b7542bd328ade8f77ba101eb710b395cf0'],
 ['PersonalWinter-1.8.1-mc26.2.jar','PersonalWinter-1.8.1-mc26.2.jar',21823,'b0094587e17b9f808aa3d98df9807a98064399a04a0f3b12b7f03aa7fa525ae39ac0b2f56d0dcd58aaa522eff2302d7ab5839239e199abe28e32e2fa366ad165']
];
async function installMods(root,emit,downloadFiles){
 const folder=path.join(root,'mods');await fs.mkdir(folder,{recursive:true});
 const statePath=path.join(root,'.mao-managed-mods.json');let previous=[];
 try{previous=JSON.parse(await fs.readFile(statePath,'utf8')).files||[]}catch(e){if(e.code!=='ENOENT'&&!(e instanceof SyntaxError))throw e}
 const safe=name=>typeof name==='string'&&name===path.basename(name)&&name.endsWith('.jar');
 const files=manifest.mods.map(m=>{if(!safe(m.file)||!m.url.startsWith('https://cdn.modrinth.com/'))throw Error('Некорректный каталог модов');return {path:path.join(folder,m.file),urls:[m.url],size:m.size,checksum:{algorithm:'sha512',value:m.sha512}}});
 for(const [file,remote,size,value] of personal)files.push({path:path.join(folder,file),urls:[personalBase+encodeURIComponent(remote)],size,checksum:{algorithm:'sha512',value}});
 emit({stage:`Проверка ${files.length} модов для Fabric ${manifest.minecraft}`,percent:0});
 await downloadFiles(files,'Загрузка модов',emit);
 const current=files.map(f=>path.basename(f.path));
 // Back up known earlier copies to prevent duplicate Fabric mod IDs after upgrading.
 for(const name of await fs.readdir(folder))if(!current.includes(name)&&(/^(?:PersonalWinter-(?:26\.2|1\.[0-8]\.\d+-mc26\.2)|MaoPickMe-Fabric-26\.2|MaoLauncher-Title-1\.2\.0-Fabric-26\.2|MaoLauncher-Client-1\.2\.1-Fabric-26\.2 \(1\))\.jar$/.test(name))){await fs.rename(path.join(folder,name),path.join(folder,name+'.'+Date.now()+'.disabled'))}
 for(const name of previous)if(safe(name)&&!current.includes(name))await fs.rm(path.join(folder,name),{force:true});
 await fs.writeFile(statePath+'.tmp',JSON.stringify({minecraft:manifest.minecraft,files:current},null,2));await fs.rename(statePath+'.tmp',statePath);
 emit({stage:'Моды установлены',percent:100});return current;
}
module.exports={installMods};
