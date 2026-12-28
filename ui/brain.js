
// The scene numbers here match the printed guide. Only connections in the curated list link nodes.
const brain=(()=>{
 const Q=()=>view==='brain'&&$('brainstage'),{nodes:N,links:E}=D,nums=Object.keys(N).map(Number),
 color=['','#ffcd73','#ff8a72','#ed8ccc','#74e4f6','#62e1b5','#bba6ff','#f4e5c4','#a6c4df'],
 groups=['','Before the attack','After infection','Lower City','Sordos & the Well','The four crystals','Beyond the walls','Story events','Shared reactions'],
 hubs=[0,9,10,39,54,58,78,91,95],group=i=>cards[i-1][0],hue=i=>color[group(i)],byGroup=g=>nums.filter(i=>group(i)===g),name=i=>N[i][0],
 loc=i=>positions.get(i),edges=i=>E.filter(([x,y])=>x===i||y===i),
 connection={c:'Condition or consequence',s:'Next step',r:'Related scene'},
 rel=(e,i)=>e[0]===i?e[1]:e[0],dot=i=>'<span class="bdot" style="--c:'+hue(i)+'"></span>',
 zip=(a,b,t)=>a+(b-a)*t,pt=(x,y)=>x.toFixed(1)+' '+y.toFixed(1);
 let sel=0,mode='map',grp=0,prev=[],zoom=1,ox=510,oy=385,drag=null,noClick=false,hover=0;
 // Four concentric rows, read counterclockwise from the top. Each row
 // contains actual guide IDs. The decorative rays never create scene links.
 const cx=510,cy=385,rad=Math.PI/180;
 const arc=(r,deg)=>[cx+r*Math.cos(deg*rad),cy+r*Math.sin(deg*rad)];
 const sectors=[
  // Chapter, angular span, side of label, label baseline, inner to outer rows
  [1,34,-1, 96,[[9],[7,6],[1,5,4],[3,2,8]]],
  [2,68,-1,283,[[16,10,20],[27,11,15,22],[19,17,12,21,23],[18,28,13,14,25,26,24]]],
  [3,51,-1,503,[[30,40],[29,39,41],[33,37,32,36],[42,34,31,35,38]]],
  [8,17,-1,692,[[],[95],[96],[97]]],
  [4,45, 1,692,[[46,54],[45,43,48],[50,49,47],[44,53,51,52]]],
  [5,54, 1,503,[[58,63],[55,60,65],[56,59,62,64],[57,61,67,68,69,66]]],
  [6,47, 1,283,[[74,78],[71,76,79],[70,72,77,80],[73,75,81,82]]],
  [7,44, 1, 96,[[91,87],[92,88,86],[93,89,84],[94,90,85,83]]]
 ];
 const positions=new Map(),bands=[];
 let angle=-94;
 for(const [g,sweep,side,y,rows] of sectors){
  bands.push({g,start:angle,end:angle-sweep,side,y});
  rows.forEach((row,level)=>row.forEach((id,j)=>{
   if(group(id)!==g||positions.has(id))throw Error('Incorrect solar map entry '+id);
   const theta=angle-sweep*(j+.5)/row.length;
   positions.set(id,arc([102,148,195,240][level],theta))
  }));
  angle-=sweep
 }
 if(positions.size!==nums.length||angle!==-454)throw Error('Incomplete solar map');
 const at=(r,theta)=>pt(...arc(r,theta));
 const sweepPath=(r,from,to)=>'M'+at(r,from)+'A'+r+' '+r+' 0 0 0 '+at(r,to);
 function artwork(){
  let marks='',stars='',rays='',traces='',seed=3207;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<680;i++){
   const x=(1020*rnd()).toFixed(1),y=(770*rnd()).toFixed(1);
   stars+='<circle cx="'+x+'" cy="'+y+'" r="'+(.25+1.05*rnd()).toFixed(2)+'" opacity="'+(.1+rnd()*.52).toFixed(2)+'"/>'
  }
  for(let i=0;i<240;i++){
   const a=i*1.5;
   marks+='M'+at(260,a)+'L'+at(i%10===0?269:i%5===0?267:263,a)
  }
  for(let i=0;i<16;i++){
   // Each ray is engraved in two tones. Intermediate rays curve in the
   // same direction around the rim, like the smaller flames of a sun dial.
   const h=i%4===0?367:i%2===0?355:343;
   rays+='<g transform="rotate('+(i*22.5)+')">'+
    '<path d="M-17 -275L0 -'+h+'L17 -275Q0 -283 -17 -275Z" fill="url(#sunRay)" stroke="#ffda86" stroke-width="1.25"/>'+
    '<path d="M0 -'+(h-1)+'L15 -277L0 -290Z" fill="#603d20" opacity=".8"/>'+
    '<path d="M-12 -282L0 -'+(h-7)+'L0 -291Z" fill="#ffdd91" opacity=".73"/>'+
    '<path d="M-13 -279L0 -292L13 -279M0 -'+(h-8)+'V-293" fill="none" stroke="#ffe0a2" stroke-width="1"/>'+
    '<path d="M-4 -282L0 -287L4 -282L0 -278Z" fill="#ffecbd"/>'+
    '<g transform="rotate(11.25)">'+
    '<path d="M-13 -275C-13 -297 8 -299 -3 -323C19 -304 1 -293 13 -275Q0 -279 -13 -275Z" fill="url(#sunRay)" stroke="#f8c46b" stroke-width="1.15"/>'+
    '<path d="M-7 -278C-7 -293 8 -300 -1 -319Q10 -304 4 -292L3 -279Z" fill="#8d592d"/>'+
    '<path d="M-2 -280Q8 -293 2 -307" stroke="#ffe1a0" fill="none"/>'+
    '<circle cy="-334" r="1.8" fill="#ffd993"/></g>'+
    '<path d="M-21 -275L-30 -309M21 -275L30 -309M-25 -277L-31 -296M25 -277L31 -296" fill="none" stroke="#f2bc65" stroke-width="1.3"/>'+
    '</g>'
  }
  for(const {g,start,end} of bands){
   const segment=sweepPath(254,start-1,end+1);
   traces+='<path d="'+segment+'" stroke="'+color[g]+'" stroke-width="8" opacity=".34" filter="url(#sunBlur)"/>'+
    '<path d="'+segment+'" stroke="'+color[g]+'" stroke-width="3.3" stroke-linecap="round"/>'+
    '<path d="M'+at(250,end)+'L'+at(258,end)+'" stroke="#f3cb8b" stroke-width="1.5"/>'
  }
  const rings=[102,148,195,240].map(r=>'<circle r="'+r+'" stroke="var(--fog)" stroke-dasharray="1 6" opacity=".24"/>').join('');
  return `<defs>
   <radialGradient id="sunAir"><stop stop-color="var(--stage-mid)" stop-opacity=".15"/><stop offset=".62" stop-color="#93722e" stop-opacity=".13"/><stop offset=".705" stop-color="#f8a542" stop-opacity=".25"/><stop offset=".82" stop-color="#b27430" stop-opacity=".095"/><stop offset="1" stop-color="#432015" stop-opacity="0"/></radialGradient>
   <linearGradient id="sunRay" x1="0" x2="1" y1="0" y2=".2"><stop stop-color="#975624"/><stop offset=".45" stop-color="#eab361"/><stop offset=".52" stop-color="#f8cf82"/><stop offset="1" stop-color="#735125"/></linearGradient>
   <radialGradient id="sunDisc"><stop stop-color="#514025"/><stop offset=".32" stop-color="var(--pane)"/><stop offset=".89" stop-color="var(--ground)"/><stop offset="1" stop-color="var(--recess)"/></radialGradient>
   <radialGradient id="sunFlare"><stop stop-color="#ffe8ad"/><stop offset=".4" stop-color="#ffdb86"/><stop offset=".5" stop-color="#ffad38" stop-opacity=".67"/><stop offset=".7" stop-color="#ff9d39" stop-opacity=".21"/><stop offset="1" stop-color="#ffad38" stop-opacity="0"/></radialGradient>
   <radialGradient id="sunCore" fx=".32" fy=".3"><stop stop-color="var(--control)"/><stop offset=".84" stop-color="var(--ground)"/><stop offset="1" stop-color="#583f20"/></radialGradient>
   <filter id="sunBlur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3.6"/></filter>
   ${color.slice(1).map((c,k)=>'<radialGradient id="bsh'+(k+1)+'"><stop stop-color="'+c+'" stop-opacity=".96"/><stop offset=".18" stop-color="'+c+'" stop-opacity=".48"/><stop offset=".54" stop-color="'+c+'" stop-opacity=".12"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient>').join('')}
  </defs>
  <g class="brainart" pointer-events="none">
   <g fill="var(--ink)">${stars}</g>
   <g transform="translate(510 385)">
    <circle r="396" fill="url(#sunAir)"/>
    <g fill="none" stroke="#c89d60"><circle r="374" opacity=".37" stroke-dasharray="1 8"/><circle r="327" opacity=".27" stroke-dasharray="1 4"/></g>
    <g class="sunRays">${rays}</g>
    <circle r="273" stroke="#ffc464" stroke-width="9" opacity=".56" filter="url(#sunBlur)"/>
    <circle r="275" fill="url(#sunDisc)" stroke="#ffe0a1" stroke-width="2.6"/>
    <g fill="none">
     <circle r="270" stroke="#e8b664" stroke-width="1.3"/><circle r="258" stroke="#fed092" opacity=".6"/>
     <circle r="250" stroke="#f6cf84" opacity=".3"/>${rings}
     <circle r="71" stroke="#ffd387" stroke-dasharray="1 5" opacity=".64"/>
    </g>
    <circle r="94" fill="url(#sunFlare)"/>
    <circle r="55" fill="none" stroke="#ffde8c" stroke-width="1.5"/>
    <circle r="48" fill="#ffde8c" stroke="#fff1ba" stroke-width="1.4"/>
    <circle cx="-3" cy="2" r="43" fill="url(#sunCore)" stroke="#ffe6aa"/>
   </g>
   <path d="${marks}" stroke="#f5c376" stroke-width="1.25" fill="none"/>
   <g fill="none">${traces}</g>
  </g>`
 }
 // Cache a route for each actual connection. The first curve clears the
 // eclipse. A local adjustment then leaves space around unrelated scenes.
 const routes=new Map();
 function routePath(x,y){
  const key=x+'-'+y;
  if(routes.has(key))return routes.get(key);
  const [u,v]=loc(x),[a,b]=loc(y),length=Math.hypot(u-a,v-b);
  const nx=(v-b)/length,ny=(a-u)/length;
  const projected=((cx-u)*(a-u)+(cy-v)*(b-v))/length;
  const offset=(u-cx)*nx+(v-cy)*ny;
  let bend=Math.min(43,length*.17)*((x+y)%2===0?1:-1);
  if(projected>0&&projected<length&&Math.abs(offset)<99){
   const t=projected/length;
   bend=(Math.sign(offset)||1)*Math.max(14,(85-Math.abs(offset))/(3*t*(1-t)))
  }
  // With monotone progress along the chord, a scene only needs a
  // clearance check near its projection onto the chord.
  const stops=[];
  for(const [id,[px,py]] of positions){
   if(id===x||id===y)continue;
   const along=(px-u)*ny-(py-v)*nx,side=(px-u)*nx+(py-v)*ny;
   const clearance=hubs[group(id)]===id?18:14;
   if(along < -clearance || along > length+clearance)continue;
   if(side<Math.min(0,bend*.75)-48 || side>Math.max(0,bend*.75)+48)continue;
   stops.push([along,side,clearance])
  }
  const count=Math.ceil(length/8),step=length/count;
  const shift=Array.from({length:count+1},(_,i)=>3*bend*(i/count)*(1-i/count));
  for(let pass=0;pass<6;pass++){
   let adjusted=false;
   for(const [along,side,r] of stops){
    const center=Math.round(along/step);
    const sign=(shift[Math.min(count,Math.max(0,center))]-side)>=0?1:-1;
    let push=0;
    for(let i=Math.max(1,center-3);i<=Math.min(count-1,center+3);i++){
     const delta=i*step-along;
     if(Math.abs(delta)>r)continue;
     const margin=Math.sqrt(r*r-delta*delta)-sign*(shift[i]-side);
     if(margin>push)push=margin
    }
    if(push<.2)continue;
    adjusted=true;
    for(let i=Math.max(1,center-5);i<=Math.min(count-1,center+5);i++){
     const t=Math.abs(i*step-along)/44;
     if(t<1)shift[i]+=sign*push*(.5+.5*Math.cos(t*Math.PI))
    }
   }
   if(!adjusted)break
  }
  // Join the displaced points with continuous quadratic curves.
  let d='M'+pt(u,v),p=[u,v];
  for(let i=1;i<count;i++){
   const q=[zip(u,a,i/count)+nx*shift[i],zip(v,b,i/count)+ny*shift[i]];
   if(i>1)d+='Q'+pt(...p)+' '+pt((p[0]+q[0])/2,(p[1]+q[1])/2);
   p=q
  }
  d+='Q'+pt(...p)+' '+pt(a,b);
  routes.set(key,d);
  return d
 }

 function labels(){
  return bands.map(({g,start,end,side,y})=>{
   const left=side<0,x=left?20:1000,theta=(start+end)/2;
   const [u,v]=arc(276,theta),w=169;
   const elbow=left?Math.max(176,u-50):Math.min(844,u+50);
   const line='M'+pt(x,y+12)+'H'+elbow+'L'+pt(u,v);
   const count=byGroup(g).length;
   return `<g class="brainlabel" data-g="${g}" style="color:${color[g]}" role="button" tabindex="0" aria-label="${groups[g]}, ${count} entries">
    <g pointer-events="none"><path d="${line}" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".65"/><circle cx="${u}" cy="${v}" r="3.7" fill="currentColor" stroke="var(--ground)" stroke-width="1.4"/></g>
    <g transform="translate(${x} ${y})" text-anchor="${left?'start':'end'}"><rect x="${left?-6:-w}" y="-37" width="${w+6}" height="55" fill="transparent"/>
    <text y="-22" fill="currentColor" font-size="12" font-weight="600" letter-spacing="1.35">${g<7?'0'+g+'  /  ':''}${count} ${g<7?'SCENES':'ENTRIES'}</text>
    <text fill="#f3f4ea" font-size="17.5" font-weight="600">${groups[g]}</text></g></g>`
  }).join('')
 }

 function chart(){
  let flows=E.map(([a,b,k],j)=>'<path id="be'+j+'" d="'+routePath(a,b)+'" stroke="'+hue(a)+'" class="bwire w'+k+(group(a)!=group(b)?' bfar':'')+'"/>').join('');
  let sparks=E.map(([a,b,k],j)=>k==='r'||j%7!==0?'':'<path d="'+routePath(a,b)+'" pathLength="100" stroke="'+hue(a)+'" class="bspark" style="animation-delay:-'+((j*37)%95)/10+'s"/>').join('');
  let points=nums.map(i=>{
   let g=group(i),h=hubs[g]===i,big=h||edges(i).length>5,r=h?8.2:big?6.6:5.3;
   return '<g id="bn'+i+'" class="bpoint'+(h?' bhub':'')+'" transform="translate('+loc(i).join(' ')+')" style="color:'+hue(i)+'" data-p="'+i+'" role="button" tabindex="0" aria-label="Entry '+i+' · '+esc(name(i))+'">'+
   '<circle r="'+(h?50:big?32:21)+'" fill="url(#bsh'+g+')" pointer-events="none"/>'+
   (h?'<circle r="16" stroke="currentColor" opacity=".55" fill="none"/><circle r="20" stroke="currentColor" stroke-dasharray="1 4" fill="none"/>':'')+
   '<circle class="bhalo" r="'+(r+3.1)+'" stroke="currentColor" stroke-opacity=".66" fill="none"/><circle r="'+r+'" fill="currentColor" class="bcore"/><circle class="bshine" r="'+(h?5:2.7)+'" fill="#fffeed"/><circle class="bring" r="14.5" fill="none" stroke="#fff4cc" stroke-width="1.8"/><text class="bnum" y="3" text-anchor="middle" fill="var(--recess)" font-size="8.2" font-weight="800">'+num(i)+'</text><circle r="16" fill="transparent"/></g>'
  }).join('');
  return '<svg id="brainstage" viewBox="0 0 1020 770" aria-label="Interactive sun map of all 97 guide entries" xmlns="http://www.w3.org/2000/svg">'+artwork()+'<g id="bwires" fill="none" pointer-events="none">'+flows+sparks+'</g><g id="bactive" pointer-events="none" fill="none"></g>'+points+labels()+'</svg>'
 }

 const badge=i=>'<span style="--chapter:'+hue(i)+'" class="bno">'+num(i)+'</span>';
 function sceneBtn(i,note='',small=false){
  return '<button class="bscene'+(small?' bsmall':'')+'" data-hover="'+i+'" onclick="brain.pick('+i+')">'+badge(i)+'<span>'+esc(name(i))+(note?'<small>'+esc(note)+'</small>':'')+'</span><span class="bchev">›</span></button>'
 }
 const tabbtn=(v,label)=>btn(label,"brain.swap('"+v+"')",'btab'+(mode==v?' bsel':''));
 function start(id){
  if(id){if(sel!==id){prev=[];sel=Number(id);grp=0}mode='tree'}
  main.innerHTML='<div id="bframe"><div class="bbar"><div class="bbarL"><div id="bmodes"></div><span class="bstat">'+nums.length+' entries  /  '+E.length+' connections</span></div>'+
  '<div class="bbarR"><div class="bsearch"><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="1.5"><circle cx="6" cy="6" r="4.7"/><path d="M10 10l5 5"/></svg><input type="search" id="bquery" autocomplete="off" placeholder="Find a scene, person or item…" aria-label="Find a scene, person or item"><div id="bhits" hidden></div></div>'+
  '<button class="breset" onclick="brain.reset()">Reset map</button></div></div><div class="bmain"><div class="bcanvas" id="bcanvas"><div id="bsvg">'+chart()+'</div><div id="btree" hidden></div><div id="bpins"></div>'+
  '<div class="btools" id="btools"><button aria-label="Zoom out" title="Zoom out" onclick="brain.scale(0.8)">−</button><button aria-label="Fit the map" title="Fit the map" id="bfit" onclick="brain.fit()">100%</button><button aria-label="Zoom in" title="Zoom in" onclick="brain.scale(1.25)">+</button></div><div id="btip" hidden></div></div><aside id="bside"></aside></div></div>';
  wire(); if(mode==='map'&&grp)frameGroup(grp);else fit();render()
 }
 function remember(){
  prev.push([sel,grp,mode,zoom,ox,oy]);if(prev.length>60)prev.shift();
 }
 function back(){
  if(!prev.length)return reset();
  [sel,grp,mode,zoom,ox,oy]=prev.pop();render();camera()
 }
 function reset(){
  sel=0;grp=0;mode='map';prev=[];clearQuery();fit();render()
 }
 function swap(k){
  if(mode===k)return;
  remember();mode=k;clearQuery();if(mode==='tree'&&!sel){sel=hubs[grp]||54;grp=0}
  if(mode==='map')fit();render()
 }
 function pick(i,tree=false,canvas=false){
  i=+i;if(sel===i&&mode==='map'&&canvas){swap('tree');return}
  if(sel!==i||grp||tree&&mode!=='tree')remember();
  if(tree)mode='tree';sel=i;grp=0;clearQuery();if(!canvas&&mode==='map'&&zoom>1)fit();render()
 }
 function focus(g){
  remember();grp=+g;sel=0;mode='map';clearQuery();frameGroup(grp);render()
 }
 function render(){
  if(!Q())return;hover=0;$('btip').hidden=true;
  $('bframe').classList.toggle('treeon',mode==='tree');$('bmodes').innerHTML=tabbtn('map','Brain map')+tabbtn('tree','Branch view');
  $('btree').hidden=mode!=='tree';$('bsvg').hidden=mode!=='map';$('btools').hidden=mode!=='map';
  if(mode==='tree'){$('bpins').innerHTML='';tree()}else{camera();highlight()}
  let a=$('bside');a.innerHTML=sidebar();a.scrollTop=0;
  if(window.innerWidth<=940&&$('bframe').getBoundingClientRect().top<40)window.scrollTo(0,0)
 }
 function section(label,body){return '<div class="bgroup"><div class="bcap">'+esc(label)+'</div>'+body+'</div>'}
 function sidebar(){
  const crumb=prev.length?btn('‹  Back','brain.back()','bback'):'',top=sel||grp?'<div class="bcrumb">'+crumb+btn('All scenes','brain.reset()','bback')+'</div>':'';
  if(!sel&&!grp){
   return '<div class="bcap bshinecap">DARK EARTH   /   1.1</div><h2>Follow a choice</h2><p>Choose a glowing point to see its connections. Select it again to open its branches. Click a section name to zoom in.</p>'+
    '<button class="bfeatured" onclick="brain.pick(54,true)"><span class="bcap">Explore a fork</span><strong>Who dies at the Well?</strong><span>Trace both paths &nbsp; →</span></button>'+
    section('Try a different path',sceneBtn(56,'What if Jenna is dead?')+sceneBtn(39,'Three ways to reach Sadak')+sceneBtn(71,'Lodar’s counter and the helmet')+sceneBtn(30,'What changes without Danrys?'))+
    '<details class="bhelp"><summary>How to read this map</summary><p>Each point is a numbered guide entry. The colored arcs around the sun match the section labels. The 198 connections are hand-selected links between those entries. They cover consequences, useful next steps and related scenes. They do not prove every possible sequence.</p><p>Pick a section name to zoom in, then choose a point. Drag to move the map, or use the zoom buttons. The branch view spells out the links. Open the guide entry for dialogue, checks and sources.</p></details>'
  }
  if(grp)return top+'<div class="bcap" style="color:'+color[grp]+'">Section '+num(grp)+' · '+byGroup(grp).length+' entries</div><h2>'+groups[grp]+'</h2><p>Pick a scene from this section. The numbers match the guide.</p>'+byGroup(grp).map(i=>sceneBtn(i,'',true)).join('');
  let c=cards[sel-1],links=edges(sel),es=sortEdges(sel),outcomes=c[3].map(([label,body],n)=>'<details class="bout" '+(mode==='tree'&&n===0?'open':'')+'><summary>'+esc(label)+'</summary><p>'+esc(body)+'</p></details>').join('');
  return top+'<button class="bcap bchapter" style="color:'+hue(sel)+'" onclick="brain.focus('+group(sel)+')">'+num(sel)+' &nbsp; / &nbsp; '+groups[group(sel)]+' ↗</button><h2>'+esc(c[2])+'</h2><p class="bloc">'+c[1].map(i=>pop('room',i,places[i],'bback')).join(' · ')+'</p>'+
   '<div class="bopen">'+(mode==='map'?btn('See branches →',"brain.swap('tree')",'bprimary'):btn('Show on map',"brain.swap('map')",'bsecondary'))+btn('Open in explorer',"go('explorer',"+sel+")",mode==='map'?'bsecondary':'bprimary')+btn('Dialogue ↗',"go('explorer',"+sel+",'dialogue')",'bsecondary')+'</div>'+
   (mode==='map'?section(links.length+' connections',es.flat().map(e=>sceneBtn(rel(e,sel),e[2]==='r'?'Related scene':e[0]===sel?'→ '+e[3]:'← '+e[3])).join('')):'')+
   section(group(sel)>6?'Events & variations':'Choices & outcomes',outcomes)+
   (c[4].length?section('Dialogue & film cues','<div class="bcues">'+c[4].map(token).join('')+'</div>'):'')
 }
 function sortEdges(i){
   let a=[],b=[];
   for(let e of edges(i))if(e[2]!=='r')(e[1]===i?a:b).push(e);
   for(let e of edges(i))if(e[2]==='r')(a.length<b.length?a:b).push(e);
   return [a,b]
 }
 function tree(){
  let [a,b]=sortEdges(sel),c=cards[sel-1],treeEl=$('btree');
  function branch(e){
   let i=rel(e,sel),k=e[2];
   return '<button class="bbranch b'+k+'" data-rel="'+k+'" style="--c:'+hue(i)+'" onclick="brain.pick('+i+')"><span class="bbranchTitle">'+badge(i)+' <b>'+esc(name(i))+'</b></span><span class="bnote">'+(k==='r'?'Related · ':k==='s'?'Next step · ':'')+esc(e[3])+'</span></button>'
  }
  treeEl.innerHTML='<div class="btreetop"><div><span class="bcap">Connections &nbsp; / &nbsp; '+num(sel)+'</span><h2>'+esc(name(sel))+'</h2></div><div class="blegend"><span>Consequence</span><span>Next step</span><span>Related</span></div></div>'+
  '<div class="btbody" id="btbody" style="--c:'+hue(sel)+'"><div class="btrow"><div class="bcap">What leads here</div><div class="bcap">Selected scene</div><div class="bcap">What follows</div></div>'+
  '<div class="btgrid" id="btgrid"><svg id="btpaths" aria-hidden="true"></svg><div class="barm bleft">'+(a.length?a.map(branch).join(''):'<p class="bempty">No earlier link mapped</p>')+'</div>'+
  '<button class="bcenter" id="bcenter" onclick="openNote(\'card\','+(sel-1)+')"><span class="bseal">'+num(sel)+'</span><strong>'+esc(name(sel))+'</strong><span class="bnudge">Open guide ↗</span></button>'+
  '<div class="barm bright">'+(b.length?b.map(branch).join(''):'<p class="bempty">No later link mapped</p>')+'</div></div></div><div class="bcaption">Follow any connected scene to redraw its branches. Dotted links compare scenes without implying an order.</div>';
  treeEl.scrollTop=0;drawTree()
 }
 function drawTree(){
  if(!Q()||mode!=='tree')return;
  const R=id=>$(id).getBoundingClientRect(),g=R('btgrid'),c=R('bcenter'),r=isStacked(),curve=(x,y,u,v)=>r?'M'+pt(x,y)+'C'+pt(x,(y+v)/2)+' '+pt(u,(v+y)/2)+' '+pt(u,v):'M'+pt(x,y)+'C'+pt((x+u)/2,y)+' '+pt((x+u)/2,v)+' '+pt(u,v);
  let lines='<defs><marker id="bmarr" markerWidth="6" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0L6 3.5L0 7Z" fill="var(--ink)"/></marker></defs>';
  for(let el of $('btgrid').querySelectorAll('.bbranch')){
   let other=el.getBoundingClientRect(),left=el.parentNode.classList.contains('bleft'),a=left?other:c,b=left?c:other,
   x=(r?a.left+a.width/2:a.right)-g.left,y=(r?a.bottom:a.top+a.height/2)-g.top,
   u=(r?b.left+b.width/2:b.left-2)-g.left,v=(r?b.top-2:b.top+b.height/2)-g.top,
   key=el.dataset.rel;
   if(r){
    let idx=[...el.parentNode.children].indexOf(el),count=el.parentNode.children.length,tx=(idx+1)*g.width/(count+1);
    if(left){x=tx;y=el.parentNode.getBoundingClientRect().bottom-g.top}else{u=tx;v=el.parentNode.getBoundingClientRect().top-g.top-2}
   }
   lines+='<path d="'+curve(x,y,u,v)+'" fill="none" stroke="'+(key==='c'?'#d9b677':key==='s'?'#75cec8':'#a2b3c5')+'" stroke-width="1.7" '+(key==='r'?'stroke-dasharray="3 5"':'marker-end="url(#bmarr)"')+'/>'
  }
  $('btpaths').innerHTML=lines
 }
 function isStacked(){return window.innerWidth<=720}
 function clearQuery(){
  if($('bquery')){$('bquery').value='';$('bhits').hidden=true}
 }
 function search(){
  let query=$('bquery').value.trim(),hits=$('bhits'),a=nums.filter(i=>find([num(i),name(i),cardText(i-1)].join(' '),query)),score=i=>(String(i)===query||num(i)===query)?3:find(name(i),query)?2:find(cards[i-1][2],query)?1:0;
  a.sort((x,y)=>score(y)-score(x));
  hits.hidden=!query;hits.innerHTML='<div class="bcap">'+a.length+' matching entries</div>'+(a.length?a.map(i=>sceneBtn(i,groups[group(i)])).join(''):'<p>Try a shorter name or an entry number.</p>');hits.scrollTop=0
 }


 function highlight(i=sel){
  if(!Q())return;
  let section=!i&&grp,ids=new Set(i?[i,...edges(i).map(e=>rel(e,i))]:section?byGroup(grp):nums),active=!!(i||section);
  $('brainstage').classList.toggle('bfocused',active);
  for(let n of nums){
   let el=$('bn'+n);
   el.classList.toggle('bmuted',!ids.has(n));el.classList.toggle('bself',i===n);
   el.classList.toggle('bnear',active&&ids.has(n)&&n!==i)
  }
  let str='';
  if(active)E.forEach(([a,b,k],j)=>{
   if(i?i!==a&&i!==b:!ids.has(a)||!ids.has(b))return;
   let d=$('be'+j).getAttribute('d'),c=hue(a===i?b:a);
   str+='<path d="'+d+'" stroke="'+c+'" stroke-width="'+(i?2.3:1.55)+'" '+(k=='r'?'stroke-dasharray="3 5"':'')+' opacity=".95"/>';
   if(i&&k!=='r')str+='<path d="'+d+'" pathLength="100" stroke="#fff" stroke-dasharray="3 97" class="bpulse" stroke-width="2.6"/>'
  });$('bactive').innerHTML=str
 }
 function camera(){
  if(!Q())return;
  ox=Math.min(1020-510/zoom,Math.max(510/zoom,ox));oy=Math.min(770-385/zoom,Math.max(385/zoom,oy));
  $('brainstage').setAttribute('viewBox',[ox-510/zoom,oy-385/zoom,1020/zoom,770/zoom].join(' '));
  $('brainstage').classList.toggle('bzoom',zoom>1.3||!!grp);
  $('bfit').textContent=Math.round(zoom*100)+'%';pins();
 }
 function pins(){
  let stage=Q(),box=$('bpins');if(!box||!stage||mode!=='map')return;
  box.innerHTML='';box.style.visibility='';
  if(!sel||drag)return;
  let width=stage.clientWidth,height=stage.clientHeight,size=Math.min(width/1020,height/770)*zoom,chosen=uniq([sel,...edges(sel).map(e=>rel(e,sel))]);
  if(width<540)chosen=[sel];
  let pts=chosen.map(i=>{
   let [a,b]=loc(i);return [i,(a-ox)*size+width/2,(b-oy)*size+height/2]
  }).filter(([,x,y])=>x>=2&&x<=width-2&&y>=2&&y<=height-2);
  let taken=pts.map(([i,x,y])=>{let r=(i===sel?15:10)*size;return [x-r,y-r,x+r,y+r]});
  taken.push([0,height-56,160,height]);
  if(zoom<=1.3){
   let rect=stage.getBoundingClientRect();
   for(let label of stage.querySelectorAll('.brainlabel text:last-child')){
    let b=label.getBoundingClientRect();taken.push([b.x-rect.x,b.y-rect.y-23,b.right-rect.x,b.bottom-rect.y+10])
   }
  }
  let paths=[];
  for(let [i,x,y] of pts){
   let el=document.createElement('button');el.className='bpin'+(i===sel?' bpinmain':'');el.style.setProperty('--pin',hue(i));
   el.innerHTML=badge(i)+' '+esc(name(i));el.tabIndex=-1;el.dataset.pin=i;el.onclick=()=>pick(i,false,true);
   box.append(el);
   let w=el.offsetWidth,h=el.offsetHeight,dir=x<width/2?-1:1,found=false;
   for(let q=0;q<7&&!found;q++){
    let rad=(i===sel?19:14)*size+4+q*18,dirs=[[dir,0],[-dir,0],[0,-1],[0,1],[dir,-1],[dir,1],[-dir,-1],[-dir,1]];
    if(i===sel)dirs.unshift([0,-1]);
    for(let [dx,dy] of dirs){
     let l=x+dx*(rad+w/2)-w/2,t=y+dy*(rad+h/2)-h/2;
     if(l<6||t<6||l+w>width-6||t+h>height-6||taken.some(([a,b,c,d])=>l<c+3&&l+w>a-3&&t<d+3&&t+h>b-3))continue;
     taken.push([l,t,l+w,t+h]);el.style.left=l+'px';el.style.top=t+'px';found=true;
     let u=Math.min(l+w,Math.max(x,l)),v=Math.min(t+h,Math.max(y,t));
     paths.push('<path d="M'+pt(x,y)+' L'+pt(u,v)+'" stroke="'+hue(i)+'" opacity=".8" stroke-dasharray="2,2"/>');break
    }
   }
   if(!found)el.remove()
  }
  box.insertAdjacentHTML('afterbegin','<svg width="100%" height="100%">'+paths.join('')+'</svg>')
 }
 function frameGroup(g){
   let pts=byGroup(g).map(loc),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),min=Math.min,max=Math.max;
   ox=(min(...xs)+max(...xs))/2;oy=(min(...ys)+max(...ys))/2;
   zoom=Math.min(2.4,890/(max(...xs)-min(...xs)+160),710/(max(...ys)-min(...ys)+130));
   zoom=Math.max(1.05,zoom);camera()
 }
 function fit(){zoom=1;ox=510;oy=385;camera()}
 function scale(factor,clientX,clientY){
  let old=zoom;zoom=Math.min(4,Math.max(1,zoom*factor));
  if(clientX!==undefined){
    const bounds=Q().getBoundingClientRect(),m=Math.max(1020/bounds.width,770/bounds.height);
    ox+=(clientX-bounds.x-bounds.width/2)*m*(1/old-1/zoom);oy+=(clientY-bounds.y-bounds.height/2)*m*(1/old-1/zoom)
  }else if(sel&&zoom>old&&old===1){[ox,oy]=loc(sel)}
  camera()
 }
 function preview(i,tip){
  if(!Q()||mode!=='map'||drag)return;
  hover=i;
  let pinned=sel&&$('bpins').querySelector('[data-pin="'+i+'"]');
  highlight(pinned?sel:i||sel);
  let t=$('btip');$('bpins').style.visibility=i&&!pinned?'hidden':'';t.hidden=!i||!tip||!!pinned;if(t.hidden)return;
  let p=$('bn'+i).getBoundingClientRect(),canvas=$('bcanvas').getBoundingClientRect();
  t.innerHTML=badge(i)+' '+esc(name(i))+'<small>'+edges(i).length+' connections · '+groups[group(i)]+'</small>';
  let left=p.left+p.width/2-canvas.x-t.offsetWidth/2,top=p.top+p.height/2-canvas.y-22-t.offsetHeight;
  t.style.left=Math.max(5,Math.min(canvas.width-t.offsetWidth-5,left))+'px';t.style.top=(top<0?top+48+t.offsetHeight:top)+'px'
 }
 function wire(){
  let stage=Q(),searchbox=$('bquery');
  searchbox.oninput=search;searchbox.onfocus=search;
  searchbox.onkeydown=e=>{
    if(e.key==='Escape'){clearQuery();return}
    if(e.key==='Enter'||e.key==='ArrowDown'){let first=$('bhits').querySelector('button');if(first&&!$('bhits').hidden){e.preventDefault();e.key==='Enter'?first.click():first.focus()}}
  };
  $('bframe').addEventListener('focusout',e=>{if(!e.relatedTarget?.closest('.bsearch')&&e.target.closest('.bsearch'))$('bhits').hidden=true});
  $('bframe').addEventListener('pointerdown',e=>{if(!e.target.closest('.bsearch'))$('bhits').hidden=true});
  stage.addEventListener('click',e=>{if(noClick)return;let p=e.target.closest('[data-p]'),g=e.target.closest('[data-g]');if(p)pick(+p.dataset.p,false,true);else if(g)focus(+g.dataset.g)});
  stage.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
  stage.addEventListener('pointerover',e=>{let p=e.target.closest('[data-p]');if(p&&e.pointerType!=='touch'&&+p.dataset.p!==hover)preview(+p.dataset.p,true)});
  stage.addEventListener('pointerout',e=>{if(hover&&e.target.closest('[data-p]')!==e.relatedTarget?.closest?.('[data-p]'))preview(0)});
  stage.onfocusin=e=>{if(e.target.dataset.p&&e.target.matches(':focus-visible'))preview(+e.target.dataset.p,true)};
  stage.onfocusout=()=>{if(hover)preview(0)};
  $('bside').onpointerover=e=>{let p=e.target.closest('[data-hover]');if(p&&e.pointerType!=='touch'&&+p.dataset.hover!==hover)preview(+p.dataset.hover,true)};
  $('bside').onpointerout=e=>{if(hover&&e.target.closest('[data-hover]')!==e.relatedTarget?.closest?.('[data-hover]'))preview(0)};
  stage.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey){e.preventDefault();scale(e.deltaY>0?.87:1.15,e.clientX,e.clientY)}},{passive:false});
  stage.onpointerdown=e=>{
    noClick=false;if(e.button!==0||zoom===1)return;
    let r=stage.getBoundingClientRect();drag=[e.clientX,e.clientY,ox,oy,Math.max(1020/r.width,770/r.height)/zoom]
  };
  stage.onpointermove=e=>{
   if(!drag)return;
   let [x,y,a,b,m]=drag;if(Math.hypot(e.clientX-x,e.clientY-y)<5&&!noClick)return;
   stage.setPointerCapture(e.pointerId);noClick=true;ox=a-(e.clientX-x)*m;oy=b-(e.clientY-y)*m;$('btip').hidden=true;camera()
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=()=>{drag=null;if(noClick){preview(0);pins();setTimeout(()=>{noClick=false},100)}};
  stage.onpointerleave=()=>{if(!noClick)drag=null}
 }
 window.addEventListener('resize',()=>{if(Q()){drawTree();pins()}});
 window.addEventListener('hashchange',()=>{if(location.hash==='#brain'&&view!=='brain')go('brain')});
 window.addEventListener('keydown',e=>{
  if(!Q()||document.querySelector('dialog[open]')||e.target.tagName==='INPUT'||e.altKey||e.ctrlKey)return;
  if(e.key==='Escape'){if(!$('bhits').hidden)clearQuery();else if(prev.length)back();else reset()}
 });
 return {start,pick,focus,back,reset,swap,fit,scale,snapshot:()=>[sel,mode,grp,prev,zoom,ox,oy],resume:a=>{[sel,mode,grp,prev,zoom,ox,oy]=a;render();camera()}}
})();
