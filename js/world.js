import * as THREE from 'three';
// ─────────────────────────────────────────────────────────────
// 部屋。6つの照明グループを個別にベイクしたライトマップを、実行時の明るさで合成する。
// ─────────────────────────────────────────────────────────────
export const ROOM={W:3.7,D:4.9,H:2.4};
const G=['ceil','lamp','mon','moon','sun','hall'];
const V3=(...a)=>new THREE.Vector3(...a);
export const U={                                   // 全マテリアル共有uniform
  lc:{value:G.map(()=>V3())},env:{value:null},uTime:{value:0},
  uMon:{value:V3()},uFlash:{value:0},uFlashP:{value:V3()},uFlashD:{value:V3(0,0,-1)},
  uStretch:{value:0},uBreath:{value:0},uLean:{value:0},uSag:{value:0},uCrush:{value:0},
  uSil:{value:[new THREE.Vector4(2.75,2.12,1,0),new THREE.Vector4(2.45,2.55,1.25,0)]},
  uFrost:{value:V3()},uFrostSil:{value:0},uDark:{value:0},uHide:{value:0},
};
G.forEach(g=>U['lm_'+g]={value:null});
export const DEFORM=/*glsl*/`
uniform float uTime,uStretch,uBreath,uLean,uSag,uCrush;
vec3 deform(vec3 p){
  float cx=1.85;
  if(uLean+uBreath+uCrush>0.){
    float e=smoothstep(.75,1.85,abs(p.x-cx));
    p.x-=sign(p.x-cx)*e*(uLean*(p.y*p.y*.22)+uBreath*.05*(.6+.4*sin(uTime*.9+p.z*1.7))*sin(p.y*1.3));
    p.x=mix(p.x,cx+(p.x-cx)*.34,uCrush);
  }
  p.y-=uSag*smoothstep(1.2,2.4,p.y)*(.5+.5*sin(p.x*1.4+.6)*sin(p.z*1.1+.4));
  p.y=mix(p.y,p.y*.62,uCrush*smoothstep(.9,2.4,p.y));
  p.z+=max(0.,p.z-2.95)*uStretch;
  return p;
}`;
// 大きな面を細かく分ける。粗いままだと部屋をゆがめたときに小物とずれ、裏の影が見えてしまう
function fine(g,lim){const AT=['position','normal','uv','lmuv'].map(k=>g.attributes[k]);let ix=[...g.index.array],P=g.attributes.position.array,n0=P.length/3,n=n0;const L2=(lim*2048)**2,ex=AT.map(()=>[]),get=(a,e,i,j)=>i<n0?a.array[i*a.itemSize+j]:e[(i-n0)*a.itemSize+j];
  const p=(i,j)=>get(AT[0],ex[0],i,j),len=(a,b)=>(p(a,0)-p(b,0))**2+(p(a,1)-p(b,1))**2+(p(a,2)-p(b,2))**2;
  for(let pass=0;pass<6;pass++){const mid=new Map(),out=[];let hit=0;const M=(a,b)=>{if(len(a,b)<=L2)return-1;const k=a<b?a*1e7+b:b*1e7+a;let m=mid.get(k);if(m===undefined){m=n++;mid.set(k,m);AT.forEach((t,q)=>{for(let j=0;j<t.itemSize;j++)ex[q].push(Math.round((get(t,ex[q],a,j)+get(t,ex[q],b,j))/2))});hit=1}return m};
    for(let i=0;i<ix.length;i+=3){let a=ix[i],b=ix[i+1],c=ix[i+2],x=M(a,b),y=M(b,c),z=M(c,a);const k=(x>=0)+(y>=0)+(z>=0);if(!k){out.push(a,b,c);continue}if(k===3){out.push(a,x,z,x,b,y,z,y,c,x,y,z);continue}
      if(k===1){while(x<0){[a,b,c]=[b,c,a];[x,y,z]=[y,z,x]}out.push(a,x,c,x,b,c)}else{while(z>=0){[a,b,c]=[b,c,a];[x,y,z]=[y,z,x]}out.push(x,b,y,a,x,y,a,y,c)}}
    ix=out;if(!hit)break}
  if(n===n0)return;AT.forEach((t,q)=>{const A=new t.array.constructor(n*t.itemSize);A.set(t.array.subarray(0,n0*t.itemSize));A.set(ex[q],n0*t.itemSize);g.setAttribute(['position','normal','uv','lmuv'][q],new THREE.BufferAttribute(A,t.itemSize,t.normalized))});g.setIndex(new THREE.BufferAttribute(n>65535?new Uint32Array(ix):new Uint16Array(ix),1))}
export function deformJS(p,o){                     // シェーダと同じ変形をカメラ・判定にも使う
  const u=U;const cx=1.85,out=o||p;let{x,y,z}=p;
  const l=u.uLean.value,b=u.uBreath.value,c=u.uCrush.value,t=u.uTime.value;
  if(l+b+c>0){const e=THREE.MathUtils.smoothstep(Math.abs(x-cx),.75,1.85);x-=Math.sign(x-cx)*e*(l*y*y*.22+b*.05*(.6+.4*Math.sin(t*.9+z*1.7))*Math.sin(y*1.3));x+=(cx+(x-cx)*.34-x)*c}
  y-=u.uSag.value*THREE.MathUtils.smoothstep(y,1.2,2.4)*(.5+.5*Math.sin(x*1.4+.6)*Math.sin(z*1.1+.4));
  y+=(y*.62-y)*c*THREE.MathUtils.smoothstep(y,.9,2.4);z+=Math.max(0,z-2.95)*u.uStretch.value;
  return out.set(x,y,z);
}
const VS=/*glsl*/`
attribute vec2 lmuv;varying vec2 vUv,vLm;varying vec3 vP,vN;uniform float uvs;uniform float uNoDef;
${DEFORM}
void main(){
  vec3 p=position/2048.-8.;vec4 w=modelMatrix*vec4(p,1.);
  vN=normalize(mat3(modelMatrix)*((normal*255.-128.)/127.));vUv=uv*65535./1024.*uvs;vLm=lmuv;
  vP=w.xyz;w.xyz=uNoDef>.5?w.xyz:deform(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FS=/*glsl*/`
precision highp float;
varying vec2 vUv,vLm;varying vec3 vP,vN;
uniform sampler2D lm_ceil,lm_lamp,lm_mon,lm_moon,lm_sun,lm_hall,env;uniform vec3 lc[6];
uniform vec3 col,tint;uniform float rough,spec,ns;
#ifdef MAP
uniform sampler2D map;
#endif
#ifdef NOR
uniform sampler2D nor;
#endif
uniform vec3 uMon,uFlashP,uFlashD,uFrost,emi;uniform float uFlash,uFrostSil,uDark;uniform vec4 uSil[2];uniform vec3 camP;
const vec3 LM=vec3(3.485,1.06,2.12);
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float person(vec2 q,float s){                       // q.x=横 q.y=高さ
  float h=length((q-vec2(0.,1.30*s))/vec2(.105,.135))-1.;h*=.11;
  float n=box(q-vec2(0.,1.13*s),vec2(.05,.12),.03);float b=box(q-vec2(0.,1.06*s-.55),vec2(.215,.53),.16);
  float d=min(min(h,n),b);
  if(s>1.05){float hd=(length((q-vec2(0.02,1.31*s))/vec2(.150,.178))-1.)*.15;float am=box(q-vec2(0.,.88*s),vec2(.275-.04*q.y,.28),.10);d=min(d,min(hd,am));}
  return d;
}
float sil(vec3 P){float k=1.;for(int i=0;i<2;i++){vec4 S=uSil[i];if(S.w<=0.||P.x>S.x-.02)continue;
  float t=(S.x-LM.x)/(P.x-LM.x);vec3 h=mix(LM,P,t);float w=.014+.05*(1.-t);k*=1.-S.w*(1.-smoothstep(-w,w,person(vec2(h.z-S.y,h.y),S.z)));}return k;}
vec3 envs(vec3 r,float ro){
  vec2 u=vec2(.5-atan(r.x,-r.z)/6.2831853,acos(clamp(r.y,-1.,1.))/3.1415927);
  float l=clamp(ro*4.,0.,3.),a=floor(l),f=l-a;float v=clamp(u.y,.02,.98);
  return mix(texture2D(env,vec2(u.x,(a+v)*.25)).rgb,texture2D(env,vec2(u.x,(min(a+1.,3.)+v)*.25)).rgb,f);}
void main(){
  vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 n=N;vec3 Vw=normalize(camP-vP);
  #ifdef NOR
    vec3 dp1=dFdx(vP),dp2=dFdy(vP);vec2 du1=dFdx(vUv),du2=dFdy(vUv);vec3 dp2p=cross(dp2,N),dp1p=cross(N,dp1);
    vec3 T=dp2p*du1.x+dp1p*du2.x,B=dp2p*du1.y+dp1p*du2.y;float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
    vec3 m=texture2D(nor,vUv).xyz*2.-1.;m.xy*=ns;n=normalize(T*im*m.x+B*im*m.y+N*m.z);
  #endif
  #ifdef MAP
    vec3 al=texture2D(map,vUv).rgb*tint;
  #else
    vec3 al=col;
  #endif
  // 光源ごとに法線の凹凸を反映
  #define DL(pos) (dot(n,normalize(pos))-dot(N,normalize(pos)))
  #define NL(d) clamp(1.+(d)*1.1,.35,1.9)
  vec3 E=vec3(0.);
  E+=texture2D(lm_ceil,vLm).rgb*lc[0]*NL(DL(vec3(1.85,2.2,2.45)-vP));
  E+=texture2D(lm_lamp,vLm).rgb*lc[1]*NL(DL(vec3(.26,.8,.25)-vP));
  E+=texture2D(lm_mon,vLm).rgb*lc[2]*NL(DL(LM-vP))*sil(vP);
  E+=texture2D(lm_moon,vLm).rgb*lc[3]*NL(DL(vec3(.35,.6,-1.)));
  E+=texture2D(lm_sun,vLm).rgb*lc[4]*NL(DL(vec3(.45,.5,-1.)));
  E+=texture2D(lm_hall,vLm).rgb*lc[5]*NL(DL(vec3(2.5,1.8,6.)-vP));
  vec3 c=al*E;
  float nv=max(dot(n,Vw),.02);vec3 R=reflect(-Vw,n);
  float fr=spec+(max(1.-rough,spec)-spec)*pow(1.-nv,5.);vec3 sc=spec>.2?al:vec3(1.);
  float occ=clamp(dot(E,vec3(1.2))/(.015+dot(lc[0]+lc[1]+lc[2]*.6+lc[3]+lc[4]+lc[5],vec3(.12))),0.,1.);
  c+=envs(R,rough)*fr*sc*occ;
  // モニターの映り込み(解析的な矩形反射)
  if(R.x>.02&&vP.x<3.44){float t=(3.49-vP.x)/R.x;vec3 h=vP+R*t;float w=.006+rough*rough*t*.9;vec2 q=abs(h.zy-vec2(2.12,1.057))-vec2(.305,.177);
    float a=(1.-smoothstep(-w,w,q.x))*(1.-smoothstep(-w,w,q.y));c+=uMon*a*fr*sc*sil(vP)*min(1.,.05/(w*w*8.+.05)+.12);}
  // スマホのライト
  if(uFlash>0.){vec3 L=uFlashP-vP;float d2=dot(L,L);L*=inversesqrt(d2);float s=dot(-L,uFlashD);float k=smoothstep(.80,.97,s)*(.75+.25*smoothstep(.975,.99,s))+.05*smoothstep(.2,.8,s);
    float nl=max(dot(n,L),0.);vec3 H=normalize(L+Vw);float g=2./(rough*rough*rough*rough+.002)-2.;float sp=(g+8.)/25.*pow(max(dot(n,H),0.),min(g,900.))*fr;
    c+=(al*nl+sc*sp*nl*.35)*uFlash*k/(d2+1.3)*vec3(.95,.98,1.);}
  c+=emi;
  #ifdef FROST
    float sl=person(vec2((vP.x-2.58)*1.15,vP.y*.86),1.1);c+=uFrost*(1.-uFrostSil*(1.-smoothstep(-.05,.07,sl)))*(.8+.2*sin(vP.y*240.)*sin(vP.x*240.));
  #endif
  #ifdef CURT
    c+=col*(lc[3]*.10+lc[4]*.42)*(.55+.45*abs(n.z))*smoothstep(-.3,.6,vP.y);
  #endif
  c*=1.-uDark;
  gl_FragColor=vec4(c,1.);
}`;
const b64=(s,T)=>{const b=atob(s),n=b.length,a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=b.charCodeAt(i);return new T(a.buffer)};
export class World{
  constructor(renderer){this.r=renderer;this.scene=new THREE.Scene();this.g={};this.mats={};this.camera=new THREE.PerspectiveCamera(62,1,.03,60);
    this.L={ceil:0,lamp:0,mon:0,moon:0,sun:0,hall:0};
    // 色はベイク済みの反射率込み。ここでは光源色だけを決める
    this.C={ceil:V3(1,.80,.56),lamp:V3(1,.62,.32),mon:V3(.72,.86,1),moon:V3(1,1,1),sun:V3(1,1,1),hall:V3(1,.86,.66)};this.flick=0;this.tw=[];}
  async load(base,prog,hi){
    const J=u=>fetch(base+u).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r.json()});
    let done=0;const total=[];const P=p=>{total.push(p);return p.then(v=>{done++;prog(done/total.length);return v})};
    const TL=new THREE.TextureLoader();const aniso=Math.min(8,this.r.capabilities.getMaxAnisotropy());
    const tex=(u,srgb=true,rep=true)=>new Promise((ok,ng)=>TL.load(base+u,t=>{t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso}ok(t)},undefined,()=>ng(Error(u))));
    this.tex=tex;const [room,lm,avg]=await Promise.all([P(J('room.json')),P(J('tex/lm.json')),P(J('tex/avg.json'))]);
    this.lm=lm;const cache={};const T=(n,s)=>cache[n+s]||(cache[n+s]=P(tex('tex/'+n,s)));
    const jobs=G.map(async g=>{let t=await P(tex(`tex/lm_${g}.webp`,true,false));if(!hi){t=this.shrink(t,1024)}t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;U['lm_'+g].value=t});
    for(const[n,m]of Object.entries(room.mats)){
      const u={...U,col:{value:V3(...m.col)},tint:{value:V3(1,1,1)},rough:{value:m.rough},spec:{value:m.spec},ns:{value:m.ns},camP:{value:this.camera.position},emi:{value:V3()},uvs:{value:1},uNoDef:{value:0}};
      const d={};const mt=new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:FS,defines:d,side:THREE.DoubleSide});mt.name=n;this.mats[n]=mt;
      if(m.kind==='frosted')d.FROST=1;if(m.kind==='curtain')d.CURT=1;
      if(m.tex){d.MAP=1;const at=m.tex[0]==='@';if(m.tex==='@calendar'){u.map={value:null}}else jobs.push(T(at?m.tex.slice(1)+'.jpg':m.tex,true).then(t=>{u.map={value:t};if(!at&&m.kind!=='ph'){const a=avg[m.tex];u.tint.value.set(m.col[0]/a[0],m.col[1]/a[1],m.col[2]/a[2])}}))}
      if(m.nor){d.NOR=1;jobs.push(T(m.nor,false).then(t=>{u.nor={value:t}}))}
    }
    for(const x of['spines_x','photo_x'])jobs.push(P(tex('tex/'+x+'.jpg')).then(t=>{this[x]=t}));
    jobs.push(P(J('figure.json')).then(f=>this.figure(f)));
    await Promise.all(jobs);
    const G2=[];for(const o of room.groups){if(o.g==='static'&&o.m==='coat'){const p=b64(o.pos,Uint16Array),ix=b64(o.idx,o.big?Uint32Array:Uint16Array).subarray(0,o.t*3),A=[],B=[];for(let i=0;i<ix.length;i+=3){const z=p[ix[i]*3+2]/2048-8;(z>4.55?A:B).push(ix[i],ix[i+1],ix[i+2])}for(const[g,l]of[['coat',A],['static',B]])if(l.length)G2.push({...o,g,ixs:new Uint32Array(l),p:[0,0,0]})}else G2.push(o)}
    for(const o of G2){
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(b64(o.pos,Uint16Array).subarray(0,o.n*3),3));
      g.setAttribute('normal',new THREE.BufferAttribute(b64(o.nor,Uint8Array),4,true));g.setAttribute('uv',new THREE.BufferAttribute(b64(o.uv,Uint16Array),2,true));g.setAttribute('lmuv',new THREE.BufferAttribute(b64(o.lm,Uint16Array),2,true));
      g.setIndex(new THREE.BufferAttribute(o.ixs||b64(o.idx,o.big?Uint32Array:Uint16Array).subarray(0,o.t*3),1));
      if(this.mats[o.m]&&!o.g.startsWith('curtain'))fine(g,.46);
      let m=this.mats[o.m];if(o.m==='ph_wall_clock_glass')continue;if(o.us!==1){m=m.clone();for(const k in this.mats[o.m].uniforms)m.uniforms[k]=this.mats[o.m].uniforms[k];m.uniforms={...m.uniforms,uvs:{value:o.us}}}
      const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.userData.m=o.m;
      if(!this.g[o.g]){const p=new THREE.Group();p.position.set(...o.p);p.userData.home=p.position.clone();this.scene.add(p);this.g[o.g]=p}
      this.g[o.g].add(me);
    }
    for(const k of['spines','photo'])this[k+'_n']=this.mats[k].uniforms.map.value;
    this.patch();this.envInit();this.clockInit();this.windowInit();this.sync();
  }
  shrink(t,s){const c=document.createElement('canvas');c.width=c.height=s;c.getContext('2d').drawImage(t.image,0,0,s,s);const n=new THREE.CanvasTexture(c);n.colorSpace=t.colorSpace;return n}
  // 画面・時計など、自前の絵を貼る面
  screenMat(canvas,gain=1){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=8;
    const m=new THREE.ShaderMaterial({uniforms:{...U,map:{value:t},gain:{value:gain},camP:{value:this.camera.position},uNoDef:{value:0},uvs:{value:1},base:{value:.006}},vertexShader:VS,
      fragmentShader:`varying vec2 vUv,vLm;varying vec3 vP,vN;uniform sampler2D map,env;uniform float gain,base;uniform vec3 camP;uniform vec3 lc[6];
      void main(){vec3 c=texture2D(map,vUv).rgb*gain;vec3 V=normalize(camP-vP);vec3 N=normalize(vN);vec3 r=reflect(-V,N);vec2 u=vec2(.5-atan(r.x,-r.z)/6.2831853,acos(clamp(r.y,-1.,1.))/3.1415927);float f=.035+.6*pow(1.-max(dot(N,V),0.),5.);
      c+=texture2D(env,vec2(u.x,clamp(u.y,.02,.98)*.25+.25)).rgb*f+base*(lc[0]+lc[4])*.4;gl_FragColor=vec4(c,1.);}`});m.map_=t;return m}
  setScreen(group,mat){this.g[group].children.forEach(c=>{if(c.userData.m==='screenoff'){c.material=mat}})}
  envInit(){const n=64*128;
    // float線形補間の無い端末向けにhalfへ
    this.envH=new Uint16Array(n*4);this.envT=new THREE.DataTexture(this.envH,64,128,THREE.RGBAFormat,THREE.HalfFloatType);this.envT.magFilter=this.envT.minFilter=THREE.LinearFilter;this.envT.wrapS=THREE.RepeatWrapping;U.env.value=this.envT;
    this.envS=G.map(g=>Float32Array.from(this.lm[g].env));this.last=''}
  clockInit(){this.hand={};for(const k of['hours','minute','second']){const g=this.g['clock_'+k];if(!g)continue;let far=0,a=0;for(const c of g.children){const p=c.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/2048-8,y=p.getY(i)/2048-8,d=x*x+y*y;if(d>far){far=d;a=Math.atan2(-x,y)}}}this.hand[k]={g,a}}this.setClock(23,12,20)}
  setClock(h,m,s=0){this.clk={h,m,s};const f=(k,t)=>{const o=this.hand[k];if(o)o.g.rotation.z=(t*Math.PI*2)-o.a};   // 部屋の内側(-z)から見て時計回り
    f('hours',((h%12)+m/60)/12);f('minute',(m+s/60)/60);f('second',s/60)}
  // ── 窓の外
  windowInit(){const c=this.outC=document.createElement('canvas');c.width=1536;c.height=1024;this.outT=new THREE.CanvasTexture(c);this.outT.colorSpace=THREE.SRGBColorSpace;
    this.outU={map:{value:this.outT},k:{value:1}};
    this.out=new THREE.Mesh(new THREE.PlaneGeometry(33,22),new THREE.ShaderMaterial({uniforms:this.outU,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D map;uniform float k;void main(){vec3 c=texture2D(map,v).rgb;gl_FragColor=vec4(c*k,1.);}'}));
    this.out.position.set(2.04,1.2,-15);this.scene.add(this.out);
    this.glass=new THREE.Mesh(new THREE.PlaneGeometry(1.8,2.0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,camP:{value:this.camera.position},pic:{value:null},picA:{value:0},fog:{value:0}},vertexShader:'varying vec3 vP;varying vec2 v;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`varying vec3 vP;varying vec2 v;uniform sampler2D env,pic;uniform float picA,fog;uniform vec3 camP,uMon;void main(){vec3 V=normalize(camP-vP);vec3 r=reflect(-V,vec3(0.,0.,1.));vec2 u=vec2(.5-atan(r.x,-r.z)/6.2831853,acos(clamp(r.y,-1.,1.))/3.1415927);
      float f=.05+.7*pow(1.-max(V.z,0.),5.);vec3 c=texture2D(env,vec2(u.x,clamp(u.y,.02,.98)*.25)).rgb*f;if(r.x>.02){vec3 h=vP+r*(3.49-vP.x)/r.x;vec2 q=abs(h.zy-vec2(2.12,1.057))-vec2(.305,.177);c+=uMon*f*(1.-smoothstep(-.01,.01,q.x))*(1.-smoothstep(-.01,.01,q.y));}
      if(picA>0.){vec2 q=vec2(1.-v.x,v.y);c+=texture2D(pic,q).rgb*picA;}
      gl_FragColor=vec4(c+fog*vec3(.5,.6,.7),max(f*.4,max(fog,picA*.85)));}`}));
    this.glass.position.set(2.04,1.02,-.052);this.glass.renderOrder=5;this.scene.add(this.glass);this.outside('night')}
  outside(mode){this.outMode=mode;const c=this.outC,x=c.getContext('2d'),W=c.width,H=c.height;let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const day=mode==='morning',dawn=mode==='dawn';const hz=H*.40;
    let g=x.createLinearGradient(0,0,0,H*.8);const S=day?['#6fa3cf','#f1d9b4']:dawn?['#0f1d38','#6a6f8c']:['#04070f','#141c2c'];g.addColorStop(0,S[0]);g.addColorStop(1,S[1]);x.fillStyle=g;x.fillRect(0,0,W,H);
    if(!day){for(let i=0;i<120;i++){x.fillStyle=`rgba(220,230,255,${R()*(dawn?.12:.4)})`;x.fillRect(R()*W,R()*H*.4,1.4,1.4)}}
    // 月(mode moon0〜2: 街が消え、月がNEMUの顔になる)
    const mz={moon0:0,moon1:1,moon2:2}[mode];const drk=mz!==undefined;
    if(drk){x.fillStyle='#020308';x.fillRect(0,0,W,H)}
    const moon=()=>{const mx=drk?W*[.575,.592,.515][mz]:W*.60,my=drk?[H*.305,H*.312,H*.42][mz]:H*.300,r=drk?[58,84,540][mz]:30;const h=x.createRadialGradient(mx,my,r*.25,mx,my,r*(drk?2.2:6));h.addColorStop(0,'rgba(255,240,205,.55)');h.addColorStop(1,'rgba(255,240,205,0)');x.fillStyle=h;x.fillRect(0,0,W,H);
      if(drk){const q=x.createRadialGradient(mx-r*.3,my-r*.3,r*.1,mx,my,r);q.addColorStop(0,'#f6efdc');q.addColorStop(1,'#c4b48c');x.fillStyle=q}else x.fillStyle=dawn?'#e9e2cc':'#fff3d2';x.beginPath();x.arc(mx,my,r,0,7);x.fill();
      x.fillStyle='rgba(150,130,95,.26)';for(const[a,b,k]of[[-.28,-.2,.28],[.24,.12,.36],[-.12,.44,.2],[.4,-.42,.15],[-.55,.3,.14]]){x.beginPath();x.arc(mx+a*r,my+b*r,k*r,0,7);x.fill()}
      if(drk){x.strokeStyle='#1d1712';x.fillStyle='#030303';x.lineCap='round';for(const s of[-1,1]){if(mz===0){x.lineWidth=r*.055;x.beginPath();x.arc(mx+s*r*.36,my-r*.09,r*.15,Math.PI*.14,Math.PI*.86);x.stroke()}else{x.beginPath();x.ellipse(mx+s*r*.36,my-r*.04,r*.16,r*.21,0,0,7);x.fill()}}
        if(mz<2){x.lineWidth=r*.045;x.beginPath();x.arc(mx,my+r*.2,r*.13,Math.PI*.18,Math.PI*.82);x.stroke()}else{x.fillStyle='#120806';x.beginPath();x.ellipse(mx,my+r*.42,r*.15,r*.26,0,0,7);x.fill()}}};
    if(!day)moon();
    // 遠景の街
    if(!drk)for(let i=0;i<40;i++){const w=40+R()*90,h=20+R()*90,px=R()*W;x.fillStyle=day?`rgba(120,140,160,.55)`:dawn?'#1d2438':drk?'#030408':'#0a0f1a';x.fillRect(px,hz+30-h,w,h+80);if(!day&&!drk)for(let k=0;k<5;k++){x.fillStyle=R()<.35?'rgba(255,214,150,.5)':'rgba(0,0,0,0)';x.fillRect(px+R()*w,hz+30-R()*h,3,4)}}
    // 向かいのアパート
    const bx=70,bw=W-140,by=hz,fl=6,fh=100,cols=9,cw=bw/cols;
    x.fillStyle=day?'#c9bfae':dawn?'#3a3f4f':'#1a1f29';x.fillRect(bx,by,bw,H-by);x.fillStyle=day?'#b3a896':dawn?'#2e3342':'#12161e';x.fillRect(bx-8,by-12,bw+16,16);
    const all=false;
    for(let f=0;f<fl;f++)for(let k=0;k<cols;k++){const wx=bx+k*cw+12,wy=by+f*fh+16,ww=cw-24,wh=62;const lit=!day&&R()<(dawn?.10:.24)&&!drk,hue=R();
      x.fillStyle=day?'#8c9aa6':dawn?'#1b2130':'#0b0e14';x.fillRect(wx,wy,ww,wh);
      if(lit){const gg=x.createLinearGradient(0,wy,0,wy+wh);if(all){gg.addColorStop(0,'#a9c4dc');gg.addColorStop(1,'#dfeeff')}else{gg.addColorStop(0,hue<.6?'#e8b877':'#b9c8cf');gg.addColorStop(1,hue<.6?'#f7d9a0':'#d9e4e6')}x.globalAlpha=all?1:.8;x.fillStyle=gg;x.fillRect(wx,wy,ww,wh);x.globalAlpha=1;
        if(R()<.5){x.fillStyle='rgba(60,40,20,.35)';x.fillRect(wx,wy,ww*(.2+R()*.4),wh)}}
      else if(R()<.4){x.fillStyle=day?'rgba(240,235,220,.6)':'rgba(255,255,255,.03)';x.fillRect(wx+4,wy+4,ww*.45,wh-4)}
      x.strokeStyle=day?'#7b756a':'#0a0c11';x.lineWidth=3;x.strokeRect(wx,wy,ww,wh);x.beginPath();x.moveTo(wx+ww/2,wy);x.lineTo(wx+ww/2,wy+wh);x.stroke();
      // 手すりと室外機
      x.fillStyle=day?'rgba(170,160,145,.95)':dawn?'#2a2f3d':'#151a23';x.fillRect(bx+k*cw+4,wy+wh-22,cw-8,34);x.fillStyle=day?'#8f8778':'#0c0f15';x.fillRect(bx+k*cw+4,wy+wh-24,cw-8,3);if(R()<.35&&!all){x.fillStyle=['#5b6470','#6b4f45','#4d5b52'][R()*3|0];for(let q=0;q<4;q++)if(R()<.7)x.fillRect(bx+k*cw+14+q*22,wy+wh-20,14,22)}}
    if(drk){x.fillStyle='rgba(2,3,7,.82)';x.fillRect(0,hz,W,H-hz);if(mz===2)moon()}
    if(day){const s=x.createRadialGradient(W*.72,H*.30,10,W*.72,H*.30,620);s.addColorStop(0,'rgba(255,240,205,.95)');s.addColorStop(1,'rgba(255,220,160,0)');x.fillStyle=s;x.fillRect(0,0,W,H)}
    this.outT.needsUpdate=true;this.outU.map.value=this.outT;this.out.position.z=-15;this.out.scale.set(1,1,1);this.out.position.y=1.2;this.outU.k.value=day?2.4:dawn?1.0:drk?[1.0,1.15,1.35][mz]:.85}
  // 部屋そのものを撮って窓の外に置く
  outsideRoom(render){this.rtRoom=this.rtRoom||new THREE.WebGLRenderTarget(960,720,{type:THREE.HalfFloatType});const c=new THREE.PerspectiveCamera(66,960/720,.05,30);c.position.set(1.15,1.5,.5);c.lookAt(3.2,.85,3.2);
    this.out.visible=false;this.glass.visible=false;const p=this.camera;this.scene.updateMatrixWorld();c.updateMatrixWorld();this.r.setRenderTarget(this.rtRoom);this.r.setClearColor(0,1);this.r.clear();this.r.render(this.scene,c);this.r.setRenderTarget(null);this.out.visible=true;this.glass.visible=true;
    this.outMode='room';this.outU.map.value=this.rtRoom.texture;this.outU.k.value=.8;this.out.position.set(2.04,1.35,-2.6);this.out.scale.set(.185,.21,1)}
  // 部屋のカメラの映像。粗く、暗く、少し遅れて届く
  feed(cv,P,L,fov=66,gain=5){const W=320,H=186,R=this.rtF||(this.rtF=new THREE.WebGLRenderTarget(W,H)),b=this.bufF||(this.bufF=new Uint8Array(W*H*4)),c=this.camF||(this.camF=new THREE.PerspectiveCamera(fov,W/H,.05,30));c.fov=fov;c.updateProjectionMatrix();deformJS(c.position.set(...P));c.lookAt(deformJS(new THREE.Vector3(...L)));this.scene.updateMatrixWorld();c.updateMatrixWorld();
    const r=this.r;r.setRenderTarget(R);r.setClearColor(0,1);r.clear();r.render(this.scene,c);r.readRenderTargetPixels(R,0,0,W,H,b);r.setRenderTarget(null);if(cv.width!==W){cv.width=W;cv.height=H}const x=cv.getContext('2d'),I=x.createImageData(W,H),d=I.data;
    for(let y=0;y<H;y++)for(let i=0;i<W;i++){const s=((H-1-y)*W+i)*4,o=(y*W+i)*4,l=(b[s]*.3+b[s+1]*.59+b[s+2]*.11)/255;const v=255*Math.pow(Math.min(1,l*gain),.62)+(Math.random()-.5)*26;d[o]=v*.80;d[o+1]=v*.96;d[o+2]=v*.90;d[o+3]=255}x.putImageData(I,0,0)}
  resetOutPos(){this.out.position.set(2.04,1.2,-15);this.out.scale.set(1,1,1)}
  // 点Pにいちばん近い、向きNの面のライトマップ座標(重心補間)
  lmAt(P,N,mat){let bd=1e9,out=[0,0];const v=[[0,0,0],[0,0,0],[0,0,0]];for(const c of this.g.static.children){if(mat&&c.userData.m!==mat)continue;const G=c.geometry,p=G.attributes.position.array,l=G.attributes.lmuv,ix=G.index.array;for(let i=0;i<ix.length;i+=3){for(let k=0;k<3;k++)for(let j=0;j<3;j++)v[k][j]=p[ix[i+k]*3+j]/2048-8-P[j];
      const[A,B,C]=v,e=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],f=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];const n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],L=Math.hypot(...n);if(L<1e-7||Math.abs(n[0]*N[0]+n[1]*N[1]+n[2]*N[2])<L*.9)continue;
      const ee=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],ff=f[0]*f[0]+f[1]*f[1]+f[2]*f[2],ef=e[0]*f[0]+e[1]*f[1]+e[2]*f[2],a1=-(A[0]*e[0]+A[1]*e[1]+A[2]*e[2]),a2=-(A[0]*f[0]+A[1]*f[1]+A[2]*f[2]),D=ee*ff-ef*ef;let s=(a1*ff-a2*ef)/D,t=(a2*ee-a1*ef)/D;s=Math.max(0,Math.min(1,s));t=Math.max(0,Math.min(1-s,t));
      const d=Math.hypot(A[0]+e[0]*s+f[0]*t,A[1]+e[1]*s+f[1]*t,A[2]+e[2]*s+f[2]*t);if(d<bd){bd=d;const q=[ix[i],ix[i+1],ix[i+2]],w=[1-s-t,s,t];out=[0,0];for(let k=0;k<3;k++){out[0]+=l.getX(q[k])*w[k];out[1]+=l.getY(q[k])*w[k]}}}}return out}
  // ベイクで光が入らなかった面を、近くの面の明るさで補う
  patch(){const fix=(me,test,uv)=>{const p=me.geometry.attributes.position,l=me.geometry.attributes.lmuv,w=me.parent.position;for(let i=0;i<p.count;i++){const q=[p.getX(i)/2048-8+w.x,p.getY(i)/2048-8+w.y,p.getZ(i)/2048-8+w.z];if(test(q)){const u=typeof uv==='function'?uv(q):uv;l.setXY(i,u[0],u[1])}}l.needsUpdate=true};
    const wall=this.lmAt([1.30,1.99,4.9],[0,0,1]);for(const k in this.g)for(const me of this.g[k].children){if(k.startsWith('clock_')||me.userData.m==='ph_wall_clock')fix(me,()=>true,wall);
      if(k==='static'&&me.userData.m==='cushion')fix(me,q=>q[1]<.3&&q[2]>1.1&&q[0]>1,this.lmAt([1.9,.02,1.93],[0,1,0]));
      if(k==='static'&&me.userData.m==='bedsheet')fix(me,q=>q[0]>.9&&q[0]<1.3&&q[1]>1&&q[2]>4.7,wall)}
    for(const k of['closetA','closetB'])this.g[k].userData.home.y=this.g[k].position.y=.006}
  // 実行時に置く箱型の小物。近くの面のライトマップ値を借りて部屋になじませる
  prop(id,[x,y,z],[sx,sy,sz],{col=[.5,.5,.5],rough=.7,tex=null,ry=0,near=null,up=1}={}){if(this.g[id])return this.g[id];const uv=this.lmAt(near||[x,y,z],up?[0,1,0]:[0,0,-1]);
    const b=new THREE.BoxGeometry(sx,sy,sz),k=b.attributes.position.count,P=new Float32Array(k*3),Nn=new Float32Array(k*3),L=new Float32Array(k*2),T=new Float32Array(k*2);for(let i=0;i<k;i++){for(let j=0;j<3;j++){P[i*3+j]=(b.attributes.position.array[i*3+j]+8)*2048;Nn[i*3+j]=(b.attributes.normal.array[i*3+j]*127+128)/255}L[i*2]=uv[0];L[i*2+1]=uv[1];T[i*2]=b.attributes.uv.array[i*2]*1024/65535;T[i*2+1]=b.attributes.uv.array[i*2+1]*1024/65535}
    b.setAttribute('position',new THREE.BufferAttribute(P,3));b.setAttribute('normal',new THREE.BufferAttribute(Nn,3));b.setAttribute('uv',new THREE.BufferAttribute(T,2));b.setAttribute('lmuv',new THREE.BufferAttribute(L,2));
    const m=new THREE.ShaderMaterial({uniforms:{...U,col:{value:V3(...col)},tint:{value:V3(1,1,1)},rough:{value:rough},spec:{value:.04},ns:{value:0},camP:{value:this.camera.position},emi:{value:V3()},uvs:{value:1},uNoDef:{value:0}},vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide,defines:tex?{MAP:1}:{}});
    if(tex){const t=new THREE.CanvasTexture(tex);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;m.uniforms.map={value:t}}
    const g=new THREE.Group(),me=new THREE.Mesh(b,m);me.frustumCulled=false;g.add(me);g.position.set(x,y,z);g.rotation.y=ry;g.userData.home=g.position.clone();this.scene.add(g);this.g[id]=g;return g}
  // ── NEMUの姿: 主人公のコート + 月の顔 + 配線
  figure(f){const g=this.fig=new THREE.Group();this.figU={uOpen:{value:0},uMouth:{value:0},uFace:{value:.9},uAmb:{value:V3(.01,.012,.016)},uKey:{value:V3()},uKeyP:{value:V3(3.4,1.1,2.12)},uFP:{value:V3()}};
    const C={coat:[.060,.055,.048,.95],face:[.85,.80,.66,.5],cable:[.012,.012,.014,.3]};
    for(const[k,o]of Object.entries(f)){const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.BufferAttribute(b64(o.pos,Float32Array),3));b.setAttribute('normal',new THREE.BufferAttribute(b64(o.nor,Int8Array),3,true));b.setAttribute('uv',new THREE.BufferAttribute(b64(o.uv,Float32Array),2));b.setIndex(new THREE.BufferAttribute(b64(o.idx,Uint16Array),1));
      const c=C[k];const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,defines:{[k.toUpperCase()]:1},uniforms:{...U,...this.figU,col:{value:V3(c[0],c[1],c[2])},ro:{value:c[3]},camP:{value:this.camera.position}},
        vertexShader:`uniform float uTime;varying vec3 vP,vN,vL;varying vec2 vU;void main(){vec3 p=position;vL=p;vU=uv;
          #ifdef CABLE
          float s=1.-smoothstep(.5,1.1,abs(p.y-.62));p.x+=s*.010*sin(uTime*2.1+p.z*31.+p.x*23.);p.z+=s*.008*sin(uTime*1.7+p.x*37.);
          #endif
          p.x+=.006*sin(uTime*.7)*p.y;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader:`varying vec3 vP,vN,vL;varying vec2 vU;uniform vec3 col,uAmb,uKey,uKeyP,uFlashP,uFlashD,camP,uFP;uniform float ro,uFlash,uDark,uFace,uOpen,uMouth;
        float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(camP-vP);vec3 al=col;
        #ifdef COAT
          al*=.82+.3*h(floor(vec2(vL.x+vL.z,vL.y)*420.));float fx=(vL.x+vL.z)*90.,fy=vL.y*90.;N=normalize(N+.10*vec3(sin(fx+fy),sin(fy*1.3),sin(fx-fy)));
        #endif
        vec3 c=al*uAmb;vec3 L=uKeyP-vP;float d2=dot(L,L);L=normalize(L);float g=2./(ro*ro*ro*ro+.002)-2.;
        vec3 H=normalize(L+V);float nl=max(dot(N,L),0.);float wr=max((dot(N,L)+.3)/1.3,0.);c+=uKey/(d2+.15)*(al*mix(nl,wr,.5)+.04*(g+8.)/25.*pow(max(dot(N,H),0.),min(g,600.))*nl);
        if(uFlash>0.){vec3 F=uFlashP-vP;float e2=dot(F,F);F=normalize(F);float k=smoothstep(.80,.97,dot(-F,uFlashD));float n2=max(dot(N,F),0.);vec3 q=normalize(F+V);c+=uFlash*k/(e2+1.3)*(al*n2+.04*(g+8.)/25.*pow(max(dot(N,q),0.),min(g,600.))*n2);}
        c+=uAmb*pow(1.-max(dot(N,V),0.),3.)*.35;
        #ifdef FACE
          vec2 p=(vU-.5)*2.;float r=length(p);vec3 m=mix(vec3(1.,.93,.76),vec3(.80,.70,.50),smoothstep(.1,1.,length(p-vec2(-.3,.3))*.8));
          m*=1.-.10*smoothstep(.30,.24,length(p-vec2(-.28,.22)))-.10*smoothstep(.40,.32,length(p-vec2(.26,-.1)));
          float ax=abs(p.x);vec2 e=vec2(ax-.36,p.y-.05);float open=1.-smoothstep(.9,1.05,length(e/vec2(.165,.20*max(uOpen,.01))));
          float arc=abs(length(e-vec2(0.,.10))-.16);float cl=(1.-smoothstep(.026,.042,arc))*step(e.y,.02)*(1.-smoothstep(.02,.12,uOpen));
          float ma=abs(length(p-vec2(0.,-.22))-.14);float sm=(1.-smoothstep(.020,.036,ma))*step(p.y,-.26)*(1.-smoothstep(.02,.15,uMouth));
          float mo=1.-smoothstep(.9,1.05,length((p-vec2(0.,-.42))/vec2(.12+.05*uMouth,.26*max(uMouth,.01))));
          float ink=max(max(open*step(.03,uOpen),cl),max(sm,mo*step(.03,uMouth)));c=c*.12*(1.-ink)+m*uFace*(1.-ink)*(1.-.35*smoothstep(.7,1.,r));
        #else
          vec3 F=uFP-vP;float fd=dot(F,F);c+=al*vec3(1.,.86,.6)*uFace*.05*max(dot(N,normalize(F))+.1,0.)/(fd+.006)*(1.-smoothstep(.02,.10,fd))*(gl_FrontFacing?1.:.8);
        #endif
        gl_FragColor=vec4(c*(1.-uDark),1.);}`});
      const me=new THREE.Mesh(b,m);me.frustumCulled=false;g.add(me)}
    g.scale.setScalar(1.12);g.visible=false;this.scene.add(g)}
  // ── 照明
  light(k,v,dur=0){this.tw=this.tw.filter(t=>t.k!==k);if(dur<=0){this.L[k]=v;return}this.tw.push({k,a:this.L[k],b:v,t:0,d:dur})}
  lights(o,dur=0){for(const k in o)this.light(k,o[k],dur)}
  sync(){const k=this.flickNow??1;G.forEach((g,i)=>{const v=this.L[g]*(g==='ceil'?k:1)*(g==='mon'?(this.monPulse??1):1);U.lc.value[i].copy(this.C[g]).multiplyScalar(v*this.lm[g].k)});
    const m=this.L.mon*(this.monPulse??1);U.uMon.value.copy(this.C.mon).multiplyScalar(m*1.1);
    this.mats.lampcover.uniforms.emi.value.copy(this.C.ceil).multiplyScalar(this.L.ceil*k*2.6);
    const w=this.mats.wool.uniforms.emi.value;w.copy(this.C.lamp).multiplyScalar(this.L.lamp*.9);
    this.figU.uKey.value.copy(this.C.mon).multiplyScalar(m*.55);const A=this.figU.uAmb.value;A.set(.006,.007,.010).multiplyScalar(1+this.L.moon*2);A.x+=this.L.ceil*k*.16+this.L.sun*.2;A.y+=this.L.ceil*k*.13+this.L.sun*.2;A.z+=this.L.ceil*k*.09+this.L.sun*.2;
    if(this.fig.visible){this.fig.updateMatrixWorld();this.figU.uFP.value.set(.022,1.487,.13).applyMatrix4(this.fig.matrixWorld)}
    const s=G.map((g,i)=>U.lc.value[i]);const sig=s.map(v=>v.x.toFixed(4)+v.z.toFixed(4)).join();if(sig!==this.last){this.last=sig;const A=this.envS,H=this.envH,h=THREE.DataUtils.toHalfFloat,n=64*128;const on=[];s.forEach((v,i)=>{if(v.x+v.y+v.z>1e-5)on.push(i)});
      for(let p=0;p<n;p++){let r=0,g=0,b=0;for(const i of on){const a=A[i],v=s[i];r+=a[p*3]*v.x;g+=a[p*3+1]*v.y;b+=a[p*3+2]*v.z}H[p*4]=h(Math.min(r,60));H[p*4+1]=h(Math.min(g,60));H[p*4+2]=h(Math.min(b,60));H[p*4+3]=15360}this.envT.needsUpdate=true}}
  flicker(d=1.2,str=1){this.fl={t:0,d,str}}
  update(dt){U.uTime.value+=dt;for(const t of this.tw){t.t+=dt;const q=Math.min(1,t.t/t.d);this.L[t.k]=t.a+(t.b-t.a)*(q*q*(3-2*q))}this.tw=this.tw.filter(t=>t.t<t.d);
    this.flickNow=1;if(this.fl){const f=this.fl;f.t+=dt;if(this.calm)this.flickNow=1-f.str*.4*Math.sin(Math.PI*Math.min(1,f.t/f.d))**2;else{const n=Math.sin(f.t*47)*Math.sin(f.t*31+1)+Math.sin(f.t*13);this.flickNow=n>.1?1:1-f.str*.93}if(f.t>f.d)this.fl=null}
    if(this.clk&&this.clockRun){this.clk.s+=dt*this.clockRun;while(this.clk.s>=60){this.clk.s-=60;this.clk.m++}while(this.clk.s<0){this.clk.s+=60;this.clk.m--}if(this.clk.m>=60){this.clk.m-=60;this.clk.h++}if(this.clk.m<0){this.clk.m+=60;this.clk.h--}const{h,m,s}=this.clk;const q=Math.abs(this.clockRun)>1.5?s:Math.floor(s);const k={...this.clk};this.setClock(h,m,q);this.clk=k}
    this.sync()}
  // カーテン 0=閉 1=開 (.12で少し隙間)
  curtain(v,dur=0){if(dur<=0){this.cv=v;this.ct=null}else this.ct={a:this.cv??0,b:v,t:0,d:dur};this.applyCurtain()}
  applyCurtain(){const s=1-.76*this.cv;this.g.curtainL.scale.x=s;this.g.curtainR.scale.x=s}
  stepCurtain(dt){if(this.ct){this.ct.t+=dt;const q=Math.min(1,this.ct.t/this.ct.d);this.cv=this.ct.a+(this.ct.b-this.ct.a)*(q*q*(3-2*q));this.applyCurtain();if(q>=1)this.ct=null}}
}
