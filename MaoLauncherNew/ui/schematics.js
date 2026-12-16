// Litematica schematics catalogue tab for MaoLauncher.
// Cards with icon, title, description, author and a Download button, matching
// the mods / resource packs / shaders catalogue. Made with SteelRework — steelrework.com
(()=>{
 'use strict';
 const api=window.maoSchematics;
 const page=document.getElementById('addonsPage');
 if(!api||!page)return;
 const category=page.querySelector('.addons-category-panel');
 const otherTabs=[...category.querySelectorAll('[data-addon-category]')];
 const tab=document.createElement('button');
 tab.type='button';tab.className='addons-category';tab.id='schematicsTab';tab.setAttribute('role','tab');
 tab.setAttribute('aria-selected','false');tab.setAttribute('aria-controls','schematicsPanel');tab.textContent='▤ Схемы';
 category.insertBefore(tab,category.querySelector('[data-addon-category="installed"]'));

 const panel=document.createElement('section');
 panel.id='schematicsPanel';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);panel.hidden=true;
 panel.innerHTML=`<div class="schematic-tools">
  <div class="schematic-head"><div><h2>Схемы Litematica</h2><p>Скачивай схемы в один клик — они сохранятся в папку игры <code>schematics</code>. В Minecraft открой <b>M → Загрузить схему</b>. Перезапуск не нужен.</p></div>
  <div class="schematic-buttons"><button class="settings-action" type="button" id="schematicsImport">Импорт .litematic</button><button class="settings-action" type="button" id="schematicsFolder">Открыть папку</button><a href="https://www.minecraft-schematics.com/" target="_blank" rel="noopener noreferrer">Minecraft Schematics ↗</a></div></div>
  <p class="schematic-status" role="status" aria-live="polite"></p>
 </div>
 <div class="schematic-filter">
  <div class="addons-searchbox schematic-searchbox"><span aria-hidden="true">⌕</span><input id="schematicsSearch" type="search" placeholder="Поиск схем..." autocomplete="off" aria-label="Поиск схем"></div>
  <div class="schematic-chips" role="tablist" aria-label="Категории схем"></div>
 </div>
 <div class="addons-grid schematic-cards" aria-live="polite"></div>`;

 const style=document.createElement('style');
 style.textContent=`
#schematicsPanel[hidden],#addonsPage.schematics-current>.addons-search,#addonsPage.schematics-current>#addonsGrid,#addonsPage.schematics-current>.addons-pagination{display:none!important}
.schematic-tools{margin:0 0 16px;padding:16px 18px;border:1px solid var(--line);border-radius:13px;background:#ffffff05}
.schematic-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.schematic-tools h2{font-size:16px;margin:0 0 8px}
.schematic-tools p{color:var(--muted);margin:0;max-width:560px;line-height:1.55}
.schematic-tools code{background:#ffffff10;padding:1px 5px;border-radius:5px;font-size:12px}
.schematic-buttons{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.schematic-buttons a{color:var(--accent);font-size:12px;text-decoration:none;padding:8px 4px}
.schematic-status{margin:12px 0 0;color:var(--text);font-size:12px}
.schematic-status:empty{display:none}
.schematic-filter{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.schematic-searchbox{flex:1 1 260px;min-width:200px}
.schematic-chips{display:flex;gap:6px;flex-wrap:wrap}
.schematic-chip{height:32px;padding:0 13px;border:1px solid var(--line);border-radius:99px;background:#ffffff05;color:#c4bfca;font-size:12px;cursor:pointer;transition:.16s}
.schematic-chip:hover{border-color:#ffad4b66;color:#ffcb88}
.schematic-chip.is-active{border-color:#ffad4b;background:#ffad4b1a;color:#ffcb88}
.schematic-cards .addon-icon{font-size:22px;line-height:1;overflow:hidden}
.schematic-cards .addon-icon img{width:100%;height:100%;object-fit:cover}
.schematic-cards .addon-copy{gap:3px}
.schematic-cards .addon-install.is-installed{background:#3a2f3f;color:#ffcb88}
.schematic-cards .addon-install[disabled]{opacity:.7;cursor:wait}
.schematic-tag{display:inline-block;margin-top:2px;font-size:10px;color:#ffb86b;letter-spacing:.02em}
@media(max-width:640px){.schematic-head{flex-direction:column}.schematic-buttons{width:100%}}`;
 document.head.append(style);page.append(panel);

 const grid=panel.querySelector('.schematic-cards'),status=panel.querySelector('.schematic-status');
 const search=panel.querySelector('#schematicsSearch'),chips=panel.querySelector('.schematic-chips');
 const importButton=panel.querySelector('#schematicsImport'),folderButton=panel.querySelector('#schematicsFolder');
 let items=[],files=[],working=false,ticket=0,activeCategory='Все';

 function chipList(){const cats=['Все',...new Set(items.map(i=>i.category))];return cats}
 function renderChips(){
  const cats=chipList();
  if(!cats.includes(activeCategory))activeCategory='Все';
  chips.replaceChildren();
  for(const cat of cats){
   const b=document.createElement('button');b.type='button';b.className='schematic-chip'+(cat===activeCategory?' is-active':'');
   b.textContent=cat;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(cat===activeCategory));
   b.onclick=()=>{activeCategory=cat;renderChips();render()};
   chips.append(b);
  }
 }
 function render(){
  grid.replaceChildren();
  const q=search.value.trim().toLowerCase();
  const filtered=items.filter(i=>(activeCategory==='Все'||i.category===activeCategory)&&(!q||[i.title,i.description,i.author,i.category].some(t=>(t||'').toLowerCase().includes(q))));
  for(const item of filtered){
   const card=document.createElement('article');card.className='addon-card';
   const icon=document.createElement('div');icon.className='addon-icon';icon.textContent=item.icon||'▤';icon.setAttribute('aria-hidden','true');
   const copy=document.createElement('div');copy.className='addon-copy';
   const title=document.createElement('h3');title.textContent=item.title;
   const desc=document.createElement('p');desc.textContent=item.description||'Описание не добавлено.';
   const meta=document.createElement('div');meta.className='addon-meta';meta.textContent=(item.author?'Автор: '+item.author:'')+(item.size?' · '+Math.max(1,Math.round(item.size/1024))+' КБ':'');
   const tag=document.createElement('span');tag.className='schematic-tag';tag.textContent=item.category||'';
   const actions=document.createElement('div');actions.className='addon-actions';
   const installed=files.includes(item.filename);
   const button=document.createElement('button');button.type='button';button.className='addon-install'+(installed?' is-installed':'');button.textContent=installed?'Удалить':'Скачать';button.disabled=working;
   button.onclick=async()=>{
    if(working)return;working=true;button.disabled=true;button.textContent=installed?'Удаление…':'Загрузка…';status.textContent=installed?'Удаление «'+item.title+'»…':'Скачивание «'+item.title+'»…';
    try{
     if(installed){await api.remove(item.filename);status.textContent='Схема удалена: '+item.title}
     else{const file=await api.install(item.id);status.textContent='Схема сохранена: '+file+'. Открой её в меню Litematica.'}
     await refresh(true);
    }catch(e){const msg=e.message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'');status.textContent=msg;if(typeof notify==='function')notify(msg)}
    finally{working=false;render()}
   };
   actions.append(tag,button);copy.append(title,desc,meta,actions);card.append(icon,copy);grid.append(card);
  }
  if(!filtered.length){const empty=document.createElement('p');empty.className='addons-empty';empty.textContent=items.length?'Схемы не найдены.':'Каталог схем пуст.';grid.append(empty)}
 }
 async function refresh(keepStatus=false){
  const current=++ticket;
  try{const result=await api.list();if(ticket!==current)return;items=result.items||[];files=result.files||[];renderChips();render();}
  catch(e){if(ticket===current)status.textContent='Не удалось прочитать каталог схем: '+e.message}
 }
 importButton.onclick=async()=>{
  if(working)return;working=true;importButton.disabled=true;status.textContent='Выбери файл .litematic…';
  try{const file=await api.importFile();if(file){status.textContent='Схема импортирована: '+file;await refresh(true)}else status.textContent=''}
  catch(e){status.textContent=e.message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'')}
  finally{working=false;importButton.disabled=false;render()}
 };
 folderButton.onclick=()=>api.openFolder().catch(error=>{status.textContent=error.message});
 search.addEventListener('input',render);
 tab.onclick=()=>{
  page.classList.add('schematics-current');panel.hidden=false;tab.classList.add('active');tab.setAttribute('aria-selected','true');
  for(const other of otherTabs){other.classList.remove('active');other.setAttribute('aria-selected','false')}
  refresh();
 };
 for(const other of otherTabs)other.addEventListener('click',()=>{page.classList.remove('schematics-current');panel.hidden=true;tab.classList.remove('active');tab.setAttribute('aria-selected','false')});
 document.querySelector('[data-page="addons"]')?.addEventListener('click',()=>{if(!panel.hidden)refresh()});
})();
