// ==================== ฝ่ายบุคคล — ประวัติการใช้งานหน้าลงเวลา (ผู้ใช้ขอ 7/12/69) ====================
// บันทึกทุกครั้งที่พนักงานใช้หน้าลงเวลาใน LINE: เปิดหน้า (แม้ไม่ได้สแกน) · ลงเวลาเข้า / ออก (สำเร็จ / ไม่สำเร็จ + เหตุผล)
// · ทดสอบสแกนหน้า · ลงทะเบียนใบหน้า — HR ดูได้ในหน้าตั้งค่าฝ่ายบุคคล ข้อ 5 (ต่อคน / ทั้งหมด)
// แท็บ "ประวัติใช้งานลงเวลา" ในชีตฝ่ายบุคคล · เขียนต่อท้ายตรง ๆ (ไม่ผ่าน purSheet_) เพื่อไม่ให้ทุกการเปิดหน้า
// ทำให้ผลที่จำไว้ของหน้าอื่นในฝ่ายบุคคลหมดอายุ — ตอนอ่านจึงอ่านจากชีตจริง (เฉพาะแถวท้าย ๆ)

var HRCL_TABLE_ = { tab: 'ประวัติใช้งานลงเวลา', cols: [
  ['at', 'เวลา'], ['empId', 'รหัสพนักงานในระบบ'], ['name', 'ชื่อ'], ['lineName', 'ชื่อใน LINE'], ['lineUserId', 'บัญชี LINE'],
  ['action', 'การใช้งาน'], ['result', 'ผล'], ['detail', 'รายละเอียด']] };
var HRCL_MAX_ROWS_ = 30000;   // เกินนี้ลบแถวเก่าสุดออก 5,000 แถว
var HRCL_READ_ = 4000;        // อ่านย้อนหลังสูงสุดกี่แถว

function hrclSheet_(ss) {
  var sh = ss.getSheetByName(HRCL_TABLE_.tab);
  if (sh) return sh;
  PUR_TABLES_.hr_clocklog = HRCL_TABLE_;
  return purSheet_(ss, 'hr_clocklog');   // สร้างแท็บ + หัวคอลัมน์ครั้งแรก
}
// o = { b (hrcBook_), u (ผู้ใช้ LINE), emp, action, ok (true / false / null), detail }
function hrcLog_(o) {
  try {
    var ss = o.b ? o.b.ss : purBook_(findDept_('HR')), sh = hrclSheet_(ss), e = o.emp || {}, u = o.u || {};
    sh.appendRow(["'" + purNow_(), e.id || '', e.fullName || e.name || '', purClean_(u.name || '', 80), u.id || '', o.action,
      o.ok === true ? 'สำเร็จ' : o.ok === false ? 'ไม่สำเร็จ' : '', purClean_(o.detail || '', 500)]);
    var last = sh.getLastRow();
    if (last > HRCL_MAX_ROWS_ + 1) sh.deleteRows(2, 5000);
  } catch (x) {}
}
// หน้าลงเวลาเรียกทันทีหลังโหลดข้อมูลเสร็จ (ไม่ต้องรอ) — บันทึกการเปิดหน้า แม้ไม่ได้สแกน
function hrClockVisit(idToken, info) {
  try {
    var u = hrcUser_(idToken), b = hrcBook_(), me = hrcProfile_(b, u.id), i = info || {};
    var page = i.page === 'leave' ? 'เปิดหน้าขอลา' : 'เปิดหน้าลงเวลา';
    var d = [];
    if (!me) d.push('ยังไม่ได้ลงทะเบียนใบหน้า');
    if (i.ms) d.push('โหลด ' + (Math.round(Number(i.ms) / 100) / 10) + ' วินาที');
    var SRC = { key: 'จาก Supabase (ไม่รอ LINE)', edge: 'จาก Supabase', gas: 'จาก Apps Script', 'gas+': 'จาก Apps Script (ข้อมูลใน Supabase ยังไม่ทันสมัย)' };
    if (SRC[i.src]) d.push(SRC[i.src]);   // หน้าลงเวลาอ่านจาก Supabase ก่อน (ผู้ใช้ขอ 8/12/69 แผน B)
    if (i.dev) d.push(purClean_(i.dev, 40));
    hrcLog_({ b: b, u: u, emp: me && me.emp, action: page, ok: null, detail: d.join(' · ') });
    return { ok: true };
  } catch (e) { return { ok: false }; }
}
// HR ดูประวัติ: empId = คนเดียว · '' = ทุกคน (รวมคนที่ยังไม่ลงทะเบียน) · ใหม่สุดก่อน
function hrClockLog(token, empId, from, to) {
  var dept = requireHr_(token);
  var ss = purBook_(dept), sh = ss.getSheetByName(HRCL_TABLE_.tab);
  if (!sh) return { ok: true, rows: [] };
  var last = sh.getLastRow();
  if (last < 2) return { ok: true, rows: [] };
  var start = Math.max(2, last - HRCL_READ_ + 1), n = HRCL_TABLE_.cols.length;
  var vals = sh.getRange(start, 1, last - start + 1, n).getValues(), id = String(empId || ''), f = String(from || ''), t = String(to || '');
  var rows = [];
  for (var r = vals.length - 1; r >= 0; r--) {
    var v = vals[r], at = v[0] instanceof Date ? Utilities.formatDate(v[0], PUR_TZ_, 'yyyy-MM-dd HH:mm:ss') : String(v[0] || '');
    if (id && String(v[1]) !== id) continue;
    if (f && at.slice(0, 10) < f) continue;
    if (t && at.slice(0, 10) > t) continue;
    rows.push({ at: at, empId: String(v[1] || ''), name: String(v[2] || ''), lineName: String(v[3] || ''), action: String(v[5] || ''), result: String(v[6] || ''), detail: String(v[7] || '') });
    if (rows.length >= 1000) break;
  }
  rows.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
  return { ok: true, rows: rows, more: start > 2 };
}
