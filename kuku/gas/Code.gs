/**
 * 九九アプリ メール配信サーバー(Google Apps Script)
 *
 * - 送信先メールアドレスは「スクリプトプロパティ RECIPIENT」にだけ保存します(このファイル・GitHubには書きません)。
 * - アプリは「端末ごとの接続コード」で認証します。任意のアドレスには送れません(送信先は常に RECIPIENT)。
 * - 週間レポートは時間主導トリガーで、アプリを開いていなくても毎週日曜 18:00(Asia/Kolkata)に送ります。
 * 手順は kuku/gas/README.md を見てください。
 */
var LIMITS = { mailPerDay: 25, reqPerDevicePerDay: 400, rcptReqPerDay: 3, pinFailPerDay: 5, bodyMax: 20000 };
var TZ_FALLBACK = 'Asia/Kolkata';

/* ---------- 小さな道具 ---------- */
function P_() { return PropertiesService.getScriptProperties(); }
function prop_(k) { var v = P_().getProperty(k); return v === null ? '' : v; }
function getJson_(k, d) { try { var v = P_().getProperty(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function setJson_(k, o) { P_().setProperty(k, JSON.stringify(o)); }
function tz_() { try { return Session.getScriptTimeZone() || TZ_FALLBACK; } catch (e) { return TZ_FALLBACK; } }
function today_() { return Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd'); }
function addDays_(ds, n) { var d = new Date(ds + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sha_(s) { var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8); return b.map(function (x) { return ('0' + (x & 0xff).toString(16)).slice(-2); }).join(''); }
function same_(a, b) { if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function esc_(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function counter_(key, max) { var d = today_(), k = key + '_' + d, n = +(P_().getProperty(k) || 0); if (n >= max) return false; P_().setProperty(k, String(n + 1)); return true; }
function validEmail_(e) { return typeof e === 'string' && e.length <= 100 && /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(e); }
function mask_(e) { var m = /^(.)(.*)(@.*)$/.exec(e || ''); return m ? m[1] + '***' + m[3] : ''; }
function settings_() { var s = getJson_('SETTINGS', {}); return { daily: s.daily !== false, weekly: s.weekly !== false, digest: !!s.digest }; }

/* ---------- 端末の登録・認証 ---------- */
function auth_(token) {
  if (typeof token !== 'string' || token.length > 80) return null;
  var parts = token.split('.'); if (parts.length !== 2) return null;
  var devs = getJson_('DEVICES', {}), d = devs[parts[0]];
  if (!d || d.r) return null;
  return same_(d.h, sha_(parts[1] + prop_('SALT'))) ? { id: parts[0], name: d.n } : null;
}
/** 管理者(あなた)がエディタで実行: 端末を登録して「接続コード」を表示する。 */
function issueDevice(name) {
  if (!prop_('SALT')) P_().setProperty('SALT', Utilities.getUuid());
  var id = Utilities.getUuid().replace(/-/g, '').slice(0, 6), secret = Utilities.getUuid().replace(/-/g, '');
  var devs = getJson_('DEVICES', {}); devs[id] = { n: String(name || 'device').slice(0, 20), h: sha_(secret + prop_('SALT')), c: today_(), r: 0 }; setJson_('DEVICES', devs);
  var url = prop_('WEBAPP_URL');
  var code = Utilities.base64EncodeWebSafe(JSON.stringify({ u: url, k: id + '.' + secret }));
  Logger.log('接続コード(この端末のアプリに貼り付けます。他人に見せないでください):\n' + code + (url ? '' : '\n※ スクリプトプロパティ WEBAPP_URL が未設定です。デプロイ後に設定して、もう一度実行してください。'));
  return code;
}
/** エディタから引数なしで実行できる ラッパー */
function registerDevice() { return issueDevice('device-' + today_()); }
function revokeAllDevices() { var devs = getJson_('DEVICES', {}); Object.keys(devs).forEach(function (k) { devs[k].r = 1; }); setJson_('DEVICES', devs); Logger.log('すべての端末を解除しました'); }
function sendTestNow() { var r = onTest_(); Logger.log(JSON.stringify(r)); return r; }
function revokeDevice(id) { var devs = getJson_('DEVICES', {}); if (devs[id]) { devs[id].r = 1; setJson_('DEVICES', devs); } Logger.log('解除しました: ' + id); }
function listDevices() { var devs = getJson_('DEVICES', {}); Object.keys(devs).forEach(function (k) { Logger.log(k + ' ' + devs[k].n + ' 登録' + devs[k].c + (devs[k].r ? ' [解除済み]' : '')); }); }

/** 最初に1回、エディタで実行: 設定の確認とトリガー登録(週間: 日曜18:00 / まとめ配信: 毎日20:00)。 */
function setup() {
  if (!validEmail_(prop_('RECIPIENT'))) throw new Error('スクリプトプロパティ RECIPIENT に送信先メールアドレスを設定してください。');
  if (!prop_('SALT')) P_().setProperty('SALT', Utilities.getUuid());
  ScriptApp.getProjectTriggers().forEach(function (t) { var f = t.getHandlerFunction(); if (f === 'weeklyReport' || f === 'digestReport') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('weeklyReport').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(18).nearMinute(0).inTimezone(TZ_FALLBACK).create();
  ScriptApp.newTrigger('digestReport').timeBased().everyDays(1).atHour(20).nearMinute(0).inTimezone(TZ_FALLBACK).create();
  Logger.log('OK: トリガーを登録しました(週間=日曜18:00 IST / まとめ=毎日20:00 IST)。次に issueDevice("ipad") を実行してください。');
}

/* ---------- Webアプリ入口 ---------- */
function doGet() { return out_({ ok: true, app: 'kuku-mail', v: 1 }); }   // 動作確認用。データは返さない。
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > LIMITS.bodyMax) return out_({ ok: false, e: 'big' });
    var body = JSON.parse(raw), dev = auth_(body.k);
    if (!dev) return out_({ ok: false, e: 'auth' });
    if (!counter_('req_' + dev.id, LIMITS.reqPerDevicePerDay)) return out_({ ok: false, e: 'rate' });
    lock.waitLock(20000);
    var d = body.d || {};
    switch (body.a) {
      case 'session': return out_(onSession_(d));
      case 'test': return out_(onTest_());
      case 'settings': return out_(onSettings_(d));
      case 'status': return out_(onStatus_());
      case 'recipientReq': return out_(onRecipientReq_(d));
      case 'recipientConfirm': return out_(onRecipientConfirm_(d));
      case 'deleteData': return out_(onDelete_());
      case 'revokeSelf': var devs = getJson_('DEVICES', {}); if (devs[dev.id]) { devs[dev.id].r = 1; setJson_('DEVICES', devs); } return out_({ ok: true });
      default: return out_({ ok: false, e: 'bad' });
    }
  } catch (err) { return out_({ ok: false, e: 'bad' }); }
  finally { try { lock.releaseLock(); } catch (e2) { } }
}

/* ---------- 入力の検証(最小限のデータだけ受け取る) ---------- */
function num_(v, lo, hi) { v = +v; return isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : 0; }
function strs_(a, n, len) { return (Array.isArray(a) ? a : []).slice(0, n).map(function (x) { return String(x).slice(0, len); }); }
function clean_(d) {
  if (!d || typeof d.sid !== 'string' || !/^[A-Za-z0-9_-]{6,40}$/.test(d.sid)) return null;
  if (typeof d.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) return null;
  if (typeof d.lv !== 'string' || !/^[0-3]{81}$/.test(d.lv)) return null;
  return {
    sid: d.sid, date: d.date, time: /^\d{2}:\d{2}$/.test(d.time) ? d.time : '', kind: String(d.kind || '').slice(0, 12),
    mins: num_(d.mins, 0, 600), n: num_(d.n, 0, 500), ok: num_(d.ok, 0, 500), newM: strs_(d.newM, 12, 12),
    mc: num_(d.mc, 0, 81), rate: num_(d.rate, 0, 100), dan: (Array.isArray(d.dan) ? d.dan : []).slice(0, 9).map(function (x) { return num_(x, 0, 100); }),
    weak: strs_(d.weak, 10, 12), lv: d.lv, prevRate: d.prevRate === null || d.prevRate === undefined ? null : num_(d.prevRate, 0, 100),
    prevMc: d.prevMc === null || d.prevMc === undefined ? null : num_(d.prevMc, 0, 81), next: String(d.next || '').slice(0, 200), praise: strs_(d.praise, 3, 160), streak: num_(d.streak, 0, 999)
  };
}

/* ---------- 学習データの保存 ---------- */
function dayKey_(date) { return 'day_' + date; }
function mergeDay_(c) {
  var k = dayKey_(c.date), r = getJson_(k, { n: 0, ok: 0, mins: 0, ses: 0, newM: [] });
  r.n += c.n; r.ok += c.ok; r.mins += c.mins; r.ses += 1;
  c.newM.forEach(function (x) { if (r.newM.indexOf(x) < 0) r.newM.push(x); });
  r.mc = c.mc; r.rate = c.rate; r.lv = c.lv; r.dan = c.dan; r.weak = c.weak; r.last = c;
  setJson_(k, r);
}
function pruneOld_() {
  var cut = addDays_(today_(), -100), all = P_().getProperties();
  Object.keys(all).forEach(function (k) { if ((k.indexOf('day_') === 0 && k.slice(4) < cut) || (/^(mailcount|req_[0-9a-f]+|rcpt|pin)_\d{4}/.test(k) && k.slice(-10) < cut)) P_().deleteProperty(k); });
}

/* ---------- 各アクション ---------- */
function onSession_(raw) {
  var c = clean_(raw); if (!c) return { ok: false, e: 'bad' };
  var merged = getJson_('SIDS_M', []), sent = getJson_('SIDS_S', []);
  if (sent.indexOf(c.sid) >= 0) return { ok: true, dup: true };
  if (merged.indexOf(c.sid) < 0) { mergeDay_(c); merged.push(c.sid); setJson_('SIDS_M', merged.slice(-300)); }   // 再送されても二重に集計しない
  var st = settings_(), done = function () { sent.push(c.sid); setJson_('SIDS_S', sent.slice(-300)); };
  if (!st.daily || st.digest) { done(); return { ok: true, queued: !!st.digest, sent: false }; }
  var r = sendMail_(dailySubject_(), dailyHtml_(c), dailyText_(c));
  if (!r.ok) return r;
  done(); return { ok: true, sent: true };
}
function onTest_() {
  var html = wrap_('テストメール', card_('<div style="font-size:18px;line-height:1.6">これは <b>九九学習レポート</b> の テストメールです。<br>このメールが読めていれば、設定は正しく できています。</div>') + sample_());
  var r = sendMail_('【九九学習レポート】テストメール', html, 'これは九九学習レポートのテストメールです。このメールが読めていれば、設定は正しくできています。');
  return r.ok ? { ok: true, to: mask_(prop_('RECIPIENT')) } : r;
}
function onSettings_(d) { var s = { daily: d.daily !== false, weekly: d.weekly !== false, digest: !!d.digest }; setJson_('SETTINGS', s); return { ok: true, settings: s }; }
function onStatus_() {
  return { ok: true, to: mask_(prop_('RECIPIENT')), settings: settings_(), last: getJson_('LASTSEND', null), pending: !!getJson_('RCPT_PENDING', null), quota: (function () { try { return MailApp.getRemainingDailyQuota(); } catch (e) { return -1; } })() };
}
function onDelete_() {
  var all = P_().getProperties(), n = 0;
  Object.keys(all).forEach(function (k) { if (k.indexOf('day_') === 0 || k === 'SIDS_M' || k === 'SIDS_S' || k === 'LASTSEND' || k.indexOf('digest_') === 0 || k.indexOf('weekly_') === 0) { P_().deleteProperty(k); n++; } });
  return { ok: true, deleted: n };
}
/* 送信先の変更は2段階: ①新アドレスに6けたの確認コードを送る ②コードを入力して確定。サーバー側の PARENT_PIN が必要。 */
function onRecipientReq_(d) {
  if (!prop_('PARENT_PIN')) return { ok: false, e: 'pin_not_set' };
  if (!counter_('rcpt', LIMITS.rcptReqPerDay)) return { ok: false, e: 'rate' };
  if (typeof d.pin !== 'string' || !same_(sha_(d.pin), sha_(prop_('PARENT_PIN')))) { counter_('pin', LIMITS.pinFailPerDay); return { ok: false, e: 'pin' }; }
  if (!validEmail_(d.email)) return { ok: false, e: 'email' };
  var code = ('' + (100000 + Math.floor(Math.random() * 900000))), p = { email: d.email, h: sha_(code + prop_('SALT')), exp: Date.now() + 30 * 60 * 1000, tries: 0 };
  setJson_('RCPT_PENDING', p);
  MailApp.sendEmail({ to: d.email, subject: '【九九学習レポート】送信先の確認コード', body: '確認コード: ' + code + '\n(30分以内にアプリに入力してください。心当たりがない場合は無視してください)', name: '九九学習レポート' });
  return { ok: true };
}
function onRecipientConfirm_(d) {
  var p = getJson_('RCPT_PENDING', null); if (!p || Date.now() > p.exp) return { ok: false, e: 'expired' };
  if (++p.tries > 5) { P_().deleteProperty('RCPT_PENDING'); return { ok: false, e: 'tries' }; } setJson_('RCPT_PENDING', p);
  if (typeof d.code !== 'string' || !same_(p.h, sha_(d.code + prop_('SALT')))) return { ok: false, e: 'code' };
  var old = prop_('RECIPIENT'); P_().setProperty('RECIPIENT', p.email); P_().deleteProperty('RCPT_PENDING');
  if (old && old !== p.email) { try { MailApp.sendEmail({ to: old, subject: '【九九学習レポート】送信先が変更されました', body: '学習レポートの送信先が ' + mask_(p.email) + ' に変更されました。', name: '九九学習レポート' }); } catch (e) { } }
  return { ok: true, to: mask_(p.email) };
}

/* ---------- メール送信 ---------- */
function sendMail_(subject, html, text) {
  var to = prop_('RECIPIENT'); if (!validEmail_(to)) return { ok: false, e: 'norecipient' };
  if (!counter_('mailcount', LIMITS.mailPerDay)) return { ok: false, e: 'quota' };
  try { MailApp.sendEmail({ to: to, subject: subject, htmlBody: html, body: text, name: '九九学習レポート' }); }
  catch (e) { return { ok: false, e: 'mail' }; }
  setJson_('LASTSEND', { t: new Date().toISOString(), s: subject.slice(0, 40) });
  return { ok: true };
}

/* ---------- 時間主導トリガー ---------- */
function digestReport() {   // 毎日20:00: 「まとめ配信」ONで、今日 学習していれば1通だけ送る
  var st = settings_(), d = today_(), r = getJson_(dayKey_(d), null);
  pruneOld_();
  if (!st.daily || !st.digest || !r || !r.n || prop_('digest_' + d)) return;
  var c = JSON.parse(JSON.stringify(r.last)); c.n = r.n; c.ok = r.ok; c.mins = r.mins; c.newM = r.newM; c.sessions = r.ses;
  var res = sendMail_('【九九学習レポート】今日のまとめ', dailyHtml_(c, true), dailyText_(c, true));
  if (res.ok) P_().setProperty('digest_' + d, '1');
}
function weeklyReport() {   // 毎週日曜18:00(Asia/Kolkata)
  var st = settings_(), end = today_(); if (!st.weekly || prop_('weekly_' + end)) return;
  var res = sendMail_('【九九学習レポート】今週の学習結果', weeklyHtml_(weekStats_(end)), weeklyText_(weekStats_(end)));
  if (res.ok) P_().setProperty('weekly_' + end, '1');
}
function weekStats_(end) {
  function range(e) {
    var days = 0, n = 0, ok = 0, mins = 0, nm = 0, last = null, first = null, rates = [], weak = {};
    for (var i = 6; i >= 0; i--) { var k = addDays_(e, -i), r = getJson_(dayKey_(k), null); if (r && r.n) { days++; n += r.n; ok += r.ok; mins += r.mins; nm += r.newM.length; last = r; first = first || r; (r.weak || []).forEach(function (w) { weak[w] = 1; }); } rates.push({ d: k, rate: r && r.rate !== undefined ? r.rate : null, n: r ? r.n : 0 }); }
    return { days: days, n: n, ok: ok, acc: n ? Math.round(ok / n * 100) : null, mins: mins, nm: nm, last: last, first: first, rates: rates, weak: weak };
  }
  var cur = range(end), prev = range(addDays_(end, -7));
  var danNow = cur.last ? cur.last.dan : (prev.last ? prev.last.dan : []), lvNow = cur.last ? cur.last.lv : (prev.last ? prev.last.lv : null);
  var conquered = []; if (lvNow) Object.keys(prev.weak).forEach(function (w) { var m = /^(\d)\s*[×x]\s*(\d)$/.exec(w); if (m && +lvNow.charAt((+m[1] - 1) * 9 + (+m[2] - 1)) >= 2) conquered.push(w); });
  var rateStart = prev.last ? prev.last.rate : (cur.first ? cur.first.rate : null), rateEnd = cur.last ? cur.last.rate : rateStart;
  var weakNow = cur.last ? cur.last.weak : [], focus = null, best = 101;
  for (var d = 0; d < danNow.length; d++) { if (danNow[d] < 100 && danNow[d] < best) { best = danNow[d]; focus = d + 1; } }
  return { end: end, cur: cur, prev: prev, dan: danNow, conquered: conquered, rateStart: rateStart, rateEnd: rateEnd, weakNow: weakNow, focus: focus, mc: cur.last ? cur.last.mc : (prev.last ? prev.last.mc : 0) };
}

/* ---------- HTMLメール(スマホで見やすい1カラム・インラインCSS) ---------- */
var C_ = { ink: '#3b2f2f', sub: '#6b5b4b', bg: '#fff8e7', card: '#ffffff', green: '#0b7a5c', orange: '#e8590c', blue: '#1d5fd0', line: '#eadfca' };
function wrap_(title, inner) {
  return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:' + C_.bg + ';font-family:-apple-system,BlinkMacSystemFont,\'Hiragino Sans\',\'Yu Gothic\',Meiryo,sans-serif;color:' + C_.ink + ';">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + C_.bg + ';"><tr><td align="center" style="padding:12px 8px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">' +
    '<tr><td style="background:linear-gradient(135deg,#e8590c,#f08c00);background-color:#e8590c;color:#fff;border-radius:16px;padding:16px 18px;font-size:20px;font-weight:bold;">🐰 九九学習レポート<div style="font-size:14px;font-weight:normal;margin-top:2px;">' + esc_(title) + '</div></td></tr><tr><td height="10" style="font-size:0;line-height:0;">&nbsp;</td></tr>' +
    inner + '<tr><td style="padding:14px 6px;font-size:12px;color:' + C_.sub + ';text-align:center;line-height:1.6;">このメールは 九九アプリから自動で送られています。<br>配信の ON/OFF は アプリの「おうちの かた」で変えられます。</td></tr></table></td></tr></table></body></html>';
}
function card_(html) { return '<tr><td style="background:' + C_.card + ';border-radius:16px;padding:14px 16px;margin-top:10px;border:1px solid ' + C_.line + ';">' + html + '</td></tr><tr><td height="10" style="font-size:0;line-height:0;">&nbsp;</td></tr>'; }
function h_(t) { return '<div style="font-size:16px;font-weight:bold;color:' + C_.green + ';margin:0 0 6px;">' + t + '</div>'; }
function big_(items) {   // 2列の大きな数字
  var cells = items.map(function (it) { return '<td width="50%" align="center" style="padding:8px 4px;"><div style="font-size:32px;font-weight:bold;color:' + (it.c || C_.green) + ';line-height:1.1;">' + esc_(it.v) + '<span style="font-size:14px;color:' + C_.sub + ';">' + esc_(it.u || '') + '</span></div><div style="font-size:12px;color:' + C_.sub + ';">' + esc_(it.l) + '</div></td>'; });
  var rows = ''; for (var i = 0; i < cells.length; i += 2) rows += '<tr>' + cells[i] + (cells[i + 1] || '<td></td>') + '</tr>';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + rows + '</table>';
}
function bar_(pct, color) { pct = Math.max(0, Math.min(100, pct)); return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + C_.line + ';border-radius:99px;"><tr>' + (pct > 0 ? '<td width="' + pct + '%" height="12" style="background:' + (color || C_.green) + ';border-radius:99px;font-size:0;line-height:0;">&nbsp;</td>' : '') + '<td height="12" style="font-size:0;line-height:0;">&nbsp;</td></tr></table>'; }
function danRows_(dan) {
  var cols = ['#c0392b', '#b45309', '#8a6d00', '#0b7a5c', '#1d5fd0', '#5f27cd', '#b0268f', '#0a7a62', '#b3202a'];
  var h = ''; for (var i = 0; i < 9; i++) { var v = dan && dan[i] !== undefined ? dan[i] : 0; h += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:5px 0;"><tr><td width="46" style="font-size:13px;color:' + C_.ink + ';">' + (i + 1) + 'の段</td><td>' + bar_(v, cols[i]) + '</td><td width="44" align="right" style="font-size:13px;color:' + C_.sub + ';">' + v + '%</td></tr></table>'; }
  return h;
}
function ul_(arr) { return '<ul style="margin:4px 0 0;padding-left:20px;font-size:14px;line-height:1.6;">' + arr.map(function (x) { return '<li>' + esc_(x) + '</li>'; }).join('') + '</ul>'; }
function sample_() { return ''; }
function jdate_(ds) { var p = ds.split('-'); var d = new Date(ds + 'T12:00:00Z'); return p[0] + '年' + (+p[1]) + '月' + (+p[2]) + '日(' + '日月火水木金土'.charAt(d.getUTCDay()) + ')'; }
function growth_(c) { if (c.prevRate === null || c.prevRate === undefined) return '最初の記録です。ここからの成長を楽しみにしましょう'; var dr = c.rate - c.prevRate, dm = (c.prevMc === null ? 0 : c.mc - c.prevMc); return '習熟率 ' + c.prevRate + '% → ' + c.rate + '%(' + (dr >= 0 ? '+' : '') + dr + 'ポイント)' + (dm > 0 ? '、マスター +' + dm + '問' : ''); }
function dailySubject_() { return '【九九学習レポート】今日の学習結果'; }
function dailyHtml_(c, digest) {
  var acc = c.n ? Math.round(c.ok / c.n * 100) : 0;
  var inner =
    card_(h_(jdate_(c.date) + (digest ? ' のまとめ' : '')) + big_([{ v: c.mins, u: '分', l: '学習時間' }, { v: c.n, u: '問', l: '回答数' }, { v: c.ok, u: '問', l: '正解数(初回)' }, { v: acc, u: '%', l: '正解率', c: C_.blue }]) +
      (digest && c.sessions ? '<div style="font-size:12px;color:' + C_.sub + ';text-align:center;">' + c.sessions + '回の学習を まとめています</div>' : '')) +
    card_(h_('習熟度') + big_([{ v: c.mc, u: ' / 81', l: 'マスターした問題' }, { v: c.rate, u: '%', l: '全体の習熟率', c: C_.orange }]) + bar_(c.rate, C_.orange) +
      '<div style="font-size:13px;color:' + C_.sub + ';margin-top:8px;">' + esc_(growth_(c)) + '</div>') +
    card_(h_('🆕 新しくマスターした問題') + (c.newM.length ? '<div style="font-size:18px;font-weight:bold;">' + c.newM.map(esc_).join('、 ') + '</div>' : '<div style="font-size:14px;color:' + C_.sub + ';">今回は ありませんでした(定着には 日をあけた復習が必要です)</div>')) +
    card_(h_('📊 各段の習熟度') + danRows_(c.dan)) +
    card_(h_('💪 苦手な問題') + (c.weak.length ? '<div style="font-size:16px;">' + c.weak.map(esc_).join('、 ') + '</div>' : '<div style="font-size:14px;color:' + C_.sub + ';">いまのところ ありません</div>')) +
    card_(h_('➡️ 次回のおすすめ') + '<div style="font-size:14px;line-height:1.6;">' + esc_(c.next || '「きょうの ぼうけん」を続けましょう') + '</div>') +
    card_(h_('🌟 ほめポイント') + ul_(c.praise.length ? c.praise : ['今日も取り組めたことが何より素晴らしいです']));
  return wrap_('今日の学習結果', inner);
}
function dailyText_(c, digest) {
  var acc = c.n ? Math.round(c.ok / c.n * 100) : 0;
  return ['【九九学習レポート】' + jdate_(c.date) + (digest ? ' のまとめ' : ''), '学習時間: ' + c.mins + '分 / 回答数: ' + c.n + '問 / 正解数: ' + c.ok + '問 / 正解率: ' + acc + '%',
    'マスター: ' + c.mc + ' / 81 問 (全体の習熟率 ' + c.rate + '%)', '前回からの成長: ' + growth_(c), '新しくマスター: ' + (c.newM.join('、') || 'なし'),
    '各段: ' + c.dan.map(function (v, i) { return (i + 1) + '=' + v + '%'; }).join(' '), '苦手: ' + (c.weak.join('、') || 'なし'), '次回のおすすめ: ' + (c.next || ''), 'ほめポイント: ' + (c.praise.join(' / ') || '')].join('\n');
}
function diff_(a, b, u) { if (a === null || b === null || a === undefined || b === undefined) return ''; var d = a - b; return ' <span style="font-size:12px;color:' + (d >= 0 ? C_.green : '#b45309') + ';">(前週比 ' + (d >= 0 ? '+' : '') + d + u + ')</span>'; }
function weeklyHtml_(w) {
  var c = w.cur, p = w.prev, none = !c.days;
  var spark = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' + c.rates.map(function (r) { var on = r.n > 0; return '<td align="center" style="padding:2px;"><div style="background:' + (on ? C_.green : C_.line) + ';height:' + (on ? 30 : 8) + 'px;border-radius:6px;"></div><div style="font-size:10px;color:' + C_.sub + ';margin-top:2px;">' + (+r.d.slice(8)) + '</div></td>'; }).join('') + '</tr></table>';
  var inner =
    card_(h_(jdate_(addDays_(w.end, -6)) + ' 〜 ' + jdate_(w.end)) + (none ? '<div style="font-size:15px;line-height:1.6;">今週は 学習の記録が ありませんでした。<br>気楽に「きょうの ぼうけん」を 1回やってみましょう。5分で 終わります。</div>' : big_([
      { v: c.days, u: ' / 7日', l: '学習した日数' }, { v: c.mins, u: '分', l: '合計学習時間' }, { v: c.n, u: '問', l: '合計回答数' }, { v: c.acc === null ? '-' : c.acc, u: c.acc === null ? '' : '%', l: '週間正解率', c: C_.blue }]) + spark +
      '<div style="font-size:12px;color:' + C_.sub + ';margin-top:6px;">前週: ' + p.days + '日 / ' + p.mins + '分 / ' + p.n + '問 / 正解率 ' + (p.acc === null ? '-' : p.acc + '%') + diff_(c.acc, p.acc, 'ポイント') + '</div>')) +
    card_(h_('📈 習熟率の推移') + big_([{ v: w.mc, u: ' / 81', l: '現在のマスター' }, { v: c.nm, u: '問', l: '今週 新しくマスター', c: C_.orange }]) +
      (w.rateEnd !== null ? bar_(w.rateEnd, C_.orange) + '<div style="font-size:13px;color:' + C_.sub + ';margin-top:8px;">' + (w.rateStart !== null ? '週のはじめ ' + w.rateStart + '% → いま ' + w.rateEnd + '%(' + (w.rateEnd - w.rateStart >= 0 ? '+' : '') + (w.rateEnd - w.rateStart) + 'ポイント)' : 'いま ' + w.rateEnd + '%') + '</div>' : '')) +
    card_(h_('📊 段ごとの習熟度') + danRows_(w.dan)) +
    card_(h_('🌈 克服した苦手問題') + (w.conquered.length ? '<div style="font-size:18px;font-weight:bold;">' + w.conquered.map(esc_).join('、 ') + '</div><div style="font-size:13px;color:' + C_.sub + ';">できるようになったことを ほめてあげてください</div>' : '<div style="font-size:14px;color:' + C_.sub + ';">今週は 該当なし</div>')) +
    card_(h_('💪 現在の課題') + (w.weakNow && w.weakNow.length ? '<div style="font-size:16px;">' + w.weakNow.map(esc_).join('、 ') + '</div>' : '<div style="font-size:14px;color:' + C_.sub + ';">大きな課題は ありません</div>')) +
    card_(h_('➡️ 来週のおすすめ') + '<div style="font-size:14px;line-height:1.6;">' + (w.focus ? w.focus + 'の段を じっくり(習熟 ' + w.dan[w.focus - 1] + '%)。毎日の「きょうの ぼうけん」が 自動で 苦手と復習を 組み合わせます。' : '毎日の「きょうの ぼうけん」で 復習を続けましょう。') + '</div>');
  return wrap_('今週の学習結果', inner);
}
function weeklyText_(w) {
  var c = w.cur, p = w.prev;
  return ['【九九学習レポート】今週の学習結果(' + addDays_(w.end, -6) + ' 〜 ' + w.end + ')', '学習日数: ' + c.days + '/7日(前週 ' + p.days + ')', '合計学習時間: ' + c.mins + '分(前週 ' + p.mins + ')', '合計回答数: ' + c.n + '問(前週 ' + p.n + ')',
    '週間正解率: ' + (c.acc === null ? '-' : c.acc + '%') + '(前週 ' + (p.acc === null ? '-' : p.acc + '%') + ')', '新しくマスター: ' + c.nm + '問 / 現在 ' + w.mc + '/81',
    '習熟率: ' + (w.rateStart === null ? '-' : w.rateStart + '%') + ' → ' + (w.rateEnd === null ? '-' : w.rateEnd + '%'), '各段: ' + (w.dan || []).map(function (v, i) { return (i + 1) + '=' + v + '%'; }).join(' '),
    '克服した苦手: ' + (w.conquered.join('、') || 'なし'), '現在の課題: ' + ((w.weakNow || []).join('、') || 'なし'), '来週のおすすめ: ' + (w.focus ? w.focus + 'の段をじっくり' : '復習を続ける')].join('\n');
}
