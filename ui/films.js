// Film cues from the explorer, maps, scene checks, and search all open the
// same player. Only the selected cutscene requests video data.
const cinema=(()=>{
 const clock=ms=>{const secs=Math.floor(ms/1000);return Math.floor(secs/60)+':'+num(secs%60)};
 const duration=k=>clock(FILMS[k].ms);
 const locations=k=>uniq(cin[k][1].map(j=>ev[j][0]));
 const names={
  SC01:'The opening story',SC02:'The council attack',SC03:'Arkhan is infected',SC04:'Zed in captivity',SC05:'Zed in captivity',
  SC06:'Zed at the Well',SC07:'Zed at the Well',SC08:'Rylsadhar at the Well',SC09:'Rylsadhar at the Well',SC10:'The temple attack',
  SC11:'The Silver Reed',SC12:'Sordos addresses his fighters',SC13:'The bunker recording',SC14:'The bunker recording',
  SC15:'Opening the well',SC16:'Caught in the blast',SC18:'The ruined square',SC19:'The ruined square',
  SC20:'The final confrontation',SC21:'Transformation',SC22:'Defeat before the disaster',SC23:'Defeat after the disaster',
  SC25:'The Awakening',SC26:'Bandor’s workshop',SC27:'Bandor’s workshop',SC28:'The Builders’ gate',SC29:'The Builders’ gate',
  SC31:'The mechanism passage',SC32:'The mechanism passage',SC33:'The inner passage',SC35:'The temple instrument'
 };
 const connected=k=>cards.flatMap((c,j)=>c[4].includes(k)?[j+1]:[]);
 function description(k){
  const rs=locations(k),where=rs.filter(r=>!D.other.includes(+r)).map(i=>places[i]);
  const form=uniq(cin[k][1].flatMap(j=>ev[j][3].match(/\bV194=[23]\b/g)||[]));
  const variant=form.length===1?(form[0]==='V194=2'?'Infected':'Advanced'):'';
  return [variant,where.length>3?'Multiple locations':where.join(' · ')].filter(Boolean).join(' · ')
 }
 function title(k){return names[k]||description(k)||k}
 function matches(k,q){
  return find([k,title(k),description(k),cin[k][0],...locations(k).map(room),...connected(k).map(n=>shortName(n))].join(' '),q)
 }
 function filmRefs(k){
  const scenes=connected(k),locationsHere=locations(k).filter(r=>!!D.roomguide[r]&&!D.other.includes(+r));
  const related=({SC26:62,SC27:62,SC28:60,SC29:60,SC35:15})[k];
  const guides=scenes.map(i=>btn(shortName(i)+' →',jump(i),'chip mini')).join('')+(related?btn('Related scene · '+shortName(related)+' →',jump(related),'chip mini'):'');
  const rooms=locationsHere.length>4?'<span class="sm">Shared across '+locationsHere.length+' locations</span>':locationsHere.map(r=>btn(places[r],"go('rooms',"+r+")",'chip mini')).join('');
  return `<div class="filmRefs"><div class="cap">In the game</div><div class="chips">${guides}${rooms}</div></div>`
 }


 function tile(k){
  const cc=FILMS[k].lines.length;
  return '<button class="filmTile" onclick="cinema.play(\''+k+'\')" aria-label="Play '+k+' · '+esc(title(k))+'">'+
   '<span class="filmStill">'+(FILMS[k].available?'<img loading="lazy" alt="" src="/films/'+k+'.bmp"><span aria-hidden="true">▶</span>':'<b class="filmMissing">'+k+' · Guide only</b>')+'<small>'+duration(k)+'</small></span>'+
   '<span class="filmInfo"><span class="cap">'+k+(cc?' &nbsp; · &nbsp; English CC':'')+'</span><b>'+esc(title(k))+'</b><span class="filmWhere">'+esc(description(k))+'</span></span></button>'
 }
 function viewer(k){
  const lines=FILMS[k].lines;
  const transcript=lines.length?'<details class="filmWords"><summary>English transcript · '+lines.length+' lines</summary>'+
   lines.map(([start,,text])=>'<button onclick="cinema.jump('+start+')"><time>'+clock(start)+'</time><span>'+esc(text)+'</span></button>').join('')+'</details>':'';
  return '<div class="filmHeader"><h2>'+esc(title(k))+'</h2><span class="sm">'+k+' · '+duration(k)+(lines.length?' &nbsp; · &nbsp; English CC':'')+'</span></div>'+
   (FILMS[k].available?'<de-film data-key="'+k+'"></de-film>':'<p>Connect your game and check both discs in Options to watch this scene.</p>')+paths.trigger(k)+filmRefs(k)+transcript+
   '<details><summary>Script references · '+cin[k][1].length+'</summary>'+mini(cin[k][1])+'</details>'
 }
 class Player extends HTMLElement {
  connectedCallback(){
   const key=this.dataset.key, lines=FILMS[key].lines;
   this.innerHTML=`<div class="filmScreen">
    <canvas width="320" height="200" aria-label="Cutscene ${key}"></canvas>
    <div class="caption"></div>
    <button class="filmStart" aria-label="Play cutscene">▶</button>
    <div class="transport"><audio controls preload="auto" aria-label="Cutscene playback"></audio>
     ${lines.length?'<button class="cc" aria-pressed="true" title="Toggle English captions">CC</button>':''}
     <button class="fs" aria-label="Toggle full screen" title="Full screen">⛶</button>
    </div></div><div class="filmError" role="status" hidden></div>`;
   this.v=this.querySelector('audio');
   const v=this.v, play=this.querySelector('.filmStart'),fs=this.querySelector('.filmScreen');
   const canvas=this.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false});
   const caption=this.querySelector('.caption'), cc=this.querySelector('.cc');
   const fail=this.querySelector('.filmError');
   const cache=new Map(), size=320*200*4, total=Math.round(FILMS[key].ms*15/1000);
   let pending=false,shown=-1;
   this.abort=new AbortController();
   this.error=()=>{
    if(!this.isConnected)return;
    fail.textContent='Couldn’t read this film. Check the game folder and both discs in Options.';
    fail.hidden=false;v.pause();cancelAnimationFrame(this.tick)
   };
   const load=async block=>{
    pending=true;
    try{
     const response=await fetch('/films/'+key+'.'+block,{signal:this.abort.signal});
     if(!response.ok)throw Error('Missing frames');
     const buf=await response.arrayBuffer();
     if(buf.byteLength!==Math.min(total-block,8)*size)throw Error('Incomplete frames');
     cache.set(block,buf);
     if(cache.size>4)cache.delete(cache.keys().next().value);
     pending=false;
     if(this.isConnected&&v.paused)render()
    }catch(e){if(e.name!=='AbortError')this.error()}
   };
   const render=()=>{
    const now=v.currentTime, frame=Math.min(total-1,Math.floor(now*15)),block=frame-frame%8;
    if(!cache.has(block)){if(!pending)load(block);return}
    if(frame!==shown){
     const pixels=new Uint8ClampedArray(cache.get(block),(frame-block)*size,size);
     ctx.putImageData(new ImageData(pixels,320,200),0,0);
     shown=frame;this.dataset.frame=String(frame)
    }
    const text=lines.find(([a,b])=>now*1000>=a&&now*1000<b)?.[2]||'';
    if(caption.textContent!==text)caption.textContent=text;
    if(!pending&&!v.paused&&block+8<total&&!cache.has(block+8))load(block+8)
   };
   const animate=()=>{render();if(!v.paused&&this.isConnected)this.tick=requestAnimationFrame(animate)};
   play.onclick=()=>this.start();
   canvas.onclick=()=>v.paused?this.start():v.pause();
   this.querySelector('.fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():fs.requestFullscreen();
   if(cc)cc.onclick=()=>{caption.hidden=!caption.hidden;cc.setAttribute('aria-pressed',String(!caption.hidden))};
   v.onplay=()=>{play.hidden=true;fail.hidden=true;cancelAnimationFrame(this.tick);animate()};
   v.onpause=()=>{cancelAnimationFrame(this.tick);play.hidden=false;render()};
   v.onseeked=render;v.onerror=this.error;
   v.src='/films/'+key+'.wav';
   render()
  }
  start(){return this.v.play().catch(e=>{if(!['AbortError','NotAllowedError'].includes(e.name))this.error()})}
  disconnectedCallback(){
   this.abort.abort();cancelAnimationFrame(this.tick);
   const v=this.v;
   v.onpause=v.onplay=v.onerror=v.onseeked=null;
   v.pause();v.removeAttribute('src');v.load()
  }
 }
 customElements.define('de-film',Player);
 function play(k){openNote('line',k);$('content').querySelector('de-film')?.start()}
 function seekTime(ms){
  const box=$('content').querySelector('de-film');
  if(!box)return;
  box.v.currentTime=ms/1000;
  box.start();box.scrollIntoView({block:'center'})
 }
 async function check(){
  for(const key of ['SC02','SC25']){
   openNote('line',key);
   const box=$('content').querySelector('de-film'),v=box.v;
   v.muted=true;
   if(v.readyState<1)await new Promise((ok,fail)=>{v.onloadedmetadata=ok;v.addEventListener('error',fail,{once:true})});
   if(Math.abs(v.duration-FILMS[key].ms/1000)>.12)throw Error('movie timing');
   v.currentTime=2.5;
   await v.play();
   for(let j=0;j<90&&!(+box.dataset.frame>=37&&v.currentTime>2.5);j++)await new Promise(r=>setTimeout(r,40));
   if(!(v.currentTime>2.5&&+box.dataset.frame>=37)||!box.querySelector('.cc'))throw Error('movie playback');
   v.pause();closePanel()
  }
 }
 return {tile,viewer,play,jump:seekTime,check,duration,matches,title}
})();
