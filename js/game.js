import * as THREE from 'three';
import {World,U,deformJS,ROOM} from './world.js';
import {Nemu,Mini,Cal} from './screen.js';
import {Audio_} from './audio.js';
import {Post} from './post.js';
import {LINES} from './lines.js';
import {fresh} from './endings.js';
const $=s=>document.querySelector(s),V=(...a)=>new THREE.Vector3(...a);
export const PC=V(3.49,1.0,2.12),SEAT=V(2.60,1.17,2.12),SEATLOOK=V(3.5,1.00,2.12);
const BOX=[[-.1,-.2,1.05,2.36],[3.02,1.46,3.8,2.95],[3.36,0,3.8,1.0],[3.17,3.03,3.8,3.56],[1.57,.96,2.53,1.47],[.0,4.52,.5,5]];
const CIR=[[3.12,.28,.2],[3.1,3.12,.13]];
export class Abort extends Error{}
const ADDED=/^(b2[12]|c2|c3|d2|e1|f1[1-5]|g10|k2)/,FF=8;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('gnai_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('gnai_'+k,JSON.stringify(v))}catch{}}};
export class Game{
  constructor(){
    this.touch=matchMedia('(pointer:coarse)').matches||/[?&]touch/.test(location.search);
    this.set={bgm:.8,se:.9,voice:1,sens:1,q:this.touch?'mid':'high',soft:false,sub:true,...store.get('set',{})};this.set.calm??=this.set.soft;
    this.meta={ends:{},name:'',runs:0,...store.get('meta',{})};
    // 一度聞いた台詞・通り終えた章・章ごとの入り口の記録(早送りと章選択に使う)
    const sv=store.get('save',null),old=store.get('seen',null)===null&&this.meta.runs>0;     // 早送りが無かった頃の記録を引き継ぐ
    this.seen=new Set(old?Object.keys(LINES).filter(k=>!ADDED.test(k)):store.get('seen',[]));this.done=store.get('done',old?Object.fromEntries([1,2,3,4,5,6,7,8,9].map(i=>['s'+i,1])):{});this.chap=store.get('chap',sv?{[sv.cp]:sv.P}:{});this.ff=false;this.seg='';
    const r=this.r=new THREE.WebGLRenderer({canvas:$('#gl'),antialias:false,powerPreference:'high-performance'});r.outputColorSpace=THREE.LinearSRGBColorSpace;r.toneMapping=THREE.NoToneMapping;r.autoClear=false;
    this.w=new World(r);this.a=new Audio_();this.post=new Post(r);this.cam=this.w.camera;this.n=new Nemu();this.P=fresh();
    this.time=0;this.speed=1;this.paused=false;this.token=0;this.waits=[];this.spots=new Map();this.pos=V(2.3,0,4.2);this.yaw=0;this.pitch=0;this.vel=V();this.mode='cine';this.camP=V(1.6,1.35,3.3);this.camL=V(3.4,.95,2);this.fov=50;this.busy=0;this.keys={};this.joy={x:0,y:0};this.so={y:0,p:0,t:9};this.shake=0;this.bob=0;this.held=0;this.still=0;this.dur={};this.freeze=false;
    this.applySet();this.input();addEventListener('resize',()=>this.size());this.size();
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.playing&&!this.paused&&!this.dev)this.menu(true)});
  }
  // ── 読み込み
  async load(prog){const p=[0,0];const up=()=>prog(p[0]*.7+p[1]*.3);
    const fonts=Promise.all(['400 20px Maru','500 20px Maru','700 20px Maru','400 20px Mincho','400 20px Klee','400 20px Dot'].map(f=>document.fonts.load(f,'あNEMU')));
    await Promise.all([this.w.load('assets/',v=>{p[0]=v;up()},this.set.q!=='low'),this.a.fetchAll('assets/',v=>{p[1]=v;up()}),fonts]);this.dur=this.a.durs;
    const w=this.w;w.setScreen('screen',this.scrM=w.screenMat(this.n.c,1.15));this.mc=new Mini(256,116);w.setScreen('clockscr',this.mcM=w.screenMat(this.mc.c,.9));this.ph=new Mini(256,540);w.setScreen('phone',this.phM=w.screenMat(this.ph.c,.9));this.ic=new Mini(256,240);w.setScreen('intercomscr',this.icM=w.screenMat(this.ic.c,.7));
    this.cal=new Cal();const t=new THREE.CanvasTexture(this.cal.c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;this.cal.tex=t;w.mats.calendar.uniforms.map.value=t;this.ph.blank();this.ic.blank();this.upMini();this.clock2('23:12')}
  upMini(){this.mcM.map_.needsUpdate=this.phM.map_.needsUpdate=this.icM.map_.needsUpdate=true}
  clock2(t){this.n.time=t;this.mc.clock(t);this.mcM.map_.needsUpdate=true}      // NEMUにつながった時計すべて
  phoneScr(on,n=0){on?this.ph.phone(this.n.time,n):this.ph.blank();this.phM.map_.needsUpdate=true}
  // ── 設定
  applySet(){const s=this.set;for(const k of['bgm','se','voice'])this.a.setVol(k,s[k]);this.a.soft=s.soft;this.w.calm=this.n.calm=s.calm;this.post.ms=s.q==='high'?4:s.q==='mid'?2:0;this.post.bloom=s.q!=='low';store.set('set',s);document.body.classList.toggle('nosub',!s.sub)}
  size(){const w=innerWidth,h=innerHeight,q=this.set.q;const pr=this.forcePR||Math.min(devicePixelRatio||1,q==='high'?1.75:q==='mid'?1.35:.85)*(this.aq?this.aq.s:1);this.r.setPixelRatio(pr);this.r.setSize(w,h,false);this.post.size(Math.max(2,w*pr|0),Math.max(2,h*pr|0));this.cam.aspect=w/h;this.portrait=w<h*.9}
  // ── 入力
  input(){const cv=$('#gl');
    addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.target.type==='text')return;this.keys[e.code]=1;if(e.repeat)return;
      if(e.code==='KeyF'&&this.playing&&!this.paused){this.setFF(!this.ff);return}
      if(e.code==='Escape'){if(this.docOpen)this.docClose();else if(this.playing)this.menu(!this.paused)}
      else if(this.paused)return;else if(this.chooser&&/^Digit[1-4]$/.test(e.code))this.chooser(+e.code[5]-1);
      else if(['KeyE','Space','Enter'].includes(e.code)){if(e.target.tagName==='BUTTON'&&e.code!=='KeyE')return;e.preventDefault();this.hold=true;this.act()}});
    addEventListener('keyup',e=>{this.keys[e.code]=0;if(['KeyE','Space','Enter'].includes(e.code))this.hold=false});addEventListener('blur',()=>{this.keys={};this.hold=false});
    document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===cv;if(!l&&this.locked&&!this.unl&&this.playing&&!this.paused&&!this.docOpen&&!this.chooser)this.menu(true);this.locked=l;this.unl=false});
    document.addEventListener('pointerlockerror',()=>{this.nolock=true});
    addEventListener('mousemove',e=>{if(this.locked)this.look(e.movementX,e.movementY)});
    const T={};                                      // ドラッグ/タッチ
    cv.addEventListener('pointerdown',e=>{if(this.paused)return;const L=e.pointerType==='touch'&&e.clientX<innerWidth*.42&&this.mode==='free'&&!this.freeze;T[e.pointerId]={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),L};try{cv.setPointerCapture(e.pointerId)}catch{}
      if(L){const j=$('#joy');j.style.cssText=`display:block;left:${e.clientX}px;top:${e.clientY}px`;$('#joy i').style.transform=''}
      if(e.pointerType==='mouse'&&!this.locked)this.lock()});
    cv.addEventListener('pointermove',e=>{const p=T[e.pointerId];if(!p||this.locked)return;if(p.L){let dx=(e.clientX-p.sx)/52,dy=(e.clientY-p.sy)/52;const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}this.joy={x:dx,y:dy};$('#joy i').style.transform=`translate(${dx*34}px,${dy*34}px)`}else this.look((e.clientX-p.x)*(this.touch?1.9:1.2),(e.clientY-p.y)*(this.touch?1.9:1.2));p.x=e.clientX;p.y=e.clientY});
    const up=e=>{const p=T[e.pointerId];if(!p)return;delete T[e.pointerId];if(p.L){this.joy={x:0,y:0};$('#joy').style.display='none'}if(performance.now()-p.t<280&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<12&&e.type==='pointerup'){if(this.locked||this.touch||this.nolock||this.lineOn)this.act()}};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    $('#prompt').addEventListener('click',e=>{e.stopPropagation();this.act()});
    $('#sub').addEventListener('click',()=>this.act());$('#pausebtn').addEventListener('click',()=>this.menu(true));$('#ffbtn').addEventListener('click',e=>{e.currentTarget.blur();this.setFF(!this.ff);this.lock()});
  }
  lock(){if(this.touch||this.nolock||this.locked||!this.playing||this.chooser||this.docOpen||this.paused)return;try{const p=$('#gl').requestPointerLock();if(p&&p.catch)p.catch(()=>{this.nolock=true;$('#hint').textContent='ドラッグで視点を動かせます'})}catch{this.nolock=true}}
  unlock(){if(this.locked){this.unl=true;document.exitPointerLock()}}
  look(dx,dy){if(this.paused||this.freeze)return;const s=.0021*this.set.sens*(this.touch?1.25:1);if(this.mode==='free'){this.yaw-=dx*s;this.pitch=Math.max(-1.35,Math.min(1.3,this.pitch-dy*s))}else if(this.mode==='seat'){this.so.y=Math.max(-2.6,Math.min(2.6,this.so.y-dx*s));this.so.p=Math.max(-.7,Math.min(.7,this.so.p-dy*s));this.so.t=0}this.moved=(this.moved||0)+Math.abs(dx)+Math.abs(dy)}
  act(){if(this.paused)return;if(this.docOpen){return}if(this.lineOn&&this.time-this.lineT>.35){this.skip=true;return}if(this.target&&!this.busy&&!this.freeze)this.use(this.target)}
  async use(s){const tk=this.token;this.busy++;$('#prompt').classList.remove('on');try{if(s.once)this.spots.delete(s.id);await s.fn(s)}catch(e){if(!(e instanceof Abort))this.fail(e)}finally{if(tk===this.token)this.busy=Math.max(0,this.busy-1)}}
  fail(e){console.error(e);window.__err=(window.__err||[]).concat(String(e&&e.stack||e))}
  // ── 進行用の道具
  chk(t){if(t!==this.token)throw new Abort()}
  heard(k){if(!this.seen.has(k)){this.seen.add(k);store.set('seen',[...this.seen])}}
  segDone(){if(this.seg&&!this.done[this.seg]){this.done[this.seg]=1;store.set('done',this.done)}}
  // いまの時間の速さ。まだ聞いていない台詞・選択・自分で歩く場面では必ず等速に戻る
  rate(){if(!this.ff||!this.playing||this.chooser||this.holding||this.docOpen||this.nameOpen)return 1;if(this.mode==='free'&&!this.freeze)return 1;if(this.lineOn)return this.known?FF:1;return this.done[this.seg]?FF:1}
  get canFF(){return this.playing&&(!!this.done[this.seg]||!!this.known)}
  setFF(v){v=!!v&&this.canFF;if(v===this.ff)return;this.ff=v;this.a.duck=v?.3:1;if(this.lineOn&&v&&this.known)this.a.stopVoice()}
  wait(s){const t=this.token;return new Promise((ok,ng)=>this.waits.push({t,at:this.time+s,ok,ng}))}
  until(f){const t=this.token;return new Promise((ok,ng)=>this.waits.push({t,f,ok,ng}))}
  every(f){const t=this.token;const o={t,ev:f};this.waits.push(o);return()=>{o.off=true}}
  spot(id,p,label,fn,o={}){this.spots.set(id,{id,p:V(...p),label,fn,r:1.55,...o})}
  off(...ids){ids.forEach(i=>this.spots.delete(i))}
  clear(){this.spots.clear()}
  seeing(p,deg=22,dist=9){const q=deformJS(V(...p));const d=q.sub(this.cam.position);const l=d.length();return l<dist&&d.normalize().dot(this.cam.getWorldDirection(V()))>Math.cos(deg*Math.PI/180)}
  add(o){for(const k of['aff','war','tru','reb'])if(o[k])this.P[k]=Math.max(0,this.P[k]+o[k]);if(o.f)Object.assign(this.P.f,o.f);if(o.key)this.P.key[o.key]=1;if(o.clue&&!this.P.clue[o.clue]){this.P.clue[o.clue]=1;this.P.tru++}}
  obj(t){const e=$('#obj');if(!t){e.classList.remove('on');this.objT='';return}if(t===this.objT)return;this.objT=t;e.classList.remove('on');setTimeout(()=>{if(this.objT===t){e.textContent=t;e.classList.add('on')}},300)}
  hint(t,s=6){const e=$('#hint');e.textContent=t;e.classList.add('on');const k=this.hk=(this.hk||0)+1;this.wait(s).then(()=>{if(k===this.hk)e.classList.remove('on')},()=>{})}
  showSub(t,cls=''){const e=$('#sub');e.className='on '+cls;e.textContent=t}
  hideSub(){$('#sub').className=''}
  // NEMU(とハル)の台詞。声・モニター・字幕を同時に進める
  async say(id,o={}){const t=this.token;while(this.lineOn){await this.wait(.05)}this.chk(t);const L=LINES[id],d=o.dur||this.dur[id]||L.t.length*.16;this.lineOn=id;this.lineT=this.time;this.skip=false;this.known=this.seen.has(id);
    const haru=L.w==='haru';const chat=o.chat??(!haru&&L.fx!=='near'&&L.fx!=='tel');let m=null;if(chat&&this.n.mode==='chat'){this.n.typing=true;await this.wait(o.fast?.05:.35);this.n.typing=false;m=this.n.say(o.text||L.t)}
    const where=o.at||(L.fx==='near'?'ear':L.fx==='tel'||L.fx==='telgl'?'in':PC);if(this.speed===1&&this.a.ctx&&!(this.ff&&this.known))await Promise.race([this.a.voice(id,where,{wet:o.wet||0,v:o.v||1}),this.wait(2.5)]);this.chk(t);
    this.showSub(o.text||L.t,haru?'haru':L.fx==='near'?'near':'nemu');this.lineT=this.time;const t0=this.time;const n=L.t.length;
    try{await this.until(()=>{const q=(this.time-t0)/(d*.93);if(m)m.n=q*n;return this.skip||this.time-t0>=(o.cut||d)||this.ff&&this.known&&this.mode==='free'&&!this.freeze&&this.time-t0>.7})}finally{if(t===this.token){this.heard(id);if(m)m.n=1e3;if(this.skip||o.cut||this.ff)this.a.stopVoice();this.lineOn=null;this.skip=false;this.hideSub()}}
    if(!o.nogap)await this.wait(o.gap??.38)}
  bark(id,o={}){if(this.lineOn)return;this.say(id,o).catch(e=>{if(!(e instanceof Abort))this.fail(e)})}
  // 主人公の心の声
  async mono(t,s){const tk=this.token;while(this.lineOn)await this.wait(.05);this.chk(tk);this.lineOn='mono';this.lineT=this.time;this.skip=false;const mk='m'+t.slice(0,16);this.known=this.seen.has(mk);this.showSub(t,'mono');const t0=this.time,d=s||1.3+t.length*.085;await this.until(()=>this.skip||this.time-t0>=d||this.ff&&this.known&&this.time-t0>.7);this.heard(mk);this.lineOn=null;this.skip=false;this.hideSub();await this.wait(.18)}
  // 選択肢。返り値は番号(時間切れは -1)
  choose(list,{time=0,cls=''}={}){const tk=this.token,b=$('#choice');this.unlock();b.innerHTML='';b.className='on '+cls;this.a.sfx('notif2',{v:.18});return new Promise((ok,ng)=>{let done=false;const fin=i=>{if(done||(i>=0&&!list[i]))return;done=true;this.chooser=null;b.className='';b.innerHTML='';if(tk!==this.token)return ng(new Abort());this.a.sfx('click',{v:.7});this.lock();ok(i)};
      list.forEach((c,i)=>{const e=document.createElement('button');e.type='button';const k=document.createElement('i');k.textContent=this.touch?'':i+1;const s=document.createElement('span');s.textContent=typeof c==='string'?c:c.t;e.append(k,s);e.style.animationDelay=i*.09+'s';e.onclick=v=>{v.stopPropagation();if(this.time-t0>.25)fin(i)};b.append(e)});const t0=this.time;this.chooser=fin;
      if(time){const bar=document.createElement('u');b.append(bar);const stop=this.every(()=>{const q=(this.time-t0)/time;bar.style.width=(1-q)*100+'%';if(done)stop();else if(q>=1){stop();fin(-1)}})}
      this.waits.push({t:tk,f:()=>done,ok:()=>{},ng:()=>{b.className='';this.chooser=null;ng(new Abort())}})})}
  // 自分の返事をチャットに打ち込む
  async reply(t){for(let i=0;i<Math.min(9,2+t.length/3);i++){this.a.sfx('key'+(Math.random()*4|0),{v:.35+Math.random()*.2,p:V(3.23,.74,2.1)});await this.wait(.055+Math.random()*.05)}if(this.n.mode==='chat')this.n.you(t);this.a.sfx('send',{v:.3,p:PC});await this.wait(.45)}
  async ask(list,o){const i=await this.choose(list.map(c=>c.t),o);if(i<0)return null;const c=list[i];if(c.p)this.add(c.p);if(!c.mute)await this.reply(c.t);return c}
  // 紙・スマホなどを読む
  doc(html,cls,snd='paper'){const tk=this.token;this.unlock();this.a.sfx(snd,{v:.6});const d=$('#doc');d.className='on '+cls;$('#docbody').innerHTML=html;$('#docbody').scrollTop=0;this.freeze=true;return new Promise((ok,ng)=>{this.docOpen=true;const t0=performance.now();this.docClose=()=>{if(performance.now()-t0<350)return;this.docOpen=false;d.className='';this.freeze=false;this.a.sfx(snd,{v:.4});this.lock();tk===this.token?ok():ng(new Abort())}})}
  // ── カメラ
  async camTo(p,l,d=1.2,fov){const a=this.cam.position.clone(),q=V();this.cam.getWorldDirection(q);const b=a.clone().add(q.multiplyScalar(1.2)),f=this.fovNow||this.cam.fov;this.mode='cine';this.camP.copy(a);this.camL.copy(b);const t0=this.time;await this.until(()=>{const k=Math.min(1,(this.time-t0)/d),e=k*k*(3-2*k);this.camP.lerpVectors(a,p,e);this.camL.lerpVectors(b,l,e);this.fov=f+((fov||60)-f)*e;return k>=1})}
  get baseFov(){return this.portrait?74:60}
  seatFov(){const a=this.cam.aspect;return Math.min(80,Math.max(34,2*Math.atan(Math.tan(20.5*Math.PI/180)/a)*180/Math.PI))}
  async sit(){this.clear();this.obj('');this.a.sfx('cloth',{v:.4});this.w.g.chair.rotation.y=0;await this.camTo(SEAT,SEATLOOK,1.25,this.seatFov());this.mode='seat';this.so={y:0,p:0,t:9};this.a.sfx('step1',{v:.2})}
  seatNow(){this.mode='seat';this.so={y:0,p:0,t:9};this.w.g.chair.rotation.y=0}
  async stand(){this.a.sfx('cloth',{v:.35});await this.camTo(V(2.3,1.5,2.75),V(1.7,1.25,1.0),1.0,this.baseFov);this.free(2.3,2.75,.35)}
  free(x,z,yaw,pitch=0){this.mode='free';this.pos.set(x,0,z);this.yaw=yaw;this.pitch=pitch;this.freeze=false}
  flash(on){this.fl=on;U.uFlash.value=on?2.6:0}
  figAt(x,z,yaw,{y=0,open=0}={}){const f=this.w.fig;f.visible=true;f.position.set(x,y,z);f.rotation.y=yaw;this.w.figU.uOpen.value=open}
  figOff(){this.w.fig.visible=false}
  // ── 画面効果
  tween(o,k,to,d){const a=o[k];const t0=this.time;return this.until(()=>{const q=d<=0?1:Math.min(1,(this.time-t0)/d);o[k]=a+(to-a)*q;return q>=1})}
  fade(v,d=1){return this.tween(this.post.u.fade,'value',v,d)}
  lid(v,d=.4){return this.tween(this.post.u.lid,'value',v,d)}
  gl(v,d=.35){this.glT={v,until:this.time+d}}
  async type(lines,gap=.4,cps=46){for(const l of lines){if(!this.n.con.length||this.n.con.at(-1)!=='')this.n.con.push('');let k=this.n.con.length-1;const pre=l[0]==='!'?1:0;for(let i=1+pre;i<=l.length;i+=2){this.n.con[k]=l.slice(0,i);await this.wait(2/cps)}this.n.con[k]=l;this.a.sfx('key'+(Math.random()*4|0),{v:.12,p:PC});await this.wait(gap);this.n.con.push('')}}
  // ── セーブ
  save(cp){this.cp=cp;store.set('save',{cp,P:this.P});this.chap[cp]=structuredClone(this.P);store.set('chap',this.chap)}
  loadSave(){return store.get('save',null)}
  endReached(id){const first=!this.meta.ends[id];this.meta.ends[id]=(this.meta.ends[id]||0)+1;this.meta.runs++;store.set('meta',this.meta);return first}
  setName(n){this.meta.name=n;store.set('meta',this.meta)}
  abort(){this.token++;this.setFF(false);this.known=false;const w=this.waits;this.waits=[];this.lineOn=null;this.busy=0;this.chooser=null;this.docOpen=false;this.freeze=false;$('#choice').className='';$('#doc').className='';this.hideSub();this.obj('');$('#hint').classList.remove('on');$('#prompt').classList.remove('on');this.a.stopVoice();this.clear();w.forEach(o=>o.ng&&o.ng(new Abort()));this.unlock()}
  menu(on){if(!this.playing)return;this.paused=on;$('#menu').classList.toggle('on',on);if(on){this.unlock();this.a.suspend();this.keys={};this.joy={x:0,y:0}}else{this.a.resume();this.lock()}}
  // ── 毎フレーム
  frame(rdt){if(this.paused)return;const T=Math.min(.2,rdt),k=Math.max(1,Math.ceil(T/.05)),N=(this.speed>1?this.speed:1)*k;for(let i=0;i<N;i++)this.step(T/k);
    if(this.ff)for(let i=0;i<k*(FF-1)&&this.rate()>1;i++)this.step(T/k);const cf=this.canFF;if(this.ff&&!this.playing)this.setFF(false);if(cf!==this.cf_||this.ff!==this.ff_){this.cf_=cf;this.ff_=this.ff;document.body.classList.toggle('canff',cf||this.ff);document.body.classList.toggle('ff',this.ff)}
    this.view(Math.min(.05,T));this.auto(rdt)}
  // 重い端末では解像度を自動で下げる
  auto(dt){if(dt>.5)return;const q=this.aq||(this.aq={t:0,n:0,s:1});q.t+=dt;q.n++;if(q.t>3){const f=q.n/q.t;q.t=q.n=0;if(f<26&&q.s>.45){q.s*=.8;if(q.s<.7)this.post.bloom=false;this.size()}}}
  step(dt){this.time+=dt;
    if(this.waits.length){const W=this.waits;this.waits=[];const keep=[];for(const o of W){if(o.off)continue;if(o.t!==this.token){o.ng&&o.ng(new Abort());continue}if(o.ev){o.ev(dt);keep.push(o)}else if(o.f){let r;try{r=o.f()}catch(e){o.ng(e);continue}if(r)o.ok(r);else keep.push(o)}else if(this.time>=o.at)o.ok();else keep.push(o)}this.waits=keep.concat(this.waits)}
    this.w.update(dt);this.w.stepCurtain(dt);
    if(this.mode==='free'&&!this.freeze)this.walk(dt);else this.vel.set(0,0,0)}
  walk(dt){const k=this.keys;let x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+this.joy.x,z=(k.KeyS||k.ArrowDown?1:0)-(k.KeyW||k.ArrowUp?1:0)+this.joy.y;const m=Math.hypot(x,z);if(m>1){x/=m;z/=m}
    const sp=1.55*(k.ShiftLeft||this.ff?1.45:1)*(this.slow||1),s=Math.sin(this.yaw),c=Math.cos(this.yaw);const tx=(x*c+z*s)*sp,tz=(-x*s+z*c)*sp;const a=1-Math.exp(-dt*11);this.vel.x+=(tx-this.vel.x)*a;this.vel.z+=(tz-this.vel.z)*a;
    const p=this.pos,st=p.z>2.95?1/(1+U.uStretch.value):1;p.x+=this.vel.x*dt;p.z+=this.vel.z*dt*st;this.collide(p);
    const v=Math.hypot(this.vel.x,this.vel.z);if(v>.25){const b0=Math.floor(this.bob);this.bob+=dt*v*1.32;if(Math.floor(this.bob)!==b0)this.a.sfx('step'+(b0&3),{v:.22+.1*Math.random(),r:.92+Math.random()*.16});this.still=0}else this.still+=dt}
  collide(p){const r=.17,ex=this.exit;const c=U.uCrush.value;p.x=Math.max(r+.02,Math.min(ROOM.W-r-.02,p.x));const inDoor=ex&&p.x>2.26&&p.x<2.80;p.z=Math.max(.28,Math.min(inDoor?6.6:ROOM.D-r-.03,p.z));if(p.z>ROOM.D-r)p.x=Math.max(2.27,Math.min(2.79,p.x));
    for(const[a,b,x1,z1]of BOX){if(p.x>a-r&&p.x<x1+r&&p.z>b-r&&p.z<z1+r){const d=[p.x-(a-r),x1+r-p.x,p.z-(b-r),z1+r-p.z],i=d.indexOf(Math.min(...d));if(i===0)p.x=a-r;else if(i===1)p.x=x1+r;else if(i===2)p.z=b-r;else p.z=z1+r}}
    for(const[x,z,q]of[...CIR,[2.72,2.14,.27]]){const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);if(d<q+r&&d>1e-4){p.x=x+dx/d*(q+r);p.z=z+dz/d*(q+r)}}}
  view(dt){const c=this.cam,u=this.post.u;let f=this.fov;
    if(this.mode==='free'){const v=Math.hypot(this.vel.x,this.vel.z);const b=Math.sin(this.bob*Math.PI*2)*.013*Math.min(1,v),s=Math.sin(this.bob*Math.PI)*.010*Math.min(1,v);c.position.set(this.pos.x+Math.cos(this.yaw)*s,1.52+b+Math.sin(this.time*1.1)*.0025,this.pos.z-Math.sin(this.yaw)*s);if(U.uCrush.value||U.uLean.value||U.uStretch.value)deformJS(c.position);
      c.rotation.set(this.pitch,this.yaw,0,'YXZ');f=this.baseFov;this.fov=f}
    else if(this.mode==='seat'){this.so.t+=dt;if(this.so.t>1.5&&!this.noReturn){const k=Math.exp(-dt*2.2);this.so.y*=k;this.so.p*=k}c.position.copy(SEAT);c.position.y+=Math.sin(this.time*1.05)*.003;const turn=Math.abs(this.so.y);c.lookAt(SEATLOOK);c.rotation.reorder('YXZ');this.cz=(this.cz||0)+((this.chooser||this.holding?1:0)-(this.cz||0))*(1-Math.exp(-dt*6));c.rotation.set(c.rotation.x+this.so.p-this.cz*(this.portrait?.10:.115),c.rotation.y+this.so.y,0,'YXZ');f=this.seatFov()*(1+this.cz*(this.portrait?0:.13))+(this.baseFov-this.seatFov())*THREE.MathUtils.smoothstep(turn,.25,1.2)+(this.zoom||0)}
    else{c.position.copy(this.camP);c.lookAt(this.camL)}
    if(this.shake>0){this.shake=(this.set.calm?Math.min(this.shake,.12):this.shake)*Math.exp(-dt*3.2);c.rotation.x+=(Math.random()-.5)*this.shake*.05;c.rotation.y+=(Math.random()-.5)*this.shake*.05;c.rotation.z+=(Math.random()-.5)*this.shake*.03;if(this.shake<.01)this.shake=0}
    if(this.roll){c.rotateZ(this.roll)}
    this.fovNow=f;if(Math.abs(c.fov-f)>.01||c.aspect!==this.asp_){c.fov=f;this.asp_=c.aspect;c.updateProjectionMatrix()}
    c.updateMatrixWorld();const d=c.getWorldDirection(this._d||(this._d=V()));
    if(this.fl){const F=U.uFlashD.value;F.lerp(d,1-Math.exp(-dt*9)).normalize();U.uFlashP.value.copy(c.position).add(V(.14,-.16,0).applyQuaternion(c.quaternion))}
    this.a.listener(c.position,d);
    // 狙っているもの
    let best=null,bs=0;if(this.mode==='free'&&!this.freeze&&!this.busy&&!this.lineOnBlock)for(const s of this.spots.values()){if(s.when&&!s.when())continue;const q=deformJS(this._q||(this._q=V()),undefined,this._q.copy(s.p)).sub(c.position);const l=q.length();if(l>s.r+.55)continue;const flat=Math.hypot(this.pos.x-s.p.x,this.pos.z-s.p.z);if(flat>s.r)continue;const k=q.divideScalar(l).dot(d);const lim=s.wide?.62:.86;if(k<lim)continue;const sc=k+(1.6-l)*.06+(s.pri||0);if(sc>bs){bs=sc;best=s}}
    if(best!==this.target){this.target=best;const e=$('#prompt');if(best){$('#prompt b').textContent=typeof best.label==='function'?best.label():best.label;e.classList.add('on')}else e.classList.remove('on')}
    $('#dot').style.opacity=this.mode==='free'&&!this.freeze?1:0;
    // グリッチ
    let g=0;if(this.glT){if(this.time<this.glT.until)g=this.glT.v;else this.glT=null}u.gl.value=Math.max(g,this.glBase||0)*(this.set.calm?.15:1);
    if(this.n.update(dt,this.lineOn&&this.lineOn[0]!=='h'&&this.lineOn!=='mono'?this.speed===1&&this.a.cur?this.a.level():.12+.12*Math.abs(Math.sin(this.time*9)):0))this.scrM.map_.needsUpdate=true;
    if(this.fc&&(this.fcT=(this.fcT||0)+dt)>.05){this.fcT=0;for(const k in this.fc)if(this.fc[k])this.n.onto(this[k]);this.phM.map_.needsUpdate=this.icM.map_.needsUpdate=true}
    if(this.onView)this.onView(dt);
    this.post.render(this.w.scene,c,dt)}
}
