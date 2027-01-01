// Original game art. Decode each mesh once, then only draw when a view changes.
const gallery = (() => {
 const available=new Set(MESHES), models=new Map(), maps=new Map();
 const keyFor=(kind,id)=>(kind==='person'?'P':'OB')+num(id);
 const path=file=>'/gallery/'+file;
 const clamp=(a,b,c)=>Math.min(c,Math.max(a,b));
 const nameOf=key=>key[0]==='P'?people[+key.slice(1)]:obj[+key.slice(2)];
 const sv=lines=>'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+lines+'"/></svg>';
 const glyph={large:'M9 4H4V9M15 4H20V9M9 20H4V15M15 20H20V15',left:'M15 5L8 12L15 19',right:'M9 5L16 12L9 19',less:'M5 12H19',more:'M5 12H19M12 5V19',home:'M3 11A9 9 0 1 1 5 18M3 4V11H10',grid:'M12 2L22 18H2ZM12 2V12L2 18M12 12L22 18'};
 function control(action,tip,label=''){
  return '<button type="button" data-do="'+action+'" aria-label="'+tip+'" title="'+tip+'">'+sv(glyph[action])+label+'</button>'
 }
 async function imageMap(file){
  const img=new Image();img.src=path(file);
  await img.decode();
  const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
  c.width=img.width;c.height=img.height;
  ctx.drawImage(img,0,0);
  return ctx.getImageData(0,0,c.width,c.height)
 }
 function texture(file){
  if(!maps.has(file))maps.set(file,imageMap(file));
  return maps.get(file)
 }
 async function read(key){
  const res=await fetch(path(key+'.mesh'));
  if(!res.ok)throw Error(key);
  const bytes=new DataView(await res.arrayBuffer());
  let at=0;
  function u8(){return bytes.getUint8(at++)}
  function u16(){const v=bytes.getUint16(at,true);at+=2;return v}
  function f32(){const v=bytes.getFloat32(at,true);at+=4;return v}
  const nv=u16(),nf=u16(),v=[],faces=[],sheets=[null];
  for(let i=0;i<nv;i++)v.push([f32(),f32(),f32()]);
  for(let i=0;i<nf;i++){
   const n=u8(),slot=u8(),b=u8(),g=u8(),r=u8();at++;
   if(slot&&!sheets[slot])sheets[slot]=texture((slot===1?'OBJETS':key)+'.gif');
   const points=[];
   for(let j=0;j<n;j++)points.push([u16(),f32(),f32()]);
   faces.push({slot,r,g,b,points})
  }
  return {v:project(v,...openingAngle(key)).map(([x,y,z])=>[x,-y,z]),faces,sheets:await Promise.all(sheets)}
 }
 function load(key){
  if(!models.has(key))models.set(key,read(key));
  return models.get(key)
 }

 // Orthographic software rasterizer. Depth testing keeps overlapping limbs and
 // double-sided props intact on PCs without WebGL hardware acceleration.
 function triangle(output,depth,w,h,points,face,tex,i,j,k,grid){
  const f=face.points, a=points[f[i][0]],b=points[f[j][0]],c=points[f[k][0]];
  const x0=a[0],y0=a[1],z0=a[2],dx=b[0]-x0,dy=b[1]-y0,dz=b[2]-z0;
  const ex=c[0]-x0,ey=c[1]-y0,ez=c[2]-z0;
  const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;
  if(Math.abs(nz)<0.00001)return;
  const left=Math.max(0,Math.ceil(Math.min(x0,b[0],c[0]))),right=Math.min(w-1,Math.floor(Math.max(x0,b[0],c[0])));
  const top=Math.max(0,Math.ceil(Math.min(y0,b[1],c[1]))),bottom=Math.min(h-1,Math.floor(Math.max(y0,b[1],c[1])));
  if(left>right||top>bottom)return;
  const inv=1/nz, len=Math.hypot(nx,ny,nz), direction=Math.sign(nz)/len;
  const key=(-.4*nx-.65*ny+.65*nz)*direction, rim=1-nz*direction;
  const light=.73+.43*Math.max(0,key)+.12*rim;
  const u0=f[i][1],v0=f[i][2],du=f[j][1]-u0,dv=f[j][2]-v0,eu=f[k][1]-u0,ev=f[k][2]-v0;
  const tw=tex?.width, th=tex?.height, pixels=tex?.data;
  const area1=grid?Math.hypot(ex,ey)*Math.abs(inv):0,area2=grid?Math.hypot(dx,dy)*Math.abs(inv):0;
  const area3=grid?Math.hypot(dx-ex,dy-ey)*Math.abs(inv):0;
  for(let y=top;y<=bottom;y++){
   let p=y*w+left;
   for(let x=left;x<=right;x++,p++){
    const s=((x-x0)*ey-(y-y0)*ex)*inv;
    if(s<-.00001||s>1.00001)continue;
    const t=((y-y0)*dx-(x-x0)*dy)*inv;
    if(t<-.00001||s+t>1.00001)continue;
    const z=z0+dz*s+ez*t;
    if(z<depth[p])continue;
    depth[p]=z;
    const out=p*4;
    let r=face.r,g=face.g,b=face.b;
    if(tex){
     const u=clamp(0,Math.floor(u0+du*s+eu*t+.5),tw-1),v=clamp(0,Math.floor(v0+dv*s+ev*t+.5),th-1);
     const pos=4*(u+v*tw);
     r=pixels[pos];g=pixels[pos+1];b=pixels[pos+2]
    }
    const edge=grid&&(s<area1||t<area2||1-s-t<area3);
    output[out]=edge?155:r*light+rim*7;
    output[out+1]=edge?235:g*light+rim*10;
    output[out+2]=edge?220:b*light+rim*13;
    output[out+3]=255
   }
  }
 }
 function project(v,yaw,pitch,roll){
  const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  return v.map(([x,y,z])=>{
   const u=x*ca+z*sa, dep=z*ca-x*sa, t=y*cb-dep*sb;
   return [u*cr-t*sr,-u*sr-t*cr,y*sb+dep*cb]
  })
 }
 function bounds(points,i){
  let lo=Infinity,hi=-Infinity;
  for(const p of points){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i])}
  return [hi-lo,(lo+hi)/2]
 }
 // The inventory files use different local axes. Start on legible faces of
 // documents, coins and clothing. Subsequent motion is in screen space.
 function openingAngle(key){
  if(key.startsWith('P'))return [-.34,.045,0];
  const angles={
   1:[-.34,.2,-.08],3:[-1.42,.3,.28],4:[-1.25,-.6,.1],
   9:[-1.35,.2,.9],14:[-2,.4,0],21:[.36,.22,.07],22:[-.2,-1.28,0],
   23:[-1.25,.25,1.76],24:[-.35,.2,.05],25:[-1.84,.16,-1.42],
   29:[-.2,-1.28,.25],31:[-.2,-1.28,.24],32:[-1.24,.27,1.67],
   35:[-1.24,.27,1.7],39:[-.35,.2,-.13],42:[-1.25,.12,-1.3],
   43:[-1.8,.12,-.14],46:[1.23,.25,.12],48:[-.2,-1.28,.25],
   52:[1.78,-.31,.2],60:[1.18,.19,-.09],65:[-1.18,.45,.06],
   66:[-1.26,.26,1.74],68:[-1.24,.27,1.7],71:[1.8,-.4,-.14],
   77:[-.2,-1.28,0],84:[1.8,-.4,0],85:[1.8,-.4,0],87:[.33,.16,.08]
  };
  return angles[+key.slice(2)]||[-1.22,.28,.28]
 }
 function pose(){
  return {yaw:0,pitch:0,roll:0,zoom:1,grid:false,x:0,y:0}
 }
 function draw(canvas,model,state,thumb){
  const {v,faces,sheets}=model;
  const ratio=thumb?2:Math.min(2,Math.max(1.35,devicePixelRatio));
  const w=Math.min(1800,Math.round(canvas.clientWidth*ratio)),h=Math.min(1450,Math.round(canvas.clientHeight*ratio));
  if(!w||!h)return false;
  const ctx=canvas.getContext('2d');
  if(canvas.width!==w||canvas.height!==h||!canvas.frame){
   canvas.width=w;canvas.height=h;
   canvas.frame=ctx.createImageData(w,h);canvas.depth=new Float32Array(w*h)
  }
  const pixels=canvas.frame.data, depth=canvas.depth;
  depth.fill(-Infinity);pixels.fill(0);
  const points=project(v,state.yaw,state.pitch,state.roll);
  const [width,cx]=bounds(points,0),[height,cy]=bounds(points,1);
  const maxScale=Math.min(w/bounds(v,0)[0],h/bounds(v,1)[0]);
  const scale=(thumb ? .89 : .86)*state.zoom*Math.min(w/width,h/height,maxScale);
  for(const p of points){
   p[0]=(p[0]-cx)*scale+w*(.5+state.x);
   p[1]=(p[1]-cy)*scale+h*(.5+state.y);
   p[2]*=scale
  }
  for(const face of faces){
   const sheet=sheets[face.slot];
   triangle(pixels,depth,w,h,points,face,sheet,0,1,2,state.grid);
   if(face.points.length===4)triangle(pixels,depth,w,h,points,face,sheet,0,2,3,state.grid)
  }
  ctx.putImageData(canvas.frame,0,0);
  return true
 }

 const lazy=new IntersectionObserver(events=>{
  for(const entry of events)if(entry.isIntersecting&&entry.target.isConnected){
   lazy.unobserve(entry.target);
   entry.target.prepare()
  }
 },{rootMargin:'180px'});
 const sizing=new ResizeObserver(rows=>{for(const r of rows)r.target.refresh()});
 class Model extends HTMLElement {
  connectedCallback(){
   this.key=this.dataset.key;
   this.thumb=this.hasAttribute('small');
   this.state=this.state||pose();
   const compact=this.thumb;
   this.innerHTML='<div class="gStage"><canvas aria-label="'+esc(nameOf(this.key))+' 3D model" '+(compact?'':'tabindex="0"')+'></canvas>'+
    (compact?'':'<span class="gLabel">'+this.key+'.OME</span>'+(this.hasAttribute('big')?'':control('large','Enlarge model')))+
    '</div>'+(compact?'':'<div class="gTools"><span>Drag to rotate · Shift + drag to pan</span><div>'+control('left','Rotate left')+control('right','Rotate right')+control('less','Zoom out')+control('more','Zoom in')+control('grid','Show mesh edges')+control('home','Reset view')+'</div></div>');
   this.canvas=this.querySelector('canvas');
   if(compact)lazy.observe(this);
   else{
    this.prepare();
    this.controls()
   }
  }
  async prepare(){
   try{
    this.data=await load(this.key);
    if(!this.isConnected)return;
    sizing.observe(this);
    this.refresh()
   }catch(error){this.textContent='Preview unavailable';this.dataset.error='true';console.error(error)}
  }
  disconnectedCallback(){
   lazy.unobserve(this);sizing.unobserve(this);cancelAnimationFrame(this.frame)
  }
  refresh(){
   if(!this.data||!this.isConnected)return;
   cancelAnimationFrame(this.frame);
   this.frame=requestAnimationFrame(()=>{
    if(draw(this.canvas,this.data,this.state,this.thumb))this.dataset.ready='true';
    this.querySelector('[data-do="grid"]')?.setAttribute('aria-pressed',String(this.state.grid));
   })
  }
  controls(){
   const c=this.canvas;
   const zoom=(factor,x=0,y=0)=>{
    const state=this.state,value=clamp(.45,state.zoom*factor,6);
    state.x=clamp(-2,(state.x-x)*value/state.zoom+x,2);
    state.y=clamp(-2,(state.y-y)*value/state.zoom+y,2);
    state.zoom=value
   };
   const perform=op=>{
    const st=this.state;
    if(op==='large'){expand(this);return}
    if(op==='home')this.state=pose();
    if(op==='grid')st.grid=!st.grid;
    if(op==='less'||op==='more')zoom(op==='more'?1.25:.8);
    if(op==='left'||op==='right')st.yaw+=op==='right' ? .32 : -.32;
    if(op==='up'||op==='down')st.pitch+=op==='up' ? -.24 : .24;
    this.refresh()
   };
   this.onclick=e=>{const b=e.target.closest('[data-do]');if(b)perform(b.dataset.do)};
   c.onkeydown=e=>{
    const op=({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'more','=':'more','-':'less','0':'home',Home:'home'})[e.key];
    if(op){e.preventDefault();perform(op)}
   };
   let drag;
   c.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    c.focus({preventScroll:true});c.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,st:{...this.state},pan:e.shiftKey};
   };
   c.onpointermove=e=>{
    if(!drag||!c.hasPointerCapture(e.pointerId))return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.pan){
     this.state.x=clamp(-2,drag.st.x+dx/c.clientWidth,2);
     this.state.y=clamp(-2,drag.st.y+dy/c.clientHeight,2)
    }else{
     this.state.yaw=drag.st.yaw+dx*.012;
     this.state.pitch=drag.st.pitch+dy*.012
    }
    this.refresh()
   };
   c.onlostpointercapture=()=>drag=null;
   c.ondblclick=()=>perform('home');
   c.onwheel=e=>{
    if(!this.hasAttribute('big')&&document.activeElement!==c)return;
    e.preventDefault();
    const r=c.getBoundingClientRect();
    zoom(e.deltaY<0?1.13:1/1.13,(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);
    this.refresh()
   }
  }
 }
 customElements.define('de-model',Model);
 class Room extends HTMLElement {
  connectedCallback(){
   this.room=this.dataset.room;
   this.views=CAMERAS[this.room];
   this.at=this.at||0;
   this.innerHTML='<button data-do="large" class="gStill" aria-label="Enlarge background"><img><span>'+sv(glyph.large)+'</span></button>'+
    '<div class="gTools">'+control('left','Previous background')+'<select aria-label="Background camera and variant">'+this.views.map((key,i)=>'<option value="'+i+'">'+key.slice(1,4)+' · Camera '+key[5]+' · Variant '+key.slice(7)+'</option>').join('')+'</select><span class="gCount" aria-live="polite"></span>'+control('right','Next background')+'</div>';
   const imgBtn=this.querySelector('.gStill');
   if(this.hasAttribute('big')){
    imgBtn.setAttribute('aria-label','Next background');
    imgBtn.querySelector('span').remove()
   }
   this.querySelector('select').onchange=e=>this.show(+e.target.value);
   this.onclick=e=>{
    const op=e.target.closest('[data-do]')?.dataset.do;
    if(!op)return;
    if(op==='large'&&!this.hasAttribute('big'))expand(this);
    else this.show(this.at+(op==='left'?-1:1))
   };
   this.show(this.at)
  }
  show(index){
   this.at=(index+this.views.length)%this.views.length;
   const key=this.views[this.at], img=this.querySelector('img');
   img.alt=places[this.room]+' · '+key+'.CIF';
   img.src=path(key+'.gif');
   this.querySelector('select').selectedIndex=this.at;
   this.querySelector('.gCount').textContent=(this.at+1)+' / '+this.views.length;
   if(this.hasAttribute('big'))$('gFilename').textContent=key+'.CIF'
  }
 }
 customElements.define('de-room',Room);

 const big=document.createElement('dialog');
 big.id='gLightbox';big.className='desk';
 big.setAttribute('aria-labelledby','gTitle');
 document.body.append(big);
 function expand(view){
  const copy=document.createElement(view.localName);
  copy.setAttribute('big','');
  if(view.key){copy.dataset.key=view.key;copy.state={...view.state}}
  else {copy.dataset.room=view.room;copy.at=view.at}
  big.innerHTML='<header><b id="gTitle">'+esc(view.key?nameOf(view.key):room(view.room))+'</b><span id="gFilename"></span><button aria-label="Close preview">Close ×</button></header>';
  big.querySelector('button').onclick=()=>big.close();
  big.onclose=()=>{
   if(view.isConnected){
    if(copy.key){view.state=copy.state;view.refresh()}
    else view.show(copy.at)
   }
   big.replaceChildren()
  };
  big.append(copy);big.showModal();
  if(copy.key)copy.canvas.focus({preventScroll:true})
 }
 big.onclick=e=>{
  if(e.target!==big)return;
  const r=big.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)big.close()
 };
 document.addEventListener('keydown',e=>{
  if(!big.open)return;
  if(e.key==='Escape'||(e.altKey&&e.key.startsWith('Arrow'))){
   e.preventDefault();e.stopImmediatePropagation();big.close();return
  }
  if((e.ctrlKey||e.metaKey)&&['b','k'].includes(e.key.toLowerCase())){e.preventDefault();e.stopImmediatePropagation();return}
  const view=big.querySelector('de-room');
  if(view&&e.target.tagName!=='SELECT'&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();view.show(view.at+(e.key==='ArrowRight'?1:-1))
  }
 },true);
 function thumb(kind,id,tiny=false){
  const key=keyFor(kind,id);
  if(!available.has(key))return APP.path?'<span class="gEmpty">No model</span>':'';
  return '<de-model small '+(tiny?'tiny':'')+' data-key="'+key+'" aria-hidden="true"></de-model>'
 }
 function model(kind,id){
  const key=keyFor(kind,id);
  if(!available.has(key))return APP.path?'<p class="sm">No matching 3D model in this edition.</p>':'<p class="sm">Connect your game in Options to view 3D models.</p>';
  return '<de-model data-key="'+key+'"></de-model>'
 }
 async function check(){
  for(const [kind,id] of [['item',38],['person',1]]){
   openNote(kind,id);
   const preview=$('panel').querySelector('de-model');
   const data=await load(preview.key);
   const canvas=preview.canvas;
   if(!draw(canvas,data,preview.state,false)||!canvas.frame.data.some(value=>value))throw Error('empty model');
   closePanel()
  }
  openNote('room',1);
  const place=$('panel').querySelector('de-room');
  place.show(1);
  const img=place.querySelector('img');
  await img.decode();
  if(img.naturalWidth!==640||img.naturalHeight!==480)throw Error('background');
  closePanel()
 }
 return {check,model,thumb,room:id=>CAMERAS[id]?'<de-room data-room="'+id+'"></de-room>':''}
})();
