'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const root=document.documentElement, motion=matchMedia('(prefers-reduced-motion: reduce)');
const intro=$('#intro'), menu=$('#menu'), header=$('#topbar'), links=all('nav a');
function skip(){intro.hidden=true}
if(!location.hash&&!motion.matches){
  intro.hidden=false;
  intro.onanimationend=skip;
  $('#intro button').onclick=skip;
  window.addEventListener('pointerdown',skip,{once:true});
  window.addEventListener('keydown',skip,{once:true});
  setTimeout(skip,2390);
}
function menuState(open){
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'收起章节':'展开章节');
  header.classList.toggle('expanded',open)
}
menu.onclick=()=>menuState(!header.classList.contains('expanded'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))menuState(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menuState(false)});
const pages=all('main section');
let active=-1;
function trackScroll(){
  const y=window.scrollY;
  header.classList.toggle('solid',y>24);
  let i=0;
  pages.forEach((s,k)=>{if(s.getBoundingClientRect().top<=innerHeight*.36)i=k});
  if(active!==i){
    links.forEach((a,k)=>k===i?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    active=i
  }
  if(y>20)skip()
}
window.addEventListener('scroll',trackScroll,{passive:true});
window.addEventListener('resize',trackScroll);
trackScroll();
if('IntersectionObserver' in window&&!motion.matches){
 const observer=new IntersectionObserver(items=>items.forEach(x=>{
  if(x.isIntersecting){x.target.classList.remove('pending');observer.unobserve(x.target)}
 }),{rootMargin:'0px 0px -3% 0px'});
 all('.wrap').forEach(el=>{el.classList.add('pending');observer.observe(el)})
}
const dial=$('.dial'),sun=$('.sun'),auto=$('#auto'),tabs=all('[data-phase]');
const dots=[[12,40],[50,16.5],[88,40]];
let automatic=true,phase=-1;
function setTime(i,follow=false){
 automatic=follow; phase=i;
 root.dataset.season=phases[i];
 tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
 auto.setAttribute('aria-pressed',String(automatic));
 $('#auto span').textContent=automatic?'随当地时间':'恢复自动';
 sun.style.left=dots[i][0]+'%';sun.style.top=dots[i][1]+'%';
}
const stroke=(x,y,x2,y2,extra='')=>'<path d="M'+x+' '+y+'L'+x2+' '+y2+'" '+extra+'/>';
for(let j=0;j<12;j++)$('#rays').innerHTML+=stroke(24,4,24,9,'transform="rotate('+j*30+' 24 24)" stroke-linecap="round"');
for(let j=0;j<=40;j++){
 const u=j/40,x=6+308*u,y=49-140*u*(1-u),h=j%4?3:6;
 if(![4,20,36].includes(j))$('#ticks').innerHTML+=stroke(x,y-3,x+h*(u-.5)*.8,y-3-h)
}
setTime(localPhase(),true);
auto.onclick=()=>setTime(localPhase(),true);
setInterval(()=>{if(automatic&&phase!==localPhase())setTime(localPhase(),true)},30000);
tabs.forEach((b,i)=>{
 b.onclick=e=>{if(e.detail===0)setTime(i)};
 b.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();const n=(i+(e.key==='ArrowLeft'?2:1))%3;setTime(n);tabs[n].focus()
 }}
});
let pointer=null;
function drag(e){
 const r=dial.getBoundingClientRect(),p=(e.clientX-r.left)/r.width;
 const n=p<.31?0:p>.69?2:1;
 if(n!==phase||automatic)setTime(n)
}
dial.onpointerdown=e=>{
 if(e.button!==0||pointer!==null)return;
 pointer=e.pointerId;dial.setPointerCapture(pointer);drag(e)
};
dial.onpointermove=e=>{if(pointer===e.pointerId)drag(e)};
dial.onpointercancel=dial.onlostpointercapture=dial.onpointerup=()=>{pointer=null};
const scatter=[[8,31,22,38],[14,16,14,12],[41,17,17,25],[45,37,19,-14],[39,68,14,57],[43,82,23,-26],[14,77,17,54],[86,13,14,47],[92,48,19,14],[96,73,31,-25],[74,90,15,48],[52,9,12,28],[5,58,17,-15],[87,86,17,-23]];
scatter.forEach(([x,y,w,d],i)=>{
 const p=document.createElement('i');
 p.style.cssText='left:'+x+'%;top:'+y+'%;--w:'+w+'px;--r:'+d+'deg;--speed:'+(7+i%6)+'s;animation-delay:-'+(i%6)+'s';
 $('.air').append(p)
});
const movie=$('video'), audio=$('#audio'),caption=$('#caption'),listen=$('#listen');
const lines={"hello":"你好呀，我是木芙蓉。","festival":"你知道吗？到了花朝，人们会把彩绸系在花枝上，替百花庆生。我呀，最喜欢这一天了。","day":"随着花朵开放，花瓣里的花青素慢慢积累，颜色也就越来越深啦。怎么样，是不是很神奇？","sleeve":"被你发现啦？你仔细看看，袖口那些层层叠叠的纹样，像不像我盛开时的花瓣？","greet":"又见面啦，这一次，想和我聊些什么呢？","reward":"拾了这么多花呀……可以分我一朵吗？","touch":"嗯？我在听呢。","goodbye":"下次花开，也要来见我呀。"};
let clip='',ticket=0,voiceMode='manual',lastKey='',lastTime=-Infinity;
try{if(sessionStorage.getItem('huazhao-muted')==='1')voiceMode='mute'}catch{}
function syncVoice(){
 const label=voiceMode==='mute'?'原声已关':voiceMode==='on'?'原声已开':'花神原声';
 listen.querySelector('span').textContent=label;
 listen.setAttribute('aria-pressed',String(voiceMode==='on'));
 listen.setAttribute('aria-label',voiceMode==='on'?'关闭花神原声':'开启花神原声');
 listen.dataset.playing=String(!!clip);
}
function stopVoice(){
 ++ticket;audio.onended=null;audio.onerror=null;audio.pause();clip='';caption.hidden=true;syncVoice()
}
function speak(key,after,ambient=false){
 if(voiceMode==='mute'||(ambient&&(voiceMode!=='on'||clip||!movie.paused||document.hidden))){
  if(after)after();return
 }
 if((clip===key)||(key===lastKey&&performance.now()-lastTime<900))return;
 if(voiceMode==='manual')voiceMode='on';
 stopVoice();movie.pause();lastKey=clip=key;lastTime=performance.now();
 const token=ticket;syncVoice();
 caption.hidden=key==='reward';$('#caption span').textContent=lines[key];
 function finish(){if(ticket!==token)return;stopVoice();if(after)after()}
 audio.onended=finish;
 audio.onerror=()=>{if(ticket===token)setTimeout(finish,1800)};
 audio.src='assets/'+key+'.mp3?v=4';
 audio.play().catch(()=>{if(ticket===token)setTimeout(finish,1800)})
}
listen.onclick=()=>{
 const enabling=voiceMode!=='on';
 voiceMode=enabling?'on':'mute';
 try{sessionStorage.setItem('huazhao-muted',enabling?'0':'1')}catch{}
 stopVoice();lastKey='';
 if(enabling)speak(active===4?'greet':'day')
};
syncVoice();
$('#caption button').onclick=stopVoice;
movie.onplay=stopVoice;
$('#meet').onclick=()=>speak('hello',()=>{
 if(window.scrollY<innerHeight*.45)$('#film').scrollIntoView()
});
all('.actions a,.scroll,nav a,.brand,footer a').forEach(a=>a.addEventListener('click',stopVoice));
$('#bye').onclick=()=>speak('goodbye');
all('.questions button').forEach(b=>{
 b.innerHTML+='<svg aria-hidden="true"><use href="#wave"/></svg>'
});
$('#greetLine').onclick=()=>{visited=true;speak('greet')};
const guidePortrait=$('.guide');
guidePortrait.setAttribute('role','button');guidePortrait.tabIndex=0;
guidePortrait.setAttribute('aria-label','听花神回应');
guidePortrait.onclick=()=>speak('touch');
guidePortrait.onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();guidePortrait.click()}
};
let welcomeTimer,visited=false;
if('IntersectionObserver' in window){
 const arrival=new IntersectionObserver(([item])=>{
  clearTimeout(welcomeTimer);
  if(!item.isIntersecting){if(clip==='greet'||clip==='touch')stopVoice();return}
  welcomeTimer=setTimeout(()=>{
   if(!visited&&voiceMode==='on'&&!clip&&movie.paused&&!document.hidden&&!document.querySelector('dialog[open]')&&performance.now()-lastTime>3500){
    visited=true;speak('greet',null,true)
   }
  },500)
 },{rootMargin:'-10% 0px -28% 0px'});
 arrival.observe($('#voice h2'))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});


const previews=JSON.parse($('#previews').textContent);
const cuts=[['cover',0,'花朝初开'],['colors',5.22,'一日三色'],['bridge',16,'园中花神'],['stand',30,'檐下相逢'],['costume',35.71,'裁花为裳'],['fan',41.18,'带花归去']];
cuts.forEach(([file,t,label])=>{
 const b=document.createElement('button');
 b.innerHTML='<img src="'+previews[file]+'" width="270" height="152" alt=""><small>00:'+String(Math.floor(t)).padStart(2,'0')+'</small>'+label;
 b.onclick=()=>{playAt(t);movie.scrollIntoView({block:'center'})};
 $('.timeline').append(b)
});
movie.ontimeupdate=()=>all('.timeline button').forEach((b,i)=>b.classList.toggle('current',movie.currentTime>=cuts[i][1]&&(!cuts[i+1]||movie.currentTime<cuts[i+1][1])));
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{if(!entries[0].isIntersecting&&!movie.paused&&!document.fullscreenElement)movie.pause()}).observe(movie);
const rooms=[
 ['花瓣屋檐','三层粉色花瓣沿着浅木色的檐口叠落。正中的木芙蓉招牌，把视线引向花神。'],
 ['两侧花架','左边挂团扇，右边陈列帆布袋。花枝从扇面延伸到布面，近看能找到不同深浅的花色。'],
 ['小小花神','花神站在背墙的花丛里，也藏在柜台的小立牌间。柜面下方的五瓣花里，还有一座城门。']
];
const points=all('.houseArt button');
function selectPoint(i){
 $('.hotInfo h3').textContent='0'+(i+1)+'　'+rooms[i][0];$('.hotInfo p').textContent=rooms[i][1];
 points.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
}
points.forEach((b,i)=>b.onclick=()=>selectPoint(i));selectPoint(0);
const verses=['晓白签　露珠还在，先把清晨收好。','午粉签　花影落在袖口，风也有了颜色。','暮红签　留一瓣晚霞，夹进明天的书里。'];
all('.pick button').forEach((b,i)=>b.onclick=()=>{
 setTime(i);$('.poem').textContent=verses[i];
 all('.pick button').forEach((c,j)=>c.setAttribute('aria-pressed',String(i===j)))
});
const titles=['花神木芙蓉','目录','专属标识','海报设计','花神形象','摊位设计','摊位三视图','拆解装配图','摊位效果图','服装设计','文创产品','在线成果'];
const thumbs=['icon','poster','sprite','shop','elevations','parts','shopview','robe','objects'];
const viewer=$('#viewer'),full=$('#viewer img');
let index=1,mode=-1;
function showPage(n){
 mode=-1;
 index=(n+11)%12+1;
 loadLarge('page-'+index);full.alt=titles[index-1];
 $('.viewerControls span').textContent=String(index).padStart(2,'0')+' / 12　'+full.alt;
 openViewer()
}
function openViewer(){
 if(!viewer.hasAttribute('open')){
  if(viewer.showModal)viewer.showModal();
  else viewer.setAttribute('open','');
  root.classList.add('viewing')
 }
}
thumbs.forEach((name,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<img data-art="'+name+'" alt=""><span><small>0'+(i+1)+'</small>'+titles[i+2]+'<i>↗</i></span>';
 b.onclick=()=>showPage(i+3);$('.plates').append(b)
});
$('#read').onclick=()=>showPage(1);
function closeViewer(){
 if(viewer.close)viewer.close();
 else{viewer.removeAttribute('open');root.classList.remove('viewing')}
}
$('.close').onclick=closeViewer;
$('.viewerControls button:first-child').onclick=()=>step(-1);
$('.viewerControls button:last-child').onclick=()=>step(1);
viewer.onkeydown=e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};
viewer.onclick=e=>{if(e.target===viewer)closeViewer()};
viewer.onclose=()=>root.classList.remove('viewing');

// Keep each low-resolution illustration visible until its replacement decodes.
const cache=new Map(), jobs=[], outstanding=new Map();
let busy=0;
function pump(){
 while(busy<2&&jobs.length){
  const task=jobs.shift();busy++;
  task().finally(()=>{busy--;pump()})
 }
}
function getArt(name,priority=false){
 if(cache.has(name))return Promise.resolve(cache.get(name));
 if(outstanding.has(name))return outstanding.get(name);
 const result=new Promise((resolve,reject)=>{
  jobs[priority?'unshift':'push'](async()=>{
   const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),30000);
   try{
    const response=await fetch('assets/'+name+'.webp',{signal:ctrl.signal});
    if(!response.ok)throw Error(response.status);
    const bytes=await response.arrayBuffer();
    if(new DataView(bytes).getUint32(4,true)+8!==bytes.byteLength)throw Error('Incomplete image');
    const src=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
    const check=new Image();check.src=src;
    try{await check.decode()}catch(e){URL.revokeObjectURL(src);throw e}
    cache.set(name,src);resolve(src)
   }catch(e){reject(e)}finally{clearTimeout(timeout);outstanding.delete(name)}
  });pump()
 });
 outstanding.set(name,result);return result
}
const loading=new WeakMap();
function upgrade(el,name,urgent=false,attempt=0){
 const token={};loading.set(el,token);
 getArt(name,urgent).then(src=>{
  if(loading.get(el)!==token)return;
  el.src=src;el.classList.remove('waiting');delete el.dataset.failed
 }).catch(()=>{
  if(loading.get(el)!==token)return;
  if(attempt<2)setTimeout(()=>{if(loading.get(el)===token)upgrade(el,name,urgent,attempt+1)},900*(attempt+1));
  else{el.dataset.failed=name;if(el===full)$('.retry').hidden=false}
 })
}
const lazy='IntersectionObserver' in window?new IntersectionObserver(items=>items.forEach(({target,isIntersecting})=>{
 if(isIntersecting){lazy.unobserve(target);upgrade(target,target.dataset.art)}
}),{rootMargin:'450px 0px'}):null;
all('[data-art]').forEach(el=>{
 const key=el.dataset.art;el.loading='eager';el.src=previews[key];
 if(key.startsWith('bloom'))return;
 if(lazy)lazy.observe(el);else upgrade(el,key)
});
window.addEventListener('online',()=>all('img[data-failed]').forEach(el=>upgrade(el,el.dataset.failed)));
const hero=$('.figure img');
function rescueHero(){
 if(hero.dataset.rescued)return;hero.dataset.rescued='1';
 $('.figure source').remove();hero.src=previews['muse-sm'];upgrade(hero,innerWidth<=700?'muse-sm':'muse',true)
}
hero.addEventListener('error',rescueHero);if(hero.complete&&!hero.naturalWidth)rescueHero();
function heroReady(){
 if(hero.naturalWidth){hero.classList.add('ready');$('.figure picture').style.background='none'}
}
hero.addEventListener('load',heroReady);
if(hero.complete)heroReady();
else $('.figure picture').style.background='center / 100% 100% no-repeat url('+previews['muse-sm']+')';
const mark=$('.brand img');
function retryMark(){
 mark.style.visibility='hidden';
 if(!mark.dataset.tried){mark.dataset.tried='yes';setTimeout(()=>mark.src='assets/mark.png?r=1',1300)}
}
mark.onload=()=>mark.style.visibility='visible';mark.onerror=retryMark;
if(mark.complete&&!mark.naturalWidth)retryMark();
const screenPlay=$('#screenPlay');
movie.controls=false;
screenPlay.style.backgroundImage='url('+previews.cover+')';
const cover=new Image();cover.onload=()=>screenPlay.style.backgroundImage='url(assets/cover.webp)';cover.src=movie.poster;
function playAt(t){
 stopVoice();movie.controls=true;screenPlay.hidden=true;
 if(movie.error)movie.load();
 movie.currentTime=t;
 movie.play().catch(()=>{if(movie.paused){screenPlay.hidden=false;movie.controls=false}})
}
screenPlay.onclick=()=>playAt(0);
movie.addEventListener('ended',()=>{movie.controls=false;screenPlay.hidden=false});
movie.addEventListener('playing',()=>{movie.controls=true;screenPlay.hidden=true});
const drawings=['stall','page-7','page-8'],drawingNames=['整体效果','三视图','拆解装配'],art=$('.houseArt img');
let drawing=0;
points.forEach(b=>b.innerHTML='<svg aria-hidden="true"><use href="#floret"/></svg>');
function choose(k){
 drawing=k;all('.modes button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
 points.forEach(b=>b.hidden=k!==0);$('.hotInfo').hidden=k!==0;
 art.alt='芙蓉小筑 · '+drawingNames[k];art.dataset.art=drawings[k];
 art.src=previews[['stall','elevations','parts'][k]];upgrade(art,drawings[k],true);
}
all('.modes button').forEach((b,k)=>b.onclick=()=>choose(k));
$('.modes button').setAttribute('aria-pressed','true');
$('.enlarge').onclick=art.onclick=()=>openDrawing(drawing);
function openDrawing(k){
 mode=(k+3)%3;loadLarge(drawings[mode]);full.alt=drawingNames[mode];
 $('.viewerControls span').textContent=full.alt;openViewer()
}
function step(delta){if(mode>=0)openDrawing(mode+delta);else showPage(index+delta)}
const area=$('.zoomArea'),pointers=new Map();
let z=1,dx=0,dy=0,origin=null,lastTap=0;
function transform(scale,x,y){
 z=Math.min(6,Math.max(1,scale));
 const mx=Math.max(0,(full.offsetWidth*z-area.clientWidth)/2),my=Math.max(0,(full.offsetHeight*z-area.clientHeight)/2);
 dx=Math.min(mx,Math.max(-mx,x));dy=Math.min(my,Math.max(-my,y));
 full.style.transform='translate('+dx+'px,'+dy+'px) scale('+z+')';
 area.style.cursor=z>1?'grab':'zoom-in'
}
function loadLarge(name){
 pointers.clear();transform(1,0,0);$('.retry').hidden=true;
 full.dataset.file=name;full.classList.add('waiting');
 full.src=previews[name]||previews[thumbs[Number(name.slice(5))-3]]||'assets/mark.png';
 upgrade(full,name,true)
}
$('.retry').onclick=()=>loadLarge(full.dataset.file);
$('#plus').onclick=()=>transform(z*1.6,dx,dy);
$('#minus').onclick=()=>transform(z/1.6,dx,dy);
function gesture(){
 const [a,b=a]=pointers.values(),r=area.getBoundingClientRect();
 return {x:(a.clientX+b.clientX-r.left-r.right)/2,y:(a.clientY+b.clientY-r.top-r.bottom)/2,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1,z,dx,dy}
}
area.onpointerdown=e=>{
 if(e.target.closest('button'))return;
 area.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);origin=gesture();origin.single=pointers.size===1
};
area.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,e);const pt=gesture(),ratio=Math.min(6/origin.z,pt.d/origin.d);
 transform(origin.z*ratio,pt.x+(origin.dx-origin.x)*ratio,pt.y+(origin.dy-origin.y)*ratio)
};
area.onpointerup=area.onpointercancel=e=>{
 if(!pointers.has(e.pointerId))return;
 const pt=gesture();pointers.delete(e.pointerId);
 if(pointers.size){origin=gesture();return}
 if(!origin.single||e.type==='pointercancel')return;
 const x=pt.x-origin.x,y=pt.y-origin.y;
 if(z===1&&Math.abs(x)>42&&Math.abs(x)>Math.abs(y)*1.5)step(x>0?-1:1);
 else if(Math.hypot(x,y)<8){
  if(Date.now()-lastTap<310)transform(z===1?2.5:1,-pt.x*1.5,-pt.y*1.5);
  lastTap=Date.now()
 }
};
area.onwheel=e=>{e.preventDefault();transform(z*(e.deltaY<0?1.2:1/1.2),dx,dy)};

for(const [selector,name] of [['.lake','waterside'],['.branch','bough'],['.leaves','sprig'],['.blooms','petals']]){
 const check=new Image();
 check.onerror=()=>setTimeout(()=>getArt(name).then(src=>$(selector).style.backgroundImage='url('+src+')').catch(()=>{}),1500);
 check.src='assets/'+name+'.webp'
}
