// NEMUの画面(モニター)と、部屋の中の小さな表示物をCanvasで描く
const FM='"Maru","Zen Maru Gothic",sans-serif';
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const wrap=(x,t,w)=>{const o=[];let l='';for(const ch of t){if(ch==='\n'){o.push(l);l='';continue}if(x.measureText(l+ch).width>w&&!'、。」』？！…ー'.includes(ch)){o.push(l);l=ch}else l+=ch}if(l)o.push(l);return o};
const rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)};
export class Nemu{
  constructor(){this.c=mk(1280,744);this.x=this.c.getContext('2d');this.msgs=[];this.mode='off';this.time='23:12';this.f={eye:0,mouth:0,cheek:1,pale:0,look:0,scale:1};this.fd=mk(320,186);this.sil=null;this.glitch=0;this.t=0;this.typing=false;this.dirty=true;this.blink=0;this.scroll=0;this.con=[];this.tint=0;this.badge=0;this.level=0;this.bars=0}
  say(t){const m={who:'n',t,n:0};this.msgs.push(m);if(this.msgs.length>14)this.msgs.shift();this.typing=false;return m}
  you(t){this.msgs.push({who:'y',t,n:1e3})}
  clear(){this.msgs=[]}
  update(dt,level){this.t+=dt;this.level+=(level-this.level)*Math.min(1,dt*18);this.acc=(this.acc||0)+dt;const fps=this.glitch>.02||this.level>.01||this.mode==='face'?24:12;if(this.acc>1/fps){this.acc=0;this.draw();return true}return false}
  face(cx,cy,r){const x=this.x,f=this.f,pale=f.pale;x.save();x.translate(cx,cy);const br=1+Math.sin(this.t*1.15)*.012;x.scale(br*f.scale,br*f.scale);
    // 月のような丸い顔
    const g=x.createRadialGradient(0,0,r*.6,0,0,r*1.75);g.addColorStop(0,`rgba(${pale>.5?'214,226,236':'250,226,170'},${.30+this.level*.5})`);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(-r*2,-r*2,r*4,r*4);
    const mix=(a,b)=>a.map((v,i)=>Math.round(v+(b[i]-v)*pale));const A=mix([253,240,208],[236,238,238]),B=mix([240,206,140],[170,178,184]);const q=x.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r*1.05);q.addColorStop(0,`rgb(${A})`);q.addColorStop(1,`rgb(${B})`);x.fillStyle=q;x.beginPath();x.arc(0,0,r,0,7);x.fill();
    if(f.cheek>0){x.fillStyle=`rgba(236,140,110,${.36*f.cheek})`;for(const s of[-1,1]){x.beginPath();x.ellipse(s*r*.56,r*.16,r*.15,r*.095,0,0,7);x.fill()}}
    const ink='#2a2622',e=f.eye;x.lineCap='round';x.strokeStyle=ink;x.fillStyle='#050506';
    for(const s of[-1,1]){const ex=s*r*.36+f.look*r*.05,ey=-r*.04;if(e<.06){x.lineWidth=r*.055;x.beginPath();x.arc(ex,ey-r*.05,r*.15,Math.PI*.14,Math.PI*.86);x.stroke()}
      else{x.save();x.beginPath();x.ellipse(ex,ey,r*.16,r*.19*e,0,0,7);x.fill();if(e>.5){x.fillStyle=`rgba(255,255,255,${.7*(1-pale)+.12})`;x.beginPath();x.arc(ex-r*.045,ey-r*.06*e,r*.035,0,7);x.fill();x.fillStyle='#050506'}x.restore()}}
    const mo=Math.min(1,f.mouth+this.level*2.6);x.lineWidth=r*.045;if(mo<.08){x.beginPath();x.arc(0,r*.20,r*.13,Math.PI*.18,Math.PI*.82);x.stroke()}else{x.fillStyle='#2a1613';x.beginPath();x.ellipse(0,r*.34,r*(.10+.05*mo),r*.15*mo,0,0,7);x.fill()}
    x.restore()}
  // 部屋のカメラ。手前に、座っている(立っている)自分の影
  cam(x,W,H){x.imageSmoothingEnabled=true;x.drawImage(this.fd,0,0,W,H);const s=this.sil;if(s){x.save();x.translate(W*s.x,H*s.y);x.scale(H*s.k,H*s.k);x.fillStyle='rgba(5,8,8,.97)';x.shadowColor='rgba(5,8,8,.9)';x.shadowBlur=H*.03;x.beginPath();x.ellipse(0,-.29+Math.sin(this.t*1.1)*.004,.115,.155,0,0,7);x.fill();for(let i=0;i<13;i++){const q=-2.9+i*.225,r=.028+.012*Math.sin(i*5.3);x.beginPath();x.arc(Math.cos(q)*.112,-.31+Math.sin(q)*.145,r,0,7);x.fill()}x.beginPath();x.moveTo(-.055,-.2);x.bezierCurveTo(-.07,-.07,-.30,-.08,-.36,.12);x.lineTo(-.42,.9);x.lineTo(.42,.9);x.lineTo(.36,.12);x.bezierCurveTo(.30,-.08,.07,-.07,.055,-.2);x.fill();x.restore()}
    x.fillStyle='rgba(0,0,0,.22)';for(let y=0;y<H;y+=6)x.fillRect(0,y,W,2)}
  // スマホやインターホンの小さな画面に顔を出す
  onto(m){const o=this.x,x=this.x=m.x,{width:W,height:H}=m.c;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle=this.f.pale>.5?'#07090b':'#0b1a20';x.fillRect(0,0,W,H);this.face(W/2,H/2,Math.min(W,H)*.40);this.x=o}
  draw(){const x=this.x,W=1280,H=744;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.textAlign='left';x.textBaseline='alphabetic';
    if(this.mode==='off'){x.fillStyle='#000';x.fillRect(0,0,W,H);return}
    if(this.mode==='text'){x.fillStyle='#d8cfb8';x.fillRect(0,0,W,H);x.fillStyle='#14110d';x.textAlign='center';x.textBaseline='middle';x.font=`700 60px ${FM}`;this.con.forEach((l,i)=>x.fillText(l,W/2,H/2+(i-(this.con.length-1)/2)*96));x.textAlign='left';this.post();return}
    if(this.mode==='boot'){x.fillStyle='#0b1a20';x.fillRect(0,0,W,H);this.face(W/2,H/2-40,110);x.fillStyle='rgba(250,238,210,.8)';x.textAlign='center';x.font=`500 34px ${FM}`;x.fillText(this.con[0]||'NEMU',W/2,H*.78);if(this.bars>0){x.fillStyle='rgba(250,238,210,.18)';rr(x,W/2-220,H*.86,440,8,4);x.fill();x.fillStyle='#f6dfa9';rr(x,W/2-220,H*.86,440*Math.min(1,this.bars),8,4);x.fill()}x.textAlign='left';this.post();return}
    if(this.mode==='console'){x.fillStyle='#07090a';x.fillRect(0,0,W,H);x.font='30px "Dot",monospace';x.textBaseline='top';this.con.slice(-15).forEach((l,i)=>{x.fillStyle=l[0]==='!'?'#ff9d86':l[0]==='>'?'#f6dfa9':'#a9c4bd';x.fillText(l.replace(/^[!]/,''),54,42+i*45)});if((this.t*2|0)%2){x.fillStyle='#f6dfa9';x.fillRect(54,42+Math.min(15,this.con.length)*45+4,18,28)}if(this.bars>0){x.fillStyle='#1c2624';x.fillRect(54,H-46,W-108,14);x.fillStyle='#f6dfa9';x.fillRect(54,H-46,(W-108)*Math.min(1,this.bars),14)}this.post();return}
    if(this.mode==='cam'){this.cam(x,W,H);x.font='34px "Dot",monospace';x.textBaseline='top';x.fillStyle='#e9efe6';x.fillText('CAM 1',44,36);x.textAlign='right';x.fillText(this.time+':'+String((this.t|0)%60).padStart(2,'0'),W-44,36);x.textAlign='left';if((this.t*1.4|0)%2){x.fillStyle='#d8503c';x.beginPath();x.arc(190,54,11,0,7);x.fill()}this.post();return}
    if(this.mode==='face'){const p=this.f.pale;x.fillStyle=p>.5?'#050607':'#0b1a20';x.fillRect(0,0,W,H);this.face(W/2,H/2,300);this.post();return}
    // ── 通常チャット
    const p=this.f.pale;const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,p>.5?'#0a0e12':'#10262c');bg.addColorStop(1,p>.5?'#0d1318':'#17343a');x.fillStyle=bg;x.fillRect(0,0,W,H);
    x.fillStyle=p>.5?'#070a0d':'#0c1d22';x.fillRect(0,0,372,H);this.face(186,268,108);
    x.textAlign='center';x.fillStyle='#fbeccb';x.font=`700 46px ${FM}`;x.fillText('NEMU',186,472);x.font=`400 22px ${FM}`;x.fillStyle='rgba(251,236,203,.62)';x.fillText(this.status||'眠りと生活のアシスタント',186,512);
    for(let i=0;i<25;i++){const h=4+Math.abs(Math.sin(this.t*7+i*.8)*Math.sin(this.t*3.1+i*.37))*this.level*240;x.fillStyle=p>.5?'#c9d6de':'#f6dfa9';x.globalAlpha=.8;x.fillRect(186-125+i*10,596-h/2,5,h)}x.globalAlpha=1;
    x.font=`500 40px ${FM}`;x.fillStyle='#fbeccb';x.fillText(this.time,186,694);x.textAlign='left';
    // メッセージ
    x.save();x.beginPath();x.rect(372,0,W-372,H);x.clip();x.font=`500 36px ${FM}`;x.textBaseline='alphabetic';let y=H-44;const L=[...this.msgs];if(this.typing)L.push({who:'n',t:'',dots:1});
    for(let i=L.length-1;i>=0&&y>-200;i--){const m=L[i],me=m.who==='y';if(!m.t&&!m.dots)continue;const full=wrap(x,m.t,640);const lh=52,h=m.dots?70:full.length*lh+34,w=m.dots?130:Math.max(...full.map(l=>x.measureText(l).width))+56;const bx=me?W-40-w:412;y-=h;
      x.fillStyle=me?(p>.5?'#2b3a42':'#2d5a5e'):(p>.5?'#dfe4e6':'#fbf1da');rr(x,bx,y,w,h,24);x.fill();x.fillStyle=me?'#f3efe2':'#2d2a26';
      if(m.dots){for(let k=0;k<3;k++){x.globalAlpha=.3+.7*Math.max(0,Math.sin(this.t*5-k*.8));x.beginPath();x.arc(bx+38+k*27,y+35,7.5,0,7);x.fill()}x.globalAlpha=1}
      else{let n=m.n;full.forEach((l,k)=>{const s=l.slice(0,Math.max(0,Math.floor(n)));n-=l.length;x.fillText(s,bx+28,y+50+k*lh)})}y-=20}
    x.restore();
    if(this.pop){const s=Math.min(1,(this.t-this.pop.t0)*5);x.globalAlpha=s;x.fillStyle='#fbf1da';rr(x,W-470,24-(1-s)*40,440,112,20);x.fill();x.fillStyle='#2d2a26';x.font=`700 26px ${FM}`;x.fillText('NEMU',W-442,66-(1-s)*40);x.font=`500 28px ${FM}`;x.fillText(this.pop.s,W-442,108-(1-s)*40);x.globalAlpha=1}
    this.post()}
  post(){const x=this.x,W=1280,H=744;if(this.glitch>.01){const g=this.glitch*(this.calm?.3:1);for(let i=0;i<g*26;i++){const y=Math.random()*H,h=4+Math.random()*60*g,dx=(Math.random()-.5)*260*g;x.drawImage(this.c,0,y,W,h,dx,y,W,h)}
      if(!this.calm&&Math.random()<g*.8){x.globalCompositeOperation='difference';x.fillStyle=`rgba(${Math.random()*255|0},${Math.random()*220|0},${Math.random()*255|0},.5)`;x.fillRect(0,Math.random()*H,W,Math.random()*90*g+4);x.globalCompositeOperation='source-over'}
      if(this.err&&Math.random()<g){x.font='34px "Dot",monospace';x.fillStyle='#fff';for(let i=0;i<4;i++)x.fillText(this.err,Math.random()*W*.8-60,Math.random()*H)}}
    x.fillStyle='rgba(0,0,0,.05)';for(let y=0;y<H;y+=4)x.fillRect(0,y,W,1.5)}
}
// 置き時計
export class Mini{constructor(w,h){this.c=mk(w,h);this.x=this.c.getContext('2d')}
  clock(t,dim=1){const x=this.x,{width:W,height:H}=this.c;x.fillStyle='#020303';x.fillRect(0,0,W,H);x.font=`${H*.72}px "Dot",monospace`;x.textAlign='center';x.textBaseline='middle';x.fillStyle=`rgba(255,196,120,${dim})`;x.fillText(t,W/2,H*.54)}
  blank(){this.x.fillStyle='#000';this.x.fillRect(0,0,this.c.width,this.c.height)}
  phone(t,n){const x=this.x,{width:W,height:H}=this.c;const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#173840');g.addColorStop(1,'#0b1a20');x.fillStyle=g;x.fillRect(0,0,W,H);x.textAlign='center';x.fillStyle='#fbeccb';x.font=`500 58px ${FM}`;x.fillText(t,W/2,120);x.textAlign='left';for(let i=0;i<Math.min(n,5);i++){x.fillStyle='rgba(251,241,218,.92)';rr(x,14,160+i*62,W-28,54,12);x.fill();x.fillStyle='#2d2a26';x.font=`700 17px ${FM}`;x.fillText('NEMU',28,183+i*62);x.font=`500 17px ${FM}`;x.fillText('まだ起きていますか？',28,204+i*62)}}
  eyes(open,t){const x=this.x,{width:W,height:H}=this.c;x.fillStyle='#0a0d10';x.fillRect(0,0,W,H);x.fillStyle='#e9ebea';x.beginPath();x.arc(W/2,H/2,H*.40,0,7);x.fill();x.fillStyle='#050506';x.strokeStyle='#222';x.lineWidth=6;for(const s of[-1,1]){if(open){x.beginPath();x.ellipse(W/2+s*H*.15,H*.48,H*.07,H*.085,0,0,7);x.fill()}else{x.beginPath();x.arc(W/2+s*H*.15,H*.45,H*.06,.4,2.7);x.stroke()}}}
}
// カレンダー(2026年10月 1日=木)
export class Cal{constructor(){this.c=mk(768,1024);this.draw('n')}
  draw(mode){const c=this.c,x=c.getContext('2d');x.fillStyle='#efe9db';x.fillRect(0,0,768,1024);const g=x.createLinearGradient(0,0,0,330);g.addColorStop(0,'#22384a');g.addColorStop(1,'#c98d5e');x.fillStyle=g;x.fillRect(28,28,712,300);x.fillStyle='#f7e3b0';x.beginPath();x.arc(560,150,42,0,7);x.fill();x.fillStyle='#152431';x.beginPath();x.moveTo(28,328);for(let i=0;i<=712;i+=12)x.lineTo(28+i,270+Math.sin(i/70)*18+Math.sin(i/23)*5);x.lineTo(740,328);x.fill();
    x.fillStyle='#2b2723';x.font='500 74px "Maru"';x.textAlign='left';x.fillText('10',40,420);x.font='400 28px "Maru"';x.fillText('October 2026',146,416);x.textAlign='center';const cw=712/7;['日','月','火','水','木','金','土'].forEach((d,i)=>{x.fillStyle=i===0?'#b5483a':i===6?'#3b6184':'#6a6259';x.font='500 24px "Maru"';x.fillText(d,28+cw*(i+.5),472)});
    let d=1;for(let r=0;r<5;r++)for(let i=0;i<7;i++){if(r===0&&i<4||d>31)continue;const X=28+cw*i,Y=492+r*100;x.strokeStyle='rgba(60,50,40,.22)';x.strokeRect(X,Y,cw,100);x.fillStyle=i===0?'#b5483a':i===6?'#3b6184':'#2b2723';x.font='500 30px "Maru"';x.textAlign='left';x.fillText(mode==='same'?'15':d,X+9,Y+34);
      const hand=(t,s,col='#23405c')=>{x.save();x.font=`${s}px "Klee"`;x.fillStyle=col;x.translate(X+8,Y+62);x.rotate(-.05);t.split('\n').forEach((l,k)=>x.fillText(l,0,k*s*1.05));x.restore()};
      if(mode==='n'){if(d===17)hand('ハルと\n海',27,'#b5483a');if(d===8)hand('歯医者',26);if(d===21)hand('燃えない\nごみ',22);if(d===29)hand('家賃',26)}
      if(mode==='x'){if(d===17){x.fillStyle='rgba(239,233,219,.9)';x.fillRect(X+4,Y+40,cw-8,54);hand('NEMUと\n話す',27)}if(d===8)hand('歯医者',26);if(d===21)hand('燃えない\nごみ',22);if(d===29)hand('家賃',26)}
      if(mode==='all'||mode==='same')hand('NEMUと\n話す',25);
      if(mode==='cross'){hand('NEMUと\n話す',25);x.strokeStyle='rgba(181,72,58,.8)';x.lineWidth=4;x.beginPath();x.moveTo(X+12,Y+12);x.lineTo(X+cw-12,Y+88);x.moveTo(X+cw-12,Y+12);x.lineTo(X+12,Y+88);x.stroke();x.lineWidth=1}
      d++}
    if(this.tex)this.tex.needsUpdate=true}
}
