(()=>{'use strict';
const style=document.createElement('style');style.textContent=`
.hero-actions .hero-folder-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;max-width:100%}
.hero-folder-action{box-sizing:border-box;width:48px;height:48px;display:grid;place-items:center;padding:0;border:1px solid #ffffff26;border-radius:10px;background:#292434;color:#f4eef8;cursor:pointer;transition:background .18s,border-color .18s}
.hero-folder-action:hover{background:#393044;border-color:#ffffff4d}
.hero-folder-action:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.hero-folder-action svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.home-community-layout{grid-template-columns:minmax(0,1fr) minmax(225px,280px)!important;gap:18px!important}.home-community-side{justify-self:end;width:100%;max-width:280px}.home-community-side .live-stream-list,.home-community-side .creator-list{grid-template-columns:minmax(0,1fr)!important}.home-community-side .live-stream-card,.home-community-side .creator-card{padding:10px!important}.home-community-side .live-stream-card img,.home-community-side .creator-avatar{width:40px!important;height:40px!important}#activeStreams .section-hint{display:none!important}@media(max-width:760px){.home-community-layout{grid-template-columns:minmax(0,1fr)!important}.home-community-side{max-width:none}}
#newsPage .mao-news-toolbar{display:flex;justify-content:flex-end;align-items:center;margin:0 0 14px}#newsPage .mao-news-refresh{order:1}
.installed-columns{grid-template-columns:repeat(3,minmax(0,1fr))!important;align-items:start;direction:rtl}.installed-column{min-width:0;direction:ltr}.installed-column ul{grid-auto-flow:row}.installed-column li:not(.installed-empty){display:grid!important;grid-template-columns:42px minmax(0,1fr);grid-template-rows:auto auto;align-items:center;gap:4px 10px!important}.installed-addon-icon{grid-column:1;grid-row:1/3}.installed-addon-copy{grid-column:2;grid-row:1/2;align-self:end}.installed-column .addon-install{grid-column:2;grid-row:2;justify-self:end;padding:6px 12px!important}.installed-addon-copy{padding-right:8px}.installed-addon-copy strong{white-space:normal!important;line-height:1.3}.installed-addon-copy small{font-size:10px}@media(max-width:850px){.installed-columns{grid-template-columns:1fr!important}}
.support-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}.support-actions .profile-submit{margin:0}.support-attach-row{display:flex;align-items:center;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin:0}.support-attach-row .support-files{margin-right:auto}.support-attach-row .support-files:empty{display:none}.support-attach-button{display:inline-flex;align-items:center;gap:8px;padding:9px 13px;border:1px solid var(--line);border-radius:8px;background:#ffffff08;color:var(--text);cursor:pointer;font:inherit;font-size:12px}.support-attach-button:hover{border-color:var(--accent);background:#ffad4b12}.support-attach-button svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.support-files{font-size:11px;color:var(--muted);overflow-wrap:anywhere}
.profile-inline-header{display:flex;align-items:center;gap:14px;padding:15px 18px;margin:0 0 20px;border:1px solid var(--line);border-radius:12px;background:#ffffff06}.profile-inline-identity{display:flex;align-items:center;gap:10px;min-width:0}.profile-inline-identity img{width:46px;height:46px;border-radius:9px;object-fit:cover;image-rendering:pixelated}.profile-inline-identity strong{display:block;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.profile-inline-edit{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-left:auto;min-width:0}.profile-inline-edit input{width:min(230px,32vw);height:37px;min-width:100px;border:1px solid var(--line);border-radius:7px;background:#0c0c11;color:var(--text);font:inherit;font-size:12px;padding:0 10px}.profile-inline-edit button{height:37px;padding:0 13px;border:0;border-radius:7px;background:linear-gradient(110deg,#ffbd70,#ff9d38);color:#24150a;font-weight:800;font-size:11px;cursor:pointer}.profile-inline-status{font-size:10px;color:var(--muted);min-width:0}@media(max-width:620px){.profile-inline-header{align-items:flex-start;flex-wrap:wrap}.profile-inline-edit{width:100%;margin-left:0}.profile-inline-edit input{flex:1;width:auto}}
.tour-skip{font:inherit;font-size:12px;cursor:pointer;padding:10px 8px;border-radius:9px;border:1px solid #ffffff25;color:#d4ccdf;background:transparent}.tour-skip:hover{border-color:#ffad4b;color:#fff}
.player-sheet .ps-stats{align-items:stretch;grid-auto-rows:1fr}.player-sheet .ps-stats>div{box-sizing:border-box;min-height:88px;height:100%;display:flex;flex-direction:column;justify-content:space-between}.player-sheet .ps-stats>div small{min-height:2.4em}
`;document.head.append(style);
// Match the main process memory cap before the settings handlers run.
const memoryMax=16384;
memoryRange.max=memoryInput.max=String(memoryMax);
preferences.memory=Math.min(preferences.memory,memoryMax);
memoryRange.value=memoryInput.value=preferences.memory;
words.ru.memoryHelp='От 512 до 16 384 МБ (16 ГБ). Оставь часть памяти для системы.';
words.en.memoryHelp='512–16,384 MB (16 GB). Leave some RAM for the operating system.';
document.querySelector('[data-i18n="memoryHelp"]').textContent=textFor('memoryHelp');
memoryInput.addEventListener('change',()=>{
 if(Number(memoryInput.value)>memoryMax)memoryInput.value=String(memoryMax);
},true);
const play=document.querySelector('.hero-actions #play');
if(play){
 const actions=document.createElement('div');actions.className='hero-folder-actions';
 const shortcuts=[
  ['openGameFolder','openFolder','<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
  ['changeGameFolder','changeFolder','<path d="M11 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="m16 5 3 3M9 15l1-4 8-8a2.1 2.1 0 0 1 3 3l-8 8z"/>'],
 ];
 const labels=[];
 play.before(actions);actions.append(play);
 for(const [target,label,icon] of shortcuts){
  const button=document.createElement('button');button.type='button';button.className='hero-folder-action';
  button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icon}</svg>`;
  // native.js replaces the settings buttons during startup, so look them up on click.
  button.addEventListener('click',()=>document.getElementById(target)?.click());
  labels.push([button,label]);actions.append(button);
 }
 function updateFolderLabels(){for(const [button,label] of labels){button.title=textFor(label);button.setAttribute('aria-label',button.title)}}
 const previousApplyLanguage=applyLanguage;
 applyLanguage=function(){previousApplyLanguage();updateFolderLabels()};
 updateFolderLabels();
}
const news=document.getElementById('newsPage');if(news){const refresh=news.querySelector('.mao-news-refresh'),feed=news.querySelector('.mao-news-feed');if(refresh&&feed&&!news.querySelector('.mao-news-toolbar')){const toolbar=document.createElement('div');toolbar.className='mao-news-toolbar';(news.querySelector('.empty-feed')||feed).before(toolbar);toolbar.append(refresh)}}
const support=document.getElementById('supportForm');if(support&&!support.querySelector('.support-attach-row')){const row=document.createElement('div');row.className='support-attach-row';const picker=document.createElement('input');picker.type='file';picker.id='supportFiles';picker.multiple=true;picker.hidden=true;picker.accept='image/*,.txt,.log,.zip,.pdf';const attach=document.createElement('button');attach.type='button';attach.className='support-attach-button';attach.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 12.5 7.8-7.8a4 4 0 0 1 5.7 5.7L10.3 21.6a6 6 0 0 1-8.5-8.5L12 2.9"/></svg>';attach.title='Прикрепить файлы';attach.setAttribute('aria-label','Прикрепить файлы');const names=document.createElement('span');names.className='support-files';names.setAttribute('aria-live','polite');names.textContent='';attach.onclick=()=>picker.click();picker.addEventListener('change',()=>{const files=[...picker.files];names.textContent=files.length?files.map(f=>f.name+' ('+Math.ceil(f.size/1024)+' КБ)').join(' · '):'Файлы не выбраны';if(files.some(f=>f.size>20*1024*1024)){names.textContent='Один из файлов больше 20 МБ';picker.value=''}});row.append(attach,picker,names);const submit=support.querySelector('button[type="submit"]');if(submit){const actions=document.createElement('div');actions.className='support-actions';submit.before(actions);actions.append(submit,row)}}

})();