// Each visit to a room gets a new call ID. Only the smaller ID starts an offer.
let callSession = null;
function voiceControls() {
  if (!callSession) return;
  for (const track of callSession.stream?.getTracks() || []) track.enabled = !muted && !deaf;
  for (const {audio} of callSession.peers.values()) audio.muted = deaf;
}
function discardPeer(session, id) {
  const peer = session.peers.get(id);
  if (!peer) return;
  session.peers.delete(id);
  peer.pc.close(); peer.audio.srcObject = null; peer.audio.remove();
}
function closeCall() {
  const session = callSession;
  callSession = null; joined = '';
  if (!session) return;
  clearTimeout(session.timer);
  session.stream?.getTracks().forEach(track => track.stop());
  for (const id of session.peers.keys()) discardPeer(session,id);
  if (session.call) api('/voice/leave',{room:session.room,call:session.call}).catch(()=>{});
}
function makePeer(session,id) {
  const pc = new RTCPeerConnection({iceServers:session.iceServers});
  const audio = document.createElement('audio'); audio.autoplay = true; audio.muted = deaf;
  document.body.append(audio);
  pc.ontrack = e => {audio.srcObject = new MediaStream([e.track]); audio.play().catch(()=>{});};
  pc.onconnectionstatechange = () => {if(pc.connectionState==='failed') discardPeer(session,id);};
  session.stream.getAudioTracks().forEach(track=>pc.addTrack(track,session.stream));
  session.peers.set(id,{pc,audio}); return pc;
}
async function sendDescription(session,id,pc,desc) {
  await pc.setLocalDescription(desc);
  const until = Date.now()+3000;
  while (pc.iceGatheringState!=='complete' && Date.now()<until && callSession===session) await new Promise(resolve=>setTimeout(resolve,40));
  if(callSession===session && pc.signalingState!=='closed') await api('/voice/signal',{call:session.call,room:session.room,to:id,type:desc.type,sdp:pc.localDescription.sdp});
}
async function pollCall(session) {
  if(callSession!==session) return;
  try {
    const data=await api('/voice/poll',{room:session.room,call:session.call});
    if(callSession!==session)return;
    for(const id of session.peers.keys()) if(!data.peers.includes(id)) discardPeer(session,id);
    for(const [id,type,sdp] of data.signals) {
      if(callSession!==session)return;
      if(type==='offer' && id<session.call) {
        discardPeer(session,id);const pc=makePeer(session,id);await pc.setRemoteDescription({type,sdp});await sendDescription(session,id,pc,await pc.createAnswer());
      } else if(type==='answer') {
        const pc=session.peers.get(id)?.pc;if(pc?.signalingState==='have-local-offer') await pc.setRemoteDescription({type,sdp});
      }
    }
    await Promise.all(data.peers.filter(id=>callSession===session && session.call<id && !session.peers.has(id)).map(async id=>{
      const pc=makePeer(session,id);try {await sendDescription(session,id,pc,await pc.createOffer());}catch(error){discardPeer(session,id);throw error;}
    }));
    session.failures=0;
  }catch(error){if(callSession===session && ++session.failures>=3){closeCall();render();alert('Голосовая связь прервалась. Нажми на канал для повторного входа.');return;}}
  if(callSession===session) session.timer=setTimeout(()=>pollCall(session),750);
}
async function startCall(room) {
  closeCall();const session={room,peers:new Map(),failures:0};callSession=session;
  try {
    if(!token) throw Error('Дождись подключения к чату.');
    if(!sessionStorage.maoMicConsent){if(!confirm('Подключиться к голосовой комнате и передавать звук микрофона её участникам?')){closeCall();render();return;}sessionStorage.maoMicConsent='1';}
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
    if(callSession!==session){stream.getTracks().forEach(t=>t.stop());return;}
    session.stream=stream;voiceControls();const data=await api('/voice/join',{room});
    if(callSession!==session){api('/voice/leave',{room,call:data.call}).catch(()=>{});return;}
    Object.assign(session,data);joined=room;cue('join');render();sync();pollCall(session);
  } catch(error){if(callSession===session){closeCall();render();alert('Не удалось подключить голос. '+error.message);}}
}
window.addEventListener('pagehide',closeCall);
