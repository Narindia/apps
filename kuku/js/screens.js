/* ============ 子ども向けの 画面: ホーム / れんしゅう / ぼうけんマップ / できたこと ============ */
const AREAS=[null,
 {n:"はじまりの もり",e:"🌲",g:["🌱","🌿","🌳","🍄","🦋","🐿️"]},
 {n:"うさぎの おか",e:"⛰️",g:["🌱","🥕","🌼","🐰","🏡","🌈"]},
 {n:"ねこの むら",e:"🏘️",g:["🐟","🧶","🏠","🐱","🐈","⛲"]},
 {n:"おはなばたけ",e:"🌷",g:["🌱","🌷","🌻","🌸","🐝","🦋"]},
 {n:"きらきら みずうみ",e:"🏞️",g:["💧","🪷","🦆","⛵","🐟","🦢"]},
 {n:"どうぶつの もり",e:"🌳",g:["🌰","🐿️","🦔","🦌","🦉","🏕️"]},
 {n:"にじの やま",e:"🗻",g:["☁️","🌤️","🌈","🦚","🎪","🪁"]},
 {n:"ほうせきの どうくつ",e:"🕳️",g:["🪨","💎","🔦","🐬","👑","🏺"]},
 {n:"ほしの おうこく",e:"🏰",g:["⭐","🌙","🚀","🌟","🎡","🏰"]}
];
const areaStage=r=>r>=95?6:r>=75?5:r>=55?4:r>=35?3:r>=15?2:r>0?1:0;
const sceneHtml=d=>{ const st=areaStage(danRate(S,d)); return AREAS[d].g.map((x,i)=>`<span class="${i<st?"on":"off"}" aria-hidden="true">${i<st?x:"・"}</span>`).join(""); };
const pctBar=(p,col)=>`<div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%;${col?`background:${col}`:""}"></i></div>`;

/* ---- ホーム: 4つの ボタンだけ ---- */
function home(){
  if(needReload){ needReload=false; location.reload(); return; }
  rollDay();
  const b=buddy(), sn=streakNow(), day=today(), done=S.mission.day===day&&S.mission.done;
  const inLv=S.totalCorrect%PER_LEVEL, mc=masteredCount(S), due=dueKeys(S).length;
  const doneToday=S.streak.lastDay===day;
  view(`${hud()}
    <div class="hero"><button class="ch" id="bd" aria-label="${b.name}を タップ"><span class="buddy" id="bdi">${b.e}</span></button>
      <div class="side"><h1 id="ttl" tabindex="-1">くくを おぼえよう！</h1><span class="bubble" id="bb">${done?"きょうも えらい！":b.hi}</span></div></div>
    <div class="xp" role="progressbar" aria-valuemin="0" aria-valuemax="${PER_LEVEL}" aria-valuenow="${inLv}"><i style="width:${inLv/PER_LEVEL*100}%"></i></div>
    <div class="xpl">つぎの レベルまで あと ${PER_LEVEL-inLv}</div>
    <button class="mission ${done?"done":""}" id="ms">
      <span class="mi" aria-hidden="true">${done?"✅":"🗺️"}</span>
      <span class="mt"><small>${done?"きょうの ぼうけん クリア！":"5ふんで できるよ"}</small><b>きょうの ぼうけん</b>
      <small>${done?"もういちど あそぶ ▶":due?`ふくしゅう ${Math.min(due,5)}もん ＋ あたらしい くく`:"あたらしい くくを おぼえよう ▶"}</small></span>
    </button>
    <div class="streak2"><span>${sn>0?`<span class="flame">🔥</span> ${sn}にち れんぞく`:"🔥 きょうから はじめよう"}</span><span class="mcnt">💎 マスター ${mc} / 81</span></div>
    ${weekStrip()}
    ${hasNewVer()?`<button class="newver" id="nv">🎉 あたらしく なったよ！ なにが かわったか みてみよう</button>`:""}
    <div class="tiles">
      <button class="tile t-pr" id="pr"><span aria-hidden="true">📚</span><b>くくの れんしゅう</b><small>おぼえる・えらぶ・こたえる</small></button>
      <button class="tile t-vi" id="vi"><span aria-hidden="true">🏡</span><b>どうぶつむら</b><small>なかま・おみせ・ずかん</small></button>
      <button class="tile t-ac" id="ac"><span aria-hidden="true">🏅</span><b>できたこと</b><small>マップ・バッジ・にんてい</small></button>
    </div>
    <div class="foot"><button class="plain" id="pa">👪 おうちの かた</button><br><button class="plain ver" id="ver" aria-label="バージョン ${APP_VERSION}。なにが かわったか みる">バージョン ${APP_VERSION}（${verDate(APP_VERSION)} こうしん）・なにが かわった？</button></div>`,true);
  if(!seenVer()) markSeen();
  document.getElementById("bd").onclick=()=>{ react(document.getElementById("bdi"),"jump"); document.getElementById("bb").textContent=b.hi; say(b.hi); };
  document.getElementById("ms").onclick=startMission;
  document.getElementById("pr").onclick=practiceMenu;
  document.getElementById("vi").onclick=village;
  document.getElementById("ac").onclick=achievements;
  document.getElementById("pa").onclick=parentGate;
  document.getElementById("ver").onclick=showChangelog; const nv=document.getElementById("nv"); if(nv) nv.onclick=showChangelog;
}

/* ---- 共通: 戻る つきの ページ ---- */
function page(title,body,back){
  view(`<div class="top"><button class="back" id="bk" aria-label="もどる">← もどる</button><div class="hud" style="margin:0"><span class="gem">💎 ${S.coins}</span></div></div>
    <h1 class="title" id="ttl" tabindex="-1">${title}</h1>${body}`);
  document.getElementById("bk").onclick=back||goHome;
}
function danPicker(title,cb,opts){
  opts=opts||{};
  const cells=[1,2,3,4,5,6,7,8,9].map(d=>`<button class="dan" style="background:${COLORS[d]}" data-d="${d}" aria-label="${d}のだん"><div class="n">${d}</div><div class="t">のだん</div><div class="s" aria-hidden="true">${danRate(S,d)}%</div></button>`).join("");
  page(title,`<div class="grid">${cells}</div>${opts.mix?`<div class="row2" style="grid-template-columns:1fr"><button class="btn blue" id="mx">🎲 ぜんぶ まぜて</button></div>`:""}`,practiceMenu);
  app.querySelectorAll(".dan").forEach(x=>x.onclick=()=>cb(+x.dataset.d));
  const m=document.getElementById("mx"); if(m) m.onclick=()=>cb("all");
}

/* ---- くくの れんしゅう(4だんかい) ---- */
function practiceMenu(){
  const nm=S.final?"":"";
  page("📚 くくの れんしゅう",`<div class="steps">
      <button class="step s1" id="s1"><span class="si" aria-hidden="true">📖</span><span><b>1 おぼえる</b><small>きく・よむ・イラストで わかる</small></span></button>
      <button class="step s2" id="s2"><span class="si" aria-hidden="true">👆</span><span><b>2 えらぶ</b><small>3〜4この なかから えらぶ</small></span></button>
      <button class="step s3" id="s3"><span class="si" aria-hidden="true">🔢</span><span><b>3 こたえる</b><small>すうじを じぶんで いれる</small></span></button>
      <button class="step s4" id="s4"><span class="si" aria-hidden="true">⚔️</span><span><b>4 チャレンジ</b><small>まぜる・にがて・スピード</small></span></button>
    </div>
    <div class="row2"><button class="btn green" id="mp">🗺️ ぼうけんマップ</button><button class="btn blue" id="bs">🐾 ボスに ちょうせん</button></div>`);
  document.getElementById("s1").onclick=()=>danPicker("📖 おぼえる",d=>learn(d));
  const sel=(kind,title)=>danPicker(title,d=>d==="all"?startSession({kind:"mix",title:"ぜんぶ まぜて",items:planMulti(S,[1,2,3,4,5,6,7,8,9],kind,10),again:()=>sel(kind,title),exit:practiceMenu})
    :startSession({kind:"dan",dan:d,title:`${d}の だん`,items:planDan(S,d,kind),again:()=>startSession({kind:"dan",dan:d,title:`${d}の だん`,items:planDan(S,d,kind),exit:practiceMenu}),exit:practiceMenu}),{mix:true});
  document.getElementById("s2").onclick=()=>sel("choice","👆 えらぶ");
  document.getElementById("s3").onclick=()=>sel("type","🔢 こたえる");
  document.getElementById("s4").onclick=challengeMenu;
  document.getElementById("mp").onclick=adventureMap;
  document.getElementById("bs").onclick=bossPicker;
}
function challengeMenu(){
  const learned=[1,2,3,4,5,6,7,8,9].filter(d=>danKeys(d).some(k=>S.facts[k]&&S.facts[k].n));
  page("⚔️ チャレンジ",`<div class="list2">
    <button class="btn blue" id="c1">🎯 だんの なかから ランダム</button>
    <button class="btn green" id="c2">🌀 やった だんを まぜる</button>
    <button class="btn" id="c3">🌍 81もん ぜんぶ から</button>
    <button class="btn gray" id="c4">💪 にがてな もんだい だけ</button>
    <button class="btn" id="c5" style="background:#c0392b">⏱ スピード(60びょう)</button></div>
    <p class="note">タイマーは スピードの ときだけ。ふだんは ゆっくり かんがえて だいじょうぶ！</p>`,practiceMenu);
  const go=(kind,title,items,extra)=>startSession(Object.assign({kind,title,items,exit:challengeMenu},extra||{}));
  document.getElementById("c1").onclick=()=>danPicker("🎯 どの だん？",d=>d==="all"?go("mix","ぜんぶ まぜて",planMulti(S,[1,2,3,4,5,6,7,8,9],"type",10)):go("dan",`${d}の だん`,planDan(S,d,"type"),{dan:d}),{mix:true});
  document.getElementById("c2").onclick=()=>go("mix","まぜまぜ",planMulti(S,learned.length?learned:[1,2],"type",10));
  document.getElementById("c3").onclick=()=>go("mix","81もん から",planMulti(S,[1,2,3,4,5,6,7,8,9],"type",10));
  document.getElementById("c4").onclick=()=>go("weak","にがて だけ",planWeak(S,10));
  document.getElementById("c5").onclick=()=>go("speed","スピード",planMulti(S,learned.length?learned:[1,2],"type",40),{speed:true});
}

/* ---- ぼうけんマップ ---- */
function adventureMap(){
  const cards=[1,2,3,4,5,6,7,8,9].map(d=>{
    const r=danRate(S,d), c=levelCounts(S,danKeys(d)), cl=S.boss[d]&&S.boss[d].clear;
    return `<button class="area" data-d="${d}" style="--c:${COLORS[d]}" aria-label="${d}のだん ${AREAS[d].n} しゅうじゅくど ${r}パーセント">
      <span class="ah"><span class="ae" aria-hidden="true">${AREAS[d].e}</span><span><b>${d}の だん</b><small>${AREAS[d].n}</small></span><span class="ab" aria-hidden="true">${cl?"⭐":""}${S.danDone[d]?"🏅":""}</span></span>
      <span class="sc">${sceneHtml(d)}</span>${pctBar(r,COLORS[d])}<small>マスター ${c[3]} / 9　${r}%</small></button>`;
  }).join("");
  page("🗺️ ぼうけんマップ",`<p class="note" style="margin-top:0">すきな ところから すすめるよ。れんしゅうすると まちが にぎやかに なるよ！</p><div class="areas">${cards}</div>`,practiceMenu);
  app.querySelectorAll(".area").forEach(x=>x.onclick=()=>areaScreen(+x.dataset.d));
}
function areaScreen(d){
  const cells=[1,2,3,4,5,6,7,8,9].map(b=>{ const f=S.facts[d+"x"+b], l=lvOf(f);
    return `<button class="cell lv${l}" data-b="${b}" aria-label="${d}かける${b} ${LV_NAMES[l]}"><span class="cq">${d}×${b}</span><span class="ci" aria-hidden="true">${LV_ICONS[l]}</span></button>`; }).join("");
  const bs=S.boss[d];
  page(`${AREAS[d].e} ${d}の だん`,`<p class="note" style="margin-top:0;text-align:center"><b>${AREAS[d].n}</b></p>
    <div class="scene big">${sceneHtml(d)}</div>${pctBar(danRate(S,d),COLORS[d])}
    <div class="legend">${LV_NAMES.map((n,i)=>`<span><i class="lv${i}"></i>${n}</span>`).join("")}</div>
    <div class="cells">${cells}</div>
    <p class="note">マスを タップすると、その もんだいを れんしゅう できるよ</p>
    <div class="row2"><button class="btn blue" id="lr">📖 おぼえる</button><button class="btn green" id="pr">✏️ れんしゅう</button></div>
    <div class="row2" style="grid-template-columns:1fr"><button class="btn bossb" id="bs">${BOSSES[d].boss} ${BOSSES[d].name}に ちょうせん！${bs&&bs.clear?" ⭐":""}</button></div>`,adventureMap);
  app.querySelectorAll(".cell").forEach(c=>c.onclick=()=>{ const b=+c.dataset.b; startSession({kind:"fact",title:`${d} × ${b}`,items:planFact(S,d,b),exit:()=>areaScreen(d),again:()=>areaScreen(d)}); });
  document.getElementById("lr").onclick=()=>learn(d);
  document.getElementById("pr").onclick=()=>quiz(d);
  document.getElementById("bs").onclick=()=>bossIntro(d);
}
function bossPicker(){
  page("🐾 ボスに ちょうせん",`<p class="note" style="margin-top:0">どうぶつと ちえくらべ！ すうじを じぶんで いれて ${BOSS_PASS}もん いじょう せいかいで クリア。なんど でも ちょうせん できるし、まちがえても ジェムは へらないよ。</p>
    <div class="list2">${[1,2,3,4,5,6,7,8,9].map(d=>`<button class="btn" style="background:${COLORS[d]}" data-d="${d}">${BOSSES[d].boss} ${d}の だん：${BOSSES[d].name} ${S.boss[d]&&S.boss[d].clear?"⭐":""}</button>`).join("")}
    ${finalReady()?`<button class="btn gold" id="fin">👑 さいしゅう マスター チャレンジ ${S.final?"⭐":""}</button>`:`<button class="btn gray" disabled>👑 さいしゅう チャレンジ（9つの ボスに かつと ひらくよ）</button>`}</div>`,practiceMenu);
  app.querySelectorAll("[data-d]").forEach(x=>x.onclick=()=>bossIntro(+x.dataset.d));
  const f=document.getElementById("fin"); if(f) f.onclick=()=>startSession({kind:"final",title:"さいしゅう マスター",boss:true,items:planFinal(S),exit:bossPicker,again:bossPicker});
}
const finalReady=()=>[1,2,3,4,5,6,7,8,9].every(d=>S.boss[d]&&S.boss[d].clear);
function bossIntro(d){
  const bo=BOSSES[d], bs=S.boss[d]||{best:0};
  page(`${bo.boss} ${bo.name}`,`<div class="bossbox"><div class="bigemo pop" aria-hidden="true">${bo.boss}</div>
    <p>「${d}の だんで ちえくらべ しよう！」</p>
    <p class="note">すうじを じぶんで いれてね。${BOSS_PASS}もん いじょう せいかいで クリア！<br>ヒントは ないけど、ゆっくり かんがえて だいじょうぶ。</p>
    <p class="note">${bs.clear?`⭐ クリア ずみ！ ベスト ${bs.best}/10`:`ベスト ${bs.best}/10`}</p>
    <button class="btn green" id="go">ちょうせん する！</button></div>`,()=>areaScreen(d));
  document.getElementById("go").onclick=()=>startSession({kind:"boss",dan:d,title:`${bo.name}との ちえくらべ`,boss:true,items:planBoss(S,d),exit:()=>areaScreen(d),again:()=>bossIntro(d)});
}

/* ---- できたこと: 81マスター・バッジ・にんてい ---- */
function masteryGrid(opt){
  opt=opt||{}; let h=`<div class="mgrid" role="grid" aria-label="81もんの マスターマップ"><div class="mh"></div>`;
  for(let b=1;b<=9;b++) h+=`<div class="mh">${b}</div>`;
  for(let a=1;a<=9;a++){
    h+=`<div class="mh">${a}</div>`;
    for(let b=1;b<=9;b++){
      const f=S.facts[a+"x"+b], l=lvOf(f);
      const inner=opt.parent?(f&&f.n?`<small>${f.ng?"×"+f.ng:"○"}</small>`:""):`<span aria-hidden="true">${LV_ICONS[l]}</span>`;
      h+=`<button class="mc lv${l}${opt.parent?" ph":""}" data-a="${a}" data-b="${b}" aria-label="${a}かける${b} ${LV_NAMES[l]}">${inner}</button>`;
    }
  }
  return h+`</div>`;
}
function achievements(){
  const c=levelCounts(S), mc=c[3];
  const title=S.allDone?"🏆 くくの たつじん":S.final?"👑 くくマスター":mc>=27?"⭐ くくの たんけんか":mc>=1?"🌱 くくの ぼうけんしゃ":"🌱 はじめの いっぽ";
  page("🏅 できたこと",`<div class="titlecard"><div>${title}</div><div class="cnt"><b>${mc}</b> / 81 マスター</div>${pctBar(Math.round(mc/81*100),"#2fb36b")}</div>
    <div class="legend">${LV_NAMES.map((n,i)=>`<span><i class="lv${i}"></i>${n} ${c[i]}</span>`).join("")}</div>
    ${masteryGrid()}
    <p class="note">マスを タップすると れんしゅう できるよ</p>
    <div class="row2"><button class="btn gray" id="bd">🏅 バッジ</button><button class="btn ${S.allDone?"gold":"gray"}" id="ct">📜 にんていしょう</button></div>`);
  app.querySelectorAll(".mc").forEach(x=>x.onclick=()=>{ const a=+x.dataset.a, b=+x.dataset.b; startSession({kind:"fact",title:`${a} × ${b}`,items:planFact(S,a,b),exit:achievements,again:achievements}); });
  document.getElementById("bd").onclick=()=>rewards("badge");
  document.getElementById("ct").onclick=certificate;
}
function certificate(){
  if(!S.allDone){
    page("📜 にんていしょう",`<p class="note" style="font-size:20px;text-align:center">81もん ぜんぶ マスターすると<br>「くくマスター にんていしょう」が もらえるよ！<br><b>いま ${masteredCount(S)} / 81</b></p>`,achievements); return;
  }
  const nm=(S.parent.certName||"").slice(0,12);
  page("📜 にんていしょう",`<canvas id="cv" width="1200" height="850" style="display:none"></canvas><img id="cimg" alt="くくマスター にんていしょう" class="cert">
    <label class="note" for="nm">おなまえ（この たんまつの なかだけ。そとには おくらないよ）</label>
    <input id="nm" class="txt" maxlength="12" value="${esc(nm)}" placeholder="おなまえ">
    <p class="note">がぞうを ながおしすると ほぞん できるよ。</p>
    <a class="btn green dl" id="dl" download="kuku-master.png">📥 ほぞん する</a>`,achievements);
  const draw=()=>{
    const cv=document.getElementById("cv"), x=cv.getContext("2d"), name=document.getElementById("nm").value.trim()||"　　　　　";
    x.fillStyle="#fff8e7"; x.fillRect(0,0,1200,850);
    x.strokeStyle="#e0b000"; x.lineWidth=18; x.strokeRect(30,30,1140,790); x.strokeStyle="#b45309"; x.lineWidth=4; x.strokeRect(58,58,1084,734);
    x.textAlign="center"; x.fillStyle="#b45309"; x.font="bold 76px sans-serif"; x.fillText("くくマスター にんていしょう",600,190);
    x.font="100px serif"; x.fillText("🏆 "+buddy().e+" 💎",600,330);
    x.fillStyle="#3b2f2f"; x.font="bold 80px sans-serif"; x.fillText(name+" さん",600,470);
    x.font="bold 44px sans-serif"; x.fillText("九九81もんを ぜんぶ マスターしました！",600,570);
    x.font="36px sans-serif"; x.fillText("よく がんばりました。 すばらしい！",600,640);
    x.fillStyle="#6b5b4b"; x.font="32px sans-serif"; x.fillText(S.allDone.replace(/-/g,"/"),600,740);
    const url=cv.toDataURL("image/png"); document.getElementById("cimg").src=url; document.getElementById("dl").href=url;
  };
  draw();
  document.getElementById("nm").oninput=e=>{ S.parent.certName=e.target.value.slice(0,12); save(); draw(); };
}
