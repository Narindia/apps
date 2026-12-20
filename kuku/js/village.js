/* ============ どうぶつむら: なかま・なまえ・かざり・ずかん ============ */
/* ボスに かつと 仲間に なる どうぶつ(おみせでは うらない) */
const BOSS_ANIMALS=[null,
 {id:"b1",e:"🐥",name:"ひよこ",hi:"ぴよぴよ！ いっしょだよ"},{id:"b2",e:"🐹",name:"ハムスター",hi:"もぐもぐ たのしいね"},
 {id:"b3",e:"🐻",name:"くま",hi:"のんびり いこうね"},{id:"b4",e:"🦔",name:"はりねずみ",hi:"ちくちく だいじょうぶ！"},
 {id:"b5",e:"🦢",name:"はくちょう",hi:"すいすい すすもう"},{id:"b6",e:"🦉",name:"ふくろう",hi:"ホーホー かしこいね"},
 {id:"b7",e:"🦚",name:"くじゃく",hi:"きれいに できたね"},{id:"b8",e:"🐬",name:"いるか",hi:"きゅー！ すごいね"},
 {id:"b9",e:"🦒",name:"きりん",hi:"たかーく みえるよ"}];
BOSS_ANIMALS.forEach((a,d)=>{ if(a) ANIMALS.push({id:a.id,e:a.e,name:a.name,price:0,hi:a.hi,boss:d}); });
ANIMALS.push({id:"elephant",e:"🐘",name:"ぞう",price:0,hi:"ぱおーん！ マスターだね",final:true});
const bossAnimal=d=>BOSS_ANIMALS[d]||null;
[{id:"sunflower",e:"🌻",name:"ひまわり",price:15},{id:"tulip",e:"🌷",name:"チューリップ",price:15},
 {id:"fountain",e:"⛲",name:"ふんすい",price:60},{id:"tent",e:"🎪",name:"サーカス",price:90},{id:"ferris",e:"🎡",name:"かんらんしゃ",price:130}]
 .forEach(x=>{ if(!DECOR.some(y=>y.id===x.id)) DECOR.push(x); });

const nameOf=a=>(S.names&&S.names[a.id])||a.name;
const hiddenDecor=()=>(S.village.hidden=S.village.hidden||[]);
function village(){
  const mine=ANIMALS.filter(a=>hasAnimal(a.id)), decor=DECOR.filter(x=>S.owned.includes(x.id)&&!hiddenDecor().includes(x.id)), b=buddy();
  const sel=village.sel&&mine.find(a=>a.id===village.sel)||b;
  page("🏡 どうぶつむら",`<div class="zoo vill"><div class="sky">${decor.map(x=>`<span role="img" aria-label="${x.name}">${x.e}</span>`).join("")}</div>
      ${mine.map((a,i)=>`<button class="an" data-an="${a.id}" aria-label="${esc(nameOf(a))}" style="left:${(i*13)%62+2}%;bottom:${10+(i%3)*34}px;--dx:${36+(i%4)*18}px;animation-duration:${6+(i%5)*1.9}s"><span class="in ${a.id===S.buddy?"me":""}">${a.e}</span><span class="nm">${esc(nameOf(a))}</span></button>`).join("")}</div>
    <div class="prog" id="sel"></div>
    <div class="row2"><button class="btn green" id="sh">🛒 おみせ</button><button class="btn blue" id="zk">📖 ずかん</button></div>
    <div class="sec">🌸 かざりを おく・かたづける</div>
    <div class="chips">${DECOR.filter(x=>S.owned.includes(x.id)).map(x=>`<button class="chip ${hiddenDecor().includes(x.id)?"":"on"}" data-dc="${x.id}" aria-pressed="${!hiddenDecor().includes(x.id)}">${x.e} ${x.name}</button>`).join("")||`<p class="note" style="margin:0">おみせで かざりを かうと ここに ならぶよ</p>`}</div>`);
  const showSel=a=>{
    village.sel=a.id;
    document.getElementById("sel").innerHTML=`<b>${a.e} ${esc(nameOf(a))}</b>${a.id===S.buddy?" （あいぼう）":""}<br>
      <button class="btn gray sm" id="mk">あいぼうに する</button> <button class="btn gray sm" id="rn">✏️ なまえを つける</button>`;
    document.getElementById("mk").onclick=()=>{ S.buddy=a.id; save(); okSound(); village(); };
    document.getElementById("rn").onclick=()=>nameDialog(a);
  };
  showSel(sel);
  app.querySelectorAll(".an").forEach(el=>el.onclick=()=>{
    const a=ANIMALS.find(x=>x.id===el.dataset.an); const inn=el.querySelector(".in"); react(inn,"jump");
    beep([660+Math.random()*300|0,880]); if(S.settings.voice) say(a.hi); showSel(a);
    const w=document.createElement("span"); w.className="heart"; w.textContent=pick(["💗","✨","🎵","⭐"]); el.appendChild(w); setTimeout(()=>w.remove(),900);
  });
  document.getElementById("sh").onclick=()=>rewards("shop");
  document.getElementById("zk").onclick=zukan;
  app.querySelectorAll("[data-dc]").forEach(c=>c.onclick=()=>{ const id=c.dataset.dc, h=hiddenDecor(), i=h.indexOf(id); i<0?h.push(id):h.splice(i,1); save(); village(); });
}
function nameDialog(a){
  if(document.querySelector(".ov")) return;
  const ov=document.createElement("div"); ov.className="ov"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true");
  ov.innerHTML=`<div class="dlg"><div>${a.e} の なまえ</div><input class="txt" id="nin" maxlength="8" value="${esc(nameOf(a))}" aria-label="なまえ"><button class="btn green" id="nok">きめた！</button><button class="btn gray" id="nno" style="font-size:18px">やめる</button></div>`;
  document.body.appendChild(ov); const inp=ov.querySelector("#nin"); inp.focus(); inp.select();
  ov.querySelector("#nno").onclick=()=>ov.remove();
  ov.querySelector("#nok").onclick=()=>{ const v=inp.value.trim().slice(0,8); if(v&&v!==a.name) S.names[a.id]=v; else delete S.names[a.id]; save(); ov.remove(); village(); };
}
function zukan(){
  const how=a=>a.boss?`${BOSSES[a.boss].name}に かつ`:a.final?"さいしゅう チャレンジ":a.price?`💎${a.price}`:"さいしょから";
  const an=ANIMALS.map(a=>{ const own=hasAnimal(a.id); return `<div class="zk ${own?"":"lock"}"><div class="e" aria-hidden="true">${own?a.e:"❓"}</div><div>${own?esc(nameOf(a)):"？？？"}</div><small>${own?"なかま！":how(a)}</small></div>`; }).join("");
  const dc=DECOR.map(x=>{ const own=S.owned.includes(x.id); return `<div class="zk ${own?"":"lock"}"><div class="e" aria-hidden="true">${own?x.e:"❓"}</div><div>${own?x.name:"？？？"}</div><small>${own?"もってる":`💎${x.price}`}</small></div>`; }).join("");
  page("📖 ずかん",`<p class="note" style="margin-top:0">どうぶつ ${ANIMALS.filter(a=>hasAnimal(a.id)).length} / ${ANIMALS.length}　かざり ${DECOR.filter(x=>S.owned.includes(x.id)).length} / ${DECOR.length}</p>
    <div class="sec">🐾 どうぶつ</div><div class="zks">${an}</div><div class="sec">🌸 かざり</div><div class="zks">${dc}</div>`,village);
}
