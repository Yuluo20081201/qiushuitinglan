'use strict';
// Durations start after arrival and full image decode. A voice ending is a separate gate.
const stops=[
 {id:'film',name:'02 花影',tail:2},
 {id:'house',name:'03 花境',line:'D07',views:[10,8,10],read:10},
 {id:'game',name:'04 花戏',line:'D08',read:7},
 {id:'voice',name:'05 花遇',line:'greet',read:5},
 {id:'book',name:'06 花集',line:'D09',min:26,tail:9,read:11},
 {id:'farewell',name:'告别',line:'goodbye',tail:.6,read:4}
];
tour=(()=>{
 const bar=$('#tour'),verse=$('#verse'),hold=$('#hold'),next=$('#next'),box=$('#dream');
 let state='idle',before='',i=-1,session=0,frame=0,last=0,movement=null;
 let elapsed=0,doneAt=null,reading=false,part=0,message='',returning=false;
 let loadingView=0,viewPart=0,loadedPart=-1,voiceTicket=-1;
 const active=()=>i>=0,film=()=>i===0,paused=()=>state==='paused';
 const ownsVoice=()=>active()&&ticket===voiceTicket&&!!clip;
 const inGame=()=>box.hasAttribute('open');
 const here=id=>active()&&stops[i].id===id;
 const indexAtScreen=()=>{
   if(scrollY+innerHeight>=root.scrollHeight-3)return stops.length-1;
   const at=header.offsetHeight+bar.offsetHeight+(innerHeight-header.offsetHeight-bar.offsetHeight)*.36;
   return pages.filter(p=>p.getBoundingClientRect().top<=at).length-2
 };
 function position(){
   if(bar.hidden)return;
   const k=indexAtScreen(),off=k!==i;
   const view=k===1?' · '+drawingNames[drawing]:'';
   const title=(k<0?'01 初见':stops[k].name)+view;
   const name=$('#stopName');
   if(name.textContent!==title)name.textContent=title;
   const back=off&&paused()?'返回'+stops[i].name.slice(-2):'继续';
   if(paused()&&hold.textContent!==back)hold.textContent=back;
   if(state==='chatting')hold.hidden=!off;
   if(state==='waitingForChat')hold.hidden=false
 }
 window.addEventListener('chapterposition',position);
 function render(){
   const game=inGame();
   bar.hidden=!active()||game;bar.dataset.state=state;
   root.classList.toggle('guided',!bar.hidden);
   root.classList.toggle('showHouse',here('house'));
   $('#endWalk').hidden=!active();
   $('#walkOn').hidden=!here('game')||state!=='waitingForGame';
   if(!active()){verse.hidden=true;verse.textContent='';return}
   const stop=stops[i];
   const chatting=state==='chatting',ask=state==='waitingForChat';
   hold.hidden=chatting;
   hold.textContent=paused()?'继续':state==='blocked'?'点播':state==='imageError'?'重试':ask?'留下聊天':chatting?'回到花遇':'暂停';
   next.textContent=stop.id==='game'||stop.id==='voice'?'继续游览':i===stops.length-1?'结束':'跳过';
   const words=message||((reading||ownsVoice())?lines[stop.line]:'');
   verse.hidden=!words;verse.textContent=words;
   position()
 }
 function change(s){state=s;render()}
 function cancel(){
   ++session;++loadingView;cancelAnimationFrame(frame);frame=0;movement=null;
   if(ownsVoice())stopVoice();
   if(film())movie.pause();
   reading=false;message='';returning=false;voiceTicket=-1
 }
 function end(s='cancelled'){
   cancel();i=-1;change(s)
 }
 function schedule(){
   if(!frame&&active()&&!paused()&&!inGame()){
     last=performance.now();frame=requestAnimationFrame(tick)
   }
 }
 function target(){
   const id=stops[i].id;
   if(id==='farewell')return root.scrollHeight-innerHeight;
   let el=$('#'+id+' .wrap');
   const top=header.offsetHeight+bar.offsetHeight+14,room=innerHeight-top-16;
   if(id==='film')el=$('.cinema');
   if(id==='house'&&el.offsetHeight>room)el=$('.drawing');
   if(id==='book'&&part)el=$('.plates button:nth-child('+(part===1?4:8)+')');
   if(id==='voice'&&el.offsetHeight>room)el=$('#voice h2').parentElement;
   const r=el.getBoundingClientRect();
   let y=scrollY+r.top-top-Math.max(0,(room-r.height)*.5);
   if(id==='book'&&part===2)y=scrollY+$('.album').getBoundingClientRect().bottom-room-top;
   if(id==='film'&&r.height<room)y=Math.max(y,scrollY+$('#film').getBoundingClientRect().top-header.offsetHeight-bar.offsetHeight);
   if(id==='film'&&r.height>room)y+=(r.height-room)*.5;
   return Math.max(0,Math.min(y,root.scrollHeight-innerHeight))
 }
 function glide(onArrival){
   const distance=Math.abs(target()-scrollY);
   movement={from:scrollY,t:0,d:motion.matches||distance<3?0:Math.min(1.48,.8+distance/5000),onArrival};
   schedule()
 }
 function narrate(){
   const stop=stops[i],stamp=session;
   if(stop.id==='voice')visited=true;
   change('narrating');
   speak(stop.line,ok=>{
     if(stamp!==session||state==='chatting')return;
     voiceTicket=-1;
     if(ok)doneAt=elapsed;else reading=true;
     render();schedule()
   },false,true);
   if(clip===stop.line)voiceTicket=ticket;
   render();
   if(target()-scrollY>10)glide()
 }
 async function displayView(k,resuming=false){
   const stamp=++loadingView;
   viewPart=k;message='正在展开'+drawingNames[k]+'…';change('loadingView');
   try{
     const src=await getArt(drawings[k],true);
     if(stamp!==loadingView||paused())return;
     choose(k,src);
     await art.decode();
     if(stamp!==loadingView||paused())return;
     message='';loadedPart=k;
     if(!resuming){elapsed=0;doneAt=k?0:null}
     change('dwelling');
     if(!k&&!resuming)narrate();
     else if(resuming&&doneAt===null){change('narrating');resumeVoice()}
     if(Math.abs(target()-scrollY)>10)glide();
     if(k<2)getArt(drawings[k+1],true).catch(()=>{});
     schedule()
   }catch{
     if(stamp!==loadingView||paused())return;
     message='画面未能展开，请重试。';change('imageError')
   }
 }
 function arrive(){
   if(film()){change(movie.error||message.includes('点')?'blocked':'playingVideo');return}
   if(here('house')){displayView(0);return}
   narrate()
 }
 function enter(n){
   if(n>=stops.length){end('completed');return}
   cancel();stopVoice();movie.pause();
   i=n;part=0;elapsed=0;doneAt=null;viewPart=0;loadedPart=-1;
   change('scrolling');
   if(film()){
     if(voiceMode==='manual'){voiceMode='on';syncVoice()}
     playAt(0)
   }
   glide(arrive)
 }
 function tick(now){
   frame=0;
   if(!active()||paused()||inGame()||document.hidden)return;
   const dt=Math.min(.25,(now-last)/1000);last=now;
   if(movement){
     const m=movement;m.t+=dt;
     const u=m.d?Math.min(m.t/m.d,1):1;
     scrollTo({top:m.from+(target()-m.from)*(.5-.5*Math.cos(Math.PI*u)),behavior:'instant'});
     position();
     if(u===1){movement=null;m.onArrival?.()}
   }else if(state==='narrating'||state==='dwelling'){
     elapsed+=dt;
     const stop=stops[i];
     if(reading&&elapsed>=stop.read){reading=false;doneAt=elapsed;render()}
     if(state==='narrating'&&doneAt!==null){
       if(here('game')){change('waitingForGame');return}
       if(here('voice')){change('waitingForChat');return}
       change('dwelling')
     }
     if(here('house')){
       if(doneAt!==null&&elapsed>=stop.views[viewPart]){
         if(viewPart<2)displayView(viewPart+1);else enter(i+1);
         return
       }
     }else{
       if(here('book')&&part<2&&elapsed>=[8,16][part]){part++;glide()}
       if(state==='dwelling'&&elapsed>=Math.max(stop.min||0,doneAt+stop.tail)){
         enter(i+1);return
       }
     }
   }
   if(!frame&&(movement||state==='dwelling'||state==='narrating'))frame=requestAnimationFrame(tick)
 }
 function chat(focus=false){
   if(!here('voice')||inGame())return;
   ++session;movement=null;cancelAnimationFrame(frame);frame=0;
   if(ownsVoice())stopVoice();
   voiceTicket=-1;reading=false;message='';change('chatting');
   if(focus){$('#query').focus({preventScroll:true});if(indexAtScreen()!==i)glide()}
 }
 function pause(){
   if(!active()||paused()||inGame()||state==='chatting'||state==='waitingForChat')return;
   ++loadingView;before=state;change('paused');cancelAnimationFrame(frame);frame=0;
   if(film())movie.pause();
   if(ownsVoice())audio.pause()
 }
 function resumeVoice(){
   if(ownsVoice()&&audio.paused){
     const id=ticket;
     audio.play().catch(()=>{if(id===ticket&&!paused())stopVoice()})
   }
 }
 function resume(){
   if(!paused())return;
   change(before);
   if(!film()&&!movie.paused)movie.pause();
   if(clip&&!ownsVoice())stopVoice();
   if(film()&&before!=='dwelling'&&movie.paused)retry();
   if(here('house')&&before!=='scrolling'&&(drawing!==viewPart||before==='loadingView'||before==='imageError'||art.src!==cache.get(drawings[viewPart]))){
     movement=null;displayView(viewPart,loadedPart===viewPart);return
   }
   resumeVoice();
   if(!movement&&Math.abs(target()-scrollY)>50)glide();
   schedule()
 }
 function retry(){
   if(!film())return;
   if(paused()){resume();return}
   message='正在载入短片…';change(movement?'scrolling':'playingVideo');
   playAt(movie.error||movie.ended?0:movie.currentTime)
 }
 function blocked(){
   if(!film()||paused()||state==='dwelling')return;
   message=movie.error?'短片载入失败，请点播重试。':'轻触画面或点播，和我一起看完这段花事。';
   change('blocked')
 }
 function game(status){
   if(!active())return;
   if(stops[i].id!=='game'){render();return}
   if(status==='running'){
     cancel();change('playingGame')
   }else if(status==='finished'||status==='closed'){
     change('waitingForGame');
     if(status==='closed'&&returning)enter(i+1)
   }else if(status==='paused')change('paused')
 }
 function start(){
   if(active()||inGame())return;
   change('starting');sound.unlock();enter(0)
 }
 next.onclick=()=>enter(i+1);
 hold.onclick=()=>{
   if(state==='waitingForChat')chat(true);
   else if(state==='chatting')glide();
   else if(state==='imageError')displayView(viewPart,loadedPart===viewPart);
   else if(paused())resume();
   else if(state==='blocked')retry();
   else pause()
 };
 $('#exit').onclick=$('#endWalk').onclick=()=>end();
 $('#walkOn').onclick=()=>{returning=true;$('#quit').click()};
 movie.addEventListener('ended',()=>{
   if(!film()||!movie.ended)return;
   movement=null;message='';elapsed=doneAt=0;
   if(paused())before='dwelling';else{change('dwelling');schedule()}
 });
 movie.addEventListener('error',blocked);
 movie.addEventListener('waiting',()=>{
   if(film()&&!movie.paused&&!paused()){message='花影缓冲中…';render()}
 });
 movie.addEventListener('playing',()=>{
   if(!film()||movie.paused)return;
   message='';if(paused())before='playingVideo';
   change(movement?'scrolling':'playingVideo')
 });
 movie.addEventListener('pause',()=>{
   if(film()&&!movie.ended&&!movie.error&&!movie.seeking&&['playingVideo','scrolling'].includes(state)&&movie.paused&&movie.currentTime>0)pause()
 });
 for(const event of ['wheel','touchmove'])window.addEventListener(event,pause,{passive:true});
 document.addEventListener('keydown',e=>{
   if(['PageDown','PageUp','ArrowDown','ArrowUp','End','Home',' '].includes(e.key)&&!e.target.closest('input,video')&&!(e.key===' '&&e.target.closest('button')))pause()
 });
 function interact(e){
   if(!active()||inGame()||e.target.closest('#tour,#meet,#music,#mute,#listen'))return;
   if(film()&&e.target.closest('.cinema,.timeline'))return;
   if(here('voice')&&e.target.closest('#voice')&&!e.target.closest('a')){chat();return}
   if(e.target.closest('.actions a')){end();return}
   if(e.target.closest('button,a,summary,input,.guide,.dial,.houseArt,section')||e.clientX>=root.clientWidth)pause()
 }
 document.addEventListener('pointerdown',interact,true);
 document.addEventListener('click',interact,true);
 document.addEventListener('click',position);
 window.addEventListener('resize',()=>{
   if(active()&&!paused()&&!inGame()&&!movement&&!document.fullscreenElement)glide()
 });
 window.addEventListener('pagehide',pause);
 return {start,pause,chat,game,retry,blocked,ownsVoice,get active(){return active()},get paused(){return paused()},get film(){return film()}}
})();
