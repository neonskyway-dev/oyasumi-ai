import * as THREE from 'three';
// ブルーム + トーンマップ + 粒子 + グリッチ + まぶた
const Q='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(r){this.r=r;this.sc=new THREE.Scene();this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);
    const M=(f,u)=>new THREE.ShaderMaterial({vertexShader:Q,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
    this.down=M(`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb;c/=8.;if(th>0.){c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.5,th*1.6,l);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},th:{value:0}});
    this.up=M(`varying vec2 v;uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(t,v+vec2(-px.x*2.,0.)).rgb+texture2D(t,v+vec2(px.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,px.y*2.)).rgb+texture2D(t,v+vec2(0.,-px.y*2.)).rgb;c+=2.*(texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb);gl_FragColor=vec4(c/12.*.85+texture2D(b,v).rgb,1.);}`,{t:{value:null},b:{value:null},px:{value:new THREE.Vector2()}});
    this.u={t:{value:null},b:{value:null},exp:{value:1},bl:{value:.10},time:{value:0},vig:{value:.55},gr:{value:.035},ca:{value:.0012},gl:{value:0},lid:{value:0},fade:{value:0},white:{value:0},sat:{value:1},warp:{value:0},asp:{value:1.6},lift:{value:0}};
    this.fin=M(`varying vec2 v;uniform sampler2D t,b;uniform float exp,bl,time,vig,gr,ca,gl,lid,fade,white,sat,warp,asp,lift;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    vec3 aces(vec3 x){x*=.72;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=v,c=v-.5;float r2=dot(c,c);
      if(warp>0.){u+=c*r2*warp*(.6+.4*sin(time*1.3))+.012*warp*vec2(sin(u.y*9.+time*2.1),cos(u.x*8.+time*1.7));}
      if(gl>0.){float T=floor(time*22.);float b1=floor(u.y*mix(9.,34.,h(vec2(T,3.))));float k=h(vec2(b1,T));if(k<gl*.55)u.x+=(h(vec2(b1,T+7.))-.5)*.32*gl;float b2=floor(u.x*14.)+floor(u.y*9.)*20.;if(h(vec2(b2,T+2.))<gl*.10)u+=(vec2(h(vec2(b2,T)),h(vec2(b2,T+1.)))-.5)*.3;}
      vec2 o=c*(ca+gl*.012+r2*ca*4.);vec3 x=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b);x+=texture2D(b,u).rgb*bl;
      x*=exp;x=aces(x);float l=dot(x,vec3(.3,.59,.11));x=mix(vec3(l),x,sat);x=pow(x,vec3(1./2.2));x+=lift*vec3(.5,.7,.9);
      x*=1.-vig*smoothstep(.12,.72,r2*1.35);float g=h(v*vec2(913.,517.)+fract(time*7.13))-.5;x+=g*gr*(1.2-l);
      if(gl>.3&&h(vec2(floor(time*18.),1.))<gl*.12)x=1.-x;
      if(lid>0.){float e=(1.-lid)*.62;float y=abs(v.y-.5)+c.x*c.x*.34*(1.-lid*.6);x*=1.-smoothstep(e-.07,e+.02,y);}
      x=mix(x,vec3(.98,.97,.94),white);x*=1.-fade;gl_FragColor=vec4(x+(h(v*711.3+time)-.5)/255.,1.);}`,this.u);
    this.bloom=true;this.ms=4}
  size(w,h){const o={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false};[this.rt,...(this.m||[]),...(this.n||[])].forEach(t=>t&&t.dispose());this.rt=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:true,samples:this.ms});this.m=[];this.n=[];for(let i=0,a=w,b=h;i<5;i++){a=Math.max(4,a>>1);b=Math.max(4,b>>1);this.m.push(new THREE.WebGLRenderTarget(a,b,o));this.n.push(new THREE.WebGLRenderTarget(a,b,o))}this.u.asp.value=w/h}
  pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.sc,this.cam)}
  render(scene,cam,dt){const r=this.r,u=this.u;u.time.value=(u.time.value+dt)%1000;r.setRenderTarget(this.rt);r.setClearColor(0,1);r.clear();r.render(scene,cam);
    const N=this.bloom?5:3;let s=this.rt;for(let i=0;i<N;i++){const d=this.down.uniforms;d.t.value=s.texture;d.px.value.set(1/s.width,1/s.height);d.th.value=i?0:.55;this.pass(this.down,this.m[i]);s=this.m[i]}
    for(let i=N-2;i>=0;i--){const d=this.up.uniforms;const a=i===N-2?this.m[N-1]:this.n[i+1];d.t.value=a.texture;d.b.value=this.m[i].texture;d.px.value.set(.5/a.width,.5/a.height);this.pass(this.up,this.n[i])}
    u.t.value=this.rt.texture;u.b.value=this.n[0].texture;this.pass(this.fin,null)}
}
