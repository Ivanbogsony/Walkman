const root=document.body,byId=id=>document.getElementById(id)
const palettes={
 blue:['#52c9ff','#9041ff','#00b9ff','#f33a97','#ffa54d'],
 black:['#e4e6ed','#60626a','#b3b6be','#4e555c','#b2b2b2'],
 gold:['#fed489','#8e5e37','#ffbc53','#934832','#ffd996']
}
function silk(theme){
 const canvas=byId('wave'),g=canvas.getContext('2d'),colors=palettes[theme]
 canvas.width=1600;canvas.height=1400
 g.scale(1.6,1.4)
 g.globalCompositeOperation='lighter'
 function ribbon(col,start,end,arch,fold,weight,opacity){
  for(let i=0;i<115;i++){
   let f=i/114
   g.beginPath()
   g.moveTo(-20,start+f*weight)
   g.bezierCurveTo(340,start+arch-f*weight*.6,620,end+fold+f*weight*1.7,1020,end-f*weight*.54)
   g.lineWidth=i===0?1.7:Math.max(1.1,weight*.021)
   g.strokeStyle=col;g.globalAlpha=opacity*(.018+.19*Math.exp(-i/6)+(i===0?.34:0)+.03*f**9);g.stroke()
  }
 }
 if(theme==='black'){
  ribbon(colors[1],315,500,-340,-30,180,.82)
  ribbon(colors[2],495,415,-385,100,60,.32)
 }else{
  ribbon(colors[1],412,75,260,127,193,.8)
  ribbon(colors[3],420,325,145,5,107,.67)
  ribbon(colors[4],470,260,40,47,37,.58)
  ribbon(colors[2],506,240,40,-37,83,.93)
  ribbon(colors[0],538,333,-20,-240,28,.62)
  ribbon(colors[1],495,266,-82,4,125,.31)
 }
}
function setTheme(t){
 if(!Object.hasOwn(palettes,t))t='blue'
 root.dataset.theme=t;localStorage.skin=t
 document.querySelectorAll('#themes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===t)))
 silk(t)
}
document.querySelectorAll('#themes button').forEach(b=>b.onclick=()=>setTheme(b.dataset.theme))
setTheme(localStorage.skin)
const narrow=matchMedia('(max-width:760px)')
function panel(){root.classList.toggle(narrow.matches?'open':'collapsed')}
byId('panel').onclick=panel;byId('back').onclick=panel
narrow.onchange=()=>root.classList.remove('open','collapsed')
let shown=''
function artwork(track){
 const file=track?.file||''
 if(shown===file)return
 shown=file
 const img=byId('photo')
 img.hidden=true;img.removeAttribute('src')
 img.onerror=()=>img.hidden=true
 if(file)deck.cover(file).then(src=>{if(src&&shown===file){img.src=src;img.hidden=false}}).catch(()=>{})
}
