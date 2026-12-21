/* ============ れんしゅうエンジン(えらぶ / こたえる / ボス / ミッション 共通) ============
   1つの 「セッション」= 問題の リスト。1問ごとに 81問の習熟度(S.facts)を きろくし、
   まちがえた問題は すう問あとに もういちど だす(アクティブリコール)。 */
const BOSSES=[null,
 {n:"はじまりの もり",boss:"🐥",name:"ひよこ"},{n:"うさぎの おか",boss:"🐹",name:"ハムスター"},{n:"ねこの むら",boss:"🐻",name:"くま"},
 {n:"おはなばたけ",boss:"🦔",name:"はりねずみ"},{n:"きらきら みずうみ",boss:"🦢",name:"はくちょう"},{n:"どうぶつの もり",boss:"🦉",name:"ふくろう"},
 {n:"にじの やま",boss:"🦚",name:"くじゃく"},{n:"ほうせきの どうくつ",boss:"🐬",name:"いるか"},{n:"ほしの おうこく",boss:"🦒",name:"きりん"}];
const BOSS_PASS=8, FINAL_PASS=18;
const kabel=(a,b)=>`${a} × ${b}`;
const cheer=["やったね！","すごい！","いいね！","てんさい！","ばっちり！","さすが！"];
const oops=["だいじょうぶ！ もういちど やってみよう！","おしい！ もういちど！","ゆっくりで いいよ。 もういちど！"];

function keypadHtml(){
  const k=n=>`<button class="key" data-k="${n}" aria-label="${n}">${n}</button>`;
  return `<div class="pad" role="group" aria-label="すうじキー">${[7,8,9,4,5,6,1,2,3].map(k).join("")}
    <button class="key util" data-k="del" aria-label="けす">⌫</button>${k(0)}<button class="key util ok" data-k="ok" aria-label="けってい">✔</button></div>`;
}
function dotsHtml(a,b){   // かけ算の いみ: a こずつ b かい
  let h=`<div class="vis" aria-hidden="true">`; for(let r=0;r<b;r++){ h+=`<div class="vrow">`+`<span class="vd">${buddy().e}</span>`.repeat(a)+`</div>`; } return h+`</div>`;
}

function startSession(cfg){
  const S_=S; rollDay();
  const items=cfg.items.map(x=>Object.assign({},x));
  let i=0, wrong=0, hintLv=0, hintUsed=false, locked=false, shownAt=0, firstAt=0, typed="", combo=0, bestCombo=0;
  const run={prevRate:overallRate(S),prevMc:masteredCount(S),sid:Date.now().toString(36)+Math.random().toString(36).slice(2,8),kind:cfg.kind,title:cfg.title,total:items.length,done:0,clean:0,asked:0,gems:0,xp:0,newMaster:[],conquered:[],levelUps:0,start:Date.now(),sec:0,cap:false,answers:[],weakAfter:[]};
  const B=buddy(), boss=!!cfg.boss, limit=cfg.speed?60:0;
  let tmr=null, endAt=limit?Date.now()+limit*1000:0, ended=false;
  const talk=(t,cls)=>{ const bb=document.getElementById("bb"); if(bb) bb.textContent=t; if(cls) react(document.getElementById("bdi"),cls); };
  const quit=()=>{ ended=true; clearInterval(tmr); guard=null; cfg.exit?cfg.exit():goHome(); };
  const confirmQuit=()=>{
    if(document.querySelector(".ov")) return;
    const ov=document.createElement("div"); ov.className="ov"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true");
    ov.innerHTML=`<div class="dlg"><div>やめる？<br><small style="font-size:18px;color:#6b5b4b">ここまでの きろくは のこるよ</small></div>
      <button class="btn green" id="keep">つづける</button><button class="btn gray" id="quit" style="font-size:18px">やめる</button></div>`;
    document.body.appendChild(ov); const keep=ov.querySelector("#keep"); keep.focus();
    keep.onclick=()=>ov.remove(); ov.querySelector("#quit").onclick=()=>{ ov.remove(); quit(); };
  };
  /* --- あたらしい くく の しょうかい --- */
  const intro=it=>{
    const {a,b}=it;
    view(`<div class="top"><button class="back" id="bk">✕ やめる</button><div class="count">${esc(cfg.title)}<br>${Math.min(i+1,items.length)} / ${items.length} もんめ</div><div class="hud" style="margin:0"><span class="gem">💎 ${S.coins}</span></div></div>
      <div class="intro"><div class="newtag">✨ あたらしい くく！</div>
        <h1 id="ttl" tabindex="-1" class="m">${a} × ${b} = ${a*b}</h1>
        <div class="yomi big2">${yomi(a,b)} <button id="rd" aria-label="よむ">🔊</button></div>
        ${dotsHtml(a,b)}
        <div class="sub">${a}こずつ ${b}かい → ぜんぶで ${a*b}こ</div>
        <button class="btn green" id="go">おぼえた！ もんだいへ →</button></div>`);
    document.getElementById("bk").onclick=confirmQuit; guard=confirmQuit;
    document.getElementById("rd").onclick=()=>say(yomi(a,b));
    document.getElementById("go").onclick=()=>{ it.introDone=true; show(); };
    say(yomi(a,b));
  };
  /* --- もんだい --- */
  const show=()=>{
    if(ended) return;
    if(i>=items.length) return finishRun();
    const it=items[i], {a,b}=it;
    if(it.intro&&!it.introDone) return intro(it);
    wrong=0; hintLv=0; hintUsed=false; locked=false; typed=""; shownAt=Date.now(); firstAt=0;
    const type=it.mode==="type", ans=a*b;
    const ch=type?null:makeChoices(a,b);
    view(`<div class="top"><button class="back" id="bk">✕ やめる</button><div class="count" aria-live="polite">${esc(cfg.title)}<br>${Math.min(i+1,run.total)} / ${run.total} もんめ${limit?`<br><b id="tleft">${limit}</b>びょう`:""}</div><div class="hud" style="margin:0"><span class="gem">💎 ${S.coins}</span></div></div>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${run.total}" aria-valuenow="${i}"><i style="width:${Math.min(100,i/run.total*100)}%"></i></div>
      <div class="bud"><span class="buddy" id="bdi" aria-hidden="true">${boss?BOSSES[cfg.dan||0]?BOSSES[cfg.dan].boss:B.e:B.e}</span><span class="bubble" id="bb">${i===0?(boss?"ちえくらべ スタート！":B.hi):(it.retry?"さっきの もんだい、もういちど！":"つぎも いってみよう！")}</span></div>
      <div class="qa ${type?"typed":""}"><div class="qleft">
      <div class="q"><h1 id="ttl" tabindex="-1" class="m">${a} × ${b} = <span id="disp" class="disp ${type?"":"qm"}">？</span></h1>
        <div class="y">${NUM[a]} かける ${NUM[b]} は？ <button id="rd" aria-label="もんだいを よむ">🔊</button></div>
        <div class="hintbox" id="hintbox" aria-live="polite"></div></div>
      ${type?"":`<div class="choices">${ch.map(c=>`<button class="choice" data-c="${c}">${c}</button>`).join("")}</div>`}
      <div class="fb" id="fb"></div></div>
      ${type?`<div class="qright">${keypadHtml()}</div>`:""}</div>
      ${boss?"":`<div class="hintrow"><button class="hintbtn" id="hint">💡 ヒント</button></div>`}`);
    document.getElementById("bk").onclick=confirmQuit; guard=confirmQuit;
    document.getElementById("rd").onclick=()=>say(`${NUM[a]} かける ${NUM[b]} は`);
    const hb=document.getElementById("hint"); if(hb) hb.onclick=()=>hint(it);
    if(type){
      app.querySelectorAll(".key").forEach(k=>k.onclick=()=>press(k.dataset.k,it));
    } else app.querySelectorAll(".choice").forEach(btn=>btn.onclick=()=>submit(+btn.dataset.c,it,btn));
  };
  const press=(k,it)=>{
    if(locked) return;
    const disp=document.getElementById("disp"), need=String(it.a*it.b).length;
    if(k==="del") typed=typed.slice(0,-1);
    else if(k==="ok"){ if(typed) return submit(+typed,it); }
    else if(typed.length<2) typed+=k;
    if(disp){ disp.textContent=typed||"？"; disp.classList.toggle("has",!!typed); }
    if(typed.length>=need&&k!=="del"&&k!=="ok") later(()=>{ if(!locked&&typed) submit(+typed,it); },120);
  };
  const keyH=e=>{
    if(!document.getElementById("disp")||document.querySelector(".ov")) return;
    const it=items[i]; if(!it||it.mode!=="type") return;
    if(/^[0-9]$/.test(e.key)) press(e.key,it); else if(e.key==="Backspace") press("del",it); else if(e.key==="Enter") press("ok",it);
  };
  document.removeEventListener("keydown",window.__kukuKey||(()=>{})); window.__kukuKey=keyH; document.addEventListener("keydown",keyH);
  /* --- ヒント(だんかいてき: よみかた → ボール → たしざん/おぼえている くく) --- */
  const hint=it=>{
    if(locked) return; hintUsed=true; hintLv=Math.min(3,hintLv+1);
    const h=hintText(it.a,it.b,hintLv), box=document.getElementById("hintbox");
    box.innerHTML=(hintLv>=2?dotsHtml(it.a,it.b):"")+`<div class="htxt">${h.text}</div>`;
    if(hintLv===1) say(yomi(it.a,it.b));
    const hb=document.getElementById("hint"); if(hb&&hintLv>=3) hb.disabled=true;
    talk("ゆっくり かんがえてみよう","tilt");
  };
  /* --- こたえ --- */
  const submit=(val,it,btn)=>{
    if(locked||ended) return;
    const ans=it.a*it.b; if(!firstAt) firstAt=Date.now();
    const fb=document.getElementById("fb"), type=it.mode==="type";
    if(val===ans){ locked=true; settle(it,true,btn); return; }
    wrong++; softSound();
    if(type){ typed=""; const d=document.getElementById("disp"); if(d){ d.textContent="？"; d.classList.remove("has"); d.classList.add("shake"); setTimeout(()=>d.classList.remove("shake"),400); } }
    else if(btn){ btn.disabled=true; btn.classList.add("tried"); }
    if(wrong===1){
      fb.innerHTML=`<div class="big soft">🤔 ${pick(oops)}</div>${hintUsed||boss?"":`<div>こまったら 💡ヒントを おしてね</div>`}`;
      talk("だいじょうぶ！ もういちど！","tilt"); say_live("もういちど かんがえてみよう");
    } else { locked=true; settle(it,false); }
  };
  const settle=(it,ok,btn)=>{
    const {a,b}=it, ans=a*b, k=a+"x"+b, day=today();
    const first=ok&&wrong===0, ms=(firstAt||Date.now())-shownAt;
    const res={first,ok,hint:hintUsed,typed:it.mode==="type",ms,wrong,retry:!!it.retry};
    const f0=S.facts[k], before=lvOf(f0), ng0=f0?f0.ng:0;
    const info=recordFact(S,a,b,res,day), f=S.facts[k];
    const g=it.retry?{gems:0,eligible:false}:gemForAnswer(S,k,res,info.before,info.after,day);
    let add=g.gems; if(add>0){ const room=Math.max(0,DAILY_CAP-S.daily.earned); if(add>room){ add=room; run.cap=true; } S.coins+=add; S.totalEarned+=add; S.daily.earned+=add; run.gems+=add; }
    if(g.eligible&&first){ run.xp++; S.totalCorrect++; }
    if(!it.retry){ run.asked++; if(first&&!hintUsed) run.clean++; }
    run.answers.push({k,first,ok,hint:hintUsed,ms});
    run.done++;
    let toast="";
    if(info.after===3&&info.before<3){ run.newMaster.push(kabel(a,b)); toast=`💎 ${kabel(a,b)} マスター！`; }
    else if(info.after>info.before&&info.after>=2){ run.levelUps++; toast=`⭐ ${kabel(a,b)} もうすこし！`; }
    if(ok&&before<=1&&ng0>=2&&info.after>=2){ run.conquered.push(kabel(a,b)); toast=`🌈 にがてな ${kabel(a,b)} を こくふく！`; }
    const nxtTxt=(i>=items.length-1&&!(!ok&&!boss&&!it.retry))?"けっかを みる →":"つぎへ →";
    const fb=document.getElementById("fb");
    const qa=document.querySelector(".qa"); if(qa) qa.classList.add("answered");
    { const d0=document.getElementById("disp"); if(d0){ d0.textContent=ans; d0.classList.add("has"); } }
    if(ok){
      combo=first&&!hintUsed?combo+1:0; bestCombo=Math.max(bestCombo,combo);
      if(btn){ btn.classList.add("right"); app.querySelectorAll(".choice").forEach(c=>c.disabled=true); }
      const d=document.getElementById("disp"); if(d){ d.textContent=ans; d.classList.add("has","okk"); }
      okSound(); if(combo>=3) beep([880,1100,1320]);
      sparkle(document.querySelector(".q"));
      fb.innerHTML=`<div class="big pop">${first?(hintUsed?"⭕ できたね！":"⭕ せいかい！"+(g.gems?` 💎+${g.gems}`:"")):"⭕ できたね！"}</div>
        ${combo>=3?`<div class="combo">🔥 ${combo} れんぞく！</div>`:""}${toast?`<div class="toast">${toast}</div>`:""}
        <div class="yomi">${yomi(a,b)}</div><button class="btn blue" id="nx">${nxtTxt}</button>`;
      talk(first&&!hintUsed?pick(cheer):"できた！ えらい！","jump"); say_live("せいかい");
      if(toast&&S.settings.anim) confetti();
    } else {
      app.querySelectorAll(".choice").forEach(c=>{ c.disabled=true; if(+c.dataset.c===ans) c.classList.add("right"); });
      const d=document.getElementById("disp"); if(d){ d.textContent=ans; d.classList.add("has","reveal"); }
      app.querySelectorAll(".key").forEach(c=>c.disabled=true);
      fb.innerHTML=`<div class="big soft">こたえは ${ans} だよ</div>${dotsHtml(a,b)}<div class="yomi">${yomi(a,b)}</div><div class="soft">あとで もういちど やってみよう！</div><button class="btn blue" id="nx">${nxtTxt}</button>`;
      talk("つぎは できるよ！","tilt"); say(yomi(a,b));
      // 数もん あとで もういちど(ボス・スピードでは ださない)
      if(!boss&&!limit&&!it.retry){ const at=Math.min(items.length,i+1+3); items.splice(at,0,{a,b,mode:it.mode,intro:false,retry:true}); run.total=items.filter(x=>!x.retry).length; }
    }
    save();
    const nx=document.getElementById("nx"); if(nx){ nx.onclick=next; nx.focus({preventScroll:true}); }
    if(S.settings.autoNext&&ok) later(next,toast?1000:450);       // せいかい: すぐ つぎへ(0.45びょう。おしゃべりは またない)
    else if(S.settings.autoNext&&!ok) later(next,2400);              // まちがい: こたえを みる じかん
  };
  const next=()=>{ if(ended) return; i++; show(); };
  const finishRun=()=>{ if(ended) return; ended=true; clearInterval(tmr); run.sec=Math.round((Date.now()-run.start)/1000); run.bestCombo=bestCombo; finishSession(cfg,run); };
  if(limit){ tmr=setInterval(()=>{ const left=Math.max(0,Math.ceil((endAt-Date.now())/1000)); const el=document.getElementById("tleft"); if(el) el.textContent=left; if(left<=0&&!ended){ clearInterval(tmr); i=items.length; finishRun(); } },250); }
  show();
}
function sparkle(el){
  if(!el||!S.settings.anim) return;
  const w=document.createElement("div"); w.className="sparkles"; w.setAttribute("aria-hidden","true");
  for(let k=0;k<9;k++){ const s=document.createElement("i"); s.textContent=pick(["✨","⭐","💫"]); s.style.left=(8+Math.random()*84)+"%"; s.style.top=(10+Math.random()*70)+"%"; s.style.animationDelay=(Math.random()*.25)+"s"; w.appendChild(s); }
  el.style.position="relative"; el.appendChild(w); setTimeout(()=>w.remove(),1100);
}

/* ============ セッションの おわり: ジェム・れんぞく・マスター・ボス・ミッション ============ */
function touchStreak(items){
  let used=0,bonus=0;
  if(S.streak.lastDay!==today()){
    if(!S.streak.lastDay) S.streak.count=1;
    else { const missed=dayDiff(S.streak.lastDay,today())-1;
      if(missed<=0) S.streak.count++; else if(missed<=S.freezes){ S.freezes-=missed; used=missed; S.streak.count++; } else S.streak.count=1; }
    S.streak.lastDay=today(); S.streak.best=Math.max(S.streak.best,S.streak.count);
    if(!S.days.includes(today())) S.days.push(today()); S.days=S.days.slice(-90);
    bonus=STREAK_BONUS[S.streak.count]||0;
    if(bonus){ items.push([`🔥 ${S.streak.count}にち れんぞく ボーナス`,bonus]); S.coins+=bonus; S.totalEarned+=bonus; }
  }
  return {used,bonus};
}
function finishSession(cfg,run){
  rollDay(); const day=today(), items=[];
  const score=run.clean, total=run.total;
  const lvBefore=levelOf({totalCorrect:S.totalCorrect-run.xp});
  S.sessions++;
  // 日ごとの 集計(保護者ダッシュボード・メール用)
  const ds=S.dstat[day]||(S.dstat[day]={n:0,ok:0,sec:0,tS:0,tN:0,nm:0,ses:0});
  ds.n+=run.answers.length; ds.ok+=run.answers.filter(x=>x.first&&!x.hint).length; ds.sec+=run.sec; ds.nm+=run.newMaster.length; ds.ses++;
  run.answers.forEach(x=>{ if(x.first&&!x.hint&&x.ms>0){ ds.tS+=Math.min(x.ms,20000); ds.tN++; } });
  ds.rate=overallRate(S); ds.mc=masteredCount(S);
  const keys=Object.keys(S.dstat).sort(); while(keys.length>120) delete S.dstat[keys.shift()];
  // 旧「ベスト」(バッジ用): だん/まぜ のときだけ
  const bkey=cfg.kind==="dan"?String(cfg.dan):cfg.kind==="mix"?"all":null;
  if(bkey){ const sc=Math.min(10,Math.round(score/Math.max(1,total)*10)); if(S.best[bkey]===undefined||sc>S.best[bkey]) S.best[bkey]=sc; }
  // 段マスター・ボス・ミッション・最終
  const extra=[]; let big=null, bonusGems=0;
  for(let d=1;d<=9;d++){ if(danMastered(S,d)&&!S.danDone[d]){ S.danDone[d]=day; bonusGems+=30; extra.push(`🏅 ${d}の だん マスター！ 💎+30`); big=big||{e:"🏅",t:`${d}の だん マスター！`}; } }
  let passed=null;
  if(cfg.kind==="boss"){
    passed=score>=BOSS_PASS; const bs=S.boss[cfg.dan]||(S.boss[cfg.dan]={best:0,clear:""});
    bs.best=Math.max(bs.best,score);
    if(passed&&!bs.clear){ bs.clear=day; bonusGems+=20; const an=bossAnimal(cfg.dan); if(an&&!S.owned.includes(an.id)) S.owned.push(an.id);
      extra.push(`⭐ ボス クリア！ ${an?an.e+" "+an.name+" が なかまに！":""} 💎+20`); big={e:an?an.e:"⭐",t:`${BOSSES[cfg.dan].name}に かったよ！`}; }
  }
  if(cfg.kind==="final"){
    passed=score>=FINAL_PASS;
    if(passed&&!S.final){ S.final={day}; bonusGems+=100; if(!S.owned.includes("elephant")) S.owned.push("elephant"); extra.push("👑 くくマスター ニンテイ！ 💎+100"); big={e:"👑",t:"さいしゅう マスター クリア！"}; }
  }
  if(allMastered(S)&&!S.allDone){ S.allDone=day; bonusGems+=100; extra.push("🏆 81もん ぜんぶ マスター！ 💎+100"); big={e:"🏆",t:"81もん ぜんぶ マスター！"}; }
  if(cfg.kind==="mission"&&(S.mission.day!==day||!S.mission.done)){ S.mission={day,done:true}; bonusGems+=10; extra.push("🗺️ きょうの ぼうけん クリア！ 💎+10"); big=big||{e:"🗺️",t:"きょうの ぼうけん クリア！"}; run.missionClear=true; }
  S.coins+=bonusGems; S.totalEarned+=bonusGems; run.gems+=bonusGems;
  const sb=touchStreak(items);
  S.daily.firstDone=true;
  S.log.push({d:day,t:Date.now(),m:cfg.kind==="dan"?String(cfg.dan):cfg.kind==="mix"?"all":cfg.kind,s:Math.min(10,Math.round(score/Math.max(1,total)*10)),g:run.gems,n:run.answers.length,ok:score,sec:run.sec,nm:run.newMaster.slice(0,9)});
  S.log=S.log.slice(-300);
  const newB=BADGES.filter(b=>!S.badges[b.id]&&b.ok(S)); newB.forEach(b=>S.badges[b.id]=day);
  save();
  const lvAfter=levelOf(S);
  try{ queueSessionReport(cfg,run); }catch(e){}                  // メール(失敗しても きろくは のこる)
  const pct=total?score/total:0, stars=pct>=1?3:pct>=.8?2:pct>=.5?1:0;
  const B=buddy();
  const msg=cfg.kind==="boss"?(passed?"かったよ！ すごい ちえだね！":"おしい！ もういちど ちょうせん できるよ"):
            run.missionClear?"きょうの ぼうけん おしまい！ また あした！":
            pct>=1?"ぜんぶ せいかい！ てんさい！🎉":pct>=.8?"すごい！ もうすこしで ぜんぶ！":pct>=.5?"いいちょうし！":"よく がんばったね！ つぎは もっと できるよ";
  view(`<div class="result">
    <div class="me"><span class="buddy ${pct>=.8?"jump":""}" aria-hidden="true">${B.e}</span></div>
    <h1 id="ttl" tabindex="-1" class="title">${esc(cfg.title)}</h1>
    <div class="stars" aria-label="ほし ${stars}こ">${starStr(stars)}</div>
    <p class="score"><b>${score}</b> / ${total}</p>
    <p class="msg">${msg}</p>
    ${run.newMaster.length?`<div class="banner">💎 あたらしく マスター：${run.newMaster.map(esc).join("、")}</div>`:""}
    ${run.conquered.length?`<div class="banner">🌈 にがてを こくふく：${run.conquered.map(esc).join("、")}</div>`:""}
    ${extra.map(x=>`<div class="banner big">${esc(x)}</div>`).join("")}
    ${newB.map(b=>`<div class="banner">${b.e} あたらしい バッジ「${esc(b.name)}」</div>`).join("")}
    <div class="earn"><div><span>🧠 ぜんぶで</span><span>${run.answers.length}もん</span></div><div><span>💎 ジェム</span><span>+${run.gems}</span></div>
      ${sb.bonus?`<div><span>🔥 ${S.streak.count}にち れんぞく</span><span>💎+${sb.bonus}</span></div>`:""}
      ${lvAfter>lvBefore?`<div><span>🚀 レベルアップ！</span><span>Lv.${lvAfter}</span></div>`:""}</div>
    ${run.cap?`<p class="capnote">きょうの ジェムは ここまで。れんしゅうは なんど でも できるよ！</p>`:""}
    <div class="sticky res-actions">
      ${cfg.kind==="mission"?`<button class="btn green" id="more">もうすこし やる</button>`:`<button class="btn green" id="again">もういちど</button>`}
      ${cfg.kind==="boss"&&!passed?`<button class="btn blue" id="prac">れんしゅう してから</button>`:`<button class="btn blue" id="map">🗺️ ぼうけんマップ</button>`}
      <button class="btn gray" id="hm">ホームへ</button>
    </div></div>`);
  if(lvAfter>lvBefore||newB.length||bonusGems||sb.bonus) levelSound(); else if(pct>=.8) okSound();
  if(S.settings.anim&&(pct>=.8||big||lvAfter>lvBefore)) confetti();
  if(big) ceremony(big);
  const on=(id,fn)=>{ const el=document.getElementById(id); if(el) el.onclick=fn; };
  on("again",()=>cfg.again?cfg.again():goHome());
  on("more",()=>startSession({kind:"extra",title:"おかわり れんしゅう",items:planMission(S,10).map(x=>Object.assign(x,{intro:false}))}));
  on("map",()=>adventureMap());
  on("prac",()=>areaScreen(cfg.dan));
  on("hm",goHome);
}
function ceremony(big){
  if(!S.settings.anim) return;
  const ov=document.createElement("div"); ov.className="ov cer"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-label",big.t);
  ov.innerHTML=`<div class="dlg cerd"><div class="cere pop" aria-hidden="true">${big.e}</div><div>${esc(big.t)}</div><button class="btn green" id="cok">やったー！</button></div>`;
  document.body.appendChild(ov); levelSound(); confetti(); setTimeout(confetti,900);
  const b=ov.querySelector("#cok"); b.focus(); b.onclick=()=>ov.remove(); setTimeout(()=>{ if(ov.isConnected) ov.remove(); },6000);
}

/* きょうの ぼうけん / れんしゅう の はじめかた(まとめ) */
function startMission(){
  const items=planMission(S,12);
  startSession({kind:"mission",title:"きょうの ぼうけん",items,exit:goHome,again:goHome});
}
function quiz(mode){
  if(mode==="all") startSession({kind:"mix",title:"ぜんぶ まぜて",items:planMulti(S,[1,2,3,4,5,6,7,8,9],"auto",10),again:()=>quiz("all")});
  else startSession({kind:"dan",dan:mode,title:`${mode}の だん`,items:planDan(S,mode,"auto"),again:()=>quiz(mode),exit:()=>learn(mode)});
}
