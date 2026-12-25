const $=id=>document.getElementById(id),a=document.querySelector('audio'),icons={
prev:'M5 5v14M19 5L8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',play:'M6 4v16l14-8z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',stop:'M5 5h14v14H5z',
shuffle:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',repeat:'M3 11V8q0-3 3-3h14m-3-3 3 3-3 3M21 13v3q0 3-3 3H4m3-3-3 3 3 3',eq:'M3 6h4m4 0h10M3 17h10m4 0h4M7 3v6h4V3zM13 14v6h4v-6z',sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',folder:'M2 5h8l2 3h10v12H2z',add:'M12 4v16M4 12h16',x:'M5 5l14 14M5 19 19 5',heart:'M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5z',list:'M3 5h18M3 12h18M3 19h18',note:'M9 17V6L21 3V15M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0'}
function icon(i,fill=false){return '<svg viewBox="0 0 24 24" fill="'+(fill||['prev','next','play','pause','stop'].includes(i)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(b=>b.innerHTML=icon(b.dataset.i)+b.innerHTML)
const state=JSON.parse(localStorage.rt||'{}'),ctx=new AudioContext(),meter=ctx.createAnalyser(),gain=ctx.createGain(),bands=[60,250,1000,4000,12000],gains=state.eq||[0,0,0,0,0]
let q=state.q||[],likes=new Set(state.likes),cur=q.find(t=>t.file===state.cur)||q[0],favorites=false,random=!!state.random,loop=state.loop||0,timer,position=state.pos||0
function save(){try{localStorage.rt=JSON.stringify({q,likes:[...likes],cur:cur?.file,pos:a.currentTime||position,eq:gains,random,loop,vol:$('vol').value})}catch{notice('Очередь слишком большая для сохранения')}}
function notice(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3500)}
function clock(n){return isFinite(n)?[Math.floor(n/60),Math.floor(n%60)].map(v=>String(v).padStart(2,'0')).join(':'):'--:--'}
function paint(x){x.style.setProperty('--pct',(x.value-x.min)/(x.max-x.min)*100+'%')}
let last=ctx.createMediaElementSource(a)
const filters=bands.map((hz,i)=>{
 const b=ctx.createBiquadFilter();b.type=i===0?'lowshelf':i===4?'highshelf':'peaking';b.frequency.value=hz;b.gain.value=gains[i];last.connect(b);last=b
 const l=document.createElement('label');l.innerHTML='<span>'+hz+'</span><input aria-label="'+hz+' Гц" type="range" min="-10" max="10"><output></output>'
 const x=l.querySelector('input');x.value=gains[i];x.oninput=()=>{gains[i]=+x.value;b.gain.value=+x.value;l.lastChild.textContent=x.value+' dB';paint(x)};x.oninput();x.onchange=save;$('bands').append(l);return x
})
last.connect(gain);gain.connect(meter);meter.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);meter.fftSize=1024
for(const [n,p] of Object.entries({'Ровно':[0,0,0,0,0],'Бас':[6,3,0,0,1],'Вокал':[-3,-1,4,3,0],'Рок':[4,1,-2,2,4]})){
 let b=document.createElement('button');b.textContent=n;b.onclick=()=>{filters.forEach((x,i)=>{x.value=p[i];x.oninput()});save()};$('presets').append(b)
}
$('eq').onclick=()=>document.querySelector('dialog').showModal();$('closeEQ').onclick=()=>document.querySelector('dialog').close()
$('vol').value=state.vol??70
function volume(){gain.gain.value=a.muted?0:$('vol').value/100;$('level').value=a.muted?0:$('vol').value;paint($('vol'));$('mute').innerHTML=icon(a.muted?'mute':'sound')}
$('vol').oninput=()=>{a.muted=false;volume()};$('vol').onchange=save;$('mute').onclick=()=>{a.muted=!a.muted;volume()};volume()
function updateHeart(){
 const liked=!!cur&&likes.has(cur.file)
 $('heart').disabled=!cur
 $('heart').classList.toggle('liked',liked)
 $('heart').innerHTML=icon('heart',liked)
 $('heart').title=liked?'Убрать из избранного':'Добавить в избранное'
}
$('heart').onclick=()=>{if(cur){if(!likes.delete(cur.file))likes.add(cur.file);render();save()}}
function info(){
 artwork(cur);updateHeart()

 $('title').textContent=cur?.title||'Walkman';$('artist').textContent=cur?[cur.artist,cur.album].filter(Boolean).join(' · ')||cur.ext:'Выберите трек для воспроизведения'
 $('status').textContent=cur?[a.error?'ERROR':a.paused?a.currentTime?'PAUSE':'STOP':'PLAY',cur.ext,cur.rate?cur.rate/1000+' kHz':'',cur.bits?cur.bits+' bit':''].filter(Boolean).join('  ·  '):'DIGITAL MUSIC PLAYER'
 $('play').innerHTML=icon(a.paused?'play':'pause')
 $('end').textContent=clock(a.duration||cur?.len||0)
 document.title=cur?cur.title+' — Walkman':'Walkman'
}
function render(){
 updateHeart()
 let s=$('search').value.toLowerCase(),items=q.filter(t=>(!favorites||likes.has(t.file))&&[t.title,t.artist,t.album].join(' ').toLowerCase().includes(s))
 $('queue').classList.toggle('selected',!favorites);$('fav').classList.toggle('selected',favorites)
 $('count').textContent=items.length;$('sum').textContent=clock(items.reduce((n,t)=>n+(t.len||0),0))
 const list=$('list');list.replaceChildren()
 if(!items.length){list.innerHTML='<div class="empty">'+icon('note')+'<b>'+(s?'Ничего не найдено':favorites?'Нажмите на сердце рядом с треком':'Перетащите музыку сюда')+'</b>'+(s||favorites?'':'MP3 · FLAC · WAV · OGG · M4A')+'</div>';return}
 let frag=document.createDocumentFragment()
 items.forEach((t,i)=>{
 let r=document.createElement('div');r.className='row'+(cur===t?' current':'')
 r.innerHTML='<button class="track"><span class="num"></span><span class="meta"><b></b><small></small></span><time></time></button><button title="Избранное"></button><button class="remove" title="Убрать из очереди">'+icon('x')+'</button>'
 let [b,h,d]=r.children;b.querySelector('.num').textContent=String(i+1).padStart(2,'0');b.querySelector('b').textContent=t.title;b.querySelector('small').textContent=[t.artist,t.ext].filter(Boolean).join(' · ');b.querySelector('time').textContent=clock(t.len);b.title=t.file
 b.onclick=()=>{cur===t?toggle():load(t,true);root.classList.remove('open')};h.innerHTML=icon('heart',likes.has(t.file));h.classList.toggle('liked',likes.has(t.file))
 h.onclick=()=>{if(!likes.delete(t.file))likes.add(t.file);render();save()}
 d.onclick=()=>{let index=q.indexOf(t);q.splice(index,1);if(cur===t)load(q[index]||q[0],!a.paused);render();save()};frag.append(r)
 });list.append(frag)
}
function start(){ctx.resume();a.play().catch(e=>{if(e.name!=='AbortError')notice('Не удалось воспроизвести файл')})}
function load(t,run=false,pos=0){
 cur=t;position=pos;a.pause();if(t){a.src=t.url;if(pos)a.currentTime=pos;if(run)start()}else{a.removeAttribute('src');a.load()}
 info();render();save()
}
function toggle(){if(!cur)return $('files').click();if(a.paused)start();else a.pause()}
function move(d,auto=false){
 if(!q.length)return
 let n=q.indexOf(cur)+d
 if(auto&&loop===2){a.currentTime=0;start();return}
 if(random&&q.length>1)n=q.indexOf(cur)+1+Math.floor(Math.random()*(q.length-1))
 else if(auto&&!loop&&n===q.length){$('stop').click();return}
 load(q[(n+q.length)%q.length],true)
}
a.onplay=a.onpause=info;a.onended=()=>move(1,true);a.onerror=()=>{info();if(cur)notice('Проверьте путь и формат аудиофайла')}
a.onloadedmetadata=()=>{if(cur&&isFinite(a.duration))cur.len=a.duration;position=0;info();render()}
$('play').onclick=toggle;$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('stop').onclick=()=>{a.pause();a.currentTime=position=0;info();save()}
$('seek').oninput=()=>{if(isFinite(a.duration))a.currentTime=a.duration*$('seek').value/1000}
function modes(){$('shuffle').classList.toggle('active',random);$('repeat').classList.toggle('active',!!loop);$('repeat').innerHTML=icon('repeat')+(loop===2?'1':'');$('repeat').title=['Повтор выключен','Повтор очереди','Повтор трека'][loop];save()}
$('shuffle').onclick=()=>{random=!random;modes()};$('repeat').onclick=()=>{loop=(loop+1)%3;modes();notice($('repeat').title)}
$('queue').onclick=()=>{favorites=false;render()};$('fav').onclick=()=>{favorites=true;render()};$('search').oninput=render
$('clear').onclick=()=>{if(q.length&&confirm('Очистить очередь? Файлы останутся на диске.')){q=[];load()}}
async function add(items,run=false){
 let seen=new Set(q.map(t=>t.file)),fresh=items.filter(t=>!seen.has(t.file))
 if(!items.length)return notice('Поддерживаемые файлы не найдены')
 favorites=false;$('search').value='';q.push(...fresh)
 if(run||!cur)load(q.find(t=>t.file===items[0].file),true);else{render();save()}
 if(!fresh.length&&!run)notice('Уже в очереди')
 for(let i=0;i<fresh.length;i+=6){await Promise.all(fresh.slice(i,i+6).map(async t=>Object.assign(t,await deck.tags(t.file))));if(i%60===0){info();render()}}
 info();render();save()
}
for(let id of ['files','folder'])$(id).onclick=async()=>{let files=await deck.pick(id==='folder');if(files?.length)add(files);else if(files===null)notice('Нет аудиофайлов')}
window.ondragover=e=>e.preventDefault();window.ondrop=async e=>{e.preventDefault();add(await deck.drop([...e.dataTransfer.files]))}
window.onkeydown=e=>{
 if(e.target.matches('input[type=search]')||document.querySelector('dialog').open)return
 let f={' ':toggle,ArrowLeft:()=>a.currentTime=Math.max(0,a.currentTime-5),ArrowRight:()=>{if(cur)a.currentTime+=5},ArrowUp:()=>{$('vol').stepUp(5);$('vol').oninput()},ArrowDown:()=>{$('vol').stepDown(5);$('vol').oninput()},n:()=>move(1),p:()=>move(-1),m:()=>$('mute').click()}[e.key];if(f){e.preventDefault();f()}
}
if(navigator.mediaSession)for(let [n,f] of Object.entries({nexttrack:()=>move(1),previoustrack:()=>move(-1),pause:()=>a.pause(),play:start}))navigator.mediaSession.setActionHandler(n,f)
const c=$('meter').getContext('2d'),freq=new Uint8Array(meter.frequencyBinCount)
let frame=-100
function animate(t){
 requestAnimationFrame(animate);if(t-frame<(a.paused?160:32))return;frame=t
 let p=a.currentTime/a.duration||0
 $('now').textContent=clock(a.currentTime);$('seek').value=p*1000;paint($('seek'))
 meter.getByteFrequencyData(freq);c.clearRect(0,0,256,100)
 for(let i=0;i<16;i++){let n=Math.floor(2**(i*.54)),v=Math.max(...freq.slice(n,Math.ceil(n*1.45)))/255
 for(let j=0;j<12;j++){c.fillStyle=j===0||j<v*12?palettes[root.dataset.theme][0]:'transparent';c.fillRect(i*16,94-j*8,12,5)}}
}
if(cur)load(cur,false,position);else {render();info()}modes();requestAnimationFrame(animate);window.onbeforeunload=save
deck.args().then(files=>{if(files.length)add(files,true)})
