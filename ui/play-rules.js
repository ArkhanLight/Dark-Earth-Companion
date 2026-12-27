// An observation is a fact the player actually saw. Never infer death from
// fighting, success from trying, or a previous visit from navigation.
const playRules=(()=>{
 const order=D.play.order.flat(), records=new Map(), effects=[];
 const canonical=n=>+(D.canonical[n]??n);
 const add=(id,label,scene=0,actors=[],places=[],kind='action')=>{
  records.set(id,{id,label,scene,actors:uniq(actors.map(canonical)),places:uniq(places.map(Number)),kind})
 };
 const bedroom=[
  ['Got dressed before going out',[84],[1,2]],['Stepped out undressed',[12,84],[1,2]],
  ['Waited by the bed',[12],[1]],['Threatened or attacked Kalhi',[12,26],[1]]
 ];
 const custom={
  '56.2':'Jenna was alive at the meeting','56.3':'Jenna was dead before the meeting',
  '54.1':'Zed transformed in the cell','54.2':'Rylsadhar died in the passage',
  '60.1':'Approached the Builders’ guard calmly','30.2':'Threatened or struck Danrys',
  '53.3':'Killed Danrys before placing the order','55.3':'Left the rescue or saw it fail',
  '65.2':'Searched the bunk','43.1':'Fought Thanandar at the hospital',
  '4.1':'Asked Muldar to see Dhorkan','4.2':'Threatened Muldar'
 };
 for(const n of order){
  const c=cards[n-1];
  if(n===2){bedroom.forEach(([label,cast,rooms],i)=>add('2.'+(i+1),label,2,cast,rooms));continue}
  D.play.scenes[n].actions.forEach((a,i)=>{
   const id=n+'.'+(i+1);
   const name=custom[id]||a.title||c[3][i][0];
   const actorIds=a.actors.slice(), rooms=new Set();
   for(const [k,[row]] of Object.entries(D.reactions[n])){
    if(row!==i)continue;
    for(const j of (dialogs[k]||cin[k])?.[1]||[]){
     const [r,,cmd]=ev[j];
     if(c[1].includes(+r))rooms.add(+r);
     if(cmd[0]==='D'&&people[cmd[2]])actorIds.push(+cmd[2])
    }
   }
   add(id,name,n,actorIds,rooms.size?[...rooms]:c[1],n>=83?'story':'action')
  })
 }
 for(const [id,title] of Object.entries(D.characters)){
  if(+id===1)continue;
  add('met:'+id,'Met '+title,0,[+id],[],'person');
  // Alternate records for the same person share one status.
  if(+id>4)add('dead:'+id,title+' died',0,[+id],[],'death')
 }
 for(const [id] of Object.entries(D.roomguide))add('visit:'+id,'Visited '+places[id],0,[],[id],'visit');
 const facts=[
  ['hospital',43,'Thanandar died at the hospital',[24]],
  ['zed',48,'Zed transformed when I opened the cell',[27]],
  ['father',51,'I witnessed Rylsadhar’s death in the passage',[20]],
  ['password',39,'Learned Sadak’s password',[6]],
  ['turnedAway',37,'The Wreck turned me away',[6,62]],
  ['rescued',52,'Sadak’s captive escaped alive',[66,6]],
  ['pact',50,'Read the signed pact',[11,23]],
  ['tower',55,'Kalhi survived the tower rescue',[13]],
  ['counter',70,'Picked up Lodar’s counter',[86]],
  ['meal',60,'Gave the guard fish or smoked meat',[32]],
  ['drink',60,'The thirsty guard accepted the full gourd',[32]],
  ['bunk',65,'Found the missing crystal in the bunk',[9]],
  ['power',66,'The forge is running again',[9]],
  ['rock',74,'Collected the raw crystal sliver',[14]],
  ['pattern',77,'Have the bow and both cut pieces',[9]],
  ['diagram',53,'Danrys accepted the diagram',[9]],
  ['handle',53,'Handed over the handle after the diagram',[9]],
  ['suit',72,'Assembled the diving suit',[86]],
  ['oiled',69,'Obtained the oiled explosive',[8,10]],
  ['well',54,'The Well is destroyed',[20,27]]
 ];
 for(const [id,n,label,cast] of facts)add(id,label,n,cast,cards[n-1][1],'fact');

 // Rules point to individual actions, never to an entire scene or chapter.
 // The last two columns stay visible as the reason and the source of a change.
 const rule=(condition,type,targets,reason)=>{
  for(const id of targets.split(' '))effects.push({condition:condition.split(' '),type,id,reason})
 };
 const stop=(ifSeen,ids,why)=>rule(ifSeen,'locked',ids,why);
 const open=(ifSeen,ids,why)=>rule(ifSeen,'open',ids,why);
 const change=(ifSeen,ids,why)=>rule(ifSeen,'changed',ids,why);
 const need=(ifSeen,ids,why)=>rule(ifSeen,'need',ids,why);
 // A death can be reported at a character, or implied by an explicit outcome.
 const implies={
  '39.3':['dead:6'],'53.3':['dead:9'],'62.2':['dead:7'],'17.2':['dead:57'],
  '56.3':['dead:65'],'27.3':['dead:43','dead:44'],'16.3':['dead:87'],
  '66.1':['dead:9'],'9.4':['dead:18'],'41.1':['dead:23'],
  '48.2':['zed'],'54.1':['zed'],'54.2':['father'],'76.3':['bunk'],
  '50.2':['pact'],'38.1':['rescued'],'19.3':['healerGone'],'hospital':['healerGone'],
  '18.2':['healerGone'],'drink':['meal']
 };
 stop('2.1','2.2','You dressed before the first exit. The undressed greeting is past.');
 stop('2.2','2.1','Your first exit was undressed. You can still put the uniform on afterward.');
 change('2.2','4.1','If you are still undressed, go back for the uniform first.');
 change('4.2','4.1','Switch back to calm to hear Muldar respond to the apology.');
 change('4.1','4.2','If you already passed the sentry, the repeat exchange differs.');
 change('5.1','4.1 4.2','You have your orders. This is now a return visit.');
 change('6.1','9.1','Jedar checks which weapon you bring. A battle-ax can draw a different reply.');
 stop('27.3','27.1 27.2 86.1','Both hall guards are dead. Their later conversation cannot occur.');
 change('27.3','4.2','Zed can confront you about the two guards while the early watch is active.');
 stop('8.3','8.1 8.2','You skipped the visit before guard duty.');
 stop('9.2','8.1 8.2 8.3 6.1 6.2 27.1 7.1','The pre-attack visit has ended.');
 change('9.2','10.1 27.2','The contamination changes how the guards react.');
 stop('dead:41','9.1','Jedar cannot inspect your weapon after his death.');
 change('11.2','12.1','The hospital alert can move Kalhi and Phedoria outside.');
 stop('11.1','11.2','You already left the hospital without the alarm.');
 stop('11.2','11.1','You left with the alarm raised.');
 stop('dead:10','35.1','Delia can no longer perform at the cabaret.');
 stop('dead:5','13.1 13.2 13.3 13.4 14.1 79.1','Sesekhan can no longer examine items or report what he heard.');
 stop('dead:87','16.1 16.2 28.1','Kabak cannot appear alive or calm Lars.');
 change('dead:87','16.3','Lars can attack without Kabak there to intervene.');
 stop('dead:57','4.1 4.2 17.1','The office sentry is dead. Ian has a separate watch.');
 stop('dead:59','17.3','Ian cannot answer on the later watch.');
 change('23.1','24.1','If Kalhi changed away from the guard, let her do the talking.');
 stop('dead:55','24.1 24.2','The platform guard is dead. Neither distraction applies.');
 stop('dead:13','21.1 21.2 23.1 23.2 24.1 24.2 29.1 55.1 55.2 56.1 56.2 57.1 57.2 57.3','Kalhi cannot take part in the encounter.');
 change('dead:13','29.2 79.3','Kalhi’s death changes the conversation at the forge.');
 open('tower','56.1','Kalhi survived. Return to the forge to continue her errand.');
 stop('well','55.1 55.2','The tower rescue window closed when the Well fell.');
 stop('dead:65','32.2 56.2','Jenna is dead. The meeting outside the Silver Reed is skipped.');
 change('dead:65','57.1','The errand can skip directly to the ammunition dispute.');
 stop('56.2','56.3','Jenna was present at this meeting.');
 stop('56.3','56.2','You recorded that Jenna was dead at this meeting.');
 change('56.2','57.1','Follow up at the forge after the Silver Reed meeting.');

 stop('dead:9','30.1 30.2 31.1 31.2 37.2 53.2 67.1 76.1 76.2 diagram handle','Danrys is dead. His repairs, advice and commissions are unavailable.');
 change('dead:9','31.3 66.1 66.2 77.1 77.3','Danrys is dead. Check the power and the option to cut the crystal yourself.');
 change('dead:9','79.3','If Kalhi is present, she can react to finding Danrys dead.');
 open('dead:9 power rock pattern','77.3','The forge is running and you have the raw crystal and pattern.');

 open('diagram','handle','Danrys accepted the diagram. Give him the metal handle next.');
 change('handle','53.2','Leave the forge and return after the crafting delay.');
 change('rock','76.2','The raw sliver is available. Danrys still needs to see the pattern.');
 change('bunk','73.1 74.1 76.2 77.3','You found the stockade piece. You may skip the replacement route.');
 open('bunk','76.3','You can tell Danrys that the replacement is unnecessary.');
 change('65.3','74.1','A sliver from outside can substitute for the bunk piece.');
 open('suit','73.1','The diving suit is assembled. Check the sewer ladder.');
 stop('dead:14','74.2 75.1','Leona cannot explain the Well or the spring.');
 change('75.2','75.1','You already drank. The first-use warning can differ.');
 change('14.3','36.1','Delia can still ask for a gift, but you traded the mirror. Ask Danrys or rescue the captive instead.');
 stop('14.3','14.2 14.1','You traded the only mirror. You can no longer show it or give it to Delia.');
 stop('14.2','14.3 14.1','You gave Delia the mirror. You cannot trade or show it again.');
 change('14.2','39.1','Confirm that Delia actually gave you the password.');
 stop('dead:16','14.3 33.1 33.2 33.3 42.1 42.2','The Provider can no longer barter or answer questions.');
 stop('dead:10','14.2 36.1 36.2 68.1 68.2 69.1','Delia cannot give the password or complete the reunion.');
 stop('dead:8','22.2 26.1 26.2 67.2 69.1','Bogdaran can no longer study the object or complete the reunion.');
 change('dead:8','69.2','Check the oil barrel again after the delay.');
 open('oiled','80.1','You have the treated explosive. Use the steel key and get clear.');
 open('turnedAway','37.2','The Wreck refused entry. Ask Danrys for help after the introduction.');
 open('password','39.1','You know the password. Try it at the Wreck.');
 open('rescued','38.2','The surviving captive can introduce you at the Wreck.');
 change('39.1','40.1','If Sadak accepted you, offer a suitable weapon for Yong.');
 change('40.1','40.2','Your next information depends on whether you won.');
 stop('dead:6','37.2 38.2 39.1 39.2 40.1 40.2 40.3 41.1 41.2 41.3 71.1 71.2 71.3','Sadak is dead. His introductions, Yong and the counter exchange are closed.');
 change('dead:6','45.1','The drinking guards are another source of information about Dhorkan.');
 stop('dead:66','38.1 38.2 rescued','The captive cannot introduce you to Sadak.');
 open('counter','41.3 71.1','You have Lodar’s counter. Return to Sadak at the Wreck.');
 change('dead:86','70.3 71.1','Search for Lodar’s counter. His death alone does not give it to you.');
 stop('dead:86','70.1','You can no longer save Lodar.');
 change('70.1','72.2','Ask Lodar about the helmet if he survived.');
 stop('dead:7','61.2 61.3 62.1','Bandor is dead. Check his body and the compartment for alternatives.');
 change('dead:7','62.3','Check the compartment and the serpent mechanism.');
 stop('dead:32','60.1 60.2 meal drink','The guard is dead. The food and drink exchanges are closed.');
 change('60.2','60.1','Other food need not satisfy the guard. Try fish or smoked meat.');
 open('meal','drink','After the meal, offer the thirsty guard a full gourd.');
 change('drink','61.1','The drink exchange is complete. Check access to the Builders’ Palace.');
 stop('dead:26','50.2 50.3','Phedoria cannot receive the pact or react to Dhorkan’s escape.');
 stop('dead:15','58.1 58.2 58.3','Lory is no longer available for the key conversation.');
 change('50.4','50.2','A verbal accusation is insufficient. Read document 49 before showing it.');
 open('pact','50.2 41.2','You read the signed pact. Select the document to show it.');
 stop('dead:23','46.1 46.2 46.3 47.2','Sordos can no longer confront or capture you.');
 change('dead:23','41.1','You can report Sordos’s death if Sadak is still there.');
 change('43.1','48.1','Fighting at the hospital is not enough. Confirm whether Thanandar died there.');
 stop('hospital','43.2 46.1','Thanandar died at the hospital and cannot join Sordos.');
 open('hospital','48.1','The hospital outcome sets up Zed’s prison route. The cell must still be locked.');
 stop('43.2','hospital 48.2 zed 54.1','Leaving Thanandar for the hideout skips the hospital setup for Zed.');
 stop('zed','43.2','The transformation requires the hospital route.');
 change('43.2','46.1','If both opponents are alive, they can appear together.');
 change('healerGone','18.2 19.3','Thanandar’s death changes the report and the hospital revisit.');
 change('48.1','zed','Confirm whether the transformation actually occurred in the cell.');
 change('51.1','father','Confirm that you found your dying father. Opening the mechanism alone is insufficient.');
 stop('zed','father 51.2 54.2','Zed transformed first. The dying-father encounter is skipped.');
 open('zed','54.1','Zed transformed in prison. Rylsadhar takes his place at the Well.');
 change('zed','74.2','Arkhan can tell Leona what happened to Rylsadhar.');
 stop('father','zed 48.2 54.1','The passage encounter happened first. Zed’s cell transformation is closed.');
 open('father','54.2','Rylsadhar died in the passage. Zed is the victim at the Well.');
 change('father','52.1 74.2','The passage changes the prisoner and Arkhan’s account to Leona.');
 change('well','63.1 65.1 17.3','The Well has fallen. Check the later visit and who survived.');
 change('78.1','79.1 79.2','Entering the study advances the temple attack. Visit order now matters.');
 stop('79.1','79.2','You went to Sesekhan first. Lory’s room remains accessible.');
 stop('79.2','79.1','You visited Lory’s room first. You can still report back to Sesekhan.');
 change('80.1','80.3','After the safe blast, inspect the pulley and fit its blade.');
 change('80.3','81.1','If the pulley is repaired, use dark stance to descend.');

 // The named condition must be present in EVERY script call for a line.
 // Shared lines with mixed tests keep their normal label.
 const actorIds=new Map(Object.entries(people).map(([k,v])=>[v,canonical(+k)]));
 const lifeTests=new Map();
 for(const [k,[,calls]] of Object.entries(dialogs)){
  if(!calls.length)continue;
  const rows=calls.map(i=>ev[i][4].split(' • '));
  const tests=[];
  for(const field of rows[0]){
   const match=field.match(/^(.+) ([=≠]) dead$/);
   if(!match||!rows.every(row=>row.includes(field)))continue;
   const actor=actorIds.get(match[1]);
   if(actor&&records.has('dead:'+actor))tests.push({actor,required:match[2]==='≠'})
  }
  if(tests.length)lifeTests.set(k,tests)
 }

 // Unknown facts are not a refusal. A player joining mid-game can still log a result.
 need('turnedAway','37.2','A refusal at the Wreck is needed for this particular request.');
 need('rescued','38.2','The captive needs to escape alive.');
 need('password','39.1','You need the password for this approach.');
 need('counter','71.1','Check whether you picked up Lodar’s counter.');
 need('diagram','handle','Danrys must accept the diagram first.');
 need('meal','drink','The guard needs to be thirsty first.');
 need('suit','73.1','Check that your suit is assembled.');
 need('rock pattern','77.3','Check the raw sliver, bow and two cut pieces.');
 need('pact','50.2','Read document 49 before showing it.');
 return {records,effects,implies,canonical,lifeTests}
})();
