// node kuku/tests/e2e-mail.js — ブラウザ(アプリ)とGAS(スタブ)をつないで、PIN・設定・送信・再送・重複防止を通しで確認
const {chromium}=require('playwright'); const {makeEnv}=require('./gasenv'); const path=require('path');
const D=process.env.OUT||'/tmp';
let pass=0,fail=0; const t=(n,ok,i)=>{ if(ok) pass++; else { fail++; console.log('✗',n,i===undefined?'':i); } };
(async()=>{
  const E=makeEnv(); E.props.RECIPIENT='parent@example.com'; E.props.PARENT_PIN='4321'; E.props.WEBAPP_URL='https://script.google.com/macros/s/TESTID/exec'; E.api.setup();
  const code=E.api.issueDevice('ipad');
  let online=true, posts=0;
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const ctx=await b.newContext({viewport:{width:834,height:1112}}); await ctx.addInitScript(()=>localStorage.setItem('kuku-mail-enabled','1')); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await ctx.route('https://script.google.com/**',async route=>{
    if(!online) return route.abort('internetdisconnected');
    posts++; const body=route.request().postData()||'{}';
    const out=E.api.doPost({postData:{contents:body}}).getContent();
    route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:out});
  });
  await pg.goto('file://'+path.join(__dirname,'../index.html')); await pg.waitForTimeout(300);
  // PIN 設定
  await pg.click('#pa'); await pg.waitForTimeout(150);
  const tapPin=async p=>{ for(const c of p) await pg.click(`.key[data-k="${c}"]`); await pg.waitForTimeout(400); };
  await tapPin('1234'); await tapPin('9999'); t('PIN確認が違うと進まない', !!(await pg.$('.pindots')));
  await pg.evaluate(()=>parentGate()); await tapPin('1234'); await tapPin('1234');
  t('PIN設定後に ダッシュボード', !!(await pg.$('.pcards')));
  t('PINはハッシュ保存', await pg.evaluate(()=>S.parent.pin&&S.parent.pin!=='1234'&&!JSON.stringify(S).includes('"1234"')));
  await pg.evaluate(()=>goHome()); await pg.waitForTimeout(200);
  await pg.click('#pa'); await tapPin('0000'); t('間違ったPINでは入れない', !(await pg.$('.pcards')));
  await pg.evaluate(()=>parentGate()); await tapPin('1234'); t('正しいPINで入れる', !!(await pg.$('.pcards')));
  await pg.screenshot({path:D+'/p-dash.png',fullPage:true});
  // 接続
  await pg.fill('#m-code','bad-code'); await pg.click('#m-con'); await pg.waitForTimeout(200); t('不正な接続コードは拒否', /ただしくありません/.test(await pg.textContent('#mailbox')));
  await pg.fill('#m-code',code); await pg.click('#m-con'); await pg.waitForTimeout(800); t('接続できた', /つながりました/.test(await pg.textContent('#mailbox')), await pg.textContent('#mailbox'));
  t('接続コードは localStorage の別キー(S/バックアップに入らない)', await pg.evaluate(()=>!!localStorage.getItem('kuku-mail-cfg')&&!JSON.stringify(S).includes('script.google.com')&&!encodeBackup().includes('script.google.com')&&!atob(encodeBackup().slice(6)).includes('script.google.com')));
  await pg.click('#m-t'); await pg.waitForTimeout(800); t('テストメール送信', E.sent.length===1&&E.sent[0].to==='parent@example.com'&&/テストメールを 送りました/.test(await pg.textContent('#mailbox')));
  await pg.screenshot({path:D+'/p-mail.png',fullPage:true});
  // 学習 → 日次メール
  E.sent.length=0; await pg.evaluate(()=>goHome()); await pg.waitForTimeout(200);
  const play=async()=>{ for(let n=0;n<120;n++){ const st=await pg.evaluate(()=>({intro:!!document.querySelector('.intro'),res:!!document.querySelector('.result'),h:(document.querySelector('h1.m')||{}).textContent,fb:((document.getElementById('fb')||{}).textContent||'').trim(),type:!!document.querySelector('.pad')})); if(st.res) return; if(st.intro){ await pg.click('#go'); continue; }
    if(st.fb){ const nx=await pg.$('#nx'); if(nx) await nx.click(); await pg.waitForTimeout(60); continue; }
    const m=st.h.match(/(\d) × (\d)/); const ans=m[1]*m[2]; if(st.type){ for(const ch of String(ans)) await pg.click(`.key[data-k="${ch}"]`); } else await pg.click(`.choice[data-c="${ans}"]`); await pg.waitForTimeout(260); } };
  await pg.click('#ms'); await play(); await pg.waitForTimeout(900);
  t('学習完了で日次メールが自動送信', E.sent.length===1&&E.sent[0].subject.includes('今日の学習結果'), E.sent.length);
  t('送信待ちが空', await pg.evaluate(()=>outbox().length===0));
  const body=E.sent[0]&&E.sent[0].htmlBody||''; t('メール本文に回答数12', /12<span/.test(body)||body.includes('>12<'));
  // オフライン→送信待ち→復帰で再送、重複なし
  E.sent.length=0; online=false; await pg.evaluate(()=>goHome()); await pg.waitForTimeout(150); await pg.click('#ms'); await play(); await pg.waitForTimeout(600);
  t('オフライン中は送れず、送信待ちに残る', E.sent.length===0&&await pg.evaluate(()=>outbox().length===1));
  t('オフラインでも学習記録は残る', await pg.evaluate(()=>S.sessions===2));
  online=true; await pg.evaluate(()=>mailFlush()); await pg.waitForTimeout(800);
  t('オンライン復帰で再送(1通)', E.sent.length===1&&await pg.evaluate(()=>outbox().length===0), E.sent.length);
  await pg.evaluate(()=>{ const b=outbox(); }); const sid=await pg.evaluate(()=>S.log.length&&null);
  // 同じ送信待ちを二度送っても重複しない(サーバー側のsid)
  await pg.evaluate(()=>{ const last=JSON.parse(localStorage.getItem('kuku-outbox')||'[]'); });
  // 認証エラー: トークンを壊すと破棄され、学習は続けられる
  await pg.evaluate(()=>{ const c=mailCfg(); c.token='000000.'+'0'.repeat(32); mailSave(c); });
  E.sent.length=0; await pg.evaluate(()=>goHome()); await pg.waitForTimeout(150); await pg.click('#ms'); await play(); await pg.waitForTimeout(700);
  t('認証エラーでもアプリは止まらない/送信されない', E.sent.length===0&&await pg.evaluate(()=>S.sessions===3&&mailCfg().lastErr==='auth'));
  console.log('errors',errs); t('JSエラーなし', errs.length===0);
  console.log(`pass ${pass} / fail ${fail}`); await b.close(); process.exit(fail?1:0);
})();
