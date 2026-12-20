/* ============ メールほうこく(クライアント側) ============
   - 接続コード(URL+端末ごとのトークン)は この端末の localStorage だけに保存。ソースコード・バックアップには入らない。
   - 送れなかった ほうこくは「送信待ち」に のこし、オンラインに なったら 再送(サーバー側で 重複を 無視する)。
   - メール送信に しっぱいしても、がくしゅうの きろくは 消えない。
   - 送るのは 数字(問題数・正解数・習熟度)と「7×8」のような問題名だけ。名前・誕生日・学校名などは 送らない。 */
/* メール配信は いまは オフ(設定が たいへんなので ひょうじしない)。つかうときは localStorage "kuku-mail-enabled"="1" か、この値を true に。 */
const MAIL_ENABLED=(()=>{ try{ return localStorage.getItem("kuku-mail-enabled")==="1"; }catch(e){ return false; } })();
const MAIL_KEY="kuku-mail-cfg", OUTBOX_KEY="kuku-outbox";
const mailCfg=()=>{ try{ return Object.assign({url:"",token:"",daily:true,weekly:true,digest:false,lastOk:0,lastTry:0,lastErr:"",lastKind:"",to:""},JSON.parse(localStorage.getItem(MAIL_KEY)||"{}")); }catch(e){ return {url:"",token:"",daily:true,weekly:true,digest:false,lastOk:0,lastTry:0,lastErr:"",lastKind:"",to:""}; } };
const mailSave=c=>{ try{ localStorage.setItem(MAIL_KEY,JSON.stringify(c)); }catch(e){} };
const outbox=()=>{ try{ const a=JSON.parse(localStorage.getItem(OUTBOX_KEY)||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } };
const outboxSave=a=>{ try{ localStorage.setItem(OUTBOX_KEY,JSON.stringify(a.slice(-40))); }catch(e){} };
const mailReady=()=>{ if(!MAIL_ENABLED) return false; const c=mailCfg(); return !!(c.url&&c.token); };
const MAIL_ERR={auth:"この たんまつは とうろくされていません(接続コードを たしかめてください)",rate:"きょうの 送信回数が いっぱいです",quota:"きょうの メール送信上限に とどきました",mail:"メールの 送信に しっぱいしました(あとで 自動で もういちど ためします)",norecipient:"送信先が 設定されていません",bad:"データが ただしくありません",big:"データが 大きすぎます",net:"ネットワークに つながりません(つながったら 自動で 送ります)",pin:"サーバーの PINが ちがいます",pin_not_set:"サーバーに PARENT_PIN が 未設定です",email:"メールアドレスが ただしくありません",code:"確認コードが ちがいます",expired:"確認コードの 期限が きれました"};
function parseCode(t){
  try{ const o=JSON.parse(decodeURIComponent(escape(atob(String(t).trim().replace(/-/g,"+").replace(/_/g,"/")+"==".slice(0,(4-String(t).trim().length%4)%4))))); if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(o.u)||!/^[0-9a-f]{6}\.[0-9a-f]{32}$/.test(o.k)) return null; return o; }catch(e){ return null; }
}
async function mailPost(a,d,timeout){
  const c=mailCfg(); if(!c.url||!c.token) return {ok:false,e:"auth"};
  const ctl=typeof AbortController!=="undefined"?new AbortController():null, to=setTimeout(()=>ctl&&ctl.abort(),timeout||20000);
  try{
    const r=await fetch(c.url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({k:c.token,a,d:d||{}}),redirect:"follow",signal:ctl?ctl.signal:undefined});
    const j=await r.json(); return j&&typeof j==="object"?j:{ok:false,e:"net"};
  }catch(e){ return {ok:false,e:"net"}; }
  finally{ clearTimeout(to); }
}
/* 学習セッション完了 → ほうこくを つくって 送信待ちに入れる */
function queueSessionReport(cfg,run){
  const c=mailCfg(); if(!mailReady()||(!c.daily&&!c.weekly)) return;   // 週間は サーバーが 集計するので、日次OFFでも データは 送る
  const day=today(), ds=S.dstat[day]||{}, adv=parentAdvice();
  const lv=KEYS81.map(k=>lvOf(S.facts[k])).join("");
  const payload={v:1,sid:run.sid||(run.sid=Date.now().toString(36)+Math.random().toString(36).slice(2,8)),date:day,time:new Date().toTimeString().slice(0,5),kind:cfg.kind,
    mins:Math.max(1,Math.round(run.sec/60)),n:run.answers.length,ok:run.answers.filter(x=>x.first&&!x.hint).length,newM:run.newMaster.map(x=>x.replace(/\s/g,"")),
    mc:masteredCount(S),rate:overallRate(S),dan:[1,2,3,4,5,6,7,8,9].map(d=>danRate(S,d)),weak:weakKeys(S).slice(0,5).map(k=>k.replace("x","×")),lv,
    prevRate:run.prevRate,prevMc:run.prevMc,
    next:adv.next,praise:adv.praise.slice(0,3),streak:streakNow()};
  const box=outbox(); box.push({id:payload.sid,a:"session",d:payload,t:Date.now()}); outboxSave(box);
  mailFlush();
}
let _flushing=false;
async function mailFlush(){
  if(_flushing||!mailReady()||(typeof navigator!=="undefined"&&navigator.onLine===false)) return;
  _flushing=true;
  try{
    for(;;){
      const box=outbox(); if(!box.length) break;
      const it=box[0], c=mailCfg(); c.lastTry=Date.now(); mailSave(c);
      const r=await mailPost(it.a,it.d);
      const c2=mailCfg();
      if(r.ok){ box.shift(); outboxSave(box); c2.lastOk=Date.now(); c2.lastErr=""; c2.lastKind=r.dup?"重複(送信ずみ)":r.queued?"まとめ配信の じゅんび":"送信ずみ"; mailSave(c2); }
      else if(r.e==="net"||r.e==="mail"||r.e==="rate"||r.e==="quota"){ c2.lastErr=r.e; mailSave(c2); break; }     // あとで再送(送信待ちのまま のこす)
      else { box.shift(); outboxSave(box); c2.lastErr=r.e||"bad"; mailSave(c2); }                                 // 認証エラー等は 再送しても なおらないので 破棄
    }
  }finally{ _flushing=false; }
}
addEventListener("online",()=>mailFlush());
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) mailFlush(); });
setInterval(()=>mailFlush(),5*60*1000);

/* ---- 保護者画面の メール設定パネル ---- */
function mailPanel(box){
  const draw=(note)=>{
    const c=mailCfg(), ob=outbox().length, ready=mailReady();
    const st=!ready?`<div class="mst wait">まだ つながっていません</div>`:c.lastErr?`<div class="mst ng">⚠️ ${esc(MAIL_ERR[c.lastErr]||c.lastErr)}</div>`:c.lastOk?`<div class="mst ok">✅ さいごの 送信: ${new Date(c.lastOk).toLocaleString("ja-JP")}（${esc(c.lastKind)}）</div>`:`<div class="mst wait">まだ 送信していません</div>`;
    box.innerHTML=`<div class="mbox">
      <p style="margin:0 0 6px">学習が おわるたびに 日次レポート、毎週日曜 18:00(インド時間)に 週間レポートが メールで とどきます。<br><small>送るのは 数字と 問題名だけ（なまえ・学校名などは 送りません）。</small></p>
      ${st}
      ${ready?`<div class="mst ${ob?"wait":"ok"}">送信待ち: ${ob}件${ob?"（オンラインに なると 自動で 送ります）":""}</div>${c.to?`<div class="mst ok">送信先: ${esc(c.to)}</div>`:""}`:""}
      ${note?`<div class="mst wait" role="status">${note}</div>`:""}
      ${ready?`<div class="chips">
        <button class="chip ${c.daily?"on":""}" id="m-d" aria-pressed="${c.daily}">日次 ${c.daily?"ON":"OFF"}</button>
        <button class="chip ${c.weekly?"on":""}" id="m-w" aria-pressed="${c.weekly}">週間 ${c.weekly?"ON":"OFF"}</button>
        <button class="chip ${c.digest?"on":""}" id="m-g" aria-pressed="${c.digest}">1日まとめ ${c.digest?"ON":"OFF"}</button></div>
      <button class="btn blue" id="m-t">✉️ テストメールを おくる</button><button class="btn gray" id="m-s">🔄 じょうきょうを かくにん</button><button class="btn gray" id="m-f" ${ob?"":"disabled"}>📤 いま 送信待ちを 送る</button>
      <div class="sec">送信先を かえる</div>
      <input class="txt" id="m-e" type="email" inputmode="email" autocomplete="off" placeholder="あたらしい メールアドレス" aria-label="あたらしい メールアドレス">
      <input class="txt" id="m-p" type="password" inputmode="numeric" autocomplete="off" placeholder="サーバーの PIN(PARENT_PIN)" aria-label="サーバーの PIN">
      <button class="btn gray" id="m-r">確認コードを おくる</button>
      <input class="txt" id="m-c" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="あたらしい アドレスに とどいた 6けた" aria-label="確認コード"><button class="btn gray" id="m-k">へんこうを きめる</button>
      <div class="sec">この たんまつ</div>
      <button class="btn gray" id="m-x">この たんまつの とうろくを かいじょ</button><button class="btn gray" id="m-del">サーバーの がくしゅうデータを けす</button>`
      :`<div class="sec">つなぎかた</div><p style="margin:0 0 4px;font-size:14px">① GASを せっていして「接続コード」を もらう(kuku/gas/README.md)<br>② ここに はりつける</p>
      <input class="txt" id="m-code" autocomplete="off" placeholder="接続コード" aria-label="接続コード"><button class="btn green" id="m-con">つなぐ</button>`}
    </div>`;
    const on=(id,fn)=>{ const el=document.getElementById(id); if(el) el.onclick=fn; };
    const busy=(id,txt)=>{ const el=document.getElementById(id); if(el){ el.disabled=true; el.dataset.t=el.textContent; el.textContent=txt; } };
    const push=async()=>{ const c=mailCfg(); return mailPost("settings",{daily:c.daily,weekly:c.weekly,digest:c.digest}); };
    on("m-con",async()=>{ const o=parseCode(document.getElementById("m-code").value); if(!o){ draw("接続コードが ただしくありません"); return; }
      const c=mailCfg(); c.url=o.u; c.token=o.k; c.lastErr=""; mailSave(c); busy("m-con","つないでいます…"); const r=await mailPost("status"); if(r.ok){ const c2=mailCfg(); c2.to=r.to||""; if(r.settings){ c2.daily=r.settings.daily; c2.weekly=r.settings.weekly; c2.digest=r.settings.digest; } mailSave(c2); draw("つながりました ✅ テストメールで かくにんしてください"); }
      else { const c3=mailCfg(); if(r.e==="auth"){ c3.url=""; c3.token=""; } mailSave(c3); draw("つながりませんでした: "+(MAIL_ERR[r.e]||r.e)); } });
    const tog=(id,key)=>on(id,async()=>{ const c=mailCfg(); c[key]=!c[key]; if(key==="digest"&&c.digest) c.daily=true; mailSave(c); draw("へんこうしています…"); const r=await push(); draw(r.ok?"へんこうしました":"サーバーに とどきませんでした: "+(MAIL_ERR[r.e]||r.e)); });
    tog("m-d","daily"); tog("m-w","weekly"); tog("m-g","digest");
    on("m-t",async()=>{ busy("m-t","送信中…"); const r=await mailPost("test"); const c=mailCfg(); if(r.ok){ c.lastOk=Date.now(); c.lastErr=""; c.lastKind="テストメール"; c.to=r.to||c.to; mailSave(c); draw(`テストメールを 送りました（${esc(r.to||"")}）。 受信トレイを かくにんしてください(迷惑メールフォルダも)`); } else { c.lastErr=r.e||"bad"; mailSave(c); draw("送信できませんでした: "+(MAIL_ERR[r.e]||r.e)); } });
    on("m-s",async()=>{ busy("m-s","かくにん中…"); const r=await mailPost("status"); if(r.ok){ const c=mailCfg(); c.to=r.to||c.to; c.daily=r.settings.daily; c.weekly=r.settings.weekly; c.digest=r.settings.digest; c.lastErr=""; mailSave(c); draw(`サーバーは げんき です。 さいごの 送信: ${r.last?esc(r.last.t.replace("T"," ").slice(0,16))+" UTC":"まだ ありません"}／のこり送信枠 ${r.quota}`); } else draw("かくにんできませんでした: "+(MAIL_ERR[r.e]||r.e)); });
    on("m-f",async()=>{ busy("m-f","送信中…"); await mailFlush(); draw(outbox().length?"まだ 送れていません":"ぜんぶ 送りました"); });
    on("m-r",async()=>{ const e=document.getElementById("m-e").value.trim(), p=document.getElementById("m-p").value; busy("m-r","送信中…"); const r=await mailPost("recipientReq",{email:e,pin:p}); draw(r.ok?"あたらしい アドレスに 確認コードを 送りました（30分いない）":"送れませんでした: "+(MAIL_ERR[r.e]||r.e)); });
    on("m-k",async()=>{ const code=document.getElementById("m-c").value.trim(); const r=await mailPost("recipientConfirm",{code}); if(r.ok){ const c=mailCfg(); c.to=r.to; mailSave(c); draw("送信先を かえました ✅（"+esc(r.to)+"）"); } else draw("かえられませんでした: "+(MAIL_ERR[r.e]||r.e)); });
    on("m-x",async()=>{ if(!confirm("この たんまつの とうろくを かいじょします。 よろしいですか？")) return; await mailPost("revokeSelf"); localStorage.removeItem(MAIL_KEY); localStorage.removeItem(OUTBOX_KEY); draw("かいじょしました"); });
    on("m-del",async()=>{ if(!confirm("サーバーに ある がくしゅうデータを けします（この たんまつの きろくは のこります）。 よろしいですか？")) return; const r=await mailPost("deleteData"); draw(r.ok?`けしました（${r.deleted}件）`:"けせませんでした: "+(MAIL_ERR[r.e]||r.e)); });
  };
  draw();
}
