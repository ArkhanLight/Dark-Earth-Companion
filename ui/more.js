
// Timeline, unused content and read-only local saves.
const fieldbook=(()=>{
 const {epochs,odd}=D,{photo,heading:h,proof,guide,map,run,ties,chooser}=atlas;
 const nav=(v,label,n=0)=>btn(label,"go('"+v+"',"+n+")",'dghost');
 const top=(label,title,sub,buttons='')=>`<div class="dtop"><div>${h(label)}<h2>${title}</h2><p>${sub}</p></div><div class="dfast">${buttons}</div></div>`;
 const links=items=>`<div class="dexlinks">${items}</div>`;
 const guides=ids=>links(ids.map(i=>pop('card',i-1,num(i)+' · '+D.nodes[i][0],'devlink')).join(''));
 const set=(s)=>main.innerHTML='<div class="dwrap fbook">'+s+'</div>';
 const portraits=(pp,size=42)=>`<div class="fportraits">${pp.map(id=>`<button aria-label="${esc(people[id])}" title="${esc(people[id])}" onclick="openNote('person',${id})">${photo(id,size)}</button>`).join('')}</div>`;
 const chip=(name,color)=>`<span class="fbadge" style="--ink:${color}">${esc(name)}</span>`;
 const colors=['#85dec3','#ffa397','#edcb8d'],teal=colors[0],red=colors[1],gold=colors[2],blue='#a6ccf6';
 const tr={S:['Story event',gold],C:['Conditional',teal],A:['Access',blue]};
 let stop=0,mode='all',trace='';
 const phaseLabel=i=>num(i+1)+' · '+epochs[i][1];
 function timeline(ch){
  stop=+ch?Math.min(+ch,epochs.length)-1:0;mode='all';trace='';
  const placesUsed=uniq(epochs.flatMap(t=>t[5].map(e=>e[1]))).sort((a,b)=>a-b);
  const cast=uniq(epochs.flatMap(t=>t[5].flatMap(e=>e[2].map(n=>atlas.canon(n))))).sort((a,b)=>atlas.names[a].localeCompare(atlas.names[b]));
  set(top('World timeline  /  12 story windows','Sparta through time','Drag through the story or trace a person or place across the whole journey.',btn('Open in Path explorer →',"paths.openPhase(+$('fphase').value)",'dghost'))+
   `<div class="fsundial"><div class="fbar"><button class="dghost" id="fprev" onclick="fieldbook.tick(-1)" aria-label="Previous stop">←</button><div class="fdial"><div class="fdots">${epochs.map(([c,t],i)=>`<button onclick="fieldbook.seek(${i})" title="${esc(t)}"><b>${num(i+1)}</b><span>${esc(t)}</span></button>`).join('')}</div><input id="fslider" aria-label="Story checkpoint" type="range" min="0" max="${epochs.length-1}" value="${stop}" oninput="fieldbook.seek(+this.value)"></div><button class="dghost" id="fnext" onclick="fieldbook.tick(1)" aria-label="Next stop">→</button></div><div id="fera" aria-live="polite"></div></div>
   <div class="ftools">${chooser('fphase','Story window',epochs.map((t,i)=>[i,phaseLabel(i)]),stop,'fieldbook.seek(+this.value)')}${chooser('fmode','Event type',[['all','All changes'],['S','Story events'],['C','Conditional scenes'],['A','Access changes']],mode,'fieldbook.refine()')}${chooser('ftrace','Follow across timeline',[['','Follow a character or location…'],...cast.map(k=>['p'+k,atlas.names[k]]),...placesUsed.map(k=>['r'+k,room(k)])],trace,'fieldbook.refine()')}<span id="ftally"></span></div><div id="ftrail"></div><div id="fchanges" class="fgrid"></div>
   <p class="ffine">Each stop groups related scenes in a suggested order. Portraits identify people involved, including offscreen references. A story event follows progress, but its cast can still depend on earlier choices. Open a room for the full placement index.</p>`);
  seek(stop);
  if(typeof ch==='string'&&ch.startsWith('p')){$('ftrace').value=ch;refine()}
 }
 function seek(i){
  stop=Math.min(epochs.length-1,Math.max(0,i));trace=$('ftrace').value='';mode=$('fmode').value='all';
  const [chapter,label,title,note,refs,rows]=epochs[stop];
  $('fphase').value=$('fslider').value=stop;$('fslider').style.setProperty('--pos',(100*stop/(epochs.length-1))+'%');
  $('fslider').setAttribute('aria-valuetext',phaseLabel(stop));
  $('fprev').disabled=!stop;$('fnext').disabled=stop===epochs.length-1;
  document.querySelectorAll('.fdots button').forEach((b,j)=>{b.className=j===stop?'here':j<stop?'past':'';b.setAttribute('aria-pressed',j===stop)});
  $('fera').innerHTML=`<div>${h('Chapter '+num(chapter)+'  /  '+phaseLabel(stop))}<h3>${esc(title)}</h3><p>${esc(note)}</p></div>${nav('journey','Chapter '+chapter+' ↗',chapter)}`;refine()
 }
 function refine(){
  trace=$('ftrace').value;mode=$('fmode').value;
  const list=epochs.flatMap(([c,t,_,__,___,rows],j)=>rows.filter(([k,r,pp])=>(mode==='all'||mode===k)&&(!trace?j===stop:trace[0]==='p'?pp.some(n=>atlas.canon(n)==+trace.slice(1)):r==+trace.slice(1))).map(e=>[j,e]));
  const matches=uniq(list.map(([j])=>j));
  document.querySelectorAll('.fdots button').forEach((el,j)=>el.classList.toggle('fmatch',!!trace&&matches.includes(j)));
  const person=trace.startsWith('p'),tid=+trace.slice(1);
  $('ftrail').innerHTML=trace?'<div class="fhead">'+h('Scenes involving')+'<b>'+esc(person?atlas.names[tid]:places[tid])+'</b>'+(person?ties(tid):pop('room',tid,'Room evidence ↗','devlink'))+'</div><div class="dfast">'+matches.map(j=>'<button class="devlink fjump" onclick="fieldbook.seek('+j+')"><small>'+esc(phaseLabel(j))+'</small>'+esc(uniq(list.filter(([n])=>n===j).map(([_,e])=>person?places[e[1]]:e[3])).join(' · '))+'</button>').join('<span aria-hidden="true">→</span>')+'</div>':'';
  $('ftally').textContent=list.length+(trace?' across the timeline':' at this stop');
  $('fchanges').innerHTML=list.map(([j,[k,r,pp,title,note,i,keys]])=>`<article class="fcard" style="--accent:${tr[k][1]}">${trace?btn(phaseLabel(j)+' →','fieldbook.seek('+j+')','devlink'):''}<div class="fline">${chip(...tr[k])}${portraits(pp)}</div>${pop('room',r,room(r),'fplace')}<h4>${esc(title)}</h4><p>${esc(note)}</p>${links(proof(keys))}${links(guide(i)+run(i)+map(i))}</article>`).join('')||empty('No changes match this filter. Try All changes.')
 }
 const empty=t=>`<p class="fempty">${esc(t)}</p>`;
 const gear=ids=>links(ids.map(n=>pop('item',n,'#'+n+' '+obj[n],'devlink fgear')).join(''));
 const leads=[
 ['Unlinked sequence','What if Arkhan ran away?',84,'Zed catches Arkhan fleeing the council attack and calls him a coward. These first three temple cues have recordings, but no matching location calls. Compare the next three, which belong to the separate confrontation over Jedar.',9,'L20D01 L20D02 L20D03','L20D04 L20D05 L20D06'],
 ['Unlinked interaction','The sealed guardroom',57,'Six corridor lines describe a closed entrance and increasingly frustrated attempts to open it. They suggest a planned interaction. There is no evidence here of a playable room beyond the door.',4,'L02D308 L02D309 L02D310 L02D311 L02D312 L02D313',''],
 ['Alternate exchange','A different pursuit of Dhorkan',26,'Two versions of Arkhan and replies from Phedoria suggest a different reaction to the passage. Compare the indexed accusation that Phedoria missed on purpose. The numbered suffix alone cannot establish the sequence.',51,'L06D33A L06D33C L06D34A L06D34B L06D60','L06D33B L06D41'],
 ['Production note','Two voices, one memory',20,'The English notes explicitly describe mixing Rylsadhar’s voice with Arkhan reading the same line. That could explain why the father’s recording lacks an independent call. Listen to the readings side by side.',12,'LCOD999','LCOD100D LCOD101D'],
 ['Missing recordings','The rampart barricade',86,'The speaker notes specify two infected forms striking a barricade. Neither line has a matching WAV. Two nearby voice names lack text, but their numbers alone cannot match them to the subtitles.',70,'L36D50 L36D52','L36D53 L36D54'],
 ['Unlinked observations','A bed above Leona',14,'Two English cues describe sleeping high up at the refuge. The speaker notes link them to different forms. Look for an inspection target during a visit to Leona.',74,'L39D110 L39D111','L39D24 L39D25'],
 ['Unlinked observations','Heat beyond the wall',25,'The final chamber has a pair of remarks about the heat and the Light Force. Check the linked confrontation separately. These lines give no evidence of a second ending.',82,'L43D05A L43D05B','L43D02 SC25'],
 ['Shared engine','A search with no loot',1,'A line about an empty body has no matched location call, but its ID occurs in the executable. Another shared search line has identical English wording to one with many calls. Both are reasons to treat the gap cautiously.',97,'LCOD81 LCOD09A','LCOD09'],
 ['Voice files','An extra digit or a new take?',13,'The landing has an extra recording numbered 010 beside the indexed 10. The ramparts also have two 80A stems, one ending in an underscore. Their files differ. Compare the voices before assigning a role.',57,'L48D010 L36D80A L36D80A_','L48D10'],
 ['Call without text','Two forms underwater',1,'Two calls in the shared script test room 35 and distinguish infected forms 2 and 3. Their English text is missing. Compare the separate suffocation lines in the underwater script.',73,'L35D05 L35D06','L35D27 L35D28'],
 ['Call without text','A blow in the hall',33,'One missing stockade ID is actually called in the palace hall with the disguised Kalhi record active. Another appears in the stockade during a hit check. Open both to see the distinct conditions.',23,'L04D341 L04D10','L08D212'],
 ['Call without text','The Oiler’s unfinished exchange',8,'A shared ID is called in the laboratory for dark stance and advanced Arkhan while object analysis is at 3. The missing words cannot be recovered from this check.',67,'LCOD22','Vb7c L05D70F']
 ];
 const rare=[
 [17,59,'Ian believes Arkhan','After the Well, enter from the hall with no Delia escort. Put the weapon away before explaining the poisoning.','L02D88 L02D90A L02D91C'],
 [47,81,'A replacement jailer','Remove Gork before a qualifying capture. Listen for Sordos calling Telk by name.','L32D08 L32D70'],
 [71,6,'A wound gives Arkhan away','Return Lodar’s counter in dark stance after turning him against you. Compare the account if you stopped after the warning.','L18D284 L18D286 V570'],
 [64,11,'A surviving record of Before','Look behind the left sleeper for Thunderbolt 23. Try the dark interaction at the wall and operate the other panel. The recording varies with form.','L13D01 SC13 SC14'],
 [28,87,'Kabak’s missing pestle','The Provider responds to both tools. The pestle is attached to Kabak as a prop, but his sampled inventory only lists the saber. The pickup remains unresolved.','L14D229 L14D230A'],
 [65,76,'The bunk hides a shortcut','Advance prisoner state beyond 1. Search the bunk in dark stance and interact again for crystal 19, skipping the need to cut a replacement.','Ve30 L04D72A L04D73A']
 ];
 let category='leads';
 const sections={leads:'Case notes',rare:'Rare scenes',unlinked:'Unlinked text',voice:'Extra voices',call:'Missing text'};
 function secrets(){
  category='leads';
  set(top('Secrets & unused content  /  File investigation','Traces of other scenes','Inspect the English lines, recordings and script calls. Unmatched files alone cannot confirm a cut scene.',nav('line','Dialogue index ↗'))+
   `<div class="ftools" id="fsecret">${arr(sections).map(k=>btn(sections[k]+'  ·  '+(k==='leads'?leads.length:k==='rare'?rare.length:arr(odd).filter(id=>odd[id][0]===k).length),"fieldbook.which('"+k+"')",'dghost')).join('')}<input id="fquery" class="dchoose" type="search" aria-label="Search current collection" placeholder="Search in this collection…" oninput="fieldbook.investigate()"></div><p id="fcontext" class="ffine"></p><div class="fgrid" id="fleads"></div>`);
  which(category)
 }
 function which(k){category=k;$('fquery').value='';Array.from($('fsecret').querySelectorAll('button')).forEach((b,j)=>b.setAttribute('aria-pressed',arr(sections)[j]===k));investigate()}
 function investigate(){
  const q=$('fquery').value;
  const list=category==='leads'?leads:category==='rare'?rare.map(([i,id,t,n,keys])=>['In the scripts',t,id,n,i,keys,'']):null;
  const keys=arr(odd).filter(k=>odd[k][0]===category);
  const note={leads:'Compare the evidence on each card. Open any cue to inspect the full line, its calls and available local audio.',rare:'These interactions have script evidence. Check each condition in the guide before trying it.',unlinked:'These English IDs have no matched location call. Two also lack a recording. LCOD81 occurs in the executable.',voice:'These WAV filenames lack matching English text. No two files in this group are byte-identical to each other or to another indexed recording. The 35 RCOD names may be related to shared interactions.',call:'These script calls have no matching English dialogue entry. Open a cue to inspect its location and conditions.'};
  const cards=list?list.filter(row=>find(row.join(' ')+' '+people[row[2]]+' '+row[5].split(' ').map(k=>dialogs[k]?.[0]?.[0]?.[1]).join(' '),q)).map(([type,title,id,note,i,keys,compare])=>`<article class="fcard"><div class="fline">${chip(type,category==='rare'?teal:gold)}${portraits([id])}</div><h4>${esc(title)}</h4><p>${esc(note)}</p>${links(proof(keys.split(' ')))}${compare?h('Compare')+links(proof(compare.split(' '))):''}${links(guide(i)+run(i))}</article>`):
  keys.filter(k=>find(k+' '+dialogs[k][0].flat().join(' ')+' '+dialogs[k][3]+' '+dialogs[k][1].map(i=>room(ev[i][0])).join(' '),q)).map(k=>{
   const [rows,ids,wave,other]=dialogs[k],dur=odd[k][1],otherId=k.startsWith('RCOD')?'L'+k.slice(1):null;
   return `<article class="fcard fsmall"><div class="fline">${token(k)}${chip(wave?dur+' sec':'No WAV',wave?teal:red)}</div>
   ${rows.length?`<h4>${esc(rows[0][1])}</h4><p>${esc(rows[0][0])}</p>`:`<p>${ids.length?esc(ids.map(j=>room(ev[j][0])+' · '+ev[j][4]).join(' ')):esc(wave?.[2])}</p>`}
   ${other?h('Also in '+other):''}${otherId&&dialogs[otherId]?links(h('Similar name')+token(otherId)):''}${links(pop('line',k,wave?'Inspect & listen ↗':'Inspect evidence ↗','devlink'))}</article>`
  });
  $('fcontext').textContent=cards.length+' results · '+note[category];$('fleads').innerHTML=cards.join('')||empty('No matches in this collection.')
 }


 // Read only from a local File selected by the user. No persistent storage or writes.
 const actorIds=arr(people).map(Number).filter(n=>n>=5);
 const actorKey=n=>'V'+(400+n*4).toString(16);
 function decode(buffer){
  const dv=new DataView(buffer),len=dv.byteLength,read=o=>dv.getInt32(o,true),ascii=(o,n)=>String.fromCharCode(...new Uint8Array(buffer,o,n)).split('\0')[0];
  const fail=()=>{throw new Error('Unrecognized save layout. Choose an original Dark Earth 1.1 SAVE file ending in .$$$. A .VIG preview or an edited or different version may not match.')};
  if(len<171157||len>600000||read(0)!==3744||ascii(36444,6)!=='gravit')fail();
  const pos=len-36780,roomNo=read(36044),count=read(pos-4);
  if(!places[roomNo]||roomNo<1||count<0||count>100000||count&&dv.getUint8(pos-5)!==76)fail();
  const bases=[];
  for(let base=39836;base+131321<=len;base+=3776){
   let tail=len-base-131321;
   if(tail%24!==0||tail>24*400||read(base+24)!==roomNo)continue;
   const val=k=>read(base+parseInt(k.slice(1),16));
   if(!D.enm.V194[val('V194')]||!D.enm.V198[val('V198')]||!D.enm.Vb04[val('Vb04')])continue;
   if(actorIds.some(k=>Math.abs(val(actorKey(k)))>100))continue;
   bases.push(base)
  }
  if(bases.length!==1)fail();
  const base=bases[0],fields={};
  for(let k of [...arr(gloss),...actorIds.map(actorKey)])fields[k]=read(base+parseInt(k.slice(1),16));
  const history=[];
  for(let j=0;j<Math.min(count,512);j++){
   const k='L'+ascii(pos+j*8,7);
   if(!/^L(?:COD|\d\dD)\d{1,3}[A-Z]?$/.test(k))break;
   if(Object.hasOwn(dialogs,k))history.push(k)
  }
  if(count&&!history.length)fail();
  const held={};
  for(let id of actorIds){
   const slots=Array.from({length:8},(_,j)=>dv.getUint16(len-39693+id*16+2*j,true));
   held[id]=slots.filter(x=>x&&obj[x%100]).map(x=>x%100)
  }
  return {base,fields,history,count,held}
 }
 function diagnose({fields:v,history}){
  let rows=[];
  const dead=id=>v[actorKey(id)]===2,form=v.V194,well=v.Vb04,late=v.Vbe4||v.Vb38,flags=v.V32c||v.V330;
  const add=(type,t,n,g,k)=>rows.push([type,t,n,g,k.split(' ')]);
  if(dead(43)&&dead(44)){
   const seen=history.some(k=>['L10D01A','L10D01B','L02D666B','L02D669'].includes(k));
   add(seen?'Recorded':form===1?'Risk':'Past','Both hall guards have fallen',seen?'The dialogue list includes Zed’s reaction. Compare the corridor and square versions.':'Their early conversations are gone. In uniform, returning from the hall with the required encounter state can bring Zed’s fatal intervention.',27,actorKey(43)+' '+actorKey(44)+' L10D01A L02D666B')
  }else if(form<=1)add('Try','On the early watch',dead(43)||dead(44)?'One hall guard has the death state. The original conversation with both guards may be lost.':'Try both guards before contamination. A drink offer and a repeat approach can get different answers.',27,'L08D26 L08D28');
  if(form===0)add('Try','Leave before dressing','Visit the corridor briefly, then return to Kalhi before putting on the uniform.',2,'V194 L02D02A');
  if(form===1&&!(dead(43)&&dead(44)))add('Try','What Jedar sees','Bring the saber to duty. Delaying with a battle-ax or without the saber can produce different complaints.',9,'V19c L20D08B L20D08C');
  if(form>=2)add('Past','Morning duty has ended','The undressed replies, Zed’s practice and Jedar’s equipment check belong to earlier forms. A missing cue here cannot prove that you skipped it.',6,'V194 L07D23');
  if(dead(56))add('Past','Dulnys in the hospital','Check the later operating table scene and the reactions after the hospital fight.',19,actorKey(56)+' L24D58');
  if(dead(57))add('Past','The early office sentry','His living replies are gone. Ian has a separate late appearance after the Well.',17,actorKey(57)+' L02D88');
  if(v.V32c&&v.V330)add('Risk','Conflicting fate fields','Both candidate fields are set. No victim can be assigned reliably from this snapshot.',54,'V32c V330');
  else if(flags)add('Recorded',v.V32c?'Cell route indicated':'Passage route indicated',v.V32c?'The father’s passage warning is normally excluded. Rylsadhar is the victim at the Well.':'The special Zed cell scene is normally excluded. Check the Scavenger rescue. Zed is the victim at the Well.',54,'V32c V330 L39D24 L39D25');
  else if(!well){
   if(v.Vbb0===2)add('Try','Check Zed’s cell',v.Vf24===5?'Zed appears to be available. Save before using key 14 or entering the hidden passage.':'Hospital defeat is set. Check the prison after Sordos. The victim is still undecided by these fields.',48,'Vbb0 Vf24 V32c V330');
   else if(v.Vbb0===10)add('Try','Find the hidden passage','The throne defeat is set. Use the stiletto after showing the proof. Neither fate field has advanced yet.',51,'Vbb0 V330');
   else add('Ahead','Two possible victims','Neither fate flag is set. Keep a save before fighting Thanandar in the hospital. Check the cell and passage requirements separately.',43,'Vbb0 V32c V330')
  }
  if(!well&&form>=2){
   if(v.Vb40===1)add('Try','Visit Kalhi in the stockade','Look for key 89 and bring the old uniform if you want to test the disguise.',20,'Vb40 L04D53A');
   if(!dead(5)&&v.Vebc<=2)add('Try','Ask Sesekhan about the disease',v.Vebc?'Research has started. Come back after the delay.':'Ask the archivist to research the disease, then return after a delay.',13,'Vebc L28D53D');
   if(!dead(13)&&!dead(33)&&v.Vbbc<3)add('Try','First tower errand',v.Vbbc===2?'Check the tower now. The Well disaster closes this window.':'Bring Kalhi to Danrys, start the conversation, then use the checked street exit before the Well falls.',55,'Vbbc Vb04');
   if(v.Vbbc>=3&&v.Vbbc<=8)add('Try','Follow Kalhi’s next errand',v.Vbbc>=7||dead(65)?'Check the ammunition dispute at the landing. A dead Jenna skips the cabaret meeting.':'Return to the forge between visits to the cabaret street and the landing.',v.Vbbc>=7||dead(65)?57:56,'Vbbc L19D01 L48D08A')
  }
  if(well===2){
   add('Past','The tower has changed','The early tower fight is past. Try the landing approach for the late confrontation with Dhorkan.',63,'Vb04 L49D09');
   if(v.V5c4!==2&&!late&&v.Ved0!==5)add('Try','Stockade shortcut','After the prisoner state advances, inspect the bunk in dark stance and search again.',65,'V5c4 Ve30');
   if(!late&&!dead(86)&&!v.Vf50)add('Try','The rampart scout','Check the duel before advancing it. Lodar’s survival and his counter give different conversations.',70,'Vf50 L36D03')
  }
  if(dead(9))add('Past','Danrys’ living services','Repairs, the password and weapon orders require the living smith. Check the powered grinder or the stockade for the missing cut.',77,actorKey(9)+' Vbf4');
  else if(!late&&form>=2)add('Ahead','Preserve the forge','Give Danrys design 50 before handle 9. Finish the weapon and crystal work before opening the study.',53,'Vecc Vbe4');
  if(dead(6))add('Past','Sadak’s exchanges','The Yong and counter conversations require Sadak. Try the drinkers for the pact story.',45,actorKey(6)+' L31D15B');
  else if(form===2&&!well&&!v.Vbc8)add('Try','Find a way aboard',!dead(10)?'Ask Delia calmly for the gift request. Alternatively get turned away first and ask Danrys if he is alive.':'Delia’s gift route may be gone. Try Danrys after a refusal or free Sadak’s man later.',36,'Vbc8 L16D74C L15D552C');
  if(late)add('Try','The late witnesses',v.Vb38>=2?'Lory’s chambers have advanced. Bring the news to Sesekhan if alive, then check the sanctuary.':'Check the archive before Lory’s room for the screams. Watch for Kalhi at the forge.',79,'Vbe4 Vb38 L21D80A');
  return rows
 }
 function saves(){
  set(top('Savegame analyzer  /  Experimental','A snapshot of Sparta','Open a single local save to inspect its character records, dialogue references and likely opportunities.')+
   `<div class="fconfig freader"><div><h4>Choose a SAVE file</h4><p>Look in the game’s <code>save</code> folder for <code>SAVE01.$$$</code> or another slot. The .VIG is a preview.</p></div><div><label class="ffile">Open local save<input type="file" id="fload" aria-label="Open local save" onchange="fieldbook.loadSave(this)"></label>${btn('Clear','fieldbook.clear()','dghost')}</div></div>
   <div id="fstatus" role="status"></div><div id="fsnapshot"><div class="fgrid">${[['01','Character records','Inspect active, dead and uncertain actor states separately, including alternate forms of the same person.'],['02','Branch clues','Look for openings, missed windows and conditional risks. Each suggestion links to its evidence.'],['03','Dialogue references','Open individual lines found in the save. A missing reference tells us little about what you heard.']].map(([n,t,s])=>`<article class="fcard">${h(n)}<h4>${t}</h4><p>${s}</p></article>`).join('')}</div></div>
   <details class="fdetail"><summary>Read-only analysis and format limits</summary><p>The file stays in this browser tab. Switching sections or clearing the result discards the display. Nothing is written to the save or sent over the network.</p><p>Tested with nine supplied early saves. The reader checks the file header, a marker, the room in two places, block alignment and field ranges. It reads little-endian story values and a bounded list of cue references. Late-game interpretations come from the script checks and have no late sample here for validation. A saved state cannot prove the path taken or whether every requirement for a new scene is met.</p></details>`)
 }
 async function loadSave(el){
  const file=el.files[0];if(!file)return;
  const out=$('fsnapshot'),msg=$('fstatus');out.innerHTML='';msg.textContent='Checking the save…';
  try{
   if(file.size>600000)throw new Error('This file is larger than the supported save layouts. Choose an original SAVE slot.');
   const info=decode(await file.arrayBuffer());if(!el.isConnected||el.files[0]!==file)return;
   msg.textContent='';out.innerHTML=report(info,file.name)
  }catch(e){if(el.isConnected&&el.files[0]===file)msg.textContent=e.message}
 }


 function report(info,name){
  const {base,fields:v,history,count,held}=info,form=D.enm.V194[v.V194],stance=D.enm.V198[v.V198];
  const states=[[],[],[]];
  actorIds.forEach(id=>states[({1:0,2:1})[v[actorKey(id)]]??2].push(id));
  const rows=diagnose(info);
  const marker=v.Vbe4||v.Vb38?10:v.Vb04===2?8:v.V32c||v.V330?7:v.V194<2?v.V194+1:v.Vbbc?5:v.Vb40?4:3;
  const records=states.map((pp,j)=>`<details class="fdetail" ${j===1&&pp.length?'open':''}><summary>${chip(['Active · 1','Death state · 2','Uncertain or inactive'][j],[teal,red,blue][j])} ${pp.length} records</summary><div class="fgrid">${pp.map(id=>{
   const k=actorKey(id);
   return `<article class="fcard fsmall"><div class="fline">${portraits([id],38)}${pop('flag',k,k+' = '+v[k],'token')}</div><h4>${esc(people[id])}</h4>${j===1&&D.after[id]?'<p>'+esc(D.after[id][0])+'</p>':''}${held[id].length?h('Carried slots')+gear(held[id]):''}${links(pop('person',id,'Actor '+id+' ↗','devlink')+ties(atlas.canon(id)))}</article>`
  }).join('')}</div></details>`).join('');
  const flags=arr(gloss).map(k=>`<div>${pop('flag',k,k,'token')} <span>${esc(gloss[k])}</span><b>${v[k]} ${esc(D.enm[k]?.[v[k]]||'')}</b></div>`).join('');
  return `<div class="fsum"><div class="fline"><div>${h('Read only  /  '+name)}<h3>${esc(room(v.V18))}</h3></div>${nav('timeline','Related timeline window ↗',marker)}</div>
   <div class="dfast">${chip(form,gold)}${chip(stance,teal)}${chip(D.enm.Vb04[v.Vb04],blue)}${v.V19c&&obj[v.V19c]?pop('item',v.V19c,'Selected · '+obj[v.V19c],'devlink'):chip('Selected item · '+v.V19c,blue)}${chip(states[0].length+' active',teal)}${chip(states[1].length+' death states',red)}</div><p>Room and form match the supported layout at byte ${base}. Branch suggestions interpret individual checks. Late states are provisional.</p></div>
   <h3>Opportunities and consequences</h3><div class="fgrid">${rows.map(([t,title,n,i,keys])=>`<article class="fcard">${chip(t,({Try:teal,Past:red,Risk:red,Recorded:gold})[t]||blue)}<h4>${esc(title)}</h4><p>${esc(n)}</p>${links(proof(keys))}${links(guide(i)+run(i))}</article>`).join('')}</div>
   <h3>Character records</h3><p>Active usually indicates a living record. Death can also follow a script. Zero may mean unseen, absent or replaced. A person can have several records. A carried item might never become loot.</p>${records}
   <details class="fdetail"><summary>Dialogue in this save · ${history.length} matched references</summary><p>Saved order, including repeats. The reader checks up to 512 entries. ${count} reported in this file. This may be a partial history.</p>${history.map((k,j)=>`<div class="fhist">${num(j+1)} ${token(k)} <span>${esc(dialogs[k][0]?.[0]?.[1]||'No English subtitle')}</span></div>`).join('')}</details>
   <details class="fdetail"><summary>Inspect ${arr(gloss).length} state fields</summary><p>Temporary fields and room-specific meanings can change. Select a field for its script checks.</p><div class="fflags">${flags}</div></details>`
 }
 const start=(view,ch)=>({timeline,secrets,saves})[view](ch);
 return {start,seek,tick:d=>seek(stop+d),refine,investigate,which,decode,diagnose,loadSave,clear:saves}
})();
