// ==================== ลงทะเบียนรับสติ๊กเกอร์ LINE (พนักงาน) — ผู้ใช้ขอ 9/12/69 ====================
// หน้าลงทะเบียน: Department/staff-sticker.html (ลิงก์ / QR สาธารณะ ไม่ต้องเข้าระบบ) → ชื่อเล่น, แผนก, LINE ID หรือเบอร์โทร (ชื่อ-นามสกุลไม่ใช้แล้ว)
// รายชื่อ + ติ๊ก "ส่งสติ๊กเกอร์แล้ว" อยู่ในการ์ดฝ่าย IT (it.js หน้า it_stk)
// เก็บในชีต "ลงทะเบียนรับสติ๊กเกอร์ LINE (พนักงาน)" ใน Drive ของบัญชีสคริปต์ (สร้างเอง, id ใน Script Property STK_STAFF_SHEET)
// LINE ID เดิม (ไม่สนตัวพิมพ์เล็ก-ใหญ่) ลงซ้ำ = แก้ชื่อในแถวเดิม (สถานะส่งแล้วคงไว้)

var STK_TAB_ = 'รายชื่อ';
var STK_HEAD_ = ['id', 'ลงทะเบียนเมื่อ', 'ชื่อ-นามสกุล', 'ชื่อเล่น', 'แผนก', 'LINE ID / เบอร์โทร', 'ส่งสติ๊กเกอร์แล้ว', 'ส่งเมื่อ', 'ส่งโดย', 'หมายเหตุ'];
var STK_MAX_HOUR_ = 300;

function stkCfg_() {
  var c = {};
  try { c = JSON.parse(props_().getProperty('STK_STAFF_CFG') || '{}') || {}; } catch (e) {}
  return { open: c.open !== false };
}
function stkBook_(create) {
  var p = props_(), id = p.getProperty('STK_STAFF_SHEET'), ss = null;
  if (id) try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  if (!ss) {
    if (!create) return null;
    ss = SpreadsheetApp.create('ลงทะเบียนรับสติ๊กเกอร์ LINE (พนักงาน)');
    p.setProperty('STK_STAFF_SHEET', ss.getId());
  }
  var sh = ss.getSheetByName(STK_TAB_);
  if (!sh) {
    sh = ss.getSheets()[0];
    sh.setName(STK_TAB_);
    sh.getRange(1, 1, 1, STK_HEAD_.length).setValues([STK_HEAD_]).setFontWeight('bold').setBackground('#e6f6f7');
    sh.setFrozenRows(1);
  }
  return { ss: ss, sh: sh };
}
function stkNow_() { return Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm'); }
function stkLineId_(s) { return svClean_(s, 40).replace(/\s+/g, ''); }
function stkRead_(b) {
  if (!b || b.sh.getLastRow() < 2) return [];
  var v = b.sh.getRange(2, 1, b.sh.getLastRow() - 1, STK_HEAD_.length).getDisplayValues();
  var un = function (s) { return String(s || '').replace(/^'/, ''); };
  return v.map(function (x, i) {
    return { row: i + 2, id: x[0], at: x[1], name: un(x[2]), nick: un(x[3]), dept: un(x[4]), lineId: un(x[5]),
      sent: String(x[6]).toUpperCase() === 'TRUE' || x[6] === 'ส่งแล้ว', sentAt: x[7], sentBy: un(x[8]), note: un(x[9]) };
  }).filter(function (r) { return r.id; });
}

// หน้าลงทะเบียนเรียกตอนเปิด
function stkStaffInfo() {
  var depts = [];
  try { depts = svDepts_().filter(function (n) { return n !== 'ผู้บริหาร'; }); } catch (e) {}
  return { ok: true, open: stkCfg_().open, depts: depts };
}

function stkStaffSubmit(a) {
  a = a || {};
  if (!stkCfg_().open) return { ok: false, closed: true, error: 'ปิดรับลงทะเบียนแล้ว ขอบคุณค่ะ' };
  if (a.website) return { ok: true };   // ช่องดักบอต
  var cache = CacheService.getScriptCache(), hk = 'STKH_' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMddHH');
  var n = Number(cache.get(hk) || 0);
  if (n >= STK_MAX_HOUR_) return { ok: false, error: 'มีคนลงทะเบียนจำนวนมากในตอนนี้ ลองใหม่อีกครั้งในอีกสักครู่' };
  var name = svClean_(a.name, 100).replace(/\s+/g, ' '), nick = svClean_(a.nick, 40), dept = svClean_(a.dept, 60);
  var lid = stkLineId_(a.lineId);
  if (!nick) return { ok: false, field: 'nick', error: 'กรุณาใส่ชื่อเล่น' };   // ผู้ใช้ขอ 9/12/69: ใช้แค่ชื่อเล่น ไม่ต้องมีชื่อ-นามสกุล
  var ph = lid.replace(/[().-]/g, '');   // เบอร์โทรแทน LINE ID ได้ (ผู้ใช้ขอ 9/12/69) → เก็บเป็น 0812345678
  if (/^\+?66\d{8,9}$/.test(ph)) ph = '0' + ph.replace(/^\+?66/, '');
  if (/^0\d{8,9}$/.test(ph)) lid = ph;
  else if (!/^@?[A-Za-z0-9._-]{2,30}$/.test(lid)) return { ok: false, field: 'lineId', error: 'ใส่ LINE ID (a-z 0-9 . _ - ไม่มีช่องว่าง / ภาษาไทย) หรือเบอร์โทร 10 หลัก' };
  var key = lid.replace(/^@/, '').toLowerCase(), updated = false, sent = false;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var b = stkBook_(true), rows = stkRead_(b);
    var old = rows.filter(function (r) { return r.lineId.replace(/^@/, '').toLowerCase() === key; })[0];
    if (old) {
      b.sh.getRange(old.row, 3, 1, 4).setNumberFormat('@').setValues([[svSafeCell_(name), svSafeCell_(nick), svSafeCell_(dept), lid]]);
      updated = true; sent = old.sent;
    } else {
      var row = ['K' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), stkNow_(),
        svSafeCell_(name), svSafeCell_(nick), svSafeCell_(dept), lid, false, '', '', ''];
      var r = b.sh.getLastRow() + 1;
      b.sh.getRange(r, 1, 1, 6).setNumberFormat('@');
      b.sh.getRange(r, 1, 1, row.length).setValues([row]);
    }
  } finally { lock.releaseLock(); }
  cache.put(hk, String(n + 1), 3700);
  return { ok: true, updated: updated, sent: sent };
}

// ---------- การ์ดฝ่าย IT ----------
function itStkList(token) {
  requireIt_(token);
  var b = stkBook_(false);
  return { ok: true, open: stkCfg_().open, rows: stkRead_(b).map(function (r) { delete r.row; return r; }), sheetUrl: b ? b.ss.getUrl() : '' };
}
function itStkMark(token, id, sent, by) {
  requireIt_(token);
  id = String(id || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var b = stkBook_(false), r = stkRead_(b).filter(function (x) { return x.id === id; })[0];
    if (!r) return { ok: false, error: 'ไม่พบรายชื่อนี้ (อาจถูกลบไปแล้ว)' };
    var at = sent ? stkNow_() : '', who = sent ? svSafeCell_(svClean_(by, 60) || 'ฝ่าย IT') : '';
    b.sh.getRange(r.row, 7, 1, 3).setValues([[!!sent, at, who]]);
    return { ok: true, id: id, sent: !!sent, sentAt: at, sentBy: String(who).replace(/^'/, '') };
  } finally { lock.releaseLock(); }
}
function itStkSet(token, cfg) {
  requireIt_(token);
  cfg = cfg || {};
  var c = stkCfg_();
  if (cfg.open != null) c.open = !!cfg.open;
  props_().setProperty('STK_STAFF_CFG', JSON.stringify(c));
  return { ok: true, open: c.open };
}
function itStkDelete(token, id) {
  requireIt_(token);
  id = String(id || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var b = stkBook_(false), r = stkRead_(b).filter(function (x) { return x.id === id; })[0];
    if (!r) return { ok: false, error: 'ไม่พบรายชื่อนี้ (อาจถูกลบไปแล้ว)' };
    b.sh.deleteRow(r.row);
  } finally { lock.releaseLock(); }
  return { ok: true };
}
