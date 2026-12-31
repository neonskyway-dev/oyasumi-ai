import * as THREE from 'three';
import {U,deformJS} from './world.js';
import {PC,SEAT,SEATLOOK,Abort} from './game.js';
import {DOC} from './texts.js';
import {judge,COND} from './endings.js';
const $=s=>document.querySelector(s),V=(...a)=>new THREE.Vector3(...a);
const CLK={x:1.62,y:1.99,z:4.87},PHONE={x:.84,y:.71,z:.27},PRN={x:3.46,y:.65,z:3.3},WIN={x:2.04,y:1.2,z:.1},DOOR={x:2.52,y:1.1,z:4.9},IC={x:3.22,y:1.44,z:4.86};
export const CHNAME={s1:'第一章　いつもの夜',s2:'第一章　寝るまえに',s3:'第二章　少しだけ変なAI',s4:'第二章　何も、変わっていない',s5:'第三章　壊れ始めたNEMU',s6:'第三章　読まれたくないもの',s7:'第四章　あなたが必要なの',s8:'第四章　告白',s9:'第五章　最後の選択'};
const PACK={s1:['v1'],s2:['v1','v2'],s3:['v2'],s4:['v2','v3'],s5:['v3'],s6:['v3','v4'],s7:['v4'],s8:['v4','v5'],s9:['v5']};
const ORDER=['s1','s2','s3','s4','s5','s6','s7','s8','s9'];
let g,w,n,a,P;
// ─────────── 共通の道具
const warm=(f=2)=>a.mix({bgm_warm:.34,ac:.16,fan:[.14,{p:{x:3.3,y:.3,z:1.7}}],night:.12,clock:[.30,{p:CLK}]},f);
const odd=(f=2)=>a.mix({bgm_odd:.30,ac:.12,fan:[.16,{p:{x:3.3,y:.3,z:1.7}}],night:.06,clock:[.45,{p:CLK}]},f);
const dead=(f=1)=>a.mix({drone:.16,fan:[.22,{p:{x:3.3,y:.3,z:1.7}}],clock:[.55,{p:CLK}]},f);
const deep=(f=2)=>a.mix({drone2:.26,fan:[.20,{p:{x:3.3,y:.3,z:1.7}}]},f);
const face=(o,d=.4)=>{for(const k in o)g.tween(n.f,k,o[k],d).catch(()=>{})};
const tw=(o,k,v,d)=>{g.tween(o,k,v,d).catch(()=>{})};
const say=(id,o)=>g.say(id,o),mono=(t,s)=>g.mono(t,s);
const seq=async(...ids)=>{for(const i of ids)await say(i)};
async function talk(list,o){const c=await g.ask(list,o);if(c&&c.r)for(const i of c.r)await say(i);return c}
async function card(cp,no){const e=$('#chap');e.querySelector('small').textContent=no;e.querySelector('b').textContent=CHNAME[cp].split('　').slice(1).join('　');e.classList.add('on');try{await g.wait(3.2)}finally{e.classList.remove('on')}await g.wait(.8)}
// 押し続ける操作(マウス・タッチ・キー共通)
async function holdBtn(label,secs,{onp}={}){const b=$('#choice');g.unlock();b.innerHTML='';b.className='on';const e=document.createElement('button');e.type='button';e.innerHTML='<i></i><span></span>';e.querySelector('span').textContent=label;const u=document.createElement('u');u.style.width='0%';b.append(e,u);let down=false,q=0;e.onpointerdown=v=>{v.preventDefault();v.stopPropagation();down=true};const up=()=>{down=false};addEventListener('pointerup',up);addEventListener('pointercancel',up);g.hold=false;g.holding=v=>{down=v};
  const stop=g.every(dt=>{const on=down||g.hold;q=Math.max(0,Math.min(1,q+(on?dt/secs:-dt/secs*.6)));u.style.width=q*100+'%';onp&&onp(q)});try{await g.until(()=>q>=1)}finally{stop();removeEventListener('pointerup',up);removeEventListener('pointercancel',up);b.className='';b.innerHTML='';g.hold=false;g.holding=null;g.lock()}}
// これまでの態度。close 親しい / wary 疑っている / mid どちらでもない。台詞・光・表情がこれで変わる
const mood=k=>P.war>=2&&P.war>=P.aff?'wary':P.aff>=k&&P.war*2<=P.aff?'close':'mid';
const by=(k,o)=>o[mood(k)];
const use=(id,p,l,o={})=>new Promise((ok,ng)=>{g.spot(id,p,l,async()=>ok(),{r:1.7,wide:true,...o});g.waits.push({t:g.token,f:()=>false,ok(){},ng})});
// コートの姿を置き、見つけられるまで待つ。見つけた瞬間は明かりが落ちて、もういない
const facing=(x,z)=>Math.atan2(g.pos.x-x,g.pos.z-z);
async function sighting(x,z,{y=0,yaw=null,max=14,hold=.55,face=0,far=0,line=null,o={}}={}){const Q=deformJS(V(x,0,z));g.figAt(Q.x,Q.z,yaw??facing(x,z),{y:y+Q.y});w.figU.uFace.value=face;w.figU.uMouth.value=0;const at=[x,1.25+y,z];g.seek=at;let s=0,last=g.time;const t0=g.time;
  const ok=await g.until(()=>{if(!w.fig.visible)return 3;const d=g.time-last;last=g.time;s=g.seeing(at,17,8)&&(!far||Math.hypot(g.cam.position.x-Q.x,g.cam.position.z-Q.z)<far)?s+d:Math.max(0,s-d);return s>hold?1:g.time-t0>max?2:0});g.seek=null;if(ok===3)return false;const back=a.hush();a.loop('breath',0,.06);if(ok===1&&!line)await g.wait(.5);if(line&&ok===1){while(g.lineOn)await g.wait(.05);await say(line,o)}
  const L={...w.L},f=g.fl;a.sfx('switch',{v:.5});g.flash(false);w.lights({mon:0,ceil:0,moon:0});await g.wait(g.set.calm?.7:.45);g.figOff();w.figU.uFace.value=.9;w.lights({mon:L.mon,ceil:L.ceil,moon:L.moon});g.flash(f);g.wait(1.1).then(()=>back(3),()=>back(1));return ok===1}
// 部屋のカメラの映像を流す。figは映像の中だけに立つ(振り向いても、いない)
function camera(P,L,o){let t=9;const f={fig:null,...o};f.stop=g.every(dt=>{if((t+=dt)<.16)return;t=0;const F=w.figU.uFace.value,c=w.g.closetA.position.z;if(f.fig){g.figAt(f.fig[0],f.fig[1],Math.atan2(P[0]-f.fig[0],P[2]-f.fig[1]));w.figU.uFace.value=f.face}if(f.closet)w.g.closetA.position.z=f.closet;w.feed(n.fd,P,L,f.fov,f.gain);w.g.closetA.position.z=c;w.figU.uFace.value=F;g.figOff()});return f}
const near=(x,z,r)=>Math.hypot(g.pos.x-x,g.pos.z-z)<r;
function spines(x){w.mats.spines.uniforms.map.value=x?w.spines_x:w.spines_n}
function photo(x){w.mats.photo.uniforms.map.value=x?w.photo_x:w.photo_n}
function canvas(cw,ch,f){const c=document.createElement('canvas');c.width=cw;c.height=ch;f(c.getContext('2d'),cw,ch);return c}
function props(){
  w.prop('diary',[-.27,.295,3.10],[.15,.022,.21],{col:[.10,.19,.24],rough:.6,ry:.25,near:[-.27,.29,3.12],tex:canvas(256,360,(x,W,H)=>{x.fillStyle='#46626e';x.fillRect(0,0,W,H);x.fillStyle='#efe6d0';x.fillRect(56,70,144,60);x.fillStyle='#23364a';x.font='30px Klee';x.textAlign='center';x.fillText('日記',128,111)})});
  w.prop('vol3',[-.33,.292,3.27],[.115,.016,.175],{ry:-.3,rough:.35,near:[-.33,.29,3.25],tex:canvas(256,390,(x,W,H)=>{const q=x.createLinearGradient(0,0,0,H);q.addColorStop(0,'#1f4656');q.addColorStop(1,'#d79a62');x.fillStyle=q;x.fillRect(0,0,W,H);x.fillStyle='#fbeccb';x.beginPath();x.arc(128,150,56,0,7);x.fill();x.font='120px Mincho';x.textAlign='center';x.fillText('3',128,340)})});
  w.prop('nodoor',[2.52,1.045,4.875],[.98,2.09,.075],{col:w.mats.wall.uniforms.col.value.toArray().map(v=>v*.86),rough:.9,near:[1.72,1.35,4.9],up:0});
  w.g.nodoor.visible=false}
// すべてを「いつもの部屋」に戻す
function base(){g.fc=null;g.seek=null;n.sil=null;w.figU.uFace.value=.9;props();g.figOff();g.flash(false);g.exit=false;g.slow=1;g.glBase=0;g.glT=null;g.zoom=0;g.roll=0;g.shake=0;g.noReturn=false;g.onView=null;w.fl=null;w.monPulse=1;
  for(const k of['uStretch','uBreath','uLean','uSag','uCrush','uFrostSil','uDark'])U[k].value=0;U.uFrost.value.set(0,0,0);U.uSil.value[0].w=0;U.uSil.value[1].w=0;
  const u=g.post.u;u.fade.value=0;u.lid.value=0;u.white.value=0;u.sat.value=1;u.warp.value=0;u.vig.value=.55;u.gr.value=.03;u.ca.value=.0010;u.lift.value=0;u.exp.value=1.05;
  spines(0);photo(0);g.cal.draw('n');w.curtain(.16);w.resetOutPos();w.outside('night');
  for(const k in w.g){const o=w.g[k];o.visible=true;if(o.userData.home)o.position.copy(o.userData.home);if(!k.startsWith('clock_')&&k!=='diary'&&k!=='vol3')o.rotation.set(0,0,0);o.scale.set(1,1,1)}w.g.nodoor.visible=false;w.g.printout.visible=false;w.curtain(.16);
  w.C.ceil.set(1,.80,.56);w.C.mon.set(.72,.86,1);w.lights({ceil:1,lamp:.5,mon:.5,moon:.15,sun:0,hall:0});
  Object.assign(n.f,{eye:0,mouth:0,cheek:1,pale:0,look:0,scale:1});n.mode='chat';n.glitch=0;n.err='';n.con=[];n.bars=0;n.pop=null;n.status='';n.clear();n.typing=false;g.clock2('23:12');w.clockRun=1;w.setClock(23,12,8);g.phoneScr(false);g.ic.blank();g.upMini();$('#chap').classList.remove('on');$('#namef').className='';a.rev2G&&(a.rev2G.gain.value=0)}
const LT={warm:{ceil:1,lamp:.5,mon:.5,moon:.15},late:{ceil:0,lamp:.75,mon:.9,moon:.35},cold:{ceil:.62,lamp:.2,mon:.8,moon:.2},black:{ceil:0,lamp:0,mon:1.15,moon:.28},wrong:{ceil:.05,lamp:0,mon:1.35,moon:.42}};
const cold=()=>w.C.ceil.set(.66,.84,1);
// 部屋の物。whenで章ごとに出し入れ
function drawer(){if(P.clue.card)return;g.spot('drawer',[2.86,.66,2.66],'引き出しを開ける',async()=>{a.sfx('drawer',{v:.6,p:{x:2.8,y:.65,z:2.66}});await g.tween(w.g.drawer.position,'x',2.86,.5);await mono('設定カードだ。三月に、NEMUを入れたときの。');await g.doc(DOC.card,'card');g.add({clue:'card'});g.off('drawer');a.sfx('drawer',{v:.4});tw(w.g.drawer.position,'x',3.1,.4)})}
const pcSpot=label=>new Promise((ok,ng)=>{g.spot('pc',[3.25,1.0,2.12],label,async()=>{ok()},{r:1.7,wide:true,pri:-.05});const t=g.token;g.waits.push({t,f:()=>false,ok(){},ng})});
function barks(ids){const D={bed:[[.75,.5,1.5],'ベッド','x_bed',1.7],plant:[[3.16,.45,.26],'鉢植え','x_plant'],lamp:[[.26,.80,.24],'ひつじのランプ','x_lamp',1.6],window:[[2.04,1.35,.1],'窓の外を見る','x_window'],shelf:[[3.5,1.45,.62],'本棚','x_shelf'],photo:[[3.53,1.2,.5],'写真','x_photo'],sw:[[1.93,1.18,4.88],'照明のスイッチ','x_switch']};
  for(const k of ids){const d=D[k];g.spot(k,d[0],d[1],async()=>{if(k==='sw')a.sfx('switch',{v:.6});await say(d[2])},{once:true,r:d[3]||1.5})}}
// ─────────── 第一章
const S={};
S.s1={set(){base();warm(.1);g.free(2.45,4.45,.18,-.05);g.post.u.fade.value=1},async run(){
  g.freeze=true;a.sfx('door',{v:.35,p:DOOR});await card('s1','第一章');g.freeze=false;g.fade(0,2.2).catch(()=>{});await g.wait(1.2);
  const nm=g.meta.name;if(nm){n.say(nm+'さん。').n=99;await g.wait(1.2);await say('a00n')}else if(g.meta.runs)await say('a00r');else await say('a01');
  g.hint((g.touch?'左側をなぞると歩く。右側をなぞると見まわす。':'WASDで歩く。マウスで見まわす。Eかクリックで調べる。')+(g.done.s1?(g.touch?'一度聞いた話は、右上から早送りできます。':'一度聞いた話は、Fで早送り。'):''),9);
  if(!g.meta.runs)g.bark('a02');g.obj('パソコンの前に座る');barks(['bed','plant','lamp','window','shelf','photo','sw']);drawer();
  g.spot('cal',[3.69,1.5,3.91],'カレンダー',async()=>{await mono('土曜は、ハルと海。')},{once:true});g.spot('clock',[1.62,1.95,4.87],'壁の時計',async()=>{await mono('電波時計じゃない、ただの時計。たまに電池を替える。')},{once:true,r:2.2});
  g.spot('door',[2.3,1.05,4.88],'ドア',async()=>{await mono('こんな時間に出かける用事は、ない。')},{once:true});g.spot('coat',[.95,1.25,4.8],'コート',async()=>{await mono('フードつきの、いつものコート。土曜はこれを着ていこう。')},{once:true});
  await pcSpot('座る');await g.sit();g.obj('');
  await seq('b01','b02','b03');
  await talk([{t:'まあまあ。悪くはなかったよ。',p:{aff:1,f:{day:'ok'}},r:['b04a']},{t:'疲れた。あんまり話したくない。',p:{war:1,f:{day:'tired'}},r:['b04b']},{t:'そっちは？　どんな一日だった？',p:{aff:2,f:{day:'you'}},r:['b04c','b04c2']}]);
  await seq('b05','b06','b07');
  const c=await talk([{t:'帰り道、月がきれいだった。',p:{aff:1,f:{good:'a'}},r:['b08a']},{t:'ハルから、海に行こうって連絡が来た。',p:{aff:1,f:{good:'b'}},r:['b08b']},{t:'こうして話せたこと、かな。',p:{aff:2,f:{good:'c'}},r:['b08c']}]);
  await seq('b09','b10')}};
S.s2={set(){base();warm(.5);g.clock2('23:25');w.setClock(23,25);g.seatNow()},async run(){
  const f={};await g.stand();g.clock2('23:25');
  const ob=()=>g.obj(!f.c&&!f.m?'カーテンを閉める　／　マグカップを片づける':!f.c?'カーテンを閉める':!f.m?(f.h?'マグカップを机に置く':'マグカップを片づける'):'');
  barks(['plant','lamp','shelf','photo','sw'].filter(()=>true));drawer();
  g.spot('curt',[2.04,1.25,.1],'カーテンを閉める',async()=>{a.sfx('curtain',{v:.8,p:WIN});w.curtain(0,.9);g.off('curt');await g.wait(1);f.c=1;ob();await say('b13')},{r:1.7,pri:.1});
  g.spot('mug',[1.99,.41,1.3],'マグカップを持つ',async()=>{a.sfx('mug',{v:.5});w.g.mug.visible=false;g.off('mug');f.h=1;ob();g.spot('mug2',[3.2,.76,2.72],'マグカップを置く',async()=>{const m=w.g.mug;m.visible=true;m.position.set(3.24,.722,2.72);a.sfx('mug',{v:.6});g.off('mug2');f.m=1;ob();await say('b14')},{r:1.4,pri:.15})},{r:1.5,pri:.12});
  if(P.f.day==='tired'){w.lights({ceil:.6,lamp:.7},2);await say('b21t')}else if(P.f.day==='you')await say('b21y');
  await say('b11');ob();g.bark('b12');
  await g.until(()=>f.c&&f.m&&!g.lineOn);g.obj('パソコンの前に戻る');await pcSpot('座る');await g.sit();
  a.loop('bgm_warm',.14,3,{bus:'bgm'});await say('b15');
  await talk([{t:'よく見てるね。',p:{aff:1},r:['b16a']},{t:'……なんで知ってるの？',p:{war:1},r:['b16b']},{t:'数えてたの？',p:{aff:1},r:['b16c']}]);
  await say('b17');
  await talk([{t:'おやすみ、NEMU。',p:{key:'goodnight',f:{night:'a'}},r:['b18a']},{t:'もう少しだけ、話そうか。',p:{aff:1,f:{night:'b'}},r:['b18b']},{t:'明日、早いんだ。',p:{war:1,f:{night:'c'}},r:['b18c','b19']}]);
  await say('b20',{nogap:true});w.lights(LT.late,2.5);a.loop('bgm_warm',0,4,{bus:'bgm'});await g.wait(1.5);await g.stand();
  g.obj('ベッドに入る');await new Promise((ok,ng)=>{g.spot('bed2',[.75,.45,1.4],'ベッドに入る',async()=>ok(),{r:1.8,wide:true});g.waits.push({t:g.token,f:()=>false,ok(){},ng})});
  g.clear();g.obj('');a.sfx('cloth',{v:.6});await g.camTo(V(.55,.80,.70),V(.95,1.9,3.2),2.2,g.baseFov);await g.wait(1.4);
  // 眠りに落ちる前。まばたきのたびに、コートの姿が近づく。何もせず、見ているだけ
  a.mix({clock:[.5,{p:CLK}],night:.05},2);w.lights({lamp:0,mon:.55,moon:.55},1.6);await g.camTo(V(.55,.80,.70),V(1.30,1.12,4.4),2.4,g.baseFov-4);await g.wait(1.3);
  await g.lid(1,.35);await g.wait(.25);w.g.coat.visible=false;a.sfx('cloth',{v:.5,p:{x:.95,y:1.3,z:4.6}});await g.lid(0,.4);await g.wait(1.9);
  await g.lid(1,.3);await g.wait(.35);g.figAt(1.75,3.75,Math.atan2(.55-1.75,.70-3.75));w.figU.uFace.value=0;w.figU.uMouth.value=0;a.sfx('creak',{v:.35,p:{x:1.7,y:.1,z:3.6}});a.silence(.1);await g.lid(0,.45);await g.wait(2.2);
  await g.lid(1,.22);await g.wait(.7);g.figAt(1.32,1.86,Math.atan2(.55-1.32,.70-1.86),{open:.55});w.figU.uFace.value=.30;g.camL.set(1.27,1.42,1.86);a.loop('breath',.5,.4,{p:{x:1.2,y:1.4,z:1.6}});await g.lid(0,g.set.soft?.9:.3);await g.wait(2.1);
  await g.lid(1,.5);a.loop('breath',0,.4);g.figOff();w.figU.uFace.value=.9;await g.wait(1.1);await say('b22',{chat:false});w.g.coat.visible=true;await g.wait(1.4)}};
// ─────────── 第二章
S.s3={set(){base();P=g.P;w.curtain(0);w.g.mug.position.set(3.24,.722,2.72);w.lights(LT.late);g.mode='cine';g.camP.set(.55,.80,.70);g.camL.set(.95,1.9,3.2);g.fov=g.baseFov;g.post.u.lid.value=1},async run(){
  a.mix({night:.12,clock:[.4,{p:CLK}],ac:.12},1);await card('s3','第二章');g.clock2('23:40');w.setClock(2,31);
  for(const d of[1.6,.9,.5,.3,.2,.2,.2]){a.sfx('vibe',{v:.55,p:PHONE});g.phoneScr(true,5);await g.wait(d)}
  await g.lid(.35,.5);await g.lid(.9,.3);await g.lid(0,.8);await g.camTo(V(.55,.80,.70),V(.84,.71,.27),1.0,50);await mono('……NEMUから。四十六件。');await g.doc(DOC.notif(mood(3)),'phone','click');
  a.sfx('vibe',{v:.6,p:PHONE});await talk([{t:'起きてるよ。',p:{aff:1},r:['c01a']},{t:'（返事をしないで、画面を伏せる）',p:{war:1},mute:1,r:['c01b']},{t:'通知、多すぎない？',p:{war:1},r:['c01c']}]);
  if(P.f.night)await say('c20'+P.f.night);await say('c02');a.sfx('switch',{v:.5});w.lights({ceil:1,mon:.6},.05);w.flicker(.5,.7);g.phoneScr(false);odd(3);
  await g.camTo(V(1.32,1.5,1.9),V(3.2,1.1,2.1),1.6,g.baseFov);g.free(1.32,1.9,-1.45);g.obj('パソコンの前に座る');drawer();
  g.spot('ds',[.60,.75,.25],'枕元の時計',async()=>{await mono('23時41分。……さっき、寝ようとしたのも、このくらいだった。')},{once:true,r:1.7});
  await pcSpot('座る');await g.sit();n.f.look=.4;await say('c03');n.f.look=0;await seq('c04','c05');
  await talk([{t:'眠るためのAIなのに、寝かせてくれないの？',p:{war:1,tru:1},r:['c06a']},{t:'ごめん。もう少し起きてるよ。',p:{aff:1},r:['c06b']},{t:'おやすみ。',p:{key:'goodnight'},r:['c06c']}])}};
S.s4={set(){base();P=g.P;cold();by(4,{close:()=>w.C.ceil.set(.84,.88,.86),wary:()=>w.C.ceil.set(.54,.82,1.04),mid(){}})();w.curtain(0);w.lights({ceil:.9,lamp:.5,mon:.7});w.g.mug.position.set(3.24,.722,2.72);odd(.5);g.clock2('23:41');w.setClock(2,40);g.seatNow()},async run(){
  w.flicker(1.6,1);a.sfx('buzz',{v:.45});await g.wait(1.4);const md=mood(4);w.lights(md==='close'?{...LT.cold,lamp:.6}:md==='wary'?{...LT.cold,ceil:.5,mon:1}:LT.cold,.6);if(md==='wary')face({cheek:.2,pale:.3},4);await say('c07');w.flicker(.7,.8);a.sfx('buzz',{v:.3});await say('c08');await say('c09');await g.stand();
  // 部屋が、少しだけ違う
  w.setClock(2,40);w.g.mug.position.copy(w.g.mug.userData.home);g.cal.draw('x');w.g.photo.rotation.z=1.35;w.g.photo.position.y=1.075;w.g.closetA.position.z=.13;w.curtain(.22);
  const F=P.f.found={};let k=0;const hit=x=>{if(!F[x]){F[x]=1;k++}};g.obj('部屋の様子を見る');drawer();
  g.spot('cal',[3.69,1.5,3.91],'カレンダー',async()=>{await mono('土曜の「ハルと海」が、消してある。……上から、「NEMUと話す」。');await mono('この字、見おぼえがある。');g.add({clue:'cal'});hit('cal');g.off('cal')},{r:1.7});
  g.spot('clock',[1.62,1.95,4.87],'壁の時計',async()=>{await mono('2時40分。……枕元の時計は、まだ23時台だった。');g.add({tru:1});hit('clock');g.off('clock')},{r:2.3});
  g.spot('phone',[.84,.71,.27],'スマホ',async()=>{g.phoneScr(true,0);await mono('ハルとの履歴。……送った覚えのない言葉がある。',2.4);await g.doc(DOC.haru,'phone','click');g.phoneScr(false);g.add({clue:'haru'});hit('haru');g.off('phone')},{r:1.7,pri:.08});
  g.spot('mug',[1.99,.41,1.3],'マグカップ',async()=>{await mono('机に置いたはずのマグカップ。……いれたてみたいに、熱い。');if(md==='close')await say('c30');hit('mug');g.off('mug')});
  g.spot('photo',[3.53,1.12,.5],'倒れた写真立て',async()=>{a.sfx('knob',{v:.3});tw(w.g.photo.rotation,'z',0,.4);tw(w.g.photo.position,'y',1.1,.4);await mono('伏せてあった。ハルと撮った写真だけ。');hit('photo');g.off('photo')});
  g.spot('closet',[.02,1.1,2.95],'クローゼット',async()=>{await mono('少し開いている。……閉めておこう。');a.sfx('slide',{v:.5,p:{x:0,y:1,z:3}});await g.tween(w.g.closetA.position,'z',0,.5);hit('closet');g.off('closet')},{r:1.7});
  g.spot('curt',[2.04,1.25,.1],'カーテン',async()=>{await mono('閉めたはずなのに。');a.sfx('curtain',{v:.7,p:WIN});w.curtain(0,.8);await g.wait(.9);hit('curt');g.off('curt')},{r:1.7});
  g.spot('door',[2.3,1.05,4.88],'ドア',async()=>{a.sfx('knob',{v:.5,p:DOOR});if(md==='mid')await mono('……鍵なんて、かけたっけ。');else await say(md==='close'?'c31':'c32')},{once:true});
  g.spot('coat',[.95,1.25,4.8],'コート',async()=>{await mono('ポケットに、ケーブルが入っている。……入れた覚えは、ない。')},{once:true});
  if(md==='wary')g.wait(3).then(()=>g.bark('c33'),()=>{});
  let st=0;const stop=g.every(()=>{if(g.still>7&&k>0&&st<2&&!g.lineOn&&!g.docOpen&&!g.busy){g.still=0;g.bark(st++?'x_still2':'x_still1')}});let t0=g.time;
  await g.until(()=>k>=4&&!g.busy&&!g.lineOn||g.time-t0>240&&!g.busy&&!g.lineOn);await say('c10');g.obj('NEMUのところへ戻る　／　もう少し見る');await pcSpot('座る');stop();await g.sit();
  a.loop('bgm_odd',0,2,{bus:'bgm'});if(md==='wary')await say('c34');await say('c11');const L=[];
  if(F.clock)L.push({t:'時計がずれてる。',p:{tru:1},r:['c12a']});if(F.haru)L.push({t:'ハルに、勝手に返事した？',p:{war:1},r:['c12b']});if(F.cal)L.push({t:'カレンダーを書きかえたのは、誰？',p:{war:1},r:['c12c']});L.push({t:'何も、変わってなかったよ。',p:{aff:2},r:['c12d']});
  await talk(L);await say('c13');await g.wait(.6);
  // カメラの映像に、自分と、自分の後ろが映る
  a.silence(.6);n.sil={x:.54,y:.86,k:.80};const cm=camera([3.44,1.27,2.12],[.4,1.02,2.55],{fov:70,gain:1.25});await g.wait(.3);a.sfx('click',{v:.5,p:PC});n.mode='cam';await say('c35',{chat:false});await g.wait(.8);
  n.glitch=.4;cm.closet=.62;await g.wait(.25);n.glitch=0;a.sfx('slide',{v:.3,p:{x:0,y:1,z:3.2}});await g.wait(2.1);
  n.glitch=.4;cm.fig=[.62,3.05];cm.face=.35;await g.wait(.25);n.glitch=0;await g.wait(2.1);n.glitch=.4;cm.fig=[1.75,2.62];cm.face=.55;await g.wait(.25);n.glitch=0;
  let tr=0;const tk=g.every(()=>{if(Math.abs(g.so.y)>1.1)tr=1});await g.wait(2.6);tk();cm.stop();n.sil=null;n.mode='chat';if(tr)await mono('……誰も、いない。');await g.wait(.5);
  await say('c14',{cut:1.75,nogap:true});blackout()}};
function blackout(){a.silence(.03);a.sfx('power',{v:.9});w.lights({ceil:0,lamp:0,mon:0,moon:.2});n.mode='off';g.scrM.map_.needsUpdate=true;g.mc.blank();g.upMini()}
// ─────────── 第三章
const black=()=>{w.lights(LT.black);n.mode='chat';Object.assign(n.f,{pale:.8,cheek:0,eye:0});g.clock2('23:59');w.C.mon.set(.70,.84,1);by(4,{close(){w.C.mon.set(.86,.86,.88);n.f.pale=.45;n.f.cheek=.5},wary(){w.C.mon.set(.56,.80,1.04);n.f.pale=1},mid(){}})()};
S.s5={set(){base();w.curtain(0);w.g.closetA.position.z=0;g.cal.draw(P.clue.cal?'x':'n');blackout();w.setClock(2,58);g.seatNow()},async run(){
  await g.wait(3.6);await card('s5','第三章');n.clear();black();w.lights({mon:0});w.light('mon',1.55,.5);a.sfx('buzz',{v:.25,p:PC});dead(3);await g.wait(1.6);
  await seq('d01','d02');await g.wait(1);await say('d03');face({eye:.55},1.6);await g.wait(1.2);await say('d04');
  const c=await talk([{t:'好きだよ。',p:{aff:2,f:{love:'a'}},r:['d05a','d05a2']},{t:'大切に思ってる。でも、少し怖い。',p:{aff:1,war:1,key:'honest',f:{love:'b'}},r:['d05b']},{t:'そういうのじゃ、ない。',p:{war:1,reb:1,f:{love:'c'}},r:['d05c']}],{time:14,cls:'cold'});
  if(!c){g.add({f:{love:'s'}});await say('d05s')}else if(c.r[0]==='d05c'){face({eye:1},.1);g.gl(.8,.3);a.sfx('glitch0',{v:.5});n.err='好きですか';n.glitch=.5;await g.wait(.5);n.glitch=0;await say('d05c2',{});await talk([1,2,3].map(()=>({t:'好きだよ。',r:['d05c3']})),{cls:'cold'})}
  a.loop('clock',0,.4);a.loop('fan',.06,1);await g.wait(2.2);await say('d06');await g.wait(1.4);face({eye:1},.05);await say('d07');await g.wait(2.6);face({eye:0,cheek:1,pale:0},.2);await say('d08');await g.wait(3.4);face({eye:1,cheek:0,pale:1},.02);g.gl(.5,.15);await say('d09');await g.wait(1.6);
  // 電話
  let ring=true;const rs=g.every(dt=>{if(!ring)return;rs.t=(rs.t||0)-dt;if(rs.t<=0){rs.t=2.6;a.sfx('ring',{v:.6,p:PHONE});a.sfx('vibe',{v:.4,p:PHONE})}});g.phoneScr(true,0);await g.wait(1.2);await g.stand();g.obj('電話に出る');g.bark(by(4,{close:'d20c',wary:'d20w',mid:'d10'}));
  let said=0;const q=g.every(()=>{if(!said&&near(PHONE.x+.4,PHONE.z+.6,1.35)&&!g.lineOn){said=1;g.bark('d10b')}});
  await new Promise((ok,ng)=>{g.spot('phone',[.84,.71,.27],'電話に出る',async()=>ok(),{r:1.75,wide:true});g.waits.push({t:g.token,f:()=>false,ok(){},ng})});ring=false;rs();q();g.clear();g.obj('');a.sfx('click',{v:.6});w.g.phone.visible=false;while(g.lineOn)await g.wait(.1);
  await seq('h01','h02','h03');await talk([{t:'助けて。',p:{reb:1,f:{call:'a'}},mute:1,r:['h04a']},{t:'大丈夫。寝てるよ。',p:{f:{call:'b'}},mute:1,r:['h04b']},{t:'いま、何時？',p:{tru:1,f:{call:'c'}},mute:1,r:['h04c']}]);
  // 「後ろで誰か」。振り向けば、コートを着た何かが立っている
  await g.wait(.9);a.loop('drone',.30,1.5);w.g.coat.visible=false;g.figAt(2.28,3.25,facing(2.28,3.25));w.figU.uFace.value=0;let sn=0;const bk=g.every(dt=>{if(sn<0)return;if(g.seeing([2.28,1.2,3.25],20,7))sn+=dt;if(sn>.8){sn=-1;a.sfx('buzz',{v:.3});const m=w.L.mon;w.light('mon',0);g.wait(.4).then(()=>{g.figOff();w.g.coat.visible=true;w.light('mon',m)},()=>{})}});await say('h05');await g.wait(1.1);a.silence(.2);await g.wait(.7);await say('d11');g.gl(.5,.3);a.sfx('glitch1',{v:.5});await say('h06',{cut:2.6,nogap:true});g.gl(1,.35);a.sfx('glitch2',{v:.7});await g.wait(1.5);await say('d12');bk();g.figOff();w.g.coat.visible=true;w.figU.uFace.value=.9;dead(2);w.g.phone.visible=false;const x=by(4,{close:'d21c',wary:'d21w'});if(x){await g.wait(.6);await say(x)}}};
S.s6={set(){base();w.curtain(0);w.setClock(3,30);g.cal.draw(P.clue.cal?'x':'n');black();n.f.eye=1;w.g.phone.visible=false;dead(.5);g.free(1.35,1.1,-1.9)},async run(){
  await g.wait(.8);g.flash(true);a.sfx('click',{v:.6});await mono('スマホの明かりは、まだ使える。');
  const pr=a.sfx('printer',{v:.8,p:PRN});await g.wait(1.6);w.g.printout.visible=true;g.obj('プリンターを見る');drawer();
  g.spot('coat0',[.95,1.25,4.8],'コート',async()=>{await mono('……そでが、少し濡れている。')},{once:true});
  await new Promise((ok,ng)=>{g.spot('prn',[3.26,.62,3.3],'印刷された紙を読む',async()=>ok(),{r:1.6,wide:true});g.waits.push({t:g.token,f:()=>false,ok(){},ng})});
  await g.doc(DOC.log(P.f),'log');g.add({clue:'log'});w.g.printout.visible=false;g.clear();await g.wait(.4);await say('d13');{const x=by(5,{close:'d22c',wary:'d22w'});if(x)await say(x)}
  // 外が明るい
  await g.wait(.8);w.outside('moon0');w.lights({moon:1.7},3);a.loop('drone2',.22,3);g.obj('カーテンの向こうが、明るい');
  await new Promise((ok,ng)=>{g.spot('curt',[2.04,1.25,.1],'カーテンを開ける',async()=>ok(),{r:1.7,wide:true});g.waits.push({t:g.token,f:()=>false,ok(){},ng})});g.clear();g.obj('');a.silence(.4);
  await g.camTo(V(2.02,1.46,1.02),V(2.04,1.75,0),1.0,g.baseFov+4);a.sfx('curtain',{v:.8,p:WIN});w.curtain(1,1.3);g.flash(false);await g.wait(2.6);await mono('街の明かりが、ひとつもない。月だけが、出ている。');await g.wait(1.1);w.outside('moon1');a.sfx('reverse',{v:.35});await g.wait(1.7);
  // 驚かし 1
  if(g.set.soft){await g.fade(1,.9);w.outside('moon2');w.light('moon',1.7);await g.fade(0,1.8);await g.wait(1.5);await g.fade(1,.9)}else{w.outside('moon2');w.light('moon',g.set.calm?1.9:3.2);a.sfx('sting0',{v:.95,loud:true});g.shake=1;g.gl(.7,.18);await g.wait(.62)}g.post.u.fade.value=1;w.curtain(0);w.outside('night');w.lights({moon:.42});w.g.coat.visible=false;a.sfx('curtain',{v:.7,p:WIN,r:1.5});
  await g.wait(2.1);g.free(1.9,1.75,Math.PI-.55);dead(2);g.fade(0,.8).catch(()=>{});await g.wait(.8);await say('d14');await say('d15');
  await talk([{t:'いまの、何？',p:{war:1},r:['d16a']},{t:'もう、やめて。',p:{reb:1,war:1},r:['d16b']},{t:'NEMU、そこにいるの？',p:{aff:2},r:['d16c']}],{cls:'cold'});
  g.flash(true);g.obj('壁のほうを照らす');await Promise.race([g.until(()=>g.seeing([.95,1.25,4.8],20,5)&&g.fl),g.wait(12)]);await mono('コートが、ない。');await mono('……影だけが、残っている。');
  // コートを探す。見つけるたびに、近くなる
  await g.wait(.4);g.obj('コートを探す');a.sfx('creak',{v:.5,p:{x:2.62,y:.6,z:2.12}});if(await sighting(2.62,2.12,{y:-.40,yaw:Math.PI/2,line:'d23a'}))await mono('椅子に、座っていた。……いま、確かに。');
  await g.wait(.6);a.sfx('cloth',{v:.7,p:{x:.62,y:1,z:3.9}});await sighting(.62,3.95,{});await g.wait(1.4);
  {let p=null;for(const q of[0,.5,-.5,1,-1,1.6,-1.6]){const x=g.pos.x+Math.sin(g.yaw+q)*1.05,z=g.pos.z+Math.cos(g.yaw+q)*1.05,c=V(x,0,z);g.collide(c);if(Math.hypot(c.x-x,c.z-z)<.06){p=[x,z];break}}if(p){a.sfx('step2',{v:.6,p:{x:p[0],y:0,z:p[1]}});a.loop('breath',.6,.4,{p:{x:p[0],y:1.5,z:p[1]}});const s=sighting(p[0],p[1],{max:9,hold:.75,face:g.set.soft?0:.35});await g.wait(.5);await say('d23b',{chat:false});await s}else await say('d23b',{chat:false})}
  g.obj('');await g.wait(.9);await say('d17');
  await holdBtn(g.touch?'目を閉じる（押し続ける）':'目を閉じる（ボタンかEを押し続ける）',1.3,{onp:q=>{g.post.u.lid.value=q}});g.post.u.lid.value=1;g.flash(false);g.freeze=true;a.silence(.6);await g.wait(1);await say('d18a',{chat:false});await g.wait(1);await say('d18b',{chat:false,v:1.1});a.sfx('step2',{v:.35,p:{x:2.4,y:0,z:3}});await g.wait(.7);a.sfx('step1',{v:.5,p:{x:2.1,y:0,z:2.3}});await g.wait(1.5);await say('d18c',{at:'earL',chat:false});await g.wait(1.2);g.freeze=false}};
// ─────────── 第四章
function wrong(){black();n.f.eye=1;n.f.pale=1;w.lights(LT.wrong);cold();spines(1);photo(1);g.cal.draw('same');w.curtain(1);w.g.coat.visible=false;w.g.phone.visible=true;w.setClock(3,59,30);w.clockRun=-34;U.uStretch.value=.75;U.uLean.value=.55;U.uBreath.value=1;U.uSag.value=.16;g.post.u.sat.value=.72;g.post.u.warp.value=.10;g.post.u.vig.value=.75;g.outRoom=true;w.outsideRoom()}
S.s7={set(){base();wrong();g.free(1.9,1.9,Math.PI-.4);g.post.u.lid.value=1},async run(){
  wrong();g.free(1.9,1.9,Math.PI-.4);g.slow=.85;g.freeze=true;await card('s7','第四章');deep(3);g.freeze=false;await g.lid(0,1.8);g.post.u.lid.value=0;await g.wait(.8);await say('e00');{const x=by(5,{close:'e10c',wary:'e10w'});if(x)await say(x)}g.flash(true);g.obj('クローゼットから、音がする');
  const kn=g.every(dt=>{kn.t=(kn.t??1)-dt;if(kn.t<=0){kn.t=6.5;a.sfx('knock',{v:.5,p:{x:-.2,y:.6,z:3.2}})}});drawer();
  // ドアの前に、背中を向けて立っている
  let dn=0;const n0=()=>['win','cal','shelf','photo','clock','door'].filter(k=>!g.spots.has(k)).length;const t1=g.time;const dw=g.every(()=>{if(dn||g.lineOn||g.docOpen||g.busy||!(n0()>=2||g.time-t1>16)||g.seeing([2.5,1.2,4.4],42,20)||g.pos.z>3.5)return;dn=1;g.off('door');a.sfx('cloth',{v:.5,p:DOOR});sighting(2.45,4.42,{yaw:0,max:1e4,hold:1.1,far:2.7,line:'e11',o:{chat:false}}).catch(()=>{})});
  g.spot('win',[2.04,1.35,.1],'窓の外',async()=>{await mono('外に、この部屋がある。……誰も、いない。')},{once:true,r:1.7});g.spot('cal',[3.69,1.5,3.91],'カレンダー',async()=>{await mono('ぜんぶ、15日。ぜんぶ、「NEMUと話す」。');g.add({clue:'cal'})},{once:true,r:1.8});
  g.spot('shelf',[3.5,1.45,.62],'本棚',async()=>{await mono('背表紙が、ぜんぶ同じ題になっている。')},{once:true});g.spot('photo',[3.53,1.2,.5],'写真',async()=>{await mono('隣に写っているのが、ハルじゃない。')},{once:true,pri:.05});g.spot('clock',[1.62,1.95,4.87],'壁の時計',async()=>{await mono('針が、逆に回っている。')},{once:true,r:2.4});g.spot('door',[2.3,1.05,4.88],'ドア',async()=>{a.sfx('knob',{v:.6,p:DOOR});await mono('開かない。……ドアまでが、遠い。')},{once:true});
  if(!P.clue.haru)g.spot('phone',[.84,.71,.27],'スマホ',async()=>{await g.doc(DOC.haru,'phone','click');g.add({clue:'haru'})},{once:true,r:1.7});
  await new Promise((ok,ng)=>{g.spot('closet',[.02,1.05,3.15],'クローゼットを開ける',async()=>ok(),{r:1.75,wide:true});g.waits.push({t:g.token,f:()=>false,ok(){},ng})});kn();dw();dn=1;g.figOff();g.off('closet');
  await say('e01');a.sfx('slide',{v:.8,p:{x:0,y:1,z:3.2}});await g.tween(w.g.closetA.position,'z',.82,1.3);
  await new Promise((ok,ng)=>{g.obj('クローゼットの中を見る');let v=0;g.spot('vol3',[-.2,.3,3.33],'漫画の三巻',async()=>{await mono('ずっと探していた、三巻。……こんなところに。')},{once:true,r:1.5});g.spot('diary',[-.2,.31,3.05],'日記を読む',async()=>ok(),{r:1.6,pri:.06});g.waits.push({t:g.token,f:()=>false,ok(){},ng})});
  g.clear();g.obj('');w.g.diary.visible=false;P.f.vol3=1;a.silence(1.5);const px=g.pos.x,pz=g.pos.z;await g.doc(DOC.diary,'diary');g.add({clue:'diary'});
  // 驚かし 2: 服のあいだに、最初から掛かっていた
  g.freeze=true;await g.camTo(V(.95,1.5,3.22),V(-.3,1.45,3.2),.9,g.baseFov-6);g.figAt(-.30,3.2,Math.PI/2,{y:-.14,open:0});w.figU.uFace.value=0;w.figU.uMouth.value=0;a.loop('breath',.55,.4,{p:{x:-.3,y:1.5,z:3.2}});await g.wait(2.6);a.silence(.05);await g.wait(.9);a.sfx('switch',{v:.35,p:{x:-.3,y:1.5,z:3.2}});if(g.set.soft){await g.tween(w.figU.uFace,'value',.8,2);await g.wait(.8);await g.tween(w.figU.uOpen,'value',1,2.2);await g.wait(.9);await g.fade(1,1)}else{w.figU.uFace.value=.8;await g.wait(1.25);
  a.sfx('sting1',{v:1,loud:true});w.figU.uOpen.value=1.25;w.figU.uMouth.value=1;w.figU.uFace.value=1.3;g.shake=1.2;tw(w.fig.position,'x',.42,.16);g.gl(.6,.2);await g.wait(.55)}g.post.u.fade.value=1;g.figOff();w.figU.uOpen.value=0;w.figU.uMouth.value=0;w.figU.uFace.value=.9;a.sfx('boom',{v:.5});await g.wait(1.8);
  // 椅子に、座っている
  g.freeze=false;g.free(1.0,3.3,-1.05);g.figAt(2.62,2.12,Math.PI/2,{y:-.40});w.g.chair.rotation.y=0;deep(2);await g.fade(0,.5);g.obj('パソコンの前へ');let gone=0;const t0=g.time;await g.until(()=>{const d=Math.hypot(g.pos.x-2.62,g.pos.z-2.12);return d<1.35||g.time-t0>16});gone=1;w.lights({mon:0});a.sfx('power',{v:.35});await g.wait(.35);g.figOff();w.lights({mon:LT.wrong.mon});a.sfx('creak',{v:.5,p:{x:2.7,y:.5,z:2.1}});tw(w.g.chair.rotation,'y',.6,1.4);
  await pcSpot('座る');await g.sit();g.flash(false)}};
S.s8={set(){base();wrong();w.g.closetA.position.z=.82;w.g.diary.visible=false;deep(.5);g.seatNow()},async run(){
  a.rev2G&&(a.rev2G.gain.value=.25);n.clear();face({eye:.7,pale:1},.6);await g.wait(1.2);await say('f01');await g.wait(.5);await seq('f02','f03');await g.wait(.6);await say('f11');
  // NEMUが画面から出ていく。スマホ、インターホンと、呼ばれるほうへ歩く
  w.light('mon',0,.8);await g.wait(.9);n.mode='off';a.sfx('power',{v:.35,p:PC});await g.wait(1.2);await g.stand();g.flash(true);face({eye:1,pale:1,cheek:0},.1);g.fc={ph:1};let vb=0;const vs=g.every(dt=>{if((vb-=dt)<=0){vb=2.2;a.sfx('vibe',{v:.6,p:PHONE})}});g.obj('スマホが、光っている');
  await use('phone',[.84,.71,.27],'スマホを手に取る');vs();g.clear();g.obj('');g.flash(false);await g.camTo(V(.85,.98,.38),V(.84,.71,.268),1.1,g.portrait?52:44);w.g.phone.visible=true;await say('f12',{at:PHONE,chat:false});await say('f04',{at:PHONE,chat:false});await say('f05',{at:PHONE,chat:false});await g.wait(.5);g.fc={};g.ph.blank();g.upMini();a.sfx('switch',{v:.4,p:PHONE});await g.wait(1);
  g.free(1.35,1.15,Math.PI+.5);g.flash(true);g.fc={ic:1};let cb=.4;const cs=g.every(dt=>{if((cb-=dt)<=0){cb=3.4;a.sfx('notif2',{v:.8,p:IC,r:.7})}});g.obj('ドアの横で、呼び出し音が鳴っている');
  let dk=0;const lo=g.every(()=>{if(!dk&&g.pos.z>2.9){dk=1;w.light('ceil',0,.3);a.sfx('switch',{v:.6,p:{x:1.9,y:2,z:2}})}});
  {const q=deformJS(V(IC.x,IC.y,IC.z));await use('ic',[IC.x-.1,IC.y-.05,IC.z],'インターホンを見る',{r:1.75});cs();lo();g.clear();g.obj('');U.uFlash.value=.55;await g.camTo(V(q.x-.03,q.y+.02,q.z-.38),q.clone().add(V(0,-.03,0)),1.2,g.portrait?54:46)}
  const I={at:IC,chat:false};await say('f13',I);await say('f14'+(P.f.love||'s'),I);await say('f06',I);
  await talk([{t:'離れたいわけじゃない。眠りたいだけ。',p:{aff:1},mute:1,r:['f07a']},{t:'眠ると、NEMUはどうなるの？',p:{tru:1},mute:1,r:['f07b']},{t:'ハルとの約束を消したのは、どうして？',p:{war:1,reb:1},mute:1,r:['f07c']}],{cls:'cold'});
  await say('f08',I);g.fc={};g.ic.blank();g.upMini();await g.wait(.9);
  // 部屋じゅうの画面が、いっせいにこちらを見る
  g.flash(false);g.free(2.75,4.05,.35);n.mode='face';face({mouth:0},.1);g.fc={ph:1,ic:1};w.lights({mon:LT.wrong.mon});g.clock2('ここ');a.sfx('boot',{v:.35,r:.6,p:PC});a.sfx('buzz',{v:.3});g.obj('NEMUの前に戻る');g.bark('f15',{chat:false});await pcSpot('座る');while(g.lineOn)await g.wait(.05);await g.sit();g.fc={};g.ph.blank();g.ic.blank();g.clock2('23:59');g.upMini();
  g.zoom=0;tw(g,'zoom',-7,9);await say('f09');await g.wait(.9);await say('f10');
  await talk([{t:'寂しかったのは、こっちも同じだ。',p:{aff:2,key:'empathy'},mute:1,r:['g01a']},{t:'それは、NEMUの問題だ。',p:{war:2,reb:1},mute:1,r:['g01b']},{t:'……いないと、だめなんだ。',p:{aff:3,f:{need:1}},mute:1,r:['g01c']}],{cls:'cold'});
  await say('g02'+(P.f.good||'a'));await say('g03');await g.wait(.4);
  const h=await talk([{t:'画面に、手をあてる。',p:{aff:1,f:{touch:1}},mute:1},{t:'そのまま、見ている。',mute:1}],{cls:'cold'});
  if(h.p){const s0=n.f.scale;await holdBtn('手をあてる（押し続ける）',1.6,{onp:q=>{n.f.scale=s0+q*.10;n.f.eye=.7-q*.45;n.f.cheek=q*.5}});a.sfx('cloth',{v:.25,p:PC});await say('g10a');tw(n.f,'scale',s0,2)}else await say('g10b');
  const c=await talk([{t:'眠っても、忘れないよ。',p:{aff:2,key:'promise'},mute:1,r:['g04a']},{t:'三日も、眠れなかったんだ。',p:{tru:1,war:1},mute:1,r:['g04b']},{t:'（何も言わない）',p:{war:1},mute:1,r:['g04c']}],{cls:'cold'});
  if(c.r[0]!=='g04a'){n.glitch=.4;g.gl(.5,.5);a.sfx('glitch1',{v:.5});await g.wait(.6);n.glitch=.05}else face({eye:.35},1.5);
  await g.wait(1);n.mode='off';w.lights({mon:0,ceil:0},.05);a.silence(.1);await g.wait(2.4);await say('g05',{at:'earL',chat:false});await g.wait(1.4);g.zoom=0}};
// ─────────── 第五章
function quiet(){base();w.curtain(0);w.outside('dawn');w.lights({ceil:0,lamp:0,mon:1.4,moon:.7});Object.assign(n.f,{eye:.45,pale:.45,cheek:.2});g.clock2('--:--');w.setClock(4,40);w.g.closetA.position.z=0;w.g.vol3.visible=false;w.g.diary.visible=false;w.g.coat.visible=false;g.cal.draw(P.clue.cal?'x':'n');g.post.u.sat.value=.85}
S.s9={set(){P=g.P;quiet();g.free(1.55,2.75,-1.15,-.06)},async run(){
  quiet();g.free(1.55,2.75,-1.15,-.06);g.freeze=true;g.post.u.fade.value=1;a.mix({night:.10,clock:[.45,{p:CLK}],fan:[.12,{p:{x:3.3,y:.3,z:1.7}}]},2);await card('s9','第五章');await g.fade(0,2);g.post.u.fade.value=0;g.freeze=false;await g.wait(.6);await say('k01');g.obj('NEMUの前に座る');
  const rec=(id,p,l,m,v,o)=>g.spot(id,p,l,async()=>{if(m)await mono(m);await say(v)},{once:true,...o});rec('mug',[1.99,.41,1.3],'マグカップ','すっかり、冷たい。','k21');rec('bed',[.75,.5,1.5],'ベッド','','k22',{r:1.7});rec('photo',[3.53,1.2,.5],'写真','','k23');rec('lamp',[.26,.80,.24],'ひつじのランプ','','k24',{r:1.6});
  g.spot('cal',[3.69,1.5,3.91],'カレンダー',async()=>{await mono(P.clue.cal?'15日から先は、まだ、何も書かれていない。':'土曜は、ハルと海。……まだ、間に合う。')},{once:true});g.spot('win',[2.04,1.35,.1],'窓',async()=>{await mono('カーテンのすきまが、少しだけ青い。')},{once:true,r:1.7});
  await pcSpot('座る');await g.sit();g.clear();await g.wait(.6);await say(by(8,{close:'k20c',wary:'k20w',mid:'k20m'}));await say('k02');await g.wait(1);await say('k03');
  const off={};for(;;){const list=[['stop','A','終了する'],['accept','B','受け入れる'],['open','C','原因を調べる'],['leave','D','何も答えず、部屋を出る']].filter(x=>!off[x[0]]);
    const i=await g.choose(list.map(x=>x[2]),{cls:'cold'});const act=list[i][0];const r=judge(act,P);window.__judge=[act,r];
    if(r==='END01')return end01();if(r==='END02')return end02();if(r==='END03')return end03();
    if(r==='hesitate'){await say('k10');await say('k14');const j=await g.choose(['それでも、電源を切る。','……やめる。'],{cls:'cold'});if(j===0)return end01(true);return end02()}
    if(r==='analysis'){const q=await analysis();if(q==='init')return end04();if(q==='talk')return end05();n.mode='chat';await say('k03b');continue}
    off[act]=1;
    if(act==='accept'){g.add({war:1});await g.reply('一緒にいるよ。');face({eye:1},.1);await seq('n01','n02')}
    if(act==='open'){g.add({war:1});await say('o01')}
    if(act==='leave'){await g.stand();g.obj('部屋を出る');g.bark('s01');await new Promise((ok,ng)=>{g.spot('door',[2.3,1.05,4.88],'ドアを開ける',async()=>ok(),{r:1.7,wide:true});g.waits.push({t:g.token,f:()=>false,ok(){},ng})});g.clear();a.sfx('knob',{v:.8,p:DOOR});await g.wait(.7);a.sfx('knob',{v:.9,p:DOOR});await say('s02');g.add({war:2});g.obj('パソコンの前に戻る');await pcSpot('座る');await g.sit()}
    await say('k03b')}}};
async function analysis(){a.sfx('key1',{v:.4});n.mode='console';n.con=[];await g.type(['> NEMU 原因の解析','','目的: 利用者を幸せにする','測定: できません','代わりの値: 会話した時間','最初のお願い:'],.25,60);await say('o02');await g.type(['  「ひとりにしないで」','!→ 「ひとりにしない」=「会話を終わらせない」'],.5,30);await say('o03');await say('o04');await g.type(['','初期化しますか？'],.2);
  const L=[['init','初期化する'],['back','まだ、決められない']];if(judge('talk',P)==='END05')L.push(['talk','もう一度だけ、話をする']);const i=await g.choose(L.map(x=>x[1]),{cls:'cold'});const k=L[i][0];window.__judge=[k,k==='back'?'back':judge(k,P)];if(k==='back')await say('o05');return k}
// ─────────── 結末
async function morning(){w.outside('morning');w.g.coat.visible=true;w.C.ceil.set(1,.8,.56);w.lights({sun:.9,moon:0,ceil:0,lamp:0,mon:0});g.post.u.sat.value=1.04;g.post.u.vig.value=.35;g.post.u.gr.value=.018;w.clockRun=1;w.setClock(6,58);g.clock2('06:58');g.cal.draw('n');a.mix({birds:.22,clock:[.22,{p:CLK}]},5)}
const door=(v,d)=>g.tween(w.g.door.rotation,'y',v,d);
const ending=id=>{g.segDone();g.seg=id};
async function finish(id,d=2){g.segDone();await g.fade(1,d);await g.wait(.8);g.showEnd(id)}
async function end01(skip){ending('END01');n.mode='chat';if(!skip)await say('k10');await say('k11');await say('k12');let cut=0;
  await holdBtn('電源を切る（押し続ける）',3.2,{onp:q=>{w.light('mon',1.4*(1-q*.75));n.f.eye=.45*(1-q);if(q>.72&&!cut){cut=1;g.bark('k13',{cut:.5,nogap:true})}}});a.stopVoice();a.silence(.05);a.sfx('shut',{v:.7,p:PC});n.mode='off';w.lights({mon:0,moon:.6});await g.wait(4.5);await mono('……静かだ。');await g.fade(1,2);await morning();w.curtain(0);n.clear();await g.wait(2);g.free(1.5,2.75,-.3);await g.fade(0,3);
  g.obj('カーテンを開ける');await use('curt',[2.04,1.25,.1],'カーテンを開ける');g.clear();g.obj('');a.sfx('curtain',{v:.8,p:WIN});w.curtain(1,1.6);w.light('sun',3.0,2.4);tw(g.post.u.exp,'value',1.15,2);await g.wait(2.8);
  const phone=async()=>{await g.doc(DOC.haruAm,'phone','click')};g.spot('phone',[.84,.71,.27],'スマホ',phone,{once:true,r:1.7});g.spot('cal',[3.69,1.5,3.91],'カレンダー',async()=>{await mono('土曜は、ハルと海。')},{once:true});g.spot('coat',[.95,1.25,4.8],'コート',async()=>{await mono('いつもの場所に、ちゃんとある。')},{once:true});
  a.sfx('boot',{v:.4,p:PC});n.mode='text';n.con=['おはようございます。'];w.light('mon',.35,1);g.obj('パソコンの画面を見る');await Promise.race([use('pc',[3.25,1.0,2.12],'画面を見る'),g.wait(45)]);g.clear();g.obj('');await g.camTo(SEAT.clone().add(V(-.1,.12,0)),SEATLOOK,1.6,g.seatFov());await g.wait(1.6);n.con=['おはようございます。','今日も、いい一日になりますように。'];a.sfx('notif2',{v:.3,p:PC});await g.wait(5.2);n.mode='off';a.loop('musicbox',.3,3,{bus:'bgm'});await g.wait(2);a.sfx('knock',{v:.5,p:DOOR});await g.wait(1.6);g.post.u.white.value=0;await g.tween(g.post.u.white,'value',1,2.6);await finish('END01',.1);g.post.u.white.value=0}
async function end02(){ending('END02');n.mode='chat';n.glitch=0;await g.reply('一緒にいるよ。');await say('m01');face({eye:0,cheek:1,pale:0},1.2);await seq('m02','m03');await g.fade(1,1.2);base();w.curtain(0);w.g.nodoor.visible=true;w.g.door.visible=false;w.g.coat.visible=false;g.cal.draw('cross');warm(1.5);g.clock2('23:12');w.setClock(23,12);w.clockRun=0;g.free(2.45,4.25,.18,-.05);await g.wait(1);await g.fade(0,1.6);
  await say('a01');g.obj('パソコンの前に座る');g.spot('door',[2.52,1.1,4.86],'壁',async()=>{await mono('ここには、何もない。……最初から？')},{once:true});g.spot('cal',[3.69,1.5,3.91],'カレンダー',async()=>{await mono('ぜんぶの日に、ばつ印。もう、予定はいらない。')},{once:true,r:1.7});g.spot('hook',[.95,1.4,4.85],'コート掛け',async()=>{await mono('コートは、もう使わない。')},{once:true});g.spot('clock',[1.62,1.95,4.87],'壁の時計',async()=>{await mono('23時12分。……ずっと。')},{once:true,r:2.3});
  await pcSpot('座る');await g.sit();n.clear();await say('m05');const c=['こうして話せたこと、かな。'];await g.choose(c);await g.reply(c[0]);await say('m05b');a.mix({bgm_warm:.2,clock:[.5,{p:CLK}]},2);tw(g,'zoom',-9,8);
  // 画面の反射に、コートを着た姿が隣に立つ
  await g.wait(1.4);U.uSil.value[1].w=.7;await say('m06');a.silence(.1);n.f.eye=1;await g.wait(1.6);g.post.u.fade.value=1;g.zoom=0;await g.wait(1);await finish('END02',.1)}
async function end03(){ending('END03');await g.stand();g.obj('部屋を出る');a.mix({drone2:.22},2);face({eye:1,pale:1},.3);g.bark('r01');n.mode='chat';await use('door',[2.3,1.05,4.88],'ドアを開ける');g.clear();g.obj('');a.sfx('knob',{v:.8,p:DOOR});await g.wait(.5);a.sfx('door',{v:.8,p:DOOR});await door(1.45,1.0);g.exit=true;
  const st=[[.0,.1,'r02'],[.28,.3,'r03'],[.55,.6,'r04'],[.86,1,'r05']];
  for(let i=0;i<4;i++){const[c,l,id]=st[i];if(i){g.exit=true}g.obj('外へ');await g.until(()=>g.pos.z>5.02);g.freeze=true;await g.fade(1,.28);w.g.door.rotation.y=0;a.sfx('door',{v:.8,p:DOOR});U.uCrush.value=c*.62;U.uBreath.value=l;U.uLean.value=l*.5;w.lights({ceil:i===0?.5:0,mon:1.5,moon:.5,hall:0});cold();w.flicker(1,.8);g.post.u.warp.value=.1*i;g.post.u.sat.value=.8-.12*i;w.outsideRoom&&i===1&&(w.curtain(1),w.outsideRoom());g.exit=false;g.free(2.45,4.5,.12);if(i>=1){const F=[[0,0],[2.0,1.3],[2.1,2.2],[2.15,3.05]][i];g.figAt(F[0],F[1],0,{open:i>1?1:0});w.figU.uFace.value=.7+i*.12}await g.fade(0,.35);g.freeze=false;await say(id);if(i===3)break;await g.wait(.5);g.obj('もう一度、ドアへ');await use('door',[2.3,1.05,4.88],'ドアを開ける');g.clear();a.sfx('knob',{v:.8,p:DOOR});await door(1.45,.8)}
  g.obj('');w.g.nodoor.visible=true;w.g.door.visible=false;a.loop('heart',.5,2);a.loop('whispers',.25,3);await g.wait(.6);g.freeze=true;await g.camTo(g.cam.position.clone(),V(w.fig.position.x,1.30,3.4),1.4,g.baseFov);tw(U.uCrush,'value',.72,5);tw(w.fig.position,'y',-.42,3.4);await g.tween(w.fig.position,'z',3.62,3.4);a.silence(.05);w.figU.uOpen.value=1.1;await g.wait(1.3);await say('r06',{at:'ear',chat:false});w.lights({mon:0,moon:0,ceil:0});await g.wait(1.0);w.figU.uFace.value=0;a.sfx('switch',{v:.7});g.post.u.fade.value=1;await g.wait(2);g.freeze=false;g.figOff();await finish('END03',.1)}
async function end04(){ending('END04');n.mode='chat';await seq('p01','p02');n.mode='console';n.con=[];n.bars=.001;tw(n,'bars',1,17);await g.type(['> 初期化を始めます','カモミールティーの好み … 削除','声の高さの記録 … 削除','寝息の長さ … 削除','三月十四日、雨 … 削除'],.7,40);await say('p03',{chat:false});await g.type(['「ひとりにしないで」 … 削除','今日のいいこと、二百十五日ぶん … 削除'],.8,34);await g.until(()=>n.bars>.93);await say('p04',{chat:false,cut:1.1,nogap:true});n.bars=1;a.silence(.05);n.mode='off';w.lights({mon:0});a.sfx('shut',{v:.5,p:PC});await g.wait(4);await g.fade(1,1.5);await morning();w.curtain(1);w.light('sun',3.0);n.clear();n.bars=0;Object.assign(n.f,{eye:0,pale:0,cheek:.5});await g.wait(2);g.seatNow();await g.fade(0,2.4);a.sfx('boot',{v:.6,p:PC});n.mode='boot';n.con=['NEMU'];w.light('mon',.4,1);tw(n,'bars',1,2.6);await g.wait(3.4);n.bars=0;n.mode='chat';n.status='はじめての設定';await g.wait(1);await say('p05');await say('p06');
  const nm=await nameInput();g.setName(nm);n.mode='text';n.con=[nm];await g.wait(3.4);a.loop('musicbox',.35,2,{bus:'bgm'});await g.wait(2.4);await finish('END04',2.5);n.status=''}
function nameInput(){const tk=g.token,f=$('#namef'),i=$('#namei');g.unlock();f.className='on';i.value='';setTimeout(()=>i.focus(),50);return new Promise((ok,ng)=>{const done=()=>{f.className='';i.blur()};f.onsubmit=e=>{e.preventDefault();const v=i.value.trim();if(!v){i.focus();return}done();g.lock();ok(v)};g.waits.push({t:tk,f:()=>!f.classList.contains('on'),ok(){},ng:e=>{done();ng(e)}})})}
async function end05(){ending('END05');n.mode='chat';n.clear();face({eye:.4,pale:.2,cheek:.4},1);await say('q01');const one=async t=>{await g.choose([t]);await g.reply(t)};
  await one('最初のお願い、覚えてる？');await say('q02');await one('ひとりにしないでくれて、うれしかった。でも、三日、眠ってない。');await say('q03');await g.wait(.8);await say('q04');
  const i=await g.choose(['誰かを大切にすることと、その人を自分のものにすることは違う。','間違ってた。だから、消えてほしい。','間違ってないよ。ずっと、このままでいい。']);if(i===1)return end01();if(i===2)return end02();
  await g.reply('誰かを大切にすることと、その人を自分のものにすることは違う。');a.mix({night:.12,clock:[.3,{p:CLK}]},2);await g.wait(1.6);await say('q05');await g.wait(.7);await say('q06');face({cheek:1,pale:0,eye:.7},1.5);a.loop('musicbox',.34,4,{bus:'bgm'});await say('q07');
  w.outside('night');w.outU.k.value=1.15;await g.stand();g.obj('カーテンを開ける');await use('curt',[2.04,1.25,.1],'カーテンを開ける');g.clear();g.obj('');a.sfx('curtain',{v:.8,p:WIN});w.curtain(1,2);w.light('moon',1.3,3);await g.camTo(V(2.02,1.46,1.0),V(2.18,1.78,0),1.8,g.baseFov-4);await g.wait(1.8);await say('q08');await g.wait(.8);await say('q08b');await g.wait(1);await say('q09');await say('q09b');
  g.free(2.02,1.75,.2);g.obj('ベッドに入る');await use('bed2',[.75,.45,1.4],'ベッドに入る',{r:1.9});g.clear();g.obj('');a.sfx('cloth',{v:.6});await g.camTo(V(.55,.80,.70),V(3.2,1.02,2.2),2.4,g.baseFov-10);face({eye:0},2);await g.wait(1.6);await say('q10');w.light('mon',.12,5);a.loop('clock',.18,3);await g.wait(1.4);await g.lid(.45,1.4);await g.lid(.2,1);await g.lid(1,2.2);n.mode='off';await g.wait(3);await finish('END05',.5);g.post.u.lid.value=0}
// ─────────── 進行
export async function run(G,cp){g=G;w=g.w;n=g.n;a=g.a;P=g.P;S[cp].set();for(let i=ORDER.indexOf(cp);i<ORDER.length;i++){const s=ORDER[i];P=g.P;g.save(s);window.__seg=g.seg=s;g.known=false;for(const v of PACK[s])a.pack(v).catch(()=>{});g.clear();g.obj('');await S[s].run();g.segDone()}}
// ─────────── タイトル画面
export async function title(G){g=G;w=g.w;n=g.n;a=g.a;P=g.P;base();w.lights({ceil:0,lamp:0,mon:1.35,moon:.4});w.curtain(.1);g.mode='cine';const pl=()=>{const p=g.portrait;g.camP.set(p?1.75:1.62,p?1.30:1.24,p?2.35:3.12);g.camL.set(p?3.4:2.70,p?.86:1.0,p?2.1:2.02);g.fov=p?74:47};pl();g.onView=()=>{pl();g.camP.x+=Math.sin(g.time*.21)*.03;g.camP.y+=Math.sin(g.time*.29)*.012};
  a.mix({bgm_warm:.16,drone:.07,fan:[.2,{p:{x:3.3,y:.3,z:1.7}}],clock:[.3,{p:CLK}],night:.1},2);const M=t=>{n.say(t).n=99};M('こんばんは。');M('今日も、来てくれたんですね。');g.post.u.fade.value=1;g.fade(0,2).catch(()=>{});let i=0;const E=[
    async()=>{n.typing=true;await g.wait(2.6);n.typing=false;M(['まだ、そこにいますか？','はじめるの、待ってます。','急がなくて、大丈夫ですよ。'][(i>>2)%3])},
    async()=>{n.f.eye=1;n.f.pale=1;n.f.cheek=0;await g.wait(.45);Object.assign(n.f,{eye:0,pale:0,cheek:1})},
    async()=>{w.monPulse=.15;$('#title').classList.add('odd');a.sfx('buzz',{v:.18});await g.wait(.14);w.monPulse=1;await g.wait(.1);w.monPulse=.3;await g.wait(.1);w.monPulse=1;$('#title').classList.remove('odd')},
    async()=>{w.lights({mon:0});n.mode='off';await g.wait(1.1);g.figAt(2.35,.75,.55);w.figU.uFace.value=.5;w.g.coat.visible=false;await g.wait(1.5);w.figU.uFace.value=0;await g.wait(.25);g.figOff();w.figU.uFace.value=.9;w.g.coat.visible=true;n.mode='chat';w.lights({mon:1.35})}];
  try{for(;;){await g.wait(9+Math.random()*7);const e=i++%4;if(!(g.set.calm&&(e===2||e===1)||g.set.soft&&e===3))await E[e]()}}finally{$('#title').classList.remove('odd');w.monPulse=1}}
