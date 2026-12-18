// ==================== ฝ่ายบุคคล — ลงเวลา (ไฟล์จากเครื่องสแกน) ====================
//
// หน้าเว็บ (hrtime.js) อ่านไฟล์รายงานจากโปรแกรมเครื่องสแกน (PDF / Excel: รหัสที่เครื่อง ชื่อ แผนก วัน/เวลา สถานะ เวลาทำงาน
// พัก OT เข้า-ออก เข้า ออก สาย ออกก่อน Remark) แล้วส่งแถวที่อ่านได้มาบันทึก (ผู้ใช้ขอ 19/11/69)
// แท็บ "ลงเวลา" 1 แถว = 1 คน × 1 วัน (รหัส T<วันที่>_<รหัสที่เครื่อง>) · นำเข้าวันเดิมซ้ำ = แทนข้อมูลเดิม
// จับคู่รหัสที่เครื่อง → พนักงาน (รวม Job) เก็บใน hr_settings: timeMap
// มาสาย / ขาดงาน ลงเป็นข้อมูลในแท็บการลาเลย (สถานะอนุมัติ, ช่องทาง "เครื่องสแกน") — ไม่ต้องอนุมัติ ตามที่ผู้ใช้ขอ
//   ขาดงาน: ลงเฉพาะคนที่ไม่มีใบลาวันนั้น · นำเข้าใหม่แล้วไม่สาย/ไม่ขาด = ลบรายการที่เครื่องสแกนลงไว้
//   ไม่สแกนเข้า / ไม่สแกนออก / ออกก่อน เก็บไว้ดูในหน้าลงเวลาเท่านั้น

var HRT_TABLE_ = { tab: 'ลงเวลา', cols: [
  ['id', 'รหัส'], ['date', 'วันที่'], ['machineId', 'รหัสที่เครื่อง'], ['empId', 'รหัสพนักงานในระบบ'], ['name', 'ชื่อในเครื่อง'], ['dept', 'แผนก'],
  ['dayStatus', 'สถานะวัน'], ['shift', 'กะ'], ['timeIn', 'เข้า'], ['timeOut', 'ออก'], ['workTime', 'เวลาทำงาน'], ['lateMin', 'สาย (นาที)'],
  ['earlyMin', 'ออกก่อน (นาที)'], ['otBefore', 'OT ก่อน'], ['otAfter', 'OT หลัง'], ['remark', 'หมายเหตุ'], ['importedAt', 'นำเข้าเมื่อ'],
  ['kind', 'สถานะที่ HR แก้'], ['editedAt', 'HR แก้เมื่อ'],
  // ลงเวลาด้วยใบหน้า (HrClock.gs, 27/11/69)
  ['inPhoto', 'รูปตอนเข้า'], ['outPhoto', 'รูปตอนออก'], ['inGeo', 'ตำแหน่งตอนเข้า'], ['outGeo', 'ตำแหน่งตอนออก'], ['inScore', 'ความตรงของหน้า (เข้า)'], ['outScore', 'ความตรงของหน้า (ออก)']] };
// HR แก้แถวลงเวลาได้ (ผู้ใช้ขอ 19/11/69): kind = '' (ตามไฟล์) | ok (มาทำงาน) | absent | sick | personal | vacation | other
// แถวที่ HR แก้แล้ว นำเข้าไฟล์วันเดิมซ้ำจะไม่ทับ
var HRT_KINDS_ = { ok: 'มาทำงาน', absent: 'ขาดงาน', sick: 'ลาป่วย', personal: 'ลากิจ', vacation: 'ลาพักร้อน', other: 'ลาอื่นๆ' };
var HRT_SRC_ = 'เครื่องสแกน';

function hrtBook_(dept) { var ss = hrBook_(dept); PUR_TABLES_.hr_time = HRT_TABLE_; PUR_NUM_KEYS_.lateMin = 1; PUR_NUM_KEYS_.earlyMin = 1; return ss; }
function hrtMap_(ss) {
  var row = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'timeMap'; })[0];
  try { var m = JSON.parse((row && row.value) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; }
}
function hrtOut_(r) { var o = {}; HRT_TABLE_.cols.forEach(function (c) { o[c[0]] = r[c[0]] == null ? '' : r[c[0]]; }); return o; }
function hrtTime_(v) { var s = String(v || '').trim(); return /^\d{1,2}:\d{2}$/.test(s) ? s : ''; }

function hrTimeInit(token) {
  var dept = requireHr_(token), ss = hrtBook_(dept);
  return { ok: true, today: purToday_(), map: hrtMap_(ss),
    people: hrPeople_(ss).map(function (e) { return { id: e.id, name: e.fullName, nick: e.nickname || '', job: !!e.isJob, out: e.status === 'ลาออก' }; }) };
}
function hrTimeList(token, from, to) {
  var dept = requireHr_(token);
  try { hrcSync_(15000); } catch (e) {}   // การลงเวลาบน Supabase ที่ยังไม่ได้คัดลอกลงชีต (HrClockSync.gs)
  if (!purDate_(from) || !purDate_(to) || from > to) return { ok: false, error: 'เลือกช่วงวันที่ให้ถูกต้อง' };
  var ss = hrReadBook_(dept, function () { hrPrepTime_(); hrPrepDaily_(); PUR_TABLES_.hr_faces = HRF_TABLE_; });
  // facePh = { empId: รหัสรูปตอนลงทะเบียนใบหน้า } — หน้า HR โชว์คู่กับรูปตอนสแกนเมื่อคะแนนเฉียดเส้น (ผู้ใช้ขอ 1/12/69)
  var facePh = {}; try { purRead_(ss, 'hr_faces').forEach(function (f) { if (f.empId && f.photo) facePh[f.empId] = f.photo; }); } catch (e) {}
  var rows = purRead_(ss, 'hr_time').filter(function (r) { return r.date >= from && r.date <= to; }).map(hrtOut_), ns = {};
  // มาสายหักช่วงที่ลาไว้ (ลาครึ่งวัน / ลาเป็นชั่วโมงช่วงเช้า, ผู้ใช้ขอ 10/12/69) — แถวนิ้ว / แถวที่ HR แก้ ก็แสดงตามนี้
  try {
    var lvs = purRead_(ss, 'hr_leaves').filter(function (l) { return l.type !== 'late' && l.status !== 'ไม่อนุมัติ' && String(l.dateTo || l.dateFrom) >= from && String(l.dateFrom) <= to; }), st0 = hrSettings_(ss), tm0 = hrtMap_(ss);
    if (lvs.length) rows.forEach(function (r) {
      var id = r.empId || tm0[r.machineId];
      if (!id || !(r.lateMin > 0) || r.dayStatus === 'วันหยุด') return;
      var al = hrtLeaveAllow_(lvs, st0, id, r.date, r.shift);
      if (al) { var v = hrtLateAfterLeave_(r.lateMin, r.timeIn, r.shift, al); if (v !== r.lateMin) { r.lateRaw = r.lateMin; r.lateMin = v; r.lateLv = 1; } }
    });
  } catch (e) {}
  try { ns = hrtNoScan_(ss, from, to, rows); } catch (e) { ns = { error: String(e.message || e) }; }
  // เหตุผลมาสายจากหน้าเช็คพนักงานรายวัน (เก็บที่เดียวกัน) + รายการเหตุผลให้กดเลือก (ผู้ใช้ขอ 10/12/69)
  var why = {}, whyList = null; try { why = hrdWhyRange_(ss, from, to); whyList = hrdWhyList_(ss); } catch (e) {}
  return { ok: true, map: hrtMap_(ss), facePh: facePh, rows: rows, noScan: ns, why: why, whyList: whyList };
}
// คนที่ลงทะเบียนลงเวลาแล้ว แต่ไม่มีชื่อในตารางลงเวลาของวันนั้น (ผู้ใช้ขอ 9/12/69)
// ลงทะเบียน = ลงทะเบียนใบหน้าแล้ว หรือ ถูกติ๊กให้ใช้ลงเวลาด้วยใบหน้า · คนที่จับคู่เครื่องสแกนนิ้ว นับเฉพาะวันที่นำเข้าไฟล์นิ้วแล้ว
// ไม่นับ: วันหยุด (ตามเวลาทำงานของคนนั้น / บริษัท) · วันที่ทั้งบริษัทไม่มีใครลงเวลาเลย · ลา (ยกเว้นมาสาย) · ยังไม่เริ่มงาน / ลาออกแล้ว · วันในอนาคต
// วันนี้: ส่งเวลาเข้างาน (inT) ไปด้วย หน้าเว็บซ่อนคนที่ยังไม่ถึงเวลาเข้างานเอง
// ผล = { 'yyyy-MM-dd': [{ empId, name, nick, job, face (ลงทะเบียนใบหน้าแล้ว), finger, inT }] }
function hrtNoScan_(ss, from, to, rows) {
  var today = purToday_(); if (to > today) to = today;
  if (from > to) return {};
  var cfg = hrcCfg_(ss), tm = hrtMap_(ss), hrs = hrDayHours_(hrSettings_(ss)), people = {}, face = {}, reg = {}, finger = {};
  hrPeople_(ss).forEach(function (e) { people[e.id] = e; });
  purRead_(ss, 'hr_faces').forEach(function (f) { if (f.empId) { face[f.empId] = 1; reg[f.empId] = 1; } });
  (cfg.emps || []).forEach(function (id) { reg[id] = 1; });
  Object.keys(tm).forEach(function (m) { if (tm[m]) finger[tm[m]] = 1; });
  var done = {}, anyDay = {}, fingerDay = {};
  rows.forEach(function (r) {
    var id = r.empId || tm[r.machineId];
    if (r.machineId !== 'ใบหน้า') fingerDay[r.date] = 1;
    if (r.timeIn || r.timeOut) anyDay[r.date] = 1;
    if (id) done[id + '|' + r.date] = 1;   // มีแถวในตาราง (ถึงไม่มีเวลา ก็ขึ้นในตารางให้ HR เห็นอยู่แล้ว)
  });
  var away = {};
  purRead_(ss, 'hr_leaves').forEach(function (l) {
    if (l.status === 'ไม่อนุมัติ' || l.type === 'late' || !l.empId) return;
    var a = purDate_(l.dateFrom), b = purDate_(l.dateTo) || a;
    if (!a || b < from || a > to) return;
    (away[l.empId] = away[l.empId] || []).push([a, b]);
  });
  var onLeave = function (id, d) { return (away[id] || []).some(function (x) { return x[0] <= d && x[1] >= d; }); };
  var ids = Object.keys(reg).concat(Object.keys(finger).filter(function (id) { return !reg[id]; })), out = {};
  for (var d = from; d <= to; d = Utilities.formatDate(new Date(purToDate_(d).getTime() + 36 * 3600000), 'Asia/Bangkok', 'yyyy-MM-dd')) {
    if (!anyDay[d] && d !== today) continue;   // ทั้งบริษัทไม่มีใครลงเวลา = วันหยุด
    var wd = purToDate_(d).getDay(), list = [];
    ids.forEach(function (id) {
      var e = people[id]; if (!e || done[id + '|' + d]) return;
      if (!reg[id] && !fingerDay[d]) return;   // คนใช้นิ้วอย่างเดียว: วันที่ยังไม่นำเข้าไฟล์นิ้ว ไม่นับ
      var sd = purDate_(e.startDate), ed = purDate_(e.endDate);
      if (sd && sd > d) return;
      if (ed ? ed <= d : !hrActive_(e)) return;
      var s = hrcSchedOf_(cfg, id), day = hrcDay_(cfg, d, id);
      if (s ? !day.work : !(hrs[wd] > 0)) return;
      if (onLeave(id, d)) return;
      list.push({ empId: String(id), name: String(e.fullName || ''), nick: String(e.nickname || ''), job: !!e.isJob, face: !!face[id], finger: !!finger[id], inT: d === today ? (day.inT || '') : '' });
    });
    if (list.length) out[d] = list.sort(function (a, b) { return (a.nick || a.name).localeCompare(b.nick || b.name, 'th'); });
  }
  return out;
}
// rows = แถวที่หน้าเว็บอ่านจากไฟล์ · map = { รหัสที่เครื่อง: empId | '' } ที่ HR จับคู่ / แก้
function hrTimeSave(token, rows, map) {
  var dept = requireHr_(token);
  if (!Array.isArray(rows) || !rows.length) return { ok: false, error: 'ไม่มีข้อมูลในไฟล์' };
  if (rows.length > 6000) return { ok: false, error: 'ไฟล์ใหญ่เกิน (เกิน 6,000 แถว) — แบ่งไฟล์เป็นช่วงสั้นลง' };
  var clean = [];
  rows.forEach(function (r) {
    var d = purDate_(r && r.date), mid = purClean_(r && r.machineId, 20);
    if (!d || !mid) return;
    clean.push({ date: d, machineId: mid, name: purClean_(r.name, 80), dept: purClean_(r.dept, 60), dayStatus: purClean_(r.dayStatus, 20), shift: purClean_(r.shift, 30),
      timeIn: hrtTime_(r.timeIn), timeOut: hrtTime_(r.timeOut), workTime: hrtTime_(r.workTime), lateMin: Math.max(0, Math.round(Number(r.lateMin) || 0)),
      earlyMin: Math.max(0, Math.round(Number(r.earlyMin) || 0)), otBefore: hrtTime_(r.otBefore), otAfter: hrtTime_(r.otAfter), remark: purClean_(r.remark, 120) });
  });
  if (!clean.length) return { ok: false, error: 'อ่านข้อมูลในไฟล์ไม่ได้' };
  return purLocked_(function () {
    var ss = hrtBook_(dept), now = purNow_(), people = {};
    hrPeople_(ss).forEach(function (e) { people[e.id] = e; });
    // 1) จับคู่รหัสที่เครื่อง
    var tm = hrtMap_(ss);
    Object.keys(map || {}).slice(0, 500).forEach(function (k) {
      var mid = purClean_(k, 20), emp = String(map[k] || '');
      if (!mid) return;
      if (emp && people[emp]) tm[mid] = emp; else if (!emp) delete tm[mid];
    });
    var srow = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'timeMap'; })[0] || { id: 'timeMap' };
    srow.value = JSON.stringify(tm); purWrite_(ss, 'hr_settings', srow);
    // 2) แท็บลงเวลา: รวมกับของเดิม (วัน + รหัสเดียวกัน = แทน) แล้วเขียนทั้งตารางครั้งเดียว
    var all = {}, order = [];
    purRead_(ss, 'hr_time').forEach(function (r) { var o = hrtOut_(r); all[o.id] = o; order.push(o.id); });
    clean.forEach(function (r) {
      r.id = 'T' + r.date + '_' + r.machineId; r.empId = tm[r.machineId] || ''; r.importedAt = now;
      var old = all[r.id];
      if (old && old.editedAt) { old.empId = r.empId; return; }   // HR แก้แล้ว → ไม่ทับ (อัปเดตแค่การจับคู่)
      if (!old) order.push(r.id);
      r.kind = ''; r.editedAt = '';
      all[r.id] = r;
    });
    var list = order.map(function (id) { return all[id]; }).sort(function (a, b) { return a.date === b.date ? (Number(a.machineId) || 0) - (Number(b.machineId) || 0) : (a.date < b.date ? -1 : 1); });
    var sh = purSheet_(ss, 'hr_time'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, head.length).clearContent();
    if (list.length) sh.getRange(2, 1, list.length, head.length).setValues(list.map(function (o) { return purRowValues_(sh, 'hr_time', o, head); }));
    // 3) มาสาย / ขาดงาน (+ การลาที่ HR แก้) → แท็บการลา — ใช้แถวสุดท้ายในตาราง (แถวที่ HR แก้แล้วคงไว้)
    var res = hrtSyncLeaves_(ss, clean.map(function (r) { return all[r.id]; }), now, list), nLate = res.late, nAbs = res.absent, unmatched = res.unmatched;
    var days = clean.map(function (r) { return r.date; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort();
    purLogWrite_(ss, 'นำเข้าไฟล์ลงเวลา', 'hr_time', '', days[0] + (days.length > 1 ? ' – ' + days[days.length - 1] : '') + ' · ' + clean.length + ' แถว · สาย ' + nLate + ' · ขาด ' + nAbs);
    hrcBump_('HRC_RV');   // เวลาเข้า-ออกที่หน้าลงเวลาจำไว้ใช้ไม่ได้แล้ว
    return { ok: true, saved: clean.length, days: days, late: nLate, absent: nAbs, unmatched: Object.keys(unmatched).length, map: tm };
  });
}

// มาสาย / ขาดงาน / การลาจากหน้าลงเวลา → แท็บการลา (ช่องทาง "เครื่องสแกน", สถานะอนุมัติ) · ต้องถือ lock อยู่แล้ว
// คนเดียวกัน วันเดียวกัน มีหลายแถว (สแกนหน้า F… + สแกนนิ้ว T…) → รวมเป็นวันเดียว (ผู้ใช้เลือก 30/11/69):
// เข้า = เร็วสุด · ออก = ช้าสุด · สาย = จากแถวที่เข้าเร็วสุด · ออกก่อน = จากแถวที่ออกช้าสุด · สถานะที่ HR เลือกเอง (kind) ใช้ก่อนเสมอ
function hrtMergeDay_(list) {
  list = list.filter(function (r) { return r && !r._gone; });
  if (!list.length) return null;
  var byIn = list.filter(function (r) { return r.timeIn; }).sort(function (a, b) { return a.timeIn < b.timeIn ? -1 : a.timeIn > b.timeIn ? 1 : 0; });
  var byOut = list.filter(function (r) { return r.timeOut; }).sort(function (a, b) { return a.timeOut > b.timeOut ? -1 : a.timeOut < b.timeOut ? 1 : 0; });
  var ed = list.filter(function (r) { return r.kind; }).sort(function (a, b) { return String(b.editedAt).localeCompare(String(a.editedAt)); })[0];
  var base = ed || byIn[0] || list[0], m = Object.assign({}, base);
  m.timeIn = byIn[0] ? byIn[0].timeIn : ''; m.timeOut = byOut[0] ? byOut[0].timeOut : '';
  m.lateMin = ed && ed.kind ? Number(ed.lateMin) || 0 : (byIn[0] ? Number(byIn[0].lateMin) || 0 : 0);
  m.earlyMin = byOut[0] ? Number(byOut[0].earlyMin) || 0 : 0;
  if (byIn[0] && byIn[0].shift) m.shift = byIn[0].shift;
  m.dayStatus = list.some(function (r) { return r.dayStatus !== 'วันหยุด'; }) ? (list.filter(function (r) { return r.dayStatus !== 'วันหยุด'; })[0].dayStatus || 'วันทำงาน') : 'วันหยุด';
  return m;
}
// แถวอื่นของคนนี้วันนี้: จาก pool (ทั้งตาราง ตอนนำเข้า) หรือหาทีละรหัสในชีต (สแกนหน้า / แก้แถวเดียว)
function hrtDayIds_(empId, date, tm) {
  var ids = ['F' + date.replace(/-/g, '') + '_' + empId];
  Object.keys(tm || {}).forEach(function (mid) { if (tm[mid] === empId) ids.push('T' + date + '_' + mid); });
  return ids;
}
// รายการมาสายใหม่ 1 รายการ (ค่าเดียวกับที่ hrtSyncLeaves_ ลง) — ใช้ตอนสแกนหน้าเข้างาน (HrClock.gs hrcLeavesAfterIn_)
// ---------- มาสาย หักช่วงที่ลาไว้ (ผู้ใช้ขอ 10/12/69: พรชัยลาครึ่งวัน 9/12 เข้างาน 11:54 แต่ระบบลงสาย 294 นาที) ----------
// นาทีช่วงต้นวันที่ใบลาครอบ: -1 = ลาเต็มวัน (ไม่นับสาย) · ครึ่งวัน / ลาบางส่วน = สัดส่วน × ชม.ทำงานของวันนั้น (ถือว่าลาช่วงเช้า)
// · ลาเป็นชั่วโมงที่มีเวลา (เช่น "(07:00–09:00)") นับเฉพาะเมื่อเริ่มลาไม่เกิน 30 นาทีหลังเวลาเข้างาน · ใบลาที่ไม่อนุมัติ / มาสาย ไม่นับ
function hrtLeaveAllow_(leaves, st, empId, date, shift) {
  var dh = hrDayHours_(st), d0 = purToDate_(date), dayH = (d0 && dh[d0.getDay()]) || dh[1] || 10, best = 0;
  var sm = String(shift || '').match(/^(\d{1,2}):(\d{2})/), start = sm ? +sm[1] * 60 + +sm[2] : null;
  (leaves || []).forEach(function (l) {
    if (best < 0 || l.empId !== empId || l.type === 'late' || l.status === 'ไม่อนุมัติ') return;
    var f = String(purDate_(l.dateFrom) || ''), t = String(purDate_(l.dateTo) || f);
    if (!f || f > date || t < date) return;
    var mins = Number(l.minutes) || 0, a = 0;
    if (mins > 0) {
      var m = String(l.reason || '').match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
      if (m && start != null) { var lf = +m[1] * 60 + +m[2], lt = +m[3] * 60 + +m[4]; a = lf <= start + 30 && lt > start ? lt - start : 0; }
      else a = mins;
    } else {
      var cnt = hrWorkDays_(f, t, st) || 1, dd = Number(l.days);
      var frac = isFinite(dd) && String(l.days) !== '' && dd > 0 && dd < cnt ? dd / cnt : 1;
      a = frac >= 0.999 ? -1 : Math.round(frac * dayH * 60);
    }
    if (a < 0) best = -1; else if (a > best) best = a;
  });
  return best;
}
// นาทีสายหลังหักใบลา · คิดจากเวลาเข้าจริงกับเวลาเข้างานของกะ (คิดซ้ำได้ผลเท่าเดิม) · ไม่มีใบลา = ค่าเดิม
function hrtLateAfterLeave_(raw, timeIn, shift, allow) {
  raw = Number(raw) || 0;
  if (!allow || raw <= 0) return raw;
  if (allow < 0) return 0;
  var a = String(timeIn || '').match(/^(\d{1,2}):(\d{2})/), s = String(shift || '').match(/^(\d{1,2}):(\d{2})/);
  var base = a && s ? (+a[1] * 60 + +a[2]) - (+s[1] * 60 + +s[2]) : raw;
  return Math.max(0, base - allow);
}
// มีการบันทึก / แก้ / อนุมัติ / ลบใบลา → คิดมาสายของวันนั้นใหม่ (เฉพาะวันที่ผ่านมาแล้วถึงวันนี้ ≤ 40 วัน)
// แถวสแกนหน้า: เขียนนาทีสายใหม่ลงแถว · ทุกแถว (รวมเครื่องสแกนนิ้ว): ปรับรายการมาสายในหน้าการลา (hrtSyncLeaves_)
function hrtLeaveTouch_(ss, list) {
  try {
    var today = purToday_(), now = purNow_(), tm = null, leaves = null, st = null, seen = {}, n = 0;
    PUR_TABLES_.hr_time = HRT_TABLE_; PUR_NUM_KEYS_.lateMin = 1; PUR_NUM_KEYS_.earlyMin = 1;
    (list || []).forEach(function (l) {
      if (!l || !l.empId || l.type === 'late') return;
      var f = String(purDate_(l.dateFrom) || ''), t = String(purDate_(l.dateTo) || f);
      if (!f) return;
      if (t > today) t = today;
      var d = purToDate_(f), end = purToDate_(t);
      while (d && end && d <= end && n < 40) {
        var ds = Utilities.formatDate(d, PUR_TZ_, 'yyyy-MM-dd'), k = l.empId + '|' + ds;
        d.setDate(d.getDate() + 1);
        if (seen[k]) continue; seen[k] = 1; n++;
        if (!tm) { tm = hrtMap_(ss); leaves = purRead_(ss, 'hr_leaves'); st = hrSettings_(ss); }
        var rows = hrtDayIds_(l.empId, ds, tm).map(function (id) { return hrcFindRow_(ss, id); }).filter(function (o) { return o && o.empId === l.empId; });
        if (!rows.length) continue;
        rows.forEach(function (o) {
          if (o.machineId !== HRC_SRC_ || !o.timeIn || o.dayStatus === 'วันหยุด') return;
          var s = String(o.shift || '').match(/^(\d{1,2}):(\d{2})/), a = String(o.timeIn).match(/^(\d{1,2}):(\d{2})/);
          if (!s || !a) return;
          var raw = Math.max(0, (+a[1] * 60 + +a[2]) - (+s[1] * 60 + +s[2]));
          var v = hrtLateAfterLeave_(raw, o.timeIn, o.shift, hrtLeaveAllow_(leaves, st, l.empId, ds, o.shift));
          if (v !== (Number(o.lateMin) || 0)) { o.lateMin = v; purWrite_(ss, 'hr_time', o); hrcPutRec_(o.empId, ds, hrcRowOut_(o)); }
        });
        hrtSyncLeaves_(ss, rows, now);
      }
    });
    if (n) { try { hrcPersonTouch_(ss, Object.keys(seen).map(function (k) { return k.split('|')[0]; })); } catch (e) {} }   // เฉพาะคนที่ใบลาเปลี่ยน (11/12/69)
  } catch (e) {}
}
function hrtLateLeave_(r, now) {
  return { id: purId_('LV'), empId: r.empId, type: 'late', dateFrom: r.date, dateTo: r.date, files: '[]', createdAt: now, source: HRT_SRC_, decidedAt: '',
    days: 0, minutes: Number(r.lateMin) || 0, reason: 'สแกนเข้า ' + (r.timeIn || '-') + (r.shift ? ' (กะ ' + r.shift + ')' : ''),
    status: 'อนุมัติ', approver: r.editedAt ? 'HR (หน้าลงเวลา)' : HRT_SRC_, updatedAt: now };
}
function hrtSyncLeaves_(ss, rows, now, pool) {
  var leaves = purRead_(ss, 'hr_leaves'), st = hrSettings_(ss), del = [], nLate = 0, nAbs = 0, unmatched = {}, tm = null, done = {}, pidx = null;
  if (pool) { pidx = {}; pool.forEach(function (r) { if (r && r.id) pidx[r.id] = r; }); }
  rows.forEach(function (r0) {
    if (!r0) return;
    if (!r0.empId) { if (r0.dayStatus !== 'วันหยุด') unmatched[r0.machineId] = 1; return; }
    var key = r0.empId + '|' + r0.date;
    if (done[key]) return; done[key] = 1;
    // รวมทุกแถวของคนนี้วันนี้ (แถวที่ส่งมาใช้ค่าที่ส่งมา · แถวที่กำลังลบ = _gone)
    var mine0 = {}; rows.forEach(function (x) { if (x && x.empId === r0.empId && x.date === r0.date) mine0[x.id] = x; });
    if (!tm) tm = hrtMap_(ss);
    hrtDayIds_(r0.empId, r0.date, tm).forEach(function (id) {
      if (mine0[id]) return;
      var o = pidx ? pidx[id] : hrcFindRow_(ss, id);
      if (o && o.empId === r0.empId) mine0[id] = o;
    });
    var r = hrtMergeDay_(Object.keys(mine0).map(function (k) { return mine0[k]; })) || Object.assign({}, r0, { lateMin: 0, kind: '', dayStatus: 'วันหยุด' });
    var mine = leaves.filter(function (l) { return l.empId === r.empId && l.dateFrom <= r.date && (l.dateTo || l.dateFrom) >= r.date && l.status !== 'ไม่อนุมัติ'; });
    var scan = mine.filter(function (l) { return l.source === HRT_SRC_ && l.dateFrom === r.date; });
    var other = mine.filter(function (l) { return l.source !== HRT_SRC_ && l.type !== 'late'; });
    var work = r.dayStatus !== 'วันหยุด' || r.kind;
    var lateMin = hrtLateAfterLeave_(r.lateMin, r.timeIn, r.shift, hrtLeaveAllow_(leaves, st, r.empId, r.date, r.shift));   // หักช่วงที่ลา (10/12/69)
    // ประเภทการขาด / ลาของวันนั้น: เฉพาะที่ HR เลือกเองในหน้าลงเวลา · "ขาดงาน" ตามไฟล์ไม่ลงหน้าการลาอัตโนมัติแล้ว (ผู้ใช้ขอ 24/11/69)
    // มีใบลาอื่นอยู่แล้ว = ไม่ลงซ้ำ · รายการขาดงานอัตโนมัติเดิมของวันนั้นจะถูกลบเมื่อนำเข้า / แก้แถวนั้นอีกครั้ง
    var off = r.kind ? (r.kind === 'ok' ? '' : r.kind) : '';
    if (off && other.length) off = '';
    var wantLate = work && lateMin > 0 && !(r.kind && r.kind !== 'ok');
    var keep = {};
    var put = function (type, build) {
      var cur = scan.filter(function (l) { return l.type === type; });
      var rec = cur[0] || { id: purId_('LV'), empId: r.empId, type: type, dateFrom: r.date, dateTo: r.date, files: '[]', createdAt: now, source: HRT_SRC_, decidedAt: '' };
      build(rec); rec.status = 'อนุมัติ'; rec.approver = r.editedAt ? 'HR (หน้าลงเวลา)' : HRT_SRC_; rec.updatedAt = now;
      purWrite_(ss, 'hr_leaves', rec); keep[rec.id] = 1;
    };
    if (wantLate) { put('late', function (rec) { rec.days = 0; rec.minutes = lateMin; rec.reason = 'สแกนเข้า ' + (r.timeIn || '-') + (r.shift ? ' (กะ ' + r.shift + ')' : ''); }); nLate++; }
    if (off) {
      put(off, function (rec) { rec.days = hrWorkDays_(r.date, r.date, st) || 1; rec.minutes = ''; rec.reason = r.kind ? (r.remark || HRT_KINDS_[off] + ' (HR บันทึกในหน้าลงเวลา)') : 'ไม่มีเวลาสแกน (จากเครื่องสแกน)'; });
      if (off === 'absent') nAbs++;
    }
    scan.forEach(function (l) { if (!keep[l.id]) del.push(l._row); });
  });
  if (del.length) { var lsh = purSheet_(ss, 'hr_leaves'); del.filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(function (a, b) { return b - a; }).forEach(function (n) { lsh.deleteRow(n); }); }
  return { late: nLate, absent: nAbs, unmatched: Object.keys(unmatched) };
}
// HR แก้แถวลงเวลา 1 แถว (เวลาเข้า / ออก / สาย / ออกก่อน / สถานะ / หมายเหตุ) แล้วปรับแท็บการลาของวันนั้นตาม
// นาทีสาย / ออกก่อน จากกะของแถว (เช่น "07:00-18:00") · วันหยุด / ไม่มีกะ = ไม่คิด
function hrtRecalc_(row, late, early) {
  var m = String(row.shift || '').match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
  if (!m || row.dayStatus === 'วันหยุด') return;
  var mi = function (t) { var x = String(t || '').match(/^(\d{1,2}):(\d{2})/); return x ? +x[1] * 60 + +x[2] : null; };
  if (late) { var a = mi(row.timeIn), b = mi(m[1]); row.lateMin = a != null && b != null && a > b ? a - b : 0; }
  if (early) { var c = mi(row.timeOut), d = mi(m[2]); row.earlyMin = c != null && d != null && d > c ? d - c : 0; }
}
function hrTimeEdit(token, id, x) {
  var dept = requireHr_(token);
  x = x || {};
  if (x.kind && !HRT_KINDS_[x.kind]) return { ok: false, error: 'สถานะไม่ถูกต้อง' };
  return purLocked_(function () {
    var ss = hrtBook_(dept), row = hrById_(purRead_(ss, 'hr_time'), String(id || ''));
    if (!row) return { ok: false, error: 'ไม่พบรายการ' };
    if (!row.empId) return { ok: false, error: 'ยังไม่ได้จับคู่รายชื่อนี้กับทะเบียน — จับคู่ก่อนแล้วค่อยแก้' };
    var now = purNow_(), before = [row.timeIn, row.timeOut, row.lateMin, row.kind || '', row.remark].join(' / ');
    var oIn = row.timeIn || '', oOut = row.timeOut || '', oLate = Number(row.lateMin) || 0, oEarly = Number(row.earlyMin) || 0;
    row.timeIn = hrtTime_(x.timeIn); row.timeOut = hrtTime_(x.timeOut);
    row.lateMin = Math.max(0, Math.round(Number(x.lateMin) || 0)); row.earlyMin = Math.max(0, Math.round(Number(x.earlyMin) || 0));
    // HR แก้เวลาเข้า / ออก แต่ไม่ได้แก้นาทีสาย / ออกก่อน → คิดใหม่จากกะของวันนั้น (ผู้ใช้เจอ 8/12/69: แก้เวลาเข้าเป็น 07:00 แล้วยังสาย 11 ชม.)
    hrtRecalc_(row, row.timeIn !== oIn && row.lateMin === oLate, row.timeOut !== oOut && row.earlyMin === oEarly);
    row.kind = x.kind ? String(x.kind) : ''; row.remark = purClean_(x.remark, 120); row.editedAt = now;
    purWrite_(ss, 'hr_time', row);
    HRCE_LV_DONE_ = true;   // มาสาย / การลาของคนนี้คนเดียว — ไม่ต้องให้ประวัติของทุกคนคำนวณใหม่ (hrcPersonTouch_ ด้านล่าง · ทั้งการทำงานนี้ รวมตอนจบคำสั่ง)
    var res = hrtSyncLeaves_(ss, [row], now);
    purLogWrite_(ss, 'แก้ข้อมูลลงเวลา', 'hr_time', row.id, (row.name || '') + ' ' + row.date + ' · ' + before + ' → ' + [row.timeIn, row.timeOut, row.lateMin, row.kind, row.remark].join(' / '));
    hrcPersonTouch_(ss, [row.empId]);   // เดิม hrcBump_('HRC_RV') = ทุกคนเปิดหน้าลงเวลาช้า (11/12/69)
    return { ok: true, row: hrtOut_(row), late: res.late, absent: res.absent };
  });
}

// HR ลงเวลาให้ จากกล่อง "ลงเวลาไม่สำเร็จวันนี้" ในหน้าลงเวลาเข้า-ออก (ผู้ใช้ขอ 10/12/69)
// เขียนลงแถวลงเวลาด้วยใบหน้าของวันนั้น (F<yyyymmdd>_<empId>) — มีแล้วแก้เฉพาะเวลาเข้า หรือ ออก · ยังไม่มีสร้างใหม่
// คิดนาทีสาย / ออกก่อนจากกะของคนนั้น (หักใบลาช่วงเช้า) แล้วปรับรายการมาสายในการลาตาม · บันทึกในประวัติใช้งานลงเวลาว่า HR บันทึกให้
function hrTimeManual(token, empId, date, kind, time, note, lineName) {
  var dept = requireHr_(token), d = accDate_(date) || '', t = hrtTime_(time), id0 = purClean_(empId, 40);
  if (t) t = ('0' + t).slice(-5);
  if (!d) return { ok: false, error: 'วันที่ไม่ถูกต้อง' };
  if (d > purToday_()) return { ok: false, error: 'ลงเวลาล่วงหน้าไม่ได้' };
  if (kind !== 'in' && kind !== 'out') return { ok: false, error: 'เลือกเวลาเข้างาน หรือ ออกงาน' };
  if (!t) return { ok: false, error: 'ใส่เวลาให้ถูกต้อง เช่น 07:05' };
  if (!id0) return { ok: false, error: 'เลือกพนักงาน' };
  return purLocked_(function () {
    var ss = hrtBook_(dept), emp = hrPeople_(ss).filter(function (e) { return e.id === id0; })[0];
    if (!emp) return { ok: false, error: 'ไม่พบพนักงานในทะเบียน' };
    var cfg = hrcCfg_(ss), day = hrcDay_(cfg, d, emp.id), now = purNow_(), rid = 'F' + d.replace(/-/g, '') + '_' + emp.id;
    var row = hrcFindRow_(ss, rid, hrcRowHint_(rid)), isNew = !row;
    if (!row) row = { id: rid, date: d, machineId: HRC_SRC_, empId: emp.id, kind: '', importedAt: now };
    if (kind === 'out' && row.timeIn && t < row.timeIn) return { ok: false, error: 'เวลาออกงานต้องหลังเวลาเข้างาน (' + row.timeIn + ' น.)' };
    if (kind === 'in' && row.timeOut && t > row.timeOut) return { ok: false, error: 'เวลาเข้างานต้องก่อนเวลาออกงาน (' + row.timeOut + ' น.)' };
    var before = (row.timeIn || '-') + ' / ' + (row.timeOut || '-');
    row.name = emp.fullName; row.dept = emp.group || ''; row.dayStatus = day.work ? 'วันทำงาน' : 'วันหยุด';
    row.shift = day.work ? day.inT + '-' + day.outT : '';
    if (kind === 'in') { row.timeIn = t; hrtRecalc_(row, true, false); } else { row.timeOut = t; hrtRecalc_(row, false, true); }
    if (kind === 'in' && Number(row.lateMin) > 0) try { row.lateMin = hrtLateAfterLeave_(row.lateMin, t, row.shift, hrtLeaveAllow_(purRead_(ss, 'hr_leaves'), hrSettings_(ss), emp.id, d, row.shift)); } catch (e) {}
    var tag = 'HR บันทึกเวลา' + (kind === 'in' ? 'เข้า' : 'ออก') + 'ให้ ' + t;
    row.remark = purClean_([String(row.remark || '').replace(/\s*·?\s*HR บันทึกเวลา(เข้า|ออก)ให้ \d{1,2}:\d{2}/g, ''), tag, purClean_(note, 80)].filter(String).join(' · '), 160);
    row.editedAt = now;
    purWrite_(ss, 'hr_time', row);
    if (isNew && !row._row) try { row._row = ss.getSheetByName(HRT_TABLE_.tab).getLastRow(); hrcPutHint_(rid, row._row); } catch (e) {}
    HRCE_LV_DONE_ = true;   // เฉพาะคนนี้ (hrcPersonTouch_)
    var res = hrtSyncLeaves_(ss, [row], now);
    hrcPutRec_(emp.id, d, hrcRowOut_(row));
    purLogWrite_(ss, 'HR ลงเวลาให้', 'hr_time', rid, (emp.nickname || emp.fullName) + ' ' + d + ' · ' + before + ' → ' + (row.timeIn || '-') + ' / ' + (row.timeOut || '-') + (note ? ' · ' + note : ''));
    hrcLog_({ emp: emp, action: kind === 'in' ? 'ลงเวลาเข้างาน' : 'ลงเวลาออกงาน', ok: true, detail: tag + ' น.' + (note ? ' · ' + purClean_(note, 80) : '') + (lineName ? ' · แทนบัญชี LINE: ' + purClean_(lineName, 80) : '') });
    try { CacheService.getScriptCache().remove('HRCFL_' + d); } catch (e) {}
    hrcPersonTouch_(ss, [emp.id]);   // เฉพาะคนนี้ (เดิม hrcBump_('HRC_RV') ทุกคน, 11/12/69)
    return { ok: true, row: hrtOut_(row), late: Number(row.lateMin) || 0, early: Number(row.earlyMin) || 0, sync: res.late };
  });
}
