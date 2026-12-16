// Java / Bedrock edition switch under the Play button.
// Made with SteelRework — steelrework.com
(()=>{'use strict';
const KEY='maoLauncherEdition';
let edition='java';
try{const saved=localStorage.getItem(KEY);if(saved==='bedrock'||saved==='java')edition=saved}catch{}
let bedrockStatus={supported:true,installed:false,version:null};
let busy=false;

const style=document.createElement('style');style.textContent=`
.edition-panel{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-top:12px}
.edition-switch{display:inline-flex;padding:4px;gap:4px;border:1px solid #ffffff1f;border-radius:12px;background:#16161dcc;backdrop-filter:blur(6px)}
.edition-option{display:flex;align-items:center;gap:8px;height:36px;padding:0 14px;border:0;border-radius:9px;background:transparent;color:#b9b5c2;font-size:12px;font-weight:700;cursor:pointer;transition:background .18s,color .18s,box-shadow .18s}
.edition-option:hover{color:#fff;background:#ffffff0d}
.edition-option.is-active{color:#27150c;background:linear-gradient(115deg,#ffb94f,#ff8f37);box-shadow:0 4px 14px #ff9d4540}
.edition-option:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.edition-option small{font-size:9px;font-weight:600;opacity:.72;letter-spacing:.02em}
.edition-status{display:flex;align-items:center;gap:8px;min-height:36px;color:#9a96a3;font-size:11px}
.edition-status-dot{width:7px;height:7px;border-radius:50%;background:#7f7b88}
.edition-status-dot.ok{background:#64d58a;box-shadow:0 0 8px #64d58a88}
.edition-status-dot.wait{background:#ffad4b;box-shadow:0 0 8px #ffad4b88}
.edition-install{height:36px;padding:0 14px;border:1px solid #ffad4b66;border-radius:9px;background:#ffad4b14;color:#ffcb88;font-size:11px;font-weight:700;cursor:pointer;transition:background .18s,border-color .18s}
.edition-install:hover{background:#ffad4b24;border-color:#ffad4b}
.edition-install[hidden]{display:none}
@media(max-width:760px){.edition-switch{flex-wrap:wrap}.edition-option{padding:0 11px}.edition-option small{display:none}}
`;document.head.append(style);

const heroCopy=document.querySelector('.hero-copy'),heroActions=document.querySelector('.hero-copy .hero-actions');
const playBtn=document.getElementById('play');
if(!heroCopy||!heroActions)return;

const panel=document.createElement('div');panel.className='edition-panel';panel.id='editionPanel';
const sw=document.createElement('div');sw.className='edition-switch';sw.setAttribute('role','tablist');sw.setAttribute('aria-label','Выбор издания Minecraft');
const javaBtn=document.createElement('button');javaBtn.type='button';javaBtn.className='edition-option';javaBtn.setAttribute('role','tab');javaBtn.dataset.edition='java';
javaBtn.innerHTML='Java Edition<small>Fabric 26.2</small>';
const bedrockBtn=document.createElement('button');bedrockBtn.type='button';bedrockBtn.className='edition-option';bedrockBtn.setAttribute('role','tab');bedrockBtn.dataset.edition='bedrock';
bedrockBtn.innerHTML='Bedrock Edition<small>Microsoft Store</small>';
sw.append(javaBtn,bedrockBtn);
const status=document.createElement('div');status.className='edition-status';status.id='editionStatus';
const dot=document.createElement('span');dot.className='edition-status-dot';
const statusText=document.createElement('span');statusText.textContent='';
status.append(dot,statusText);
const installBtn=document.createElement('button');installBtn.type='button';installBtn.className='edition-install';installBtn.hidden=true;installBtn.textContent='Установить Bedrock';
panel.append(sw,status,installBtn);heroActions.after(panel);

function lang(){return (typeof preferences!=='undefined'&&preferences.language==='en')?'en':'ru'}
function notifySafe(text){try{notify(text)}catch{}}

function renderSwitch(){
 const active=edition==='bedrock'?bedrockBtn:javaBtn;
 for(const b of [javaBtn,bedrockBtn]){const on=b===active;b.classList.toggle('is-active',on);b.setAttribute('aria-selected',String(on))}
 renderStatus();
}

function renderStatus(){
 const en=lang()==='en';
 if(edition==='java'){
  dot.className='edition-status-dot ok';
  statusText.textContent=en?'Java Edition · Minecraft 26.2 + Fabric':'Java Edition · Minecraft 26.2 + Fabric';
  installBtn.hidden=true;return;
 }
 if(!bedrockStatus.supported){
  dot.className='edition-status-dot';
  statusText.textContent=en?'Bedrock Edition is available on Windows only':'Bedrock Edition доступен только на Windows';
  installBtn.hidden=true;return;
 }
 if(bedrockStatus.installed){
  dot.className='edition-status-dot ok';
  statusText.textContent=(en?'Bedrock installed':'Bedrock установлен')+(bedrockStatus.version?' · '+bedrockStatus.version:'');
  installBtn.hidden=true;
 }else{
  dot.className='edition-status-dot wait';
  statusText.textContent=en?'Bedrock is not installed yet':'Bedrock ещё не установлен';
  installBtn.hidden=false;
  installBtn.textContent=en?'Install Bedrock':'Установить Bedrock';
 }
}

function setEdition(next){
 edition=next==='bedrock'?'bedrock':'java';
 // После запуска Java штатная кнопка может остаться disabled — при смене издания возвращаем её.
 if(edition==='bedrock'&&playBtn){playBtn.disabled=false}
 try{localStorage.setItem(KEY,edition)}catch{}
 try{window.mao?.save?.({edition}).catch(()=>{})}catch{}
 renderSwitch();refreshBedrockStatus();
}

javaBtn.addEventListener('click',()=>setEdition('java'));
bedrockBtn.addEventListener('click',()=>setEdition('bedrock'));

// Показываем прогресс на существующей панели под кнопкой «Играть».
const progressPanel=document.getElementById('launchProgress');
function showProgress(stage,percent,note){
 if(!progressPanel)return;
 progressPanel.hidden=false;
 const stageEl=document.getElementById('launchStage'),percentEl=document.getElementById('launchPercent'),fill=document.getElementById('launchProgressFill'),bar=document.getElementById('launchProgressBar'),noteEl=document.getElementById('launchProgressNote');
 if(stageEl)stageEl.textContent=stage||'';
 if(percentEl)percentEl.textContent=percent==null?'':percent+'%';
 if(fill)fill.style.width=(percent||0)+'%';
 if(bar)bar.setAttribute('aria-valuenow',String(percent||0));
 if(noteEl)noteEl.textContent=note||'Minecraft Bedrock · Microsoft Store';
}
function hideProgress(){if(progressPanel)progressPanel.hidden=true}

async function refreshBedrockStatus(){
 if(!window.maoBedrock){bedrockStatus={supported:false,installed:false,version:null};if(edition==='bedrock')renderStatus();return}
 try{bedrockStatus=await window.maoBedrock.status()||bedrockStatus}catch{bedrockStatus={supported:false,installed:false,version:null}}
 renderStatus();
}

async function installBedrock(){
 if(busy)return;
 if(!window.maoBedrock){notifySafe('Модуль Bedrock не подключён');return}
 busy=true;installBtn.disabled=true;
 const en=lang()==='en';
 showProgress(en?'Checking Microsoft Store…':'Проверка Microsoft Store…',5,en?'Minecraft Bedrock · Microsoft Store':'Minecraft Bedrock · Microsoft Store');
 try{
  const result=await window.maoBedrock.install();
  await refreshBedrockStatus();
  if(result&&result.installed){showProgress(en?'Bedrock installed':'Bedrock установлен',100);notifySafe(en?'Bedrock installed':'Minecraft Bedrock установлен')}
  else{showProgress(en?'Finish the installation in Microsoft Store':'Заверши установку в Microsoft Store',100);notifySafe(en?'Finish the installation in Microsoft Store':'Заверши установку Bedrock в Microsoft Store')}
  setTimeout(hideProgress,2500);
 }catch(e){
  showProgress(en?'Could not install Bedrock':'Не удалось установить Bedrock',null);
  notifySafe((en?'Bedrock: ':'Bedrock: ')+e.message);setTimeout(hideProgress,2600);
 }finally{busy=false;installBtn.disabled=false}
}

async function launchBedrock(){
 if(busy)return;
 if(!window.maoBedrock){notifySafe('Модуль Bedrock не подключён');return}
 const en=lang()==='en';
 if(!bedrockStatus.installed){await installBedrock();return}
 busy=true;
 showProgress(en?'Launching Minecraft Bedrock…':'Запуск Minecraft Bedrock…',100,en?'Minecraft Bedrock · Microsoft Store':'Minecraft Bedrock · Microsoft Store');
 try{
  await window.maoBedrock.launch();
  showProgress(en?'Minecraft Bedrock is running':'Minecraft Bedrock запущен',100,en?'Have a nice game!':'Хорошей игры!');
  setTimeout(hideProgress,2200);
 }catch(e){
  showProgress(en?'Could not launch Bedrock':'Не удалось запустить Bedrock',null);
  notifySafe(e.message);setTimeout(hideProgress,2600);
 }finally{busy=false;refreshBedrockStatus()}
}

installBtn.addEventListener('click',installBedrock);

// Перехватываем клик по «Играть» в capture-фазе: для Java работает штатный обработчик native.js.
if(playBtn){
 playBtn.addEventListener('click',ev=>{
  if(edition!=='bedrock')return;
  ev.preventDefault();ev.stopImmediatePropagation();
  launchBedrock();
 },true);
}

if(window.mao?.onEvent){
 window.mao.onEvent(data=>{
  if(data&&data.type==='bedrock-progress')showProgress(data.stage,data.percent,'Minecraft Bedrock · Microsoft Store');
 });
}

// Обновить подписи при смене языка.
const previousApplyLanguage=typeof applyLanguage==='function'?applyLanguage:null;
if(previousApplyLanguage){
 applyLanguage=function(){previousApplyLanguage();renderSwitch()};
}

// Стартовое состояние: применяем сохранённое издание и статус Bedrock.
if(window.mao){
 window.mao.info().then(info=>{
  const saved=info?.settings?.edition;
  if(saved==='bedrock'||saved==='java'){edition=saved}
  renderSwitch();refreshBedrockStatus();
 }).catch(()=>{renderSwitch();refreshBedrockStatus()});
}else{renderSwitch();refreshBedrockStatus()}
renderSwitch();
})();
