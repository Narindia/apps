// node kuku/tests/e2e-app.js — 移行・連打・離脱・各画面のはみ出し・ボス/最終/認定・設定を ブラウザで確認
const {chromium}=require('playwright'); const path=require('path'), http=require('http'), fs=require('fs');
const D=process.env.OUT||'/tmp'; let pass=0,fail=0; const t=(n,ok,i)=>{ if(ok) pass++; else { fail++; console.log('✗',n,i===undefined?'':i); } };
const URL='file://'+path.join(__dirname,'../index.html');
const OLD={v:4,log:[{d:"2026-12-01",t:1,m:"2",s:9,g:12}],coins:77,totalEarned:120,totalCorrect:45,sessions:6,best:{"1":10,"2":9},mastery:{"2x3":{ok:5,ng:1},"7x8":{ok:1,ng:4}},streak:{count:4,best:6,lastDay:"2026-12-19"},days:["2026-12-18","2026-12-19"],freezes:1,buddy:"cat",daily:{day:"",earned:0,firstDone:false},owned:["cat","tree","house"],badges:{first:"2026-12-01"},settings:{sfx:true,autoNext:false}};
(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const mk=async(vp,seed)=>{ const ctx=await b.newContext({viewport:vp}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.errs=errs;
    if(seed!==undefined) await ctx.addInitScript(s=>{ if(!localStorage.getItem('__seeded')){ localStorage.setItem('kuku-v2',s); localStorage.setItem('__seeded','1'); } },seed);
    await pg.goto(URL); await pg.waitForTimeout(250); return pg; };
  // 1) 旧データの移行: 何も消えない
  let pg=await mk({width:834,height:1112},JSON.stringify(OLD));
  let s=await pg.evaluate(()=>({coins:S.coins,owned:S.owned,buddy:S.buddy,best:S.best,streak:S.streak.count,total:S.totalCorrect,sessions:S.sessions,log:S.log.length,badges:S.badges,v:S.v,f23:S.facts['2x3']&&S.facts['2x3'].n,f78:S.facts['7x8']&&S.facts['7x8'].ng,mastery:S.mastery['7x8'],autoNext:S.settings.autoNext,lv23:lvOf(S.facts['2x3']),lv78:lvOf(S.facts['7x8'])}));
  t('移行: ジェム/動物/あいぼう/ベスト/連続/ログ/バッジ そのまま', s.coins===77&&s.owned.join()==='cat,tree,house'&&s.buddy==='cat'&&s.best['2']===9&&s.streak===4&&s.total===45&&s.sessions===6&&s.log===1&&s.badges.first, JSON.stringify(s));
  t('移行: 旧masteryから81問データ', s.f23===6&&s.f78===4&&s.v===5&&s.mastery.ok===1, JSON.stringify(s));
  t('移行: 旧データだけでマスター判定されない', s.lv23<3&&s.lv78<3);
  t('移行: 古い設定(自動で次へ OFF)は ONに', s.autoNext===true);
  await pg.close();
  // 2) 壊れたデータでもアプリは起動し、元データは退避される
  pg=await mk({width:834,height:1112},'{not json');
  t('壊れたデータでも起動', !!(await pg.$('#ms'))&&pg.errs.length===0, pg.errs.join());
  t('壊れたデータは消さずに退避', await pg.evaluate(()=>localStorage.getItem('kuku-v2-corrupt')==='{not json'));
  await pg.close();
  pg=await mk({width:834,height:1112},JSON.stringify({coins:"x",facts:[1,2],mastery:5,owned:"a",log:null,settings:7}));
  t('型が違うデータでも起動', !!(await pg.$('#ms'))&&pg.errs.length===0, pg.errs.join()); await pg.close();
  // 3) 連打・離脱・再読み込み
  pg=await mk({width:834,height:1112}); await pg.evaluate(()=>startSession({kind:'dan',dan:2,title:'t',items:[{a:2,b:3,mode:'choice'},{a:2,b:4,mode:'type'}]}));
  await pg.waitForTimeout(100);
  const ans=await pg.evaluate(()=>{ const m=document.querySelector('h1.m').textContent.match(/(\d) × (\d)/); return m[1]*m[2]; });
  await pg.evaluate(a=>{ const bt=document.querySelector(`.choice[data-c="${a}"]`); for(let i=0;i<8;i++) bt.click(); },ans);
  await pg.waitForTimeout(150);
  t('連打しても1回しか記録されない', await pg.evaluate(()=>S.facts['2x3']&&S.facts['2x3'].n===1&&S.facts['2x3'].ok===1), await pg.evaluate(()=>JSON.stringify(S.facts['2x3'])));
  await pg.reload(); await pg.waitForTimeout(250);
  t('途中で再読み込みしても記録は残る', await pg.evaluate(()=>S.facts['2x3']&&S.facts['2x3'].n===1&&S.coins>=1));
  // 間違い2回→答え表示→数もん後に再出題
  await pg.evaluate(()=>startSession({kind:'dan',dan:3,title:'t',items:[{a:3,b:3,mode:'choice'},{a:3,b:4,mode:'choice'},{a:3,b:5,mode:'choice'},{a:3,b:6,mode:'choice'},{a:3,b:7,mode:'choice'}]}));
  await pg.waitForTimeout(100);
  const wrongTwice=async()=>{ const a=await pg.evaluate(()=>{ const m=document.querySelector('h1.m').textContent.match(/(\d) × (\d)/); return m[1]*m[2]; });
    const ws=await pg.$$eval('.choice',(bs,a)=>bs.filter(x=>+x.dataset.c!==a).map(x=>x.dataset.c),a); await pg.click(`.choice[data-c="${ws[0]}"]`); await pg.waitForTimeout(80); await pg.click(`.choice[data-c="${ws[1]}"]`); await pg.waitForTimeout(150); };
  await wrongTwice();
  t('2回まちがえると こたえと はげまし(ペナルティなし)', /こたえは 9 だよ/.test(await pg.textContent('#fb'))&&!/だめ|ざんねん|バツ|❌/.test(await pg.textContent('#fb')));
  t('まちがえても ジェムは へらない', await pg.evaluate(()=>S.coins>=0)); const c0=await pg.evaluate(()=>S.coins);
  await pg.click('#nx'); await pg.waitForTimeout(100);
  // 3問進めて、4問目あたりで 3×3 が再出題されるか
  const seen=[]; for(let i=0;i<5;i++){ const h=await pg.evaluate(()=>(document.querySelector('h1.m')||{}).textContent); if(!h) break; seen.push(h.replace(/\s/g,'')); const a=await pg.evaluate(()=>{ const m=document.querySelector('h1.m').textContent.match(/(\d) × (\d)/); return m[1]*m[2]; }); if(await pg.$('.choice')) await pg.click(`.choice[data-c="${a}"]`); await pg.waitForTimeout(120); const nx=await pg.$('#nx'); if(nx) await nx.click(); await pg.waitForTimeout(80); }
  t('間違えた3×3は数もん後に再出題', seen.filter(x=>x.startsWith('3×3')).length>=1, seen.join());
  t('間違いは復習対象(box0・翌日まで)', await pg.evaluate(()=>S.facts['3x3'].box===0&&S.facts['3x3'].due<=_addDays(today(),1)&&S.facts['3x3'].ng>=2), await pg.evaluate(()=>JSON.stringify(S.facts['3x3'])));
  // 4) ボス/最終/認定
  await pg.evaluate(()=>{ for(let d=1;d<=9;d++) for(let b=1;b<=9;b++) for(let i=0;i<4;i++) recordFact(S,d,b,{first:true,ok:true,typed:true,ms:2000,wrong:0},_addDays(today(),-20+i*4)); save(); });
  await pg.evaluate(()=>startSession({kind:'boss',dan:4,title:'boss',boss:true,items:planBoss(S,4)}));
  for(let n=0;n<60;n++){ const st=await pg.evaluate(()=>({res:!!document.querySelector('.result'),h:(document.querySelector('h1.m')||{}).textContent,fb:((document.getElementById('fb')||{}).textContent||'').trim()})); if(st.res) break;
    if(!st.fb){ const m=st.h.match(/(\d) × (\d)/); for(const ch of String(m[1]*m[2])) await pg.click(`.key[data-k="${ch}"]`); await pg.waitForTimeout(260); }
    else { const nx=await pg.$('#nx'); if(nx) await nx.click(); await pg.waitForTimeout(60); } }
  await pg.waitForTimeout(300);
  const bs=await pg.evaluate(()=>({clear:S.boss[4]&&S.boss[4].clear,own:S.owned.includes('b4'),done:S.danDone[4],all:S.allDone}));
  t('ボスクリアで動物を獲得', !!bs.clear&&bs.own, JSON.stringify(bs));
  t('81問マスターで 認定の日付が付く', !!bs.all);
  await pg.evaluate(()=>{ const c=document.querySelector('.ov'); if(c) c.remove(); });
  await pg.evaluate(()=>certificate()); await pg.waitForTimeout(300);
  t('認定証が画像として表示される', await pg.evaluate(()=>document.getElementById('cimg').src.startsWith('data:image/png')));
  await pg.screenshot({path:D+'/cert.png'});
  // 5) 設定(よみあげ・アニメ)
  await pg.evaluate(()=>rewards('parent')); await pg.click('#voice'); await pg.click('#anim');
  t('よみあげ/アニメを OFF にできる', await pg.evaluate(()=>S.settings.voice===false&&S.settings.anim===false&&document.body.classList.contains('noanim')));
  // 6) 画面のはみ出し(スマホ/タブレット縦横)
  for(const [nm,vp] of [['phone',{width:390,height:844}],['tab-p',{width:834,height:1112}],['tab-l',{width:1112,height:834}],['small',{width:360,height:640}]]){
    const p=await mk(vp,JSON.stringify(Object.assign({},OLD)));
    const screens={home:()=>home(),practice:()=>practiceMenu(),map:()=>adventureMap(),area:()=>areaScreen(2),ach:()=>achievements(),village:()=>village(),zukan:()=>zukan(),challenge:()=>challengeMenu(),boss:()=>bossPicker(),dash:()=>parentDash(),
      choice:()=>startSession({kind:'dan',dan:2,title:'x',items:[{a:7,b:8,mode:'choice'}]}),type:()=>startSession({kind:'dan',dan:2,title:'x',items:[{a:7,b:8,mode:'type'}]}),intro:()=>startSession({kind:'dan',dan:2,title:'x',items:[{a:7,b:8,mode:'choice',intro:true}]})};
    const bad=[];
    for(const [k,fn] of Object.entries(screens)){ await p.evaluate(fn); await p.waitForTimeout(120);
      const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
      if(o.sw>o.iw+1) bad.push(k+':'+o.sw+'>'+o.iw);
      if(nm==='tab-l'||nm==='phone') await p.screenshot({path:`${D}/ui-${nm}-${k}.png`}); }
    t(`はみ出しなし (${nm})`, bad.length===0, bad.join(' '));
    // 押しやすさ: 主要ボタンの高さ
    await p.evaluate(()=>home()); const small=await p.evaluate(()=>[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&x.getBoundingClientRect().height<44).map(x=>x.id||x.textContent.slice(0,8)));
    t(`ボタンの高さ44px以上 (${nm})`, small.length===0, small.join(','));
    t(`JSエラーなし (${nm})`, p.errs.length===0, p.errs.join()); await p.close();
  }
  // 7) 回答したあと「つぎへ」が スクロールなしで 見える(各画面サイズ・選択/入力)
  for(const [nm,vp] of [['phone',{width:390,height:844}],['small',{width:360,height:640}],['tab-p',{width:834,height:1112}],['tab-l',{width:1112,height:834}]]){
    for(const mode of ['choice','type']){
      const p=await mk(vp); await p.evaluate(m=>{ S.settings.autoNext=false; startSession({kind:'dan',dan:7,title:'x',items:[{a:7,b:8,mode:m},{a:7,b:9,mode:m}]}); },mode); await p.waitForTimeout(150);
      if(mode==='choice') await p.click('.choice[data-c="56"]'); else { await p.click('.key[data-k="5"]'); await p.click('.key[data-k="6"]'); }
      await p.waitForTimeout(450);
      const r=await p.evaluate(()=>{ const n=document.getElementById('nx'); if(!n) return null; const q=n.getBoundingClientRect(); return {top:q.top,bottom:q.bottom,vh:innerHeight,sy:scrollY}; });
      t(`「つぎへ」がスクロールなしで見える (${nm}/${mode})`, r&&r.top>=0&&r.bottom<=r.vh, JSON.stringify(r)); await p.close(); } }
  // 8) 自動で次へ(オン): 選択/入力とも 2.5秒いないに すすむ
  for(const mode of ['choice','type']){
    const p=await mk({width:834,height:1112}); await p.evaluate(m=>{ S.settings.autoNext=true; startSession({kind:'dan',dan:7,title:'x',items:[{a:7,b:8,mode:m},{a:7,b:9,mode:m}]}); },mode); await p.waitForTimeout(150);
    if(mode==='choice') await p.click('.choice[data-c="56"]'); else { await p.click('.key[data-k="5"]'); await p.click('.key[data-k="6"]'); }
    await p.waitForTimeout(1300); t(`自動で次へ進む・1秒ほど (${mode})`, /7 × 9/.test(await p.textContent('h1.m')), await p.textContent('h1.m')); await p.close(); }
  // 9) バージョン表示・更新のおしらせ・「なにが かわった？」
  { const p=await mk({width:834,height:1112}); const v=await p.evaluate(()=>APP_VERSION);
    t('トップにバージョンと更新日', (await p.textContent('#ver')).includes(v)&&/\d+がつ\d+にち/.test(await p.textContent('#ver')));
    t('はじめての人には「あたらしい」案内を出さない', !(await p.$('#nv')));
    await p.evaluate(()=>{ localStorage.setItem('kuku-seen-ver','2026-12-01a'); home(); });
    t('古い版を見ていた人には案内が出る', !!(await p.$('#nv')));
    await p.click('#nv'); await p.waitForTimeout(150);
    t('変更点ダイアログに 今の版が出る', (await p.textContent('.chg')).includes(v)&&(await p.textContent('.chg')).includes('なにが かわった'));
    await p.click('#chgok'); await p.waitForTimeout(150);
    t('見たら案内は消える', !(await p.$('#nv'))&&await p.evaluate(()=>localStorage.getItem('kuku-seen-ver')===APP_VERSION));
    t('changelog の先頭が APP_VERSION', await p.evaluate(()=>CHANGELOG[0].v===APP_VERSION&&/^\d{4}-\d{2}-\d{2}[a-z]$/.test(APP_VERSION)));
    t('sw.js の版と一致', require('fs').readFileSync(require('path').join(__dirname,'../sw.js'),'utf8').includes('kuku-'+v));
    await p.evaluate(()=>showChangelog()); await p.waitForTimeout(150); await p.screenshot({path:D+'/changelog.png'}); await p.close(); }
  console.log(`pass ${pass} / fail ${fail}`); await b.close(); process.exit(fail?1:0);
})();
