const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {installMods}=require('./mods.cjs'),{downloadFiles}=require('./game.cjs');
(async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'mao-mods-test-'));try{
 const folder=path.join(root,'mods');await fs.mkdir(folder);await fs.writeFile(path.join(folder,'user-custom.jar'),'keep');await fs.writeFile(path.join(folder,'old-managed.jar'),'old');await fs.writeFile(path.join(root,'.mao-managed-mods.json'),JSON.stringify({files:['old-managed.jar']}));
 const run=()=>installMods(root,()=>{},downloadFiles),files=await run();assert.equal(files.length,require('./mods-manifest.json').mods.length+2);
 for(const name of ['MaoLauncher-Client-1.2.1-Fabric-26.2.jar','PersonalWinter-1.8.1-mc26.2.jar'])assert.ok(files.includes(name));
 assert.equal(await fs.readFile(path.join(folder,'user-custom.jar'),'utf8'),'keep');await assert.rejects(fs.access(path.join(folder,'old-managed.jar')));
 const times=()=>Promise.all(files.map(f=>fs.stat(path.join(folder,f)).then(s=>s.mtimeMs)));const before=await times();await run();assert.deepEqual(await times(),before);
 const target=path.join(folder,files.at(-1)),original=await fs.readFile(target);await fs.writeFile(target,'corrupt');await run();assert.deepEqual(await fs.readFile(target),original);console.log('OK: '+files.length+' mods');
 }finally{await fs.rm(root,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exit(1)});
