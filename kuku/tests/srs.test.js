// node kuku/tests/srs.test.js — 九九ロジックの自動テスト(画面なし)
const fs=require('fs'), vm=require('vm'), path=require('path');
const root=path.join(__dirname,'..');
const core=fs.readFileSync(path.join(root,'js/core.js'),'utf8');
const yomiSrc=core.match(/const YOMI = \{[\s\S]*?\n\};/)[0];
const ctx={console}; vm.createContext(ctx);
vm.runInContext(yomiSrc+'\n'+fs.readFileSync(path.join(root,'js/srs.js'),'utf8')+'\nthis.__x={YOMI,KEYS81,recordFact,lvOf,migrateV5,planMission,planDan,planWeak,planFact,planBoss,planFinal,planMulti,hintText,dueKeys,weakKeys,levelCounts,overallRate,danRate,danMastered,frontierDan,newFact,gemForAnswer,_addDays,INTERVALS,masteredCount};',ctx);
const X=ctx.__x; let fail=0,pass=0;
const t=(name,ok,info)=>{ if(ok) pass++; else { fail++; console.log('✗',name,info||''); } };
const kana1=["","いち","に","さん","し","ご","ろく","しち","はち","く"];
const tens=["","じゅう","にじゅう","さんじゅう","しじゅう","ごじゅう","ろくじゅう","しちじゅう","はちじゅう"];
// 1) 81問の読み方: 末尾の答えの読みが かけ算の答えと一致する
for(let a=1;a<=9;a++) for(let b=1;b<=9;b++){
  const y=X.YOMI[a][b-1].replace(/\s/g,''), p=a*b;
  const tens_=Math.floor(p/10), one=p%10;
  const alt={4:["し","よん"],7:["しち","なな"],9:["く","きゅう"]};
  const ones=[kana1[one],...(alt[one]||[])]; const ten=tens[tens_];
  const cands=[]; if(p<10) ones.forEach(o=>cands.push(o)); else ones.forEach(o=>cands.push(ten+(one?o:"")));
  if(p>=40&&p<50) cands.push("よんじゅう"+(one?kana1[one]:""));
  t(`読み ${a}×${b}=${p}`, cands.some(c=>y.endsWith(c)), y);
  t(`先頭 ${a}×${b}`, y.length>=3);
}
t('YOMI 81個', Object.values(X.YOMI).every(r=>r.length===9)&&Object.keys(X.YOMI).length===9);
t('KEYS81', X.KEYS81.length===81&&new Set(X.KEYS81).size===81);
// 2) マスター判定
const day=n=>X._addDays('2026-01-01',n);
let S={facts:{}};
let r=X.recordFact(S,7,8,{first:true,ok:true,hint:false,typed:true,ms:3000,wrong:0},day(0));
t('1回の正解ではマスターでない', X.lvOf(S.facts['7x8'])<3);
X.recordFact(S,7,8,{first:true,ok:true,typed:true,ms:3000,wrong:0},day(0)); X.recordFact(S,7,8,{first:true,ok:true,typed:true,ms:3000,wrong:0},day(0));
t('同じ日だけではマスターでない', X.lvOf(S.facts['7x8'])<3, JSON.stringify(S.facts['7x8']));
X.recordFact(S,7,8,{first:true,ok:true,typed:true,ms:3000,wrong:0},day(1));
t('2日以上・3回以上でマスター', X.lvOf(S.facts['7x8'])===3, JSON.stringify(S.facts['7x8']));
t('7×8 と 8×7 は独立', !S.facts['8x7']);
X.recordFact(S,7,8,{first:false,ok:true,typed:true,ms:5000,wrong:1},day(9));
t('間違えるとマスターから もうすこし に戻る', X.lvOf(S.facts['7x8'])===2, X.lvOf(S.facts['7x8']));
t('間違いで復習は当日(box=0)', S.facts['7x8'].box===0&&S.facts['7x8'].due===day(9));
// えらぶだけではマスターにならない
let S2={facts:{}}; for(let i=0;i<10;i++) X.recordFact(S2,3,4,{first:true,ok:true,typed:false,ms:2000,wrong:0},day(i));
t('えらぶのみではマスター不可', X.lvOf(S2.facts['3x4'])<3, JSON.stringify(S2.facts['3x4']));
// ヒント使用では独立正解にならない
let S3={facts:{}}; for(let i=0;i<6;i++) X.recordFact(S3,6,6,{first:true,ok:true,typed:true,hint:true,ms:2000,wrong:0},day(i));
t('ヒントありではマスター不可', X.lvOf(S3.facts['6x6'])<3);
// 遅い正解は間隔を伸ばさない
let S4={facts:{}}; X.recordFact(S4,2,3,{first:true,ok:true,typed:true,ms:15000,wrong:0},day(0));
t('遅い正解は間隔据え置き', S4.facts['2x3'].box===0);
// 間隔
let S5={facts:{}}; for(let i=0;i<4;i++) X.recordFact(S5,9,9,{first:true,ok:true,typed:true,ms:2000,wrong:0},day(i*2));
t('間隔が伸びる', S5.facts['9x9'].box===4&&S5.facts['9x9'].due===day(6+14), S5.facts['9x9'].due);
// 3) 移行
const old={mastery:{'3x4':{ok:5,ng:1},'bad':{ok:1,ng:0}},coins:10};
X.migrateV5(old); t('移行: 旧mastery→facts', old.facts['3x4']&&old.facts['3x4'].n===6&&!old.facts['bad']&&X.lvOf(old.facts['3x4'])<3);
t('移行: 既存データを壊さない', old.mastery['3x4'].ok===5&&old.coins===10);
const broken={facts:{'1x1':null,'x':{}, '2x2':{n:'a'}},dstat:5}; X.migrateV5(broken); t('壊れたデータでも落ちない', typeof broken.dstat==='object'&&Object.keys(broken.facts).every(k=>/^[1-9]x[1-9]$/.test(k)));
// 4) 出題計画
const fresh={facts:{}}; X.migrateV5(fresh);
const m1=X.planMission(fresh); t('新規: ミッション12もん', m1.length===12, m1.length);
t('新規: 新しい問題は5つまで', m1.filter(q=>q.intro).length<=5&&m1.filter(q=>q.intro).length>=1, m1.filter(q=>q.intro).length);
t('新規: 1の段から', m1.every(q=>q.a===1||q.b===1));
t('新規: 同じ問題が連続しない', m1.every((q,i)=>!i||q.a!==m1[i-1].a||q.b!==m1[i-1].b));
const prog={facts:{}}; X.migrateV5(prog);
for(let b=1;b<=9;b++) for(let i=0;i<4;i++) X.recordFact(prog,1,b,{first:true,ok:true,typed:true,ms:2000,wrong:0},day(i*3));
t('1の段マスター→次は2の段', X.danMastered(prog,1)&&X.frontierDan(prog)===2);
X.recordFact(prog,2,3,{first:false,ok:false,typed:true,ms:9000,wrong:2},day(20));
const m2=X.planMission(prog); t('苦手(2×3)がミッションに入る', m2.some(q=>q.a===2&&q.b===3), JSON.stringify(m2.map(q=>q.a+'x'+q.b)));
t('ミッションの mode は choice/type', m2.every(q=>q.mode==='choice'||q.mode==='type'));
t('weakKeys', X.weakKeys(prog)[0]==='2x3');
t('dueKeys', X.dueKeys(prog,day(20)).includes('2x3'));
t('planDan 10もん', X.planDan(prog,7,'choice').length===10);
t('planBoss 10もん入力式', X.planBoss(prog,3).length===10&&X.planBoss(prog,3).every(q=>q.a===3&&q.mode==='type'));
t('planFinal 20もん', X.planFinal(prog).length===20);
t('planMulti 81問から', X.planMulti(prog,[1,2,3,4,5,6,7,8,9],'auto',10).length===10);
t('planFact', X.planFact(prog,7,8).filter(q=>q.a===7&&q.b===8).length===3);
t('planWeak', X.planWeak(prog,5).length>=1);
// 5) ヒント: 7×8
const h=X.hintText(7,8,3); t('7×8のヒント: 7×7=49 に 7', /7 × 7 = 49/.test(h.text)&&/56/.test(h.text), h.text);
// 6) ジェム: 同じ日の同じ問題で増えない/マスター済みでは増えない
let S6={facts:{}}; X.recordFact(S6,4,4,{first:true,ok:true,typed:false,ms:1000,wrong:0},day(0));
const g1=X.gemForAnswer(S6,'4x4',{first:true},0,1,day(0)); const g2=X.gemForAnswer(S6,'4x4',{first:true},1,1,day(0));
t('ジェム: 同日2回目は0', g1.gems>=1&&g2.gems===0);
console.log(`pass ${pass} / fail ${fail}`); process.exit(fail?1:0);
