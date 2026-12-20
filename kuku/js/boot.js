document.body.classList.toggle("noanim",!S.settings.anim);
rollDay();
home();
/* 自動アップデート: 起動時・アプリに戻ったとき・30分ごとに新しい版を確認し、届いたらホームで自動的に切り替える */
if("serviceWorker" in navigator && /^https?:$/.test(location.protocol)){
  const had=!!navigator.serviceWorker.controller;      // 初回インストール時は再読み込みしない
  navigator.serviceWorker.addEventListener("controllerchange",()=>{ if(!had) return; if(atHome) location.reload(); else needReload=true; });
  addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(r=>{
    const chk=()=>r.update().catch(()=>{});
    document.addEventListener("visibilitychange",()=>{ if(!document.hidden) chk(); });
    setInterval(chk,30*60*1000);
  }).catch(()=>{}));
}
if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{});   // 記録を勝手に消されにくくする
