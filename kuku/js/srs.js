/* ============ 81問ごとの習熟度・間隔反復(SRS)・出題計画 ============
   ここは画面に依存しない「ロジックだけ」のファイル(node でも テストできる)。
   データは S.facts["7x8"] に 1問ずつ ほぞんする。7×8 と 8×7 は べつべつに きろくする。 */
const KEYS81=[]; for(let a=1;a<=9;a++) for(let b=1;b<=9;b++) KEYS81.push(a+"x"+b);
const INTERVALS=[0,1,3,7,14,30];                       // 間隔(日): 間違い→当日 / 翌日 / 3日後 / 7日後 / 14日後 / 30日後
const LV_NAMES=["これから","れんしゅうちゅう","もうすこし","マスター"];
const LV_COLORS=["#d8d0c2","#f6c630","#6fcdf5","#2fb36b"];
const LV_ICONS=["·","🌱","⭐","💎"];
const DAN_ORDER=[1,2,5,3,4,6,7,8,9];                   // やさしい順(1の段→2→5→3→4→…)
const SLOW_MS=12000;                                   // これより おそい せいかいは 間隔を のばさない(速さは 補助指標)

const _p2=n=>String(n).padStart(2,"0");
const _fmt=d=>d.getFullYear()+"-"+_p2(d.getMonth()+1)+"-"+_p2(d.getDate());
const _todayStr=()=>_fmt(new Date());
const _addDays=(ds,n)=>{ const d=new Date(ds+"T12:00:00"); d.setDate(d.getDate()+n); return _fmt(d); };
const _diff=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/864e5);

const newFact=()=>({n:0,ok:0,ng:0,f1:0,str:0,istr:0,ind:0,indDays:[],tS:0,tN:0,last:0,hint:0,due:"",box:0,gd:"",lm:0});
function factOf(S,a,b){ return (S.facts&&S.facts[a+"x"+b])||null; }

/* 習熟度 0〜3。一度の せいかいでは マスターに ならない。
   マスター = 「選択肢・ヒントなし(=すうじを 自分で入力)」で 初回せいかい を 3回以上、2日以上に わけて、直近も れんぞく せいかい。 */
function lvOf(f){
  if(!f||!f.n) return 0;
  if(f.ind>=3&&f.indDays.length>=2&&f.istr>=2&&f.box>=2) return 3;
  if(f.str>=2||f.istr>=1||f.lm) return 2;
  return 1;
}
const avgMs=f=>f&&f.tN?Math.round(f.tS/f.tN):0;
const f1Rate=f=>f&&f.n?f.f1/f.n:0;

/* 1回の 出題結果を きろく。res={first,ok,hint,typed,ms,wrong}
   first: 1かいめで せいかい / ok: さいごに せいかい(こたえを 見せられたら false) / hint: ヒント使用 / typed: すうじ入力 / wrong: まちがえた回数 */
function recordFact(S,a,b,res,day){
  day=day||_todayStr(); S.facts=S.facts||{};
  const k=a+"x"+b, f=S.facts[k]||(S.facts[k]=newFact());
  const before=lvOf(f);
  f.n++; f.last=Date.now(); f.ng+=res.wrong||0;
  if(res.retry){   // おなじ セッションの「もういちど」: 短期の せいかいなので 習熟度・間隔は すすめない(あすの ふくしゅうへ)
    if(res.ok){ f.ok++; f.due=_addDays(day,1); } else f.due=day;
    return {before,after:lvOf(f),key:k};
  }
  if(res.hint) f.hint++;
  if(res.ok) f.ok++;
  const clean=res.first&&!res.hint;
  if(res.first) f.f1++;
  if(clean){ f.str++; if(res.ms>0){ f.tS+=Math.min(res.ms,20000); f.tN++; } } else f.str=0;
  const independent=clean&&res.typed;
  if(independent){ f.ind++; f.istr++; if(!f.indDays.includes(day)) f.indDays=f.indDays.concat(day).slice(-12); if(f.box>=2&&lvOf(f)===3) f.lm=0; }
  else if(!res.first||!res.ok) f.istr=0;
  else if(res.first&&res.hint) f.istr=0;
  // 復習間隔(ボックス)
  if(!res.ok||(!res.first)){ if(before===3) f.lm=1; f.box=0; }
  else if(res.hint){ /* ヒントを使って せいかい: 間隔は そのまま */ }
  else if(res.typed){ if((res.ms||0)<=SLOW_MS) f.box=Math.min(f.box+1,5); }
  else { if(f.box<2) f.box++; }                           // えらぶ では 2段階まで
  f.due=_addDays(day,INTERVALS[f.box]);
  const after=lvOf(f);
  if(after===3&&before<3){ f.lm=0; f.masteredOn=day; }
  return {before,after,key:k};
}

/* 旧データ(mastery={ok,ng})から facts を つくる。旧アプリは えらぶのみ → もうすこし まで。 */
function migrateV5(s){
  if(!s.facts||typeof s.facts!=="object"||Array.isArray(s.facts)) s.facts={};
  if(!s.migratedFacts){
    const today=_todayStr();
    Object.entries(s.mastery||{}).forEach(([k,m])=>{
      if(!/^[1-9]x[1-9]$/.test(k)||!m||s.facts[k]) return;
      const ok=Math.max(0,+m.ok||0), ng=Math.max(0,+m.ng||0), f=newFact();
      f.n=ok+ng; f.ok=ok; f.ng=ng; f.f1=ok; f.str=Math.min(ok,ng?1:2); f.box=ok>=2&&ng===0?1:0; f.due=today;
      s.facts[k]=f;
    });
    s.migratedFacts=true;
  }
  Object.keys(s.facts).forEach(k=>{ const f=s.facts[k]; if(!/^[1-9]x[1-9]$/.test(k)||!f||typeof f!=="object"){ delete s.facts[k]; return; } s.facts[k]=Object.assign(newFact(),f); if(!Array.isArray(s.facts[k].indDays)) s.facts[k].indDays=[]; });
  if(!s.dstat||typeof s.dstat!=="object"||Array.isArray(s.dstat)) s.dstat={};
  if(!s.danDone||typeof s.danDone!=="object"||Array.isArray(s.danDone)) s.danDone={};
  if(!s.boss||typeof s.boss!=="object"||Array.isArray(s.boss)) s.boss={};
  if(!s.names||typeof s.names!=="object"||Array.isArray(s.names)) s.names={};
  if(!s.mail||typeof s.mail!=="object"||Array.isArray(s.mail)) s.mail={};
  if(!s.parent||typeof s.parent!=="object"||Array.isArray(s.parent)) s.parent={};
  if(!s.village||typeof s.village!=="object"||Array.isArray(s.village)) s.village={placed:[]};
  if(!Array.isArray(s.village.placed)) s.village.placed=[];
  if(!s.mission||typeof s.mission!=="object") s.mission={day:"",done:false};
  return s;
}

/* ---- 集計 ---- */
function levelCounts(S,keys){
  const c=[0,0,0,0]; (keys||KEYS81).forEach(k=>c[lvOf(S.facts&&S.facts[k])]++); return c;
}
const masteredCount=S=>levelCounts(S)[3];
function overallRate(S){ const c=levelCounts(S); return Math.round((c[1]*.25+c[2]*.6+c[3])/81*100); }   // 81問ぜんたいの 習熟率(%)
const danKeys=d=>{ const r=[]; for(let b=1;b<=9;b++) r.push(d+"x"+b); return r; };
function danRate(S,d){ const c=levelCounts(S,danKeys(d)); return Math.round((c[1]*.25+c[2]*.6+c[3])/9*100); }
const danMastered=(S,d)=>levelCounts(S,danKeys(d))[3]===9;
const allMastered=S=>masteredCount(S)===81;
function dueKeys(S,day){
  day=day||_todayStr();
  return KEYS81.filter(k=>{ const f=S.facts[k]; return f&&f.n>0&&f.due&&f.due<=day; });
}
function weakKeys(S){   // にがて: まちがいが おおく、まだ マスターで ない
  return KEYS81.filter(k=>{ const f=S.facts[k]; return f&&f.ng>0&&lvOf(f)<3; })
    .sort((x,y)=>{ const a=S.facts[x], b=S.facts[y]; return (b.ng/(b.n||1)-a.ng/(a.n||1))||(b.ng-a.ng); });
}
function frontierDan(S){   // いま がんばる 段: やさしい順で、まだ マスターで ない 最初の段
  for(const d of DAN_ORDER) if(!danMastered(S,d)) return d;
  return null;
}

/* ---- 出題の計画 ---- */
const _shuf=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const _kab=k=>k.split("x").map(Number);
function modeFor(S,k){ const l=lvOf(S.facts[k]); return l>=2?"type":"choice"; }

/* 「きょうの ぼうけん」: 約12もん(5ふんくらい)。 ふくしゅう + にがて + あたらしい + (あれば)マスター済みの たしかめ */
function planMission(S,size){
  size=size||12; const day=_todayStr(), chosen=[], has=k=>chosen.includes(k);
  const add=k=>{ if(chosen.length<size&&!has(k)) chosen.push(k); };
  const due=dueKeys(S,day).filter(k=>lvOf(S.facts[k])<3).sort((x,y)=>(S.facts[x].due<S.facts[y].due?-1:1));
  const dueMaster=dueKeys(S,day).filter(k=>lvOf(S.facts[k])===3);
  due.slice(0,5).forEach(add);
  weakKeys(S).filter(k=>!has(k)).slice(0,3).forEach(add);
  const fd=frontierDan(S), fresh=[];                     // あたらしく おぼえる(ふつう3つ、ふくしゅうが ない日は 5つ)
  if(fd){ for(const d of [fd].concat(DAN_ORDER.slice(DAN_ORDER.indexOf(fd)+1))){ danKeys(d).forEach(k=>{ if(!S.facts[k]||!S.facts[k].n) fresh.push(k); }); if(fresh.length>=5) break; } }
  fresh.slice(0,chosen.length<4?5:3).forEach(add);
  dueMaster.slice(0,2).forEach(add);
  if(fd){ danKeys(fd).filter(k=>!has(k)&&S.facts[k]&&S.facts[k].n&&lvOf(S.facts[k])<3).forEach(add); }   // 今の段の つづき(すでに やったもの)
  if(chosen.length<size) _shuf(KEYS81.filter(k=>!has(k)&&S.facts[k]&&S.facts[k].n&&lvOf(S.facts[k])<3)).forEach(add);
  if(chosen.length<size) _shuf(KEYS81.filter(k=>!has(k)&&S.facts[k]&&S.facts[k].n)).forEach(add);
  if(chosen.length<3) _shuf(KEYS81.filter(k=>!has(k))).slice(0,3-chosen.length).forEach(add);   // どうしても ない時だけ
  const first=_order(S,chosen), seq=first.map(k=>({k,intro:!S.facts[k]||!S.facts[k].n}));
  let guard=0; while(seq.length<size&&guard++<3){                                     // 足りない分は、同じ問題を あとで もういちど(まぜて)
    const pool=_shuf(first.filter(k=>lvOf(S.facts[k])<3||seq.length<size)); let last=seq[seq.length-1].k;
    for(const k of pool){ if(seq.length>=size) break; if(k===last&&pool.length>1) continue; seq.push({k,intro:false}); last=k; }
  }
  return seq.slice(0,size).map(({k,intro})=>{ const [a,b]=_kab(k); return {a,b,mode:intro?"choice":modeFor(S,k),intro}; });
}
function _order(S,keys){   // あたらしい問題は はやめに、同じ かける数が つづかないように まぜる
  const fresh=keys.filter(k=>!S.facts[k]||!S.facts[k].n), rest=_shuf(keys.filter(k=>!fresh.includes(k)));
  const out=[]; let pool=fresh.concat(rest);
  while(pool.length){
    let i=pool.findIndex(k=>!out.length||_kab(k)[0]!==_kab(out[out.length-1])[0]||_kab(k)[1]!==_kab(out[out.length-1])[1]);
    if(i<0) i=0; out.push(pool.splice(i,1)[0]);
  }
  return out;
}
function planDan(S,d,kind){   // kind: "choice" | "type" | "auto"
  const ks=_order(S,danKeys(d)); ks.push(danKeys(d)[Math.floor(Math.random()*9)]);
  return ks.map(k=>{ const [a,b]=_kab(k); return {a,b,mode:kind==="auto"?modeFor(S,k):kind,intro:false}; });
}
function planMulti(S,ds,kind,n){   // 複数の段 / 81問ぜんぶ から n もん
  const pool=_shuf([].concat(...ds.map(danKeys))).slice(0,n||10);
  return pool.map(k=>{ const [a,b]=_kab(k); return {a,b,mode:kind==="auto"?modeFor(S,k):kind,intro:false}; });
}
function planWeak(S,n){
  let ks=weakKeys(S).slice(0,n||10);
  if(ks.length<(n||10)) ks=ks.concat(_shuf(KEYS81.filter(k=>!ks.includes(k)&&S.facts[k]&&S.facts[k].n&&lvOf(S.facts[k])<3)).slice(0,(n||10)-ks.length));
  return ks.map(k=>{ const [a,b]=_kab(k); return {a,b,mode:"type",intro:false}; });
}
function planFact(S,a,b){   // マスのタップ: その問題を 3かい(まぜながら)
  const k=a+"x"+b, nb=KEYS81.filter(x=>x!==k&&(_kab(x)[0]===a||_kab(x)[1]===b)).sort(()=>Math.random()-.5).slice(0,2);
  const seq=[k,nb[0],k,nb[1],k].filter(Boolean);
  return seq.map((x,i)=>{ const [p,q]=_kab(x); return {a:p,b:q,mode:i===0?modeFor(S,k):"type",intro:i===0&&(!S.facts[k]||!S.facts[k].n)}; });
}
function planBoss(S,d){   // ボス: その段を 選択肢なしで 10もん
  const ks=_order(S,danKeys(d)); ks.push(danKeys(d)[Math.floor(Math.random()*9)]);
  return ks.map(k=>{ const [a,b]=_kab(k); return {a,b,mode:"type",intro:false}; });
}
function planFinal(S){   // 最終マスターチャレンジ: 81問から 20もん(各段 2もん以上)
  const picks=[]; for(let d=1;d<=9;d++){ _shuf(danKeys(d)).slice(0,2).forEach(k=>picks.push(k)); }
  _shuf(KEYS81.filter(k=>!picks.includes(k))).slice(0,2).forEach(k=>picks.push(k));
  return _shuf(picks).map(k=>{ const [a,b]=_kab(k); return {a,b,mode:"type",intro:false}; });
}

/* ---- ヒント ---- */
function hintText(a,b,level){
  const ans=a*b;
  if(level===1) return {text:`よみかた：${YOMI[a][b-1]}`,kind:"yomi"};
  if(level===2) return {text:`${a}こずつ ${b}かい → ぜんぶで ${ans}こ`,kind:"dots"};
  const adds=Array(b).fill(a).join(" ＋ ");
  let derive="";
  if(b>=2) derive=`${a} × ${b-1} = ${a*(b-1)} に ${a} を たすと ${ans}`;
  else derive=`${a} × 1 は ${a} のままだよ`;
  if(a===b) derive=`${a} × ${a-1} = ${a*(a-1)} に ${a} を たすと ${ans}`;
  return {text:`${adds} = ${ans}<br><small>${derive}（${b} × ${a} も おなじ ${ans}）</small>`,kind:"add"};
}

/* ---- ごほうび(ジェム)ルール: じっさいの 上達に ひもづける ---- */
function gemForAnswer(S,k,res,levelBefore,levelAfter,day){
  // 先に覚えた かんたんな問題の くりかえしでは ジェムが 増えない
  const f=S.facts[k]; let g=0;
  const eligible=res.first&&!res.hint&&(levelBefore<3||(f.due&&f.due<=day));
  if(eligible&&f.gd!==day){ g+=1; f.gd=day; }
  if(levelAfter>levelBefore){ g+= levelAfter===3?5:levelAfter===2?2:0; }
  return {gems:g,eligible};
}
