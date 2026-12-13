(()=>{
 'use strict';
 const api=window.maoSchematics;
 const page=document.getElementById('addonsPage');
 if(!api||!page)return;
 const category=page.querySelector('.addons-category-panel');
 const otherTabs=[...category.querySelectorAll('[data-addon-category]')];
 const tab=document.createElement('button');
 tab.type='button';tab.className='addons-category';tab.id='schematicsTab';tab.setAttribute('role','tab');tab.setAttribute('aria-selected','false');tab.setAttribute('aria-controls','schematicsPanel');tab.textContent='▤ Схемы';
 category.insertBefore(tab,category.querySelector('[data-addon-category="installed"]'));
 const panel=document.createElement('section');
 panel.id='schematicsPanel';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);panel.hidden=true;
 panel.innerHTML=`<div class="schematic-tools">
  <div><h2>Схемы Litematica</h2><p>Схемы сохраняются в папку игры <code>schematics</code>. В Minecraft открой <b>M → Загрузить схему</b>. Перезапуск не нужен.</p></div>
  <form class="addons-searchbox" id="schematicsDownload"><input name="url" type="url" placeholder="https://…/house.litematic" aria-label="Прямая HTTPS-ссылка на .litematic" required maxlength="2048"><button type="submit">Скачать по ссылке</button></form>
  <div class="schematic-buttons"><button class="settings-action" type="button" id="schematicsImport">Импорт .litematic</button><button class="settings-action" type="button" id="schematicsFolder">Открыть папку</button><a href="https://www.minecraft-schematics.com/" target="_blank" rel="noopener noreferrer">Minecraft Schematics ↗</a></div>
  <p class="schematic-status" role="status"></p>
 </div>
 <label class="schematic-search">Поиск в коллекции <input type="search" placeholder="Например, лестница"></label>
 <div class="addons-grid schematic-cards"></div>
 <div class="schematic-library"><h2>Мои схемы</h2><ul></ul></div>`;
 const style=document.createElement('style');
 style.textContent=`#schematicsPanel[hidden],#addonsPage.schematics-current>.addons-search,#addonsPage.schematics-current>#addonsGrid,#addonsPage.schematics-current>.addons-pagination{display:none!important}.schematic-tools,.schematic-library{margin:16px 0;padding:18px;border:1px solid var(--line);border-radius:13px;background:#ffffff05}.schematic-tools h2,.schematic-library h2{font-size:16px;margin:0 0 8px}.schematic-tools p{color:var(--muted);margin:0 0 12px}.schematic-tools .addons-searchbox input{min-width:0}.schematic-buttons{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}.schematic-buttons a,.schematic-cards a{color:var(--accent);font-size:12px}.schematic-tools .schematic-status{margin:12px 0 0;color:var(--text)}.schematic-status:empty{display:none}.schematic-search{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;font-size:13px}.schematic-search input{padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:#ffffff05;color:inherit}.schematic-library ul{margin:0;padding-left:20px;overflow-wrap:anywhere}.schematic-cards .addon-actions{gap:8px;flex-wrap:wrap}.schematic-cards button:disabled,.schematic-tools button:disabled{opacity:.65;cursor:wait}`;
 document.head.append(style);page.append(panel);
 const query=panel.querySelector('input[type="search"]'), cards=panel.querySelector('.schematic-cards');
 const form=panel.querySelector('form'), status=panel.querySelector('.schematic-status'), library=panel.querySelector('ul');
 const importButton=panel.querySelector('#schematicsImport'),folderButton=panel.querySelector('#schematicsFolder');
 let items=[], files=[], working=false, ticket=0;
 function render(){
  cards.replaceChildren();library.replaceChildren();
  for(const name of files.length?files:['Пока нет схем в папке игры.']){const item=document.createElement('li');item.textContent=name;library.append(item);}
  const q=query.value.trim().toLowerCase();
  for(const item of items.filter(i=>[i.title,i.description,i.author,i.filename].some(t=>t.toLowerCase().includes(q)))){
   const card=document.createElement('article');card.className='addon-card';
   const icon=document.createElement('div');icon.className='addon-icon';icon.textContent='▤';icon.setAttribute('aria-hidden','true');
   const copy=document.createElement('div');copy.className='addon-copy';
   const title=document.createElement('h3');title.textContent=item.title;
   const body=document.createElement('p');body.textContent=item.description;
   const actions=document.createElement('div');actions.className='addon-actions';
   const link=document.createElement('a');link.href=item.source;link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.author+' ↗';
   const button=document.createElement('button');button.type='button';button.className='addon-install';
   const saved=files.includes(item.filename);button.textContent=saved?'В папке игры':'Скачать';button.disabled=working||saved;
   button.onclick=()=>perform(()=>api.install(item.id));
   actions.append(link,button);copy.append(title,body,actions);card.append(icon,copy);cards.append(card);
  }
  if(!cards.children.length){const empty=document.createElement('p');empty.className='addons-empty';empty.textContent=q?'Схемы не найдены.':'Нет доступных схем в коллекции.';cards.append(empty);}
 }
 async function refresh(){
  const current=++ticket;
  try{const result=await api.list();if(ticket!==current)return;({catalogue:items,files}=result);render();}
  catch(e){if(ticket===current)status.textContent='Не удалось прочитать папку схем: '+e.message;}
 }
 async function perform(action){
  if(working)return;
  working=true;form.querySelector('button').disabled=importButton.disabled=true;render();status.textContent='Подготовка файла…';
  try{const file=await action();status.textContent=file?'Схема сохранена: '+file+'. Открой её в меню Litematica.':'';if(file)await refresh();return file;}
  catch(e){status.textContent=e.message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'');}
  finally{working=false;form.querySelector('button').disabled=importButton.disabled=false;render();}
 }
 tab.onclick=()=>{
  page.classList.add('schematics-current');panel.hidden=false;tab.classList.add('active');tab.setAttribute('aria-selected','true');
  for(const other of otherTabs){other.classList.remove('active');other.setAttribute('aria-selected','false');}
  refresh();
 };
 for(const other of otherTabs)other.addEventListener('click',()=>{page.classList.remove('schematics-current');panel.hidden=true;tab.classList.remove('active');tab.setAttribute('aria-selected','false');});
 document.querySelector('[data-page="addons"]')?.addEventListener('click',()=>{if(!panel.hidden)refresh();});
 query.addEventListener('input',render);
 form.addEventListener('submit',async e=>{e.preventDefault();if(await perform(()=>api.download(form.elements.url.value)))form.reset();});
 importButton.onclick=()=>perform(()=>api.importFile());
 folderButton.onclick=()=>api.openFolder().catch(error=>{status.textContent=error.message;});
})();
