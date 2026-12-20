// node kuku/tests/e2e-offline.js (事前に /home/user/apps を http://localhost:8765 で配信) — PWAの オフライン動作と 画面遷移の速さ
const {chromium}=require('playwright'); let pass=0,fail=0; const t=(n,ok,i)=>{ if(ok) pass++; else { fail++; console.log('✗',n,i===undefined?'':i); } };
(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const ctx=await b.newContext({viewport:{width:834,height:1112}}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:8765/kuku/'); await pg.waitForTimeout(1500);
  await pg.evaluate(()=>navigator.serviceWorker.ready); await pg.waitForTimeout(800);
  const cached=await pg.evaluate(async()=>{ const ks=await caches.keys(); const c=await caches.open(ks[0]); return (await c.keys()).map(r=>new URL(r.url).pathname); });
  t('全ファイルが キャッシュされる', ['css/app.css','css/new.css','js/core.js','js/srs.js','js/engine.js','js/screens.js','js/village.js','js/parent.js','js/mail.js','js/boot.js','index.html'].every(f=>cached.some(p=>p.endsWith(f))), cached.join());
  await ctx.setOffline(true); await pg.reload(); await pg.waitForTimeout(600);
  t('オフラインでも起動する', !!(await pg.$('#ms')), errs.join());
  await pg.click('#ms'); await pg.waitForTimeout(200);
  for(let n=0;n<80;n++){ const st=await pg.evaluate(()=>({res:!!document.querySelector('.result'),intro:!!document.querySelector('.intro'),h:(document.querySelector('h1.m')||{}).textContent,fb:((document.getElementById('fb')||{}).textContent||'').trim(),type:!!document.querySelector('.pad')})); if(st.res) break; if(st.intro){ await pg.click('#go'); continue; }
    if(!st.fb){ const m=st.h.match(/(\d) × (\d)/); const a=m[1]*m[2]; if(st.type){ for(const ch of String(a)) await pg.click(`.key[data-k="${ch}"]`); } else await pg.click(`.choice[data-c="${a}"]`); await pg.waitForTimeout(250); } else { const nx=await pg.$('#nx'); if(nx) await nx.click(); await pg.waitForTimeout(50); } }
  t('オフラインで 1セッション 学習できる', await pg.evaluate(()=>S.sessions===1&&!!document.querySelector('.result')));
  // 画面遷移の速さ
  await ctx.setOffline(false); await pg.evaluate(()=>home());
  const ms=await pg.evaluate(()=>{ const out={}; for(const [k,f] of Object.entries({home:()=>home(),practice:()=>practiceMenu(),map:()=>adventureMap(),ach:()=>achievements(),village:()=>village(),dash:()=>parentDash()})){ const t0=performance.now(); for(let i=0;i<20;i++) f(); out[k]=Math.round((performance.now()-t0)/20*10)/10; } return out; });
  t('画面遷移は 1画面あたり 30ms未満', Object.values(ms).every(v=>v<30), JSON.stringify(ms)); console.log('遷移(ms/画面)',JSON.stringify(ms));
  t('JSエラーなし', errs.length===0, errs.join());
  console.log(`pass ${pass} / fail ${fail}`); await b.close(); process.exit(fail?1:0);
})();
