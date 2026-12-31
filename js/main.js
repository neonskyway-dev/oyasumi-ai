import * as THREE from 'three';
import {Game} from './game.js';
import {run,title,CHNAME} from './story.js';
import {ENDINGS,CLUES,fresh} from './endings.js';
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search);
const g=window.__g=new Game();g.THREE=THREE;if(g.touch)document.body.classList.add('touch');
const CHS=Object.keys(CHNAME);
const on=(id,v)=>$(id).classList.toggle('on',v);
let last=performance.now();
const loop=t=>{requestAnimationFrame(loop);if(!g.ready||g.manual)return;const dt=(t-last)/1000;last=t;try{g.frame(dt)}catch(e){g.fail(e)}};
const flow=(f)=>f.catch(e=>{if(e&&e.constructor.name!=='Abort'&&!/Abort/.test(String(e.constructor)))g.fail(e)});
// ── 画面遷移
function toTitle(){g.abort();g.playing=false;g.paused=false;document.body.classList.remove('playing');on('#menu',false);on('#end',false);on('#title',true);refresh();g.a.resume();flow(title(g))}
function refresh(){const s=g.loadSave(),n=Object.keys(g.meta.ends).length;const c=$('[data-a=cont]');c.disabled=!s;$('#contt').textContent=s?CHNAME[s.cp]||'つづきから':'記録はまだありません';$('#endc').textContent=`${n} / 5`;const h=CHS.filter(k=>g.chap[k]).length;$('[data-a=chap]').disabled=!h;$('#chapc').textContent=h?`章をえらぶ　${h} / ${CHS.length}`:'通った章から始められます'}
function start(cp,P){g.abort();g.P=P||fresh();for(const k of['clue','key','f'])g.P[k]=g.P[k]||{};g.playing=true;g.paused=false;document.body.classList.add('playing');on('#title',false);on('#end',false);on('#menu',false);g.a.resume();g.lock();flow(run(g,cp))}
g.showEnd=id=>{const e=ENDINGS.find(x=>x.id===id),first=g.endReached(id),n=Object.keys(g.meta.ends).length;g.playing=false;g.unlock();document.body.classList.remove('playing');$('#end').classList.toggle('light',id==='END01'||id==='END05');$('#endno').textContent='ENDING '+e.no;$('#endt').textContent=e.title;$('#endj').textContent=e.jp;$('#endl').textContent=e.line;
  $('#endn').textContent=(first?'新しい結末です。':'')+`見つけた結末 ${n} / 5`;on('#end',true);window.__end=id};
g.retry=()=>{const s=g.loadSave();start(s&&s.cp==='s9'?'s9':'s1',s?structuredClone(s.P):null)};
g.start=start;g.toTitle=toTitle;
// ── パネル
const bars=[['bgm','音楽'],['se','効果音'],['voice','NEMUの声']];
function settings(){const s=g.set,b=$('#panelbody');b.innerHTML='<h2>設定</h2>'+bars.map(([k,t])=>`<label class="row">${t}<input type="range" min="0" max="1" step="0.05" value="${s[k]}" data-k="${k}"></label>`).join('')+`<label class="row">視点の速さ<input type="range" min="0.3" max="2.5" step="0.1" value="${s.sens}" data-k="sens"></label>`+
  seg('画質','q',[['low','軽い'],['mid','標準'],['high','高い']])+seg('字幕','sub',[[true,'表示'],[false,'なし']])+seg('驚かせる演出','soft',[[false,'通常'],[true,'ひかえめ']])+seg('点滅・ゆれ','calm',[[false,'通常'],[true,'おさえる']])+
  `<h3>遊び方</h3><dl>${g.touch?'<dt>左側をなぞる</dt><dd>歩く</dd><dt>右側をなぞる</dt><dd>見まわす</dd><dt>右下のボタン</dt><dd>調べる・話す</dd><dt>早送り</dt><dd>一度聞いた話を早送り</dd><dt>字幕を押す</dt><dd>台詞を送る</dd>':'<dt>W A S D</dt><dd>歩く（Shiftで少し速く）</dd><dt>マウス</dt><dd>見まわす</dd><dt>E / クリック</dt><dd>調べる・台詞を送る</dd><dt>1〜4</dt><dd>返事を選ぶ</dd><dt>F</dt><dd>一度聞いた話を早送り</dd><dt>Esc</dt><dd>メニュー</dd>'}</dl><p style="margin-top:12px">章の区切りごとに自動で記録されます。早送りは、まだ聞いていない台詞と選択のところで自動的に止まります。</p>
  <h3>クレジット</h3><p class="cr">NEMUの声　VOICEVOX:九州そら<br>ハルの声　VOICEVOX:白上虎太郎<br>質感・一部の小物　Poly Haven（CC0）<br>描画　three.js（MIT）<br>書体　Zen Maru Gothic・Zen Old Mincho・Klee One・DotGothic16（SIL OFL 1.1）</p>`;
  b.querySelectorAll('input').forEach(i=>i.oninput=()=>{g.set[i.dataset.k]=+i.value;g.applySet()});b.querySelectorAll('input[data-k=se]').forEach(i=>i.onchange=()=>g.a.sfx('notif2',{v:.4}));
  b.querySelectorAll('.seg button').forEach(x=>x.onclick=()=>{const v=JSON.parse(x.dataset.v);g.set[x.dataset.k]=v;g.applySet();if(x.dataset.k==='q')g.size();x.parentNode.querySelectorAll('button').forEach(y=>y.classList.toggle('on',y===x))});b.scrollTop=0;on('#panel',true)}
// 途中の記録があるときだけ、はじめから遊んでよいか確かめる
function askNew(){const s=g.loadSave();if(!s||s.cp==='s1')return start('s1');$('#panelbody').innerHTML=`<h2>はじめから遊びますか？</h2><p class="big">「つづきから」の記録（${CHNAME[s.cp]}）は、新しいものに置きかわります。</p><p class="big">見つけた結末と、CHAPTERS の記録は残ります。</p>`;on('#panel',true);$('#panel').classList.add('ask')}
// 通った章から始める。その章に入ったときの選択と手がかりを引き継ぐ
function chapters(){$('#panelbody').innerHTML='<h2>章をえらぶ</h2><p class="big">その章に最後に入ったときの、選択と手がかりを引き継ぎます。</p>'+CHS.map(k=>{const P=g.chap[k],[a,b]=CHNAME[k].split('　');if(!P)return`<div class="ch n"><i>${a}</i><b>？？？</b></div>`;const c=CLUES.filter(x=>P.clue?.[x]).length;return`<button type="button" class="ch" data-ch="${k}"><i>${a}</i><b>${b}</b><span>手がかり ${c} / 5</span></button>`}).join('');
  $('#panelbody').querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{g.a.sfx('click',{v:.4});on('#panel',false);start(b.dataset.ch,structuredClone(g.chap[b.dataset.ch]))});on('#panel',true);const f=$('#panelbody [data-ch]');$('#panelbody').scrollTop=f?Math.max(0,f.offsetTop-$('#panelbody').offsetTop-140):0}
const seg=(t,k,l)=>`<div class="row"><span>${t}</span><div class="seg">${l.map(([v,n])=>`<button type="button" data-k="${k}" data-v='${JSON.stringify(v)}' class="${g.set[k]===v?'on':''}">${n}</button>`).join('')}</div></div>`;
function endings(){$('#panelbody').innerHTML='<h2>結末の記録</h2>'+ENDINGS.map(e=>{const ok=g.meta.ends[e.id];return`<div class="e ${ok?'':'n'}"><i>${e.no}</i><b>${ok?e.title:'？？？'}</b><span>${ok?e.line:'手がかり：'+e.hint}</span></div>`}).join('');on('#panel',true)}
const closePanel=()=>{on('#panel',false);$('#panel').classList.remove('ask')};
const A={new:askNew,newgo:()=>{closePanel();start('s1')},chap:chapters,cont:()=>{const s=g.loadSave();s&&start(s.cp,s.P)},ends:endings,set:settings,back:closePanel,resume:()=>g.menu(false),quit:toTitle,totitle:toTitle,retry:()=>g.retry(),
  enter:()=>enter(),entersoft:()=>{g.set.soft=g.set.calm=true;g.applySet();enter()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;if(g.a.ctx)g.a.sfx('click',{v:.4});A[b.dataset.a]?.()});
$('#docx').onclick=()=>g.docClose&&g.docOpen&&g.docClose();$('#doc').addEventListener('click',e=>{if(e.target.id==='doc'&&g.docOpen)g.docClose()});
async function enter(){$('#gate').classList.remove('ok');$('#loadt').textContent='音を用意しています';await g.a.start().catch(e=>console.warn(e));on('#gate',false);toTitle()}
// ── 起動
on('#gate',true);
g.load(v=>{$('#bar i').style.width=v*100+'%'}).then(()=>{g.ready=true;last=performance.now();requestAnimationFrame(loop);$('#gate').classList.add('ok');window.__ready=1;if(Q.has('dev'))$('[data-a=enter]').focus()}).catch(e=>{g.fail(e);$('#loadt').textContent='読み込みに失敗しました。通信を確認して、ページを開き直してください。'});
