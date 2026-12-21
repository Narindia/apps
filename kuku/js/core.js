/* ============ データ ============ */
const YOMI = {
 1:["いんいちが いち","いんにが に","いんさんが さん","いんしが し","いんごが ご","いんろくが ろく","いんしちが しち","いんはちが はち","いんくが く"],
 2:["にいちが に","ににんが し","にさんが ろく","にしが はち","にごじゅう","にろくじゅうに","にしちじゅうし","にはちじゅうろく","にくじゅうはち"],
 3:["さんいちが さん","さんにが ろく","さざんが く","さんしじゅうに","さんごじゅうご","さぶろくじゅうはち","さんしちにじゅういち","さんぱにじゅうし","さんくにじゅうしち"],
 4:["しいちが し","しにが はち","しさんじゅうに","ししじゅうろく","しごにじゅう","しろくにじゅうし","ししちにじゅうはち","しはさんじゅうに","しくさんじゅうろく"],
 5:["ごいちが ご","ごにじゅう","ごさんじゅうご","ごしにじゅう","ごごにじゅうご","ごろくさんじゅう","ごしちさんじゅうご","ごはしじゅう","ごくしじゅうご"],
 6:["ろくいちが ろく","ろくにじゅうに","ろくさんじゅうはち","ろくしにじゅうし","ろくごさんじゅう","ろくろくさんじゅうろく","ろくしちしじゅうに","ろくはしじゅうはち","ろっくごじゅうし"],
 7:["しちいちが しち","しちにじゅうし","しちさんにじゅういち","しちしにじゅうはち","しちごさんじゅうご","しちろくしじゅうに","しちしちしじゅうく","しちはごじゅうろく","しちくろくじゅうさん"],
 8:["はちいちが はち","はちにじゅうろく","はちさんにじゅうし","はちしさんじゅうに","はちごしじゅう","はちろくしじゅうはち","はちしちごじゅうろく","はっぱろくじゅうし","はっくしちじゅうに"],
 9:["くいちが く","くにじゅうはち","くさんにじゅうしち","くしさんじゅうろく","くごしじゅうご","くろくごじゅうし","くしちろくじゅうさん","くはしちじゅうに","くくはちじゅういち"]
};
const NUM=["","いち","に","さん","よん","ご","ろく","なな","はち","きゅう"];
const COLORS=[null,"#c0392b","#b45309","#8a6d00","#0b7a5c","#1d5fd0","#5f27cd","#b0268f","#0a7a62","#b3202a"];
const yomi=(a,b)=>YOMI[a][b-1];

const ANIMALS=[
 {id:"rabbit",e:"🐰",name:"うさぎ",price:0,hi:"いっしょに がんばろう！"},
 {id:"cat",e:"🐱",name:"ねこ",price:30,hi:"にゃーん！ がんばろうね"},
 {id:"dog",e:"🐶",name:"いぬ",price:30,hi:"わん！ あそぼう！"},
 {id:"frog",e:"🐸",name:"かえる",price:40,hi:"ケロケロ！ げんきだよ"},
 {id:"panda",e:"🐼",name:"パンダ",price:60,hi:"もぐもぐ… がんばるよ"},
 {id:"fox",e:"🦊",name:"きつね",price:60,hi:"コン！ まかせて！"},
 {id:"penguin",e:"🐧",name:"ペンギン",price:80,hi:"ペタペタ いこう！"},
 {id:"lion",e:"🦁",name:"ライオン",price:100,hi:"がおー！ つよいぞ！"},
 {id:"unicorn",e:"🦄",name:"ユニコーン",price:150,hi:"キラキラ すごいよ！"},
 {id:"dragon",e:"🐲",name:"ドラゴン",price:200,hi:"ぐおー！ さいきょう！"}
];
const DECOR=[
 {id:"flower",e:"🌸",name:"おはな",price:10},{id:"tree",e:"🌳",name:"おおきな き",price:20},
 {id:"house",e:"🏠",name:"おうち",price:40},{id:"rainbow",e:"🌈",name:"にじ",price:80},
 {id:"castle",e:"🏰",name:"おしろ",price:120},{id:"rocket",e:"🚀",name:"ロケット",price:150}
];
const FREEZE={price:30,max:2};
const STREAK_BONUS={3:10,7:30,14:60,30:150};
const DAILY_CAP=60, PER_LEVEL=20;
const BADGES=[
 {id:"first",e:"🌱",name:"はじめの いっぽ",how:"1かい れんしゅう する",ok:s=>s.sessions>=1},
 {id:"perfect",e:"💯",name:"ぜんぶ せいかい",how:"10もん ぜんぶ せいかい",ok:s=>Object.values(s.best).some(v=>v===10)},
 {id:"m3",e:"🥉",name:"3つの マスター",how:"3つの だんで まんてん",ok:s=>masterCount(s)>=3},
 {id:"m9",e:"🏆",name:"くく マスター",how:"9つ ぜんぶの だんで まんてん",ok:s=>masterCount(s)>=9},
 {id:"mix",e:"🌀",name:"まぜまぜ マスター",how:"ぜんぶ まぜて まんてん",ok:s=>s.best.all===10},
 {id:"s3",e:"🔥",name:"3にち れんぞく",how:"3にち つづけて れんしゅう",ok:s=>s.streak.best>=3},
 {id:"s7",e:"🌟",name:"7にち れんぞく",how:"7にち つづけて れんしゅう",ok:s=>s.streak.best>=7},
 {id:"s30",e:"👑",name:"30にち れんぞく",how:"30にち つづけて れんしゅう",ok:s=>s.streak.best>=30},
 {id:"z3",e:"🐾",name:"どうぶつ 3ひき",how:"どうぶつを 3びき あつめる",ok:s=>animalCount(s)>=3},
 {id:"z10",e:"🦁",name:"どうぶつえん",how:"どうぶつを ぜんぶ あつめる",ok:s=>animalCount(s)>=ANIMALS.length},
 {id:"g100",e:"💎",name:"ジェム 100",how:"ジェムを ぜんぶで 100こ ためる",ok:s=>s.totalEarned>=100},
 {id:"lv5",e:"🚀",name:"レベル 5",how:"レベル 5 に なる",ok:s=>levelOf(s)>=5}
];
function masterCount(s){ let n=0; for(let d=1;d<=9;d++) if(s.best[d]===10) n++; return n; }
const animalCount=s=>ANIMALS.filter(a=>a.id==="rabbit"||s.owned.includes(a.id)).length;
const levelOf=s=>1+Math.floor(s.totalCorrect/PER_LEVEL);

/* ============ 保存 ============ */
const KEY="kuku-v2";           // 保存キーは変えない(変えると今までの記録が見えなくなる)
const APP_VERSION="2026-12-21e";
const defState=()=>({v:5,facts:{},dstat:{},danDone:{},boss:{},names:{},parent:{},village:{placed:[]},mission:{day:"",done:false},log:[],coins:0,totalEarned:0,totalCorrect:0,sessions:0,best:{},mastery:{},streak:{count:0,best:0,lastDay:""},days:[],freezes:0,buddy:"rabbit",daily:{day:"",earned:0,firstDone:false},owned:[],badges:{},settings:{sfx:true,bgm:true,voice:true,anim:true,autoNext:true,auto2:true}});
let S=load();
function load(){
  const s=defState();
  try{
    const raw=localStorage.getItem(KEY);
    if(raw){
      try{ const r=JSON.parse(raw); if(r&&typeof r==="object") Object.assign(s,r); else throw 0; }
      catch(e){ try{ localStorage.setItem(KEY+"-corrupt",raw); }catch(_){} }   // 読めないデータは消さずに退避する
    }
    else { const o=JSON.parse(localStorage.getItem("kuku-best")||"null"); if(o&&typeof o==="object") s.best=o; }
  }catch(e){}
  return normalize(s);
}
function normalize(s){
  const d=defState();
  const hadAuto2=!!(s.settings&&s.settings.auto2);
  s.settings=Object.assign(d.settings,s.settings);
  if(!hadAuto2){ s.settings.autoNext=true; s.settings.auto2=true; }   // 以前の OFF は ひきつがず、じどうで つぎへ を ON に
  s.streak=Object.assign(d.streak,s.streak); s.daily=Object.assign(d.daily,s.daily);
  ["best","mastery","badges"].forEach(k=>{ if(!s[k]||typeof s[k]!=="object"||Array.isArray(s[k])) s[k]={}; });
  if(!Array.isArray(s.owned)) s.owned=[]; if(!Array.isArray(s.days)) s.days=[]; if(!Array.isArray(s.log)) s.log=[];
  ["coins","totalEarned","totalCorrect","sessions","freezes"].forEach(k=>{ if(!Number.isFinite(s[k])) s[k]=0; });
  if(typeof s.buddy!=="string") s.buddy="rabbit";
  migrateV5(s); s.v=5;
  return s;
}
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
const fmt=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>fmt(new Date());
const dayAgo=n=>{ const d=new Date(); d.setDate(d.getDate()-n); return d; };
const dayDiff=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/864e5);
function rollDay(){ if(S.daily.day!==today()) S.daily={day:today(),earned:0,firstDone:false}; }
const hasAnimal=id=>id==="rabbit"||S.owned.includes(id);
const buddy=()=>ANIMALS.find(a=>a.id===S.buddy&&hasAnimal(a.id))||ANIMALS[0];
const starsOf=s=>s>=10?3:s>=8?2:s>=5?1:0;
const starStr=n=>"★".repeat(n)+"☆".repeat(3-n);
function streakNow(){
  if(!S.streak.lastDay) return 0;
  const gap=dayDiff(S.streak.lastDay,today());
  if(gap<=1) return S.streak.count;
  return (gap-1<=S.freezes)?S.streak.count:0;
}

/* ============ 音(止められる設計) ============ */
const HAS_TTS="speechSynthesis" in window;
let tok=0, wd=null, stopHook=null, jaV=null;
const timers=new Set();
function later(fn,ms){ const id=setTimeout(()=>{ timers.delete(id); fn(); },ms); timers.add(id); return id; }
function pickVoice(){
  try{
    const vs=speechSynthesis.getVoices().filter(x=>/^ja/i.test(x.lang));
    const score=v=>(/neural|natural|online|enhanced|premium|拡張|プレミアム|高品質/i.test(v.name)?8:0)+(/google/i.test(v.name)?6:0)+(/kyoko|o-ren|oren|nanami|haruka|ayumi|sayaka|mizuki|female|女/i.test(v.name)?4:0)+(v.localService?0:2)-(/ichiro|otoya|male$/i.test(v.name)?3:0);
    jaV=vs.sort((a,b)=>score(b)-score(a))[0]||null;
  }catch(e){}
}
if(HAS_TTS){ pickVoice(); try{ speechSynthesis.addEventListener("voiceschanged",pickVoice); }catch(e){} }
function stopAll(){
  tok++; clearTimeout(wd); bgmDuck(false);
  timers.forEach(clearTimeout); timers.clear();
  if(HAS_TTS){ try{ speechSynthesis.cancel(); }catch(e){} }
  const h=stopHook; stopHook=null; if(h) h();
}
function say(text,cb){
  const my=++tok; clearTimeout(wd);
  if(!HAS_TTS||!S.settings.voice){ if(cb) later(()=>{ if(my===tok) cb(); },900); return; }
  try{ speechSynthesis.cancel(); }catch(e){}
  later(()=>{
    if(my!==tok) return;
    const u=new SpeechSynthesisUtterance(text); u.lang="ja-JP"; u.rate=.95; u.pitch=1.25; if(jaV) u.voice=jaV;
    let done=false;
    const fin=()=>{ if(done||my!==tok) return; done=true; clearTimeout(wd); bgmDuck(false); if(cb) cb(); };
    u.onend=fin; u.onerror=fin;
    wd=setTimeout(fin,2000+text.length*350);
    bgmDuck(true);
    try{ speechSynthesis.resume(); speechSynthesis.speak(u); }catch(e){ fin(); }
  },90);
}
document.addEventListener("visibilitychange",()=>{ if(document.hidden) stopAll(); });
addEventListener("pagehide",stopAll);

let ac;
function beep(freqs,type){
  if(!S.settings.sfx) return;
  try{
    ac=ac||new (window.AudioContext||window.webkitAudioContext)();
    if(ac.state==="suspended") ac.resume();
    let t=ac.currentTime;
    freqs.forEach(f=>{ const o=ac.createOscillator(),g=ac.createGain(); o.type=type||"triangle"; o.frequency.value=f;
      g.gain.setValueAtTime(.18,t); g.gain.exponentialRampToValueAtTime(.001,t+.18); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t+.2); t+=.12; });
  }catch(e){}
}
/* BGM: ハ長調 C→G→Am→F の 8小節ループ(92BPM)。やわらかい パッド+オルゴール風メロディ+ひかえめベース。
   メロディは ペンタトニック(ドレミソラ)だけなので ふきょうわおんに ならない。ほぼ ひとの こえの したに かくれる 小さい音量で、
   よみあげ中は さらに さげる(ダッキング)。ファイル不要・オフラインOK。 */
const BPM=92, EIGHTH=60/BPM/2;
const CH=[ {pad:[261.63,329.63,392],bass:130.81}, {pad:[196,246.94,293.66],bass:98}, {pad:[220,261.63,329.63],bass:110}, {pad:[174.61,220,261.63],bass:87.31} ];
const PROG=[0,1,2,3,0,1,2,3];
const [C5,D5,E5,G5,A5,C6]=[523.25,587.33,659.25,783.99,880,1046.5];
const MEL=[ [E5,0,G5,0,E5,0,D5,0],[D5,0,G5,0,E5,0,D5,0],[C5,0,E5,0,A5,0,G5,0],[G5,0,E5,0,C5,0,D5,0],
            [E5,0,G5,0,C6,0,G5,0],[D5,0,E5,0,G5,0,E5,0],[E5,0,A5,0,G5,0,E5,0],[E5,0,D5,0,C5,0,0,0] ];
let bgmTimer=null, bgmNext=0, bgmStep=0, bgmMaster=null, bgmOut=null;
function bgmInit(){
  if(bgmMaster||!ac) return;
  bgmMaster=ac.createGain(); bgmMaster.gain.value=1;
  const lp=ac.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=3200;
  const comp=ac.createDynamicsCompressor();
  const len=ac.sampleRate*1.8|0, ir=ac.createBuffer(2,len,ac.sampleRate);
  for(let c=0;c<2;c++){ const d=ir.getChannelData(c); for(let k=0;k<len;k++) d[k]=(Math.random()*2-1)*Math.pow(1-k/len,2.6); }
  const rv=ac.createConvolver(); rv.buffer=ir; const wet=ac.createGain(); wet.gain.value=.35;
  bgmMaster.connect(lp); lp.connect(comp); lp.connect(rv); rv.connect(wet); wet.connect(comp); comp.connect(ac.destination);
  bgmOut=bgmMaster;
}
function bgmDuck(on){ try{ if(bgmMaster) bgmMaster.gain.setTargetAtTime(on?.3:1,ac.currentTime,.12); }catch(e){} }
function bgmNote(f,t,type,vol,att,dur,harm){
  const o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.value=f;
  g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(vol,t+att); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g); g.connect(bgmOut); o.start(t); o.stop(t+dur+.05);
  if(harm){ const o2=ac.createOscillator(),g2=ac.createGain(); o2.type="sine"; o2.frequency.value=f*2;
    g2.gain.setValueAtTime(.0001,t); g2.gain.linearRampToValueAtTime(vol*.28,t+att); g2.gain.exponentialRampToValueAtTime(.0001,t+dur*.45);
    o2.connect(g2); g2.connect(bgmOut); o2.start(t); o2.stop(t+dur); }
}
function bgmTick(){
  if(!ac||!S.settings.bgm||document.hidden||ac.state!=="running") return;
  bgmInit();
  while(bgmNext<ac.currentTime+.35){
    const st=bgmStep%64, bar=st>>3, k=st&7, t=bgmNext, ch=CH[PROG[bar]];
    if(k===0){ ch.pad.forEach(f=>bgmNote(f,t,"sine",.012,.5,EIGHTH*8.5)); }
    if(k===0||k===4) bgmNote(ch.bass,t,"sine",.05,.02,EIGHTH*3.6);
    const m=MEL[bar][k]; if(m) bgmNote(m,t,"sine",.045,.008,EIGHTH*5,true);
    bgmNext+=EIGHTH; bgmStep++;
  }
}
/* iPad/iPhone: 消音スイッチでも音が出るように「再生」モードにし、タップ(click/touchend)で音の許可を取る */
let sil=null;
function unlockAudio(){
  try{ if(navigator.audioSession) navigator.audioSession.type="playback"; }catch(e){}
  try{
    if(!sil){ sil=new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA="); sil.loop=true; sil.volume=.01; }
    sil.play().catch(()=>{});
  }catch(e){}
  try{
    ac=ac||new (window.AudioContext||window.webkitAudioContext)();
    if(ac.state!=="running") ac.resume();
  }catch(e){}
}
function bgmStart(){
  unlockAudio();
  if(!S.settings.bgm||bgmTimer||!ac) return;
  bgmNext=ac.currentTime+.1; bgmTimer=setInterval(()=>{ if(ac.state!=="running") ac.resume(); bgmTick(); },100); bgmTick();
}
function bgmStop(){ if(bgmTimer){ clearInterval(bgmTimer); bgmTimer=null; } }
["click","touchend","pointerup","keydown"].forEach(ev=>document.addEventListener(ev,bgmStart,{passive:true}));   // 音は さいしょの タップで はじまる
document.addEventListener("visibilitychange",()=>{ if(document.hidden) bgmStop(); });
const okSound=()=>beep([660,880,1100]), softSound=()=>beep([440,392],"sine"), levelSound=()=>beep([523,659,784,1047]);

/* ============ 共通 ============ */
const app=document.getElementById("app"), live=document.getElementById("live");
/* 「戻る」操作: ホーム以外の画面では、アプリを閉じずにホームへ戻す。れんしゅう中は確認を出す */
let pushed=false, guard=null, needReload=false, atHome=false;
function enter(){ if(!pushed){ try{ history.pushState({k:1},""); pushed=true; }catch(e){} } }
function goHome(){ if(pushed){ try{ history.back(); return; }catch(e){} } home(); }
addEventListener("popstate",()=>{ if(guard){ pushed=false; enter(); guard(); return; } pushed=false; home(); });
function view(html,isHome){
  stopAll(); guard=null; atHome=!!isHome; if(!isHome) enter();
  app.innerHTML=html;
  window.scrollTo(0,0);
  const t=document.getElementById("ttl"); if(t) t.focus({preventScroll:true});
}
const say_live=t=>{ live.textContent=""; setTimeout(()=>live.textContent=t,50); };
const hud=()=>`<div class="hud"><span class="gem" aria-label="ジェム ${S.coins}こ">💎 ${S.coins}</span><span>Lv.${levelOf(S)}</span><span aria-label="おやすみチケット ${S.freezes}まい">🧊 ${S.freezes}</span></div>`;
const react=(el,cls)=>{ if(!el) return; el.classList.remove("jump","tilt"); void el.offsetWidth; el.classList.add(cls); };
function confetti(){
  const c=document.createElement("div"); c.className="confetti"; c.setAttribute("aria-hidden","true");
  const E=["🎉","⭐","💎","✨","🎊"];
  for(let i=0;i<24;i++){ const s=document.createElement("span"); s.textContent=E[i%E.length]; s.style.left=Math.random()*100+"%"; s.style.animationDelay=Math.random()*1.2+"s"; s.style.animationDuration=2+Math.random()*1.5+"s"; c.appendChild(s); }
  document.body.appendChild(c); setTimeout(()=>c.remove(),4500);
}

/* ============ ホーム ============ */
function recommend(){
  let pick=1,min=99;
  for(let d=1;d<=9;d++){ const v=S.best[d]===undefined?-1:S.best[d]; if(v<min){ min=v; pick=d; } }
  return min===10?{mode:"all"}:{mode:pick,fresh:min===-1};
}
function weekStrip(){
  const WD=["日","月","火","水","木","金","土"]; let h="";
  for(let i=6;i>=0;i--){
    const d=dayAgo(i), k=fmt(d), on=S.days.includes(k);
    h+=`<div class="${on?"on":""} ${i===0?"today":""}" aria-label="${WD[d.getDay()]}ようび ${on?"やった":"まだ"}">${WD[d.getDay()]}<b>${on?"🔥":"・"}</b></div>`;
  }
  return `<div class="week">${h}</div>`;
}
function home(){
  if(needReload){ needReload=false; location.reload(); return; }   // 新しい版が届いていたら、ホームに戻ったときに切り替える
  rollDay();
  let btns="";
  for(let d=1;d<=9;d++){
    btns+=`<button class="dan" style="background:${COLORS[d]}" data-d="${d}" aria-label="${d}のだん ほし ${starsOf(S.best[d]||0)}こ"><div class="n">${d}</div><div class="t">のだん</div><div class="s" aria-hidden="true">${starStr(starsOf(S.best[d]||0))}</div></button>`;
  }
  const r=recommend(), b=buddy(), sn=streakNow(), done=S.streak.lastDay===today();
  const rtxt=r.mode==="all"?"ぜんぶ まぜて れんしゅう":`${r.mode}の だん を ${r.fresh?"おぼえよう":"れんしゅう"}`;
  const inLv=S.totalCorrect%PER_LEVEL;
  view(`${hud()}
    <div class="hero"><button class="ch" id="bd" aria-label="${b.name}を タップ"><span class="buddy" id="bdi">${b.e}</span></button>
      <div class="side"><h1 id="ttl" tabindex="-1">くくを おぼえよう！</h1><span class="bubble" id="bb">${done?"きょうも えらい！":b.hi}</span></div></div>
    <div class="xp" role="progressbar" aria-valuemin="0" aria-valuemax="${PER_LEVEL}" aria-valuenow="${inLv}"><i style="width:${inLv/PER_LEVEL*100}%"></i></div>
    <div class="xpl">つぎの レベルまで あと ${PER_LEVEL-inLv}もん せいかい</div>
    <div class="streak">
      <div class="big">${sn>0?`<span class="flame">🔥</span> ${sn}にち れんぞく！`:"🔥 きょうから はじめよう"}</div>
      <div style="font-size:16px;color:var(--sub)">${done?"✅ きょうの れんしゅう できたね！":(sn>0?"きょうも れんしゅうして ほのおを まもろう":"1かい れんしゅうすると ほのおが つくよ")}</div>
      ${weekStrip()}
    </div>
    <button class="reco" id="reco"><small>きょうの おすすめ</small><b>▶ ${rtxt}</b></button>
    <div class="sec">すきな だんを えらんでね</div>
    <div class="grid">${btns}</div>
    <div class="row2">
      <button class="btn blue" id="mix">🎲 ぜんぶ まぜて<br><span aria-hidden="true">${starStr(starsOf(S.best.all||0))}</span></button>
      <button class="btn green" id="rw">🎁 ごほうび<br>どうぶつ・おみせ</button>
    </div>`,true);
  document.getElementById("bd").onclick=()=>{ react(document.getElementById("bdi"),"jump"); document.getElementById("bb").textContent=b.hi; say(b.hi); };
  app.querySelectorAll(".dan").forEach(x=>x.onclick=()=>learn(+x.dataset.d));
  document.getElementById("reco").onclick=()=> r.mode==="all"?quiz("all"):(r.fresh?learn(r.mode):quiz(r.mode));
  document.getElementById("mix").onclick=()=>quiz("all");
  document.getElementById("rw").onclick=()=>rewards("zoo");
}

/* ============ おぼえる ============ */
function learn(d){
  const col=COLORS[d];
  let hide=false, sel=0, playing=false; const shown=new Set();
  let rows="";
  for(let b=1;b<=9;b++){
    rows+=`<button class="row" data-b="${b}" aria-label="${d} かける ${b}"><span><span class="eq">${d} × ${b} = <b></b></span><span class="yomi"></span></span><span class="sp" aria-hidden="true">🔊</span></button>`;
  }
  view(`<div class="top"><button class="back" id="bk" aria-label="ホームへ もどる">← もどる</button><div class="hud" style="margin:0"><span class="gem">💎 ${S.coins}</span></div></div>
    <h1 class="title" id="ttl" tabindex="-1" style="color:${col}">${d}の だん</h1>
    <div class="tb">
      <button class="btn blue" id="all" aria-pressed="false">▶ ぜんぶ きく</button>
      <button class="btn gray" id="hide" aria-pressed="false">🙈 かくす</button>
    </div>
    <div class="cols" style="--cur:${col}">
      <div class="list">${rows}</div>
      <div class="dots" id="dots" aria-live="polite"></div>
    </div>
    <div class="sticky"><button class="btn gray" id="bk2">ホームへ</button><button class="btn green" id="go">✏️ れんしゅう する</button></div>`);
  const rowEls=[...app.querySelectorAll(".row")];
  const paintRow=b=>{
    const el=rowEls[b-1], vis=!hide||shown.has(b)||sel===b;
    el.classList.toggle("on",sel===b);
    el.querySelector("b").textContent=vis?d*b:"？";
    el.querySelector(".yomi").textContent=vis?yomi(d,b):"タップして みよう";
  };
  const paintDots=()=>{
    const el=document.getElementById("dots");
    if(!sel){ el.innerHTML=`<div class="cap">ぎょうを タップすると<br>ボールで みえるよ</div>`; return; }
    let h=`<div class="cap">${d}こ ずつ ${sel}かい → ぜんぶで <b>${d*sel}</b>こ</div>`;
    for(let i=0;i<sel;i++) h+=`<div class="dotrow">${'<span class="dot"></span>'.repeat(d)}</div>`;
    el.innerHTML=h;
  };
  const select=b=>{ const old=sel; sel=b; if(old) paintRow(old); paintRow(b); paintDots(); rowEls[b-1].scrollIntoView({block:"nearest"}); };
  const paintAll=()=>{ for(let b=1;b<=9;b++) paintRow(b); };
  const paintBtn=()=>{ const el=document.getElementById("all"); if(!el) return; el.textContent=playing?"⏹ とめる":"▶ ぜんぶ きく"; el.setAttribute("aria-pressed",playing); el.classList.toggle("green",playing); el.classList.toggle("blue",!playing); };
  const stopPlay=()=>{ playing=false; paintBtn(); };
  stopHook=stopPlay;
  paintAll(); paintDots();
  rowEls.forEach(r=>r.onclick=()=>{
    const b=+r.dataset.b;
    if(playing){ stopAll(); stopHook=stopPlay; playing=false; paintBtn(); }
    shown.add(b); select(b); say(yomi(d,b));
  });
  document.getElementById("all").onclick=()=>{
    if(playing){ stopAll(); stopHook=stopPlay; return; }
    playing=true; paintBtn(); let i=1;
    const step=()=>{
      if(!playing) return;
      if(i>9){ playing=false; paintBtn(); return; }
      select(i); shown.add(i);
      say(yomi(d,i),()=>{ i++; later(step,400); });
    };
    step();
  };
  document.getElementById("hide").onclick=e=>{
    hide=!hide; shown.clear(); e.currentTarget.textContent=hide?"👀 みる":"🙈 かくす"; e.currentTarget.setAttribute("aria-pressed",hide); paintAll();
  };
  document.getElementById("bk").onclick=goHome;
  document.getElementById("bk2").onclick=goHome;
  document.getElementById("go").onclick=()=>quiz(d);
}

/* ============ れんしゅう ============ */
const shuffle=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
function makeQuestions(mode){
  const qs=[];
  if(mode==="all"){
    while(qs.length<10){ const a=1+Math.floor(Math.random()*9), b=1+Math.floor(Math.random()*9); if(!qs.some(q=>q[0]===a&&q[1]===b)) qs.push([a,b]); }
  } else {
    shuffle([1,2,3,4,5,6,7,8,9]).forEach(b=>qs.push([mode,b]));
    let b; do{ b=1+Math.floor(Math.random()*9); }while(b===qs[qs.length-1][1]);
    qs.push([mode,b]);
  }
  return qs;
}
function makeChoices(a,b){
  const ans=a*b, set=new Set([ans]);
  shuffle([a*(b+1),a*(b-1),(a+1)*b,(a-1)*b,ans+1,ans-1,ans+2,ans-2,ans+10,ans-10]).forEach(c=>{ if(set.size<4&&c>0&&c<=81) set.add(c); });
  let k=1; while(set.size<4){ set.add(((ans+k*3)%81)+1); k++; }
  return shuffle([...set]);
}
const pick=a=>a[Math.floor(Math.random()*a.length)];
function quiz(mode){
  const qs=makeQuestions(mode); let i=0, tries=0, firstOk=0;
  const label=mode==="all"?"ぜんぶ まぜて":`${mode}の だん`, B=buddy();
  const talk=(t,cls)=>{ const bb=document.getElementById("bb"); if(bb) bb.textContent=t; if(cls) react(document.getElementById("bdi"),cls); };
  const show=()=>{
    const [a,b]=qs[i]; tries=0;
    const ch=makeChoices(a,b);
    view(`<div class="top"><button class="back" id="bk">✕ やめる</button><div class="count" aria-live="polite">${label}<br>${i+1} / 10 もんめ</div><div class="hud" style="margin:0"><span class="gem">💎 ${S.coins}</span></div></div>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${i}"><i style="width:${i*10}%"></i></div>
      <div class="bud"><span class="buddy" id="bdi" aria-hidden="true">${B.e}</span><span class="bubble" id="bb">${i===0?B.hi:"つぎも いってみよう！"}</span></div>
      <div class="q"><h1 id="ttl" tabindex="-1" class="m">${a} × ${b} = ？</h1>
        <div class="y">${NUM[a]} かける ${NUM[b]} は？ <button id="rd" aria-label="もんだいを よむ">🔊</button></div></div>
      <div class="choices">${ch.map(c=>`<button class="choice" data-c="${c}">${c}</button>`).join("")}</div>
      <div class="fb" id="fb"></div>`);
    document.getElementById("bk").onclick=confirmQuit; guard=confirmQuit;
    document.getElementById("rd").onclick=()=>say(`${NUM[a]} かける ${NUM[b]} は`);
    app.querySelectorAll(".choice").forEach(btn=>btn.onclick=()=>answer(btn,a,b));
  };
  const confirmQuit=()=>{
    if(document.querySelector(".ov")) return;
    const ov=document.createElement("div"); ov.className="ov"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true");
    ov.innerHTML=`<div class="dlg"><div>やめる？<br><small style="font-size:18px;color:#6b5b4b">ここまでの ジェムは もらえないよ</small></div>
      <button class="btn green" id="keep">つづける</button><button class="btn gray" id="quit" style="font-size:18px">やめる</button></div>`;
    document.body.appendChild(ov);
    const keep=ov.querySelector("#keep"); keep.focus();
    keep.onclick=()=>ov.remove();
    ov.querySelector("#quit").onclick=()=>{ ov.remove(); guard=null; mode==="all"?goHome():learn(mode); };
  };
  const nextBtn=t=>`<button class="btn blue" id="nx">${t}</button>`;
  const record=(a,b,ok)=>{ const k=a+"x"+b, m=S.mastery[k]||{ok:0,ng:0}; ok?m.ok++:m.ng++; S.mastery[k]=m; };
  const answer=(btn,a,b)=>{
    if(btn.disabled) return;
    const fb=document.getElementById("fb"), all=[...app.querySelectorAll(".choice")];
    const nxtTxt=i===9?"けっかを みる →":"つぎへ →";
    if(+btn.dataset.c===a*b){
      all.forEach(c=>c.disabled=true); btn.classList.add("right");
      const first=tries===0;
      if(first){ firstOk++; okSound(); }
      record(a,b,first);
      fb.innerHTML=`<div class="big pop">${first?"⭕ せいかい！ 💎+1":"⭕ できたね！"}</div><div class="yomi">${yomi(a,b)}</div>${nextBtn(nxtTxt)}`;
      talk(first?pick(["やったね！","すごい！","いいね！","てんさい！"]):"できた！ えらい！","jump");
      say_live(first?"せいかい！ ジェム ひとつ":"できたね");
      const nx=document.getElementById("nx"); nx.onclick=next; nx.focus({preventScroll:true});
      if(S.settings.autoNext) later(next,1500);
    } else {
      tries++; btn.disabled=true; btn.classList.add("tried"); softSound();
      if(tries===1){
        fb.innerHTML=`<div class="big soft">🤔 もういちど かんがえてみよう</div><div>グレーの ボタンは ちがうよ</div>`;
        talk("だいじょうぶ！ もういちど！","tilt"); say_live("もういちど かんがえてみよう");
      } else {
        all.forEach(c=>{ c.disabled=true; if(+c.dataset.c===a*b) c.classList.add("right"); });
        record(a,b,false);
        fb.innerHTML=`<div class="big soft">こたえは ${a*b} だよ</div><div class="yomi">${yomi(a,b)}</div>${nextBtn(nxtTxt)}`;
        talk("つぎは できるよ！","tilt"); say(yomi(a,b),S.settings.autoNext?()=>later(next,700):null);
        const nx=document.getElementById("nx"); nx.onclick=next; nx.focus({preventScroll:true});
      }
    }
  };
  const next=()=>{ i++; i<10?show():finish(mode,firstOk); };
  show();
}

function finish(mode,score){
  rollDay();
  const key=String(mode), prev=S.best[key];
  const items=[["せいかい "+score+"もん",score]];
  if(score===10) items.push(["ぜんぶ せいかい ボーナス",5]);
  if(prev!==undefined&&score>prev) items.push(["じこベスト こうしん",3]);
  if(!S.daily.firstDone) items.push(["きょうの いっかいめ",5]);
  const raw=items.reduce((s,x)=>s+x[1],0);
  const gain=Math.min(raw,Math.max(0,DAILY_CAP-S.daily.earned)), capped=gain<raw;
  const lvBefore=levelOf(S);
  S.coins+=gain; S.totalEarned+=gain; S.daily.earned+=gain; S.daily.firstDone=true;
  S.totalCorrect+=score; S.sessions++;
  S.log.push({d:today(),t:Date.now(),m:key,s:score,g:gain}); S.log=S.log.slice(-300);
  if(prev===undefined||score>prev) S.best[key]=score;
  // れんぞく(おやすみチケットで まもれる)
  let usedFreeze=0, bonus=0;
  if(S.streak.lastDay!==today()){
    if(!S.streak.lastDay) S.streak.count=1;
    else {
      const missed=dayDiff(S.streak.lastDay,today())-1;
      if(missed<=0) S.streak.count++;
      else if(missed<=S.freezes){ S.freezes-=missed; usedFreeze=missed; S.streak.count++; }
      else S.streak.count=1;
    }
    S.streak.lastDay=today(); S.streak.best=Math.max(S.streak.best,S.streak.count);
    if(!S.days.includes(today())) S.days.push(today());
    S.days=S.days.slice(-90);
    bonus=STREAK_BONUS[S.streak.count]||0;
    if(bonus){ items.push([`🔥 ${S.streak.count}にち れんぞく ボーナス`,bonus]); S.coins+=bonus; S.totalEarned+=bonus; }
  }
  const newB=BADGES.filter(b=>!S.badges[b.id]&&b.ok(S));
  newB.forEach(b=>S.badges[b.id]=today());
  save();
  const lvAfter=levelOf(S), B=buddy();
  const msg=score===10?"ぜんぶ せいかい！ てんさい！🎉":score>=8?"すごい！ もうすこしで ぜんぶ！":score>=5?"いいちょうし！ もういちど やってみよう":"よく がんばったね！ つぎは「おぼえる」で れんしゅうしよう";
  view(`<div class="result">
    <div class="me"><span class="buddy ${score>=8?"jump":""}" aria-hidden="true">${B.e}</span></div>
    <h1 id="ttl" tabindex="-1" class="score pop">${score} / 10</h1>
    <div class="stars" aria-label="ほし ${starsOf(score)}こ">${starStr(starsOf(score))}</div>
    <p style="font-size:22px;margin:6px 0">${msg}</p>
    ${(lvAfter>lvBefore||usedFreeze||newB.length)?`<div class="banner pop">${lvAfter>lvBefore?`🎉 レベルアップ！ Lv.${lvAfter}<br>`:""}${usedFreeze?`🧊 おやすみチケットで ほのおを まもったよ！<br>`:""}${newB.length?`バッジ ゲット！<br>${newB.map(b=>b.e+" "+b.name).join("<br>")}`:""}</div>`:""}
    <div class="earn" aria-label="もらった ジェム">
      ${items.map(x=>`<div><span>${x[0]}</span><span>💎 +${x[1]}</span></div>`).join("")}
      <div class="tot"><span>ぜんぶで</span><span>💎 ${gain+bonus}</span></div>
    </div>
    ${capped?`<p style="font-size:17px;color:#6b5b4b">きょうは じゅうぶん がんばったね！<br>(きょうの ジェムは ここまで。れんしゅうは なんど でも できるよ)</p>`:""}
    <div class="sticky" style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px">
      <button class="btn green" id="again">もういちど</button>
      <button class="btn blue" id="rw">🎁 ごほうびを みる</button>
      <button class="btn gray" id="hm">ホームへ</button>
    </div></div>`);
  if(lvAfter>lvBefore||newB.length||bonus) levelSound(); else if(score>=8) okSound();
  if(score>=8||lvAfter>lvBefore||bonus) confetti();
  document.getElementById("again").onclick=()=>quiz(mode);
  document.getElementById("rw").onclick=()=>rewards("zoo");
  document.getElementById("hm").onclick=goHome;
}

/* ============ きろく・バックアップ ============ */
function histHtml(){
  const L=S.log.slice(-8).reverse();
  if(!L.length) return `<p style="margin:4px 0">まだ ありません</p>`;
  return `<ul>`+L.map(x=>`<li>${esc(String(x.d).slice(5).replace("-","/"))}　${x.m==="all"?"ぜんぶ まぜて":esc(x.m)+"の だん"}　${+x.s||0} / 10</li>`).join("")+`</ul>`;
}
function weakHtml(){
  const W=Object.entries(S.mastery).filter(([k,m])=>m&&m.ng>0).sort((a,b)=>(b[1].ng-a[1].ng)||(a[1].ok-b[1].ok)).slice(0,5);
  if(!W.length) return `<p style="margin:4px 0">まだ ありません</p>`;
  return `<ul>`+W.map(([k,m])=>{ const [a,b]=k.split("x"); return `<li>${esc(a)} × ${esc(b)} = ${a*b}　（まちがい ${m.ng}かい）</li>`; }).join("")+`</ul>`;
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const encodeBackup=()=>"KUKU1:"+btoa(unescape(encodeURIComponent(JSON.stringify(S))));
function decodeBackup(t){
  t=String(t).trim(); if(!t.startsWith("KUKU1:")) throw new Error("bad");
  const o=JSON.parse(decodeURIComponent(escape(atob(t.slice(6)))));
  if(!o||typeof o!=="object"||!Number.isFinite(o.coins)) throw new Error("bad");
  return o;
}

/* ============ ごほうび ============ */
function rewards(tab){
  const TABS=[["zoo","🐾","どうぶつ"],["shop","🛒","おみせ"],["badge","🏅","バッジ"]];
  let pending=null;
  const card=(id,e,name,price,own,extra,cls)=>{
    const lack=price-S.coins; let btn;
    if(own) btn=`<button disabled>✓ もってる</button>`;
    else if(lack>0) btn=`<button disabled>あと 💎${lack}</button>`;
    else if(pending===id) btn=`<button class="ask" data-buy="${id}">ほんとうに かう？<br>もういちど タップ</button>`;
    else btn=`<button data-buy="${id}">かう</button>`;
    return `<div class="card ${cls||""}"><div class="e" aria-hidden="true">${e}</div><div>${name}</div><div class="p">💎 ${price}</div>${extra||""}${btn}</div>`;
  };
  const body=()=>{
    if(tab==="zoo"){
      const mine=ANIMALS.filter(a=>hasAnimal(a.id)), decor=DECOR.filter(x=>S.owned.includes(x.id)), b=buddy();
      return `<div class="zoo"><div class="sky">${decor.map(x=>`<span role="img" aria-label="${x.name}">${x.e}</span>`).join("")}</div>
        ${mine.map((a,i)=>`<button class="an" data-an="${a.id}" aria-label="${a.name}を あいぼうに する" style="left:${(i*14)%60+2}%;bottom:${8+(i%3)*30}px;--dx:${40+(i%4)*20}px;animation-duration:${6+(i%5)*1.9}s"><span class="in ${a.id===b.id?"me":""}">${a.e}</span></button>`).join("")}</div>
        <div class="prog">あいぼう：<b id="mb">${b.e} ${b.name}</b><br>どうぶつを タップすると あいぼうが かわるよ。<br><small style="color:#6b5b4b">あつめた どうぶつ ${mine.length} / ${ANIMALS.length}</small></div>`;
    }
    if(tab==="shop"){
      return `<p style="margin:0 0 8px">もっている ジェム：<span class="gem">💎 ${S.coins}</span></p>
        <div class="sec">🧊 ほのおを まもる</div><div class="shop">${card("freeze","🧊","おやすみ チケット",FREEZE.price,S.freezes>=FREEZE.max,`<small>おやすみした 1にちを まもってくれる<br>いま ${S.freezes}まい（さいだい ${FREEZE.max}）</small>`,"wide")}</div>
        <div class="sec">🐾 どうぶつ</div><div class="shop">${ANIMALS.filter(a=>a.price>0).map(a=>card(a.id,a.e,a.name,a.price,S.owned.includes(a.id))).join("")}</div>
        <div class="sec">🌸 かざり</div><div class="shop">${DECOR.map(x=>card(x.id,x.e,x.name,x.price,S.owned.includes(x.id))).join("")}</div>`;
    }
    if(tab==="badge"){
      return `<div class="badges">`+BADGES.map(b=>{
        const got=!!S.badges[b.id];
        return `<div class="badge ${got?"":"lock"}"><div class="e" aria-hidden="true">${b.e}</div>${b.name}<small>${got?"ゲット！":b.how}</small></div>`;
      }).join("")+`</div>`;
    }
    return `<div class="parent">
      <h2>ごほうびの しくみ</h2>
      <ul><li>10もん れんしゅうして、1どで せいかいした もんだい 1つに つき ジェム1こ。</li>
      <li>ぜんぶ せいかい +5、じこベスト こうしん +3、きょうの いっかいめ +5。</li>
      <li>ジェムは 1にち ${DAILY_CAP}こ まで。れんしゅう じたいは なんど でも できます。</li>
      <li>れんぞく ボーナス：3にち +10、7にち +30、14にち +60、30にち +150（この ボーナスは 1にちの うえげんに ふくまれません）。</li>
      <li>おやすみチケットが あると、おやすみした 日の ぶんだけ れんぞくが とぎれません。</li>
      <li>まちがえても ジェムは へりません。ガチャ・きげん・かきん・こうこくは ありません。</li></ul>
      <h2>データについて</h2>
      <p style="margin:4px 0">きろくは この たんまつの なかに ほぞんされます。メールほうこくを ONに した ときだけ、数字と 問題名が サーバー(Google)へ おくられます。アプリを こうしんしても きろくは のこります。ただし、Chromeで「サイトの データを けす」と きえるので、下の バックアップを とっておくと あんしんです。</p>
      <h2>れんしゅうの きろく（さいきん）</h2>${histHtml()}
      <h2>にがてな もんだい</h2>${weakHtml()}
      <h2>バックアップ</h2>
      <p style="margin:4px 0">スマホを かえる ときの ために、コードを メモしておけます。</p>
      <button class="btn gray" id="bk-out">コードを つくる・コピー</button>
      <textarea id="bk-ta" rows="3" style="width:100%;font-size:14px;border:2px solid #cfc6b6;border-radius:10px;padding:6px" aria-label="バックアップのコード" placeholder="ふっかつ するときは ここに コードを はりつける"></textarea>
      <button class="btn gray" id="bk-in">コードから ふっかつ（いまの きろくは うわがき）</button>
      <div id="bk-msg" role="status" style="min-height:24px;color:#0b7a5c"></div>
      <p style="margin:4px 0;font-size:14px;color:#6b5b4b">バージョン ${APP_VERSION}</p>
      <h2>せってい</h2>
      <button class="btn gray" id="sfx">こうかおん：${S.settings.sfx?"ON":"OFF"}</button>
      <button class="btn gray" id="bgm">おんがく：${S.settings.bgm?"ON":"OFF"}</button>
      <button class="btn gray" id="voice">よみあげ：${S.settings.voice?"ON":"OFF"}</button>
      <button class="btn gray" id="anim">アニメーション：${S.settings.anim?"ON":"OFF"}</button>
      <button class="btn gray" id="auto">せいかいで じどうで つぎへ：${S.settings.autoNext?"ON":"OFF"}</button>
      <h2>きろくを けす</h2>
      ${pending==="reset"?`<button class="btn" id="reset2">ほんとうに ぜんぶ けす</button> <button class="btn gray" id="cancel">やめる</button>`:`<button class="btn gray" id="reset">きろくを けす…</button>`}
    </div>`;
  };
  const draw=focusSel=>{
    view(`<div class="top"><button class="back" id="bk">← もどる</button><div class="hud" style="margin:0"><span class="gem">💎 ${S.coins}</span></div></div>
      <h1 id="ttl" tabindex="-1" class="title">🎁 ごほうび</h1>
      <div class="tabs" role="tablist">${TABS.map(t=>`<button class="tab" role="tab" data-t="${t[0]}" aria-selected="${t[0]===tab}">${t[1]}<br>${t[2]}</button>`).join("")}</div>
      <div id="panel" role="tabpanel">${body()}</div>`);
    document.getElementById("bk").onclick=goHome;
    app.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{ tab=b.dataset.t; pending=null; draw(); });
    app.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>{
      const id=b.dataset.buy;
      if(pending!==id){ pending=id; draw(`[data-buy="${id}"]`); later(()=>{ if(pending===id){ pending=null; draw(); } },4000); return; }
      let price,ok=false;
      if(id==="freeze"){ price=FREEZE.price; if(S.coins>=price&&S.freezes<FREEZE.max){ S.freezes++; ok=true; } }
      else { const it=ANIMALS.find(x=>x.id===id)||DECOR.find(x=>x.id===id); price=it.price; if(S.coins>=price&&!S.owned.includes(id)){ S.owned.push(id); ok=true; } }
      if(ok){
        S.coins-=price; const nb=BADGES.filter(x=>!S.badges[x.id]&&x.ok(S)); nb.forEach(x=>S.badges[x.id]=today()); save(); pending=null; okSound(); draw();
        say_live("かったよ"); if(nb.length) say_live(nb[0].name+" バッジを ゲット");
      }
    });
    app.querySelectorAll("[data-an]").forEach(b=>b.onclick=()=>{
      S.buddy=b.dataset.an; save(); const a=buddy();
      app.querySelectorAll(".an .in").forEach(x=>x.classList.remove("me")); b.querySelector(".in").classList.add("me");
      const mb=document.getElementById("mb"); if(mb) mb.textContent=a.e+" "+a.name;
      beep([700,900]); say(a.hi);
    });
    const on=(id,fn)=>{ const el=document.getElementById(id); if(el) el.onclick=fn; };
    on("sfx",()=>{ S.settings.sfx=!S.settings.sfx; save(); draw(); });
    on("voice",()=>{ S.settings.voice=!S.settings.voice; if(!S.settings.voice) try{ speechSynthesis.cancel(); }catch(e){} save(); draw(); });
    on("anim",()=>{ S.settings.anim=!S.settings.anim; document.body.classList.toggle("noanim",!S.settings.anim); save(); draw(); });
    on("bgm",()=>{ S.settings.bgm=!S.settings.bgm; save(); S.settings.bgm?bgmStart():bgmStop(); draw(); });
    on("auto",()=>{ S.settings.autoNext=!S.settings.autoNext; save(); draw(); });
    const bmsg=t=>{ const m=document.getElementById("bk-msg"); if(m) m.textContent=t; };
    on("bk-out",async()=>{
      const code=encodeBackup(), ta=document.getElementById("bk-ta"); ta.value=code; ta.select();
      try{ await navigator.clipboard.writeText(code); bmsg("コピーしました。メモアプリなどに はりつけて ほぞんしてね"); }
      catch(e){ bmsg("コードを ながおしして コピーしてね"); }
    });
    on("bk-in",()=>{
      try{ const o=decodeBackup(document.getElementById("bk-ta").value); S=normalize(Object.assign(defState(),o)); save(); draw(); bmsg("ふっかつ しました"); }
      catch(e){ bmsg("コードが ただしく ないみたい"); }
    });
    on("reset",()=>{ pending="reset"; draw(); });
    on("cancel",()=>{ pending=null; draw(); });
    on("reset2",()=>{ S=defState(); save(); goHome(); });
    if(focusSel){ const el=app.querySelector(focusSel); if(el) el.focus(); }
  };
  draw();
}

