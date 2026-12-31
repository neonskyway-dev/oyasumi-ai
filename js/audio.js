// 音: 空間音響つきの声と効果音、フェードするループ、3系統の音量
const SFX=['bgm_warm','bgm_odd','musicbox','ac','fan','night','drone','drone2','clock','boot','shut','power','notif','notif2','send','buzz','sting0','sting1','heart','curtain','door','knob','slide','drawer','paper','mug','switch','vibe','printer','ring','riser','boom','creak','glass','knock','birds','whispers','reverse','cloth','click','key0','key1','key2','key3','step0','step1','step2','step3','glitch0','glitch1','glitch2','breath'];
export class Audio_{
  constructor(){this.buf={};this.raw={};this.loops={};this.vol={bgm:.8,se:.9,voice:1};this.soft=false;this.lv=0}
  // データの取得はAudioContext無しで先に済ませる
  async fetchAll(base,prog){this.base=base;const r=await fetch(base+'pack/index.json');if(!r.ok)throw Error('pack');const{idx,dur}=await r.json();this.idx=idx;this.durs=dur;prog(.1);const p=await this.pack('sfx');prog(.7);for(const k of SFX){if(!idx[k])throw Error('sfx '+k);this.raw[k]=p.slice(idx[k][1],idx[k][1]+idx[k][2])}await this.pack('v1');prog(1)}
  // 章ごとにまとめた音声。失敗したら次の要求で取り直す
  pack(n){const P=this.packs||(this.packs={});return P[n]||(P[n]=fetch(`${this.base}pack/${n}.mp3`).then(r=>{if(!r.ok)throw Error('pack '+n);return r.arrayBuffer()}).catch(e=>{delete P[n];throw e}))}
  async start(){if(this.ctx){this.ctx.resume();return}const C=this.ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});if(C.state!=='running')C.resume().catch(()=>{});
    this.master=C.createGain();const cp=C.createDynamicsCompressor();cp.threshold.value=-10;cp.ratio.value=5;cp.attack.value=.002;this.master.connect(cp).connect(C.destination);
    this.bus={};for(const k of['bgm','se','voice']){const g=this.bus[k]=C.createGain();g.gain.value=this.vol[k];g.connect(this.master)}
    // 部屋の残響(短い) と 異常時の残響(長い)
    const ir=(d,p,lp)=>{const n=C.sampleRate*d|0,b=C.createBuffer(2,n,C.sampleRate);for(let c=0;c<2;c++){const a=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const w=(Math.random()*2-1)*Math.pow(1-i/n,p);y+=(w-y)*lp;a[i]=y}}return b};
    this.rev=C.createConvolver();this.rev.buffer=ir(.42,3.2,.42);this.revG=C.createGain();this.revG.gain.value=.34;this.rev.connect(this.revG).connect(this.bus.voice);
    this.rev2=C.createConvolver();this.rev2.buffer=ir(3.6,2.4,.24);this.rev2G=C.createGain();this.rev2G.gain.value=0;this.rev2.connect(this.rev2G).connect(this.bus.voice);
    this.an=C.createAnalyser();this.an.fftSize=512;this.anD=new Uint8Array(512);
    await Promise.all(Object.entries(this.raw).map(async([k,v])=>{try{this.buf[k]=await C.decodeAudioData(v.slice(0))}catch(e){console.warn('decode',k,e)}}))}
  setVol(k,v){this.vol[k]=v;if(this.ctx)this.bus[k].gain.setTargetAtTime(v,this.ctx.currentTime,.03)}
  pan(p){const C=this.ctx,n=C.createPanner();n.panningModel='HRTF';n.distanceModel='inverse';n.refDistance=.9;n.rolloffFactor=.75;n.positionX.value=p.x;n.positionY.value=p.y;n.positionZ.value=p.z;return n}
  listener(p,f){if(!this.ctx)return;const l=this.ctx.listener,t=this.ctx.currentTime;if(l.positionX){for(const[a,v]of[['positionX',p.x],['positionY',p.y],['positionZ',p.z],['forwardX',f.x],['forwardY',f.y],['forwardZ',f.z]])l[a].setTargetAtTime(v,t,.02);l.upY.value=1;l.upX.value=0;l.upZ.value=0}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,0,1,0)}}
  sfx(k,{v=1,p=null,r=1,bus='se',delay=0,loud=false}={}){if(!this.ctx||!this.buf[k])return null;const C=this.ctx,s=C.createBufferSource();s.buffer=this.buf[k];s.playbackRate.value=r;const g=C.createGain();g.gain.value=v*(loud&&this.soft?.2:1)*(this.duck??1);s.connect(g);if(p){g.connect(this.pan(p)).connect(this.bus[bus])}else g.connect(this.bus[bus]);s.start(C.currentTime+delay);return{s,g,stop:(f=.1)=>{g.gain.setTargetAtTime(0,C.currentTime,f/3);try{s.stop(C.currentTime+f*2)}catch{}}}}
  loop(k,v,fade=1.5,{bus='se',p=null,r=1}={}){if(!this.ctx||!this.buf[k])return;const C=this.ctx;let L=this.loops[k];if(!L){if(v<=0)return;const s=C.createBufferSource();s.buffer=this.buf[k];s.loop=true;s.playbackRate.value=r;const g=C.createGain();g.gain.value=0;s.connect(g);if(p){g.connect(this.pan(p)).connect(this.bus[bus])}else g.connect(this.bus[bus]);s.start();L=this.loops[k]={s,g}}
    L.v=v;L.g.gain.cancelScheduledValues(C.currentTime);if(fade<=0)L.g.gain.setValueAtTime(v,C.currentTime);else L.g.gain.setTargetAtTime(v,C.currentTime,fade/3);
    clearTimeout(L.to);if(v<=0){L.to=setTimeout(()=>{try{L.s.stop()}catch{}if(this.loops[k]===L)delete this.loops[k]},Math.max(60,fade*2200))}}
  // 指定した組だけを鳴らす。書かれていないループは消える
  mix(o,fade=1.5){for(const k in this.loops)if(!(k in o))this.loop(k,0,fade);for(const k in o){const a=o[k];Array.isArray(a)?this.loop(k,a[0],fade,a[1]):this.loop(k,a,fade,k.startsWith('bgm')||k==='musicbox'?{bus:'bgm'}:{})}}
  silence(f=.05){this.mix({},f)}
  // 鳴り続けている音を一度すべて止める。返り値を呼ぶと、元の音量に戻る
  hush(){if(!this.ctx)return()=>{};for(const k in this.loops)this.loops[k].g.gain.setTargetAtTime(0,this.ctx.currentTime,.02);return(f=3)=>{for(const k in this.loops)this.loops[k].g.gain.setTargetAtTime(this.loops[k].v,this.ctx.currentTime,f/3)}}
  async voiceBuf(id){if(this.buf['v:'+id])return this.buf['v:'+id];try{const i=this.idx['v:'+id];if(!i)return null;const q=await this.pack(i[0]);if(!this.ctx)return null;const a=q.slice(i[1],i[1]+i[2]);return this.buf['v:'+id]=await this.ctx.decodeAudioData(a)}catch{return null}}
  preload(ids){ids.forEach(i=>this.voiceBuf(i))}
  // where: {x,y,z} | 'ear'(耳元) | 'in'(頭の中)
  async voice(id,where,{wet=0,v=1}={}){const b=await this.voiceBuf(id);if(!b||!this.ctx)return null;this.stopVoice();const C=this.ctx,s=C.createBufferSource();s.buffer=b;const g=C.createGain();g.gain.value=v;s.connect(g);
    if(where==='ear'||where==='earL'){const p=C.createStereoPanner?C.createStereoPanner():C.createGain();if(p.pan)p.pan.value=where==='ear'?.86:-.86;g.gain.value=v*1.7;g.connect(p).connect(this.bus.voice)}
    else if(where==='in')g.connect(this.bus.voice);else{g.gain.value=v*1.45;g.connect(this.pan(where)).connect(this.bus.voice);g.connect(this.rev)}
    if(wet){this.rev2G.gain.value=wet;g.connect(this.rev2)}g.connect(this.an);s.start();const h={s,g,dur:b.duration,done:false,stop:()=>{if(h.done)return;h.done=true;g.gain.setTargetAtTime(0,C.currentTime,.03);try{s.stop(C.currentTime+.12)}catch{}}};s.onended=()=>{h.done=true;if(this.cur===h)this.cur=null};this.cur=h;return h}
  stopVoice(){if(this.cur){this.cur.stop();this.cur=null}}
  level(){if(!this.cur||!this.an)return 0;this.an.getByteTimeDomainData(this.anD);let s=0;for(const v of this.anD)s+=(v-128)**2;return Math.min(1,Math.sqrt(s/this.anD.length)/42)}
  suspend(){this.ctx&&this.ctx.suspend()}resume(){this.ctx&&this.ctx.resume()}
}
