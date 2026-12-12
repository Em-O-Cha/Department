// ==================== ฝ่ายบุคคล — เช็คพนักงานรายวัน (ตารางจำนวนพนักงาน + คนลา) → ส่งภาพตารางเข้า LINE ====================
//
// หน้าเว็บ (hrdaily.js) คีย์คนลาประจำวัน: แตะชื่อในแต่ละฝ่ายงาน → ประเภทการลา + เหตุผล (ชื่อหายจากช่อง "ชื่อ" ไปอยู่ช่อง "การลา")
// ฝ่ายงานที่ไม่มีรายชื่อ (พนักงานผลิตประจำ / ทดลองงาน / job) กรอกจำนวนเอง + เพิ่มชื่อคนลาเอง
// จำนวนพนักงานนับทั้งหมด (รวมคนลา) ตามที่ผู้ใช้เลือก 19/11/69
// แท็บ "เช็คพนักงานรายวัน" (1 แถว = 1 วัน, ข้อมูลเป็น JSON) · ฝ่ายงาน + รายชื่อตั้งต้นเก็บใน hr_settings: dailyRoles
// LINE: ใช้บอทฝ่ายบัญชี (ACC_LINE_TOKEN) · กลุ่มของ HR เอง (HR_DAILY_GROUP) ผูก/เปลี่ยนได้ด้วย "ตั้งค่ากลุ่ม บุคคล <รหัส>" (รหัส HR_DAILY_SETUP ใช้ครั้งเดียว)
// ยังไม่ผูกกลุ่มของ HR → ส่งเข้ากลุ่มเดียวกับฝ่ายบัญชี/ฝ่ายผลิต (ACC_LINE_GROUP) เหมือนเดิม (ผู้ใช้ขอปุ่มเปลี่ยนกลุ่ม 19/11/69)
// ภาพตารางสร้างในเบราว์เซอร์ (html2canvas) → PNG ในโฟลเดอร์ฝ่าย / "รายงานเช็คพนักงาน"

var HRD_TABLE_ = { tab: 'เช็คพนักงานรายวัน', cols: [
  ['id', 'รหัสวัน'], ['day', 'วันที่'], ['data', 'ข้อมูล (JSON)'], ['total', 'พนักงานทั้งหมด'], ['leaveCount', 'ลางาน (คน)'], ['resign', 'ลาออก (คน)'],
  ['imgUrl', 'ภาพตาราง (LINE)'], ['sentAt', 'ส่ง LINE เมื่อ'], ['updatedAt', 'แก้ไขล่าสุด']] };
// ตั้งต้นจากไฟล์ของผู้ใช้ "เช็คพนักงาน" (19/11/69) · names ว่าง = กรอกจำนวนเอง
var HRD_ROLES_DEFAULT_ = [
  { role: 'พนักงานผลิตประจำ', names: '', count: 11 },
  { role: 'QC', names: 'แป้ง, ลูกศร, จอย, จี, ปลา' },
  { role: 'ช่าง', names: 'วิสูตร' },
  { role: 'แม่บ้าน', names: 'คิมมาซุย, เปียว จี, แตะ แตะ เอม, เอ วีน, ซาน ปรี ปรี พิว, แปอีสอง' },
  { role: 'พนักงานทดลองงาน', names: '', count: 28 },
  { role: 'job', names: '', count: 23 },
  { role: 'หัวหน้าผลิต', names: 'โมเม' },
  { role: 'หัวหน้าไลน์ผลิต', names: 'พุฒ, เมย์G3, ไข่มุก, โน้ต' },
  { role: 'หัวหน้า QA', names: 'กิ้ง' },
  { role: 'QA', names: 'แป๊ะฉ่าย' },
  { role: 'หัวหน้า QC', names: 'มายด์, แตงโม' },
  { role: 'ผู้ช่วย/ฝ่ายจัดซื้อ', names: 'ตาล (ผู้ช่วยเนย)' },
  { role: 'เช็คเกอร์ / คลังสินค้า', names: 'เจมมี่ (ผู้ช่วยพี่ก้อย)' },
  { role: 'พนักงานออฟฟิศ', names: 'พี่นะห์, พี่เตย, เนย, มิ้ว, ผิงผิง, พี่ก้อย, พี่ปุ๊ก, ป๊อป, เมย์, เบนซ์, พี่ต้อย, ดา, ตุ๊กตา' },
  { role: 'ผู้ช่วย/RD', names: 'พลอย (ผู้ช่วยพี่เตย)' },
  { role: 'ผู้บริหาร', names: 'พี่เก้' },
  { role: 'ผู้บริหาร', names: 'คุณอเล็ก' }
];
var HRD_LEAVE_TYPES_ = ['ลาป่วย', 'ลากิจ', 'ลากิจไม่รับค่าจ้าง', 'ลาพักร้อน', 'ลาวันเกิด', 'ลาไม่แจ้ง', 'ขาดงาน', 'ลาคลอด', 'อื่น ๆ'];

function hrdBook_(dept) { var ss = hrBook_(dept); PUR_TABLES_.hr_daily = HRD_TABLE_; PUR_NUM_KEYS_.total = 1; PUR_NUM_KEYS_.leaveCount = 1; PUR_NUM_KEYS_.resign = 1; return ss; }
function hrdClean_(v, max) { return purClean_(v, max || 80); }
function hrdRoles_(ss) {
  var row = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'dailyRoles'; })[0], list = null;
  try { list = row ? JSON.parse(row.value || '[]') : null; } catch (e) { list = null; }
  return (Array.isArray(list) && list.length ? list : HRD_ROLES_DEFAULT_).map(hrdCleanRole_).filter(function (r) { return r.role; });
}
function hrdCleanRole_(r) {
  var names = String((r && r.names) || '').split(/[,\n]+/).map(function (n) { return hrdClean_(n, 60); }).filter(String);
  return { role: hrdClean_(r && r.role, 60), names: names.join(', '), count: names.length ? names.length : Math.max(0, Math.round(Number(r && r.count) || 0)) };
}
function hrdLineInfo_() {
  var p = props_(), own = !!p.getProperty('HR_DAILY_GROUP'), acc = !!p.getProperty('ACC_LINE_GROUP');
  return { token: !!p.getProperty('ACC_LINE_TOKEN'), group: own || acc, own: own, accGroup: acc,
    setupCode: hrProp_('HR_DAILY_SETUP', hrSetupCode_), botName: hrdBotName_() };
}
function hrdGroup_() { var p = props_(); return p.getProperty('HR_DAILY_GROUP') || p.getProperty('ACC_LINE_GROUP') || ''; }
// ชื่อบอทฝ่ายบัญชี (ให้รู้ว่าต้องเชิญบอทตัวไหนเข้ากลุ่ม) — แคช 6 ชม.
function hrdBotName_() {
  try {
    var token = props_().getProperty('ACC_LINE_TOKEN'); if (!token) return '';
    var nk = 'acc_bot_name_' + lineTokKey_(token), c = CacheService.getScriptCache(), n = c.get(nk);
    if (n) return n;
    var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/info', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return '';
    n = JSON.parse(res.getContentText()).displayName || '';
    if (n) c.put(nk, n, 21600);
    return n;
  } catch (e) { return ''; }
}
// สถานะ LINE (หน้าเว็บกด "ตรวจสอบ" หลังพิมพ์คำสั่งในกลุ่ม) · fresh = ขอรหัสใหม่
function hrDailyLineInfo(token, fresh) {
  requireHr_(token);
  if (fresh) props_().setProperty('HR_DAILY_SETUP', hrSetupCode_());
  return { ok: true, line: hrdLineInfo_() };
}
function hrDailyLineTest(token) {
  requireHr_(token);
  var tok = props_().getProperty('ACC_LINE_TOKEN'), group = hrdGroup_();
  if (!tok || !group) return { ok: false, error: 'ยังไม่ได้ผูกกลุ่ม LINE' };
  var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + tok }, payload: JSON.stringify({ to: group, messages: [{ type: 'text', text: '✅ ทดสอบการเชื่อมต่อ: ฝ่ายบุคคล ส่งตารางเช็คพนักงานรายวันเข้ากลุ่มนี้' }] }) });
  return res.getResponseCode() === 200 ? { ok: true } : { ok: false, error: 'LINE ตอบกลับ ' + res.getResponseCode() };
}
// webhook (บอทฝ่ายบัญชี): "ตั้งค่ากลุ่ม บุคคล <รหัส>" → กลุ่มนี้รับตารางเช็คพนักงาน · Acc.gs ส่งเฉพาะข้อความคำสั่งนี้มา
function hrdIsCommand_(ev) { return ev && ev.type === 'message' && ev.message && ev.message.type === 'text' && /^ตั้ง(ค่า)?\s*กลุ่ม\s*(บุคคล|HR)/i.test(String(ev.message.text).trim()); }
function hrdLineCommand_(ev) {
  var gid = (ev.source || {}).groupId || '', text = String(ev.message.text).trim();
  var m = text.match(/^ตั้งค่ากลุ่ม\s*(?:บุคคล|HR)\s+([A-Z0-9]{8})$/i);
  if (!m) { accLineReply_(ev.replyToken, 'พิมพ์ให้ตรงรูปแบบนี้ค่ะ\nตั้งค่ากลุ่ม บุคคล <รหัส 8 ตัว>\n(คัดลอกได้จากระบบฝ่ายบุคคล → เช็คพนักงานรายวัน → เปลี่ยนกลุ่ม LINE)'); return; }
  if (!gid) { accLineReply_(ev.replyToken, 'พิมพ์คำสั่งนี้ในกลุ่ม LINE ที่ต้องการให้รับตาราง (ไม่ใช่ในแชทส่วนตัว)'); return; }
  hrRate_('hrdbind', 10, 3600);
  if (m[1].toUpperCase() !== hrProp_('HR_DAILY_SETUP', hrSetupCode_)) { accDiagLog_({ ev: 'command', group: true, result: 'HR รหัสไม่ถูกต้อง' }); accLineReply_(ev.replyToken, 'รหัสตั้งค่าไม่ถูกต้อง (รหัสใช้ได้ครั้งเดียว — คัดลอกรหัสล่าสุดจากหน้าเช็คพนักงานรายวันอีกครั้ง)'); return; }
  props_().setProperty('HR_DAILY_GROUP', gid);
  props_().setProperty('HR_DAILY_SETUP', hrSetupCode_());
  accDiagLog_({ ev: 'command', group: true, result: 'HR ผูกกลุ่มแล้ว' });
  accLineReply_(ev.replyToken, '✅ ตั้งกลุ่มนี้เป็นกลุ่มรับตารางเช็คพนักงานรายวันของฝ่ายบุคคลแล้ว\nกด "ดูภาพ & ส่ง LINE" ในระบบ ตารางจะขึ้นในกลุ่มนี้');
}
// วันนั้น: ข้อมูลที่บันทึกไว้ หรือ (ยังไม่มี) ตั้งต้นจากรายชื่อ + จำนวนล่าสุดของฝ่ายที่กรอกจำนวนเอง
function hrDailyLoad(token, date) {
  var dept = requireHr_(token), ss = hrReadBook_(dept, function () { hrPrepDaily_(); hrPrepJob_(); hrPrepTime_(); }), d = accDate_(date) || purToday_();
  // รหัสแถว = "D" + yyyy-MM-dd (ข้อความ — ถ้าเป็นวันที่ล้วน ชีตจะแปลงเป็นค่าวันที่แล้วเทียบไม่ได้)
  var all = purRead_(ss, 'hr_daily').filter(function (x) { return /^D\d{4}-\d{2}-\d{2}$/.test(String(x.id)); }).map(function (x) { x.d = String(x.id).slice(1); return x; })
    .sort(function (a, b) { return b.d.localeCompare(a.d); });
  var row = all.filter(function (x) { return x.d === d; })[0], day = null;
  if (row) { try { day = JSON.parse(row.data || 'null'); } catch (e) { day = null; } }
  // แถวที่มีแค่เหตุผลมาสาย (ใส่จากหน้าลงเวลาเข้า-ออก ก่อนบันทึกเช็คพนักงานวันนั้น) ไม่นับเป็นวันที่บันทึกแล้ว
  var hasRoles = function (x) { try { var o = JSON.parse(x.data || '{}'); return !!(o.roles && o.roles.length); } catch (e) { return false; } };
  var prev = all.filter(function (x) { return x.d < d && hasRoles(x); })[0], lastCounts = {};
  if (prev) { try { (JSON.parse(prev.data || '{}').roles || []).forEach(function (r) { if (!r.names || !r.names.length) lastCounts[r.role] = hrdNet_(r); }); } catch (e) {} }
  var recs = hrdRecords_(ss, d);
  return { ok: true, today: purToday_(), date: d, roles: hrdRoles_(ss), day: day, sentAt: row ? row.sentAt : '', lastCounts: lastCounts,
    days: all.filter(hasRoles).slice(0, 14).map(function (x) { return { date: x.d, total: x.total, leaveCount: x.leaveCount, sentAt: x.sentAt }; }),
    leaveTypes: HRD_LEAVE_TYPES_, line: hrdLineInfo_(), records: recs, roleMap: hrdRoleMap_(ss), noClock: hrdNoClock_(ss, d, recs), why: hrdWhyList_(ss) };
}
// ช่อง "ไม่ลงเวลา" ในตารางเช็คพนักงาน (ผู้ใช้ขอ 4/12/69): คนที่ HR ติ๊กให้ใช้ลงเวลาด้วยใบหน้า (clockCfg.emps) ที่ยังทำงานอยู่
// วันทำงานนั้นไม่มีเวลาเข้า / ออกเลย (ทั้งสแกนหน้าและสแกนนิ้วที่จับคู่ไว้) และไม่ได้ลา / ขาด (มีบันทึกในระบบการลา)
// วันหยุด / วันในอนาคต = ไม่แสดง · วันนี้ = ยังไม่ลงเวลาถึงตอนนี้
function hrdNoClock_(ss, d, recs) {
  try {
    if (d > purToday_()) return { on: true, future: true, list: [], late: [] };
    var cfg = hrcCfg_(ss), tm = hrtMap_(ss), done = {}, away = {}, people = {}, byEmp = {};
    hrPeople_(ss).forEach(function (e) { people[e.id] = e; });
    var who = function (id, extra) { var e = people[id]; return Object.assign({ empId: String(id), job: !!e.isJob, nick: String(e.nickname || ''), full: String(e.fullName || '') }, extra || {}); };
    purRead_(ss, 'hr_time').forEach(function (r) {
      if (purDate_(r.date) !== d) return;
      var id = r.empId || tm[r.machineId];
      if (!id) return;
      (byEmp[id] = byEmp[id] || []).push(r);
      if (hrtTime_(r.timeIn) || hrtTime_(r.timeOut)) done[id] = 1;
    });
    (recs || []).forEach(function (x) { if (!x.late) away[x.empId] = 1; });
    // มาสายจากเวลาสแกนโดยตรง (หน้า + นิ้วที่จับคู่ไว้ รวมแบบเข้าเร็วสุด) — ขึ้นแม้รายการมาสายในหน้าการลาถูกลบ (ผู้ใช้ขอ 4/12/69)
    var late = Object.keys(byEmp).filter(function (id) { return people[id] && !away[id]; }).map(function (id) {
      var m = hrtMergeDay_(byEmp[id].map(function (r) { return Object.assign({}, r, { timeIn: hrtTime_(r.timeIn), timeOut: hrtTime_(r.timeOut) }); }));
      var ok = m && m.dayStatus !== 'วันหยุด' && !(m.kind && m.kind !== 'ok') && Number(m.lateMin) > 0;
      return ok ? who(id, { minutes: Math.round(Number(m.lateMin)) }) : null;
    }).filter(Boolean);
    if (!cfg.emps.length) return { on: false, list: [], late: late };
    // วันทำงานของแต่ละคน: คนที่มีเวลาทำงานเฉพาะ (หน้าตั้งค่าลงเวลา) = ตามวันของคนนั้น · คนอื่น = ชั่วโมงทำงานของบริษัทวันนั้น > 0 (ผู้ใช้ขอ 7/12/69)
    var wd = purToDate_(d).getDay(), hrs = hrDayHours_(hrSettings_(ss));
    var on = cfg.emps.filter(function (id) { var s = hrcSchedOf_(cfg, id); return s ? !!(s.days || [])[wd] : hrs[wd] > 0; });
    if (!on.length) return { on: true, holiday: true, list: [], late: late };
    // วันนี้: ยังไม่ถึงเวลาเข้างานของคนนั้น (เช่น มิ้ว เข้า 10:00) = ยังไม่นับว่าไม่ลงเวลา (ผู้ใช้ขอ 8/12/69)
    var isToday = d === purToday_(), now = purNow_().slice(11, 16);
    var notYet = function (id) { if (!isToday) return false; var t = hrcDay_(cfg, d, id).inT; return !!t && t > now; };
    return { on: true, today: isToday, late: late, list: on.filter(function (id) { var e = people[id]; return e && hrActive_(e) && !done[id] && !away[id] && !notYet(id); }).map(function (id) { return who(id); }) };
  } catch (e) { return { on: false, list: [], late: [], error: String(e.message || e) }; }
}
// คนที่ไม่มีชื่อในตาราง (เช่น พนักงานไลน์ผลิตที่อยู่ในฝ่ายงานแบบกรอกจำนวน): HR เลือกฝ่ายงานครั้งแรกแล้วระบบจำไว้ (ผู้ใช้ถาม 20/11/69)
// hr_settings "dailyRoleMap" = { empId: ชื่อฝ่ายงาน } → ครั้งต่อไปใบลาของคนนี้เข้าแถวนั้นเอง
function hrdRoleMap_(ss) {
  var row = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'dailyRoleMap'; })[0];
  try { var m = JSON.parse((row && row.value) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; }
}
function hrDailyRoleMap(token, empId, role) {
  var dept = requireHr_(token);
  return purLocked_(function () {
    var ss = hrdBook_(dept), m = hrdRoleMap_(ss), id = purClean_(empId, 40), r = hrdClean_(role, 60);
    if (!id) return { ok: false, error: 'ไม่พบพนักงาน' };
    if (r) m[id] = r; else delete m[id];
    var row = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'dailyRoleMap'; })[0] || { id: 'dailyRoleMap' };
    row.value = JSON.stringify(m); purWrite_(ss, 'hr_settings', row);
    return { ok: true, roleMap: m };
  });
}
// จำนวนพนักงานของฝ่าย = จำนวนตั้งต้น − คนลาออก (หักออก 19/11/69) · คนลายังนับรวม · วันถัดไปฝ่ายที่กรอกจำนวนตั้งต้นจากยอดหลังหัก
function hrdNet_(r) { return Math.max(0, (Number(r.count) || 0) - ((r.resigns && r.resigns.length) || 0)); }
// ขาด / ลา / มาสาย ของวันนั้นจากระบบการลา (รวมคำขอที่ยังรออนุมัติ — ผู้ใช้ขอ 19/11/69) → หน้าเว็บใส่ในตารางเช็คพนักงานให้เอง
function hrdRecords_(ss, d) {
  var emps = {}; hrPeople_(ss).forEach(function (e) { emps[e.id] = e; });   // รวมพนักงาน Job
  return purRead_(ss, 'hr_leaves').filter(function (l) { return l.status !== 'ไม่อนุมัติ' && l.dateFrom <= d && (l.dateTo || l.dateFrom) >= d; }).map(function (l) {
    var e = emps[l.empId] || {};
    return { id: l.id, empId: String(l.empId || ''), job: !!e.isJob, nick: String(e.nickname || ''), full: String(e.fullName || ''), type: HR_LEAVE_TYPES_[l.type] || l.type, late: l.type === 'late',
      minutes: Number(l.minutes) || 0, reason: String(l.reason || ''), pending: l.status === 'รออนุมัติ' };
  }).filter(function (x) { return x.nick || x.full; });
}
function hrdCleanDay_(day) {
  day = day || {};
  var roles = (Array.isArray(day.roles) ? day.roles : []).slice(0, 60).map(function (r) {
    var names = (Array.isArray(r.names) ? r.names : []).slice(0, 80).map(function (n) { return hrdClean_(n, 60); }).filter(String);
    var leaves = (Array.isArray(r.leaves) ? r.leaves : []).slice(0, 80).map(function (l) {
      return { name: hrdClean_(l.name, 60), type: hrdClean_(l.type, 30) || 'ลา', reason: hrdClean_(l.reason, 120), src: hrdClean_(l.src, 40) };
    }).filter(function (l) { return l.name; });
    var resigns = (Array.isArray(r.resigns) ? r.resigns : []).slice(0, 80).map(function (x) {
      return { name: hrdClean_(x && x.name, 60), reason: hrdClean_(x && x.reason, 120) };
    }).filter(function (x) { return x.name; });
    var count = names.length ? names.length : Math.max(0, Math.round(Number(r.count) || 0));
    return { role: hrdClean_(r.role, 60), names: names, count: count, leaves: leaves, resigns: resigns, note: hrdClean_(r.note, 120) };
  }).filter(function (r) { return r.role; });
  // ลาออก: รายชื่อในแต่ละฝ่ายงาน (roles[].resigns, แสดงในช่องหมายเหตุ) — จำนวน = จำนวนชื่อ
  // ข้อมูลเก่า: resignNames (รวมทั้งวัน) / ตัวเลขอย่างเดียว ยังนับให้
  var resignNames = (Array.isArray(day.resignNames) ? day.resignNames : []).slice(0, 80).map(function (n) { return hrdClean_(n, 60); }).filter(String);
  var named = roles.reduce(function (s, r) { return s + r.resigns.length; }, 0) + resignNames.length;
  var skipSrc = (Array.isArray(day.skipSrc) ? day.skipSrc : []).slice(0, 200).map(function (x) { return hrdClean_(x, 40); }).filter(String);   // บันทึกการลาที่ HR เอาออกจากตาราง (ไม่ใส่กลับ)
  var finger = (Array.isArray(day.finger) ? day.finger : []).slice(0, 200).map(function (x) { return hrdClean_(x, 40); }).filter(String);   // คนที่ HR ติ๊กว่าสแกนนิ้วแล้ว (ไม่ขึ้นในช่องไม่ลงเวลา, ผู้ใช้ขอ 8/12/69)
  // เหตุผลมาสาย / ไม่ลงเวลา ต่อคน {empId หรือ 'n:ชื่อ': {l, n}} (ผู้ใช้ขอ 10/12/69)
  var why = {}, wk = day.why && typeof day.why === 'object' ? Object.keys(day.why).slice(0, 200) : [];
  wk.forEach(function (k) { var o = day.why[k] || {}, l = hrdClean_(o.l, 120), n = hrdClean_(o.n, 120), kk = hrdClean_(k, 70); if (kk && (l || n)) { why[kk] = {}; if (l) why[kk].l = l; if (n) why[kk].n = n; } });
  return { roles: roles, resignNames: resignNames, skipSrc: skipSrc, finger: finger, why: why, resign: named || Math.max(0, Math.round(Number(day.resign) || 0)) };
}
function hrDailySave(token, date, day) {
  var dept = requireHr_(token), d = accDate_(date);
  if (!d) return { ok: false, error: 'วันที่ไม่ถูกต้อง' };
  var c = hrdCleanDay_(day), keepWhy = !!(day && day.whySrv);
  if (!c.roles.length) return { ok: false, error: 'ไม่มีข้อมูล' };
  return purLocked_(function () {
    var ss = hrdBook_(dept), row = purRead_(ss, 'hr_daily').filter(function (x) { return x.id === 'D' + d; })[0] || { id: 'D' + d };
    // เหตุผลมาสาย / ไม่ลงเวลา บันทึกทีละคนด้วย hrDailySetWhy (หน้าเช็คพนักงาน + หน้าลงเวลาเข้า-ออก) → ใช้ค่าที่อยู่ในระบบ ไม่ทับด้วยของหน้าเว็บ
    if (keepWhy) { try { c.why = (JSON.parse(row.data || '{}').why) || {}; } catch (e) { c.why = {}; } }
    row.day = cpSlash_(d);
    row.data = JSON.stringify(c);
    row.total = c.roles.reduce(function (s, r) { return s + hrdNet_(r); }, 0);
    row.leaveCount = c.roles.reduce(function (s, r) { return s + r.leaves.filter(function (l) { return l.type !== 'มาสาย'; }).length; }, 0);   // มาสายไม่นับเป็นลา
    row.resign = c.resign; row.updatedAt = purNow_();
    purWrite_(ss, 'hr_daily', row);
    purLogWrite_(ss, 'บันทึกเช็คพนักงานรายวัน', 'hr_daily', d, 'ทั้งหมด ' + row.total + ' · ลา ' + row.leaveCount);
    return { ok: true, total: row.total, leaveCount: row.leaveCount };
  });
}
// แก้ฝ่ายงาน / รายชื่อตั้งต้น
function hrDailySaveRoles(token, roles) {
  var dept = requireHr_(token);
  var list = (Array.isArray(roles) ? roles : []).slice(0, 60).map(hrdCleanRole_).filter(function (r) { return r.role; });
  if (!list.length) return { ok: false, error: 'ต้องมีฝ่ายงานอย่างน้อย 1 รายการ' };
  return purLocked_(function () {
    var ss = hrdBook_(dept), row = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'dailyRoles'; })[0] || { id: 'dailyRoles' };
    row.value = JSON.stringify(list);
    purWrite_(ss, 'hr_settings', row);
    purLogWrite_(ss, 'แก้ฝ่ายงาน/รายชื่อ (เช็คพนักงาน)', 'hr_settings', 'dailyRoles', list.length + ' ฝ่ายงาน');
    return { ok: true, roles: list };
  });
}
// โฟลเดอร์เก็บภาพตาราง: โฟลเดอร์ฝ่ายบุคคล / "รายงานเช็คพนักงาน" — ถ้ายังไม่ได้ตั้งหรือเปิดไม่ได้ ใช้ Drive ของบัญชีกลาง
// (ส่ง LINE ได้เสมอ 19/11/69: เดิมโยน error แล้วหน้าเว็บขึ้นแค่ "เชื่อมต่อไม่ได้")
function hrdFolder_(dept, central) {
  var folderId = central ? '' : deptConfig_(dept.key).folderId, parent = null, name = 'รายงานเช็คพนักงาน';
  if (folderId) try { parent = DriveApp.getFolderById(folderId); parent.getName(); } catch (e) { parent = null; }
  if (!parent) { parent = DriveApp.getRootFolder(); name = 'รายงานเช็คพนักงาน (ฝ่ายบุคคล)'; }
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function hrDailySendLine(token, date, png, ratio) {
  var dept = requireHr_(token), d = accDate_(date);
  if (!d) return { ok: false, error: 'วันที่ไม่ถูกต้อง' };
  if (!png || typeof png !== 'string' || png.length > 6000000 || !/^[A-Za-z0-9+\/=]+$/.test(png)) return { ok: false, error: 'สร้างภาพตารางไม่สำเร็จ' };
  var tok = props_().getProperty('ACC_LINE_TOKEN'), group = hrdGroup_();
  if (!tok) return { ok: false, error: 'ยังไม่ได้ตั้งบอท LINE (ใช้บอทของฝ่ายบัญชี)' };
  if (!group) return { ok: false, error: 'ยังไม่ได้ผูกกลุ่ม LINE — กด "เปลี่ยนกลุ่ม LINE" แล้วพิมพ์คำสั่งในกลุ่มก่อน' };
  try { return hrdSendLine_(dept, d, png, ratio, tok, group); }
  catch (e) { Logger.log('hrDailySendLine ' + e); return { ok: false, error: 'ส่ง LINE ไม่สำเร็จ: ' + String(e && e.message || e).slice(0, 200) }; }
}
function hrdSendLine_(dept, d, png, ratio, tok, group) {
  return purLocked_(function () {
    var ss = hrdBook_(dept), row = purRead_(ss, 'hr_daily').filter(function (x) { return x.id === 'D' + d; })[0];
    if (!row) return { ok: false, error: 'บันทึกข้อมูลวันนี้ก่อนส่ง' };
    var old = String(row.imgUrl || '').match(/[-\w]{25,}/);
    if (old) try { DriveApp.getFileById(old[0]).setTrashed(true); } catch (e) {}
    // ภาพต้องแชร์แบบมีลิงก์ LINE ถึงเปิดได้ — โฟลเดอร์ HR (บัญชี HR เป็นเจ้าของ) ไม่ให้คนอื่นแชร์ลิงก์ (19/11/69: "Access denied: DriveApp")
    // → แชร์ไม่ได้ให้ย้ายไปเก็บใน Drive ของบัญชีกลางแทน
    var blob = Utilities.newBlob(Utilities.base64Decode(png), 'image/png', 'เช็คพนักงาน ' + d + '.png'), f = hrdFolder_(dept).createFile(blob);
    try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
    catch (e) {
      try { f.setTrashed(true); } catch (e2) {}
      f = hrdFolder_(dept, true).createFile(blob);
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
    var url = 'https://lh3.googleusercontent.com/d/' + f.getId(), dd = cpSlash_(d);
    var rt = /^\d{2,5}:\d{2,5}$/.test(String(ratio)) ? String(ratio) : '3:4';
    var msg = { type: 'flex', altText: 'จำนวนพนักงาน วันที่ ' + dd + ' · ทั้งหมด ' + row.total + ' คน · ลา ' + row.leaveCount + ' คน',
      contents: { type: 'bubble', size: 'giga', hero: { type: 'image', url: url, size: 'full', aspectRatio: rt, aspectMode: 'fit', backgroundColor: '#FFFFFF', action: { type: 'uri', uri: url } } } };
    var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + tok }, payload: JSON.stringify({ to: group, messages: [msg] }) });
    row.imgUrl = url;
    if (res.getResponseCode() !== 200) { purWrite_(ss, 'hr_daily', row); return { ok: false, error: 'LINE ตอบกลับ ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 150) }; }
    row.sentAt = purNow_();
    purWrite_(ss, 'hr_daily', row);
    purLogWrite_(ss, 'ส่ง LINE เช็คพนักงาน', 'hr_daily', d, 'ทั้งหมด ' + row.total + ' · ลา ' + row.leaveCount);
    return { ok: true, sentAt: row.sentAt };
  });
}

// ---------- เหตุผลมาสาย / ไม่ลงเวลา (ผู้ใช้ขอ 10/12/69) ----------
// รายการเหตุผลให้กดเลือก แก้ / เพิ่มเองได้ในหน้าเช็คพนักงานรายวัน (hr_settings "dailyWhy")
// มาสายที่เลือกเหตุผลจากรายการ = มาสายมีเหตุจำเป็น → ไม่นับในตารางพนักงานลาหยุด (hrDailyLateOkList)
var HRD_WHY_DEFAULT_ = {
  l: ['ฝนตกหนักทำให้รถติด', 'เกิดอุบัติเหตุบนท้องถนนทำให้รถติด', 'รถติดไม่ทราบสาเหตุ', 'เกิดอุบัติเหตุระหว่างมาทำงาน', 'รถเสีย-รถพัง ระหว่างมาทำงาน'],
  n: ['ลืมสแกน', 'มือถือมีปัญหา', 'ทำงานนอกสถานที่', 'สแกนไม่ผ่าน']
};
function hrdWhyList_(ss) {
  var row = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'dailyWhy'; })[0], o = null;
  try { o = row ? JSON.parse(row.value || 'null') : null; } catch (e) { o = null; }
  var pick = function (a, d) { return Array.isArray(a) ? a.map(function (x) { return hrdClean_(x, 80); }).filter(String).slice(0, 30) : d.slice(); };
  return { l: pick(o && o.l, HRD_WHY_DEFAULT_.l), n: pick(o && o.n, HRD_WHY_DEFAULT_.n) };
}
function hrDailySaveWhy(token, list) {
  var dept = requireHr_(token);
  list = list || {};
  return purLocked_(function () {
    var ss = hrdBook_(dept), uniq = function (a) { var s = {}; return (Array.isArray(a) ? a : []).map(function (x) { return hrdClean_(x, 80); }).filter(function (x) { if (!x || s[x]) return false; s[x] = 1; return true; }).slice(0, 30); };
    var o = { l: uniq(list.l), n: uniq(list.n) };
    var row = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'dailyWhy'; })[0] || { id: 'dailyWhy' };
    row.value = JSON.stringify(o); purWrite_(ss, 'hr_settings', row);
    purLogWrite_(ss, 'แก้รายการเหตุผลมาสาย / ไม่ลงเวลา', 'hr_settings', 'dailyWhy', 'มาสาย ' + o.l.length + ' · ไม่ลงเวลา ' + o.n.length);
    return { ok: true, why: o };
  });
}
// วันที่ × พนักงานที่ HR เลือกเหตุผลมาสายจากรายการในหน้าเช็คพนักงานรายวัน ของเดือน ym → {date: [empId]}
function hrdLateOk_(ss, ym) {
  var list = hrdWhyList_(ss).l, out = {};
  purRead_(ss, 'hr_daily').forEach(function (x) {
    var id = String(x.id || ''); if (!/^D\d{4}-\d{2}-\d{2}$/.test(id) || id.slice(1, 8) !== ym) return;
    var day = null; try { day = JSON.parse(x.data || 'null'); } catch (e) { day = null; }
    var w = day && day.why; if (!w) return;
    Object.keys(w).forEach(function (k) { if (/^n:/.test(k) || !w[k] || !w[k].l || list.indexOf(w[k].l) < 0) return; (out[id.slice(1)] = out[id.slice(1)] || []).push(k); });
  });
  return out;
}
function hrDailyLateOkList(token, ym) {
  var dept = requireHr_(token), m = String(ym || '').slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(m)) return { ok: false, error: 'เดือนไม่ถูกต้อง' };
  var ss = hrReadBook_(dept, function () { hrPrepDaily_(); });
  return { ok: true, ym: m, days: hrdLateOk_(ss, m) };
}

// ใส่ / ลบเหตุผลของคนเดียว (ผู้ใช้ขอ 10/12/69: หน้าลงเวลาเข้า-ออก ใส่เหตุผลมาสายได้เหมือนหน้าเช็คพนักงานรายวัน — เก็บที่เดียวกัน)
// key = รหัสพนักงาน (หรือ "n:ชื่อ") · f = 'l' มาสาย / 'n' ไม่ลงเวลา · ยังไม่มีแถวของวันนั้น = สร้างแถวที่มีแค่เหตุผล (roles ว่าง)
function hrDailySetWhy(token, date, key, f, text) {
  var dept = requireHr_(token), d = accDate_(date), k = hrdClean_(key, 70), v = hrdClean_(text, 120);
  if (!d) return { ok: false, error: 'วันที่ไม่ถูกต้อง' };
  if (!k || (f !== 'l' && f !== 'n')) return { ok: false, error: 'ข้อมูลไม่ครบ' };
  return purLocked_(function () {
    var ss = hrdBook_(dept), row = purRead_(ss, 'hr_daily').filter(function (x) { return x.id === 'D' + d; })[0], day = null;
    if (row) { try { day = JSON.parse(row.data || 'null'); } catch (e) { day = null; } }
    if (!row) row = { id: 'D' + d, day: cpSlash_(d) };
    if (!day || typeof day !== 'object') day = { roles: [] };
    var w = day.why && typeof day.why === 'object' && !Array.isArray(day.why) ? day.why : {}, o = w[k] || {};
    if ((o[f] || '') === v) return { ok: true, why: w, same: true };
    if (v) o[f] = v; else delete o[f];
    if (o.l || o.n) w[k] = o; else delete w[k];
    day.why = w; row.data = JSON.stringify(day); row.updatedAt = purNow_();
    purWrite_(ss, 'hr_daily', row);
    purLogWrite_(ss, (f === 'l' ? 'เหตุผลมาสาย' : 'เหตุผลไม่ลงเวลา') + (v ? '' : ' (ลบ)'), 'hr_daily', d, k + (v ? ' · ' + v : ''));
    // ประวัติลงเวลาในหน้าลงเวลาที่คำนวณไว้ใน Supabase ต้องคำนวณใหม่ (เหตุผลไม่นับสายแสดงในหน้าประวัติ 12/12/69)
    if (f === 'l') try { props_().setProperty('HRC_LV', String(Date.now())); hrcePushMeta_(); } catch (e) {}
    return { ok: true, why: w };
  });
}
// เหตุผลของช่วงวันที่ → { date: { key: {l, n} } } (หน้าลงเวลาเข้า-ออก)
function hrdWhyRange_(ss, from, to) {
  var out = {};
  purRead_(ss, 'hr_daily').forEach(function (x) {
    var id = String(x.id || ''); if (!/^D\d{4}-\d{2}-\d{2}$/.test(id)) return;
    var dd = id.slice(1); if (dd < from || dd > to) return;
    var day = null; try { day = JSON.parse(x.data || 'null'); } catch (e) { day = null; }
    if (day && day.why && typeof day.why === 'object' && Object.keys(day.why).length) out[dd] = day.why;
  });
  return out;
}

// ครั้งเดียว (12/12/69): เหตุผลไม่นับสายที่ใส่ไว้ก่อนหน้านี้ → ให้ประวัติในหน้าลงเวลาคำนวณใหม่ทุกคน (ผู้ใช้ขอให้ข้อมูลเดิมขึ้นด้วย)
function hrWhyLvOnce_() {
  var C = CacheService.getScriptCache();
  if (C.get('HRWLV1')) return;
  var P = props_();
  if (!P.getProperty('HRWLV1')) { P.setProperty('HRWLV1', String(Date.now())); P.setProperty('HRC_LV', String(Date.now())); hrcePushMeta_(); }
  C.put('HRWLV1', '1', 21600);
}
