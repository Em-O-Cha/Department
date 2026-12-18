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
    try { CacheService.getScriptCache().remove('HRCFL_' + purToday_()); } catch (x2) {}   // กล่องสแกนไม่ผ่านในหน้าลงเวลา HR เห็นทันที
  } catch (x) {}
}
// หน้าลงเวลาเรียกทันทีหลังโหลดข้อมูลเสร็จ (ไม่ต้องรอ) — บันทึกการเปิดหน้า แม้ไม่ได้สแกน
function hrClockVisit(idToken, info) {
  try { hrnqFlush_(); } catch (e) {}   // การ์ดลงเวลา LINE ที่ค้างส่ง (11/12/69)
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

// ---------- หน้า ลงเวลาเข้า-ออก (HR): ใครสแกนไม่ผ่านวันไหน เพราะอะไร (ผู้ใช้ขอ 10/12/69 "ขึ้นเลยในระบบ HR") ----------
// รวมตามคน: ครั้งที่ไม่สำเร็จ (เวลา · ลงเข้า / ออก · สาเหตุ) + ลงเวลาสำเร็จหลังจากนั้นหรือยัง · ไม่นับ: ทดสอบสแกน / ลงทะเบียน /
// "วันนี้ลงเวลา…ไปแล้ว" · จำผล 20 วินาที (hrcLog_ ล้างเมื่อมีการลงเวลาใหม่)
function hrClockFailList(token, date) {
  var dept = requireHr_(token), d = String(date || purToday_()).slice(0, 10);
  try { hrcSync_(15000); } catch (e) {}   // การลงเวลาบน Supabase ที่ยังไม่ได้คัดลอกลงชีต (HrClockSync.gs)
  try { hrnqFlush_(); } catch (e) {}   // การ์ดลงเวลา LINE ที่มือถือไม่ได้สั่งส่ง (HrNotify.gs, 11/12/69) — หน้า HR เปิดอยู่ทั้งวัน
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { ok: false, error: 'วันที่ไม่ถูกต้อง' };
  var C = CacheService.getScriptCache(), ck = 'HRCFL_' + d, hit = C.get(ck);
  if (hit) try { return JSON.parse(hit); } catch (e) {}
  var out = { ok: true, date: d, people: [] };
  var ss = purBook_(dept), sh = ss.getSheetByName(HRCL_TABLE_.tab), last = sh ? sh.getLastRow() : 0;
  if (last >= 2) {
    var start = Math.max(2, last - 2500 + 1), vals = sh.getRange(start, 1, last - start + 1, HRCL_TABLE_.cols.length).getValues(), map = {}, link = {};
    for (var r = 0; r < vals.length; r++) {
      var v = vals[r], at = v[0] instanceof Date ? Utilities.formatDate(v[0], PUR_TZ_, 'yyyy-MM-dd HH:mm:ss') : String(v[0] || '');
      if (at.slice(0, 10) !== d) continue;
      var act = String(v[5] || ''), res = String(v[6] || ''), det = String(v[7] || '');
      if (!/^ลงเวลา|^เปิดหน้าลงเวลา/.test(act)) continue;
      var key = String(v[1] || '') || 'L:' + String(v[4] || v[3] || '');
      if (key === 'L:') continue;
      var p = map[key] || (map[key] = { empId: String(v[1] || ''), name: String(v[2] || ''), lineName: String(v[3] || ''), fails: [], visits: [], okIn: '', okOut: '' });
      var hm = at.slice(11, 16);
      if (act === 'เปิดหน้าลงเวลา' && res === '') { p.visits.push(hm); continue; }   // เปิดหน้าแล้ว (ใช้บอก HR ว่าคนที่ไม่มีเวลา "พยายามลงแล้ว")
      if (res === 'สำเร็จ') {
        var hrT = String(v[7] || '').match(/HR บันทึกเวลา(?:เข้า|ออก)ให้ (\d{2}:\d{2})/), tt = hrT ? hrT[1] : hm;   // HR ลงเวลาให้ = ใช้เวลาที่ HR ใส่ (10/12/69)
        if (/เข้างาน/.test(act)) p.okIn = !p.okIn || tt < p.okIn ? tt : p.okIn; else if (/ออกงาน/.test(act)) p.okOut = !p.okOut || tt > p.okOut ? tt : p.okOut;
        if (hrT) p.hr = (p.hr || []).concat([(/เข้างาน/.test(act) ? 'in' : 'out')]);
        var asL = det.match(/แทนบัญชี LINE: (.+?)(?: · |$)/); if (hrT && asL) (link[asL[1]] = link[asL[1]] || []).push(key);   // HR เลือกชื่อให้บัญชี LINE ที่ยังไม่ลงทะเบียน
        continue;
      }
      if (res !== 'ไม่สำเร็จ') continue;
      if (/^วันนี้ลงเวลา.*ไปแล้ว/.test(det)) continue;
      var parts = det.split(' · ');
      p.fails.push({ t: hm, kind: /เข้างาน/.test(act) ? 'in' : /ออกงาน/.test(act) ? 'out' : 'open', why: parts[0] || 'ไม่สำเร็จ', more: parts.slice(1).join(' · ') });
    }
    for (var k0 in map) {
      var q = map[k0], tg = !q.empId && q.lineName && link[q.lineName];
      if (tg) tg.forEach(function (k2) { var o = map[k2]; if (!o) return; q.empId = o.empId; q.name = o.name; q.okIn = o.okIn; q.okOut = o.okOut; q.hr = o.hr; });
    }
    for (var k in map) if (map[k].fails.length || map[k].visits.length) out.people.push(map[k]);
    out.people.sort(function (a, b) { var x = (a.fails[a.fails.length - 1] || {}).t || '', y = (b.fails[b.fails.length - 1] || {}).t || ''; return x < y ? 1 : x > y ? -1 : 0; });
  }
  try { C.put(ck, JSON.stringify(out), 20); } catch (e) {}
  return out;
}
