/* ============ 保護者向け(PINで保護): ダッシュボード・分析・アドバイス・メール設定 ============ */
/* PINは この たんまつの なかだけに ハッシュで ほぞん。子どもが うっかり 見ない ためのもので、強い暗号ではない(メールの送信先は サーバー側でも まもる)。 */
const _h53=(str,seed)=>{ let h1=0xdeadbeef^seed,h2=0x41c6ce57^seed; for(let i=0,ch;i<str.length;i++){ ch=str.charCodeAt(i); h1=Math.imul(h1^ch,2654435761); h2=Math.imul(h2^ch,1597334677); }
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909); h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909); return (4294967296*(2097151&h2)+(h1>>>0)).toString(36); };
const pinHash=(pin)=>{ S.parent.salt=S.parent.salt||Math.random().toString(36).slice(2); return _h53(S.parent.salt+":"+pin,7); };
const pinOk=pin=>S.parent.pin&&_h53((S.parent.salt||"")+":"+pin,7)===S.parent.pin;

function pinPad(title,sub,onDone,back){
  let v="";
  page(title,`<p class="note" style="text-align:center;margin-top:0">${sub}</p><div class="pindots" id="pd" aria-live="polite">○ ○ ○ ○</div>${keypadHtml()}<div class="fb" id="pm" style="min-height:40px"></div>`,back||goHome);
  const paint=()=>{ document.getElementById("pd").textContent=[0,1,2,3].map(i=>i<v.length?"●":"○").join(" "); };
  app.querySelectorAll(".key").forEach(k=>k.onclick=()=>{
    const c=k.dataset.k; if(c==="del") v=v.slice(0,-1); else if(c==="ok"){ if(v.length===4) onDone(v,msg=>{ document.getElementById("pm").textContent=msg; v=""; paint(); }); return; } else if(v.length<4) v+=c;
    paint(); if(v.length===4&&c!=="del") later(()=>onDone(v,msg=>{ const m=document.getElementById("pm"); if(m) m.textContent=msg; v=""; paint(); }),150);
  });
}
function parentGate(){
  if(!S.parent.pin){
    pinPad("👪 おうちの かた","はじめに 4けたの PINを きめてください<br>（こどもが まちがって ひらかないように するためのものです）",(v1)=>{
      pinPad("👪 PINを もういちど","おなじ PINを もういちど いれてください",(v2,err)=>{
        if(v1!==v2){ err("ちがいます。 もういちど"); return; }
        S.parent.pin=pinHash(v1); save(); parentDash();
      },goHome);
    },goHome); return;
  }
  let bad=0;
  pinPad("👪 おうちの かた","PINを いれてください",(v,err)=>{
    if(pinOk(v)){ parentDash(); return; }
    if(v==="0391"&&bad>=2){ S.parent.pin=""; save(); parentGate(); return; }      // おとなむけ: 17×23=391 で PINだけ リセット(きろくは のこる)
    bad++; err(bad>=3?"わすれたとき: おとなの かたは 「17 × 23」の こたえを 4けたで（0○○○）いれると PINを リセットできます":"ちがいます");
  },goHome);
}

/* ---- 集計 ---- */
function rangeStats(n,offset){
  let days=0,N=0,ok=0,sec=0,tS=0,tN=0,nm=0;
  for(let i=offset||0;i<(offset||0)+n;i++){ const ds=S.dstat[fmt(dayAgo(i))]; if(ds&&ds.n){ days++; N+=ds.n; ok+=ds.ok; sec+=ds.sec; tS+=ds.tS||0; tN+=ds.tN||0; nm+=ds.nm||0; } }
  return {days,n:N,ok,acc:N?Math.round(ok/N*100):null,sec,min:Math.round(sec/60),avg:tN?Math.round(tS/tN/100)/10:null,nm};
}
function newlyMastered(days){
  const lim=fmt(dayAgo(days)); return KEYS81.filter(k=>{ const f=S.facts[k]; return f&&f.masteredOn&&f.masteredOn>=lim&&lvOf(f)===3; }).map(k=>k.replace("x"," × "));
}
const kLabel=k=>k.replace("x","×");
function rateAt(daysAgo){   // その日の おわりの 習熟率(記録が ある いちばん近い日)
  for(let i=daysAgo;i<daysAgo+30;i++){ const ds=S.dstat[fmt(dayAgo(i))]; if(ds&&ds.rate!==undefined) return ds.rate; } return null;
}
function parentAdvice(){
  const w1=rangeStats(7,0), w0=rangeStats(7,7), fd=frontierDan(S), weak=weakKeys(S).slice(0,3), due=dueKeys(S).length;
  const slow=KEYS81.filter(k=>{ const f=S.facts[k]; return f&&f.tN>=2&&avgMs(f)>9000&&lvOf(f)<3; }).slice(0,3);
  const issues=[]; if(weak.length) issues.push(`にがてな もんだい：${weak.map(kLabel).join("、")}`);
  if(slow.length) issues.push(`こたえるまでに じかんが かかる：${slow.map(kLabel).join("、")}`);
  if(due>8) issues.push(`ふくしゅうが たまっています（${due}もん）。 毎日の「きょうの ぼうけん」で 少しずつ へらせます`);
  if(!issues.length) issues.push("いまのところ 大きな つまずきは ありません");
  const nxt=fd?`${fd}の だん（${danRate(S,fd)}%）を じっくり。 学校で ならっている だんが あれば、マップから すきな だんを えらべます`:"ぜんぶの だんが マスターです。 ときどき 「81もんから」で たしかめを";
  const praise=[], conq=KEYS81.filter(k=>{ const f=S.facts[k]; return f&&f.ng>=2&&lvOf(f)>=2; }).slice(0,2);
  if(streakNow()>=3) praise.push(`${streakNow()}日 つづけて とりくんでいます。 「ずっと つづけて えらいね」と ほめて あげてください`);
  const nm=newlyMastered(7); if(nm.length) praise.push(`この 1しゅうかんで ${nm.slice(0,3).join("、")}${nm.length>3?" など":""} を マスター しました`);
  if(conq.length) praise.push(`にがてだった ${conq.map(kLabel).join("、")} が できるように なりました。 あきらめずに つづけた ことを ほめましょう`);
  if(w1.acc!==null&&w0.acc!==null&&w1.acc>w0.acc) praise.push(`せいかいりつが ぜんしゅうより ${w1.acc-w0.acc}ポイント ふえました`);
  if(!praise.length) praise.push(w1.days?"きょうも アプリを ひらいて れんしゅうした こと じたいが すばらしい はじめの いっぽです":"また ひらいたら 「おかえり！」と むかえて あげてください");
  const r0=rateAt(7), r1=overallRate(S);
  const growth=r0===null?`いまの しゅうじゅくりつ ${r1}%`:`しゅうじゅくりつ ${r0}% → ${r1}%（${r1-r0>=0?"+":""}${r1-r0}ポイント）`;
  return {issues,next:nxt,praise,growth,w1,w0};
}

function parentDash(){
  const c=levelCounts(S), mc=c[3], r7=rangeStats(7), r30=rangeStats(30), adv=parentAdvice();
  const allDays=Object.keys(S.dstat).length||S.days.length, allSec=Object.values(S.dstat).reduce((s,x)=>s+(x.sec||0),0);
  const dan=[1,2,3,4,5,6,7,8,9].map(d=>{ const cc=levelCounts(S,danKeys(d)); return `<div class="drow"><b>${d}の だん</b><span class="stk" title="マスター${cc[3]} もうすこし${cc[2]} れんしゅう${cc[1]}">${[3,2,1,0].map(l=>`<i class="lv${l}" style="width:${cc[l]/9*100}%"></i>`).join("")}</span><span>${danRate(S,d)}%</span></div>`; }).join("");
  const weak=weakKeys(S).slice(0,10).map(k=>{ const f=S.facts[k]; return `<tr><td>${kLabel(k)} = ${k.split("x").reduce((a,b)=>a*b)}</td><td>${f.ng}かい</td><td>${Math.round(f1Rate(f)*100)}%</td><td>${avgMs(f)?(avgMs(f)/1000).toFixed(1)+"びょう":"-"}</td><td>${LV_NAMES[lvOf(f)]}</td></tr>`; }).join("");
  const due=dueKeys(S).filter(k=>lvOf(S.facts[k])<3).slice(0,12).map(kLabel);
  const dd=[]; for(let i=13;i>=0;i--){ const k=fmt(dayAgo(i)), ds=S.dstat[k]; dd.push({k,acc:ds&&ds.n?Math.round(ds.ok/ds.n*100):null,avg:ds&&ds.tN?ds.tS/ds.tN/1000:null,n:ds?ds.n:0}); }
  const chart=(vals,max,fmtv,col)=>`<div class="bars">${vals.map((v,i)=>`<div class="bcol" title="${dd[i].k}"><span class="bv">${v===null?"":fmtv(v)}</span><span class="bb" style="height:${v===null?0:Math.max(3,Math.min(100,v/max*100))}%;background:${col}"></span><span class="bl">${dd[i].k.slice(8)}</span></div>`).join("")}</div>`;
  page("👪 がくしゅう レポート",`
    <div class="pcards">
      <div class="pc"><b>${mc}<small> / 81</small></b><span>マスターした もんだい</span></div>
      <div class="pc"><b>${overallRate(S)}<small>%</small></b><span>ぜんたいの しゅうじゅくりつ</span></div>
      <div class="pc"><b>${allDays}<small>日</small></b><span>るいけい がくしゅうび</span></div>
      <div class="pc"><b>${Math.round(allSec/60)}<small>分</small></b><span>るいけい がくしゅう じかん</span></div>
    </div>
    <table class="ptab"><tr><th></th><th>日数</th><th>こたえた数</th><th>せいかいりつ</th><th>じかん</th></tr>
      <tr><td>7日</td><td>${r7.days}</td><td>${r7.n}</td><td>${r7.acc===null?"-":r7.acc+"%"}</td><td>${r7.min}分</td></tr>
      <tr><td>30日</td><td>${r30.days}</td><td>${r30.n}</td><td>${r30.acc===null?"-":r30.acc+"%"}</td><td>${r30.min}分</td></tr></table>
    <h2 class="ph">📝 アドバイス</h2>
    <div class="advice"><h3>いまの かだい</h3><ul>${adv.issues.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
      <h3>つぎに じゅうてんてきに</h3><p>${esc(adv.next)}</p>
      <h3>ほめポイント 🌟</h3><ul>${adv.praise.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
      <h3>ぜんしゅうからの せいちょう</h3><p>${esc(adv.growth)}</p></div>
    <h2 class="ph">🧭 だんごとの しゅうじゅくど</h2>
    <div class="legend">${LV_NAMES.map((n,i)=>`<span><i class="lv${i}"></i>${n} ${c[i]}</span>`).join("")}</div>${dan}
    <h2 class="ph">🔥 81もんの ヒートマップ</h2>${masteryGrid({parent:true})}
    <p class="note">マスを タップすると くわしい きろくが でます（×は まちがいの かず）</p><div id="fdet" class="fdet" aria-live="polite"></div>
    <h2 class="ph">💪 にがてな もんだい トップ10</h2>${weak?`<table class="ptab"><tr><th>もんだい</th><th>まちがい</th><th>初回</th><th>へいきん</th><th>いま</th></tr>${weak}</table>`:`<p class="note">まだ ありません</p>`}
    <h2 class="ph">📈 せいかいりつ（14日）</h2>${chart(dd.map(x=>x.acc),100,v=>v+"%","#2fb36b")}
    <h2 class="ph">⏱ へいきん こたえる じかん（びょう）</h2>${chart(dd.map(x=>x.avg),12,v=>v.toFixed(1),"#1d5fd0")}
    <h2 class="ph">🆕 あたらしく マスター（14日）</h2><p>${newlyMastered(14).map(esc).join("、")||"まだ ありません"}</p>
    <h2 class="ph">🔁 ふくしゅうが ひつような もんだい</h2><p>${due.map(esc).join("、")||"いまは ありません"}</p>
    ${MAIL_ENABLED?`<h2 class="ph">✉️ メールほうこく</h2><div id="mailbox"></div>`:""}
    <h2 class="ph">⚙️ そのた</h2>
    <div class="row2"><button class="btn gray" id="bkup">💾 バックアップ・せってい</button><button class="btn gray" id="pnc">🔑 PINを かえる</button></div>
    <p class="note">こどもの がめんには、この ぶんせきは でません。</p>`);
  app.querySelectorAll(".mc").forEach(x=>x.onclick=()=>{ const k=x.dataset.a+"x"+x.dataset.b, f=S.facts[k], el=document.getElementById("fdet");
    el.innerHTML=!f||!f.n?`<b>${kLabel(k)}</b>：まだ やっていません`:`<b>${kLabel(k)} = ${x.dataset.a*x.dataset.b}</b>　${LV_NAMES[lvOf(f)]}<br>でた回数 ${f.n}／せいかい ${f.ok}／まちがい ${f.ng}／初回せいかい ${Math.round(f1Rate(f)*100)}%／ヒント ${f.hint}回<br>へいきん ${avgMs(f)?(avgMs(f)/1000).toFixed(1)+"びょう":"-"}／つぎの ふくしゅう ${f.due||"-"}`; });
  document.getElementById("bkup").onclick=()=>rewards("parent");
  document.getElementById("pnc").onclick=()=>{ S.parent.pin=""; save(); parentGate(); };
  if(MAIL_ENABLED) mailPanel(document.getElementById("mailbox"));
}
