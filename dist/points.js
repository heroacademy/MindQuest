// Points-only central capability. Credentials and pending milestones stay in this tab's memory.
const API='https://chorequest.heroacademy.app/api/academy', ORIGIN='https://mindquest.heroacademy.app';
const allowed=new Set(['/exchange','/profile','/events','/disconnect']);
export function createPointsClient({fetcher=globalThis.fetch?.bind(globalThis),origin=globalThis.location?.origin,onChange=()=>{}}={}) {
 let token=null, next=0, xp=0, limit=60, pending=0, busy=false, message='Not connected. All activities are free.';
 const snapshot=()=>({connected:!!token,xp,next,limit,pending,busy,message});
 const update=(m)=>{message=m;onChange(snapshot());};
 async function api(path,body,cap=token){
  if(origin!==ORIGIN||!allowed.has(path))throw Error('Use the verified MindQuest website.');
  const r=await fetcher(API+path,{method:body===undefined?'GET':'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',...(cap?{Authorization:'Bearer '+cap}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  if(!r.ok){const e=Error('Points unavailable ('+r.status+').');e.status=r.status;throw e;}
  return r.json();
 }
 function profile(d){if(d.game_id!=='mindquest'||d.pointsOnly!==true||!Number.isSafeInteger(d.gameXP)||d.gameXP<0||d.limit!==60||!Number.isSafeInteger(d.nextMilestone)||d.nextMilestone<0||d.nextMilestone>d.limit||d.gameXP!==10*d.nextMilestone)throw Error('Unexpected points response.');xp=d.gameXP;next=d.nextMilestone;limit=d.limit;}
 async function connect(code){if(busy||token)return;busy=true;update('Connecting points…');try{if(!/^[a-f0-9]{64}$/.test(code))throw Error('Launch expired. Open MindQuest from your family account.');const d=await api('/exchange',{code},null);profile(d);if(!/^[a-f0-9]{64}$/.test(d.token))throw Error('Invalid points connection.');token=d.token;pending=0;update('Points connected for this tab. Previous activities are not credited.');}catch(e){token=null;update('Could not connect. Open MindQuest from Hero Academy Games again.');}finally{busy=false;onChange(snapshot());}}
 async function flush(){if(!token||busy||!pending)return;busy=true;update('Updating points…');try{while(token&&pending&&next<limit){const d=await api('/events',{milestone:next});profile(d);pending--;}if(next>=limit)pending=0;update(next>=limit?'All available participation points collected. Keep playing if you like.':'Points updated.');}catch(e){if(e.status===401){token=null;pending=0;update('Connection expired. Open MindQuest from your family account.');}else if(e.status===409){try{profile(await api('/profile'));update('Balance refreshed. Retry pending points if you wish.');}catch{update('Points unavailable. Learning is still available.');}}else update('Points pending in this tab. Retry when online.');}finally{busy=false;onChange(snapshot());}}
 function participation(){if(!token||next+pending>=limit)return;pending++;onChange(snapshot());void flush();}
 async function disconnect(){if(busy)return;const old=token;token=null;pending=0;xp=0;next=0;busy=true;update('Disconnecting…');try{if(old)await api('/disconnect',{},old);update('Disconnected. Local progress stays here.');}catch{update('Local connection cleared. Ask a grown-up to revoke it in ChoreQuest if needed.');}finally{busy=false;onChange(snapshot());}}
 return {connect,participation,flush,disconnect,snapshot};
}
export function mountPoints(doc=globalThis.document,loc=globalThis.location,history=globalThis.history){
 const panel=doc.getElementById('pointsnote'),status=doc.getElementById('pointsstatus'),balance=doc.getElementById('pointsbalance'),connect=doc.getElementById('pointsconnect'),retry=doc.getElementById('pointsretry'),disconnect=doc.getElementById('pointsdisconnect');
 let code=new URLSearchParams(loc.hash.slice(1)).get('academy_launch');
 if(code!==null){history.replaceState(null,'',loc.pathname+loc.search);panel.hidden=false;}
 const client=createPointsClient({origin:loc.origin,onChange:s=>{status.textContent=s.message;balance.textContent=s.connected?'Hero Points: '+s.xp+(s.pending?' · '+s.pending+' pending':''):'';connect.hidden=!code||s.connected;connect.disabled=s.busy;retry.hidden=!s.connected||!s.pending;retry.disabled=s.busy;disconnect.hidden=!s.connected;disconnect.disabled=s.busy;}});
 connect.hidden=!code;connect.onclick=()=>{const c=code;code=null;void client.connect(c);};retry.onclick=()=>void client.flush();disconnect.onclick=()=>void client.disconnect();return client;
}
