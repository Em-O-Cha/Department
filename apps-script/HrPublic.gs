// ==================== ฝ่ายบุคคล: แบบฟอร์มขอลาของพนักงาน (ไม่ต้องเข้าระบบ) + แจ้ง LINE กลุ่ม HR ====================
//
// หน้าแบบฟอร์ม: https://em-o-cha.github.io/Department/leave.html?k=<รหัสแบบฟอร์ม> (repo Department, ไฟล์ leave.html)
//   รหัสแบบฟอร์ม (HR_FORM_KEY) อยู่ใน QR ที่ติดในบริษัท — ไม่มีรหัส = เปิดรายชื่อไม่ได้ · ฝ่ายบุคคลออกรหัสใหม่ได้ (ลิงก์เดิมใช้ไม่ได้ทันที)
//   คำขอที่ส่งมา = การลาสถานะ "รออนุมัติ" ช่องทาง "แบบฟอร์มพนักงาน" → ฝ่ายบุคคลอนุมัติในระบบ หรือกดปุ่มในการ์ด LINE กลุ่ม
// LINE: ใช้ LINE OA (Messaging API) ของฝ่ายบุคคล — Script Properties: HR_LINE_TOKEN (Channel access token)
//   ตั้ง Webhook URL ของ OA = URL /exec ของระบบนี้ · เชิญบอทเข้ากลุ่ม แล้วพิมพ์ "ตั้งค่ากลุ่ม HR <รหัสตั้งค่า>" (รหัสดูได้ในหน้าตั้งค่า HR)
//   Apps Script อ่าน header ลายเซ็นของ LINE ไม่ได้ → ปุ่มอนุมัติใส่ลายเซ็นของระบบเอง (HMAC) · ผูกกลุ่มต้องใช้รหัสตั้งค่า

var HR_FORM_TYPES_ = ['sick', 'personal', 'unpaid', 'vacation', 'birthday', 'maternity', 'paternity', 'ordain', 'other'];
var HR_FORM_URL_ = 'https://em-o-cha.github.io/Department/leave.html';
var HR_APP_URL_ = 'https://em-o-cha.github.io/Department/';

function hrProp_(k, gen) {
  var p = props_(), v = p.getProperty(k);
  if (!v && gen) { v = gen(); p.setProperty(k, v); }
  return v || '';
}
function hrRand_(n) { var s = ''; while (s.length < n) s += Utilities.getUuid().replace(/-/g, ''); return s.slice(0, n); }
function hrSetupCode_() { var c = ''; for (var i = 0; i < 8; i++) c += 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.charAt(Math.floor(Math.random() * 32)); return c; }
function hrFormKey_() { return hrProp_('HR_FORM_KEY', function () { return hrRand_(12); }); }
function hrSign_(text) {
  var secret = hrProp_('HR_SIGN_SECRET', function () { return hrRand_(32); });
  return Utilities.computeHmacSha256Signature(String(text), secret).slice(0, 8).map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}
function hrFormCheck_(key) {
  if (!key || String(key) !== hrFormKey_()) throw new Error('ลิงก์แบบฟอร์มไม่ถูกต้อง หรือฝ่ายบุคคลเปลี่ยนลิงก์แล้ว — สแกน QR ใหม่');
  var dept = findDept_('HR');
  if (!dept || !deptConfig_('HR').sheetId) throw new Error('ระบบฝ่ายบุคคลยังไม่พร้อม');
  return dept;
}
function hrRate_(name, max, sec) {   // จำกัดจำนวนครั้ง (กันส่งรัว ๆ)
  var c = CacheService.getScriptCache(), k = 'hrrate_' + name, n = Number(c.get(k) || 0);
  if (n >= max) throw new Error('ส่งถี่เกินไป ลองใหม่อีกสักครู่');
  c.put(k, String(n + 1), sec);
}

// ---------- สำหรับหน้า HR: ลิงก์แบบฟอร์ม / สถานะ LINE ----------
function hrFormInfo(token) {
  requireHr_(token);
  return { ok: true, key: hrFormKey_(), url: HR_FORM_URL_ + '?k=' + hrFormKey_(),
    line: hrLineInfo_() };
}
// LINE OA แจ้งเตือนการลา: ต้องเป็นคนละ OA กับบอทรายงาน (ฝ่ายบัญชี/ผลิต) และคนละกลุ่ม (ผู้ใช้ขอ 19/11/69)
// webhook URL เดียวกับระบบ — doPost แยกด้วย destination: ไม่ใช่บอทบัญชี/ผลิต = บอท HR
function hrLineInfo_() {
  var p = props_();
  return { liffId: p.getProperty('HR_LIFF_ID') || '', liffPage: HR_LIFF_PAGE_, token: !!p.getProperty('HR_LINE_TOKEN'), group: !!p.getProperty('HR_LINE_GROUP'), setupCode: hrProp_('HR_LINE_SETUP', hrSetupCode_), webhook: ACC_WEBHOOK_URL_, botName: hrBotName_(), approvers: hrApproversOut_() };
}
// ผู้มีสิทธิ์กดอนุมัติ / ไม่อนุมัติในการ์ด LINE (ผู้ใช้ขอ 19/11/69) — กำหนดด้วยบัญชี LINE (userId) ไม่ใช่ชื่อ
// Script Property HR_LINE_APPROVERS = [{ userId, name, addedAt }] · ว่าง = ทุกคนในกลุ่มที่ผูกไว้กดได้ (แบบเดิม)
// เพิ่มคน: HR ขอรหัสในหน้าตั้งค่า (ใช้ได้ครั้งเดียว อายุ 1 นาที, HR_LINE_APPR_CODE · ขอใหม่ได้ทันที รหัสเก่าใช้ไม่ได้) → คนนั้นพิมพ์ "ขอสิทธิ์อนุมัติ <รหัส>" ในกลุ่มที่ผูกไว้
function hrApprovers_() { try { var a = JSON.parse(props_().getProperty('HR_LINE_APPROVERS') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function hrApproversOut_() { return hrApprovers_().map(function (a) { return { id: a.userId, name: a.name, addedAt: a.addedAt }; }); }
function hrIsApprover_(userId) { var a = hrApprovers_(); return !a.length || a.some(function (x) { return x.userId === userId; }); }
function hrApproverCode(token) {
  var dept = requireHr_(token), code = hrSetupCode_(), exp = Date.now() + 60000;   // ผู้ใช้ขอให้รหัสหมดอายุใน 1 นาที (19/11/69) — ขอรหัสใหม่ได้ทันทีไม่ต้องรอ
  props_().setProperty('HR_LINE_APPR_CODE', JSON.stringify({ code: code, exp: exp }));
  return { ok: true, code: code, sec: 60, approvers: hrApproversOut_() };
}
function hrApproverList(token) { requireHr_(token); return { ok: true, approvers: hrApproversOut_() }; }
function hrRemoveApprover(token, userId) {
  var dept = requireHr_(token);
  return purLocked_(function () {
    var a = hrApprovers_(), gone = a.filter(function (x) { return x.userId === userId; })[0];
    if (!gone) return { ok: false, error: 'ไม่พบรายชื่อนี้' };
    props_().setProperty('HR_LINE_APPROVERS', JSON.stringify(a.filter(function (x) { return x.userId !== userId; })));
    try { purLogWrite_(hrBook_(dept), 'ลบผู้มีสิทธิ์อนุมัติใน LINE', 'hr_settings', '', gone.name); } catch (e) {}
    return { ok: true, approvers: hrApproversOut_() };
  });
}
function hrAddApproverFromLine_(ev, gid, codeIn) {
  var src = ev.source || {}, p = props_(), c = {};
  try { c = JSON.parse(p.getProperty('HR_LINE_APPR_CODE') || '{}'); } catch (e) {}
  if (!c.code || c.code !== String(codeIn).toUpperCase() || Date.now() > c.exp) { hrLineReply_(ev.replyToken, [{ type: 'text', text: 'รหัสขอสิทธิ์ไม่ถูกต้อง หรือหมดอายุแล้ว (รหัสใช้ได้ 1 นาที) — ให้ฝ่ายบุคคลกด "ขอรหัสใหม่" แล้วพิมพ์อีกครั้ง' }]); return; }
  if (!src.userId) return;
  var name = hrLineName_(gid, src.userId);
  var res = purLocked_(function () {
    var a = hrApprovers_();
    p.deleteProperty('HR_LINE_APPR_CODE');   // ใช้ครั้งเดียว
    if (a.some(function (x) { return x.userId === src.userId; })) return 'มีสิทธิ์อยู่แล้ว';
    a.push({ userId: src.userId, name: name, addedAt: purNow_() });
    p.setProperty('HR_LINE_APPROVERS', JSON.stringify(a));
    try { purLogWrite_(hrBook_(findDept_('HR')), 'เพิ่มผู้มีสิทธิ์อนุมัติใน LINE', 'hr_settings', '', name); } catch (e) {}
    return '';
  });
  hrLineReply_(ev.replyToken, [{ type: 'text', text: res ? '✅ ' + name + ' ' + res : '✅ เพิ่ม ' + name + ' เป็นผู้มีสิทธิ์อนุมัติการลาแล้ว\nตั้งแต่นี้เฉพาะคนในรายชื่อเท่านั้นที่กดอนุมัติ / ไม่อนุมัติในกลุ่มนี้ได้' }]);
}
function hrBotName_() {
  try {
    var token = props_().getProperty('HR_LINE_TOKEN'); if (!token) return '';
    var nk = 'hr_bot_name_' + lineTokKey_(token), c = CacheService.getScriptCache(), n = c.get(nk);
    if (n) return n;
    var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/info', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return '';
    n = JSON.parse(res.getContentText()).displayName || '';
    if (n) c.put(nk, n, 21600);
    return n;
  } catch (e) { return ''; }
}
// วาง Channel access token ของ OA ฝ่ายบุคคลในหน้าเว็บ (ตรวจกับ LINE ก่อนบันทึก · ไม่ส่ง token กลับ · ห้ามเป็นบอทเดียวกับรายงาน)
function hrSetLineToken(token, value) {
  requireHr_(token);
  var v = String(value || '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+\/=]{100,400}$/.test(v)) return { ok: false, error: 'รูปแบบ token ไม่ถูกต้อง — คัดลอก Channel access token (long-lived) จาก LINE Developers มาวางทั้งหมด' };
  hrRate_('hrtoken', 10, 3600);
  var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/info', { headers: { Authorization: 'Bearer ' + v }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'LINE ไม่ยอมรับ token นี้ (รหัส ' + res.getResponseCode() + ') — ตรวจว่าคัดลอกครบ และเป็น token ของ OA ที่ถูกต้อง' };
  var info = JSON.parse(res.getContentText() || '{}');
  if (info.userId && (accIsMyBot_(info.userId) || prdIsMyBot_(info.userId))) return { ok: false, error: 'นี่คือบอทเดียวกับที่ใช้ส่งรายงาน (' + (info.displayName || '') + ') — การแจ้งเตือนการลาต้องใช้ LINE OA อีกตัวหนึ่ง' };
  var p = props_(), old = p.getProperty('HR_LINE_TOKEN');
  p.setProperty('HR_LINE_TOKEN', v);
  if (old && old !== v) p.deleteProperty('HR_LINE_GROUP');   // เปลี่ยน OA → ต้องผูกกลุ่มใหม่
  return { ok: true, botName: info.displayName || '', regroup: !!(old && old !== v), line: hrLineInfo_() };
}
function hrFormNewKey(token) {
  var dept = requireHr_(token);
  props_().setProperty('HR_FORM_KEY', hrRand_(12));
  try { hrcBump_('HRC_VER'); } catch (e) {}   // ลิงก์ขอลาในหน้าลงเวลาต้องเป็นรหัสใหม่
  try { purLogWrite_(hrBook_(dept), 'เปลี่ยนลิงก์แบบฟอร์มขอลา', 'hr_settings', '', 'ลิงก์/QR เดิมใช้ไม่ได้แล้ว'); } catch (e) {}
  return hrFormInfo(token);
}
function hrLineTest(token) {
  requireHr_(token);
  var r = hrLinePush_([{ type: 'text', text: '🔔 ทดสอบแจ้งเตือนจากระบบฝ่ายบุคคล — ถ้าเห็นข้อความนี้ แปลว่าตั้งค่าเรียบร้อย' }]);
  return r.ok ? { ok: true } : { ok: false, error: r.error };
}

// ---------- หน้าแบบฟอร์มพนักงาน (เรียกด้วยรหัสแบบฟอร์ม) ----------
// ไม่ส่งรายชื่อพนักงานทั้งหมดให้หน้าฟอร์มแล้ว (19/11/69: หน้าสแกนขอลาไม่ควรเห็นทุกคน) — ค้นด้วย hrFormFind ทีละชื่อ
// emps: [] เผื่อหน้าเก่าที่ยังค้างในเครื่อง
// เก็บผลของหน้าขอลา (leave.html) ไว้ (ผู้ใช้ขอ 28/11/69: เข้าหน้าขอลาต้องเร็ว) · ใช้ตราแก้ไขของฝ่ายบุคคล (RCD_HR) เหมือนหน้าอื่น
// ฝ่ายบุคคลบันทึกอะไร / มีคนส่งใบลา / อนุมัติ → ตราเปลี่ยน → คำนวณใหม่ · แก้ในชีตด้วยมือ → ไม่เกิน 30 นาที
function hrfCached_(name, args, fn) {
  var stamp = rcStamp_('own', 'HR'), key = rcKey_('F_' + name, 'HR', [''].concat(args)), hit = rcGet_(key, stamp);
  if (hit !== undefined) { if (typeof PERF_ !== 'undefined' && PERF_) PERF_.rc = 'hit'; return hit; }
  if (typeof PERF_ !== 'undefined' && PERF_) PERF_.rc = 'miss';
  var v = fn();
  if (v && v.ok) rcPut_(key, v, stamp);
  return v;
}
function hrFormInit(key) {
  var dept = hrFormCheck_(key);
  return hrfCached_('init', [], function () { return hrFormInit_(dept); });
}
function hrFormInit_(dept) {
  var ss = hrReadBook_(dept, hrPrepJob_), st = hrSettings_(ss);
  // รายชื่อให้เลือก (พร้อมรูปจาก hrFormPhotos) — กลับมาแสดงรายชื่อตามที่ผู้ใช้ขอ 19/11/69 · รวมพนักงาน Job
  return { ok: true, today: purToday_(), workDays: st.workDays, dayHours: st.dayHours, stdHours: st.stdHours, supervisors: hrSupervisors_(ss),
    emps: hrPeople_(ss).filter(hrActive_).sort(function (a, b) { return (Number(a.seq) || 9999) - (Number(b.seq) || 9999); })
      .map(function (e) { var o = hrFormEmp_(e); delete o.photo; return o; }) };
}
function hrFormEmp_(e) {
  return { id: e.id, name: e.fullName, nick: e.nickname, building: e.building, group: e.group, position: e.position, job: !!e.isJob, gender: e.gender || '',
    bm: /^\d{4}-\d{2}-\d{2}/.test(String(e.birthDate)) ? +String(e.birthDate).slice(5, 7) : 0, y1: hrYear1_(e),   // ลาวันเกิด: เดือนเกิด + วันที่ทำงานครบ 1 ปี
    photo: /^data:image\//.test(String(e.photoThumb)) ? e.photoThumb : '' };
}
// ค้นชื่อ / ชื่อเล่น (พิมพ์แล้วค่อยขึ้น) — คืนไม่เกิน 8 คน
function hrFormFind(key, q) {
  var dept = hrFormCheck_(key), s = String(q || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 40);
  if (!s) return { ok: true, emps: [] };
  hrRate_('hrfind', 400, 600);
  var ss = hrBook_(dept);
  return { ok: true, emps: hrPeople_(ss).filter(function (e) {
    return hrActive_(e) && (String(e.fullName || '') + ' ' + String(e.nickname || '')).toLowerCase().indexOf(s) >= 0;
  }).slice(0, 8).map(hrFormEmp_) };
}
function hrFormPhotos(key) {   // รูปย่อทุกคน (พนักงาน + Job) สำหรับหน้าเลือกชื่อ
  var dept = hrFormCheck_(key);
  return hrfCached_('photos', [], function () { return hrFormPhotos_(dept); });
}
function hrFormPhotos_(dept) {
  var ss = hrBook_(dept), out = {};   // รูปอยู่ในชีตเท่านั้น
  hrPeople_(ss).forEach(function (e) { if (hrActive_(e) && /^data:image\//.test(String(e.photoThumb))) out[e.id] = e.photoThumb; });
  return { ok: true, photos: out };
}
function hrQuota_(st, e, k, year, today) {
  if (k === 'unpaid') return null;   // ลากิจไม่รับค่าจ้าง: ไม่จำกัดสิทธิ์ (ผู้ใช้ขอ 7/12/69)
  var q = k === 'vacation' ? hrVacQuota_(st, e, year) : (st.quotaMap || {})[k];
  if (q == null || q === '') return null;
  q = Number(q) || 0;
  var ref = year + '-12-31' < today ? year + '-12-31' : today;
  if (k === 'vacation' && e && e.startDate) { if (hrDays_(e.startDate, ref) < 365) return 0; }
  if (k === 'birthday' && e) { var y1 = hrYear1_(e); if (!y1 || y1 > ref) return 0; }   // ลาวันเกิด: ต้องทำงานครบ 1 ปีขึ้นไป (ผู้ใช้ขอ 4/12/69)
  return q;
}
// วันที่ทำงานครบ 1 ปี (วันเริ่มงาน + 1 ปี) · ไม่มีวันเริ่มงาน = ''
function hrYear1_(e) {
  var s = String((e && e.startDate) || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  var r = (+s.slice(0, 4) + 1) + s.slice(4);
  return r.slice(5) === '02-29' ? r.slice(0, 5) + '03-01' : r;
}
var HR_TH_MONTHS_ = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
// ลาวันเกิด (ผู้ใช้ขอ 4/12/69): ต้องทำงานครบ 1 ปีขึ้นไป ณ วันที่เริ่มลา และลาได้เฉพาะในเดือนเกิดเท่านั้น → '' = ผ่าน
function hrBdayErr_(e, f, t) {
  var bd = String((e && e.birthDate) || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bd)) return 'ลาวันเกิดไม่ได้: ยังไม่มีวันเกิดในทะเบียนพนักงาน (ติดต่อฝ่ายบุคคล)';
  var y1 = hrYear1_(e);
  if (!y1) return 'ลาวันเกิดไม่ได้: ยังไม่มีวันเริ่มงานในทะเบียนพนักงาน (ติดต่อฝ่ายบุคคล)';
  if (f < y1) return 'ลาวันเกิดได้เมื่อทำงานครบ 1 ปีขึ้นไป (ครบ 1 ปีวันที่ ' + hrThDate_(y1) + ')';
  var m = bd.slice(5, 7);
  if (f.slice(5, 7) !== m || t.slice(0, 7) !== f.slice(0, 7)) return 'ลาวันเกิดได้เฉพาะในเดือนเกิด (เดือน' + HR_TH_MONTHS_[+m - 1] + ')';
  return '';
}
// ลาพักร้อนรายคน: วัน (ทะเบียน) × ชม. มาตรฐาน · ไม่ได้ใส่ = ค่าเริ่มต้น
// + อายุงาน (ผู้ใช้ขอ 4/12/69): ปีที่ครบ 1 ปี = สิทธิ์ตั้งต้น · แต่ละปีปฏิทินถัดไป + vacStep วัน (ค่าเริ่มต้น 1) · ไม่เกิน vacMaxDays (ถ้าตั้ง)
function hrVacDays_(st, e, year) {
  var qd = st.quotaDays || {}, d = e && e.vacDays !== '' && e.vacDays != null && isFinite(Number(e.vacDays)) ? Number(e.vacDays) : (qd.vacation === '' || qd.vacation == null ? null : Number(qd.vacation) || 0);
  if (d == null) return null;
  var sy = e && /^\d{4}-/.test(String(e.startDate || '')) ? Number(String(e.startDate).slice(0, 4)) : 0, y = Number(year) || 0;
  var step = st.vacStep === '' || st.vacStep == null ? 1 : Number(st.vacStep) || 0, add = sy && y ? Math.max(0, y - sy - 1) * step : 0;
  var mx = st.vacMaxDays === '' || st.vacMaxDays == null ? 0 : Number(st.vacMaxDays) || 0;
  var tot = d + add; if (mx && tot > mx) tot = Math.max(d, mx);
  return tot;
}
function hrVacQuota_(st, e, year) {
  var d = hrVacDays_(st, e, year);
  return d == null ? null : Math.round(d * (st.stdHours || 10) * 100) / 100;
}
function hrBalance_(ss, e, year) {
  var st = hrSettings_(ss), today = purToday_(), used = {}, pend = {};
  purRead_(ss, 'hr_leaves').forEach(function (l) {
    if (l.empId !== e.id || String(l.dateFrom).slice(0, 4) !== year) return;
    var h = hrLeaveHours_(l, st);   // ชั่วโมง (20/11/69)
    if (l.status === 'อนุมัติ') used[l.type] = (used[l.type] || 0) + h;
    if (l.status === 'รออนุมัติ') pend[l.type] = (pend[l.type] || 0) + h;
  });
  var out = {}, r2 = function (v) { return Math.round((v || 0) * 100) / 100; };
  HR_FORM_TYPES_.forEach(function (k) { var q = hrQuota_(st, e, k, year, today); out[k] = { quota: q, used: r2(used[k]), pending: r2(pend[k]), left: q == null ? null : r2(q - (used[k] || 0)), unit: 'h', std: st.stdHours }; });
  out.maternity.paidH = st.maternityPaidH;   // ลาคลอดจ่ายค่าจ้าง (ชม.)
  return out;
}
function hrFormBalance(key, empId) {
  var dept = hrFormCheck_(key);
  return hrfCached_('bal', [String(empId || '').slice(0, 40)], function () { return hrFormBalance_(dept, empId); });
}
function hrFormBalance_(dept, empId) {
  var ss = hrReadBook_(dept, hrPrepJob_), e = hrById_(hrPeople_(ss), empId), st = hrSettings_(ss);
  if (!e || !hrActive_(e)) return { ok: false, error: 'ไม่พบชื่อพนักงาน' };
  var year = purToday_().slice(0, 4);
  var mine = purRead_(ss, 'hr_leaves').filter(function (l) { return l.empId === e.id && l.type !== 'late'; })   // มาสาย = บันทึกจากการสแกน ไม่ใช่คำขอลา (ผู้ใช้ขอ 12/12/69: ดูในประวัติการลงเวลาแทน)
     .sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }).slice(0, 8)
    .map(function (l) { var nf = purParseFiles_(l.files).length; return { id: l.id, sig: l.type !== 'late' && l.status !== 'ไม่อนุมัติ' && nf < HR_FORM_MAX_FILES_ ? hrSign_('up|' + l.id) : '', files: nf, type: l.type, dateFrom: l.dateFrom, dateTo: l.dateTo, days: l.days, hours: hrLeaveHours_(l, st), minutes: l.type === 'late' ? '' : l.minutes, status: l.status, reason: l.reason, supervisor: l.supervisor || '', filledBy: l.filledBy || '' }; });
  return { ok: true, year: year, balance: hrBalance_(ss, e, year), recent: mine, emp: hrFormEmp_(e) };
}
// ไม่มีสิทธิ์ / เกินสิทธิ์ที่เหลือ → ไม่ให้ส่งใบลา (ผู้ใช้ขอ 5/12/69) · '' = ผ่าน
// สิทธิ์ที่เหลือ = โควตาปีของวันเริ่มลา − อนุมัติแล้ว − รออนุมัติ · ไม่ได้ตั้งโควตา = ไม่จำกัด · ลาป่วยยังส่งได้เสมอ (ป่วยจริงลาได้ตามกฎหมาย จ่ายค่าจ้างตามสิทธิ์)
var HR_QUOTA_FREE_ = { sick: 1, unpaid: 1 };   // ลากิจไม่รับค่าจ้าง = ไม่จำกัดสิทธิ์ (ผู้ใช้ขอ 7/12/69)
function hrFormQuotaErr_(st, e, k, f, hours, all, today) {
  if (HR_QUOTA_FREE_[k]) return '';
  var yr = String(f).slice(0, 4), q = hrQuota_(st, e, k, yr, today);
  if (q == null) return '';
  var name = HR_LEAVE_TYPES_[k] || k;
  if (!(q > 0)) {
    if (k === 'vacation' || k === 'birthday') { var y1 = hrYear1_(e); return 'ยังไม่มีสิทธิ์' + name + ': ' + (y1 ? 'ต้องทำงานครบ 1 ปีก่อน (ครบ 1 ปีวันที่ ' + hrThDate_(y1) + ')' : 'ไม่มีวันเริ่มงานในทะเบียน (ติดต่อฝ่ายบุคคล)'); }
    return 'ไม่มีสิทธิ์' + name + ' (ติดต่อฝ่ายบุคคล)';
  }
  var used = 0;
  (all || []).forEach(function (l) {
    if (l.empId !== e.id || l.type !== k || String(l.dateFrom).slice(0, 4) !== yr) return;
    if (l.status === 'อนุมัติ' || l.status === 'รออนุมัติ') used += hrLeaveHours_(l, st);
  });
  var left = Math.round((q - used) * 100) / 100;
  if (hours > left + 0.001) return left > 0 ? name + 'เกินสิทธิ์: เหลือ ' + hrFmtH_(left, st) + ' (หักใบที่รออนุมัติแล้ว) แต่ขอลา ' + hrFmtH_(hours, st) : 'ใช้สิทธิ์' + name + 'ครบแล้วในปี ' + (+yr + 543) + ' (นับรวมใบที่รออนุมัติ)';
  return '';
}
// r = { empId, type, dateFrom, dateTo, half (true = ครึ่งวัน), reason }
var HR_HOURS_PER_DAY_ = 10;   // (เดิม) ใช้ชั่วโมงทำงานของวันนั้นจากตั้งค่าแทนแล้ว — hrDayHours_
function hrHoursTxt_(mins) { var h = Math.floor(mins / 60), m = mins % 60; return (h ? h + ' ชม.' : '') + (m ? (h ? ' ' : '') + m + ' นาที' : ''); }
function hrFormSubmit(key, r) {
  var dept = hrFormCheck_(key);
  r = r || {};
  hrRate_('submit', 40, 600);
  if (HR_FORM_TYPES_.indexOf(r.type) < 0) return { ok: false, error: 'เลือกประเภทการลา' };
  if (r.type === 'other' && !String(r.reason || '').trim()) return { ok: false, error: 'ลาอื่น ๆ ต้องใส่เหตุผล' };   // ผู้ใช้ขอ 27/11/69
  var today = purToday_(), f = purDate_(r.dateFrom), t = purDate_(r.dateTo) || f;
  if (!f) return { ok: false, error: 'เลือกวันที่ลา' };
  if (t < f) return { ok: false, error: 'วันที่สิ้นสุดต้องไม่ก่อนวันเริ่ม' };
  if (f < hrAddDays_(today, -30) || t > hrAddDays_(today, 365)) return { ok: false, error: 'วันที่ลาต้องอยู่ในช่วง 30 วันที่ผ่านมา ถึง 1 ปีข้างหน้า' };
  if (hrDays_(f, t) > 120) return { ok: false, error: 'ลาได้ครั้งละไม่เกิน 120 วัน' };
  var res = purLocked_(function () {
    var ss = hrBook_(dept), st = hrSettings_(ss), emps = hrPeople_(ss), e = hrById_(emps, r.empId);
    if (!e || !hrActive_(e)) return { ok: false, error: 'ไม่พบชื่อพนักงาน' };
    var all = purRead_(ss, 'hr_leaves');
    if (all.some(function (l) { return l.empId === e.id && l.status !== 'ไม่อนุมัติ' && l.dateFrom <= t && (l.dateTo || l.dateFrom) >= f; })) return { ok: false, error: 'มีการลาในวันที่นี้อยู่แล้ว (รออนุมัติหรืออนุมัติแล้ว)' };
    // ใครกรอกใบลานี้ (ผู้ใช้ขอ 20/11/69): กรอกเอง = ชื่อพนักงานคนนั้น · หัวหน้ากรอกให้ = เลือกหัวหน้า (ตำแหน่งมีคำว่า "หัวหน้า") เหมือนเดิม
    var by = r.filledBy === 'self' ? 'self' : 'sup', sup = null;
    if (by === 'sup') { sup = hrSupervisors_(ss).filter(function (x) { return x.id === r.supervisorId; })[0]; if (!sup) return { ok: false, error: 'เลือกหัวหน้าที่กรอกใบลาให้' }; }
    var supTxt = sup ? hrText_(sup.nick ? sup.nick + ' (' + sup.name + ')' : sup.name, 80) : '';
    var byTxt = by === 'self' ? 'กรอกเอง · ' + hrText_(e.nickname ? e.nickname + ' (' + e.fullName + ')' : e.fullName, 80) : 'หัวหน้ากรอกให้ · ' + supTxt;
    // ลาคลอดสำหรับผู้หญิง · ลาดูแลบุตรสำหรับผู้ชาย (ถ้าทะเบียนระบุเพศไว้)
    if (r.type === 'maternity' && e.gender === 'ชาย') return { ok: false, error: 'ลาคลอดสำหรับพนักงานหญิง' };
    if (r.type === 'paternity' && e.gender === 'หญิง') return { ok: false, error: 'ลาดูแลบุตรสำหรับพนักงานชาย' };
    if (r.type === 'birthday') { var be = hrBdayErr_(e, f, t); if (be) return { ok: false, error: be }; }
    var days = HR_CAL_TYPES_[r.type] ? hrDays_(f, t) + 1 : r.half === true && f === t ? 0.5 : hrWorkDays_(f, t, st);
    if (!days) return { ok: false, error: 'วันที่เลือกเป็นวันหยุด' };
    // ลาเป็นชั่วโมง (ผู้ใช้ขอ 19/11/69): วันเดียว + เวลาเริ่ม–สิ้นสุด → เก็บนาทีในช่อง "นาที" · จำนวนวัน = ชั่วโมง ÷ 8 (HR_HOURS_PER_DAY_)
    var mins = '', hrsTxt = '';
    if ((r.timeFrom || r.timeTo) && !HR_CAL_TYPES_[r.type]) {
      var tm = function (v) { var m = String(v || '').match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : -1; };
      var a = tm(r.timeFrom), b = tm(r.timeTo);
      if (f !== t) return { ok: false, error: 'ลาเป็นชั่วโมงได้ทีละ 1 วัน' };
      if (a < 0 || b < 0 || b <= a) return { ok: false, error: 'ระบุเวลาเริ่ม–สิ้นสุดให้ถูกต้อง' };
      mins = b - a;
      if (mins > 12 * 60) return { ok: false, error: 'ลาเป็นชั่วโมงได้ไม่เกิน 12 ชั่วโมง' };
      var dayH = hrDayHours_(st)[purToDate_(f).getDay()] || st.stdHours || 10;   // จ.–พฤ. 10 ชม. · ศ. 8 ชม.
      if (mins > dayH * 60) return { ok: false, error: 'ลาเป็นชั่วโมงได้ไม่เกิน ' + dayH + ' ชม. ในวันนี้' };
      days = Math.round(mins / 60 / dayH * 100) / 100;
      hrsTxt = 'ลา ' + hrHoursTxt_(mins) + ' (' + r.timeFrom + '–' + r.timeTo + ')';
    }
    var now = purNow_(), rec = { id: purId_('LV'), empId: e.id, type: r.type, dateFrom: f, dateTo: t, days: days, minutes: mins, reason: hrText_((hrsTxt ? hrsTxt + (r.reason ? ' · ' : '') : '') + (r.reason || ''), 300),
      status: 'รออนุมัติ', approver: '', files: '[]', createdAt: now, updatedAt: now, source: 'แบบฟอร์มพนักงาน', decidedAt: '',
      supervisor: supTxt, filledBy: byTxt };
    rec.hours = hrLeaveHours_(rec, st); rec.std = st.stdHours;
    var qe = hrFormQuotaErr_(st, e, r.type, f, rec.hours, all, today);
    if (qe) return { ok: false, error: qe };
    purWrite_(ss, 'hr_leaves', rec);
    hrtLeaveTouch_(ss, [rec]);   // ลาย้อนหลัง / วันนี้ หลังสแกนเข้าแล้ว → มาสายคิดใหม่
    purLogWrite_(ss, 'คำขอลาจากแบบฟอร์ม', 'hr_leaves', rec.id, e.fullName + ' · ' + HR_LEAVE_TYPES_[r.type] + ' ' + f + (t !== f ? '–' + t : '') + ' (' + days + ' วัน)');
    return { ok: true, id: rec.id, rec: rec, emp: e, bal: hrBalance_(ss, e, f.slice(0, 4))[r.type] };
  });
  if (!res.ok) return res;
  rcTouchDept_('HR');   // ใบลาใหม่จากแบบฟอร์ม → หน้าฝ่ายบุคคลเห็นทันที
  var notified = false;
  try { notified = hrLinePush_([hrLeaveFlex_(res.rec, res.emp, res.bal, false)]).ok; } catch (err) {}
  try { hrnLeave_(res.rec, res.emp); } catch (err) {}   // แจ้งผู้รับส่วนตัวที่เลือกรับ "คำขอลาใหม่" (HrNotify.gs)
  return { ok: true, id: res.id, sig: hrSign_('up|' + res.id), days: res.rec.days, hours: res.rec.hours, notified: notified };
}
// แนบรูปใบรับรองแพทย์ ฯลฯ ให้คำขอที่เพิ่งส่ง (ไม่เกิน 3 ไฟล์ · ภายใน 3 ชม. · ยังรออนุมัติ)
// แนบใบรับรองแพทย์ / เอกสารได้ทั้งตอนส่งคำขอ และภายหลังจาก "คำขอล่าสุดของฉัน" (ผู้ใช้ขอ 23/11/69) · ไม่เกิน 5 ไฟล์ต่อใบลา
var HR_FORM_MAX_FILES_ = 5;
function hrFormUpload(key, leaveId, sig, fileName, mimeType, base64) {
  rcTouchDept_('HR');
  var dept = hrFormCheck_(key);
  if (!sig || sig !== hrSign_('up|' + leaveId)) return { ok: false, error: 'แนบไฟล์ไม่ได้' };
  if (!/^image\/(jpeg|png|webp|heic)$|^application\/pdf$/.test(mimeType)) return { ok: false, error: 'แนบได้เฉพาะรูปภาพหรือ PDF' };
  var bytes = Utilities.base64Decode(String(base64 || ''));
  if (!bytes.length || bytes.length > 10 * 1024 * 1024) return { ok: false, error: 'ไฟล์ว่างหรือใหญ่เกิน 10 MB' };
  var folderId = deptConfig_('HR').folderId;
  if (!folderId) return { ok: false, error: 'ยังไม่ได้ตั้งโฟลเดอร์ของฝ่ายบุคคล' };
  return purLocked_(function () {
    var ss = hrBook_(dept), row = hrById_(purRead_(ss, 'hr_leaves'), leaveId);
    if (!row || row.type === 'late' || row.status === 'ไม่อนุมัติ') return { ok: false, error: 'แนบไฟล์ไม่ได้' };
    var files = purParseFiles_(row.files);
    if (files.length >= HR_FORM_MAX_FILES_) return { ok: false, error: 'แนบได้ไม่เกิน ' + HR_FORM_MAX_FILES_ + ' ไฟล์' };
    var emp = hrById_(hrPeople_(ss), row.empId);
    var safe = purClean_(fileName, 80).replace(/[\\/:*?"<>|]/g, '_') || 'file.jpg';
    var f = DriveApp.getFolderById(folderId).createFile(Utilities.newBlob(bytes, mimeType, (emp ? emp.fullName : '') + '_ใบลา_' + row.dateFrom + '_' + safe));
    // ทุกไฟล์ที่พนักงานแนบจากแบบฟอร์ม QR (ลาทุกประเภท ตอนส่งใบลาหรือแนบภายหลัง) → แจ้งเตือนในหน้า HR จนกว่าจะกด "รับทราบ" (ผู้ใช้ขอ 23/11/69)
    files.push({ id: f.getId(), name: safe, mime: mimeType, url: 'https://drive.google.com/file/d/' + f.getId() + '/view', at: purNow_(), qr: 1, notice: 1 });
    row.files = JSON.stringify(files); row.updatedAt = purNow_();
    purWrite_(ss, 'hr_leaves', row);
    return { ok: true, count: files.length };
  });
}

// ---------- LINE ----------
function hrLinePush_(messages) {
  var token = props_().getProperty('HR_LINE_TOKEN'), group = props_().getProperty('HR_LINE_GROUP');
  if (!token || !group) return { ok: false, error: !token ? 'ยังไม่ได้ใส่ HR_LINE_TOKEN' : 'ยังไม่ได้ผูกกลุ่ม LINE' };
  var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token }, payload: JSON.stringify({ to: group, messages: messages }) });
  return res.getResponseCode() === 200 ? { ok: true } : { ok: false, error: 'LINE ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 150) };
}
function hrLineReply_(replyToken, messages) {
  var token = props_().getProperty('HR_LINE_TOKEN');
  if (!token || !replyToken) return;
  UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token }, payload: JSON.stringify({ replyToken: replyToken, messages: messages }) });
}
function hrThDate_(iso) { var m = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], p = String(iso).split('-'); return p.length === 3 ? (+p[2]) + ' ' + m[+p[1] - 1] + ' ' + ((+p[0] + 543) % 100) : iso; }
// การ์ดคำขอลา (decided = แสดงผลแล้ว: ปุ่มสีเทากดไม่ได้ "อนุมัติไปแล้ว" — ผู้ใช้ขอ 20/11/69 · again = ตอบตอนมีคนกดซ้ำ)
function hrLeaveFlex_(l, e, bal, decided, again) {
  var T = function (t, o) { var x = { type: 'text', text: String(t), wrap: true }; Object.keys(o || {}).forEach(function (k) { x[k] = o[k]; }); return x; };
  var row = function (a, b, color) { return { type: 'box', layout: 'horizontal', contents: [T(a, { size: 'sm', color: '#64748b', flex: 3 }), T(b, { size: 'sm', weight: 'bold', color: color || '#0f172a', flex: 5 })] }; };
  var dates = hrThDate_(l.dateFrom) + (l.dateTo && l.dateTo !== l.dateFrom ? ' – ' + hrThDate_(l.dateTo) : '');
  var body = [T((e.fullName || '') + (e.nickname ? ' (' + e.nickname + ')' : ''), { size: 'lg', weight: 'bold' }),
    T([e.position, e.group, e.building].filter(String).join(' · ') || ' ', { size: 'xs', color: '#64748b' }), { type: 'separator', margin: 'md' },
    { type: 'box', layout: 'vertical', margin: 'md', spacing: 'sm', contents: [row('ประเภท', HR_LEAVE_TYPES_[l.type] || l.type), row('วันที่', dates), row('จำนวน', l.hours != null && l.hours !== '' ? hrFmtH_(l.hours, { stdHours: l.std || 10 }) : l.type !== 'late' && Number(l.minutes) ? hrHoursTxt_(Number(l.minutes)) + ' (' + l.days + ' วัน)' : l.days + ' วัน')]
      .concat(l.filledBy ? [row('ผู้กรอกใบลา', l.filledBy)] : l.supervisor ? [row('หัวหน้างาน', l.supervisor)] : [])
      .concat(l.type === 'maternity' && bal && bal.paidH ? (function () {   // จ่ายค่าจ้างตามชั่วโมงที่ตั้งไว้ (ค่าเริ่มต้น 90 วัน × 10 ชม.)
        var o = { stdHours: bal.std || 10 }, h = Number(l.hours) || 0, paid = Math.max(0, Math.min(h, bal.paidH - (bal.used || 0))), un = Math.round((h - paid) * 100) / 100;
        return [row('ค่าจ้าง', 'จ่าย ' + hrFmtH_(paid, o) + (un > 0 ? ' · ไม่รับค่าจ้าง ' + hrFmtH_(un, o) : ''), un > 0 ? '#c2410c' : '#15803d')]; })() : [])
      .concat(l.reason ? [row('เหตุผล', l.reason)] : [])
      .concat(bal && bal.quota != null ? (function () { var after = Math.round((bal.left - (Number(l.hours) || 0)) * 100) / 100, o = { stdHours: bal.std || 10 };
        return [row('สิทธิ์คงเหลือ', hrFmtH_(bal.left, o) + ' → หลังอนุมัติ ' + hrFmtH_(after, o), after < 0 ? '#dc2626' : '#15803d')]; })() : []) }];
  var bubble = { type: 'bubble', size: 'kilo',
    header: { type: 'box', layout: 'vertical', backgroundColor: decided ? (l.status === 'อนุมัติ' ? '#16a34a' : '#dc2626') : '#2563eb', paddingAll: '12px',
      contents: [T(decided ? (l.status === 'อนุมัติ' ? '✅ อนุมัติแล้ว' : '❌ ไม่อนุมัติ') + (l.approver ? ' · ' + l.approver : '') : '📝 คำขอลาใหม่ · รออนุมัติ', { color: '#ffffff', weight: 'bold', size: 'md' })] },
    body: { type: 'box', layout: 'vertical', paddingAll: '14px', contents: body } };
  if (decided) bubble.footer = { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '10px', contents: [
    { type: 'box', layout: 'vertical', backgroundColor: '#e5e7eb', cornerRadius: '8px', paddingAll: '10px', contents: [
      T((l.status === 'อนุมัติ' ? '✓ อนุมัติไปแล้ว' : '✕ ไม่อนุมัติไปแล้ว') + ' · กดซ้ำไม่ได้', { size: 'sm', weight: 'bold', color: '#6b7280', align: 'center' })] }]
    .concat(again ? [T('มีการกดปุ่มในการ์ดเดิมอีกครั้ง — คำขอนี้จัดการไปแล้ว' + (l.decidedAt ? ' เมื่อ ' + String(l.decidedAt).slice(0, 16) : ''), { size: 'xxs', color: '#94a3b8', align: 'center' })] : []) };
  var liff = !decided && hrLiffUrl_(l.id);
  if (liff) hrLiffCachePut_(hrLiffViewOf_(l, e, bal, l.std));
  if (liff) bubble.footer = { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '10px', contents: [
    { type: 'button', style: 'primary', color: '#2563eb', height: 'sm', action: { type: 'uri', label: '📋 ดู / อนุมัติใบลา', uri: liff } },
    { type: 'button', style: 'link', height: 'sm', action: { type: 'uri', label: 'เปิดในระบบฝ่ายบุคคล', uri: HR_APP_URL_ } }] };
  if (!decided && !liff) bubble.footer = { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '10px', contents: [
    { type: 'box', layout: 'horizontal', spacing: 'sm', contents: [
      { type: 'button', style: 'primary', color: '#16a34a', height: 'sm', action: { type: 'postback', label: '✅ อนุมัติ', data: 'hr|ok|' + l.id + '|' + hrSign_('ok|' + l.id), displayText: 'อนุมัติการลา' } },
      { type: 'button', style: 'primary', color: '#dc2626', height: 'sm', action: { type: 'postback', label: '❌ ไม่อนุมัติ', data: 'hr|no|' + l.id + '|' + hrSign_('no|' + l.id), displayText: 'ไม่อนุมัติการลา' } }] },
    { type: 'button', style: 'link', height: 'sm', action: { type: 'uri', label: 'เปิดในระบบฝ่ายบุคคล', uri: HR_APP_URL_ } }] };
  return { type: 'flex', altText: (decided ? l.status + ' · ' : '📝 คำขอลา · ') + (e.nickname || e.fullName) + ' · ' + (HR_LEAVE_TYPES_[l.type] || '') + ' ' + dates, contents: bubble };
}
function hrLineName_(groupId, userId) {
  try {
    var token = props_().getProperty('HR_LINE_TOKEN');
    var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/group/' + encodeURIComponent(groupId) + '/member/' + encodeURIComponent(userId), { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    if (res.getResponseCode() === 200) return JSON.parse(res.getContentText()).displayName || 'LINE';
  } catch (e) {}
  return 'LINE';
}
// Webhook จาก LINE (ส่งมาที่ doPost เดียวกับ API — แยกด้วยช่อง events)
function hrLineWebhook_(events) {
  (events || []).forEach(function (ev) {
    try {
      var src = ev.source || {}, gid = src.groupId || '';
      if (ev.type === 'join' && gid) {
        hrLineReply_(ev.replyToken, [{ type: 'text', text: 'สวัสดีค่ะ 🙏 ถ้าต้องการให้กลุ่มนี้รับแจ้งเตือนคำขอลา ให้พิมพ์\nตั้งค่ากลุ่ม HR <รหัสตั้งค่า>\n(ดูรหัสได้ที่ระบบฝ่ายบุคคล → ตั้งค่า)' }]);
        return;
      }
      // บอทถูกนำออกจากกลุ่มที่ผูกไว้ → ยกเลิกการผูก (หน้าตั้งค่าจะขึ้นว่ายังไม่ผูกกลุ่ม)
      if (ev.type === 'leave' && gid && gid === props_().getProperty('HR_LINE_GROUP')) { props_().deleteProperty('HR_LINE_GROUP'); return; }
      // แชทส่วนตัวกับบอท: "รับแจ้งเตือน <รหัส>" / "ยกเลิกรับแจ้งเตือน" (HrNotify.gs)
      if (ev.type === 'message' && ev.message && ev.message.type === 'text' && !gid && !props_().getProperty('HRN_LINE_TOKEN') && hrnLineText_(ev, String(ev.message.text).trim())) return;
      if (ev.type === 'message' && ev.message && ev.message.type === 'text' && gid) {
        var ma = String(ev.message.text).trim().match(/^ขอสิทธิ์อนุมัติ\s*([A-Z0-9]{8})$/i);
        if (ma) {
          if (gid !== props_().getProperty('HR_LINE_GROUP')) return;   // ขอสิทธิ์ได้เฉพาะในกลุ่มแจ้งการลาที่ผูกไว้
          hrRate_('appr', 10, 3600);
          hrAddApproverFromLine_(ev, gid, ma[1]);
          return;
        }
        var m = String(ev.message.text).trim().match(/^ตั้งค่ากลุ่ม\s*HR\s+([A-Z0-9]{8})$/i);
        if (!m) return;
        hrRate_('bind', 10, 3600);
        if (m[1].toUpperCase() !== hrProp_('HR_LINE_SETUP', hrSetupCode_)) { hrLineReply_(ev.replyToken, [{ type: 'text', text: 'รหัสตั้งค่าไม่ถูกต้อง' }]); return; }
        props_().setProperty('HR_LINE_GROUP', gid);
        props_().setProperty('HR_LINE_SETUP', hrSetupCode_());   // ใช้ครั้งเดียว
        hrLineReply_(ev.replyToken, [{ type: 'text', text: '✅ ตั้งกลุ่มนี้เป็นกลุ่มแจ้งเตือนคำขอลาของฝ่ายบุคคลแล้ว\nคำขอลาใหม่จะขึ้นในกลุ่มนี้ พร้อมปุ่มอนุมัติ / ไม่อนุมัติ' }]);
        return;
      }
      if (ev.type === 'postback' && ev.postback) {
        var p = String(ev.postback.data || '').split('|');
        if (p[0] !== 'hr' || (p[1] !== 'ok' && p[1] !== 'no') || !p[2]) return;
        if (gid !== props_().getProperty('HR_LINE_GROUP') || p[3] !== hrSign_(p[1] + '|' + p[2])) return;
        if (!hrIsApprover_(src.userId)) {
          hrLineReply_(ev.replyToken, [{ type: 'text', text: '⛔ ' + hrLineName_(gid, src.userId) + ' ไม่มีสิทธิ์อนุมัติการลา — คำขอนี้ยังรออนุมัติอยู่\n(ฝ่ายบุคคลเพิ่มสิทธิ์ได้ที่ ตั้งค่า → ผู้มีสิทธิ์อนุมัติใน LINE)' }]);
          return;
        }
        var dept = findDept_('HR'), who = hrLineName_(gid, src.userId) + ' (LINE)';
        var r = hrDecideLeave_(dept, p[2], p[1] === 'ok', who);
        // ไม่ส่งข้อความอนุมัติ / ไม่อนุมัติตามหลัง (ผู้ใช้ขอ 27/11/69) — ดูผลที่การ์ดเดิม / หน้า LIFF
        if (!r.ok && !r.already) hrLineReply_(ev.replyToken, [{ type: 'text', text: r.error || 'ทำรายการไม่ได้' }]);
      }
    } catch (err) { Logger.log('hrLineWebhook_ ' + err); }
  });
}

// ==================== อนุมัติใบลาผ่านหน้า LIFF (ผู้ใช้ขอ 26/11/69) ====================
// การ์ด LINE มีปุ่มเดียว "ดู / อนุมัติใบลา" → เปิดหน้า Department/hrapprove.html ใน LINE (LIFF)
// หน้า LIFF ส่ง ID token ของคนที่เปิด → ตรวจกับ LINE (oauth2/v2.1/verify) → รู้ userId จริง → ตรวจสิทธิ์ผู้อนุมัติ
// ใบลาที่จัดการแล้ว หน้า LIFF แสดงปุ่มสีเทากดไม่ได้ + ใครอนุมัติเมื่อไร
// Script Property HR_LIFF_ID (ตั้งในหน้าตั้งค่าฝ่ายบุคคล) · ไม่มี = การ์ดใช้ปุ่มอนุมัติ / ไม่อนุมัติแบบเดิม
var HR_LIFF_PAGE_ = 'https://em-o-cha.github.io/Department/hrapprove.html';
function hrLiffId_() { return props_().getProperty('HR_LIFF_ID') || ''; }
function hrLiffUrl_(id) { var L = hrLiffId_(); return L ? 'https://liff.line.me/' + L + '?id=' + encodeURIComponent(id) + '&s=' + hrSign_('view|' + id) + '&l=' + L : ''; }
function hrSetLiff(token, liffId) {
  requireHr_(token);
  var v = String(liffId || '').trim();
  if (v && !/^\d{10}-[A-Za-z0-9]{8}$/.test(v)) return { ok: false, error: 'LIFF ID ไม่ถูกต้อง (รูปแบบ 1234567890-AbCdEfGh)' };
  if (v) props_().setProperty('HR_LIFF_ID', v); else props_().deleteProperty('HR_LIFF_ID');
  return { ok: true, liffId: v };
}
function hrLiffUser_(idToken) {
  var L = hrLiffId_();
  if (!L) throw new Error('ฝ่ายบุคคลยังไม่ได้ตั้งค่า LIFF');
  if (!idToken) throw new Error('กรุณาเปิดหน้านี้จากแอป LINE');
  var res = UrlFetchApp.fetch('https://api.line.me/oauth2/v2.1/verify', { method: 'post', payload: { id_token: String(idToken), client_id: L.split('-')[0] }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('ยืนยันตัวตน LINE ไม่ผ่าน — ปิดแล้วเปิดใหม่จากการ์ดในกลุ่ม');
  var j = JSON.parse(res.getContentText());
  return { id: j.sub, name: j.name || '' };
}
// มีสิทธิ์ไหม: อยู่ในรายชื่อผู้อนุมัติ · รายชื่อว่าง = ต้องเป็นสมาชิกกลุ่มแจ้งการลา
function hrLiffCan_(u) {
  var a = hrApprovers_(), gid = props_().getProperty('HR_LINE_GROUP');
  var hit = a.filter(function (x) { return x.userId === u.id; })[0];
  if (hit) return { can: true, name: hit.name || u.name };
  if (a.length) return { can: false, name: u.name };
  var nm = gid ? hrLineName_(gid, u.id) : 'LINE';
  return { can: nm !== 'LINE', name: nm !== 'LINE' ? nm : u.name };
}
// ข้อมูลที่หน้า LIFF แสดง (ไม่ต้องอ่านชีตพนักงาน) — เก็บไว้ใน cache ตอนส่งการ์ด เพื่อให้หน้าเปิดเร็ว
function hrLiffViewOf_(l, e, bal, std) {
  var o = { stdHours: std || 10 };
  return { id: l.id, status: l.status, approver: l.approver || '', decidedAt: String(l.decidedAt || '').slice(0, 16),
    name: e ? (e.fullName || '') + (e.nickname ? ' (' + e.nickname + ')' : '') : '', sub: e ? [e.position, e.group, e.building].filter(String).join(' · ') : '',
    type: HR_LEAVE_TYPES_[l.type] || l.type, dates: hrThDate_(l.dateFrom) + (l.dateTo && l.dateTo !== l.dateFrom ? ' – ' + hrThDate_(l.dateTo) : ''),
    amount: l.hours != null && l.hours !== '' ? hrFmtH_(l.hours, o) : l.days + ' วัน', reason: l.reason || '', by: l.filledBy || l.supervisor || '',
    files: purParseFiles_(l.files).length,
    bal: bal && bal.quota != null ? { left: hrFmtH_(bal.left, o), after: hrFmtH_(Math.round((bal.left - (Number(l.hours) || 0)) * 100) / 100, o), neg: bal.left - (Number(l.hours) || 0) < 0 } : null };
}
function hrLiffCachePut_(v) { try { CacheService.getScriptCache().put('hrlv_' + v.id, JSON.stringify(v), 21600); } catch (x) {} }
function hrLiffCacheGet_(id) { try { var t = CacheService.getScriptCache().get('hrlv_' + id); return t ? JSON.parse(t) : null; } catch (x) { return null; } }
// ข้อมูลล่าสุดของใบลา: อ่านแค่แท็บใบลา (สถานะ / ผู้อนุมัติ) + ข้อมูลคนจาก cache · ไม่มี cache = อ่านเต็ม
function hrLiffFresh_(ss, id, row) {
  var l = row || hrById_(purRead_(ss, 'hr_leaves'), id);
  if (!l) return null;
  var c = hrLiffCacheGet_(id);
  if (c) { c.status = l.status; c.approver = l.approver || ''; c.decidedAt = String(l.decidedAt || '').slice(0, 16); c.files = purParseFiles_(l.files).length; return c; }
  var st = hrSettings_(ss); l = hrLeaveOut_(l, st);
  var e = hrById_(hrPeople_(ss), l.empId), bal = null;
  try { if (e && l.status === 'รออนุมัติ') bal = hrBalance_(ss, e, String(l.dateFrom).slice(0, 4))[l.type] || null; } catch (x) {}
  var v = hrLiffViewOf_(l, e, bal, st.stdHours); hrLiffCachePut_(v); return v;
}
function hrLiffLoad(idToken, id, sig) {
  if (!id || sig !== hrSign_('view|' + id)) return { ok: false, error: 'ลิงก์ไม่ถูกต้อง' };
  hrRate_('liff', 200, 600);
  var u = hrLiffUser_(idToken), c = hrLiffCan_(u);
  var v = hrLiffFresh_(hrLiffBook_(findDept_('HR')), id);
  if (!v) return { ok: false, error: 'ไม่พบใบลานี้ (อาจถูกลบแล้ว)' };
  return { ok: true, can: c.can, me: c.name, leave: v };
}
// อนุมัติจากหน้า LIFF: ไม่ส่งการ์ดผลเข้ากลุ่มซ้ำ (ผู้ใช้ขอ 26/11/69 — ซ้ำซ้อน)
function hrLiffDecide(idToken, id, sig, act) {
  if (!id || sig !== hrSign_('view|' + id) || (act !== 'ok' && act !== 'no')) return { ok: false, error: 'ลิงก์ไม่ถูกต้อง' };
  hrRate_('liffd', 60, 600);
  var u = hrLiffUser_(idToken), c = hrLiffCan_(u);
  if (!c.can) return { ok: false, error: 'คุณไม่มีสิทธิ์อนุมัติการลา' };
  var dept = findDept_('HR'), r = hrDecideLeave_(dept, id, act === 'ok', c.name + ' (LINE)');
  if (!r.leave) { hrLiffCacheDrop_(id); return { ok: false, gone: true, error: 'ใบลานี้ถูกยกเลิก / ลบออกจากระบบแล้ว' }; }
  var v = hrLiffFresh_(hrLiffBook_(dept), id, r.leave);
  return { ok: true, decided: !!r.ok, already: !!r.already, can: true, me: c.name, leave: v };
}
function hrLiffInfo() { return { ok: true, liffId: hrLiffId_() }; }   // หน้า LIFF ต้องรู้ LIFF ID ก่อน liff.init (ไม่ใช่ความลับ)
function hrLiffBook_(dept) { hrRegister_(); return purBook_(dept); }   // ไม่ต้องตรวจตั้งค่า / สร้างแท็บแบบ hrBook_ (เร็วกว่า)

// ---- โหลดเร็ว (ผู้ใช้ขอ 26/11/69): หน้า LIFF ขอข้อมูลใบลาพร้อมกับเปิด LINE (ไม่ต้องรอยืนยันตัวตน) ----
// cache hrlv_<id> เก็บทั้งรายละเอียด + สถานะ · ทุกจุดที่แก้ / ลบ / ตัดสินใบลาจะอัปเดตหรือลบ cache นี้
function hrLiffCacheDrop_(id) { try { CacheService.getScriptCache().remove('hrlv_' + id); } catch (x) {} }
function hrLiffCacheStatus_(l) { var c = hrLiffCacheGet_(l.id); if (!c) return; c.status = l.status; c.approver = l.approver || ''; c.decidedAt = String(l.decidedAt || '').slice(0, 16); hrLiffCachePut_(c); }
// ผู้มีสิทธิ์แบบ hash (ให้หน้าเว็บเปิด / ปิดปุ่มเองได้ทันที — ตอนกดจริงเซิร์ฟเวอร์ตรวจ ID token อีกครั้ง)
function hrLiffApprHash_() {
  return hrApprovers_().map(function (a) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(a.userId)).map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('').slice(0, 24); });
}
function hrLiffView(id, sig) {
  if (!id || sig !== hrSign_('view|' + id)) return { ok: false, error: 'ลิงก์ไม่ถูกต้อง' };
  hrRate_('liffv', 300, 600);
  var v = hrLiffCacheGet_(id);
  if (!v) { v = hrLiffFresh_(hrLiffBook_(findDept_('HR')), id); if (!v) return { ok: false, error: 'ไม่พบใบลานี้ (อาจถูกลบแล้ว)' }; }
  return { ok: true, leave: v, ah: hrLiffApprHash_() };
}
// ตรวจสถานะล่าสุดจากชีต (หน้า LIFF เรียกต่อจาก hrLiffView ในพื้นหลัง) — ใบลาที่ถูกลบ / ตัดสินแล้วจะไม่ค้างเป็น "รออนุมัติ"
function hrLiffStatus(id, sig) {
  if (!id || sig !== hrSign_('view|' + id)) return { ok: false, error: 'ลิงก์ไม่ถูกต้อง' };
  hrRate_('liffs', 300, 600);
  var l = hrById_(purRead_(hrLiffBook_(findDept_('HR')), 'hr_leaves'), id);
  if (!l) { hrLiffCacheDrop_(id); return { ok: true, gone: true }; }
  hrLiffCacheStatus_(l);
  return { ok: true, status: l.status, approver: l.approver || '', decidedAt: String(l.decidedAt || '').slice(0, 16), files: purParseFiles_(l.files).length };
}
