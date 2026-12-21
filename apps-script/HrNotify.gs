// ==================== แจ้งเตือน LINE ถึงบุคคล (ฝ่ายบุคคล) — ผู้ใช้ขอ 8/12/69 ====================
// ส่งจาก LINE OA ฝ่ายบุคคล (HR_LINE_TOKEN) ตรงถึงผู้รับไม่เกิน 3 คน (ไม่ใช่กลุ่ม)
// หรือ OA อื่นที่ HR ใส่ Token เอง (HRN_LINE_TOKEN — เช่น OA ที่มีเครดิตข้อความ) · คำสั่งเพิ่มผู้รับแยกด้วย destination ใน doPost (Api.gs)
// OA ที่ webhook ชี้ไประบบอื่น: ระบบนั้นส่งต่อคำสั่ง "รับแจ้งเตือน" / "ยกเลิกรับแจ้งเตือน" มาที่เว็บแอปนี้ (เช่น line-bot-report)
// ประเภท: ลงเวลาเข้างาน / ออกงาน (ชื่อ · เวลา · ห่างจากจุดลงเวลา) · วันเกิดพนักงานวันนี้ · คำขอลาใหม่ — เพิ่มประเภทใหม่ที่ HRN_KINDS_
// ผู้รับ: HR กด "เพิ่มผู้รับ" ในหน้าตั้งค่า → ได้รหัส (5 นาที) → คนนั้นพิมพ์ "รับแจ้งเตือน <รหัส>" ในแชทส่วนตัวกับบอทฝ่ายบุคคล
// Script Property HR_NOTIFY = { users: [{ uid, name, at, kinds: {clockIn: true, …} }], bdayHour: '08' } · HR_NOTIFY_CODE = { code, exp }
// วันเกิด: ไม่มีตัวตั้งเวลา (ต้องขอสิทธิ์ใหม่) → ส่งตอนมีการใช้งานระบบครั้งแรกหลังเวลาที่ตั้ง (hrnTick_ ใน doPost · ลงเวลาตอนเช้ามีทุกวัน) วันละครั้ง
var HRN_MAX_ = 3;
var HRN_KINDS_ = [
  { k: 'clockIn', label: 'ลงเวลาเข้างาน', sub: 'ชื่อ · เวลา · ห่างจากจุดลงเวลากี่เมตร', def: true },
  { k: 'clockOut', label: 'ลงเวลาออกงาน', sub: 'ชื่อ · เวลา · ห่างจากจุดลงเวลากี่เมตร', def: true },
  { k: 'birthday', label: 'วันเกิดพนักงาน (วันนี้)', sub: 'ส่งวันละครั้ง ตามเวลาที่ตั้ง · ไม่มีคนเกิด = ไม่ส่ง', def: true },
  { k: 'year1', label: 'ครบรอบอายุงาน 1, 2, 3… ปี (วันนี้)', sub: 'ส่งพร้อมการ์ดตอนเช้า · ไม่มีคนครบ = ไม่ส่ง', def: true },
  { k: 'prob', label: 'พนักงานครบโปรเบชั่น 3 เดือน (วันนี้)', sub: 'ส่งพร้อมการ์ดตอนเช้า · เตือนให้ประเมินผลทดลองงาน', def: true },
  { k: 'clockFail', label: 'มีปัญหาตอนลงเวลา (สแกนหน้าไม่ผ่าน / ระบบมีปัญหา)', sub: 'ชื่อ · เวลา · สาเหตุ (ยืนยัน LINE ไม่ได้ / เน็ตหลุด / กล้อง / GPS / หน้าไม่ตรง …) · คนเดียวกันไม่เกิน 1 ครั้ง / 10 นาที', def: true },
  { k: 'leave', label: 'คำขอลาใหม่', sub: 'ชื่อ · ประเภทการลา · วันที่ลา (การอนุมัติยังทำที่หน้าลา / กลุ่ม LINE เดิม)', def: false }
];
var HRN_GRAD_ = { type: 'linearGradient', angle: '120deg', startColor: '#0EA5E9', centerColor: '#06B6D4', centerPosition: '45%', endColor: '#22C55E' };

function hrnCfg_() {
  var c = {};
  try { c = JSON.parse(props_().getProperty('HR_NOTIFY') || '{}') || {}; } catch (e) {}
  if (!Array.isArray(c.users)) c.users = [];
  if (!/^\d{2}$/.test(String(c.bdayHour || ''))) c.bdayHour = '08';
  c.users.forEach(function (u) { u.kinds = u.kinds || {}; HRN_KINDS_.forEach(function (k) { if (u.kinds[k.k] == null) u.kinds[k.k] = k.def; }); });
  return c;
}
function hrnSave_(c) { props_().setProperty('HR_NOTIFY', JSON.stringify({ users: c.users.slice(0, HRN_MAX_), bdayHour: c.bdayHour })); }
function hrnTok_() { var p = props_(); return p.getProperty('HRN_LINE_TOKEN') || p.getProperty('HR_LINE_TOKEN') || ''; }
// เหตุการณ์จากบอทที่ใช้ส่งแจ้งเตือน (ใช้ userId ของบอทจาก /v2/bot/info)
function hrnIsMyBot_(dest) {
  if (!dest) return false;
  var t = hrnTok_(); if (!t) return false;
  return hrnBot_(t).uid === dest;
}
// บอทนี้ใช้กับงานอื่นในเว็บแอปนี้ด้วยไหม (ใช่ = ส่งเหตุการณ์อื่นต่อให้ระบบเดิม)
function hrnShared_(dest) {
  var p = props_(), own = p.getProperty('HRN_LINE_TOKEN');
  if (!own || own === p.getProperty('HR_LINE_TOKEN')) return true;
  try { return purIsMyBot_(dest) || mntIsMyBot_(dest) || sheIsMyBot_(dest) || accIsMyBot_(dest) || prdIsMyBot_(dest); } catch (e) { return true; }
}
// webhook ของบอทชี้มาที่เว็บแอปนี้ไหม
// ระบบอื่นที่รับ Webhook ของ OA แล้วส่งต่อคำสั่ง "รับแจ้งเตือน" มาให้ (ท้ายรหัส Deployment → ชื่อ)
var HRN_FWD_ = { '3KLPUPLh': 'ระบบแชทลูกค้า (ยกเลิกออเดอร์)', 'v0i__oDQ': 'ระบบสรุปยอดขายทุกเช้า' };
function hrnHook_(tok) {
  try {
    var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/channel/webhook/endpoint', { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    var j = JSON.parse(r.getContentText()), ep = String(j.endpoint || ''), me = '';
    try { me = (String(ScriptApp.getService().getUrl() || '').match(/\/s\/([^\/]+)\//) || [])[1] || ''; } catch (e) {}
    var dm = ep.match(/\/s\/([^\/]+)\//), host = (ep.match(/^https?:\/\/([^\/]+)/) || [])[1] || '';
    return { set: !!ep, active: !!j.active, ours: !!(me && ep.indexOf(me) >= 0), where: dm ? 'gas…' + dm[1].slice(-8) : host,
      via: dm ? HRN_FWD_[dm[1].slice(-8)] || '' : '' };
  } catch (e) { return null; }
}
// ---------- บันทึกการทำงานล่าสุด (หาสาเหตุเมื่อบอทไม่ตอบ / ไม่ส่ง) — ไม่มี userId / Token ----------
function hrnLog_(o) {
  try {
    var c = CacheService.getScriptCache(), a = []; try { a = JSON.parse(c.get('HRN_LOG') || '[]'); } catch (e) {}
    o.at = Utilities.formatDate(new Date(), PUR_TZ_, 'yyyy-MM-dd HH:mm:ss'); a.unshift(o); c.put('HRN_LOG', JSON.stringify(a.slice(0, 30)), 21600);
  } catch (e) {}
}
function hrnLogGet_() { try { return JSON.parse(CacheService.getScriptCache().get('HRN_LOG') || '[]'); } catch (e) { return []; } }
// สถานะสำหรับตรวจปัญหา (ไม่ต้องล็อกอิน · ไม่มีข้อมูลส่วนตัว / Token)
function hrNotifyDiag(v) {
  if (v === 'v') return hrnValidate_();
  var p = props_(), tok = hrnTok_(), bot = tok ? hrnBot_(tok, true) : {}, c = hrnCfg_(), code = hrnCode_();
  return { ok: true, own: !!p.getProperty('HRN_LINE_TOKEN'), token: !!tok, botName: bot.name || '', botOk: !!bot.uid,
    sameAsAcc: !!tok && tok === p.getProperty('ACC_LINE_TOKEN'), sameAsHr: !!tok && tok === p.getProperty('HR_LINE_TOKEN'),
    hook: tok ? hrnHook_(tok) : null, users: c.users.length, codeLive: !!(code.code && code.exp > Date.now()), bdayLast: p.getProperty('HRN_BDAY_LAST') || '', log: hrnLogGet_() };
}
// ตรวจรูปแบบการ์ดกับ LINE (ไม่ส่งจริง ไม่เสียโควตา) ด้วยรูปตัวอย่างสาธารณะ — ใช้ตรวจหลังแก้การ์ด
function hrnValidate_() {
  var tok = hrnTok_(); if (!tok) return { ok: false, error: 'no token' };
  var img = 'https://em-o-cha.github.io/Department/stockcard-logo.png', today = purToday_();
  var emp = { id: 'X', fullName: 'ตัวอย่าง', nickname: 'ท', position: 'พนักงาน', group: 'ออฟฟิศ' };
  var row = { id: 'X', name: 'ตัวอย่าง', nick: 'ท', pos: 'พนักงาน', img: img, age: 30, start: today, type: 'รายวัน', years: 1 };
  var res = { kind: 'in', time: '07:00', date: today, lateMin: 3, work: true };
  var sets = { clockPunch: [hrnClockFlex_(emp, res, 20, false, { url: img, src: 'punch' })], clockReg: [hrnClockFlex_(emp, res, 20, false, { url: img, src: 'reg' })],
    clockNone: [hrnClockFlex_(emp, res, 20, false, null)], bday: [hrnBdayFlex_([row, Object.assign({}, row, { img: '' })], today)],
    year1: [hrnMsFlex_([row], today, 12)], prob: [hrnMsFlex_([row], today, 3)],
    leave: [hrnLeaveFlex_({ type: 'sick', dateFrom: today, dateTo: today, days: 1, reason: 'x' }, emp, img)],
    fail: [hrnFailFlex_(emp, { kind: 'in', why: 'ตำแหน่ง GPS ไม่ผ่าน', msg: 'อยู่นอกพื้นที่บริษัท (ห่าง 350 ม.)', hint: 'ไม่พบใบหน้า', how: 'device' }, img)],
    failNoImg: [hrnFailFlex_(emp, { kind: 'out', why: 'ยืนยันบัญชี LINE ไม่ได้' }, '', true)] };
  var out = {};
  Object.keys(sets).forEach(function (k) {
    var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/validate/push', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + tok }, payload: JSON.stringify({ messages: sets[k] }) });
    out[k] = r.getResponseCode() === 200 ? 'ok' : r.getContentText().slice(0, 400);
  });
  return { ok: true, v: out };
}
function hrnCode_() { var c = {}; try { c = JSON.parse(props_().getProperty('HR_NOTIFY_CODE') || '{}'); } catch (e) {} return c; }

// ---------- หน้าตั้งค่า ----------
function hrNotifyInfo(token) {
  requireHr_(token);
  var c = hrnCfg_(), code = hrnCode_(), tok = hrnTok_(), own = !!props_().getProperty('HRN_LINE_TOKEN');
  var bot = tok ? hrnBot_(tok) : {};
  var hk = own && tok ? hrnHook_(tok) : null; if (hk && !hk.ours) try { hk.url = ScriptApp.getService().getUrl(); } catch (e) {}
  return { ok: true, token: !!tok, own: own, hook: hk, botName: bot.name || '', addFriend: bot.basicId ? 'https://line.me/R/ti/p/' + encodeURIComponent(bot.basicId) : '',
    max: HRN_MAX_, kinds: HRN_KINDS_, bdayHour: c.bdayHour, bdayLast: props_().getProperty('HRN_BDAY_LAST') || '',
    users: c.users.map(function (u) { return { id: u.uid, name: u.name, at: u.at, kinds: u.kinds }; }),
    code: code.code && code.exp > Date.now() ? { cmd: 'รับแจ้งเตือน ' + code.code, left: Math.round((code.exp - Date.now()) / 1000) } : null,
    quota: tok ? hrnQuota_(tok) : null, log: hrnLogGet_().slice(0, 8) };
}
function hrNotifyCode(token) {
  requireHr_(token);
  var c = hrnCfg_();
  if (c.users.length >= HRN_MAX_) return { ok: false, error: 'มีผู้รับครบ ' + HRN_MAX_ + ' คนแล้ว — ลบคนเดิมก่อนเพิ่มคนใหม่' };
  if (!hrnTok_()) return { ok: false, error: 'ยังไม่ได้เลือก LINE OA ที่ใช้ส่ง — กด "เปลี่ยน LINE OA" แล้วใส่ Token ก่อน' };
  var code = hrSetupCode_().slice(0, 6), exp = Date.now() + 300000;
  props_().setProperty('HR_NOTIFY_CODE', JSON.stringify({ code: code, exp: exp }));
  return { ok: true, cmd: 'รับแจ้งเตือน ' + code, left: 300 };
}
// เปลี่ยน LINE OA ที่ใช้ส่งแจ้งเตือน (newTok '' = กลับไปใช้บอทฝ่ายบุคคล) · OA เปลี่ยน → ล้างผู้รับเดิม (LINE แยกบัญชีผู้ใช้ตาม OA)
function hrNotifySetToken(token, newTok) {
  var dept = requireHr_(token);
  newTok = String(newTok || '').replace(/\s+/g, '');
  var p = props_(), oldBot = hrnTok_() ? hrnBot_(hrnTok_()) : {}, bot = {};
  if (newTok) {
    if (newTok.length < 100) return { ok: false, error: 'Token สั้นเกินไป — คัดลอก Channel access token (long-lived) จาก LINE Developers ให้ครบ' };
    bot = hrnBot_(newTok, true);
    if (!bot.uid) return { ok: false, error: 'Token ใช้ไม่ได้ (LINE ไม่รับ) — ตรวจว่าคัดลอกครบ และยังไม่ถูกออกใหม่' };
  } else {
    if (!p.getProperty('HRN_LINE_TOKEN')) return hrNotifyInfo(token);
    var hr = p.getProperty('HR_LINE_TOKEN');
    bot = hr ? hrnBot_(hr) : {};
  }
  return purLocked_(function () {
    if (newTok) p.setProperty('HRN_LINE_TOKEN', newTok); else p.deleteProperty('HRN_LINE_TOKEN');
    var c = hrnCfg_(), cleared = 0;
    if (bot.uid !== oldBot.uid && c.users.length) { cleared = c.users.length; c.users = []; hrnSave_(c); }
    p.deleteProperty('HR_NOTIFY_CODE');
    try { purLogWrite_(hrBook_(dept), 'เปลี่ยน LINE OA ที่ใช้ส่งแจ้งเตือนส่วนตัว', 'hr_settings', '', (bot.name || '-') + (newTok ? '' : ' (บอทฝ่ายบุคคล)') + (cleared ? ' · ล้างผู้รับเดิม ' + cleared + ' คน' : '')); } catch (e) {}
    var r = hrNotifyInfo(token); r.cleared = cleared; return r;
  });
}
// ทดสอบ Token ก่อนบันทึก (ไม่บันทึก ไม่ส่งข้อความ)
function hrNotifyCheckToken(token, newTok) {
  requireHr_(token);
  hrRate_('hrntok', 30, 3600);
  newTok = String(newTok || '').replace(/\s+/g, '');
  if (newTok.length < 100) return { ok: false, error: 'Token สั้นเกินไป — คัดลอก Channel access token (long-lived) ให้ครบ' };
  var bot = hrnBot_(newTok, true);
  if (!bot.uid) return { ok: false, error: 'Token ใช้ไม่ได้ (LINE ไม่รับ) — ตรวจว่าคัดลอกครบ และยังไม่ถูกออกใหม่' };
  var cur = hrnTok_() ? hrnBot_(hrnTok_()) : {};
  return { ok: true, botName: bot.name, same: bot.uid === cur.uid, quota: hrnQuota_(newTok), hook: hrnHook_(newTok) };
}
// บันทึกประเภทที่แต่ละคนรับ + เวลาส่งวันเกิด (ไม่เพิ่ม / ลบคนที่นี่)
function hrNotifySave(token, p) {
  var dept = requireHr_(token);
  p = p || {};
  return purLocked_(function () {
    var c = hrnCfg_(), map = {};
    (p.users || []).forEach(function (u) { if (u && u.id) map[u.id] = u.kinds || {}; });
    c.users.forEach(function (u) { var k = map[u.uid]; if (!k) return; HRN_KINDS_.forEach(function (x) { if (k[x.k] != null) u.kinds[x.k] = !!k[x.k]; }); });
    if (/^\d{2}$/.test(String(p.bdayHour || '')) && +p.bdayHour >= 5 && +p.bdayHour <= 20) c.bdayHour = String(p.bdayHour);
    hrnSave_(c);
    try { purLogWrite_(hrBook_(dept), 'ตั้งค่าแจ้งเตือน LINE ถึงบุคคล', 'hr_settings', '', c.users.map(function (u) { return u.name + ': ' + HRN_KINDS_.filter(function (x) { return u.kinds[x.k]; }).map(function (x) { return x.label; }).join(', '); }).join(' | ') + ' · วันเกิดส่ง ' + c.bdayHour + ':00'); } catch (e) {}
    return hrNotifyInfo(token);
  });
}
function hrNotifyRemove(token, id) {
  var dept = requireHr_(token);
  return purLocked_(function () {
    var c = hrnCfg_(), gone = c.users.filter(function (u) { return u.uid === id; })[0];
    if (!gone) return { ok: false, error: 'ไม่พบผู้รับคนนี้' };
    c.users = c.users.filter(function (u) { return u.uid !== id; });
    hrnSave_(c);
    try { purLogWrite_(hrBook_(dept), 'ลบผู้รับแจ้งเตือน LINE', 'hr_settings', '', gone.name); } catch (e) {}
    return hrNotifyInfo(token);
  });
}
// ส่งตัวอย่างให้ผู้รับคนเดียว (การ์ดลงเวลาตัวอย่าง + วันเกิดวันนี้ หรือการ์ดตัวอย่างถ้าวันนี้ไม่มีคนเกิด)
function hrNotifyTest(token, id) {
  var dept = requireHr_(token);
  hrRate_('hrntest', 20, 3600);
  // id '*' = ทดสอบทั้งหมด: ตรวจการเชื่อมต่อ OA + ส่งการ์ดตัวอย่างถึงผู้รับทุกคน (ยังไม่มีผู้รับ = ตรวจอย่างเดียว)
  var tok = hrnTok_();
  if (!tok) return { ok: false, error: 'ยังไม่ได้เลือก LINE OA ที่ใช้ส่ง' };
  var bot = hrnBot_(tok, true), all = id === '*', users = hrnCfg_().users;
  if (!bot.uid) return { ok: false, error: 'เชื่อมต่อ LINE OA ไม่ได้ — Token อาจหมดอายุหรือถูกออกใหม่ กด "เปลี่ยน LINE OA" แล้วใส่ Token ใหม่' };
  var u = all ? null : users.filter(function (x) { return x.uid === id; })[0];
  if (!all && !u) return { ok: false, error: 'ไม่พบผู้รับคนนี้' };
  var to = all ? users.map(function (x) { return x.uid; }) : [u.uid];
  var info = { botName: bot.name || '', quota: hrnQuota_(tok), hook: props_().getProperty('HRN_LINE_TOKEN') ? hrnHook_(tok) : null };
  if (!to.length) return { ok: true, sent: 0, bot: info };
  var today = purToday_(), list = hrnAddImgs_(hrnBirthdays_(dept, today));
  // การ์ดตัวอย่างใช้รูปจริงของพนักงาน 1 คนที่มีรูปในทะเบียน (ให้เห็นว่ารูปขึ้น) · ไม่มีใครมีรูป = การ์ดไม่มีรูป
  var sp = hrnSamplePerson_(), sx = sp || { fullName: 'ตัวอย่าง พนักงาน', nickname: 'ทดสอบ', position: 'พนักงาน', group: 'ออฟฟิศ', img: '' };
  var sRow = { name: sx.fullName, nick: sx.nickname, pos: [sx.position, sx.group].filter(Boolean).join(' · ') || 'พนักงาน', img: sx.img };
  var msgs = [hrnClockFlex_(sx, { kind: 'in', time: Utilities.formatDate(new Date(), PUR_TZ_, 'HH:mm'), date: today, lateMin: 0, work: true }, 35, true, { url: sx.img, src: sx.img ? 'reg' : '' })];
  msgs.push(hrnBdayFlex_(list.length ? list : [Object.assign({ age: 30 }, sRow)], today, !list.length));
  [12, 3].forEach(function (m) {
    var l = hrnAddImgs_(hrnMilestones_(dept, today, m)), st = hrnAddMon_(today, -m);
    msgs.push(hrnMsFlex_(l.length ? l : [Object.assign({ start: st, type: 'รายวัน', years: m === 12 ? 1 : 0 }, sRow)], today, m, !l.length));
  });
  msgs.push(hrnFailFlex_(sx, { kind: 'in', why: HRCF_STAGE_.line, msg: 'ปิดหน้านี้ แล้วกดเมนู "ลงเวลา" ใน LINE ใหม่' }, sx.img, true));   // 5 ข้อความ = สูงสุดต่อครั้ง
  var r = hrnPushTo_(to, msgs);
  return r.ok ? { ok: true, sent: to.length, bot: info } : { ok: false, error: r.error, bot: info };
}

// ---------- เพิ่มผู้รับจากแชท LINE (doPost ใน Api.gs เรียกเมื่อ destination = บอทที่ใช้ส่ง) ----------
function hrnLineEv_(ev) {
  var t = ev && ev.type === 'message' && ev.message && ev.message.type === 'text' ? String(ev.message.text).trim() : '';
  var src = (ev && ev.source && ev.source.type) || '', cmd = /^รับแจ้งเตือน/.test(t) ? 'register' : /^ยกเลิกรับแจ้งเตือน/.test(t) ? 'cancel' : '';
  try {
    var done = !!(t && hrnLineText_(ev, t));
    hrnLog_({ ev: 'line', type: (ev && ev.type) + '/' + src, cmd: cmd, handled: done, note: cmd && !done ? (src !== 'user' ? 'พิมพ์ในกลุ่ม — ต้องพิมพ์ในแชทส่วนตัวกับบอท' : 'รูปแบบคำสั่งไม่ตรง (รหัส 6 ตัว)') : '' });
    return done;
  } catch (e) { hrnLog_({ ev: 'line', type: (ev && ev.type) + '/' + src, cmd: cmd, handled: false, note: 'ผิดพลาด: ' + String(e && e.message || e).slice(0, 120) }); return false; }
}
function hrnLineText_(ev, text) {
  var src = ev.source || {};
  if (src.type !== 'user' || !src.userId) return false;
  var m = text.match(/^รับแจ้งเตือน\s*([A-Z0-9]{6})$/i);
  if (m) {
    hrRate_('hrnadd', 10, 3600);
    var res = purLocked_(function () {
      var c = hrnCfg_(), code = hrnCode_(), p = props_();
      if (!code.code || code.code !== m[1].toUpperCase() || Date.now() > code.exp) return { err: 'รหัสไม่ถูกต้อง หรือหมดอายุแล้ว (รหัสใช้ได้ 5 นาที) — ให้ฝ่ายบุคคลกด "ขอรหัสใหม่" แล้วพิมพ์อีกครั้ง' };
      p.deleteProperty('HR_NOTIFY_CODE');   // ใช้ครั้งเดียว
      if (c.users.some(function (u) { return u.uid === src.userId; })) return { err: 'บัญชีนี้รับแจ้งเตือนอยู่แล้ว' };
      if (c.users.length >= HRN_MAX_) return { err: 'มีผู้รับครบ ' + HRN_MAX_ + ' คนแล้ว' };
      var name = hrnProfileName_(src.userId), kinds = {};
      HRN_KINDS_.forEach(function (k) { kinds[k.k] = k.def; });
      c.users.push({ uid: src.userId, name: name, at: purNow_(), kinds: kinds });
      hrnSave_(c);
      try { purLogWrite_(hrBook_(findDept_('HR')), 'เพิ่มผู้รับแจ้งเตือน LINE', 'hr_settings', '', name); } catch (e) {}
      return { name: name };
    });
    hrnReply_(ev.replyToken, [{ type: 'text', text: res.err ? '⚠️ ' + res.err : '✅ ' + res.name + ' จะได้รับแจ้งเตือนจากฝ่ายบุคคลทางแชทนี้แล้ว\n• ' + HRN_KINDS_.filter(function (k) { return k.def; }).map(function (k) { return k.label; }).join('\n• ') + '\n(ฝ่ายบุคคลเลือกประเภทที่รับได้ในหน้าตั้งค่า · พิมพ์ "ยกเลิกรับแจ้งเตือน" เพื่อหยุดรับ)' }]);
    return true;
  }
  if (/^ยกเลิกรับแจ้งเตือน$/.test(text)) {
    var name = purLocked_(function () {
      var c = hrnCfg_(), g = c.users.filter(function (u) { return u.uid === src.userId; })[0];
      if (!g) return '';
      c.users = c.users.filter(function (u) { return u.uid !== src.userId; }); hrnSave_(c);
      try { purLogWrite_(hrBook_(findDept_('HR')), 'ผู้รับยกเลิกรับแจ้งเตือน LINE เอง', 'hr_settings', '', g.name); } catch (e) {}
      return g.name;
    });
    hrnReply_(ev.replyToken, [{ type: 'text', text: name ? '✅ หยุดส่งแจ้งเตือนให้ ' + name + ' แล้ว' : 'บัญชีนี้ไม่ได้รับแจ้งเตือนอยู่' }]);
    return true;
  }
  return false;
}

// ---------- ส่ง ----------
function hrnReply_(replyToken, messages) {
  var token = hrnTok_();
  if (!token || !replyToken) return;
  var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token }, payload: JSON.stringify({ replyToken: replyToken, messages: messages }) });
  hrnLog_({ ev: 'reply', ok: r.getResponseCode() === 200, note: r.getResponseCode() === 200 ? '' : 'LINE ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 150) });
}
function hrnPushTo_(uids, messages) {
  var token = hrnTok_();
  if (!token) return { ok: false, error: 'ยังไม่ได้เลือก LINE OA ที่ใช้ส่ง' };
  if (!uids.length) return { ok: true, n: 0 };
  var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/multicast', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token }, payload: JSON.stringify({ to: uids, messages: messages.slice(0, 5) }) });
  hrnLog_({ ev: 'push', n: uids.length, msgs: messages.length, ok: res.getResponseCode() === 200, note: res.getResponseCode() === 200 ? '' : 'LINE ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 150) });
  if (res.getResponseCode() === 200) return { ok: true, n: uids.length };
  var t = res.getContentText().slice(0, 200);
  return { ok: false, error: /monthly limit/i.test(t) ? 'โควตาข้อความ LINE ของเดือนนี้หมดแล้ว' : 'LINE ' + res.getResponseCode() + ' ' + t };
}
function hrnSend_(kind, messages) {
  try {
    var uids = hrnCfg_().users.filter(function (u) { return u.kinds[kind]; }).map(function (u) { return u.uid; });
    return uids.length ? hrnPushTo_(uids, messages) : { ok: true, n: 0 };
  } catch (e) { return { ok: false, error: String(e) }; }
}
// เรียกหลังลงเวลาสำเร็จ (HrClock.gs hrClockPunch)
// pid = รหัสรูปตอนลงเวลา (sb:… ใน Supabase) → แสดงในการ์ด · ไม่มีรูป / รูปอยู่ใน Drive = ใช้รูปจากทะเบียนพนักงานแทน (ผู้ใช้ขอ 8/12/69)
function hrnClock_(emp, res, meters, pid) {
  if (!emp || !res || !res.ok) return;
  var kind = res.kind === 'in' ? 'clockIn' : 'clockOut';
  if (!hrnWants_(kind)) return;
  var ph = { url: '', src: '' };
  try {
    if (hrcIsSb_(pid)) ph.url = hrcSbSign_([pid], HRN_IMG_SEC_)[pid] || '';
    if (ph.url) ph.src = 'punch';
    else { ph.url = hrnEmpPhotos_([emp.id])[emp.id] || ''; if (ph.url) ph.src = 'reg'; }
  } catch (e) {}
  return hrnSend_(kind, [hrnClockFlex_(emp, res, meters, false, ph)]);
}
// ---------- การ์ดลงเวลาส่งแยกจากการลงเวลา (ผู้ใช้ขอ 11/12/69) ----------
// เดิมส่งการ์ด LINE ก่อนตอบมือถือ → LINE / รูปช้า มือถือรอ 100+ วินาทีจนขึ้น "เชื่อมต่อไม่ได้" ทั้งที่บันทึกแล้ว (วิสูตร / พรชัย 11/12/69)
// ตอนนี้: ลงเวลาเสร็จ = ตอบมือถือทันที + เก็บงานส่งการ์ดไว้ (HRNQ_<k>) → มือถือเรียก hrClockNotify(k) แยก (ไม่รอผล)
// ส่งครั้งเดียวเสมอ (ใครหยิบงานออกจาก cache ได้ก่อนเป็นคนส่ง ใต้ user lock) · มือถือไม่เรียกภายใน 60 วินาที = ระบบส่งเองตอนมีคนเปิดหน้าลงเวลา / HR เปิดหน้าลงเวลา
var HRNQ_WAIT_ = 15000;   // 12/12/69: 60 → 15 วินาที + ส่งจากทุกคำสั่งของระบบ (doPost) — การ์ดเข้างาน 06:51 ค้างถึง 08:52 เพราะสัญญาณจากมือถือไม่มาถึง
// post = งานหลังลงเวลาที่มือถือไม่ต้องรอ { log: ประวัติการใช้งาน, push: แจ้ง Supabase + ลบรูปออกงานเก่า } (18/12/69) — มีงานนี้ = เก็บเสมอแม้ไม่มีใครรับการ์ด
function hrnQueue_(emp, res, meters, pid, post) {
  if (!emp || !res || !res.ok) return '';
  var card = hrnWants_(res.kind === 'in' ? 'clockIn' : 'clockOut');
  if (!card && !post) return '';
  var k = Utilities.getUuid().replace(/-/g, '').toLowerCase(), now = Date.now();
  var slim = { ok: true, kind: res.kind, time: res.time, date: res.date, work: res.work, lateMin: res.lateMin, earlyMin: res.earlyMin, dist: res.dist, score: res.score };
  CacheService.getScriptCache().put('HRNQ_' + k, JSON.stringify({ emp: emp, res: slim, m: meters, pid: pid || '', at: now, card: card ? 1 : 0, post: post || null }), 21600);
  hrnqLocked_(function (C, L) { L.push({ k: k, at: now }); return true; });
  return k;
}
// ทำงานกับรายการที่รอส่งใต้ user lock (แยกจาก script lock ที่ใช้ลงเวลา — ไม่ทำให้คนที่กำลังลงเวลาต้องรอ)
function hrnqLocked_(fn) {
  var lk = LockService.getUserLock(), got = false;
  try { got = lk.tryLock(4000); } catch (e) {}
  try {
    var C = CacheService.getScriptCache(), L = [];
    try { L = JSON.parse(C.get('HRNQ_L') || '[]') || []; } catch (e) { L = []; }
    var out = fn(C, L);
    if (out !== false) C.put('HRNQ_L', JSON.stringify(L.slice(-100)), 21600);
    return out;
  } finally { if (got) try { lk.releaseLock(); } catch (e) {} }
}
function hrnqTake_(C, L, k) {
  for (var i = L.length - 1; i >= 0; i--) if (L[i].k === k) L.splice(i, 1);
  var v = C.get('HRNQ_' + k);
  if (!v) return null;
  C.remove('HRNQ_' + k);
  try { return JSON.parse(v); } catch (e) { return null; }
}
// via = 'phone' (มือถือสั่ง) / 'auto' (ระบบส่งเอง) · ส่งหลังลงเวลาเกิน 30 วินาที = จดในประวัติการใช้งานลงเวลา (ไว้ตรวจว่าช้าเพราะอะไร, 12/12/69)
function hrnqPost_(post) {
  if (!post) return;
  var p = post.push;
  if (p && p.uid) try { hrcePushRec_(p.uid, p.date, p.rec, p.work, p.hx); } catch (e) {}   // หน้าลงเวลาบน Supabase เห็นเวลาใหม่
  if (p && p.oldOut) try { hrcTrashPhoto_(p.oldOut); } catch (e) {}   // สแกนออกงานใหม่ = รูปเก่าไม่ใช้แล้ว
  if (post.log) hrcLog_(post.log);
  if (p && p.kit && p.uid) try { hrcKitOnce_(p.uid); } catch (e) {}   // ครั้งต่อไปลงเวลาบน Supabase ได้เลย (HrClockSync.gs)
}
function hrnqSend_(q, via) {
  if (!q) return;
  try { hrnqPost_(q.post); } catch (e) {}
  if (q.card === 0) return;   // ไม่มีใครรับการ์ดลงเวลา (งานนี้มีแค่จดประวัติ / แจ้ง Supabase)
  var r = null; try { r = hrnClock_(q.emp, q.res, q.m, q.pid); } catch (e) { r = { ok: false, error: String(e) }; }
  try {
    var sec = Math.round((Date.now() - Number(q.at || Date.now())) / 1000);
    if (sec > 30 || (r && r.ok === false)) hrcLog_({ emp: q.emp, action: 'ส่งการ์ด LINE ' + (q.res && q.res.kind === 'in' ? 'เข้างาน' : 'ออกงาน'), ok: r && r.ok === false ? false : null,
      detail: [(q.res && q.res.time ? 'ลงเวลา ' + q.res.time + ' น.' : ''), 'ส่งหลังบันทึก ' + sec + ' วินาที', via === 'phone' ? 'มือถือสั่งส่ง' : 'ระบบส่งเอง', r && r.ok === false ? 'ส่งไม่สำเร็จ: ' + String(r.error || '').slice(0, 120) : ''].filter(String).join(' · ') });
  } catch (e) {}
}
// ตัวตั้งเวลา (เจ้าของเพิ่มเองในหน้าแก้โค้ด: Triggers → hrNotifyTick → ทุก 1 นาที) — ส่งการ์ดที่ค้างแม้ไม่มีใครใช้ระบบเลย
function hrNotifyTick() { hrnqFlush_(); try { hrcSync_(); } catch (e) {} try { hrcWarm_(); } catch (e) {} }   // + การลงเวลาบน Supabase ที่ยังไม่ได้คัดลอกลงชีต (HrClockSync.gs)
// งานที่มือถือไม่ได้สั่งส่งภายใน 60 วินาที (ปิดหน้า / เน็ตหลุด / ตรวจพบว่าบันทึกแล้วจากการถามซ้ำ) → ส่งเอง
function hrnqFlush_(wait) {
  try {
    var C = CacheService.getScriptCache(), raw = C.get('HRNQ_L'), cut = Date.now() - (wait == null ? HRNQ_WAIT_ : wait);
    if (!raw || raw === '[]') return;
    var L0 = []; try { L0 = JSON.parse(raw) || []; } catch (e) { return; }
    if (!L0.some(function (x) { return x.at <= cut; })) return;
    var qs = hrnqLocked_(function (C2, L) {
      return L.filter(function (x) { return x.at <= cut; }).map(function (x) { return x.k; }).map(function (k) { return hrnqTake_(C2, L, k); });
    }) || [];
    qs.forEach(function (q) { hrnqSend_(q, 'auto'); });
  } catch (e) {}
}
// มือถือเรียกหลังลงเวลาสำเร็จ (ไม่รอผล) — k = รหัสงานที่ได้จาก hrClockPunch เท่านั้น (สุ่ม 32 ตัว เดาไม่ได้ · ใช้ได้ครั้งเดียว)
function hrClockNotify(k) {
  k = String(k || '');
  if (k === '*') { try { hrcSync_(3000); } catch (e) {} hrnqFlush_(0); return { ok: true }; }   // ตรวจพบว่าบันทึกแล้ว (อาจบันทึกผ่าน Supabase) → คัดลอกลงชีตด้วย
  if (k === 'sync') { var sy = null; try { sy = hrcSync_(); } catch (e) {} hrnqFlush_(); return { ok: true, n: sy && sy.n }; }   // ลงเวลาผ่าน Supabase แล้ว → คัดลอกลงชีตทันที (HrClockSync.gs)   // มือถือตรวจพบว่าบันทึกแล้ว (ไม่ได้รหัสงาน) → ส่งที่ค้างทั้งหมด
  if (!/^[0-9a-f]{32}$/.test(k)) return { ok: false };
  var q = hrnqLocked_(function (C, L) { return hrnqTake_(C, L, k); });
  hrnqSend_(q, 'phone');
  hrnqFlush_();
  return { ok: true, sent: !!q };
}
// คำขอลาใหม่จากแบบฟอร์ม (HrPublic.gs hrFormSubmit)
function hrnLeave_(rec, emp) {
  if (!rec || !emp || !hrnWants_('leave')) return;
  var img = ''; try { img = hrnEmpPhotos_([emp.id])[emp.id] || ''; } catch (e) {}
  hrnSend_('leave', [hrnLeaveFlex_(rec, emp, img)]);
}
function hrnWants_(kind) { try { return hrnCfg_().users.some(function (u) { return u.kinds[kind]; }); } catch (e) { return false; } }
// ---------- รูปในการ์ด (ผู้ใช้ขอ 8/12/69: ลงเวลา = รูปตอนลงเวลา · อื่น ๆ = รูปพนักงานในทะเบียน) ----------
// LINE แสดงรูปจากลิงก์ https เท่านั้น: รูปลงเวลา (sb:…) ขอลิงก์ชั่วคราว · รูปทะเบียน (รูปย่อในชีต) อัปโหลดขึ้น bucket ส่วนตัวเดียวกัน
// เป็น emp/<รหัส>_<hash>.jpg ครั้งเดียว (รูปเปลี่ยน = ไฟล์ใหม่) แล้วขอลิงก์ชั่วคราว 30 วัน · ไม่ได้เชื่อม Supabase / ไม่มีรูป = การ์ดแบบเดิม
var HRN_IMG_SEC_ = 30 * 86400;
function hrnThumbs_(ids) {
  var C = CacheService.getScriptCache(), ver = hrcVer_('HRC_VER'), out = {}, miss = [];
  ids.forEach(function (id) { var h = C.get('HRCPH_' + id + '_' + ver); if (h == null) miss.push(id); else if (h !== '-') out[id] = h; });
  if (miss.length) {
    var all = hrPeople_(hrcBook_().ss);   // รูปย่ออยู่ในชีตเท่านั้น (ฐานข้อมูลสำเนาไม่มีรูป)
    miss.forEach(function (id) {
      var e = all.filter(function (x) { return x.id === id; })[0], t = e && /^data:image\//.test(String(e.photoThumb)) ? String(e.photoThumb) : '';
      if (t) out[id] = t;
      try { C.put('HRCPH_' + id + '_' + ver, t || '-', 21600); } catch (x) {}
    });
  }
  return out;
}
function hrnEmpPhotos_(ids) {
  var out = {}, cfg = hrcSbCfg_();
  ids = (ids || []).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  if (!cfg || !ids.length) return out;
  try {
    var th = hrnThumbs_(ids), C = CacheService.getScriptCache(), paths = {}, up = [];
    Object.keys(th).forEach(function (id) {
      var m = String(th[id]).match(/^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/); if (!m) return;
      var hash = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, m[1]).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('').slice(0, 12);
      var p = 'emp/' + String(id).replace(/[^A-Za-z0-9_\-]/g, '') + '_' + hash + '.jpg';
      paths[id] = p;
      if (!C.get('HRNUP_' + p)) up.push({ id: id, p: p, b: m[1] });
    });
    if (up.length) {
      var h = deptDbHeaders_(cfg.key); h['x-upsert'] = 'true';
      var req = up.map(function (x) { return { url: hrcSbUrl_(cfg, x.p), method: 'post', contentType: 'image/jpeg', payload: Utilities.base64Decode(x.b), headers: h, muteHttpExceptions: true }; });
      var rs = UrlFetchApp.fetchAll(req);
      if (rs.some(function (r) { return r.getResponseCode() >= 300 && /bucket/i.test(r.getContentText()); })) { hrcSbBucket_(cfg); rs = UrlFetchApp.fetchAll(req); }
      rs.forEach(function (r, i) { if (r.getResponseCode() < 300) { try { C.put('HRNUP_' + up[i].p, '1', 21600); } catch (x) {} } else delete paths[up[i].id]; });
    }
    var ks = Object.keys(paths), sg = hrcSbSign_(ks.map(function (id) { return 'sb:' + paths[id]; }), HRN_IMG_SEC_);
    ks.forEach(function (id) { var u = sg['sb:' + paths[id]]; if (u) out[id] = u; });
  } catch (e) { Logger.log('hrnEmpPhotos_ ' + e); }
  return out;
}
function hrnAddImgs_(list) {
  if (!list.length) return list;
  var ph = hrnEmpPhotos_(list.map(function (p) { return p.id; }));
  list.forEach(function (p) { p.img = ph[p.id] || ''; });
  return list;
}
// คนตัวอย่างสำหรับปุ่มทดสอบ: พนักงานที่ทำงานอยู่และมีรูปในทะเบียน (ให้เห็นการ์ดพร้อมรูปจริง)
function hrnSamplePerson_() {
  try {
    var e = hrPeople_(hrcBook_().ss).filter(function (x) { return hrActive_(x) && /^data:image\/jpeg;/.test(String(x.photoThumb)); })[0];
    if (!e) return null;
    var url = hrnEmpPhotos_([e.id])[e.id];
    return url ? { id: e.id, fullName: e.fullName || '', nickname: e.nickname || '', position: e.position || '', group: e.group || '', img: url } : null;
  } catch (x) { return null; }
}
// รูปวงกลมในรายชื่อ + ป้ายไอคอนมุมขวาล่าง · ไม่มีรูป = วงกลมไอคอนแบบเดิม
function hrnAvatar_(img, ic) {
  if (!img) return { type: 'box', layout: 'vertical', width: '44px', height: '44px', flex: 0, cornerRadius: '22px', background: HRN_GRAD_, justifyContent: 'center', alignItems: 'center', contents: [hrnT_(ic, { size: 'lg', align: 'center' })] };
  return { type: 'box', layout: 'vertical', width: '52px', height: '52px', flex: 0, contents: [
    { type: 'box', layout: 'vertical', width: '52px', height: '52px', cornerRadius: '26px', borderWidth: '2px', borderColor: '#7DD3FC', contents: [{ type: 'image', url: img, size: 'full', aspectMode: 'cover', aspectRatio: '1:1' }] },
    { type: 'box', layout: 'vertical', position: 'absolute', offsetBottom: '0px', offsetEnd: '0px', width: '22px', height: '22px', cornerRadius: '11px', backgroundColor: '#FFFFFF', borderWidth: '1px', borderColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center',
      contents: [hrnT_(ic, { size: 'xxs', align: 'center' })] }] };
}
// วันเกิด: เรียกจาก doPost ทุกครั้ง (ถูกมาก: อ่าน cache อย่างเดียว) → ส่งวันละครั้งหลังเวลาที่ตั้ง
function hrnTick_() {
  try {
    var now = new Date(), today = Utilities.formatDate(now, PUR_TZ_, 'yyyy-MM-dd'), cache = CacheService.getScriptCache(), ck = 'HRN_BD_' + today;
    if (cache.get(ck) || cache.get('HRN_BD_CHK')) return;
    cache.put('HRN_BD_CHK', '1', 120);   // ยังไม่ถึงเวลา / ไม่มีผู้รับ → ตรวจใหม่ทุก 2 นาที (ไม่อ่านค่าทุกคำสั่ง)
    var c = hrnCfg_(), p = props_();
    if (p.getProperty('HRN_BDAY_LAST') === today) { cache.put(ck, '1', 21600); return; }
    if (!c.users.some(function (u) { return u.kinds.birthday || u.kinds.year1 || u.kinds.prob; })) return;
    if (Utilities.formatDate(now, PUR_TZ_, 'HH') < c.bdayHour) return;
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(200)) return;
    try {
      if (p.getProperty('HRN_BDAY_LAST') === today) return;
      p.setProperty('HRN_BDAY_LAST', today);   // จดก่อนส่ง — ส่งไม่สำเร็จก็ไม่ส่งซ้ำทั้งวัน (กันส่งรัว)
    } finally { lock.releaseLock(); }
    cache.put(ck, '1', 21600);
    var dept = findDept_('HR'), list = hrnBirthdays_(dept, today);
    // อายุงานครบ 1 ปี / ครบโปรเบชั่น 3 เดือน วันนี้ (ผู้ใช้ขอ 8/12/69)
    var y1 = hrnMilestones_(dept, today, 12), pb = hrnMilestones_(dept, today, 3);
    hrnAddImgs_(list.concat(y1, pb));   // รูปพนักงานจากทะเบียน (ขอทีเดียวทุกคน)
    if (list.length) hrnSend_('birthday', [hrnBdayFlex_(list, today)]);
    if (y1.length) hrnSend_('year1', [hrnMsFlex_(y1, today, 12)]);
    if (pb.length) hrnSend_('prob', [hrnMsFlex_(pb, today, 3)]);
  } catch (e) { Logger.log('hrnTick_ ' + e); }
}
// วันเริ่มงาน + n เดือน (วันเกินสิ้นเดือน = วันสุดท้ายของเดือน) = วันนี้
function hrnAddMon_(iso, n) {
  var y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + n, d = +iso.slice(8, 10);
  y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  var last = new Date(y, m + 1, 0).getDate(), pad = function (x) { return ('0' + x).slice(-2); };
  return y + '-' + pad(m + 1) + '-' + pad(Math.min(d, last));
}
function hrnMilestones_(dept, today, months) {
  var ss = hrReadBook_(dept);
  // months 12 = ครบรอบทุกปี (1, 2, 3… ปี — ผู้ใช้ขอ 8/12/69 "อายุงานเกินปี") · 3 = ครบโปรเบชั่นครั้งเดียว
  var yrs = function (st) { var k = +today.slice(0, 4) - +st.slice(0, 4); return months === 12 && k >= 1 && hrnAddMon_(st, 12 * k) === today ? k : 0; };
  return purRead_(ss, 'hr_emps').filter(function (e) { var st = String(e.startDate || '').slice(0, 10); return hrActive_(e) && /^\d{4}-\d{2}-\d{2}$/.test(st) && (months === 12 ? yrs(st) > 0 : hrnAddMon_(st, months) === today); })
    .map(function (e) { var st = String(e.startDate).slice(0, 10); return { id: e.id, name: e.fullName || '', nick: e.nickname || '', pos: [e.position, e.group].filter(Boolean).join(' · '), start: st, type: e.empType || '', years: months === 12 ? yrs(st) : 0 }; })
    .sort(function (a, b) { return a.name.localeCompare(b.name); });
}
function hrnMsFlex_(list, today, months, sample) {
  var one = months === 12, rows = [];
  list.slice(0, 15).forEach(function (p, i) {
    if (i) rows.push({ type: 'separator', margin: 'md', color: '#E2E8F0' });
    rows.push({ type: 'box', layout: 'horizontal', spacing: 'md', margin: i ? 'md' : 'none', alignItems: 'center', contents: [
      hrnAvatar_(p.img, one ? '🏅' : '✅'),
      { type: 'box', layout: 'vertical', flex: 1, contents: [
        hrnT_(p.name + (p.nick ? ' (' + p.nick + ')' : ''), { size: 'md', weight: 'bold', color: '#0F172A' }),
        hrnT_((p.pos || 'พนักงาน') + (p.type ? ' · ' + p.type : ''), { size: 'xs', color: '#64748B' }),
        hrnT_('เริ่มงาน ' + hrThDate_(p.start), { size: 'xs', color: '#0369A1', weight: 'bold' })] },
      one && p.years ? { type: 'box', layout: 'vertical', flex: 0, backgroundColor: '#DCFCE7', cornerRadius: '12px', paddingStart: '10px', paddingEnd: '10px', paddingTop: '4px', paddingBottom: '4px',
        contents: [hrnT_('ครบ ' + p.years + ' ปี', { size: 'xs', weight: 'bold', color: '#15803D', wrap: false })] } : { type: 'filler' }] });
  });
  if (list.length > 15) rows.push(hrnT_('และอีก ' + (list.length - 15) + ' คน', { size: 'xs', color: '#64748B', margin: 'md' }));
  var note = one ? '🎉 ร่วมแสดงความยินดีครบรอบการทำงาน' : '📋 อย่าลืมประเมินผลการทดลองงาน';
  var body = rows.concat([{ type: 'box', layout: 'vertical', margin: 'lg', paddingAll: '12px', cornerRadius: '12px', backgroundColor: one ? '#F0FDF4' : '#F0F9FF', contents: [hrnT_(note, { size: 'sm', color: one ? '#15803D' : '#0369A1', align: 'center', weight: 'bold' })] }]);
  if (sample) body.push(hrnT_('* วันนี้ไม่มีพนักงาน' + (one ? 'ครบรอบอายุงาน' : 'ครบโปรเบชั่น') + ' — นี่คือการ์ดตัวอย่าง', { size: 'xxs', color: '#94A3B8', margin: 'md' }));
  var what = one ? 'ครบรอบอายุงาน' : 'ครบโปรเบชั่น 3 เดือน';
  return { type: 'flex', altText: (one ? '🏅 ' : '✅ ') + 'พนักงาน' + what + 'วันนี้ (' + hrThDate_(today) + '): ' + list.map(function (p) { return p.nick || p.name; }).join(', '),
    contents: { type: 'bubble', size: 'mega', header: hrnHead_((one ? '🏅 ' : '✅ ') + what, (one ? 'ครบรอบการทำงาน ' : 'ครบทดลองงาน ') + list.length + ' คน', 'วันนี้ ' + hrThDate_(today)),
      body: { type: 'box', layout: 'vertical', paddingAll: '18px', contents: body } } };
}
function hrnBirthdays_(dept, today) {
  var ss = hrReadBook_(dept), md = today.slice(5);
  return purRead_(ss, 'hr_emps').filter(function (e) { return hrActive_(e) && e.birthDate && String(e.birthDate).slice(5, 10) === md; })
    .map(function (e) { var y = +String(e.birthDate).slice(0, 4); return { id: e.id, name: e.fullName || '', nick: e.nickname || '', pos: [e.position, e.group].filter(Boolean).join(' · '), age: y > 1900 ? +today.slice(0, 4) - y : null }; })
    .sort(function (a, b) { return a.name.localeCompare(b.name); });
}

// ---------- การ์ด (Flex) สีฟ้า → เขียว ไล่เฉด ----------
function hrnT_(t, o) { var x = { type: 'text', text: String(t == null || t === '' ? '-' : t), wrap: true }; Object.keys(o || {}).forEach(function (k) { x[k] = o[k]; }); return x; }
function hrnHead_(pill, title, sub, img) {
  var c = [{ type: 'box', layout: 'horizontal', contents: [{ type: 'box', layout: 'vertical', flex: 0, backgroundColor: '#FFFFFF', cornerRadius: '20px', paddingStart: '12px', paddingEnd: '12px', paddingTop: '4px', paddingBottom: '4px',
    contents: [hrnT_(pill, { size: 'xs', weight: 'bold', color: '#0369A1', wrap: false })] }] },
    hrnT_(title, { size: 'xl', weight: 'bold', color: '#FFFFFF', margin: 'md' })];
  if (sub) c.push(hrnT_(sub, { size: 'sm', color: '#ECFEFF', margin: 'xs' }));
  if (img) return { type: 'box', layout: 'horizontal', spacing: 'md', paddingAll: '18px', background: HRN_GRAD_, alignItems: 'center', contents: [
    { type: 'box', layout: 'vertical', flex: 1, contents: c },
    { type: 'box', layout: 'vertical', width: '64px', height: '80px', flex: 0, cornerRadius: '12px', borderWidth: '2px', borderColor: '#FFFFFF', contents: [{ type: 'image', url: img, size: 'full', aspectMode: 'cover', aspectRatio: '4:5' }] }] };
  return { type: 'box', layout: 'vertical', paddingAll: '18px', background: HRN_GRAD_, contents: c };
}
function hrnRow_(ic, label, val, color) {
  return { type: 'box', layout: 'horizontal', spacing: 'md', alignItems: 'center', contents: [
    { type: 'box', layout: 'vertical', width: '34px', height: '34px', flex: 0, cornerRadius: '10px', backgroundColor: '#E0F7FA', justifyContent: 'center', alignItems: 'center', contents: [hrnT_(ic, { size: 'md', align: 'center' })] },
    { type: 'box', layout: 'vertical', flex: 1, contents: [hrnT_(label, { size: 'xs', color: '#64748B' }), hrnT_(val, { size: 'md', weight: 'bold', color: color || '#0F172A' })] }] };
}
// ⚡ (9/12/69) ชื่อบนหัวการ์ดลงเวลา: บรรทัด 1 = ชื่อ · บรรทัด 2 = นามสกุล (+ ชื่อเล่น ถ้าพอ) · ชื่อเล่นยาวไป = บรรทัด 3
function hrnNameLines_(full, nick) {
  var w = String(full || '').trim().split(/\s+/).filter(Boolean), len = function (t) { return String(t).replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length; };
  var nk = nick ? '(' + nick + ')' : '';
  if (w.length < 2) return [w.join(' '), nk].filter(Boolean).join(nk && len(w.join(' ') + nk) > 17 ? '\n' : ' ');
  var first = w.slice(0, -1).join(' '), last = w[w.length - 1];
  return first + '\n' + last + (nk ? (len(last + ' ' + nk) <= 17 ? ' ' : '\n') + nk : '');
}
function hrnClockFlex_(emp, res, meters, sample, ph) {
  var isIn = res.kind === 'in', name = hrnNameLines_(emp.fullName, emp.nickname);
  var tag = '';
  if (isIn && res.lateMin) tag = 'สาย ' + res.lateMin + ' นาที';
  else if (!isIn && res.earlyMin) tag = 'ออกก่อน ' + res.earlyMin + ' นาที';
  var body = [
    { type: 'box', layout: 'horizontal', alignItems: 'flex-end', contents: [
      hrnT_(res.time, { size: 'xxl', color: isIn ? '#0284C7' : '#16A34A', flex: 0, wrap: false }),
      hrnT_('น.', { size: 'sm', color: '#64748B', margin: 'sm', flex: 0 }),
      tag ? hrnT_(tag, { size: 'xs', weight: 'bold', color: '#DC2626', align: 'end', flex: 1 }) : { type: 'filler' }] },
    { type: 'separator', margin: 'lg', color: '#E2E8F0' },
    { type: 'box', layout: 'vertical', spacing: 'md', margin: 'lg', contents: [
      hrnRow_('📅', 'วันที่', hrThDate_(res.date) + (res.work === false ? ' · วันหยุด' : '')),
      hrnRow_('📍', 'ห่างจากจุดลงเวลา', meters == null ? '-' : Number(meters).toLocaleString('en-US') + ' ม.', '#0369A1')] }];
  if (sample) body.push(hrnT_('* ข้อความตัวอย่าง (ทดสอบการแจ้งเตือน)', { size: 'xxs', color: '#94A3B8', margin: 'lg' }));
  // รูปตอนลงเวลาเต็มกรอบ (cover 3:4) + ป้ายบอกว่าเป็นรูปอะไร · แตะ = เปิดรูปใหญ่
  var hero;
  if (ph && ph.url) hero = { type: 'box', layout: 'vertical', paddingAll: '0px', action: { type: 'uri', label: 'ดูรูป', uri: ph.url }, contents: [
    { type: 'image', url: ph.url, size: 'full', aspectRatio: '3:4', aspectMode: 'cover', backgroundColor: '#0F172A' },
    { type: 'box', layout: 'vertical', position: 'absolute', offsetBottom: '10px', offsetStart: '10px', backgroundColor: '#0F172ACC', cornerRadius: '12px', paddingStart: '10px', paddingEnd: '10px', paddingTop: '4px', paddingBottom: '4px',
      contents: [hrnT_(ph.src === 'punch' ? '📷 รูปตอนลงเวลา ' + res.time + ' น.' : '🪪 รูปจากทะเบียน (ไม่มีรูปตอนลงเวลา)', { size: 'xxs', color: '#FFFFFF', wrap: false })] }] };
  var bub = { type: 'bubble', size: 'mega', header: hrnHead_(isIn ? '🟢 ลงเวลาเข้างาน' : '🔵 ลงเวลาออกงาน', name, [emp.position, emp.group].filter(Boolean).join(' · ')),
    body: { type: 'box', layout: 'vertical', paddingAll: '18px', contents: body }, styles: { header: { separator: false } } };
  if (hero) bub.hero = hero;
  return { type: 'flex', altText: (isIn ? '🟢 เข้างาน' : '🔵 ออกงาน') + ' · ' + (emp.nickname || emp.fullName) + ' ' + res.time + ' น.' + (meters == null ? '' : ' · ห่าง ' + meters + ' ม.'), contents: bub };
}
function hrnBdayFlex_(list, today, sample) {
  var rows = [];
  list.slice(0, 15).forEach(function (p, i) {
    if (i) rows.push({ type: 'separator', margin: 'md', color: '#E2E8F0' });
    rows.push({ type: 'box', layout: 'horizontal', spacing: 'md', margin: i ? 'md' : 'none', alignItems: 'center', contents: [
      hrnAvatar_(p.img, '🎂'),
      { type: 'box', layout: 'vertical', flex: 1, contents: [
        hrnT_(p.name + (p.nick ? ' (' + p.nick + ')' : ''), { size: 'md', weight: 'bold', color: '#0F172A' }),
        hrnT_(p.pos || 'พนักงาน', { size: 'xs', color: '#64748B' })] },
      p.age ? { type: 'box', layout: 'vertical', flex: 0, backgroundColor: '#DCFCE7', cornerRadius: '12px', paddingStart: '10px', paddingEnd: '10px', paddingTop: '4px', paddingBottom: '4px',
        contents: [hrnT_('ครบ ' + p.age + ' ปี', { size: 'xs', weight: 'bold', color: '#15803D', wrap: false })] } : { type: 'filler' }] });
  });
  if (list.length > 15) rows.push(hrnT_('และอีก ' + (list.length - 15) + ' คน', { size: 'xs', color: '#64748B', margin: 'md' }));
  var body = rows.concat([{ type: 'box', layout: 'vertical', margin: 'lg', paddingAll: '12px', cornerRadius: '12px', backgroundColor: '#F0FDF4', contents: [hrnT_('🎉 อย่าลืมอวยพรวันเกิดกันนะคะ', { size: 'sm', color: '#15803D', align: 'center', weight: 'bold' })] }]);
  if (sample) body.push(hrnT_('* วันนี้ไม่มีพนักงานเกิด — นี่คือการ์ดตัวอย่าง', { size: 'xxs', color: '#94A3B8', margin: 'md' }));
  return { type: 'flex', altText: '🎂 วันเกิดพนักงานวันนี้ (' + hrThDate_(today) + '): ' + list.map(function (p) { return p.nick || p.name; }).join(', '),
    contents: { type: 'bubble', size: 'mega', header: hrnHead_('🎂 วันเกิดพนักงาน', 'สุขสันต์วันเกิด ' + list.length + ' คน', 'วันนี้ ' + hrThDate_(today)),
      body: { type: 'box', layout: 'vertical', paddingAll: '18px', contents: body } } };
}
// สแกนหน้าไม่ผ่าน (HrClockFail.gs, ผู้ใช้ขอ 10/12/69) · f = { kind, why, msg, hint, how }
function hrnFailFlex_(emp, f, img, sample) {
  var now = Utilities.formatDate(new Date(), PUR_TZ_, 'HH:mm'), act = f.kind === 'in' ? 'ลงเวลาเข้างาน' : f.kind === 'out' ? 'ลงเวลาออกงาน' : 'ลงเวลา';
  var rows = [
    { type: 'box', layout: 'vertical', paddingAll: '12px', cornerRadius: '12px', backgroundColor: '#FEF2F2', borderWidth: '1px', borderColor: '#FECACA', contents: [
      hrnT_('สาเหตุ', { size: 'xs', color: '#991B1B' }),
      hrnT_(f.why, { size: 'md', weight: 'bold', color: '#B91C1C' })].concat(f.msg && f.msg !== f.why ? [hrnT_(f.msg, { size: 'sm', color: '#7F1D1D', margin: 'xs' })] : []) },
    hrnRow_('🕒', 'เวลาที่พยายาม' + act, now + ' น. · ' + hrThDate_(purToday_()))];
  if (f.hint) rows.push(hrnRow_('📷', 'สถานะกล้องล่าสุด', f.hint));
  if (f.how === 'device') rows.push(hrnT_('⚠ ยืนยันตัวตนไม่ได้ — ชื่อนี้มาจากข้อมูลที่จำไว้ในมือถือ', { size: 'xs', color: '#B45309' }));
  rows.push({ type: 'box', layout: 'vertical', paddingAll: '12px', cornerRadius: '12px', backgroundColor: '#F0F9FF', contents: [
    hrnT_('ถ้าลงเวลาเองไม่ได้ ฝ่ายบุคคลบันทึกเวลาให้ได้ที่หน้า "ลงเวลาเข้า-ออก"', { size: 'xs', color: '#0369A1' })] });
  if (sample) rows.push(hrnT_('* ข้อความตัวอย่าง (ทดสอบการแจ้งเตือน)', { size: 'xxs', color: '#94A3B8' }));
  return { type: 'flex', altText: '⚠️ มีปัญหาตอนลงเวลา · ' + (emp.nickname || emp.fullName) + ' ' + now + ' น. · ' + f.why,
    contents: { type: 'bubble', size: 'mega', header: hrnHead_('⚠️ มีปัญหาตอนลงเวลา', hrnNameLines_(emp.fullName, emp.nickname), [emp.position, emp.group].filter(Boolean).join(' · '), img),
      body: { type: 'box', layout: 'vertical', paddingAll: '18px', spacing: 'md', contents: rows } } };
}
function hrnLeaveFlex_(rec, emp, img) {
  var dates = hrThDate_(rec.dateFrom) + (rec.dateTo && rec.dateTo !== rec.dateFrom ? ' – ' + hrThDate_(rec.dateTo) : '');
  var amt = Number(rec.minutes) ? hrHoursTxt_(Number(rec.minutes)) : (rec.days + ' วัน');
  return { type: 'flex', altText: '📝 คำขอลาใหม่ · ' + (emp.nickname || emp.fullName) + ' · ' + (HR_LEAVE_TYPES_[rec.type] || '') + ' ' + dates,
    contents: { type: 'bubble', size: 'mega', header: hrnHead_('📝 คำขอลาใหม่', (emp.fullName || '') + (emp.nickname ? ' (' + emp.nickname + ')' : ''), [emp.position, emp.group].filter(Boolean).join(' · '), img),
      body: { type: 'box', layout: 'vertical', paddingAll: '18px', spacing: 'md', contents: [
        hrnRow_('🗂', 'ประเภทการลา', HR_LEAVE_TYPES_[rec.type] || rec.type, '#0369A1'),
        hrnRow_('📅', 'วันที่ลา', dates + ' · ' + amt),
        hrnRow_('💬', 'เหตุผล', rec.reason || '-')] } } };
}

// ---------- ข้อมูลบอท / โควตา ----------
function hrnBot_(tok, fresh) {
  var ck = 'hrn_bot2_' + lineTokKey_(tok), c = CacheService.getScriptCache(), v = fresh ? null : c.get(ck);
  if (v) try { return JSON.parse(v); } catch (e) {}
  try {
    var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/info', { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return {};
    var j = JSON.parse(r.getContentText()), o = { name: j.displayName || '', basicId: j.basicId || '', uid: j.userId || '' };
    c.put(ck, JSON.stringify(o), 21600);
    return o;
  } catch (e) { return {}; }
}
function hrnQuota_(tok) {
  try {
    var h = { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true };
    var rs = UrlFetchApp.fetchAll([Object.assign({ url: 'https://api.line.me/v2/bot/message/quota' }, h), Object.assign({ url: 'https://api.line.me/v2/bot/message/quota/consumption' }, h)]);
    if (rs[0].getResponseCode() !== 200 || rs[1].getResponseCode() !== 200) return null;
    var q = JSON.parse(rs[0].getContentText()), u = JSON.parse(rs[1].getContentText());
    return { limit: q.type === 'limited' ? q.value : null, used: u.totalUsage || 0 };
  } catch (e) { return null; }
}
function hrnProfileName_(uid) {
  try {
    var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/profile/' + encodeURIComponent(uid), { headers: { Authorization: 'Bearer ' + hrnTok_() }, muteHttpExceptions: true });
    if (r.getResponseCode() === 200) return JSON.parse(r.getContentText()).displayName || 'LINE';
  } catch (e) {}
  return 'LINE';
}
