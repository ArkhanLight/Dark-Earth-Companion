const $=id=>document.getElementById(id),D=JSON.parse($('data').textContent),{places,people,obj,chapter,refs,cards,bags,gloss,ev,dialogs,cin,stat,kind,person,thing,fl}=D;
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),num=n=>String(n).padStart(2,'0'),arr=o=>Object.keys(o),uniq=x=>Array.from(new Set(x)),txt=t=>String(t).toLowerCase().replace(/[’']/g,''),find=(x,q)=>txt(q).split(/\s+/).every(t=>txt(x).includes(t)),lbl=i=>i==0?'Shared':'L'+num(i),room=i=>lbl(i)+' · '+places[i],tag=(v,c='')=>'<span class="tag '+c+'">'+esc(v)+'</span>',btn=(label,fn,cls='link')=>'<button class="'+cls+'" onclick="'+fn+'">'+esc(label)+'</button>',pop=(t,k,name,cls)=>btn(name,"openNote('"+t+"','"+k+"')",cls),token=k=>pop('line',k,cin[k]?'▶ '+k:k,cin[k]?'token filmCue':'token'),area=i=>pop('room',i,room(i),'chip mini'),item=i=>pop('item',i,'#'+i+' '+obj[i]),actor=i=>people[i]?pop('person',i,people[i]):esc('Actor '+i),route=i=>pop('card',i,cards[i][2]),goC=(i,label)=>btn(label||chapter[i],"go('"+(i>=7?'world':'routes')+"',"+i+")",'chip'),anchor=k=>'<a target="_blank" rel="noopener noreferrer" href="'+refs[k][1]+'">'+esc(refs[k][0])+' ↗</a>';
const views={explorer:'Path explorer',home:'Overview',brain:'Brain map',journey:'Chapters',fx:'Butterfly effect',ties:'Relationships',timeline:'Timeline',secrets:'Secrets',saves:'Save analyzer',routes:'Choices',world:'Story & background',rooms:'By location',teleport:'Teleport',people:'Characters & loot',after:'After a death',items:'Items',inventory:'Live inventory',line:'Dialogue',films:'Cutscenes',raw:'Scene checks'};
const help={routes:['Player choices','Pick a scene to see the actions, character reactions and items together. Search by person, place or item.'],world:['Story & background','Some events happen once a story phase begins. Others also depend on a character surviving, a specific entrance or a timer. Those mixed cases are labelled in the entry.'],people:['Characters & loot','Open a character to see when they appear, inspect the model and find related scenes. Some characters have several forms.'],items:['Items','Open an item to rotate its model and see who carries it, where it appears and which conversations check for it.'],films:['Cutscenes','Select a film to play it and see the scenes and locations linked to it. English CC marks timed captions.'],line:['Dialogue index','Search words from the English subtitle, speaker note, character name or line ID. Play a recording here or expand References for the script checks. Voices use the local game folders.'],raw:['Scene checks','Filter by location or event type. Select a state field to see where it changes and where it is tested. These are local checks, not a complete list of conditions for reaching the scene.']};
let view='home',state={},stack=[],page=0;const limit=35,main=$('main'),panel=$('panel');
function listLinks(ids){return ids.map(i=>'<button class="listlink" onclick="openNote(\'card\','+i+')"><small>'+num(i+1)+'</small>'+esc(cards[i][2])+'<span>↗</span></button>').join('')}
function home(){
return '<div class="cap">Main routes · six chapters</div><div class="timeline">'+chapter.slice(1,7).map((t,j)=>'<button class="step" onclick="go(\'journey\','+(j+1)+')"><span class="cap">'+num(j+1)+' ↗</span>'+t+'</button>').join('')+'</div>'+
paths.compareList()+'<div class="rail"><section><h2>Who reaches the Well?</h2><p class="intro">The fight with Thanandar changes who is available. The next decisive event is opening Zed’s cell or finding your father in the secret passage.</p><div class="diagram">'+
'<div class="lane"><div class="cap">A &nbsp; / &nbsp; Hospital first</div><h3>Zed in the cell</h3><ol><li>'+route(42)+'<br>Defeat the healer in the hospital. Take the red key, vial and potion.</li><li>'+route(46)+'<br>Beat Sordos or escape his cage. Recover key 14.</li><li>'+pop('card',47,'Unlock the cell first')+'<br>Fight transformed Zed. Look for his equipment in the prison.</li><li><b>Rylsadhar</b> dies at the Well.</li></ol></div>'+
'<div class="lane"><div class="cap">B &nbsp; / &nbsp; Hideout first</div><h3>Father in the passage</h3><ol><li>'+route(45)+'<br>Find Sordos with Thanandar. Defeat them and collect both sets of items.</li><li>'+route(49)+'<br>Read the pact and show it to Phedoria, then open the hidden route with the stiletto.</li><li>'+pop('card',50,'Find Rylsadhar first')+'<br>Hear his last warning. Check the prison for Sadak’s man.</li><li><b>Zed</b> dies at the Well.</li></ol></div></div>'+
'<div class="merge"><b>Both paths → Lory → the crystal key → the Tomb</b><br>Leona’s later conversation remembers the difference. Compare '+token('L39D24')+' '+token('L39D25')+' and '+token('L39D48')+' '+token('L39D49')+'. '+route(53)+'</div></section>'+
'<aside class="box"><div class="cap">Alongside the main story</div><h3>What changes on its own?</h3><p class="sm">Some windows close when a room changes, even if Arkhan never draws a weapon.</p>'+listLinks([83,85,86,89,91,92])+'<p></p>'+btn('All story and shared events →',"go('world')",'action')+'</aside></div>'+
'<h2 class="space">Choices worth replaying</h2><div class="trio"><div class="box"><div class="cap">Access & information</div>'+listLinks([23,35,36,37,44,59])+'</div><div class="box"><div class="cap">Who appears next</div>'+listLinks([17,54,55,56,62,67])+'</div><div class="box"><div class="cap">Kill, spare or trade</div>'+listLinks([61,64,69,70,75,76])+'</div></div>'+
'<div class="box space"><div class="row"><h3>Trace a single consequence</h3>'+btn('Browse the evidence →',"go('raw')")+'</div><p>Try '+actor(86)+' → '+item(87)+' → '+actor(6)+' → '+token('L18D95E')+'. The counter brings up Lodar. A separate helmet check decides the reward. '+btn('Compare what happens if he dies →',"go('after',86)")+'</p><div class="counts">'+[[stat[0].toLocaleString('en-US'),'English dialogue IDs'],[stat[1].toLocaleString('en-US'),'matched to location calls'],[arr(people).length,'actor records indexed'],[ev.filter(v=>v[2][0]=='P').length,'placement and pose calls']].map(([n,t])=>'<div><b>'+n+'</b><span>'+t+'</span></div>').join('')+'</div><p class="notice">This is a static guide to the supplied copy. Individual lines and code checks are indexed more widely than the hand-written summaries. Some tests remain unnamed, and the guide cannot certify every reachable combination.</p></div>'}
function entry(i){const [c,loc,title,opts,ids,sources]=cards[i];return '<article class="entry"><div class="etop"><div class="cap">'+num(i+1)+' &nbsp; / &nbsp; '+chapter[c]+'</div><h3>'+esc(title)+'</h3><div class="chips">'+loc.map(area).join('')+btn('Open in explorer',"go('explorer',"+(i+1)+")",'chip mini')+btn('Brain map ↗',"go('brain',"+(i+1)+")",'chip mini mapjump')+(c<=6?btn((D.sim[i+1]?'Simulate':'Related scenario')+' ↗',"go('fx',"+(i+1)+")",'chip mini'):'')+'</div></div><div class="trio">'+opts.map(([a,b])=>'<div class="outcome"><b>'+esc(a)+'</b><p>'+esc(b)+'</p></div>').join('')+'</div><div class="foot"><small>Evidence</small>'+ids.map(token).join('')+sources.map(anchor).join('')+'</div></article>'}
const evName=(e)=>{let [k,x,p,a,b]=e;return k=='D'?x+' · '+(voiceName(p)):k=='M'?x:k=='P'?people[x]+' · '+(String(p).includes('CAD')?'body pose':p=='position'?'position call':'placement / pose')+' · '+p+' ('+a+', '+b+')':k=='X'?'To '+room(x):k=='T'?'Timer '+x+' · '+p+' game units':k=='O'?obj[x]+' · '+p+' · '+(a=='-3'?'pickup call':a=='-1'?'placement call':'object operation '+a):k=='A'?obj[x]+' · '+(people[p]||p)+' · prop '+(a==1?'on':'off'):k=='I'?obj[x]+' · '+(people[p]||p)+(a<0?' −':' +'):k=='H'?obj[x]+' · '+(people[p]||p):x+(gloss[x]?' · '+gloss[x]:'')+' ← '+p};
const placesOf=ids=>uniq(ids.map(j=>ev[j][0])).sort((a,b)=>a-b);
const eventText=j=>{let [i,a,e,r,m,n,p]=ev[j];return [room(i),a,e.join(' '),evName(e),r,m,(e[0]=='D'?dialogs[e[1]]?.[0]?.[0]?.[1]:'')].join(' ')};
const cardText=i=>{let [c,l,t,o,k]=cards[i];return [t,chapter[c],l.map(room),o.flat(),k].flat(2).join(' ')};
const bagText=i=>(bags[i]||[]).map(([v,n])=>v.map(j=>obj[j%100]).join(', ')+(bags[i].length>1?' ('+n+'/9)':'')).join(' / ');
const holders=i=>arr(bags).filter(k=>bags[k].some(([z])=>z.some(j=>j%100==i)));
const sub=k=>dialogs[k]?.[0]?.[0]||[];
const bodyLabel=i=>people[i]?.split(' · ')[0]||'';
function badge(k){let [r,x,a,f]=dialogs[k];return !r.length?(x.length?tag('Missing text','warm'):tag('Audio / other','neutral')):!x.length?tag(f?'Engine only':'No matched call','warm'):''}
// Play the selected recording in place. Only one clip may speak at a time.
const voice=(()=>{
 let active=null,clip=null;
 const button=k=>dialogs[k]?.[2]?`<button class="voiceBtn" data-sound="${esc(k)}" aria-label="Play voice ${esc(k)}" aria-pressed="false" onclick="voice.play(this)">▶ Play</button>`:'';
 function stop(){
  if(!clip)return;
  clip.onended=clip.onerror=null;
  clip.pause();clip.removeAttribute('src');clip.load();clip.remove();
  active.textContent='▶ Play';active.setAttribute('aria-pressed','false');
  active.setAttribute('aria-label','Play voice '+active.dataset.sound);
  active=null;clip=null
 }
 function play(b){
  if(active===b){stop();return}
  stop();
  b.parentElement.querySelector('.voiceError')?.remove();
  const audio=document.createElement('audio');
  active=b;clip=audio;
  audio.hidden=true;audio.muted=SELF_TEST;
  b.after(audio);
  b.textContent='■ Stop';b.setAttribute('aria-pressed','true');
  b.setAttribute('aria-label','Stop voice '+b.dataset.sound);
  audio.onended=stop;
  function failed(){
   if(clip!==audio)return;
   stop();
   b.insertAdjacentHTML('afterend','<small role="status" class="voiceError">Voice unavailable. Check the game’s dialogue folders on both discs.</small>')
  }
  audio.onerror=failed;
  audio.src='/audio/'+encodeURIComponent(b.dataset.sound);
  audio.play().catch(failed)
 }
 document.addEventListener('play',e=>{
  if(!(e.target instanceof HTMLMediaElement))return;
  if(e.target!==clip)stop();
  document.querySelectorAll('audio,video').forEach(m=>{if(m!==e.target&&!m.paused)m.pause()})
 },true);
 new MutationObserver(()=>{if(active&&!active.isConnected)stop()}).observe(document.body,{childList:true,subtree:true});
 function refs(d){
  if(!d.open||d.dataset.loaded)return;
  const k=d.dataset.line,[records,calls,wave,exe]=dialogs[k];
  const places=uniq(calls.map(j=>ev[j][0]));
  const scenes=cards.flatMap((c,j)=>D.reactions[j+1]?.[k]||encounters.keys(j+1).includes(k)?[j+1]:[]);
  const body=records.map((r,j)=>(j?'<p>'+esc(r[0])+' · '+esc(r[1])+'</p>':'')+`<div class="mono">${esc(r[2]==='COMMON'?'COMMON':'NWDIAL'+r[2])}.TXT · line ${r[3]}</div>`).join('');
  const extras=uniq(scenes.map(n=>paths.name(n))).map(name=>{
   const n=scenes.find(v=>paths.name(v)===name);
   return view==='explorer'&&paths.name(activeScene)===name?'':btn(name,jump(n),'chip mini')
  }).join(' ');
  d.insertAdjacentHTML('beforeend',`<div class="refText">${body}${wave?'<div class="mono">'+esc(wave[2])+'</div>':''}${exe?'<p>Also named in '+esc(exe)+'</p>':''}
   <div class="chips">${places.map(area).join('')}${extras}</div>
   ${calls.length?calls.slice(0,12).map(j=>`<div class="voiceCheck">${pop('event',j,'Check '+ev[j][1]+' ↗','link sm')} ${esc(ev[j][4]||'No named condition')}</div>`).join(''):'No matched location call.'}
   ${pop('line',k,'Full script record ↗','link sm')}</div>`);
  d.dataset.loaded='1'
 }
 function row(k,n=0){
  const [who,line]=sub(k),v=dialogs[k];
  return `<article class="voiceRow">${paths.trigger(k,n)}<div class="voiceLine"><div><b>${esc(paths.speakerName(k)||who||'No speaker listed')}</b> ${badge(k)}${line?'<p>'+esc(line)+'</p>':''}</div>
   ${button(k)||(APP.path?'<small class="quietCue">No recording</small>':'')}</div>
   <details class="inlineRefs" data-line="${esc(k)}" ontoggle="voice.refs(this)"><summary>References <small>${esc(k)}</small></summary></details></article>`
 }
 return {button,play,stop,row,refs}
})();
function say(k){return voice.row(k)}


// Separate live placements from movements, poses, offscreen voices and setup checks.
function appearances(k){
 const [scene,description]=D.encounters[k],refs=(person[k]||[]).filter(j=>{
  const [r,,e,,,,setup]=ev[j];
  return !setup&&!D.other.includes(+r)&&e[0]==='P'&&e[2]!=='position'&&!String(e[2]).includes('CAD')
 });
 const roomsHere=uniq(refs.map(j=>ev[j][0]));
 const jumpToRoom=r=>D.roomguide[r]?btn(places[r],"go('rooms',"+r+")",'chip mini'):area(r);
 const links=roomsHere.map(jumpToRoom).join('');
 const more=scene&&!(view==='explorer'&&paths.name(activeScene)===paths.name(scene))?btn(paths.name(scene)+' →',jump(scene),'link sm'):'';
 const extra=+k===35?`<p>Its first placement is fixed. Later positions depend on whether you enter from the Silver Reed, the hidden passage, the square or Danrys’ forge.</p>
  <details class="proof35"><summary>How the game checks this</summary>
   <p>The shore sets <code>Vc44 = 1</code>. All five live placements on the main streets require it and check <code>V21c ≠ 2</code> (alive). The initial position checks <code>V16c = 0</code>. With <code>V16c = 1</code>, the entry room selects the position. Separate calls place the body.</p>
   <p>These are script conditions. Movement, combat and other state can affect what you see.</p>
   ${pop('event',20885,'Shore trigger · L37','chip mini')} ${pop('event',9011,'First placement · L14','chip mini')} ${pop('event',9012,'Return · L14','chip mini')} ${pop('event',9210,'Defeat · L14','chip mini')}
  </details>`:'';
 return `<section class="encounterInfo"><div class="cap">${k<5?'When this form appears':'Where &amp; when'}</div><p>${esc(description)}</p>${extra}<div class="chips">${links}${more}</div></section>`
}
function carriedGear(k){
 const found=uniq((bags[k]||[]).flatMap(([ids])=>ids.map(id=>id%100))).filter(id=>obj[id]);
 if(!found.length)return '';
 return `<details><summary>Carried items · ${found.length}</summary><div class="chips">${found.map(i=>pop('item',i,proseItem(i),'chip mini')).join('')}</div><small>Observed across nine early saves. What you can recover depends on the encounter.</small></details>`
}
function proseItem(i){return obj[i]+' · #'+i}


// A script can mention an item in a room where it cannot be collected.
// Clothing is equipped in the bedroom via a special interaction, not -3.
function itemLocations(k){
 const ids=thing[k]||[];
 const objectRooms=op=>placesOf(ids.filter(j=>{
  const [roomId,,event,,,,preset]=ev[j];
  return !preset&&roomId!==0&&roomId!==99&&event[0]==='O'&&event[1]===+k&&event[3]===op
 }));
 const found=objectRooms('-3'),placed=objectRooms('-1');
 if(+k===25&&placed.includes(1)&&!found.includes(1))found.push(1);
 const appears=placed.filter(i=>!found.includes(i));
 const refs=placesOf(ids).filter(i=>!found.includes(i)&&!appears.includes(i));
 return [['Found in',found],['Appears in',appears],['Referenced in',refs]].filter(([,rooms])=>rooms.length)
}
function itemLocationLinks(k){
 return itemLocations(k).map(([label,rooms])=>
  `<div class="itemPlaces"><strong>${label}</strong><div class="chips">${rooms.map(area).join('')}</div></div>`
 ).join('')
}
function locationLabel(rooms){
 const main=rooms.filter(k=>!D.other.includes(+k));
 const list=main.length?main:rooms;
 return list.slice(0,2).map(k=>places[k]).join(' · ')+(list.length>2?' +'+(list.length-2):'')
}
function profile(i,which,place=''){
 const isP=which==='person';
 const subt=isP?uniq((bags[i]||[]).flatMap(([gear])=>gear.map(id=>obj[id%100]).filter(Boolean))).join(', '):holders(i).map(x=>bodyLabel(x)).join(', ');
 let location;
 if(isP){
  const rooms=placesOf((person[i]||[]).filter(j=>ev[j][2][0]==='P'));
  location=locationLabel(rooms)||(i<5?'Player form':'No placement indexed')
 }else{
  const groups=itemLocations(i);
  const group=place===''?groups[0]:groups.find(([,rooms])=>rooms.includes(+place));
  location=group?group[0]+' '+(place===''?locationLabel(group[1]):places[place]):'No location recorded'
 }
 return '<button class="box tile galleryCard" onclick="openNote(\''+which+'\','+i+')">'+gallery.thumb(which,i)+'<span class="gCopy"><span class="cap">'+(isP?'Actor ':'Item ')+num(i)+' &nbsp; ↗</span><strong>'+esc(isP?people[i]:obj[i])+'</strong><span class="sm">'+esc(location)+'</span>'+(subt?'<span class="topline sm">'+(isP?'Carried • ':'Held by • ')+esc(subt)+'</span>':'')+'</span></button>'}
function evRow(j,compact=false){
 const [i,a,e,r,m,n,p]=ev[j],[k,x,y]=e,which=k=='D'||k=='M'?token(x)+' '+(k=='D'?'<b>'+esc(sub(x)[0]||voiceName(y))+'</b> · '+esc(sub(x)[1]||'No English subtitle'):'Film cue'):k=='P'?actor(x)+' · '+esc(evName(e).split(' · ').slice(people[x]?.split(' · ').length||1).join(' · ')):k=='X'?area(x):'OAHI'.includes(k)?item(x)+' · '+esc(evName(e).slice((obj[x]||'').length+3)):pop('event',j,evName(e));
 return '<div class="atom"><div class="row"><span class="cap">'+esc(room(i))+' / '+kind[k]+'</span>'+pop('event',j,'RVA '+a+' ↗','mono link')+'</div><div>'+which+(k==='D'&&stack.at(-1)?.[1]!==x?' '+voice.button(x):'')+'</div>'+(m?'<div class="sub">'+esc(m)+'</div>':'')+(p?tag('Setup check · may be a test preset','warm'):'')+(!compact?tests(j):'')+'</div>'
}
function tests(j){let [i,a,e,r,m,n,p]=ev[j];const vs=uniq((r+' '+('WQ'.includes(e[0])?e[1]:'')).match(/V[0-9a-f]+/g)||[]).filter(v=>fl[v]);return '<div class="flag">'+vs.map(v=>pop('flag',v,v,'mono')).join('')+'</div><div class="mono">'+esc(r||'No local comparison recovered')+'</div>'}
function mini(ids,which='ev',cap=15){if(!ids.length)return '<p class="sm">No matching records.</p>';let str=ids.slice(0,cap).map(x=>which=='ev'?evRow(x,true):say(x)).join('');return str+(ids.length>cap?'<div class="more" data-ids="'+ids.slice(cap).join(',')+'" data-which="'+which+'">'+btn('Show more • '+(ids.length-cap)+' left','more(this)','chip')+'</div>':'')}
function more(b){let el=b.parentElement;el.outerHTML=mini(el.dataset.ids.split(','),el.dataset.which,30)}
function related(ids){return ids.length?'<h3 class="space">Guide entries</h3>'+listLinks(ids):''}
function inspect(type,k){
 let h='',index=Number(k),ids=[],refs=[],rs=[];
 if(type=='placements'){let [loc,act]=k.split('_');return '<h2>'+esc(room(loc))+'</h2><h3>'+actor(act)+'</h3>'+mini(roomEntries(loc).filter(j=>ev[j][2][0]=='P'&&ev[j][2][1]==act))}
 if(type=='source'){let c=cards[k];return entry(index)+'<p class="sm">Choose a location above to inspect its cast, exits and checks. Choose an evidence ID for dialogue and local conditions.</p>'+c[4].map(z=>dialogs[z]?say(z):'').join('')}
 if(type=='line'){
 if(cin[k])return cinema.viewer(k);
 let [records,calls,wave,exe]=dialogs[k];h='<div class="cap">Dialogue / '+k+'</div>'+records.map(([who,text,file,line])=>'<h3>'+esc(who)+'</h3><blockquote>'+esc(text)+'</blockquote><div class="mono">datas / dialogue / us / '+(file=='COMMON'?file:'NWDIAL'+file)+'.TXT · line '+line+'</div>').join('<hr>')+(!records.length?'<h3>'+k+'</h3><p>No English subtitle indexed.</p>':'');
 h+=paths.trigger(k);
 if(wave){let path='/audio/'+encodeURIComponent(k);h+='<audio controls preload="none" src="'+path+'"></audio><small>Local voice • '+esc(wave[2])+' • uses the local Dark Earth game folder</small>'}
 if(exe)h+='<p>Also named in '+esc(exe)+'.</p>';
 h+='<details><summary>Where the game uses this line · '+calls.length+'</summary>'+(!calls.length?'<p>Unmatched in the indexed location code. It may be unused, shared elsewhere or selected dynamically.</p>':'')+calls.slice(0,12).map(j=>evRow(j)+'<div class="chips">'+(people[ev[j][2][2]]?actor(ev[j][2][2]):esc(voiceName(ev[j][2][2])))+' '+area(ev[j][0])+' '+pop('event',j,'Nearby cues →','chip mini')+'</div>').join('')+ (calls.length>12?mini(calls.slice(12)):'')+'</details>';
 let family=arr(dialogs).filter(y=>y!=k&&y.replace(/[A-Z]+$/,'')==k.replace(/[A-Z]+$/,''));if(family.length)h+='<p class="topline">Same numeric ID series &nbsp; '+family.map(token).join('')+'</p>';
 return h}
 if(type=='room'){ids=ev.map((v,j)=>v[0]==k?j:-1).filter(j=>j>=0);let q=uniq(ids.filter(j=>ev[j][2][0]=='P').map(j=>ev[j][2][1])),to=uniq(ids.filter(j=>ev[j][2][0]=='X').map(j=>ev[j][2][1]));h='<div class="cap">Location</div><h2>'+esc(room(k))+'</h2>'+playthrough.scope('room',k)+gallery.room(k)+(D.roomguide[k]?'<p>'+btn('Compare visits and cast →',"go('rooms',"+index+")",'action')+'</p>':'')+'<div class="chips">'+q.map(x=>actor(x)).join(' · ')+'</div><p class="sm">Transition targets may include scripted moves, failure and return paths.</p><div class="chips">'+to.map(area).join('')+'</div><p>'+btn('Filter all checks to this room →',"go('raw',0,'"+k+"')")+'</p>';rs=arr(cards).filter(i=>cards[i][1].includes(index));}
 if(type=='person'||type=='item'){
 let isP=type=='person';ids=(isP?person[k]:thing[k])||[];
 h='<div class="cap">'+(isP?'Actor ':'Object ')+num(k)+'</div><h2>'+esc(isP?people[k]:obj[k])+'</h2>'+(isP?playthrough.scope('person',k)+appearances(k):itemLocationLinks(k))+gallery.model(type,k);
 if(isP){
 h+='<div class="chips">'+btn('Relationships ↗',"go('ties',"+(index||1)+")",'action')+(index>=5?btn('Compare survival checks →',"go('after',"+index+")",'chip'):'')+'</div><p></p>';
 let same=arr(people).filter(x=>x!=k&&atlas.canon(+x)===atlas.canon(+k)&&bodyLabel(k)!=="Creature");
 if(same.length)h+='<p>Other records &nbsp; '+same.map(actor).join(' · ')+'</p>';
 h+=carriedGear(k);
 }else{
 const carriers=holders(k),ts=uniq(ids.filter(j=>'HAI'.includes(ev[j][2][0])).map(j=>ev[j][2][2]));
 if(carriers.length||ts.length){
  h+='<details><summary>Carriers and interactions</summary>';
  if(carriers.length)h+='<p>Carried in sample saves &nbsp; '+carriers.map(actor).join(' · ')+'</p>';
  if(ts.length)h+='<p>Interactions and props &nbsp; '+ts.map(actor).join(' · ')+'</p>';
  h+='</details>'
 }
 rs=arr(cards).filter(i=>cards[i][4].some(z=>dialogs[z]?.[1].some(v=>ids.includes(v)))||new RegExp("(^|[^0-9])"+k+"([^0-9]|$)").test(cards[i][3].flat().join(' '))&&index>9)}
 }
 if(['room','item','person'].includes(type)){
 let lines=uniq(ids.filter(j=>ev[j][2][0]=='D').map(j=>ev[j][2][1]));
 let a=ids.filter(j=>['P','X','M','O','H','I','A'].includes(ev[j][2][0]));
 if(rs.length)h+='<details><summary>Guide text matches · '+rs.length+'</summary>'+listLinks(rs)+'</details>';
 if(a.length)h+='<details><summary>Placement and interaction checks · '+a.length+'</summary>'+mini(a)+'</details>';
 if(lines.length)h+='<details><summary>Linked dialogue · '+lines.length+'</summary>'+mini(lines,'line',10)+'</details>';
 return h
 }
 if(type=='flag'){ids=fl[k]||[];let writes=ids.filter(j=>'WQ'.includes(ev[j][2][0])&&ev[j][2][1]==k),reads=ids.filter(j=>!writes.includes(j)),cross=reads.filter(j=>'DPMXHOAI'.includes(ev[j][2][0]));return '<h2>'+esc(k)+' · '+esc(gloss[k]||'State field')+'</h2><p class="sm">An offset can be reused by different rooms. Match the room and scene before interpreting a write as a prerequisite. Setup checks may not occur in normal play.</p>'+btn('Explore this field in Scene checks →',"go('raw',0,'','"+k+"')")+'<h3 class="space">Writes · '+writes.length+'</h3>'+mini(writes, 'ev',8)+'<h3 class="space">Downstream checks · '+cross.length+'</h3>'+mini(cross,'ev',12)}
 if(type=='event'){let [i,a,e,r,m,n,p]=ev[k];let nearby=[];for(let j=Math.max(index-10,0);j<Math.min(index+11,ev.length);j++)if(j!=index&&ev[j][0]==i&&ev[j][5]==n)nearby.push(j);return '<h2>'+kind[e[0]]+'</h2>'+evRow(index)+'<p class="sm">Local routine '+n+' • '+area(i)+'</p><h3 class="space">Nearby instructions</h3><p class="sm">These entries are neighbors in the compiled file. They can belong to mutually exclusive alternatives.</p>'+mini(nearby,'ev',20)}
 return h}
function openNote(t,k,fromRow){voice.stop();if(t==='card'){go('explorer',Number(k)+1);return}if(panel.open&&stack.length)stack[stack.length-1][2]=panel.scrollTop;stack.push([t,k,0,fromRow]);renderNote()}
function renderNote(){let [t,k,scroll]=stack[stack.length-1];$('content').innerHTML=crossReference(t,k)+inspect(t,k);playthrough.paint($('content'));$('back').style.visibility=stack.length>1?'visible':'hidden';if(!panel.open)panel.showModal();panel.scrollTop=scroll}
function previous(){if(stack.length>1){stack.pop();renderNote()}}
function closePanel(){voice.stop();panel.close();stack=[];$('content').innerHTML=''}
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});panel.addEventListener('click',e=>{if(e.target==panel){let b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePanel()}});

function control(id,title,options){return '<select id="'+id+'" aria-label="'+esc(title)+'" onchange="change(this)"><option value="">'+esc(title)+'</option>'+Object.entries(options).map(([v,n])=>'<option value="'+v+'" '+(state[id]===v?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>'}
function change(el){state[el.id]=el.value;page=0;update()}
function guideView(next,ch=0,place='',q=''){
 if(panel.open)closePanel();view=next;page=0;state={ch,place:String(place),q,cat:'',scope:'',stance:''};

 document.body.classList.toggle('brainmode',view=='brain');const extra=['timeline','secrets','saves'].includes(view);document.body.classList.toggle('deepmode',view==='fx'||view==='ties'||extra);if(extra){fieldbook.start(view,ch)}else if(view==='journey'){journey.start(ch)}else if(view==='fx'){fx.start(ch)}else if(view==='ties'){kin.start(ch)}else if(view=='brain'){brain.start(ch)}else if(view=='home')main.innerHTML=home();else if(view=='rooms'){main.innerHTML=roomPage(ch||32)}else if(view=='after'){main.innerHTML=afterPage(ch||24)}else if(view=='teleport')travelDesk.render(ch);else if(view=='inventory')liveBag.render();else{
 let cardsView=view=='routes'||view=='world',locOptions=Object.fromEntries(arr(places).filter(i=>i!='55').map(i=>[i,room(i)]));
 let cats=view==='routes'?{gear:'With items'}:view=='people'?{loot:'Carried gear',empty:'No carried gear',multi:'Multiple actor records'}:view=='items'?{own:'Carried by someone',select:'Explicit item checks',prop:'Props or interactions',none:'No linked checks'}:view=='line'?{match:'Matched calls',no:'Text without location call',missing:'Calls without text',voice:'Extra WAV names',noaudio:'Text without WAV'}:view=='raw'?kind:{};
 main.innerHTML='<div class="row"><h2>'+help[view][0]+'</h2>'+(cardsView?btn('Print this selection',"window.print()",'chip noprint'):'')+'</div><p class="intro">'+help[view][1]+'</p>'+
 (cardsView?'<div class="chips">'+btn('All','go(\''+view+'\')','chip '+(!ch?'active':''))+chapter.map((v,i)=>i>0&&((view=='world')==(i>=7))?btn(v,"go('"+view+"',"+i+")",'chip '+(i==ch?'active':'')):'').join('')+'</div>':'')+
 '<div class="bar"><input id="q" value="'+esc(q)+'" type="search" aria-label="Search current view" placeholder="'+(view==='films'?'Search by scene, location, film ID or subtitle':view=='raw'?'Try V32c, Vbbc=5, L15D419 or SC04':view=='line'?'Try Lodar, Phedoria, L18D95E or password':'Search this view…')+'" oninput="change(this)">'+control('place','All locations',locOptions)+
 (arr(cats).length?control('cat',view=='raw'?'All event types':'All records',cats):'')+
 (view=='raw'?control('scope','Regular checks',{all:'Include setup & variants',test:'Setup checks only',alt:'Variant modules only'}):'')+
 (['raw','line'].includes(view)?control('stance','Any stance or form',{calm:'Calm test',dark:'Dark test',first:'Arkhan 2 test',late:'Arkhan 3 test'}):'')+
 btn('Reset',"go('"+view+"')",'chip')+'</div><div id="res"></div>';update()}
 window.scrollTo(0,0)
}
function pagebar(total){return total<=limit?'':'<div class="pagebar row">'+btn('← Previous','turn(-1)','chip')+'<small>Page '+(page+1)+' of '+Math.ceil(total/limit)+'</small>'+btn('Next →','turn(1)','chip')+'</div>'}
function turn(delta){page=Math.max(0,Math.min(window.lastPage||0,page+delta));update();window.scrollTo(0,$('res').offsetTop-70)}
function update(){
 let {ch,place,q,cat,scope,stance}=state,ids=[],render,cls='',at=j=> (place===''||ev[j][0]==place)&&(!stance||ev[j][3].split('  ').includes(({calm:'V198=1',dark:'V198=0',first:'V194=2',late:'V194=3'})[stance])),paged=true;
 voice.stop();
 if(view=='routes'||view=='world'){paged=false;const category=n=>n>=83?cards[n-1][0]:paths.chapterFor(n);
  const ordered=view==='world'?arr(cards).map(i=>+i+1).filter(n=>n>=83):D.play.order.flat().filter(n=>n<=82).flatMap(n=>n===2?[1,2,3]:[n]);
  ids=ordered.filter(n=>(!ch||category(n)===+ch)&&(place===''||cards[n-1][1].includes(+place))&&(!cat||paths.hasItems(n))&&find(paths.catalogText(n-1),q));
  let last=-1;render=n=>{let prefix='';if(!ch&&last!==category(n)){last=category(n);prefix='<div class="sep"><h3>'+chapter[last]+'</h3></div>'}return prefix+paths.catalogEntry(n-1)}}
 else if(view=='people'){cls='grid';ids=arr(people).filter(i=>find([i,people[i],bagText(i)].join(' '),q)&&(place===''||(person[i]||[]).some(at))&&(!cat||(cat=='loot'?!!bags[i]:cat=='empty'?!bags[i]:arr(people).some(x=>x!=i&&bodyLabel(i)==bodyLabel(x)))));render=i=>profile(i,'person')}
 else if(view=='items'){cls='grid';ids=arr(obj).filter(i=>{let s=thing[i]||[];return find([i,obj[i],holders(i).map(x=>people[x])].join(' '),q)&&(place===''||s.some(at))&&(!cat||(cat=='own'?holders(i).length:cat=='none'?!s.length:cat=='select'?s.some(j=>ev[j][3].split('  ').includes('V19c='+i)):s.some(j=>'OHAI'.includes(ev[j][2][0]))))});render=i=>profile(i,'item',place)}
 else if(view==='films'){cls='filmList';ids=arr(cin).sort().filter(k=>cinema.matches(k,q)&&(place===''||cin[k][1].some(at)));render=cinema.tile}
 else if(view=='line'){ids=arr(dialogs).filter(k=>{let [r,x,a,f]=dialogs[k];return (!cat||({match:x.length,no:r.length&&!x.length,missing:x.length&&!r.length,voice:a&&!r.length,noaudio:r.length&&!a})[cat])&&(place===''&&!stance||x.some(at))&&(!q||find([k,r.flat().join(' '),uniq(x.map(j=>people[ev[j][2][2]])).join(' ')].join(' '),q))});render=say}
 else if(view=='raw'){ev.forEach(([i,a,e,r,m,n,p],j)=>{if(!at(j)||cat&&e[0]!=cat)return;if(!scope&&(p||D.other.includes(i)&&place==='')||scope=='test'&&!p||scope=='alt'&&!D.other.includes(i))return;if(!q||find(eventText(j),q))ids.push(j)});render=j=>evRow(j)}
 window.lastPage=Math.floor(Math.max(0,ids.length-1)/limit);let pageIds=paged?ids.slice(page*limit,(page+1)*limit):ids;
 $('res').innerHTML='<div class="counter">'+ids.length.toLocaleString('en-US')+' matching '+(ids.length==1?'entry':'entries')+(view=='raw'?' • Click any V field to trace it.':'')+'</div>'+(paged?pagebar(ids.length):'')+'<div class="'+cls+'">'+(ids.length?pageIds.map(i=>render(i)).join(''):'<p class="tip">No matches here. Clear the filters, or try a name in Dialogue.</p>')+'</div>'+(paged?pagebar(ids.length):'')
}



function survivalChecks(pid,filter='',place=''){
 let field='V'+(400+4*Number(pid)).toString(16),out=[[],[]],seen=[new Set(),new Set()];
 for(let j of fl[field]||[]){
  let [i,a,e,r,m,n,p]=ev[j],[k,x,y]=e;
  if(p||D.other.includes(i)||(place!==''&&i!=place))continue;
  if(filter=='others'&&(k!='D'||y==pid))continue;
  if(filter=='lines'&&k!='D')continue;
  if(filter=='objects'&&!'OAHI'.includes(k))continue;
  if(filter=='places'&&!'PMX'.includes(k))continue;
  if(filter=='state'&&!'WQT'.includes(k))continue;
  if(!filter&&'WQ'.includes(k))continue;
  let t=r.split('  '),matches=v=>t.includes(field+v);
  for(let z=0;z<2;z++){
   if(!(z?['=1','<2','≠2']:['=2','≥2']).some(matches))continue;
   let key=i+'|'+e.join('|');if(seen[z].has(key))continue;
   seen[z].add(key);out[z].push(j)
  }
 }
 return out
}
function afterPage(pid){
 let field='V'+(400+4*Number(pid)).toString(16),all=arr(people).filter(i=>i>=5).sort((a,b)=>people[a].localeCompare(people[b])),[tip,links]=D.after[pid]||['No separate summary for this record. Check the calls below and the character’s profile. A scene may depend on story progression or another version of this character.',[]],gear=uniq((bags[pid]||[]).flatMap(([v])=>v.map(i=>i%100)));
 let locs=placesOf((fl[field]||[]).filter(j=>!ev[j][6]&&!D.other.includes(ev[j][0])));
 return '<div class="row"><h2>What changes if someone dies?</h2><select aria-label="Character" id="survivor" onchange="go(\'after\',Number(this.value))">'+all.map(k=>'<option value="'+k+'" '+(pid==k?'selected':'')+'>'+esc(people[k])+' ('+k+')</option>').join('')+'</select></div>'+
 '<div class="chips">'+[24,9,13,65,17,86,87,43].map(k=>btn(bodyLabel(k),"go('after',"+k+")",'chip '+(k==pid?'active':''))).join('')+'</div>'+
 '<div class="merge"><div class="row"><h3>'+actor(pid)+'</h3>'+btn('Relationships ↗',"go('ties',"+pid+")",'chip')+(fl[field]?pop('flag',field,'Trace '+field+' →','chip'):'')+'</div><p>'+esc(tip)+'</p>'+(gear.length?'<p class="sm">Carried in saves • '+gear.map(item).join(' &nbsp; · &nbsp; ')+' • Check body and room separately for loot.</p>':'')+'<div class="chips">'+links.map(i=>pop('card',i,num(i+1)+' · '+cards[i][2],'chip mini')).join('')+'</div></div>'+
 '<div class="bar"><select id="killkind" aria-label="Event type" onchange="updateAfter()"><option value="">All scene actions</option><option value="others">Only other speakers</option><option value="lines">All dialogue</option><option value="objects">Items & equipment</option><option value="places">Placements, films & exits</option><option value="state">State changes & timers</option></select><select id="killplace" aria-label="Room" onchange="updateAfter()"><option value="">All locations</option>'+locs.map(i=>'<option value="'+i+'">'+esc(room(i))+'</option>').join('')+'</select></div>'+
 '<p class="sm">These columns show actions that check this character’s state directly. They can come from different visits. Other conditions may still apply. Each distinct action appears once per room and column. The notes above also cover later consequences carried by story flags or items.</p><div id="afterresults">'+afterResults(pid)+'</div>'
}
function updateAfter(){$('afterresults').innerHTML=afterResults($('survivor').value,$('killkind').value,$('killplace').value)}
function afterResults(pid,filter='',place=''){
 let x=survivalChecks(pid,filter,place);
 return '<div class="pair">'+x.map((ids,z)=>'<section><div class="cap '+(z?'':'cue')+'">'+(z?'Survival or presence':'Death or removal')+' · '+ids.length+'</div><h3>'+(z?'Still available':'After the fight')+'</h3><div class="sm">'+(z?'State 1, below 2 or different from 2. A character can still be offstage.':'State 2 or at least 2. A scripted death or removal can also count.')+'</div>'+(ids.length?mini(ids,'ev',8):'<p class="tip">No direct comparison found for this selection. Check the guide entries for indirect effects.</p>')+'</section>').join('')+'</div>'
}

function voiceName(id){return people[id]||(id=='V194'?'Arkhan · current form':id==-1?'Offscreen or unassigned':'Voice '+id)}
function roomEntries(id){let result=[];ev.forEach(([i,a,e,r,m,n,p],j)=>{if(i==id&&!p)result.push(j)});return result}
function changeLocation(control){
 const k=+control.value;control.value=current[1]||32;go('rooms',k)
}
function roomPage(id){
 let [tip,cues]=D.roomguide[id],ids=roomEntries(id),cast=uniq(ids.filter(j=>'PD'.includes(ev[j][2][0])).map(j=>{let e=ev[j][2];return e[0]=='P'?e[1]:e[2]})).sort((a,b)=>voiceName(a).localeCompare(voiceName(b))),links=arr(cards).filter(i=>cards[i][1].includes(+id)),relatedRooms=uniq(ids.filter(j=>ev[j][2][0]=='X').map(j=>ev[j][2][1])).filter(k=>D.roomguide[k]&&k!=id);
 return '<div class="row"><h2>Who appears here?</h2><select aria-label="Location" id="roomlist" onchange="changeLocation(this)">'+arr(D.roomguide).map(k=>'<option value="'+k+'" '+(id==k?'selected':'')+'>'+esc(room(k))+'</option>').join('')+'</select></div>'+

 playthrough.scope('room',id)+'<div class="galleryRoom">'+gallery.room(id)+'<div class="merge"><div class="cap">'+esc(room(id))+'</div><p>'+esc(tip)+'</p><div class="chips">'+cues.map(token).join('')+'</div></div></div>'+
 (links.length?'<details><summary>Choices and story events here · '+links.length+'</summary>'+listLinks(links)+'</details>':'')+
 '<div class="bar"><select id="whohere" aria-label="Actor or speaker" onchange="updateRoom()"><option value="">All characters</option>'+cast.map(k=>'<option value="'+k+'">'+esc(voiceName(k))+'</option>').join('')+'</select>'+
 '<select id="whathere" aria-label="Interaction" onchange="updateRoom()"><option value="">Cast and dialogue</option><option value="pose">Placements and movement</option><option value="item">Selected item</option><option value="stance">Stance</option><option value="form">Arkhan’s form</option><option value="entry">Entrance</option><option value="well">Well phase</option></select>'+btn('All scene checks →',"go('raw',0,'"+id+"')",'chip')+'</div>'+
 '<div class="sm">Placements include movements and body poses. Dialogue includes Arkhan and offscreen voices. Filters select direct checks only. An unlabelled action can still depend on earlier events.</div>'+
 '<div id="roomresults">'+roomResults(id)+'</div>'+
 (relatedRooms.length?'<h3 class="space">Linked destinations</h3><div class="chips">'+relatedRooms.map(k=>btn(room(k),"go('rooms',"+k+")",'chip')).join('')+'</div><p class="sm">Includes one-way transitions and scripted moves.</p>':'')
}
function updateRoom(){voice.stop();$('roomresults').innerHTML=roomResults($('roomlist').value,$('whohere').value,$('whathere').value)}
function roomResults(id,who='',which=''){
 let ids=roomEntries(id),groups={},lines=[],field=({item:'V19c=',stance:'V198=',form:'V194=',entry:'V18=',well:'Vb04'})[which];
 for(let j of ids){
  let [i,a,e,r,m]=ev[j],[k,x,y]=e;if(!'PD'.includes(k))continue;
  if(who!==''&&who!=(k=='P'?x:y))continue;
  if(field&&!r.split('  ').some(v=>v.startsWith(field)))continue;
  if(k=='P')(groups[x]??=[]).push(j);
  else if(which!='pose')lines.push(j)
 }
 let cast=arr(groups).sort((a,b)=>voiceName(a).localeCompare(voiceName(b))),lineKeys=uniq(lines.map(j=>ev[j][2][1]));
 let g=cast.map(k=>{
 let js=groups[k],used=new Set(),rows=[];
 for(let j of js){
  let [i,ad,e,raw,m]=ev[j],pose=String(e[2]),mode=pose.includes('CAD')?'Body pose':pose=='position'?'Move':'Placement',sig=mode+'|'+m;
  if(used.has(sig))continue;used.add(sig);
  rows.push('<div class="topline sm">'+pop('event',j,mode+' ↗')+' &nbsp; '+esc(m||'Open for raw checks')+'</div>')
 }
 return '<details '+(cast.length<=3||who!==''?'open':'')+'><summary>'+esc(voiceName(k))+' · '+js.length+' call'+(js.length==1?'':'s')+'</summary>'+(D.encounters[k]?'<p class="appearanceLine">'+esc(D.encounters[k][1])+'</p>':'')+'<div class="chips">'+pop('person',k,'Character & loot','chip mini')+(k>=5?btn('After a death',"go('after',"+k+")",'chip mini'):'')+'</div>'+rows.join('')+'<p class="sm topline">Matching labels grouped. '+btn('See each placement →',"openNote('placements', '"+id+"_"+k+"')")+'</p></details>'
 }).join('');
 let blank='<p class="sm">No matching calls recorded.</p>';
 return '<div class="pair"><section><div class="counter">Actors with placements · '+cast.length+'</div>'+ (g||blank)+'</section>'+(which=='pose'?'':'<section><div class="counter">Dialogue · '+lineKeys.length+' IDs across '+lines.length+' calls</div>'+(lines.length?mini(lines,'ev',8):blank)+'</section>')+'</div>'
}
