// node kuku/tests/gas.test.js — Google Apps Script(メール配信)を スタブで動かして検証する
const fs=require('fs'), vm=require('vm'), path=require('path'), crypto=require('crypto');
const {makeEnv}=require('./gasenv');
let pass=0,fail=0; const t=(n,ok,i)=>{ if(ok) pass++; else { fail++; console.log('✗',n,i===undefined?'':i); } };
const post=(E,tok,a,d)=>JSON.parse(E.api.doPost({postData:{contents:JSON.stringify({k:tok,a,d})}}).getContent());
const mk=(o)=>Object.assign({sid:'s'+Math.random().toString(36).slice(2,10),date:'2026-12-20',time:'18:30',kind:'mission',mins:5,n:12,ok:10,newM:['7×8'],mc:12,rate:23,dan:[100,40,10,0,60,0,0,0,0],weak:['7×8','6×7'],lv:'0'.repeat(80)+'3',prevRate:20,prevMc:11,next:'2の段を じっくり',praise:['3日つづけて えらい'],streak:3},o||{});

let E=makeEnv();
try{ E.api.setup(); t('RECIPIENT未設定ならsetup失敗',false); }catch(e){ t('RECIPIENT未設定ならsetup失敗',true); }
E.props.RECIPIENT='parent@example.com'; E.props.PARENT_PIN='4321'; E.props.WEBAPP_URL='https://script.google.com/macros/s/XXX/exec';
E.api.setup(); t('トリガー2つ(週間=日曜,まとめ)', E.triggers.length===2&&E.triggers.some(x=>x.f==='weeklyReport')&&E.triggers.some(x=>x.z==='Asia/Kolkata'));
const code=E.api.issueDevice('ipad'); const cfg=JSON.parse(Buffer.from(code,'base64url').toString()); const tok=cfg.k;
t('接続コードにURLとトークン', cfg.u===E.props.WEBAPP_URL&&/^[0-9a-f]{6}\.[0-9a-f]{32}$/.test(tok));
t('トークンはハッシュで保存(平文なし)', !JSON.stringify(E.props).includes(tok.split('.')[1]));
t('doGetは データを返さない', JSON.parse(E.api.doGet().getContent()).app==='kuku-mail'&&!E.api.doGet().getContent().includes('example.com'));
// 認証
t('不正トークン拒否', post(E,'zzzzzz.bad','test',{}).e==='auth');
t('トークンなし拒否', post(E,undefined,'status',{}).e==='auth');
t('壊れたJSON拒否', JSON.parse(E.api.doPost({postData:{contents:'{{'}}).getContent()).ok===false);
t('巨大ボディ拒否', JSON.parse(E.api.doPost({postData:{contents:'x'.repeat(30000)}}).getContent()).e==='big');
// テストメール: 宛先は常に RECIPIENT
const r1=post(E,tok,'test',{to:'evil@example.com'}); t('テストメール成功', r1.ok&&r1.to==='p***@example.com', JSON.stringify(r1));
t('宛先はRECIPIENTのみ', E.sent.length===1&&E.sent[0].to==='parent@example.com'&&E.sent[0].subject.includes('テストメール'));
t('HTML+テキスト両方', /<table/.test(E.sent[0].htmlBody)&&E.sent[0].body.length>10);
// 日次
E.sent.length=0; const s1=mk(); const r2=post(E,tok,'session',s1);
t('日次レポート送信', r2.ok&&r2.sent&&E.sent.length===1&&E.sent[0].subject==='【九九学習レポート】今日の学習結果');
const h=E.sent[0].htmlBody; t('本文に主要項目', ['学習時間','回答数','正解数','正解率','新しくマスター','各段の習熟度','苦手な問題','次回のおすすめ','ほめポイント','習熟率 20% → 23%'].every(x=>h.includes(x)), '');
t('正解率の数値(10/12=83%)', h.includes('83'));
fs.writeFileSync((process.env.OUT||'/tmp')+'/mail-daily.html',h);
// 重複送信防止
const r3=post(E,tok,'session',s1); t('同じsidは再送されない', r3.dup&&E.sent.length===1);
// メール失敗→再送で1通だけ、集計は二重にならない
E.failMail(true); const s2=mk({n:10,ok:5,mins:4}); const r4=post(E,tok,'session',s2); t('送信失敗はok:false', r4.ok===false&&r4.e==='mail');
E.failMail(false); const r5=post(E,tok,'session',s2); t('再送で送信成功', r5.ok&&r5.sent);
const day=JSON.parse(E.props['day_2026-12-20']); t('集計は二重にならない(12+10+0)', day.n===22&&day.ses===2, JSON.stringify(day.n));
// 不正入力
t('不正なsid拒否', post(E,tok,'session',mk({sid:'<script>'})).e==='bad');
t('不正なlv拒否', post(E,tok,'session',mk({lv:'9'})).e==='bad');
t('不正な日付拒否', post(E,tok,'session',mk({date:'../x'})).e==='bad');
// まとめ配信
E.sent.length=0; post(E,tok,'settings',{daily:true,weekly:true,digest:true});
const s3=mk({n:8,ok:8,mins:3}); const r6=post(E,tok,'session',s3); t('まとめ配信ONなら即時送信しない', r6.ok&&r6.queued&&E.sent.length===0);
E.api.digestReport(); t('まとめ配信は1通', E.sent.length===1&&E.sent[0].subject.includes('今日のまとめ'));
E.api.digestReport(); t('まとめは2回送らない', E.sent.length===1);
post(E,tok,'settings',{daily:false,weekly:true,digest:false}); E.sent.length=0;
post(E,tok,'session',mk()); t('日次OFFなら送らない', E.sent.length===0);
post(E,tok,'settings',{daily:true,weekly:true,digest:false});
// 週間
E.setNow('2026-12-13'); post(E,tok,'session',mk({date:'2026-12-10',n:10,ok:6,mins:5,rate:10,mc:3,weak:['7×8','9×9'],newM:['2×3'],sid:'w1aaaaaa'}));
E.setNow('2026-12-20'); post(E,tok,'session',mk({date:'2026-12-18',n:20,ok:18,mins:9,rate:25,mc:14,weak:['6×7'],newM:['7×8','8×8'],lv:('0'.repeat(6*9+7))+'3'+'0'.repeat(81-6*9-8),sid:'w2aaaaaa',dan:[100,50,20,0,60,10,5,0,0]}));
E.sent.length=0; E.setNow('2026-12-20'); E.api.weeklyReport();
t('週間レポート送信', E.sent.length===1&&E.sent[0].subject==='【九九学習レポート】今週の学習結果');
const wh=E.sent[0].htmlBody; t('週間: 前週比較・克服・推移', wh.includes('前週')&&wh.includes('克服した苦手問題')&&wh.includes('習熟率の推移')&&wh.includes('来週のおすすめ'));
const ws=E.api.weekStats_('2026-12-20'); t('週間集計: 今週の日数/回答', ws.cur.days>=2&&ws.cur.n>=20, JSON.stringify([ws.cur.days,ws.cur.n]));
t('週間: 克服(前週の弱点9×9が最新日でLv3)', ws.conquered.includes('9×9'), JSON.stringify(ws.conquered));
fs.writeFileSync((process.env.OUT||'/tmp')+'/mail-weekly.html',wh);
E.api.weeklyReport(); t('同じ日の週間は重複送信しない', E.sent.length===1);
// 週間OFF
post(E,tok,'settings',{daily:true,weekly:false,digest:false}); E.setNow('2026-12-27'); E.sent.length=0; E.api.weeklyReport(); t('週間OFFなら送らない', E.sent.length===0);
// 送信先変更(2段階)
E.sent.length=0;
t('PIN不一致は拒否', post(E,tok,'recipientReq',{email:'new@example.com',pin:'0000'}).e==='pin');
t('不正メール拒否', post(E,tok,'recipientReq',{email:'not-an-email',pin:'4321'}).e==='email');
t('確認コード送信', post(E,tok,'recipientReq',{email:'new@example.com',pin:'4321'}).ok&&E.sent[0].to==='new@example.com');
const cm=/確認コード: (\d{6})/.exec(E.sent[0].body)[1];
t('誤コード拒否', post(E,tok,'recipientConfirm',{code:'000000'}).e==='code');
const rc=post(E,tok,'recipientConfirm',{code:cm}); t('正しいコードで変更', rc.ok&&E.props.RECIPIENT==='new@example.com');
t('旧アドレスに通知', E.sent.some(m=>m.to==='parent@example.com'&&m.subject.includes('変更')));
E.props.PARENT_PIN=''; t('サーバーPIN未設定なら変更不可', post(E,tok,'recipientReq',{email:'a@b.co',pin:''}).e==='pin_not_set');
// 送信回数制限
E=makeEnv(); E.props.RECIPIENT='p@example.com'; E.api.setup(); const tk2=JSON.parse(Buffer.from(E.api.issueDevice('x'),'base64url').toString()).k;
let okc=0,lim=null; for(let i=0;i<30;i++){ const r=post(E,tk2,'test',{}); if(r.ok) okc++; else { lim=r.e; break; } }
t('1日の送信上限(25)', okc===25&&lim==='quota', okc+' '+lim);
// 端末の解除・データ削除
E=makeEnv(); E.props.RECIPIENT='p@example.com'; E.api.setup(); const c3=JSON.parse(Buffer.from(E.api.issueDevice('x'),'base64url').toString()); post(E,c3.k,'session',mk());
t('データ削除', post(E,c3.k,'deleteData',{}).deleted>=1&&!Object.keys(E.props).some(k=>k.startsWith('day_')));
t('端末解除(自分)', post(E,c3.k,'revokeSelf',{}).ok&&post(E,c3.k,'status',{}).e==='auth');
E.api.revokeDevice('nope');
console.log(`pass ${pass} / fail ${fail}`); process.exit(fail?1:0);
