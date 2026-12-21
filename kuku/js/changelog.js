/* ============ バージョンと「なにが かわった？」 ============
   あたらしい版を だすときは、ここの いちばん上に 1つ たして、core.js の APP_VERSION と sw.js の VERSION を おなじ値に します。 */
const CHANGELOG=[
 {v:"2026-12-21e",title:"つぎへ すすむのが はやく なったよ",items:["せいかいしたら、0.5びょうで つぎの もんだいへ すすむよ（ボタンを おさなくて いいよ）","おしい とき（2かい まちがえた とき）は、こたえを みる じかんを すこし とってから すすむよ"]},
 {v:"2026-12-21d",title:"バージョンが わかるように なったよ",items:["トップがめんの いちばん したに、バージョンと こうしんした ひが でるよ","「なにが かわった？」を おすと、あたらしく なったことが みられるよ","あたらしい バージョンに なったときは、おしらせが でるよ"]},
 {v:"2026-12-21c",title:"こたえた あとが らくに なったよ",items:[
  "こたえたら、こたえが おおきく でて、「つぎへ」が すぐ したに でるよ（スクロール いらない）",
  "せいかいしたら、すぐ つぎの もんだいへ すすむよ（はやく なった）"]},
 {v:"2026-12-21b",title:"おうちの かた の せいり",items:["おうちの かた の がめんから、まだ つかえない メールの せっていを かくしたよ"]},
 {v:"2026-12-21a",title:"おおきな アップデート！",items:[
  "「きょうの ぼうけん」：5ふんで できる、じぶんに あった もんだいが じどうで えらばれるよ",
  "81もん ひとつずつ おぼえた ぐあいを きろく。にがてな もんだいは、あとで また でてくるよ",
  "「こたえる」：すうじを じぶんで いれる れんしゅうが できたよ",
  "ヒント：よみかた・ボール・たしざん で おしえてくれるよ",
  "ぼうけんマップ：9この エリアが、れんしゅうすると にぎやかに なるよ",
  "ボスに ちょうせん：クリアすると あたらしい どうぶつが なかまに！",
  "どうぶつむら：なまえを つけたり、ずかんを みたり できるよ",
  "できたこと：81もんの マスターマップと、にんていしょう",
  "おうちの かた（PINつき）：がくしゅうの ようすと アドバイスが みられるよ",
  "iPadに あわせて、もじと ボタンを おおきく したよ"]},
 {v:"2026-12-20g",title:"おんがく と iPad",items:["やさしい おんがく（BGM）に なったよ。おんがくは せっていで OFFに できるよ","iPad で おとが でやすく なったよ"]}
];
const verDate=v=>{ const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(v||""); return m?`${+m[2]}がつ${+m[3]}にち`:""; };
const SEEN_KEY="kuku-seen-ver";
const seenVer=()=>{ try{ return localStorage.getItem(SEEN_KEY)||""; }catch(e){ return ""; } };
const markSeen=()=>{ try{ localStorage.setItem(SEEN_KEY,APP_VERSION); }catch(e){} };
const hasNewVer=()=>{ const s=seenVer(); return !!s&&s!==APP_VERSION; };   // はじめて つかう人には「あたらしい」と いわない
function showChangelog(){
  if(document.querySelector(".ov")) return;
  markSeen();
  const ov=document.createElement("div"); ov.className="ov"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label","なにが かわった？");
  ov.innerHTML=`<div class="dlg chg"><h2>✨ なにが かわった？</h2><div class="chgl">${CHANGELOG.map((c,i)=>`<section><h3>${i===0?`<span class="newtag2">いまの バージョン</span> `:""}${esc(verDate(c.v))}　<small>${esc(c.v)}</small></h3><b>${esc(c.title)}</b><ul>${c.items.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section>`).join("")}</div><button class="btn green" id="chgok">とじる</button></div>`;
  document.body.appendChild(ov); const b=ov.querySelector("#chgok"); b.focus(); b.onclick=()=>{ ov.remove(); if(atHome) home(); };
}
