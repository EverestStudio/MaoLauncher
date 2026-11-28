(()=>{
const style=document.createElement('style');style.textContent=`
.hero>.hero-community{position:absolute!important;right:24px;bottom:22px;z-index:5;display:flex;gap:9px}.hero-community a{width:36px;height:36px;display:grid;place-items:center;border:1px solid #ffffff30;border-radius:10px;color:#fff;background:#16161dc9;backdrop-filter:blur(8px);transition:background .18s,transform .18s}.hero-community a:hover{background:#995c24;transform:translateY(-2px)}.hero-community a:focus-visible,.creator-card:focus-visible{outline:2px solid var(--accent);outline-offset:3px}.hero-community svg{width:19px;height:19px;fill:currentColor}.hero:has(.hero-community){padding-bottom:76px!important}
.home-community-layout{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(280px,.85fr);gap:18px;align-items:start;margin:22px 0 26px}.home-community-news,.home-community-side{min-width:0}.home-community-side{display:grid;gap:14px}.home-community-side #activeStreams,.home-community-side #ourStreamers{margin:0}.home-community-side .live-stream-list,.home-community-side .creator-list{grid-template-columns:1fr}.home-community-side .live-stream-card,.home-community-side .creator-card{padding:12px}.home-community-side .live-stream-card img,.home-community-side .creator-avatar{width:44px;height:44px}@media(max-width:760px){.home-community-layout{grid-template-columns:1fr}.home-community-side{grid-template-columns:1fr}}
#mapPage{padding:18px!important;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;min-height:0}#mapPage[hidden]{display:none!important}#mapPage .map-toolbar{padding:0!important;flex:none}#mapPage .live-map{margin:0!important;min-height:300px;flex:1;border:1px solid var(--line);border-radius:12px;overflow:hidden}
#activeStreams{margin:22px 0 26px}.live-stream-list,.creator-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.live-stream-card,.creator-card{display:flex;align-items:center;gap:13px;min-width:0;padding:15px;border:1px solid var(--line);border-radius:11px;background:var(--panel);color:var(--text);text-decoration:none;transition:border-color .2s,transform .2s}.live-stream-card:hover,.creator-card:hover{border-color:var(--accent);transform:translateY(-2px)}.live-stream-card img,.creator-avatar{width:52px;height:52px;border-radius:50%;object-fit:cover;flex:none;background:#372b36}.live-stream-info,.creator-info{min-width:0}.live-stream-info strong,.creator-info strong{display:block;font-size:14px}.live-stream-info p,.creator-info p{margin:6px 0 0;font-size:11px;line-height:1.5;color:var(--muted);overflow-wrap:anywhere}.live-indicator{display:inline-flex;align-items:center;gap:6px;color:#ff666f!important}.live-indicator:before{content:'';width:7px;height:7px;border-radius:50%;background:#ff5964;box-shadow:0 0 9px #ff596488}.creator-info .creator-dot{display:inline-block;margin:0 6px;color:var(--accent)}.streams-empty{padding:16px;border:1px dashed var(--line);border-radius:10px;color:var(--muted);font-size:13px}@media(max-width:600px){.hero>.hero-community{right:16px;bottom:16px}}@media(prefers-reduced-motion:reduce){.creator-card,.live-stream-card,.hero-community a{transition:none}}
`;document.head.append(style);
const hero=document.querySelector('.hero');if(hero&&!document.querySelector('.hero-community')){
const links=[['Сайт','https://maopickme.ru','<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m7.9 9h-3a18 18 0 0 0-1.4-6 8 8 0 0 1 4.4 6M12 4c1.2 1.4 2.5 4 2.8 7H9.2C9.5 8 10.8 5.4 12 4M8.5 5a18 18 0 0 0-1.4 6h-3a8 8 0 0 1 4.4-6M4.1 13h3a18 18 0 0 0 1.4 6 8 8 0 0 1-4.4-6M12 20c-1.2-1.4-2.5-4-2.8-7h5.6c-.3 3-1.6 5.6-2.8 7m3.5-1a18 18 0 0 0 1.4-6h3a8 8 0 0 1-4.4 6"/>'],['Telegram','https://t.me/+RFqx4ziQjLQzNGYy','<path d="m21 3-4 18-6-5-3 3 1-6L19 5 7 12l-5-2z"/>'],['Discord','https://discord.gg/CFQZPmqdZ2','<path d="M19.7 5.1a18 18 0 0 0-4.4-1.4l-.5 1a16 16 0 0 0-5.6 0l-.5-1a18 18 0 0 0-4.4 1.4C1.5 9.3.7 13.4 1.1 17.5a18 18 0 0 0 5.4 2.8l1.1-1.8-1.7-.8.4-.3a13 13 0 0 0 11.4 0l.4.3-1.7.8 1.1 1.8a18 18 0 0 0 5.4-2.8c.5-4.8-.9-8.9-3.2-12.4M8.5 15.2c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2m7 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2"/>']];
const bar=document.createElement('nav');bar.className='hero-community';bar.setAttribute('aria-label','Ссылки сообщества');for(const [name,url,icon] of links){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.title=name;a.setAttribute('aria-label',name);a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg>';bar.append(a)}hero.append(bar)}
const streams=document.getElementById('homeStreams');
const creators=[['niriska','Нириска','e84257bf-0e40-4c6f-a837-a9bf10ab6068','Канал на Twitch'],['mikani_kotya','Микани котя','2e2cb83d-1022-4eba-8664-6c0b8fb0db5d','Канал на Twitch'],['dimushoo_exe','Димуша','833d3052-624b-46a4-baa0-26cc66cef199','Общение и уютные стримы']];
if(streams){
 const contentInner=streams.closest('.content-inner');
 const lower=contentInner?.querySelector('.lower');
 const active=document.createElement('section');active.id='activeStreams';
 active.innerHTML='<div class="section-head"><h2 class="section-title">Активные стримы</h2><span class="section-hint">Обновление раз в минуту</span></div><div class="live-stream-list"><p class="streams-empty">Проверяем, кто сейчас в эфире…</p></div>';
 if(lower)lower.before(active);else streams.before(active);
 streams.remove();
 const list=document.createElement('section');list.id='ourStreamers';list.innerHTML='<div class="section-head"><h2 class="section-title">Наши стримеры</h2></div><div class="creator-list"></div>';
 for(const [login,name,id,description] of creators){
  const card=document.createElement('a');card.className='creator-card';card.href='https://www.twitch.tv/'+login;card.target='_blank';card.rel='noopener noreferrer';
  const img=document.createElement('img');img.className='creator-avatar';img.src='https://static-cdn.jtvnw.net/jtv_user_pictures/'+id+'-profile_image-300x300.png';img.alt='Аватар '+name;img.loading='lazy';img.onerror=()=>{img.onerror=null;img.src='../assets/default-face.png'};
  const info=document.createElement('div');info.className='creator-info';const title=document.createElement('strong');title.textContent=name;const meta=document.createElement('p');meta.append(login);const dot=document.createElement('span');dot.className='creator-dot';dot.textContent='•';meta.append(dot,description);info.append(title,meta);card.append(img,info);list.querySelector('.creator-list').append(card)
 }
 const homeLayout=document.createElement('div');homeLayout.className='home-community-layout';
 const newsColumn=document.createElement('div');newsColumn.className='home-community-news';
 const sideColumn=document.createElement('div');sideColumn.className='home-community-side';
 if(lower){lower.replaceWith(homeLayout);homeLayout.append(newsColumn,sideColumn);newsColumn.append(lower.querySelector(':scope > section:first-child'));sideColumn.append(active,list)}else{streams.before(homeLayout);homeLayout.append(newsColumn,sideColumn);sideColumn.append(active,list)}
 const liveList=active.querySelector('.live-stream-list');
 const checkStreams=async()=>{
  const results=await Promise.all(creators.map(async([login,name,id])=>{
   try{
    const url='https://decapi.me/twitch/uptime/'+encodeURIComponent(login)+'?offline_msg=__OFFLINE__&lang=ru';
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(9000)});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const uptime=(await response.text()).trim();
    if(uptime==='__OFFLINE__')return null;
    if(!uptime||uptime.startsWith('[Error')||uptime.toLowerCase().includes('error'))throw new Error('Ответ сервиса не распознан');
    return {login,name,id,uptime}
   }catch(error){return {login,name,id,error:true}}
  }));
  const live=results.filter(item=>item&&!item.error);
  liveList.replaceChildren();
  if(live.length){
   for(const item of live){
    const card=document.createElement('a');card.className='live-stream-card';card.href='https://www.twitch.tv/'+item.login;card.target='_blank';card.rel='noopener noreferrer';
    const img=document.createElement('img');img.src='https://static-cdn.jtvnw.net/jtv_user_pictures/'+item.id+'-profile_image-300x300.png';img.alt='';img.loading='lazy';img.onerror=()=>{img.onerror=null;img.src='../assets/default-face.png'};
    const info=document.createElement('div');info.className='live-stream-info';const title=document.createElement('strong');title.textContent=item.name;const meta=document.createElement('p');meta.className='live-indicator';meta.textContent='В эфире · '+item.uptime;info.append(title,meta);card.append(img,info);liveList.append(card)
   }
  }else if(results.some(item=>item?.error)){
   const p=document.createElement('p');p.className='streams-empty';p.textContent='Не удалось проверить эфиры. Повторим проверку через минуту.';liveList.append(p)
  }else{
   const p=document.createElement('p');p.className='streams-empty';p.textContent='Сейчас никто из наших стримеров не в эфире.';liveList.append(p)
  }
 };
 checkStreams();const streamTimer=setInterval(checkStreams,60000);
 window.addEventListener('beforeunload',()=>clearInterval(streamTimer),{once:true});
}
})();
