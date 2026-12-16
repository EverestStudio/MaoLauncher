const {contextBridge,ipcRenderer}=require('electron');
const invoke=(name)=>(...args)=>ipcRenderer.invoke(name,...args);
contextBridge.exposeInMainWorld('mao',{profileStats:invoke('profile-stats'),getNews:invoke('get-news'),toggleMaximize:invoke('toggle-maximize'),confirmDelete:invoke('confirm-delete'),skinFace:invoke('skin-face'),skinModel:invoke('skin-model'),listAddons:invoke('list-addons'),removeAddon:invoke('remove-addon'),searchAddons:invoke('search-addons'),installAddon:invoke('install-addon'),ping:invoke('ping'),info:invoke('info'),save:invoke('save'),minimize:invoke('minimize'),close:invoke('close'),openFolder:invoke('open-folder'),openAddonFolder:invoke('open-addon-folder'),openMap:invoke('open-map'),chooseFolder:invoke('choose-folder'),launch:invoke('launch'),logs:invoke('logs'),checkUpdates:invoke('check-updates'),installUpdate:invoke('install-update'),onEvent:fn=>{const listener=(_,data)=>fn(data);ipcRenderer.on('event',listener);return()=>ipcRenderer.removeListener('event',listener)}});
contextBridge.exposeInMainWorld('maoSchematics',{list:invoke('schematics:list'),install:invoke('schematics:install'),download:invoke('schematics:download'),importFile:invoke('schematics:import'),openFolder:invoke('schematics:open-folder')});
contextBridge.exposeInMainWorld('maoBedrock',{status:invoke('bedrock-status'),install:invoke('bedrock-install'),launch:invoke('bedrock-launch'),openStore:invoke('bedrock-store')});
// The view runs in the page; only the allowlisted IPC methods cross the bridge.
window.addEventListener('DOMContentLoaded',()=>{
 const script=document.createElement('script');script.src=new URL('schematics.js',window.location.href).href;
 document.body.append(script);
},{once:true});
