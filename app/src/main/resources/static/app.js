const colors=['#f5b83d','#1f9e8f','#7c6ee6','#3d8bd4','#e4605e','#8aa63a'];
const EMOJI=['⭐','💧','🚶','📚','🧘','🍎','💊','🛏️','💻','🧹','🎨','🚭'],MOODS=['😞','🙁','😐','🙂','😄'],moodKey='daymark-moods-v1';
const storeKey='daymark-habits-v1',nameKey='daymark-profile-name';
const $=id=>document.getElementById(id);
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fromKey=k=>new Date(`${k}T00:00:00`);
const ago=n=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-n);return d};
let today=dateKey(new Date()),habits=[],range=30,editing=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function cleanHabit(h){if(!h||typeof h.name!=='string'||!h.name.trim())throw new Error('bad habit');const text=(v,max)=>typeof v==='string'?v.slice(0,max):'';const oneOf=(v,list)=>list.includes(v)?v:list[0];const int=(v,min,max,fallback)=>Number.isInteger(v)&&v>=min&&v<=max?v:fallback;const dates=v=>Array.isArray(v)?v.filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)):[];const s=h.schedule||{};return{id:text(h.id,64)||String(Date.now()+Math.random()),name:h.name.trim().slice(0,48),type:oneOf(h.type,['check','measure','timer','quit']),category:oneOf(h.category,['Anytime','Morning','Afternoon','Evening']),color:int(h.color,0,colors.length-1,0),emoji:EMOJI.includes(h.emoji)?h.emoji:'⭐',minutes:int(h.minutes,1,180,25),days:dates(h.days),restDays:dates(h.restDays),counts:Object.fromEntries(Object.entries(h.counts||{}).filter(([k,v])=>dates([k]).length&&Number.isFinite(v)&&v>=0)),target:Number.isFinite(h.target)&&h.target>0?h.target:1,unit:text(h.unit,15),notes:text(h.notes,80),reminder:/^\d{2}:\d{2}$/.test(h.reminder)?h.reminder:'',schedule:{type:oneOf(s.type,['daily','weekdays','weekly']),times:int(s.times,1,7,3),days:Array.isArray(s.days)?s.days.filter(d=>int(d,0,6,-1)>=0):[]}}}
function parseBackup(text){const data=JSON.parse(text);if(data?.app!=='Daymark'||!Array.isArray(data.habits))throw new Error('not a backup');return data.habits.map(cleanHabit)}
const cleanMoods=o=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isInteger(v)&&v>=0&&v<5));
const moods=()=>{try{return cleanMoods(JSON.parse(localStorage.getItem(moodKey)))}catch{return{}}};
const clean=list=>list.flatMap(h=>{try{return[cleanHabit(h)]}catch{return[]}});
let ready=false;
const persist=()=>api.save(habits,async()=>{alert('Could not save to the server, so the last change was undone. Check your connection.');try{habits=clean(await api.load())}catch{habits=clean(api.cached())}render()});
// Habits saved in this browser by earlier versions. They are left in place as a fallback copy.
function browserHabits(){try{const raw=JSON.parse(localStorage.getItem(storeKey));return Array.isArray(raw)?clean(raw):[]}catch{return[]}}
async function load(){try{let list=await api.load();const old=browserHabits();
if(!list.length&&old.length&&!localStorage.getItem('daymark-imported')&&confirm(`Copy the ${old.length} habits saved in this browser to the server?`)){try{list=await api.importHabits(old);localStorage.setItem('daymark-imported','1')}catch{alert('The copy failed. Your habits are still in this browser; reload to try again.')}}
habits=clean(list)}catch{habits=clean(api.cached())}ready=true}
const scheduled=(h,d)=>h.schedule.type!=='weekdays'||h.schedule.days.includes(d.getDay());
const didOn=(h,k)=>h.type==='measure'?(h.counts[k]||0)>=h.target:h.days.includes(k);
const weekStart=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return x};
function weekDone(h,d){const x=weekStart(d);let n=0;for(let i=0;i<7;i++){if(didOn(h,dateKey(x)))n++;x.setDate(x.getDate()+1)}return n}
const met=(h,k)=>didOn(h,k)||(h.schedule.type==='weekly'&&weekDone(h,fromKey(k))>=h.schedule.times);
const firstKey=h=>[...h.days,...h.restDays,...Object.keys(h.counts)].sort()[0]||today;
function streak(h){let run=0;if(h.schedule.type==='weekly'){const d=weekStart(new Date());for(let i=0;i<104;i++){if(weekDone(h,d)>=h.schedule.times)run++;else if(i)break;d.setDate(d.getDate()-7)}return run}
for(let i=0;i<730;i++){const d=ago(i),k=dateKey(d);if(h.restDays.includes(k)||!scheduled(h,d))continue;if(didOn(h,k))run++;else if(i)break}return run}
function score(list,d){const k=dateKey(d),due=list.filter(h=>k>=firstKey(h)&&scheduled(h,d)&&!h.restDays.includes(k));return{due:due.length,done:due.filter(h=>met(h,k)).length}}
function rate(list,n,offset=0){let due=0,done=0;for(let i=offset;i<n+offset;i++){const s=score(list,ago(i));due+=s.due;done+=s.done}return due?Math.round(done/due*100):null}
const when=h=>h.schedule.type==='weekly'?`${h.schedule.times} times a week`:h.schedule.type==='weekdays'?h.schedule.days.map(d=>'Sun Mon Tue Wed Thu Fri Sat'.split(' ')[d]).join(', '):'Every day';
const dueToday=()=>habits.filter(h=>scheduled(h,new Date())&&!h.restDays.includes(today));

function arc(list){const n=list.length||1,C=2*Math.PI*52,gap=n>1?5:0;
return`<svg viewBox="0 0 120 120" class="arc" aria-hidden="true">${(list.length?list:[null]).map((h,i)=>`<circle cx="60" cy="60" r="52" stroke="${h&&met(h,today)?colors[h.color]:'rgba(255,255,255,.16)'}" stroke-dasharray="${C/n-gap} ${C}" stroke-dashoffset="${-i*C/n}"/>`).join('')}</svg>`}
function row(h){const done=met(h,today),rest=h.restDays.includes(today);let act=`<button class="check" data-do="toggle" aria-pressed="${h.days.includes(today)}" aria-label="Mark ${esc(h.name)} done">✓</button>`;
if(h.type==='measure')act=`<div class="step"><button data-do="less" aria-label="Decrease">−</button><b>${h.counts[today]||0}/${h.target}</b><button data-do="more" aria-label="Increase">+</button></div>`;
if(h.type==='timer'&&!h.days.includes(today))act=`<button class="pill" data-do="focus">▶ ${h.minutes} min</button>`;
return`<li class="row${done?' done':''}" data-id="${esc(h.id)}" style="--c:${colors[h.color]}"><span class="bubble">${h.emoji}</span><div class="info"><b>${esc(h.name)}</b><small>${rest?'Resting today':h.type==='quit'?'Tick if you stayed away from it':h.type==='measure'?esc(h.unit)||when(h):h.notes?esc(h.notes):when(h)}${streak(h)?` 🔥 ${streak(h)}`:''}</small></div>${act}</li>`}
const PALS={sprout:['Pip','#9ed36a'],cat:['Miso','#f6b26b'],frog:['Lily','#6fcf97'],chick:['Sunny','#ffd966']};
const pal=()=>PALS[localStorage.getItem('daymark-avatar')]?localStorage.getItem('daymark-avatar'):'sprout';
// Original characters. mood: 'sleepy', 'happy' or 'party'
function buddy(kind,mood='happy'){const c=PALS[kind][1],line='stroke="#1d3b33" stroke-width="3" stroke-linecap="round" fill="none"';
const extra={sprout:'<path d="M50 24V12" stroke="#4f9d5d" stroke-width="4"/><path d="M50 14C38 2 26 8 26 8s6 14 24 6c6-14 24-10 24-10s-6 16-24 10" fill="#6fbf73"/>',cat:`<path d="M20 45 22 14 45 27zM80 45 78 14 55 27z" fill="${c}"/>`,frog:`<circle cx="32" cy="28" r="13" fill="${c}"/><circle cx="68" cy="28" r="13" fill="${c}"/>`,chick:'<path d="M45 24q-4-14 6-16-2 8 6 6-2 8-6 10" fill="#f4a940"/>'}[kind];
const eyes=mood==='sleepy'?'M31 52q6 5 12 0M57 52q6 5 12 0':mood==='party'?'M31 54q6-8 12 0M57 54q6-8 12 0':'M37 50v4M63 50v4';
return`<svg viewBox="0 0 100 100" class="buddy" aria-hidden="true">${extra}<ellipse cx="50" cy="59" rx="35" ry="34" fill="${c}"/><ellipse cx="50" cy="72" rx="20" ry="15" fill="#fff" opacity=".35"/><path d="${eyes}" ${line}/>${kind==='chick'?'<path d="M44 60h12l-6 8z" fill="#f4883a"/>':`<path d="${mood==='party'?'M41 61q9 14 18 0z':mood==='sleepy'?'M46 65h8':'M43 62q7 8 14 0'}" ${line}/>`}<g fill="#f28b82" opacity=".7"><circle cx="27" cy="63" r="5"/><circle cx="73" cy="63" r="5"/></g></svg>`}
const NOTES=['Small steps still count.','Sip some water, friend.','You don’t have to do it all at once.','Rest is part of the plan.','I’m glad you’re here.','Stretch those shoulders.','Tomorrow is a fresh page.'];
let note=0;
// Sounds are generated in the browser, so there are no audio files to download.
let audio=null,sound='off';
function playSound(kind){audio?.close();audio=null;sound=kind;const Ctx=window.AudioContext||window.webkitAudioContext;if(kind==='off'||!Ctx)return;
audio=new Ctx();const rate=audio.sampleRate,buf=audio.createBuffer(1,rate*4,rate),d=buf.getChannelData(0);let last=0,pop=0;
for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(kind==='rain')d[i]=w*.25;else{last=(last+.02*w)/1.02;if(Math.random()<.00012)pop=.7;pop*=.992;d[i]=last*2.5+w*pop}}
const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();src.buffer=buf;src.loop=true;filter.type='lowpass';filter.frequency.value=kind==='rain'?1800:3200;gain.gain.value=.35;src.connect(filter).connect(gain).connect(audio.destination);src.start()}
const sky=()=>{const h=new Date().getHours();return h<6||h>=19?'night':h>=17?'dusk':'day'};
function scene(done,due){const k=pal(),all=due&&done===due,mood=all?'party':done?'happy':'sleepy';
const say=!due?'A free day. Enjoy it!':all?'You did it all! 🎉':done?`Lovely! ${due-done} to go.`:'Ready when you are…';
return`<div class="scene ${sky()}"><svg viewBox="0 0 320 130" preserveAspectRatio="none" aria-hidden="true">${sky()==='night'?'<circle cx="276" cy="28" r="15" fill="#fdf6d8"/><g fill="#fff">'+[[24,16],[70,44],[118,20],[160,38],[232,18],[304,56]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')+'</g>':'<circle cx="276" cy="28" r="17" fill="#ffe08a"/>'}<g fill="#fff" opacity="${sky()==='night'?.15:.85}"><ellipse cx="62" cy="30" rx="26" ry="10"/><ellipse cx="80" cy="24" rx="17" ry="11"/><ellipse cx="210" cy="46" rx="22" ry="8"/></g><path d="M0 92Q80 52 170 90T320 78V130H0z" fill="#8fce7f"/><path d="M0 112Q110 80 210 108T320 104V130H0z" fill="#6bb566"/></svg><p>${note?NOTES[note%NOTES.length]:say}</p><button class="pet" data-do="pet" aria-label="Say hello to ${PALS[k][0]}">${buddy(k,mood)}</button><small>${PALS[k][0]}</small></div>`}
function todayPage(){const due=dueToday(),done=due.filter(h=>met(h,today)).length,off=habits.filter(h=>!due.includes(h));
const week=[0,1,2,3,4,5,6].map(i=>{const d=weekStart(new Date());d.setDate(d.getDate()+i);const s=score(habits,d),future=dateKey(d)>today;return`<div class="day${dateKey(d)===today?' now':''}"><span>${d.toLocaleDateString(undefined,{weekday:'narrow'})}</span><i style="--p:${!future&&s.due?s.done/s.due*100:0}%"></i><span>${d.getDate()}</span></div>`}).join('');
const groups=['Morning','Afternoon','Evening','Anytime'].map(c=>{const g=due.filter(h=>h.category===c);return g.length?`<h2 class="tag">${{Morning:'🌅',Afternoon:'☀️',Evening:'🌙',Anytime:'🕒'}[c]} ${c} (${g.length})</h2><ul>${g.map(row).join('')}</ul>`:''}).join('');
const mood=moods()[today];return`<header><h1>${new Date().toLocaleDateString(undefined,{weekday:'long'})}</h1><p>${new Date().toLocaleDateString(undefined,{day:'numeric',month:'long'})}</p></header><div class="week">${week}</div>${scene(done,due.length)}<section class="hero">${arc(due)}<div><h2>${done} of ${due.length} done</h2><p>${!due.length?'Nothing due today.':done===due.length?'That’s the whole day. Well done.':`${due.length-done} to go.`}</p></div></section>${groups||(habits.length?'':`<div class="empty">${buddy(pal(),'sleepy')}<p>No habits yet. Add your first one.</p></div>`)}${off.length?`<h2>Not due today</h2><ul>${off.map(h=>`<li class="row off" data-id="${esc(h.id)}" style="--c:${colors[h.color]}"><span class="bubble">${h.emoji}</span><div class="info"><b>${esc(h.name)}</b></div>${h.restDays.includes(today)?'<button class="pill" data-do="rest">Resume</button>':''}</li>`).join('')}</ul>`:''}<section class="panel mood"><h2>How do you feel today?</h2>${MOODS.map((m,i)=>`<button data-mood="${i}" aria-label="Mood ${i+1} of 5" aria-pressed="${mood===i}">${m}</button>`).join('')}</section><button class="primary" data-do="add">Add habit</button>`}
function habitsPage(){return`<h1>Habits</h1><ul>${habits.map(h=>`<li class="row" data-id="${esc(h.id)}" style="--c:${colors[h.color]}"><span class="bubble">${h.emoji}</span><div class="info"><b>${esc(h.name)}</b><small>${when(h)}, ${h.category.toLowerCase()}</small></div><button class="pill" data-do="rest">${h.restDays.includes(today)?'Resume':'Rest today'}</button><button class="pill" data-do="edit">Edit</button></li>`).join('')||`<div class="empty">${buddy(pal(),'sleepy')}<p>No habits yet.</p></div>`}</ul><button class="primary" data-do="add">Add habit</button>`}
function chart(){const weekly=range===90,n=weekly?13:range,vals=[];for(let i=n-1;i>=0;i--)vals.push({v:weekly?rate(habits,7,i*7):rate(habits,1,i),d:ago(weekly?i*7:i)});
const w=320/n,fmt=d=>d.toLocaleDateString(undefined,{day:'numeric',month:'short'});
return`<svg viewBox="0 0 320 150" class="chart" role="img" aria-label="Completion over the last ${range} days">${[0,50,100].map(p=>`<line x1="0" x2="320" y1="${130-p*1.2}" y2="${130-p*1.2}"/><text x="0" y="${127-p*1.2}">${p}%</text>`).join('')}${vals.map((x,i)=>x.v===null?'':`<rect x="${i*w+w*.18}" y="${130-Math.max(x.v*1.2,2)}" width="${w*.64}" height="${Math.max(x.v*1.2,2)}" rx="2"><title>${fmt(x.d)}: ${x.v}%</title></rect>`).join('')}<text x="0" y="146">${fmt(vals[0].d)}</text><text x="320" y="146" text-anchor="end">${weekly?'This week':'Today'}</text></svg>`}
function progressPage(){const now=rate(habits,range),before=rate(habits,range,range),diff=now!==null&&before!==null?now-before:null;
let perfect=0,total=0;for(let i=0;i<range;i++){const s=score(habits,ago(i));if(s.due&&s.done===s.due)perfect++;total+=s.done}
const m=moods(),wins=[0,1,2,3,4,5,6].flatMap(i=>habits.filter(h=>didOn(h,dateKey(ago(i)))));
return`<h1>Progress</h1>${grove(7)}<section class="panel party"><h2>${wins.length} check-ins in the last 7 days ${wins.length?'🎉':''}</h2>${wins.map(h=>`<span class="bubble" style="--c:${colors[h.color]}" title="${esc(h.name)}">${h.emoji}</span>`).join('')}</section><section class="panel mood"><h2>Mood this week</h2>${[6,5,4,3,2,1,0].map(i=>`<span>${MOODS[m[dateKey(ago(i))]]||'·'}<small>${ago(i).toLocaleDateString(undefined,{weekday:'narrow'})}</small></span>`).join('')}</section><div class="seg">${[7,30,90].map(r=>`<button data-range="${r}" aria-pressed="${r===range}">${r} days</button>`).join('')}</div><section class="panel"><p class="big">${now===null?'–':now+'%'}</p><p>${diff===null?'completed. Keep checking in to compare periods.':`completed, ${diff>=0?'up':'down'} ${Math.abs(diff)} points on the previous ${range} days`}</p>${chart()}</section><div class="stats"><div><b>${perfect}</b>perfect days</div><div><b>${total}</b>check-ins</div><div><b>${Math.max(0,...habits.map(streak))}</b>best current streak</div></div><h2>By habit</h2><ul>${habits.map(h=>{const r=rate([h],range)||0;return`<li class="meter" style="--c:${colors[h.color]}"><span>${esc(h.name)}</span><b>${r}%</b><i style="--p:${r}%"></i></li>`}).join('')}</ul>`}
function settingsPage(){return`<h1>Settings</h1><section class="panel pals"><h2>Your companion</h2>${Object.entries(PALS).map(([k,[n]])=>`<button data-pal="${k}" aria-pressed="${k===pal()}">${buddy(k)}${n}</button>`).join('')}</section><section class="panel"><label>Your name<input id="name" maxlength="32" value="${esc(localStorage.getItem(nameKey)||'')}"></label></section><section class="panel"><h2>Backup</h2><p>Your habits are saved on your server. Changes need a connection. Export a copy now and then.</p><button class="pill" data-do="export">Export</button> <button class="pill" data-do="import">Import</button></section><section class="panel"><h2>Reminders</h2><p>Reminders work only while Daymark is open.</p><button class="pill" data-do="notify">${'Notification'in window&&Notification.permission==='granted'?'Notifications on':'Turn on notifications'}</button></section><p><a href="/signout">Sign out</a></p>`}
const pages={today:todayPage,timer:timerPage,habits:habitsPage,progress:progressPage,settings:settingsPage};
function render(){const p=pages[location.hash.slice(1)]?location.hash.slice(1):'today';$('page').innerHTML=pages[p]();document.querySelectorAll('nav a').forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+p))}

const timerKey='daymark-timer';
const idle=(min=25,habit='')=>({total:min*60,left:min*60000,end:0,running:false,habit,done:false});
let timer;try{timer=JSON.parse(localStorage.getItem(timerKey))}catch{}
if(!timer||!(timer.total>0)||!Number.isFinite(timer.left))timer=idle();
const saveTimer=()=>localStorage.setItem(timerKey,JSON.stringify(timer));
const remaining=()=>Math.max(0,timer.running?timer.end-Date.now():timer.left);
const clock=ms=>{const s=Math.ceil(ms/1000);return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
const forestKey='daymark-forest-v1';
const cleanForest=a=>Array.isArray(a)?a.filter(t=>t&&/^\d{4}-\d{2}-\d{2}$/.test(t.d)&&Number.isFinite(t.m)).map(t=>({d:t.d,m:t.m,ok:t.ok===true})):[];
const forest=()=>{try{return cleanForest(JSON.parse(localStorage.getItem(forestKey)))}catch{return[]}};
const addTree=ok=>localStorage.setItem(forestKey,JSON.stringify([...forest(),{d:today,m:Math.round(timer.total/60),ok}]));
// Original artwork: the tree grows with progress p (0 to 1).
function tree(p,ok=true){const z=.35+.65*p,leaf=ok?['#4f9d5d','#6fbf73','#98d98e']:['#8a7a63','#a0907a','#b8aa93'];
return`<svg viewBox="0 0 100 100" class="tree" aria-hidden="true"><ellipse cx="50" cy="90" rx="34" ry="7" fill="#8b6b4a"/><g transform="translate(50 88) scale(${z}) translate(-50 -88)"><path d="M46 90 48 52h4l2 38z" fill="#7a5537"/>${p<.34?`<path d="M50 56C30 56 28 40 28 40s20-4 22 16c2-22 24-20 24-20s-2 20-24 20" fill="${leaf[1]}"/>`:`<circle cx="35" cy="50" r="19" fill="${leaf[0]}"/><circle cx="66" cy="48" r="20" fill="${leaf[1]}"/><circle cx="50" cy="${p<.67?40:32}" r="${p<.67?18:24}" fill="${leaf[2]}"/>`}</g></svg>`}
function grove(days){const keys=Array.from({length:days},(_,i)=>dateKey(ago(i))),list=forest().filter(t=>keys.includes(t.d)),good=list.filter(t=>t.ok);
return`<section class="panel grove"><h2>${days===1?'Today’s forest':'Your forest this week'}</h2><p>${good.length} tree${good.length===1?'':'s'}, ${good.reduce((n,t)=>n+t.m,0)} focused minutes</p><div>${list.map(t=>`<span title="${t.m} min, ${t.d}">${tree(1,t.ok)}</span>`).join('')||`${buddy(pal(),'sleepy')}<br><small>Finish a focus session to plant your first tree.</small>`}</div></section>`}
function timerPage(){const left=remaining(),started=timer.running||left<timer.total*1000;
const p=timer.done?1:1-left/(timer.total*1000),lock=started&&!timer.done?' disabled':'';
return`<h1>Focus</h1><div id="ring" class="ring" style="--p:${p*100}%"><div id="plant">${tree(p)}</div></div><div class="time"><b id="clock">${clock(left)}</b><small>${timer.done?'Your tree is planted 🌳':timer.running?'Stay with it, your tree is growing':started?'Paused':'Plant a tree and focus'}</small></div><div class="seg">${[5,15,25,45].map(m=>`<button${lock} data-min="${m}" aria-pressed="${timer.total===m*60}">${m} min</button>`).join('')}</div><section class="panel"><label>Minutes<input${lock} id="custom" type="number" min="1" max="180" value="${Math.round(timer.total/60)}"></label><label>Tick off a habit when done<select id="linked"><option value="">None</option>${habits.filter(h=>h.type!=='measure').map(h=>`<option value="${esc(h.id)}"${h.id===timer.habit?' selected':''}>${h.emoji} ${esc(h.name)}</option>`).join('')}</select></label></section><section class="panel"><h2>Cozy sounds</h2><div class="seg">${[['off','Quiet'],['rain','🌧️ Rain'],['fire','🔥 Fireplace']].map(([k,n])=>`<button data-sound="${k}" aria-pressed="${sound===k}">${n}</button>`).join('')}</div></section><button class="primary" data-do="run">${timer.running?'Pause':started&&!timer.done?'Resume':'Start'}</button><button class="plain" data-do="reset">${started&&!timer.done?'Give up':'Reset'}</button>${grove(1)}`}
function tick(){if(!ready||!timer.running)return;const left=remaining();
if(!left){addTree(true);const h=habits.find(x=>x.id===timer.habit);if(h&&!h.days.includes(today)){h.days.push(today);persist()}timer={...idle(timer.total/60,timer.habit),done:true};saveTimer();navigator.vibrate?.([200,100,200]);if('Notification'in window&&Notification.permission==='granted'){try{new Notification('Daymark',{body:'Time’s up',icon:'/icon.svg'})}catch{}}return render()}
if($('clock')){$('clock').textContent=clock(left);const p=1-left/(timer.total*1000);$('ring').style.setProperty('--p',`${p*100}%`);$('plant').innerHTML=tree(p)}}
setInterval(tick,500);
function syncForm(){const f=$('form').elements;$('mins').hidden=f.type.value!=='timer';$('measure').hidden=f.type.value!=='measure';$('times').hidden=f.schedule.value!=='weekly';$('weekdays').hidden=f.schedule.value!=='weekdays'}
function openForm(h){editing=h;const f=$('form').elements;$('form').reset();$('formTitle').textContent=h?'Edit habit':'Add habit';$('delete').hidden=!h;
if(h){for(const k of['name','type','category','target','unit','notes','reminder','emoji','minutes'])f[k].value=h[k];f.schedule.value=h.schedule.type;f.times.value=h.schedule.times;document.querySelectorAll('[name=day]').forEach(c=>c.checked=h.schedule.days.includes(+c.value))}
f.color.value=h?h.color:habits.length%colors.length;syncForm();$('dialog').showModal()}
$('form').onchange=syncForm;
$('cancel').onclick=()=>$('dialog').close();
$('delete').onclick=()=>{if(confirm(`Delete “${editing.name}” and its history?`)){habits=habits.filter(h=>h!==editing);persist();$('dialog').close();render()}};
$('form').onsubmit=e=>{e.preventDefault();const f=$('form').elements;if(!f.name.value.trim())return f.name.focus();
const h=cleanHabit({...(editing||{id:String(Date.now())}),name:f.name.value,type:f.type.value,category:f.category.value,color:+f.color.value,emoji:f.emoji.value,minutes:+f.minutes.value,target:+f.target.value,unit:f.unit.value,notes:f.notes.value,reminder:f.reminder.value,schedule:{type:f.schedule.value,times:+f.times.value,days:[...document.querySelectorAll('[name=day]:checked')].map(c=>+c.value)}});
if(editing)habits[habits.indexOf(editing)]=h;else habits.push(h);persist();$('dialog').close();render()};
const flip=(list,k)=>list.includes(k)?list.filter(x=>x!==k):[...list,k];
$('page').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.range){range=+b.dataset.range;return render()}
if(b.dataset.min){timer=idle(+b.dataset.min,timer.habit);saveTimer();return render()}
if(b.dataset.pal){localStorage.setItem('daymark-avatar',b.dataset.pal);return render()}
if(b.dataset.do==='pet'){note++;return render()}
if(b.dataset.sound){playSound(b.dataset.sound);return render()}
if(b.dataset.mood){localStorage.setItem(moodKey,JSON.stringify({...moods(),[today]:+b.dataset.mood}));return render()}
const h=habits.find(x=>x.id===b.closest('[data-id]')?.dataset.id),a=b.dataset.do;
if(a==='add')return openForm(null);if(a==='edit')return openForm(h);if(a==='import')return $('file').click();
if(a==='export'){const url=URL.createObjectURL(new Blob([JSON.stringify({app:'Daymark',habits,moods:moods(),forest:forest()},null,2)],{type:'application/json'})),l=document.createElement('a');l.href=url;l.download=`daymark-backup-${today}.json`;l.click();return URL.revokeObjectURL(url)}
if(a==='notify')return'Notification'in window?Notification.requestPermission().then(render):alert('This browser doesn’t support notifications.');
if(a==='focus'){if(timer.running||remaining()<timer.total*1000&&!timer.done){location.hash='timer';return}timer=idle(h.minutes,h.id);saveTimer();location.hash='timer';return}
if(a==='run'){if(timer.running){timer.left=remaining();timer.running=false}else{timer.end=Date.now()+timer.left;timer.running=true;timer.done=false}saveTimer();return render()}
if(a==='reset'){if(!timer.done&&remaining()<timer.total*1000){if(!confirm('Give up? Your tree will wither.'))return;addTree(false)}timer=idle(timer.total/60,timer.habit);saveTimer();return render()}
if(a==='toggle'){h.days=flip(h.days,today);h.restDays=h.restDays.filter(k=>k!==today)}
if(a==='rest')h.restDays=flip(h.restDays,today);
if(a==='more'||a==='less')h.counts[today]=Math.max(0,(h.counts[today]||0)+(a==='more'?1:-1));
persist();render()};
$('page').onchange=e=>{if(e.target.id==='custom'){timer=idle(Math.min(180,Math.max(1,Math.round(+e.target.value)||25)),timer.habit);saveTimer();return render()}if(e.target.id==='linked'){timer.habit=e.target.value;return saveTimer()}if(e.target.id==='name')localStorage.setItem(nameKey,e.target.value.trim())};
$('file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;let r,m,f;try{const text=await file.text();r=parseBackup(text);const data=JSON.parse(text);m=cleanMoods(data.moods);f=cleanForest(data.forest)}catch{return alert('That file is not a Daymark backup.')}if(confirm(`Replace your ${habits.length} habits with ${r.length} from this backup?`)){habits=r;localStorage.setItem(forestKey,JSON.stringify(f));localStorage.setItem(moodKey,JSON.stringify(m));persist();render()}};
setInterval(()=>{const now=new Date();if(dateKey(now)!==today){today=dateKey(now);render()}
if(!('Notification'in window)||Notification.permission!=='granted')return;const hm=now.toTimeString().slice(0,5);
dueToday().filter(h=>h.reminder===hm&&!met(h,today)).forEach(h=>{const k=`daymark-reminded-${h.id}-${today}-${hm}`;if(!sessionStorage.getItem(k)){new Notification('Daymark',{body:`Time for: ${h.name}`,icon:'/icon.svg'});sessionStorage.setItem(k,'1')}})},30000);
window.onhashchange=()=>{render();scrollTo(0,0)};
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
load().then(()=>{render();tick()});
