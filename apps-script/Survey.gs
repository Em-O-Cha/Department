// ==================== แบบสอบถามความพึงพอใจ ระบบงานองค์กร (ผู้ใช้ขอ 6/12/69) ====================
// หน้าแบบฟอร์ม: Department/survey.html (ลิงก์ / QR สาธารณะ ไม่ต้องเข้าระบบ)
// · ชื่อไม่บังคับ — ไม่ใส่ชื่อ = ไม่ระบุตัวตนจริง: ไม่เก็บ IP / LINE / เครื่อง / เวลาเป็นนาที (เก็บแค่วันที่)
// · ใส่ "สิ่งที่ต้องการให้เพิ่ม" แล้วต้องเลือกแผนก
// ผลเก็บในชีต "แบบสอบถามความพึงพอใจ ระบบงานองค์กร" ใน Drive ของบัญชีสคริปต์ (สร้างเอง, id ใน Script Property SURVEY_SHEET)
// ดูผลได้เฉพาะผู้ดูแลระบบ (หน้าแอดมิน → แบบสอบถาม)

var SV_TAB_ = 'คำตอบ';
var SV_HEAD_ = ['id', 'วันที่ตอบ', 'รอบ', 'ชื่อ (ถ้าใส่)', 'แผนก', 'ระบบที่ใช้', 'พอใจโดยรวม (1-5)',
  'ใช้งานง่าย', 'ความเร็ว', 'ข้อมูลถูกต้องครบถ้วน', 'ใช้บนมือถือสะดวก', 'ช่วยลดงาน / ประหยัดเวลา',
  'สิ่งที่ชอบ', 'ปัญหาที่พบ', 'สิ่งที่ต้องการให้เพิ่ม'];
var SV_ASPECTS_ = ['easy', 'speed', 'data', 'mobile', 'save'];
var SV_MAX_HOUR_ = 300;   // กันสแปม: รวมทั้งระบบไม่เกิน 300 คำตอบ / ชั่วโมง

function svCfg_() {
  var c = {};
  try { c = JSON.parse(props_().getProperty('SURVEY_CFG') || '{}') || {}; } catch (e) {}
  return { open: c.open !== false, round: String(c.round || 'รอบที่ 1') };
}
function svSystems_() {
  return activeDepartments_().filter(function (d) { return !d.exec; }).map(function (d) { return d.name; })
    .concat(['ลงเวลาเข้า-ออก (LINE)', 'ขอลา (QR / LINE)', 'แจ้งซ่อม (QR / LINE)', 'หน้าผู้บริหาร']);
}
function svDepts_() {
  return activeDepartments_().filter(function (d) { return !d.exec; }).map(function (d) { return d.name; }).concat(['ผู้บริหาร']);
}
function svBook_(create) {
  var p = props_(), id = p.getProperty('SURVEY_SHEET'), ss = null;
  if (id) try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  if (!ss) {
    if (!create) return null;
    ss = SpreadsheetApp.create('แบบสอบถามความพึงพอใจ ระบบงานองค์กร');
    p.setProperty('SURVEY_SHEET', ss.getId());
  }
  var sh = ss.getSheetByName(SV_TAB_);
  if (!sh) {
    sh = ss.getSheets()[0];
    sh.setName(SV_TAB_);
    sh.getRange(1, 1, 1, SV_HEAD_.length).setValues([SV_HEAD_]).setFontWeight('bold').setBackground('#eef4ff');
    sh.setFrozenRows(1);
  }
  return { ss: ss, sh: sh };
}
function svClean_(s, n) {
  return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
}
function svSafeCell_(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }   // กันข้อความกลายเป็นสูตรในชีต

// หน้าแบบฟอร์มเรียกตอนเปิด
function surveyInfo() {
  var c = svCfg_();
  return { ok: true, open: c.open, round: c.round, systems: svSystems_(), depts: svDepts_() };
}

function surveySubmit(a) {
  a = a || {};
  var c = svCfg_();
  if (!c.open) return { ok: false, closed: true, error: 'แบบสอบถามรอบนี้ปิดรับคำตอบแล้ว ขอบคุณค่ะ' };
  if (a.website) return { ok: true };   // ช่องดักบอต (คนมองไม่เห็น)
  var cache = CacheService.getScriptCache(), hk = 'SVH_' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMddHH');
  var n = Number(cache.get(hk) || 0);
  if (n >= SV_MAX_HOUR_) return { ok: false, error: 'มีคนส่งแบบสอบถามจำนวนมากในตอนนี้ ลองใหม่อีกครั้งในอีกสักครู่' };
  var rate = function (v) { v = Number(v); return v >= 1 && v <= 5 && Math.round(v) === v ? v : ''; };
  var overall = rate(a.overall);
  if (!overall) return { ok: false, error: 'กรุณาให้คะแนนความพึงพอใจโดยรวม' };
  var want = svClean_(a.want, 2000), dept = svClean_(a.dept, 80);
  if (want && !dept) return { ok: false, field: 'dept', error: 'ใส่สิ่งที่ต้องการให้เพิ่มแล้ว กรุณาเลือกแผนกด้วย' };
  var sysOk = svSystems_(), systems = (Array.isArray(a.systems) ? a.systems : []).map(function (x) { return svClean_(x, 60); })
    .filter(function (x, i, arr) { return x && sysOk.indexOf(x) >= 0 && arr.indexOf(x) === i; });
  var r = a.rates || {};
  var row = ['S' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
    Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd'), c.round,
    svSafeCell_(svClean_(a.name, 80)), svSafeCell_(dept), systems.join(', '), overall]
    .concat(SV_ASPECTS_.map(function (k) { return rate(r[k]); }))
    .concat([svSafeCell_(svClean_(a.like, 2000)), svSafeCell_(svClean_(a.problem, 2000)), svSafeCell_(want)]);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var b = svBook_(true);
    b.sh.getRange(b.sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  } finally { lock.releaseLock(); }
  cache.put(hk, String(n + 1), 3700);
  return { ok: true };
}

function svRows_() {
  var b = svBook_(false);
  if (!b || b.sh.getLastRow() < 2) return [];
  var v = b.sh.getRange(2, 1, b.sh.getLastRow() - 1, SV_HEAD_.length).getDisplayValues();
  var un = function (s) { return String(s || '').replace(/^'/, ''); };
  return v.filter(function (x) { return x[0]; }).map(function (x) {
    var rt = {}; SV_ASPECTS_.forEach(function (k, i) { rt[k] = Number(x[7 + i]) || 0; });
    return { id: x[0], date: x[1], round: x[2], name: un(x[3]), dept: un(x[4]), systems: x[5] ? x[5].split(', ') : [],
      overall: Number(x[6]) || 0, rates: rt, like: un(x[12]), problem: un(x[13]), want: un(x[14]) };
  });
}

// ผู้ดูแลระบบ: ผลทั้งหมด
function adminSurveyList(token) {
  requireAdmin_(token);
  var c = svCfg_(), b = svBook_(false);
  return { ok: true, open: c.open, round: c.round, rows: svRows_(), sheetUrl: b ? b.ss.getUrl() : '' };
}
// เปิด / ปิดรับคำตอบ · ตั้งชื่อรอบ
function adminSurveySet(token, cfg) {
  requireAdmin_(token);
  cfg = cfg || {};
  var c = svCfg_();
  if (cfg.open != null) c.open = !!cfg.open;
  if (cfg.round != null) {
    var rd = svClean_(cfg.round, 60);
    if (!rd) return { ok: false, error: 'ใส่ชื่อรอบ' };
    c.round = rd;
  }
  props_().setProperty('SURVEY_CFG', JSON.stringify(c));
  return { ok: true, open: c.open, round: c.round };
}
// ลบคำตอบ (เช่น ข้อความก่อกวน)
function adminSurveyDelete(token, id) {
  requireAdmin_(token);
  id = String(id || '');
  var b = svBook_(false);
  if (!b || !id) return { ok: false, error: 'ไม่พบคำตอบ' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var f = b.sh.getRange(2, 1, Math.max(1, b.sh.getLastRow() - 1), 1).createTextFinder(id).matchEntireCell(true).findNext();
    if (!f) return { ok: false, error: 'ไม่พบคำตอบ (อาจถูกลบไปแล้ว)' };
    b.sh.deleteRow(f.getRow());
  } finally { lock.releaseLock(); }
  return { ok: true };
}
