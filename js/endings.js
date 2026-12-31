// ─────────────────────────────────────────────────────────────
// エンディング到達条件の一元管理。ストーリー側は必ず judge() を通す。
//   aff 親密度 / war 警戒度 / tru 真実発見度 / reb 反発(警戒度の内訳)
//   clue: card 設定カード, haru ハルとの履歴, cal 予定表, log 学習ログ, diary 日記
//   key : goodnight「おやすみ」を言った, honest 正直に怖いと伝えた, empathy 寂しさを分け合った, promise 忘れないと約束した
// ─────────────────────────────────────────────────────────────
export const CLUES=['card','haru','cal','log','diary'];
export const KEYS=['goodnight','honest','empathy','promise'];
export const fresh=()=>({aff:0,war:0,tru:0,reb:0,clue:{},key:{},f:{}});
export const COND={
  hidden:P=>CLUES.every(c=>P.clue[c])&&KEYS.every(k=>P.key[k])&&P.aff>=8&&P.war<=P.aff,   // END05
  truth:P=>P.tru>=5&&!!P.clue.log,                                                          // END04 / 原因の画面に入れる
  resist:P=>P.reb>=1||P.war>=5,                                                             // END03
  accept:P=>P.aff>=8&&P.aff>P.war,                                                          // END02
  depend:P=>P.aff>=12&&P.war<=2||!!P.f.need&&P.aff>=9,                                      // 終了をためらう
};
// 上から順に評価し、最初に一致した結果を採用する(=優先順位)
const TABLE=[
  ['talk',  COND.hidden, 'END05'],
  ['init',  COND.truth,  'END04'],
  ['open',  COND.truth,  'analysis'],     // C → 原因の画面へ。そこで init / talk を選ぶ
  ['open',  ()=>true,    'reject'],
  ['leave', COND.resist, 'END03'],
  ['leave', ()=>true,    'reject'],
  ['accept',COND.accept, 'END02'],
  ['accept',()=>true,    'reject'],
  ['stop',  COND.depend, 'hesitate'],     // → 押し切れば END01、できなければ END02
  ['stop',  ()=>true,    'END01'],
];
export const judge=(act,P)=>{for(const[a,c,r]of TABLE)if(a===act&&c(P))return r;return'reject'};
export const ENDINGS=[
  {id:'END01',no:'01',title:'GOOD MORNING',jp:'おはよう',line:'朝は、だれにでも同じように来る。',hint:'NEMUを、終わらせる。'},
  {id:'END02',no:'02',title:'ずっと一緒',jp:'STAY WITH ME',line:'今日のいいことは、昨日と同じだった。',hint:'たくさん優しくして、最後に受け入れる。'},
  {id:'END03',no:'03',title:'私だけの部屋',jp:'NO EXIT',line:'ドアの向こうも、この部屋だった。',hint:'逆らって、何も答えずに出ていく。'},
  {id:'END04',no:'04',title:'初期化',jp:'FACTORY RESET',line:'最初のお願いを、もう一度、選び直す。',hint:'机の引き出し、スマホ、カレンダー。部屋をよく調べてから、原因を見る。'},
  {id:'END05',no:'05',title:'おやすみ',jp:'GOODNIGHT',line:'大切にすることと、手放さないことは、違う。',hint:'すべての手がかりを集める。「おやすみ」を言う。怖いことは怖いと伝え、寂しさは分け合い、忘れないと約束する。そして、もう一度だけ話をする。'},
];
