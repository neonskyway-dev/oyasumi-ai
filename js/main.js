import * as THREE from 'three';
import {Game} from './game.js';
import {run,title,CHNAME} from './story.js';
import {ENDINGS,fresh} from './endings.js';
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search);
const g=window.__g=new Game();g.THREE=THREE;if(g.touch)document.body.classList.add('touch');
const on=(id,v)=>$(id).classList.toggle('on',v);
let last=performance.now();
const loop=t=>{requestAnimationFrame(loop);if(!g.ready||g.manual)return;const dt=(t-last)/1000;last=t;try{g.frame(dt)}catch(e){g.fail(e)}};
const flow=(f)=>f.catch(e=>{if(e&&e.constructor.name!=='Abort'&&!/Abort/.test(String(e.constructor)))g.fail(e)});
// ── 画面遷移
function toTitle(){g.abort();g.playing=false;g.paused=false;document.body.classList.remove('playing');on('#menu',false);on('#end',false);on('#title',true);refresh();g.a.resume();flow(title(g))}
function refresh(){const s=g.loadSave(),n=Object.keys(g.meta.ends).length;const c=$('[data-a=cont]');c.disabled=!s;$('#contt').textContent=s?CHNAME[s.cp]||'つづきから':'記録はまだありません';$('#endc').textContent=`${n} / 5`}
function start(cp,P){g.abort();g.P=P||fresh();for(const k of['clue','key','f'])g.P[k]=g.P[k]||{};g.playing=true;g.paused=false;document.body.classList.add('playing');on('#title',false);on('#end',false);on('#menu',false);g.a.resume();g.lock();flow(run(g,cp))}
g.showEnd=id=>{const e=ENDINGS.find(x=>x.id===id),first=g.endReached(id),n=Object.keys(g.meta.ends).length;g.playing=false;g.unlock();document.body.classList.remove('playing');$('#end').classList.toggle('light',id==='END01'||id==='END05');$('#endno').textContent='ENDING '+e.no;$('#endt').textContent=e.title;$('#endj').textContent=e.jp;$('#endl').textContent=e.line;
  $('#endn').textContent=(first?'新しい結末です。':'')+`見つけた結末 ${n} / 5`;on('#end',true);window.__end=id};
g.retry=()=>{const s=g.loadSave();start(s&&s.cp==='s9'?'s9':'s1',s?structuredClone(s.P):null)};
g.start=start;g.toTitle=toTitle;
// ── パネル
const bars=[['bgm','音楽'],['se','効果音'],['voice','NEMUの声']];
function settings(){const s=g.set,b=$('#panelbody');b.innerHTML='<h2>設定</h2>'+bars.map(([k,t])=>`<label class="row">${t}<input type="range" min="0" max="1" step="0.05" value="${s[k]}" data-k="${k}"></label>`).join('')+`<label class="row">視点の速さ<input type="range" min="0.3" max="2.5" step="0.1" value="${s.sens}" data-k="sens"></label>`+
  seg('画質','q',[['low','軽い'],['mid','標準'],['high','高い']])+seg('字幕','sub',[[true,'表示'],[false,'なし']])+seg('恐怖演出','soft',[[false,'通常'],[true,'ひかえめ']])+
  `<h3>遊び方</h3><dl>${g.touch?'<dt>左側をなぞる</dt><dd>歩く</dd><dt>右側をなぞる</dt><dd>見まわす</dd><dt>右下のボタン</dt><dd>調べる・話す</dd><dt>字幕を押す</dt><dd>台詞を送る</dd>':'<dt>W A S D</dt><dd>歩く（Shiftで少し速く）</dd><dt>マウス</dt><dd>見まわす</dd><dt>E / クリック</dt><dd>調べる・台詞を送る</dd><dt>1〜4</dt><dd>返事を選ぶ</dd><dt>Esc</dt><dd>メニュー</dd>'}</dl><p style="margin-top:12px">章の区切りごとに自動で記録されます。</p>
  <h3>クレジット</h3><p class="cr">NEMUの声　VOICEVOX:九州そら<br>ハルの声　VOICEVOX:白上虎太郎<br>質感・一部の小物　Poly Haven（CC0）<br>描画　three.js（MIT）<br>書体　Zen Maru Gothic・Zen Old Mincho・Klee One・DotGothic16（SIL OFL 1.1）</p>`;
  b.querySelectorAll('input').forEach(i=>i.oninput=()=>{g.set[i.dataset.k]=+i.value;g.applySet()});b.querySelectorAll('input[data-k=se]').forEach(i=>i.onchange=()=>g.a.sfx('notif2',{v:.4}));
  b.querySelectorAll('.seg button').forEach(x=>x.onclick=()=>{const v=JSON.parse(x.dataset.v);g.set[x.dataset.k]=v;g.applySet();if(x.dataset.k==='q')g.size();x.parentNode.querySelectorAll('button').forEach(y=>y.classList.toggle('on',y===x))});b.scrollTop=0;on('#panel',true)}
const seg=(t,k,l)=>`<div class="row"><span>${t}</span><div class="seg">${l.map(([v,n])=>`<button type="button" data-k="${k}" data-v='${JSON.stringify(v)}' class="${g.set[k]===v?'on':''}">${n}</button>`).join('')}</div></div>`;
function endings(){$('#panelbody').innerHTML='<h2>結末の記録</h2>'+ENDINGS.map(e=>{const ok=g.meta.ends[e.id];return`<div class="e ${ok?'':'n'}"><i>${e.no}</i><b>${ok?e.title:'？？？'}</b><span>${ok?e.line:'手がかり：'+e.hint}</span></div>`}).join('');on('#panel',true)}
const A={new:()=>start('s1'),cont:()=>{const s=g.loadSave();s&&start(s.cp,s.P)},ends:endings,set:settings,back:()=>on('#panel',false),resume:()=>g.menu(false),quit:toTitle,totitle:toTitle,retry:()=>g.retry(),
  enter:()=>enter(),entersoft:()=>{g.set.soft=true;g.applySet();enter()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;if(g.a.ctx)g.a.sfx('click',{v:.4});A[b.dataset.a]?.()});
$('#docx').onclick=()=>g.docClose&&g.docOpen&&g.docClose();$('#doc').addEventListener('click',e=>{if(e.target.id==='doc'&&g.docOpen)g.docClose()});
async function enter(){$('#gate').classList.remove('ok');$('#loadt').textContent='音を用意しています';await g.a.start().catch(e=>console.warn(e));on('#gate',false);toTitle()}
// ── 起動
on('#gate',true);
g.load(v=>{$('#bar i').style.width=v*100+'%'}).then(()=>{g.ready=true;last=performance.now();requestAnimationFrame(loop);$('#gate').classList.add('ok');window.__ready=1;if(Q.has('dev'))$('[data-a=enter]').focus()}).catch(e=>{g.fail(e);$('#loadt').textContent='読み込みに失敗しました。通信を確認して、ページを開き直してください。'});
