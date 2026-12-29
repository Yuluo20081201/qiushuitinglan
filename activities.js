'use strict';
(()=>{
const box=$('#dream'), field=$('#field'), basket=$('#basket'), panel=$('#summary'), pause=$('#pauseGame');
const colors=['晓白','午粉','暮红'], wishes=['愿你带着清露的明净，遇见今日的小惊喜。','愿你路过的每一处花阴，都有温柔的相逢。','愿暮色替你珍藏今天的欢喜，明日再有花开。'];
const flower=i=>previews['bloom-'+i];
let oldTheme,frame=0,last,elapsed,next,stage,total,chain,best,counts,items,x,held,status,until,turn;
function move(value){
 const half=basket.offsetWidth/(2*field.clientWidth);
 x=Math.min(1-half,Math.max(half,value));basket.style.left=x*100+'%'
}
function notify(s,seconds){
 $('#notice').textContent=s;until=elapsed+seconds
}
function score(){
 $('#score').textContent=total;$('#streak').textContent=chain
}
function season(i){
 stage=i;setTime(i);items=[];$('#drops').replaceChildren();
 $('#target img').src=flower(i);$('#target b').textContent=colors[i];
 next=elapsed;turn=0;notify('接住'+colors[i]+'芙蓉',1.2)
}
function spawn(){
 // Each group starts with a target. Flowers reach the basket before the phase ends.
 const type=turn%3===1?(stage+1+Math.floor(Math.random()*2))%3:stage;
 const node=new Image();node.src=flower(type);node.alt='';$('#drops').append(node);
 const start=.12+Math.random()*.76;
 items.push({node,type,start,born:elapsed,travel:2.65-stage*.25+Math.random()*.42,angle:Math.random()*6.28});
 next=elapsed+.81-stage*.075+Math.random()*.19;turn++
}
function tick(now){
 if(status!=='running')return;
 const dt=Math.max(0,(now-last)/1000);last=now;elapsed+=dt;
 if(elapsed>=45){finish();return}
 const n=Math.floor(elapsed/15);if(n!==stage)season(n);
 if(held)move(x+held*dt*.94);
 $('#clockLeft').textContent=Math.ceil(45-elapsed)+' 秒';
 $('.progress i').style.transform='scaleX('+(1-elapsed%15/15)+')';
 if(elapsed>=until)$('#notice').textContent='';
 if(elapsed>=next&&15-elapsed%15>3.15-stage*.25)spawn();
 const w=field.clientWidth,h=field.clientHeight,lip=h*.92-basket.offsetHeight*.54;
 items=items.filter(f=>{
  const age=elapsed-f.born,p=age/f.travel,r=f.node.offsetWidth/2;
  const fx=f.start+(motion.matches?0:.061*Math.sin(f.angle+age*2));
  const fy=-r+(lip+r)*p;
  f.node.style.transform='translate('+Math.round(fx*w-r)+'px,'+Math.round(fy-r)+'px) rotate('+(motion.matches?0:Math.sin(age+f.angle)*25)+'deg)';
  if(p<1)return true;
  const caught=Math.abs(fx-x)*w<=basket.offsetWidth*.45+r*.42;
  if(caught&&f.type===stage){
   const gain=10+Math.min(chain,5)*2;
   total+=gain;chain++;sound.effect('pick',chain);counts[stage]++;best=Math.max(best,chain);
   notify('+'+gain+(chain>1?'　'+chain+' 连击':''),.52)
  }else if(caught||f.type===stage){
   chain=0;notify(caught?'只接'+colors[stage]+'哦':'花落了，再来',.42)
  }
  score();f.node.remove();return false
 });
 frame=requestAnimationFrame(tick)
}
function resume(){
 panel.hidden=true;status='running';sound.game(status);pause.textContent='暂停';pause.disabled=false;
 last=performance.now();field.focus({preventScroll:true});frame=requestAnimationFrame(tick)
}
function start(){
 if(clip==='reward')stopVoice();
 cancelAnimationFrame(frame);held=0;total=chain=best=elapsed=0;counts=[0,0,0];score();
 $('#clockLeft').textContent='45 秒';move(.5);season(0);resume();sound.effect('start')
}
function message(i,title,words,stats,label,action){
 panel.hidden=false;$('#summary img').src=flower(i);$('#summary h3').textContent=title;
 $('#summary p').textContent=words;$('#summary small').textContent=stats;
 $('[id=rewardLine]').hidden=status!=='finished'||mostCaught()<2;
 const btn=$('#summary .button');btn.textContent=label;btn.onclick=action;btn.focus({preventScroll:true})
}
function stop(){
 cancelAnimationFrame(frame);held=0;status='paused';sound.game(status);pause.textContent='继续';
 message(stage,'花篮小憩','接住'+colors[stage]+'木芙蓉，避开其他花色。','还剩 '+Math.ceil(45-elapsed)+' 秒','继续拾花',resume)
}
function mostCaught(){return counts.reduce((a,b)=>a+b,0)}
$('#rewardLine').onclick=()=>clip==='reward'?stopVoice():speak('reward');
function finish(){
 status='finished';pause.disabled=true;$('#clockLeft').textContent='0 秒';$('.progress i').style.transform='scaleX(0)';
 const most=Math.max(...counts),winner=most?counts.indexOf(most):oldTheme[0];
 setTime(winner);sound.game(status);
 const stats=colors.map((c,i)=>c+' '+counts[i]).join(' · ')+'　得分 '+total+'　最高连击 '+best;
 message(winner,colors[winner]+'签',most?wishes[winner]:'花落也有时，愿下一场花雨刚好落进你的篮子。',stats,'再玩一局',start);
 if(mostCaught()>=2)speak('reward',null,true);
 $('.poem').textContent=colors[winner]+'签　'+$('#summary p').textContent;
 all('.pick button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===winner)))
}
function leave(){
 if(clip==='reward')stopVoice();
 cancelAnimationFrame(frame);held=0;status='closed';root.classList.remove('viewing');
 if(oldTheme)setTime(oldTheme[1]?localPhase():oldTheme[0],oldTheme[1]);oldTheme=null;sound.game(status);
 $('#drops').replaceChildren()
}
$('#playFlowers').onclick=()=>{
 sound.unlock();stopVoice();movie.pause();oldTheme=[phase,automatic];root.classList.add('viewing');
 if(box.showModal)box.showModal();else box.setAttribute('open','');
 start()
};
$('#quit').onclick=()=>{if(box.close)box.close();else{box.removeAttribute('open');leave()}};
box.onclose=leave;
$('#again').onclick=start;
pause.onclick=()=>status==='running'?stop():status==='paused'&&resume();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&status==='running')stop()});
window.addEventListener('blur',()=>{held=0;if(status==='running')stop()});
function follow(e){
 if(status!=='running'||!e.isPrimary)return;
 const r=field.getBoundingClientRect();move((e.clientX-r.left)/r.width)
}
field.onpointerdown=e=>{if(status==='running'){field.setPointerCapture(e.pointerId);follow(e)}};
field.onpointermove=e=>{if(e.pointerType==='mouse'||field.hasPointerCapture(e.pointerId))follow(e)};
box.onkeydown=e=>{
 if(status==='running'&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();held=e.key==='ArrowLeft'?-1:1;if(!e.repeat)move(x+held*.04)
 }
};
box.onkeyup=()=>held=0;
})();

// Ordered local intents, grounded in the group's film, album and exhibit.
(()=>{
const topics=[
 [/价格|多少钱|怎么买|购买|售价|费用|门票|电话|联系|住址|具体地址|在哪举办|几点|活动时间|什么时候|何时|开幕|地址|在哪里举行|哪天|日期|开放时间|营业|预约|库存|成员|姓名|学号|手机号|微信号|多少钱|售价|票价|收费|打折/,'我手里的图集没有这些安排，不能替大家猜。要不要先看看小筑里的四件文创？',null,'book'],
 Object.assign([/怎么逛|参观|游览|导航|导览|路线|带我|从哪|先看|入口/,'我陪你从「花影」的一分钟短片出发，去「花境」看小筑，再到「花戏」接花。到了「花遇」，我们可以聊聊天。最后去「花集」翻看画册，再和我道别吧。','D10','film'],{prompt:'怎么逛？'}),
 Object.assign([/游戏|拾花|接花|怎么玩|花篮|花签|连击|计分|得分|玩法/,'我会依次落下晓白、午粉、暮红三场花雨，每场十五秒。左右移动花篮，只接当前花色。每朵从十分起，连击每次多两分，最多二十分。接错或漏掉目标会断连。收得最多的花色决定花签，也可以直接点花取签。','D11','game'],{prompt:'怎么接花？'}),
 Object.assign([/^(?!.*(?:书签|扇子|团扇|帆布|包包|衣服|衣裳|手机壳|文创|服装|花神多大)).*(?:尺寸|多大|多高|多宽|多深|几米|面宽|占地|面积|长宽|规格)/,'我的小筑面宽三米，进深两米，高二点六米，占地六平方米。点「三视图」，就能从正面、侧面和上方看清它。','D12','house'],{prompt:'摊位多大？'}),
 Object.assign([/^(?=.*(?:尺寸|材料|材质|多大|规格))(?=.*(?:书签|扇子|团扇|帆布|手机壳|文创))/,'我把文创尺寸和材质写在了画册第十一页。点开「文创产品」，放大右侧的产品清单就能看到。','D13','book'],{prompt:'团扇材质？'}),
 Object.assign([/构造|材料|材质|搭建|结构|装配|组装|拆解|爆炸图|骨架|用什么做/,'我的小筑用浅木色框架撑起三层花瓣檐，配米白柜台和粉色背景板。先定位放线、组装框架，再装柜台、挂背景，最后安放侧架、檐顶和招牌。拆解图里能看到各部分的位置。','D14','house'],{prompt:'如何搭建？'}),
 [/衣袖|袖口|袖子|绣花/,'被你发现啦？你仔细看看，袖口那些层层叠叠的纹样，像不像我盛开时的花瓣？ 浅粉的芙蓉花枝沿着宽袖舒展开。','D15','book'],
 Object.assign([/服装|衣服|衣裳|裙|汉服|穿着|穿的|腰饰|穿搭/,'我穿的是交领上衣和长裙，外面披一层轻纱。裙摆一层层错开，像刚开的花瓣。腰间系着深粉蝴蝶结，下面垂着珠串和流苏。袖口的纹样也像盛开的花瓣。','D16','book'],{prompt:'穿什么衣裳？'}),
 Object.assign([/文创|产品|周边|团扇|扇子|帆布袋|手机壳|书签|纪念品/,'我把花枝留在团扇上，把一页秋天藏进书签里。帆布袋和手机壳上还有小小的我。你可以在图鉴的「文创产品」里把这四件放大看。','D17','book'],{prompt:'有哪些文创？'}),
 Object.assign([/标识|logo|图标|标志/,'我的标识里，五瓣木芙蓉围成一圈，花蕊向上舒展。下方藏着城门和拱桥，两旁有卷云，底下还有一朵小霜花。','D18','book'],{prompt:'标识藏什么？'}),
 Object.assign([/摊位|展位|小筑|屋檐|柜台|空间设计|建筑/,'抬头看，三层花瓣变成了屋檐。左边挂团扇，右边放帆布袋，柜台上还站着几个小小的我。轻触画面上的花形标记，我带你细看。','D19','house'],{prompt:'小筑里有什么？'}),
 Object.assign([/理念|灵感|创意|寓意|主题|设计思路|为什么设计|配色/,'我想把醉芙蓉一天的花色，变成你能走过的风景。清晨的白、午后的粉、入暮的红串起全展，花瓣的层次又落在屋檐和裙摆上。','D20','book'],{prompt:'设计灵感？'}),
 [/花青素|为什么变|变色|三变|三色|几种|颜色|花色|醉芙蓉|晓白|午粉|暮红|日晷|时辰/,'清晨白，午后粉，入暮红。随着花朵开放，花瓣里的花青素慢慢积累，颜色也就越来越深啦。怎么样，是不是很神奇？','D21','home'],
 [/花朝|节日|百花|生日|传统|习俗/,'花朝是百花的生日。你知道吗？到了花朝，人们会把彩绸系在花枝上，替百花庆生。我呀，最喜欢这一天了。','D22','film'],
 Object.assign([/画册|图鉴|图集|下载|pdf|海报/,'我把标识、海报、角色、摊位、衣裳和文创收进了十二页画册。在「花集」点开任一幅就能放大，页尾还能下载轻量版。','D23','book'],{prompt:'画册怎么看？'}),
 Object.assign([/再见|拜拜|告别/,'下次花开，也要来见我呀。','goodbye'],{prompt:'说声再见'}),
 Object.assign([/你好|您好|你是谁|介绍|木芙蓉|花神|角色|形象|名字|你叫什么|hello|^hi$/,'你好呀，我是木芙蓉。认准发间的芙蓉花和粉色飘带，就能在画里找到我。我是苏州大学木芙蓉花神组为花朝集设计的花神。','D25','home'],{prompt:'你是谁？'})
];
// Short prompts live on their matching rule. The guard and the three classic questions stay out.
for(const [,answer,key] of topics)if(key)lines[key]=answer;
const pool=topics.filter(row=>row.prompt);
const chips=all('.suggest button:not(#refresh)'),asked=new Set(),shown=[];
function choosePrompt(i,avoid=[]){
 const available=pool.filter(t=>!shown.includes(t));
 const pick=available.filter(t=>!asked.has(t));
 const options=pick.length?pick:available;
 const fresh=options.filter(t=>!avoid.includes(t));
 const choices=fresh.length?fresh:options;
 const item=choices[Math.floor(Math.random()*choices.length)];
 if(!item){chips[i].hidden=!shown[i];return}
 shown[i]=item;chips[i].hidden=false;chips[i].textContent=item.prompt;
 if(!motion.matches&&chips[i].animate)chips[i].animate([{opacity:.2},{opacity:1}],{duration:270})
}
function rotate(){
 const before=shown.slice();
 chips.forEach((_,i)=>choosePrompt(i,before))
}
function record(topic){
 if(!pool.includes(topic))return;
 asked.add(topic);
 if(asked.size===pool.length)asked.clear();
 const slot=shown.indexOf(topic);
 if(slot>=0)choosePrompt(slot)
}
chips.forEach((b,i)=>b.onclick=()=>ask(b.textContent,shown[i]));
$('#refresh').onclick=rotate;rotate();
const log=$('#replies'),query=$('#query'),clear=$('#clearLog');
function answerVoice(key,button){
 if(clip)stopVoice();
 if(voiceMode==='mute'||sound.muted||!movie.paused)return;
 button.textContent='停止播放';
 speak(key,()=>button.textContent='再听一遍',false,true)
}
function ask(text,chosen){
 const question=text.trim();if(!question){query.focus();return}
 tour?.chat();
 if(clip)stopVoice();
 const clean=question.toLowerCase().replace(/[\s，。？！、,.!?]/g,'');
 const topic=chosen||topics.find(([re])=>re.test(clean));
 record(topic);
 const [,answer,voice,dest]=topic||[null,'这件事我还不清楚。你可以问我「小筑怎样搭建」「穿的什么衣裳」，或「怎么接花」。'];
 const row=document.createElement('article'),q=document.createElement('h3'),p=document.createElement('p');
 q.textContent='你 · '+question;p.textContent=answer;row.append(q,p);
 if(voice){
  const button=document.createElement('button');button.textContent='听花神原声';button.onclick=()=>{if(clip===voice&&button.textContent==='停止播放')stopVoice();else answerVoice(voice,button)};row.append(button);answerVoice(voice,button)
 }
 if(dest){
  const go=document.createElement('a');go.href='#'+dest;go.textContent='去'+({book:'花集',house:'花境',film:'花影',game:'花戏',home:'初见'})[dest]+' ↗';go.onclick=stopVoice;row.append(go)
 }
 log.hidden=clear.hidden=false;log.append(row);if(log.children.length>10)log.firstElementChild.remove();
 log.scrollTop=log.scrollHeight;
 const top=header.offsetHeight+($('#tour').hidden?0:$('#tour').offsetHeight)+12;
 const end=$('#ask').getBoundingClientRect().bottom;
 const y=log.getBoundingClientRect().top;
 if(end>innerHeight-10||y<top)scrollBy({top:Math.min(y-top,end-innerHeight+16),behavior:'instant'})
}
all('.questions button').forEach(b=>b.onclick=()=>ask(b.textContent));
$('#ask').onsubmit=e=>{e.preventDefault();ask(query.value);query.value=''};
clear.onclick=()=>{stopVoice();log.replaceChildren();log.hidden=clear.hidden=true};
})();


