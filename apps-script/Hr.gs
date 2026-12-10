// ==================== ฝ่ายบุคคล (HR) ====================
//
// ข้อมูลเก็บใน Google Sheet ของฝ่าย (ตั้งลิงก์ในหน้าผู้ดูแลระบบ) · ไฟล์เอกสารเก็บในโฟลเดอร์ Drive ของฝ่าย (ไม่เปิดสาธารณะ)
//   พนักงาน (ทะเบียนประวัติ + รูปย่อเก็บในเซลล์) · เอกสารพนักงาน (บัตร/พาสปอร์ต/วีซ่า/ใบอนุญาตทำงาน/ตรวจสุขภาพ + วันหมดอายุ)
//   การลา (ลาป่วย/กิจ/พักร้อน/... + ขาดงาน/มาสาย) · การอบรม (ผู้เข้าอบรมหลายคน) · วินัย / ใบเตือน · ตั้งค่า · ประวัติแก้ไข
// ใช้ตัวอ่าน/เขียนชีตของ Purchasing.gs (อ่านตามชื่อหัวคอลัมน์) — ตาราง HR ลงทะเบียนเพิ่มใน PUR_TABLES_ ตอนเปิดชีต
// ทุกฟังก์ชันต้องมีตั๋วของฝ่าย HR (requireHr_) · แก้ไขทุกครั้งบันทึกในแท็บประวัติแก้ไข

var HR_TABLES_ = {
  hr_emps: { tab: 'พนักงาน', cols: [
    ['id', 'รหัส'], ['code', 'รหัสพนักงาน'], ['seq', 'ลำดับ'], ['fullName', 'ชื่อ-นามสกุล'], ['nickname', 'ชื่อเล่น'], ['gender', 'เพศ'],
    ['nationality', 'สัญชาติ'], ['religion', 'ศาสนา'], ['birthDate', 'วันเกิด'], ['idNo', 'เลขบัตรประชาชน / พาสปอร์ต'], ['phone', 'เบอร์โทร'],
    ['addrReg', 'ที่อยู่ตามทะเบียนบ้าน'], ['addrNow', 'ที่อยู่ปัจจุบัน'], ['building', 'อาคาร'], ['position', 'ตำแหน่ง'], ['group', 'แผนก'],
    ['empType', 'ประเภทการจ้าง'], ['startDate', 'วันเริ่มงาน'], ['status', 'สถานะ'], ['endDate', 'วันที่ออก'], ['endReason', 'เหตุผลที่ออก'],
    ['emergencyName', 'ผู้ติดต่อฉุกเฉิน'], ['emergencyPhone', 'เบอร์ผู้ติดต่อฉุกเฉิน'], ['education', 'วุฒิการศึกษา'], ['note', 'หมายเหตุ'],
    ['photoThumb', 'รูปย่อ'], ['photo', 'รูปถ่าย (ไฟล์)'], ['files', 'เอกสารแนบ'], ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด'],
    ['vacDays', 'วันลาพักร้อน (วัน/ปี)'], ['nameAlt', 'ชื่อ-นามสกุล (อีกภาษา)']] },   // พักร้อนรายคน (ผู้ใช้ขอ 20/11/69): ชม. = วัน × ชม. จ.–พฤ. · ว่าง = ใช้ค่าเริ่มต้นในหน้าตั้งค่า
  hr_docs: { tab: 'เอกสารพนักงาน', cols: [
    ['id', 'รหัส'], ['empId', 'รหัสพนักงานในระบบ'], ['type', 'ประเภทเอกสาร'], ['number', 'เลขที่'], ['issueDate', 'วันที่ออก'],
    ['expiryDate', 'วันหมดอายุ'], ['note', 'หมายเหตุ'], ['files', 'ไฟล์แนบ'], ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด']] },
  hr_leaves: { tab: 'การลา', cols: [
    ['id', 'รหัส'], ['empId', 'รหัสพนักงานในระบบ'], ['type', 'ประเภท'], ['dateFrom', 'ตั้งแต่วันที่'], ['dateTo', 'ถึงวันที่'],
    ['days', 'จำนวนวัน'], ['minutes', 'นาที (มาสาย)'], ['reason', 'เหตุผล'], ['status', 'สถานะ'], ['approver', 'ผู้อนุมัติ'],
    ['files', 'ไฟล์แนบ'], ['createdAt', 'บันทึกเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด'], ['source', 'ช่องทาง'], ['decidedAt', 'วันที่อนุมัติ'], ['supervisor', 'หัวหน้างาน'], ['filledBy', 'ผู้กรอกใบลา']] },
  hr_trainings: { tab: 'การอบรม', cols: [
    ['id', 'รหัส'], ['title', 'หลักสูตร'], ['date', 'วันที่อบรม'], ['hours', 'จำนวนชั่วโมง'], ['kind', 'ประเภท'], ['trainer', 'วิทยากร'],
    ['place', 'สถานที่'], ['attendees', 'ผู้เข้าอบรม'], ['note', 'หมายเหตุ'], ['files', 'ไฟล์แนบ'], ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด']] },
  hr_disc: { tab: 'วินัย', cols: [
    ['id', 'รหัส'], ['empId', 'รหัสพนักงานในระบบ'], ['date', 'วันที่'], ['level', 'ระดับ'], ['reason', 'ความผิด / เหตุผล'],
    ['action', 'การดำเนินการ'], ['files', 'ไฟล์แนบ'], ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด']] },
  hr_settings: { tab: 'ตั้งค่า', cols: [['id', 'รายการ'], ['value', 'ค่า']] }
};
var HR_LEAVE_TYPES_ = { sick: 'ลาป่วย', personal: 'ลากิจ', unpaid: 'ลากิจไม่รับค่าจ้าง', vacation: 'ลาพักร้อน', birthday: 'ลาวันเกิด', maternity: 'ลาคลอด', paternity: 'ลาดูแลบุตร (ชาย)', ordain: 'ลาบวช', military: 'ลารับราชการทหาร',
  training: 'ลาเพื่อฝึกอบรม', other: 'ลาอื่นๆ', absent: 'ขาดงาน', late: 'มาสาย' };
// ลาคลอด / ลาดูแลบุตร (ชาย) นับทุกวันรวมวันหยุด (ผู้ใช้เลือก 20/11/69) — 1 วัน = ชม. มาตรฐาน (จ.–พฤ.) เพื่อให้ "(x วัน)" ตรงกับวันปฏิทิน
var HR_CAL_TYPES_ = { maternity: 1, paternity: 1 };
// ลาคลอดจ่ายค่าจ้าง 90 วันแรกของปี (สิทธิ์ 120 วัน) — ตั้งได้ที่ตั้งค่า maternityPaidDays
var HR_DOC_TYPES_ = { idcard: 'บัตรประชาชน', passport: 'พาสปอร์ต', visa: 'วีซ่า', workpermit: 'ใบอนุญาตทำงาน (Work Permit)', pink: 'บัตรชมพู / บัตรประจำตัวคนต่างด้าว',
  health: 'ตรวจสุขภาพประจำปี / ใบรับรองแพทย์', food: 'อบรมสุขาภิบาลอาหาร', driving: 'ใบขับขี่', contract: 'สัญญาจ้าง', other: 'อื่นๆ' };
var HR_DISC_LEVELS_ = { verbal: 'ตักเตือนด้วยวาจา', written1: 'ใบเตือนครั้งที่ 1', written2: 'ใบเตือนครั้งที่ 2', suspend: 'พักงาน', terminate: 'เลิกจ้าง' };
var HR_SETTINGS_DEFAULT_ = {
  quotas: JSON.stringify({ sick: 30, personal: 3, vacation: 6, birthday: 1, maternity: 120, paternity: 15, ordain: 15 }), maternityPaidDays: '90', maternityPaidHours: '',
  buildings: 'G1, G2, G3, ออฟฟิศ', groups: 'ผลิต, ออฟฟิศ', alertDays: '60', workDays: 'จ-ศ',
  // ชั่วโมงทำงานต่อวัน (ผู้ใช้กำหนด 20/11/69): จ.–พฤ. 10 ชม. · ศ. 8 ชม. · เสาร์ไม่ทำงาน — การลาคิดเป็นชั่วโมงตามวันจริง
  hoursMonThu: '10', hoursFri: '8', hoursSat: '0',
  // สิทธิ์ลาเป็นชั่วโมง (HR ตั้งเองในหน้าตั้งค่า) — ประเภทที่ยังไม่ได้ตั้ง ใช้ quotas (วัน) × ชม. จ.–พฤ. ไปก่อน
  quotaHours: '',
  // พักร้อนเพิ่มตามอายุงาน (ผู้ใช้ขอ 4/12/69): ครบ 1 ปีได้สิทธิ์ตั้งต้น · ปีปฏิทินถัดไปบวก vacStep วัน/ปี · vacMaxDays = เพดาน (ว่าง = ไม่จำกัด) · ใช้ไม่หมดตัดทิ้งทุกปี
  vacStep: '1', vacMaxDays: '',
  fmRegister: '', fmProfile: '', fmLeave: '', fmCard: 'FM-HR-01-12 Rev.00 เริ่มใช้วันที่ 1/11/2025'
};
var HR_STATUS_ = { 'ทำงาน': 1, 'ทดลองงาน': 1, 'พักงาน': 1, 'ลาออก': 1 };

// ---------- พื้นฐาน ----------
function requireHr_(token) {
  var dept = requireDept_(token);
  if (DEPT_MODULES_[dept.key] !== 'hr') throw new Error('แผนกนี้ไม่มีระบบบุคคล');
  return dept;
}
function hrRegister_() {
  Object.keys(HR_TABLES_).forEach(function (k) { PUR_TABLES_[k] = HR_TABLES_[k]; });
  ['birthDate', 'startDate', 'endDate', 'issueDate', 'expiryDate', 'dateFrom', 'dateTo'].forEach(function (k) { PUR_DATE_KEYS_[k] = 1; });
  ['seq', 'days', 'minutes', 'hours'].forEach(function (k) { PUR_NUM_KEYS_[k] = 1; });
}
function hrBook_(dept) {
  hrRegister_();
  var ss = purBook_(dept);
  var have = purRead_(ss, 'hr_settings').map(function (x) { return x.id; });
  var miss = Object.keys(HR_SETTINGS_DEFAULT_).filter(function (k) { return have.indexOf(k) < 0; });
  if (miss.length) purLocked_(function () {
    var again = purRead_(ss, 'hr_settings').map(function (x) { return x.id; });
    miss.forEach(function (k) { if (again.indexOf(k) < 0) purWrite_(ss, 'hr_settings', { id: k, value: HR_SETTINGS_DEFAULT_[k] }); });
  });
  DB_READING_ = true;   // แค่ตรวจว่ามีแท็บครบ ไม่ใช่การแก้ข้อมูล
  try { ['hr_emps', 'hr_docs', 'hr_leaves', 'hr_trainings', 'hr_disc'].forEach(function (t) { purSheet_(ss, t); }); } finally { DB_READING_ = false; }
  return ss;
}
function hrSettings_(ss) {
  var s = {};
  Object.keys(HR_SETTINGS_DEFAULT_).forEach(function (k) { s[k] = HR_SETTINGS_DEFAULT_[k]; });
  purRead_(ss, 'hr_settings').forEach(function (x) { if (x.id) s[x.id] = String(x.value == null ? '' : x.value); });
  var q = {}; try { q = JSON.parse(s.quotas || '{}') || {}; } catch (e) {}
  var qh = {}; try { qh = JSON.parse(s.quotaHours || '{}') || {}; } catch (e) {}
  var dh = hrDayHours_(s), std = dh[1] || 8;
  s.dayHours = dh; s.stdHours = std; s.quotaDays = q; s.quotaHoursSet = qh; s.quotaFromDays = [];
  // quotaMap = สิทธิ์เป็นชั่วโมง (ใช้คำนวณยอดคงเหลือทุกหน้า)
  var qm = {};
  if (q.maternity == null || Number(q.maternity) === 98) q.maternity = 120;   // สิทธิ์ใหม่ (ผู้ใช้กำหนด 20/11/69)
  if (q.paternity == null) q.paternity = 15;
  if (q.birthday == null) q.birthday = 1;   // ลาวันเกิด (ผู้ใช้ขอ 23/11/69) ค่าเริ่มต้น 1 วัน/ปี · ตั้งเป็นชั่วโมงได้ที่หน้าตั้งค่า
  s.quotaDays = q;
  Object.keys(HR_LEAVE_TYPES_).forEach(function (k) {
    // ลาคลอด / ดูแลบุตร: ตั้งเป็นชั่วโมงได้ (ผู้ใช้ขอ 20/11/69) · ยังไม่ตั้ง = วัน × ชม. มาตรฐาน (1 วันปฏิทิน = ชม. จ.–พฤ.)
    // ลาพักร้อน: สิทธิ์ของแต่ละคนไม่เท่ากัน (ผู้ใช้ขอ 20/11/69) → ใส่จำนวนวันในทะเบียนพนักงาน (vacDays) · ไม่ตั้งเป็นชั่วโมงในหน้าตั้งค่าแล้ว
    // quotaMap.vacation = ค่าเริ่มต้น (วัน) × ชม. มาตรฐาน ใช้กับคนที่ยังไม่ได้ใส่วันพักร้อน (hrQuota_ / quotaOf ในหน้าเว็บ)
    if (k === 'vacation') { if (q.vacation != null && q.vacation !== '') qm.vacation = Math.round((Number(q.vacation) || 0) * std * 100) / 100; return; }
    if (HR_CAL_TYPES_[k]) { if (qh[k] !== undefined && qh[k] !== '' && qh[k] !== null) qm[k] = Math.max(0, Number(qh[k]) || 0); else if (q[k] != null && q[k] !== '') qm[k] = Math.round((Number(q[k]) || 0) * std * 100) / 100; return; }
    if (qh[k] !== undefined && qh[k] !== '' && qh[k] !== null) qm[k] = Math.max(0, Number(qh[k]) || 0);
    else if (q[k] !== undefined && q[k] !== '' && q[k] !== null) { qm[k] = Math.round((Number(q[k]) || 0) * std * 100) / 100; s.quotaFromDays.push(k); }
  });
  s.quotaMap = qm;
  s.maternityPaidH = s.maternityPaidHours !== '' && isFinite(Number(s.maternityPaidHours)) ? Math.max(0, Number(s.maternityPaidHours)) : (Number(s.maternityPaidDays) || 90) * std;   // ลาคลอดจ่ายค่าจ้าง (ชม.)
  return s;
}
// ---------- ชั่วโมงลา (20/11/69) ----------
// ชั่วโมงทำงานของแต่ละวันในสัปดาห์ [อา, จ, อ, พ, พฤ, ศ, ส]
function hrDayHours_(st) {
  var n = function (v, d) { var x = Number(v); return isFinite(x) && String(v) !== '' ? Math.max(0, Math.min(24, x)) : d; };
  var a = n(st.hoursMonThu, 10), f = n(st.hoursFri, 8), sa = n(st.hoursSat, 0);
  return [0, a, a, a, a, f, sa];
}
function hrRangeHours_(from, to, st) {
  var dh = hrDayHours_(st), h = 0, d = purToDate_(from), end = purToDate_(to);
  while (d <= end) { h += dh[d.getDay()]; d.setDate(d.getDate() + 1); }
  return h;
}
// ชั่วโมงของใบลา: มาสาย = 0 (นับเป็นครั้ง/นาที) · ลาเป็นชั่วโมง = นาที ÷ 60 · ลาเป็นวัน = ชม. ของวันทำงานจริงในช่วงนั้น (ครึ่งวัน = ครึ่งหนึ่ง)
function hrLeaveHours_(l, st) {
  if (!l || l.type === 'late') return 0;
  if (HR_CAL_TYPES_[l.type]) {   // นับทุกวัน: วัน × ชม. มาตรฐาน
    var cf = purDate_(l.dateFrom), ct = purDate_(l.dateTo) || cf; if (!cf) return 0;
    var cal = hrDays_(cf, ct) + 1, cd = Number(l.days), stdh = hrDayHours_(st)[1] || 10;
    return Math.round((isFinite(cd) && String(l.days) !== '' && cd < cal ? cd : cal) * stdh * 100) / 100;
  }
  var mins = Number(l.minutes) || 0;
  if (mins > 0) return Math.round(mins / 60 * 100) / 100;
  var f = purDate_(l.dateFrom), t = purDate_(l.dateTo) || f;
  if (!f) return 0;
  var cnt = hrWorkDays_(f, t, st), full = hrRangeHours_(f, t, st), d = Number(l.days);
  if (!cnt) return 0;
  if (!isFinite(d) || String(l.days) === '' || d >= cnt) return full;   // ข้อมูลเก่าที่นับวันเสาร์ด้วย → ใช้วันทำงานจริง
  return Math.round(full * d / cnt * 100) / 100;
}
// ส่วนของใบลาที่อยู่ในช่วง from–to (ผู้ใช้ขอ 21/11/69: Dashboard นับเฉพาะวันที่อยู่ในช่วง และนับวันตามจริง)
// คืน { h: ชั่วโมง, d: วัน } — วันเต็มของวันศุกร์ (8 ชม.) = 1 วัน · ลาเป็นชั่วโมง = ชม. ÷ ชม. ของวันนั้น · ครึ่งวัน / แก้จำนวนวัน = ตามสัดส่วน
function hrLeavePart_(l, st, from, to) {
  var z = { h: 0, d: 0 };
  if (!l || l.type === 'late') return z;
  var f = purDate_(l.dateFrom), t = purDate_(l.dateTo) || f; if (!f) return z;
  var a = f > from ? f : from, b = t < to ? t : to; if (a > b) return z;
  var dh = hrDayHours_(st), r2 = function (x) { return Math.round(x * 100) / 100; };
  if (HR_CAL_TYPES_[l.type]) {   // ลาคลอด / ลาดูแลบุตร: นับทุกวัน
    var cal = hrDays_(f, t) + 1, cd = Number(l.days), k = isFinite(cd) && String(l.days) !== '' && cd < cal ? cd / cal : 1, n = (hrDays_(a, b) + 1) * k;
    return { h: r2(n * (dh[1] || 10)), d: r2(n) };
  }
  var mins = Number(l.minutes) || 0;
  if (mins > 0) { var dayH = dh[purToDate_(f).getDay()] || dh[1] || 10; return { h: r2(mins / 60), d: r2(mins / 60 / dayH) }; }
  var cnt = hrWorkDays_(f, t, st); if (!cnt) return z;
  var d = Number(l.days), k2 = !isFinite(d) || String(l.days) === '' || d >= cnt ? 1 : d / cnt;
  return { h: r2(hrRangeHours_(a, b, st) * k2), d: r2(hrWorkDays_(a, b, st) * k2) };
}
function hrLeaveOut_(l, st) { l = hrFilesOut_(l); l.hours = hrLeaveHours_(l, st); return l; }
function hrFmtH_(h, st) {   // "20 ชม. (2 วัน)"
  var v = Math.round((Number(h) || 0) * 100) / 100, std = (st && st.stdHours) || 10, d = Math.round(v / std * 100) / 100;
  return v.toLocaleString('en-US') + ' ชม. (' + d + ' วัน)';
}
function hrText_(v, max) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max || 500); }
function hrNum_(v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : ''; }
function hrDays_(a, b) { return Math.round((purToDate_(b) - purToDate_(a)) / 864e5); }
function hrAddDays_(iso, n) { var d = purToDate_(iso); d.setDate(d.getDate() + n); return Utilities.formatDate(d, PUR_TZ_, 'yyyy-MM-dd'); }
function hrById_(rows, id) { return rows.filter(function (x) { return x.id === id; })[0] || null; }
function hrEmpOut_(e) { delete e.photoThumb; e.photo = sheJsonOr_(e.photo); e.files = purParseFiles_(e.files); return e; }
function sheJsonOr_(v) { try { var o = typeof v === 'string' ? JSON.parse(v || 'null') : v; return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
function hrFilesOut_(x) { x.files = purParseFiles_(x.files); return x; }
function hrActive_(e) { return e.status !== 'ลาออก'; }
// พนักงาน Job (แท็บ "พนักงาน Job", HrJob.gs) ใช้ระบบการลาร่วมกัน (ผู้ใช้ขอ 19/11/69) — แปลงเป็นรูปแบบเดียวกับพนักงาน
// ใช้เฉพาะงานการลา / แบบฟอร์ม QR / เช็คพนักงานรายวัน · ทะเบียนพนักงานและ Dashboard ยังนับเฉพาะแท็บ "พนักงาน"
function hrJobAsEmp_(j) {
  return { id: j.id, fullName: j.name, nickname: j.nickname, building: j.building, group: 'Job', position: 'พนักงาน Job', empType: 'Job', startDate: j.startDate, endDate: j.endDate, nationality: j.nationality, gender: j.gender,
    status: j.status === 'ลาออก' ? 'ลาออก' : 'ทำงาน', photoThumb: j.photoThumb, seq: 10000 + (Number(j.seq) || 0), isJob: true };
}
function hrJobsAsEmps_(ss) { PUR_TABLES_.hr_jobs = HRJ_TABLE_; PUR_NUM_KEYS_.seq = 1; hrjInitNat_(ss); return purRead_(ss, 'hr_jobs').map(hrJobAsEmp_); }
// คนไทย / พม่า / อื่น ๆ — แยกพนักงานประจำกับพนักงาน Job (Dashboard, ผู้ใช้ขอ 19/11/69)
function hrNatOf_(e) { var n = String(e.nationality || ''); return /ไทย|thai/i.test(n) ? 'thai' : /พม่า|เมียนมา|myanmar|burm/i.test(n) ? 'mm' : 'other'; }
// แยกชาย / หญิง ด้วย (ผู้ใช้ขอ 19/11/69) — m / f / u (ไม่ระบุเพศ) นับรวมพนักงาน + Job
function hrSexOf_(e) { var g = String(e.gender || ''); return /หญิง|^f/i.test(g) ? 'f' : /ชาย|^m/i.test(g) ? 'm' : 'u'; }
function hrNatSplit_(staff, jobs) {
  // s / j = ชาย-หญิง แยกพนักงานประจำ / Job (กล่องพม่าแยกพนักงานกับ Job — ผู้ใช้ขอ 19/11/69)
  var mk = function () { return { staff: 0, job: 0, m: 0, f: 0, u: 0, s: { m: 0, f: 0, u: 0 }, j: { m: 0, f: 0, u: 0 } }; }, o = { thai: mk(), mm: mk(), other: mk() };
  staff.forEach(function (e) { var x = o[hrNatOf_(e)], g = hrSexOf_(e); x.staff++; x[g]++; x.s[g]++; });
  jobs.forEach(function (e) { var x = o[hrNatOf_(e)], g = hrSexOf_(e); x.job++; x[g]++; x.j[g]++; });
  return o;
}
// ตาราง สัญชาติ × เพศ (พนักงาน + Job)
function hrNatGender_(people) {
  var m = {};
  // แถวพนักงาน Job แยกจากพนักงานประจำ เช่น "เมียนมา" กับ "เมียนมา (Job)"
  people.forEach(function (e) { var k = (String(e.nationality || '').trim() || 'ไม่ระบุ') + (e.isJob ? ' (Job)' : ''), x = m[k] = m[k] || { name: k, job: !!e.isJob, m: 0, f: 0, u: 0, n: 0 }; x[hrSexOf_(e)]++; x.n++; });
  return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.n - a.n; });
}
// หัวหน้างาน (เลือกในแบบฟอร์มลา QR — ผู้ใช้ขอ 20/11/69): คนที่ยังทำงานและตำแหน่งมีคำว่า "หัวหน้า"
function hrSupervisors_(ss) {
  return purRead_(ss, 'hr_emps').filter(function (e) { return hrActive_(e) && /หัวหน้า/.test(String(e.position || '')); })
    .sort(function (a, b) { return (Number(a.seq) || 9999) - (Number(b.seq) || 9999); })
    .map(function (e) { return { id: e.id, name: e.fullName, nick: e.nickname || '', position: e.position || '' }; });
}
function hrPeople_(ss) { return purRead_(ss, 'hr_emps').concat(hrJobsAsEmps_(ss)); }
// วันลา (นับวันทำงาน): ไม่นับวันอาทิตย์ (ตั้งค่า workDays = 'จ-ศ' ไม่นับเสาร์ด้วย)
// st = ตั้งค่า (วันที่มีชั่วโมงทำงาน > 0 = วันทำงาน) · ส่งเป็นข้อความ 'จ-ส' / 'จ-ศ' แบบเดิมก็ได้
function hrWorkDays_(from, to, st) {
  var n = 0, d = purToDate_(from), end = purToDate_(to), dh = st && typeof st === 'object' ? hrDayHours_(st) : null;
  while (d <= end) { var w = d.getDay(); if (dh ? dh[w] > 0 : (w !== 0 && !(st === 'จ-ศ' && w === 6))) n++; d.setDate(d.getDate() + 1); }
  return n;
}

// ---------- โหลดข้อมูลทั้งหมดของหน้า (การลาตั้งแต่ต้นปีที่แล้ว) ----------
// ถึงวันที่ลาออกที่ตั้งไว้ล่วงหน้าแล้ว → เปลี่ยนสถานะเป็นลาออกให้เอง (พนักงาน + Job; ผู้ใช้ขอ 27/11/69) · เรียกตอนโหลดหน้า HR / แบบฟอร์มลา
function hrAutoResign_(ss) {
  var today = purToday_(), n = 0;
  [['hr_emps', 'ลาออก'], ['hr_jobs', 'ลาออก']].forEach(function (t) {
    if (t[0] === 'hr_jobs') { PUR_TABLES_.hr_jobs = HRJ_TABLE_; PUR_NUM_KEYS_.seq = 1; }
    purRead_(ss, t[0]).forEach(function (r) {
      if (r.endDate && String(r.endDate) <= today && r.status !== t[1]) {
        r.status = t[1]; r.updatedAt = purNow_(); purWrite_(ss, t[0], r); n++;
        purLogWrite_(ss, 'เปลี่ยนเป็นลาออกอัตโนมัติ (ถึงวันที่ออก)', t[0], r.id, (r.fullName || r.name || '') + ' · วันที่ออก ' + r.endDate);
      }
    });
  });
  if (n) { rcTouchDept_('HR'); try { hrcBump_('HRC_VER'); } catch (e) {} }   // หน้าลงเวลาจำข้อมูลคนไว้ → คนลาออกต้องใช้ไม่ได้ทันที
  return n;
}
function hrLoad(token) {
  var dept = requireHr_(token), ss = hrReadBook_(dept, hrPrepJob_), today = purToday_(), since = (+today.slice(0, 4) - 1) + '-01-01', st = hrSettings_(ss);
  try { hrAutoResign_(ss); } catch (e) {}
  return {
    ok: true, today: today, sheetUrl: ss.getUrl(), hasFolder: !!deptConfig_(dept.key).folderId, settings: st,
    emps: purRead_(ss, 'hr_emps').map(hrEmpOut_).sort(function (a, b) { return (Number(a.seq) || 9999) - (Number(b.seq) || 9999); }),
    docs: purRead_(ss, 'hr_docs').map(hrFilesOut_),
    leaves: purRead_(ss, 'hr_leaves').filter(function (l) { return String(l.dateTo || l.dateFrom) >= since; }).map(function (l) { return hrLeaveOut_(l, st); }),
    supervisors: hrSupervisors_(ss),
    trainings: purRead_(ss, 'hr_trainings').map(function (t) { t.attendees = sheJson_(t.attendees, []); return hrFilesOut_(t); }),
    disc: purRead_(ss, 'hr_disc').map(hrFilesOut_),
    jobs: hrJobsAsEmps_(ss).map(function (j) { delete j.photoThumb; return j; })   // ไว้แสดงชื่อในรายการลา
  };
}
// รูปย่อพนักงานทั้งหมด { empId: dataUrl } — แยกจาก hrLoad เพราะขนาดใหญ่ (โหลดครั้งเดียว)
function hrPhotos(token) {
  var dept = requireHr_(token), ss = hrBook_(dept), out = {};   // รูปอยู่ในชีตเท่านั้น (ไม่คัดลอกขึ้นฐานข้อมูล)
  hrPeople_(ss).forEach(function (e) { if (/^data:image\//.test(String(e.photoThumb))) out[e.id] = e.photoThumb; });
  return { ok: true, photos: out };
}

// ---------- พนักงาน ----------
var HR_EMP_FIELDS_ = { code: 30, fullName: 120, nameAlt: 160, nickname: 60, gender: 10, nationality: 40, religion: 40, idNo: 40, phone: 40, addrReg: 400, addrNow: 400,
  building: 40, position: 80, group: 60, empType: 30, endReason: 300, emergencyName: 120, emergencyPhone: 40, education: 120, note: 500 };
function hrSaveEmp(token, e) {
  var dept = requireHr_(token);
  e = e || {};
  if (!hrText_(e.fullName)) return { ok: false, error: 'ระบุชื่อ-นามสกุล' };
  return purLocked_(function () {
    var ss = hrBook_(dept), all = purRead_(ss, 'hr_emps'), now = purNow_();
    var row = e.id ? hrById_(all, e.id) : null;
    if (e.id && !row) return { ok: false, error: 'ไม่พบพนักงาน' };
    var code = hrText_(e.code, 30);
    if (code && all.some(function (x) { return x.code === code && (!row || x.id !== row.id); })) return { ok: false, error: 'รหัสพนักงาน ' + code + ' ซ้ำกับคนอื่น' };
    var rec = row || { id: purId_('EM'), createdAt: now, seq: all.reduce(function (m, x) { return Math.max(m, Number(x.seq) || 0); }, 0) + 1, files: '[]', photo: '' };
    var before = row ? JSON.stringify([row.fullName, row.position, row.group, row.status, row.endDate]) : '';
    Object.keys(HR_EMP_FIELDS_).forEach(function (k) { if (e[k] !== undefined) rec[k] = hrText_(e[k], HR_EMP_FIELDS_[k]); });
    ['birthDate', 'startDate', 'endDate'].forEach(function (k) { if (e[k] !== undefined) rec[k] = purDate_(e[k]); });
    if (e.vacDays !== undefined) { var vd = String(e.vacDays).trim() === '' ? NaN : Number(e.vacDays); rec.vacDays = isFinite(vd) ? Math.max(0, Math.min(60, Math.round(vd * 2) / 2)) : ''; }
    rec.status = HR_STATUS_[e.status] ? e.status : (rec.status || 'ทำงาน');
    // ผู้ใช้ขอ 27/11/69: วันที่ลาออกต้องไม่หาย (เดิมล้างทิ้งเมื่อสถานะยังไม่ใช่ลาออก) · ถึงวันที่ออกแล้ว = เปลี่ยนเป็นลาออกเอง · วันที่ในอนาคต = ยังทำงานอยู่จนถึงวันนั้น
    if (rec.endDate && rec.endDate <= purToday_()) rec.status = 'ลาออก';
    if (rec.status === 'ลาออก' && !rec.endDate) rec.endDate = purToday_();
    if (e.seq !== undefined && e.seq !== '') rec.seq = Math.round(Number(e.seq) || rec.seq);
    if (typeof e.photoThumb === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(e.photoThumb) && e.photoThumb.length < 48000) rec.photoThumb = e.photoThumb;
    rec.updatedAt = now;
    purWrite_(ss, 'hr_emps', rec);
    purLogWrite_(ss, row ? 'แก้ข้อมูลพนักงาน' : 'เพิ่มพนักงาน', 'hr_emps', rec.id, rec.fullName + (before ? ' (เดิม ' + before + ')' : ''));
    try { hrcBump_('HRC_VER'); } catch (e) {}   // ชื่อ / ตำแหน่ง / สถานะที่หน้าลงเวลาจำไว้ต้องเป็นค่าใหม่
    return { ok: true, emp: hrEmpOut_(hrById_(purRead_(ss, 'hr_emps'), rec.id)) };
  });
}
function hrDeleteEmp(token, id) {
  var dept = requireHr_(token);
  return purLocked_(function () {
    var ss = hrBook_(dept), row = hrById_(purRead_(ss, 'hr_emps'), id);
    if (!row) return { ok: false, error: 'ไม่พบพนักงาน' };
    var used = ['hr_docs', 'hr_leaves', 'hr_disc'].some(function (t) { return purRead_(ss, t).some(function (x) { return x.empId === id; }); })
      || purRead_(ss, 'hr_trainings').some(function (t) { return sheJson_(t.attendees, []).indexOf(id) >= 0; });
    if (used) return { ok: false, error: 'พนักงานคนนี้มีประวัติการลา/เอกสาร/อบรม/วินัยอยู่ — เปลี่ยนสถานะเป็น "ลาออก" แทนการลบ' };
    var ph = sheJsonOr_(row.photo);
    purParseFiles_(row.files).concat(ph ? [ph] : []).forEach(function (f) { try { DriveApp.getFileById(f.id).setTrashed(true); } catch (e) {} });
    purSheet_(ss, 'hr_emps').deleteRow(row._row);
    purLogWrite_(ss, 'ลบพนักงาน', 'hr_emps', id, row.fullName);
    return { ok: true };
  });
}

// ---------- เอกสาร / การลา / อบรม / วินัย (บันทึกแบบเดียวกัน) ----------
function hrSaveRow_(token, table, x, build, label) {
  var dept = requireHr_(token);
  return purLocked_(function () {
    var ss = hrBook_(dept), now = purNow_(), emps = hrPeople_(ss);
    var row = x.id ? hrById_(purRead_(ss, table), x.id) : null;
    if (x.id && !row) return { ok: false, error: 'ไม่พบรายการ' };
    var rec = row || { id: purId_({ hr_docs: 'DC', hr_leaves: 'LV', hr_trainings: 'TR', hr_disc: 'DS' }[table]), createdAt: now, files: '[]' };
    var old = row ? { empId: row.empId, type: row.type, dateFrom: row.dateFrom, dateTo: row.dateTo } : null;
    var err = build(rec, x, emps, hrSettings_(ss));
    if (err) return { ok: false, error: err };
    rec.updatedAt = now;
    purWrite_(ss, table, rec);
    if (table === 'hr_leaves') { hrLiffCacheDrop_(rec.id); hrtLeaveTouch_(ss, [old, rec]); }   // คิดมาสายของวันนั้นใหม่ (HrTime.gs)
    var emp = rec.empId ? hrById_(emps, rec.empId) : null;
    purLogWrite_(ss, (row ? 'แก้' : 'บันทึก') + label, table, rec.id, (emp ? emp.fullName + ' · ' : '') + JSON.stringify(x).slice(0, 300));
    var out = hrById_(purRead_(ss, table), rec.id);
    if (table === 'hr_trainings') out.attendees = sheJson_(out.attendees, []);
    if (table === 'hr_leaves') return { ok: true, row: hrLeaveOut_(out, hrSettings_(ss)) };
    return { ok: true, row: hrFilesOut_(out) };
  });
}
function hrNeedEmp_(rec, x, emps) {
  if (!hrById_(emps, x.empId)) return 'เลือกพนักงาน';
  rec.empId = x.empId; return '';
}
function hrSaveDoc(token, x) {
  x = x || {};
  return hrSaveRow_(token, 'hr_docs', x, function (rec, x, emps) {
    var e = hrNeedEmp_(rec, x, emps); if (e) return e;
    if (!HR_DOC_TYPES_[x.type]) return 'เลือกประเภทเอกสาร';
    rec.type = x.type; rec.number = hrText_(x.number, 60); rec.issueDate = purDate_(x.issueDate); rec.expiryDate = purDate_(x.expiryDate); rec.note = hrText_(x.note, 300);
    if (rec.issueDate && rec.expiryDate && rec.issueDate > rec.expiryDate) return 'วันหมดอายุต้องหลังวันที่ออก';
  }, 'เอกสาร');
}
function hrSaveLeave(token, x) {
  x = x || {};
  return hrSaveRow_(token, 'hr_leaves', x, function (rec, x, emps, st) {
    var e = hrNeedEmp_(rec, x, emps); if (e) return e;
    if (!HR_LEAVE_TYPES_[x.type]) return 'เลือกประเภทการลา';
    var f = purDate_(x.dateFrom), t = purDate_(x.dateTo) || f;
    if (!f) return 'ระบุวันที่';
    if (t < f) return 'วันที่สิ้นสุดต้องไม่ก่อนวันเริ่ม';
    var oldDays = Number(rec.days), oldMin = Number(rec.minutes) || 0, wasLate = rec.type === 'late';
    // ลาวันเกิด: ครบ 1 ปี + เฉพาะเดือนเกิด (ตรวจเมื่อเป็นใบใหม่ หรือแก้ประเภท / วันที่ / พนักงาน · ไม่ตรวจใบที่ไม่อนุมัติ)
    if (x.type === 'birthday' && x.status !== 'ไม่อนุมัติ' && (!rec.updatedAt || rec.type !== 'birthday' || rec.dateFrom !== f || (rec.dateTo || rec.dateFrom) !== t || rec.empId !== x.empId)) {
      var be = hrBdayErr_(hrById_(emps, x.empId), f, t); if (be) return be;
    }
    rec.type = x.type; rec.dateFrom = f; rec.dateTo = t;
    var d = hrNum_(x.days);
    // ลาเป็นชั่วโมง (นาทีอยู่ในช่อง minutes): ถ้า HR ไม่ได้แก้จำนวนวัน คงชั่วโมงเดิมไว้
    var keepHours = !wasLate && oldMin && x.type !== 'late' && f === t && (d === '' || Number(d) === oldDays);
    rec.days = x.type === 'late' ? 0 : keepHours ? oldDays : (d === '' ? (HR_CAL_TYPES_[x.type] ? hrDays_(f, t) + 1 : hrWorkDays_(f, t, st)) : Math.max(0, Math.round(d * 2) / 2));
    rec.minutes = x.type === 'late' ? Math.max(0, Math.round(Number(x.minutes) || 0)) : keepHours ? oldMin : '';
    rec.reason = hrText_(x.reason, 300); rec.status = ['อนุมัติ', 'รออนุมัติ', 'ไม่อนุมัติ'].indexOf(x.status) >= 0 ? x.status : 'อนุมัติ';
    rec.approver = hrText_(x.approver, 80);
    if (x.supervisor !== undefined) rec.supervisor = hrText_(x.supervisor, 80);
  }, 'การลา');
}
function hrSaveTraining(token, x) {
  x = x || {};
  return hrSaveRow_(token, 'hr_trainings', x, function (rec, x, emps) {
    if (!hrText_(x.title)) return 'ระบุหลักสูตร';
    if (!purDate_(x.date)) return 'ระบุวันที่อบรม';
    var ids = (Array.isArray(x.attendees) ? x.attendees : []).filter(function (id) { return hrById_(emps, id); });
    rec.title = hrText_(x.title, 150); rec.date = purDate_(x.date); rec.hours = Math.max(0, hrNum_(x.hours) || 0); rec.kind = hrText_(x.kind, 40);
    rec.trainer = hrText_(x.trainer, 120); rec.place = hrText_(x.place, 120); rec.attendees = JSON.stringify(ids); rec.note = hrText_(x.note, 300);
  }, 'การอบรม');
}
function hrSaveDisc(token, x) {
  x = x || {};
  return hrSaveRow_(token, 'hr_disc', x, function (rec, x, emps) {
    var e = hrNeedEmp_(rec, x, emps); if (e) return e;
    if (!purDate_(x.date)) return 'ระบุวันที่';
    if (!HR_DISC_LEVELS_[x.level]) return 'เลือกระดับ';
    rec.date = purDate_(x.date); rec.level = x.level; rec.reason = hrText_(x.reason, 500); rec.action = hrText_(x.action, 300);
  }, 'วินัย');
}
// อนุมัติ / ไม่อนุมัติ คำขอลา (จากหน้า HR หรือปุ่มใน LINE)
function hrDecideLeave(token, id, approve) {
  var dept = requireHr_(token);
  return hrDecideLeave_(dept, id, approve, 'ฝ่ายบุคคล');   // ไม่ส่งการ์ดอนุมัติตามหลังเข้ากลุ่ม (ผู้ใช้ขอ 27/11/69)
}
function hrDecideLeave_(dept, id, approve, who) {
  rcTouchDept_('HR');
  return purLocked_(function () {
    var ss = hrBook_(dept), row = hrById_(purRead_(ss, 'hr_leaves'), id);
    if (!row) return { ok: false, error: 'ไม่พบคำขอลา' };
    if (row.status !== 'รออนุมัติ') {   // กดซ้ำ: ส่งผลเดิมกลับไป (หน้าเว็บแสดงปุ่มสีเทา / LINE ตอบการ์ดที่จัดการแล้ว)
      var e0 = hrById_(hrPeople_(ss), row.empId);
      return { ok: false, already: true, status: row.status, approver: row.approver, error: 'คำขอนี้' + row.status + 'ไปแล้ว' + (row.approver ? ' โดย ' + row.approver : ''),
        leave: hrLeaveOut_(row, hrSettings_(ss)), emp: e0 ? { fullName: e0.fullName, nickname: e0.nickname } : null };
    }
    row.status = approve ? 'อนุมัติ' : 'ไม่อนุมัติ'; row.approver = hrText_(who, 80); row.decidedAt = purNow_(); row.updatedAt = purNow_();
    purWrite_(ss, 'hr_leaves', row);
    hrLiffCacheStatus_(row);   // หน้า LIFF เห็นผลทันที
    hrtLeaveTouch_(ss, [row]);
    var emp = hrById_(hrPeople_(ss), row.empId);
    purLogWrite_(ss, row.status + 'คำขอลา', 'hr_leaves', id, (emp ? emp.fullName : '') + ' · ' + (HR_LEAVE_TYPES_[row.type] || row.type) + ' ' + row.dateFrom + ' · โดย ' + row.approver);
    return { ok: true, status: row.status, leave: hrLeaveOut_(row, hrSettings_(ss)), emp: emp ? { fullName: emp.fullName, nickname: emp.nickname } : null };
  });
}

var HR_DEL_TABLES_ = { doc: 'hr_docs', leave: 'hr_leaves', training: 'hr_trainings', disc: 'hr_disc' };
function hrDeleteRow(token, kind, id) {
  var dept = requireHr_(token), table = HR_DEL_TABLES_[kind];
  if (!table) return { ok: false, error: 'ไม่รู้จักรายการ' };
  return purLocked_(function () {
    var ss = hrBook_(dept), row = hrById_(purRead_(ss, table), id);
    if (!row) return { ok: false, error: 'ไม่พบรายการ' };
    purParseFiles_(row.files).forEach(function (f) { try { DriveApp.getFileById(f.id).setTrashed(true); } catch (e) {} });
    purSheet_(ss, table).deleteRow(row._row);
    if (table === 'hr_leaves') { hrLiffCacheDrop_(id); hrtLeaveTouch_(ss, [row]); }
    purLogWrite_(ss, 'ลบ', table, id, JSON.stringify(row).slice(0, 400));
    return { ok: true };
  });
}

// ---------- ไฟล์ (โฟลเดอร์ของฝ่าย · ไม่เปิดสาธารณะ) ----------
// ownerType: emp (เอกสารแนบ) · photo (รูปถ่ายพนักงาน: แทนรูปเดิม + รูปย่อ thumb) · doc · leave · training · disc
var HR_FILE_OWNERS_ = { emp: 'hr_emps', photo: 'hr_emps', doc: 'hr_docs', leave: 'hr_leaves', training: 'hr_trainings', disc: 'hr_disc' };
function hrUploadFile(token, ownerType, ownerId, fileName, mimeType, base64, thumb) {
  var dept = requireHr_(token), table = HR_FILE_OWNERS_[ownerType];
  if (!table) return { ok: false, error: 'ไม่รู้ว่าจะแนบกับรายการไหน' };
  if (!/^image\/(jpeg|png|webp|heic)$|^application\/pdf$/.test(mimeType) || (ownerType === 'photo' && !/^image\//.test(mimeType))) return { ok: false, error: 'แนบได้เฉพาะรูปภาพหรือ PDF' };
  var bytes = Utilities.base64Decode(String(base64 || ''));
  if (!bytes.length || bytes.length > 15 * 1024 * 1024) return { ok: false, error: 'ไฟล์ว่างหรือใหญ่เกิน 15 MB' };
  var folderId = deptConfig_(dept.key).folderId;
  if (!folderId) return { ok: false, error: 'ผู้ดูแลระบบยังไม่ได้ตั้งโฟลเดอร์เก็บไฟล์ของฝ่าย' };
  return purLocked_(function () {
    var ss = hrBook_(dept), row = hrById_(purRead_(ss, table), ownerId);
    if (!row) return { ok: false, error: 'ไม่พบรายการ' };
    var emp = table === 'hr_emps' ? row : (row.empId ? hrById_(purRead_(ss, 'hr_emps'), row.empId) : null);
    var safe = purClean_(fileName, 100).replace(/[\\/:*?"<>|]/g, '_') || 'file';
    var prefix = (emp ? (emp.code || emp.fullName) : (row.title || row.id)) + '_' + (ownerType === 'photo' ? 'รูปถ่าย' : ownerType);
    var f = DriveApp.getFolderById(folderId).createFile(Utilities.newBlob(bytes, mimeType, prefix + '_' + safe));
    var rec = { id: f.getId(), name: safe, mime: mimeType, url: 'https://drive.google.com/file/d/' + f.getId() + '/view', at: purNow_() };
    if (ownerType === 'photo') {
      var old = sheJsonOr_(row.photo);
      if (old) try { DriveApp.getFileById(old.id).setTrashed(true); } catch (e) {}
      row.photo = JSON.stringify(rec);
      if (typeof thumb === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(thumb) && thumb.length < 48000) row.photoThumb = thumb;
      try { hrcBump_('HRC_VER'); } catch (e) {}   // หน้า "ข้อมูลของฉัน" ในหน้าลงเวลาจำรูปไว้ → เปลี่ยนรูปแล้วต้องขึ้นรูปใหม่
    } else {
      var files = purParseFiles_(row.files); files.push(rec); row.files = JSON.stringify(files);
    }
    row.updatedAt = purNow_();
    purWrite_(ss, table, row);
    purLogWrite_(ss, ownerType === 'photo' ? 'เปลี่ยนรูปพนักงาน' : 'แนบไฟล์', table, ownerId, safe);
    return { ok: true, file: rec, files: purParseFiles_(row.files) };
  });
}
function hrRemoveFile(token, ownerType, ownerId, fileId) {
  var dept = requireHr_(token), table = HR_FILE_OWNERS_[ownerType];
  if (!table || ownerType === 'photo') return { ok: false, error: 'ไม่รู้ว่าจะลบจากรายการไหน' };
  return purLocked_(function () {
    var ss = hrBook_(dept), row = hrById_(purRead_(ss, table), ownerId);
    if (!row) return { ok: false, error: 'ไม่พบรายการ' };
    var files = purParseFiles_(row.files);
    if (!files.some(function (x) { return x.id === fileId; })) return { ok: false, error: 'ไม่พบไฟล์' };
    files = files.filter(function (x) { return x.id !== fileId; });
    row.files = JSON.stringify(files); row.updatedAt = purNow_();
    purWrite_(ss, table, row);
    try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) {}
    purLogWrite_(ss, 'ลบไฟล์', table, ownerId, fileId);
    return { ok: true, files: files };
  });
}

// ---------- ตั้งค่า / รายงาน ----------
function hrSaveSettings(token, s) {
  var dept = requireHr_(token);
  s = s || {};
  if (s.quotaHours !== undefined && s.quotaHours !== '') { try { var qh = JSON.parse(s.quotaHours); Object.keys(qh).forEach(function (k) { if (!HR_LEAVE_TYPES_[k] || k === 'vacation' || qh[k] === '' || qh[k] === null) delete qh[k]; else qh[k] = Math.max(0, Math.round((Number(qh[k]) || 0) * 100) / 100); }); s.quotaHours = JSON.stringify(qh); } catch (e) { return { ok: false, error: 'สิทธิ์ลา (ชั่วโมง) ไม่ถูกต้อง' }; } }
  if (s.maternityPaidHours !== undefined && s.maternityPaidHours !== '') { var mp = Number(s.maternityPaidHours); s.maternityPaidHours = isFinite(mp) && mp >= 0 ? String(mp) : ''; }
  if (s.vacStep !== undefined) { var vs = Number(s.vacStep); s.vacStep = String(isFinite(vs) && vs >= 0 && vs <= 10 ? vs : 1); }
  if (s.vacMaxDays !== undefined && s.vacMaxDays !== '') { var vm = Number(s.vacMaxDays); s.vacMaxDays = isFinite(vm) && vm > 0 ? String(Math.min(365, vm)) : ''; }
  ['hoursMonThu', 'hoursFri', 'hoursSat'].forEach(function (k) { if (s[k] !== undefined) { var n = Number(s[k]); s[k] = String(isFinite(n) && n >= 0 && n <= 24 ? n : HR_SETTINGS_DEFAULT_[k]); } });
  if (s.quotas !== undefined) { try { var q = JSON.parse(s.quotas); Object.keys(q).forEach(function (k) { if (!HR_LEAVE_TYPES_[k]) delete q[k]; else q[k] = Math.max(0, Number(q[k]) || 0); }); s.quotas = JSON.stringify(q); } catch (e) { return { ok: false, error: 'โควตาวันลาไม่ถูกต้อง' }; } }
  return purLocked_(function () {
    var ss = hrBook_(dept), rows = purRead_(ss, 'hr_settings'), changed = [];
    Object.keys(HR_SETTINGS_DEFAULT_).forEach(function (k) {
      if (s[k] === undefined) return;
      var val = hrText_(s[k], 1000), r = rows.filter(function (x) { return x.id === k; })[0];
      if (r && String(r.value) === val) return;
      purWrite_(ss, 'hr_settings', r ? Object.assign(r, { value: val }) : { id: k, value: val });
      changed.push(k + '=' + val);
    });
    if (changed.length) purLogWrite_(ss, 'แก้ตั้งค่า', 'hr_settings', '', changed.join(' · '));
    return { ok: true, settings: hrSettings_(ss) };
  });
}
// การลาในช่วงวันที่ใดก็ได้ (หน้าเว็บโหลดไว้แค่ตั้งแต่ปีที่แล้ว)
function hrLeaves(token, from, to) {
  var dept = requireHr_(token);
  if (!purDate_(from) || !purDate_(to) || from > to) return { ok: false, error: 'เลือกช่วงวันที่ให้ถูกต้อง' };
  var ss = hrReadBook_(dept), st = hrSettings_(ss);
  var all = purRead_(ss, 'hr_leaves');
  return { ok: true, leaves: all.filter(function (l) { return l.dateFrom <= to && (l.dateTo || l.dateFrom) >= from; }).map(function (l) { return hrLeaveOut_(l, st); }),
    notices: all.filter(hrHasNotice_).map(function (l) { return hrLeaveOut_(l, st); }) };   // เอกสารแนบใหม่ (ทุกช่วงวันที่)
}
// เอกสารที่พนักงานแนบภายหลังจากแบบฟอร์ม QR (เช่น ใบรับรองแพทย์) — แจ้งเตือนในหน้า HR จนกว่าจะกด "รับทราบ" (ผู้ใช้ขอ 23/11/69)
function hrHasNotice_(l) { return purParseFiles_(l.files).some(function (f) { return f && f.notice; }); }
function hrAckAttach(token, leaveId) {
  var dept = requireHr_(token);
  return purLocked_(function () {
    var ss = hrBook_(dept), row = hrById_(purRead_(ss, 'hr_leaves'), leaveId);
    if (!row) return { ok: false, error: 'ไม่พบรายการลา' };
    var files = purParseFiles_(row.files), n = 0, now = purNow_();
    files.forEach(function (f) { if (f && f.notice) { delete f.notice; f.ackAt = now; n++; } });
    if (n) { row.files = JSON.stringify(files); purWrite_(ss, 'hr_leaves', row); purLogWrite_(ss, 'รับทราบเอกสารแนบ', 'hr_leaves', row.id, n + ' ไฟล์'); }
    return { ok: true, leave: hrLeaveOut_(row, hrSettings_(ss)) };
  });
}
function hrLog(token, limit) {
  var dept = requireHr_(token), ss = hrBook_(dept);
  return { ok: true, rows: purRead_(ss, 'log').reverse().slice(0, Math.min(500, Number(limit) || 200)) };
}

// ---------- Dashboard (หน้าภาพรวมของฝ่าย + Dashboard ผู้บริหาร) ----------
function hrDashboard(token, from, to) {
  var dept = requireHr_(token);
  if (!purDate_(from) || !purDate_(to) || from > to) return { ok: false, error: 'เลือกช่วงวันที่ให้ถูกต้อง' };
  var d = hrDashboard_(dept, from, to); d.ok = true; return d;
}
function hrDashboard_(dept, from, to) {
  var ss = hrReadBook_(dept, hrPrepJob_), today = purToday_(), st = hrSettings_(ss);
  var emps = purRead_(ss, 'hr_emps'), active = emps.filter(hrActive_), idx = {};
  emps.forEach(function (e) { idx[e.id] = e; });
  var cnt = function (arr, fn) { var o = {}; arr.forEach(function (x) { var k = fn(x) || 'ไม่ระบุ'; o[k] = (o[k] || 0) + 1; }); return Object.keys(o).map(function (k) { return { name: k, n: o[k] }; }).sort(function (a, b) { return b.n - a.n; }); };
  // คนเข้า-ออก · อัตราการลาออก (เทียบจำนวนพนักงานเฉลี่ยต้น-ปลายช่วง)
  // พนักงาน Job นับเข้า-ออกด้วย แต่แยกตัวเลขให้เห็น (ผู้ใช้ขอ 3/12/69) · นับจากวันเริ่มงาน / วันที่ลาออกในทะเบียน
  var jobsAll = hrJobsAsEmps_(ss), people = emps.concat(jobsAll);
  var isHire = function (e) { return e.startDate && e.startDate >= from && e.startDate <= to; };
  var isExit = function (e) { return e.status === 'ลาออก' && e.endDate && e.endDate >= from && e.endDate <= to; };
  var hires = people.filter(isHire), exits = people.filter(isExit);
  var jobN = function (a) { return a.filter(function (e) { return e.isJob; }).length; };
  var headAt = function (d, all) { return (all ? people : emps).filter(function (e) { return (!e.startDate || e.startDate <= d) && !(e.status === 'ลาออก' && e.endDate && e.endDate < d); }).length; };
  var avgHead = (headAt(from, 1) + headAt(to, 1)) / 2;   // อัตราลาออกรวม Job (ตัวเลขเข้า-ออกรวม Job) · กราฟจำนวนพนักงานยังนับเฉพาะพนักงานประจำ
  // อายุงาน / อายุตัว
  var years = function (a) { return a ? hrDays_(a, today) / 365.25 : null; };
  var ten = active.map(function (e) { return years(e.startDate); }).filter(function (x) { return x != null && x >= 0; });
  var ages = active.map(function (e) { return years(e.birthDate); }).filter(function (x) { return x != null && x > 10; });
  var band = function (arr, cuts, labels) { var o = labels.map(function (l) { return { name: l, n: 0 }; }); arr.forEach(function (v) { for (var i = 0; i < cuts.length; i++) if (v < cuts[i]) { o[i].n++; return; } o[o.length - 1].n++; }); return o; };
  // การลา
  // นับเฉพาะใบลาที่อนุมัติแล้ว และเฉพาะวันที่อยู่ในช่วงที่เลือก (ผู้ใช้ขอ 21/11/69 — เดิมนับใบรออนุมัติ + ทั้งใบที่คร่อมช่วง)
  var allLeaveRows = purRead_(ss, 'hr_leaves'), allApproved = allLeaveRows.filter(function (l) { return l.status === 'อนุมัติ'; });
  // ใบที่ยังรออนุมัติ (ไม่นับในตัวเลข) — แสดงเป็นบรรทัดสีเทาในกล่องการลา (ผู้ใช้ขอ 21/11/69)
  var pendAll = allLeaveRows.filter(function (l) { return l.status === 'รออนุมัติ'; }), pend = { n: 0, h: 0, d: 0, all: pendAll.length };
  pendAll.forEach(function (l) { if (!(l.dateFrom <= to && (l.dateTo || l.dateFrom) >= from)) return; var pt = hrLeavePart_(l, st, from, to); pend.n++; pend.h = Math.round((pend.h + pt.h) * 100) / 100; pend.d = Math.round((pend.d + pt.d) * 100) / 100; });
  var leaves = allApproved.filter(function (l) { return l.dateFrom <= to && (l.dateTo || l.dateFrom) >= from; });
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  var byType = {}, perEmp = {}, pidx = null, lateEmp = {}, lateSum = { times: 0, minutes: 0 };
  var pOf = function (id) { if (!pidx) { pidx = {}; hrPeople_(ss).forEach(function (e) { pidx[e.id] = e; }); } return pidx[id] || {}; };
  leaves.forEach(function (l) {
    var k = HR_LEAVE_TYPES_[l.type] || l.type;
    var pt = hrLeavePart_(l, st, from, to);
    // มาสาย แยกเป็นตารางของตัวเอง ไม่ปนกับการลา / ขาด (ผู้ใช้ขอ 30/11/69)
    if (l.type === 'late') {
      var lp = pOf(l.empId), lo = lateEmp[l.empId] = lateEmp[l.empId] || { id: l.empId, name: (lp.fullName || '-') + (lp.isJob ? ' (Job)' : ''), times: 0, minutes: 0 };
      lo.times++; lo.minutes += Number(l.minutes) || 0; lateSum.times++; lateSum.minutes += Number(l.minutes) || 0;
      return;
    }
    if (!pt.h && !pt.d) return;   // ไม่มีวันทำงานในช่วง (เช่น ตรงวันหยุด)
    byType[k] = byType[k] || { name: k, days: 0, dayN: 0, hours: 0, times: 0, minutes: 0 };
    byType[k].days += Number(l.days) || 0; byType[k].dayN = r2(byType[k].dayN + pt.d); byType[k].hours = r2(byType[k].hours + pt.h); byType[k].times++; byType[k].minutes += Number(l.minutes) || 0;
    if (l.type === 'sick' || l.type === 'personal' || l.type === 'absent') {
      var pe = pOf(l.empId);   // รวมพนักงาน Job (เดิมขึ้น "-")
      var o = perEmp[l.empId] = perEmp[l.empId] || { id: l.empId, name: (pe.fullName || '-') + (pe.isJob ? ' (Job)' : ''), sick: 0, personal: 0, absent: 0, late: 0, days: 0, n: { sick: 0, personal: 0, absent: 0 }, times: 0 };
      o[l.type] = r2(o[l.type] + pt.h);   // ป่วย / กิจ / ขาด เป็นชั่วโมง
      o.days = r2(o.days + pt.d);
      o.n[l.type]++; o.times++;   // จำนวนครั้ง (ลา / ขาด) — ใช้เรียงอันดับ (ผู้ใช้ขอ 23/11/69)
    }
  });
  var upto = to < today ? to : today, workHoursInRange = from <= upto ? hrRangeHours_(from, upto, st) : 0;
  var absentHours = leaves.filter(function (l) { return l.type === 'absent' || l.type === 'sick' || l.type === 'personal'; }).reduce(function (s, l) { return s + (from <= upto ? hrLeavePart_(l, st, from, upto).h : 0); }, 0);
  var absenteeism = active.length && workHoursInRange > 0 ? Math.round(absentHours / (active.length * workHoursInRange) * 1000) / 10 : null;
  // เอกสารหมดอายุ (พนักงานที่ยังทำงาน)
  var alertDays = Math.max(7, Number(st.alertDays) || 60), lim = hrAddDays_(today, alertDays);
  var docs = purRead_(ss, 'hr_docs').filter(function (d) { return d.expiryDate && idx[d.empId] && hrActive_(idx[d.empId]); });
  var latest = {};   // เอกสารประเภทเดียวกันของคนเดียวกัน ใช้ใบที่หมดอายุช้าสุด
  docs.forEach(function (d) { var k = d.empId + '|' + d.type; if (!latest[k] || d.expiryDate > latest[k].expiryDate) latest[k] = d; });
  var exp = Object.keys(latest).map(function (k) { return latest[k]; }).filter(function (d) { return d.expiryDate <= lim; })
    .sort(function (a, b) { return String(a.expiryDate).localeCompare(String(b.expiryDate)); })
    .map(function (d) { return { empId: d.empId, name: idx[d.empId].fullName, type: HR_DOC_TYPES_[d.type] || d.type, number: d.number, expiryDate: d.expiryDate, left: hrDays_(today, d.expiryDate) }; });
  var foreign = active.filter(function (e) { return e.nationality && e.nationality !== 'ไทย'; });
  var hasWP = {}; docs.forEach(function (d) { if (d.type === 'workpermit' || d.type === 'pink') hasWP[d.empId] = 1; });
  var noWP = foreign.filter(function (e) { return !hasWP[e.id]; });
  // อบรม / วินัย
  var trains = purRead_(ss, 'hr_trainings').filter(function (t) { return t.date >= from && t.date <= to; });
  var trainHours = 0, trained = {};
  trains.forEach(function (t) { var a = sheJson_(t.attendees, []); trainHours += (Number(t.hours) || 0) * a.length; a.forEach(function (id) { trained[id] = 1; }); });
  var disc = purRead_(ss, 'hr_disc').filter(function (x) { return x.date >= from && x.date <= to; });
  // วันเกิดเดือนนี้
  var mm = today.slice(5, 7);
  var bdays = active.filter(function (e) { return e.birthDate && e.birthDate.slice(5, 7) === mm; }).sort(function (a, b) { return a.birthDate.slice(8).localeCompare(b.birthDate.slice(8)); })
    .map(function (e) { return { name: e.fullName, nickname: e.nickname, day: +e.birthDate.slice(8, 10) }; });
  // แนวโน้ม 6 เดือน
  var months = [], m0 = purToDate_(to.slice(0, 7) + '-01');
  for (var i = 5; i >= 0; i--) { var dd = new Date(m0.getFullYear(), m0.getMonth() - i, 1); months.push(Utilities.formatDate(dd, PUR_TZ_, 'yyyy-MM')); }
  var trend = months.map(function (ym) {
    var end = ym + '-31', mf = ym + '-01', ml = Utilities.formatDate(new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0), PUR_TZ_, 'yyyy-MM-dd');
    var part = allApproved.filter(function (l) { return l.type !== 'late' && l.dateFrom <= ml && (l.dateTo || l.dateFrom) >= mf; }).map(function (l) { return hrLeavePart_(l, st, mf, ml); });
    return { ym: ym, head: headAt(end > today ? today : end), hires: people.filter(function (e) { return String(e.startDate).slice(0, 7) === ym; }).length,
      exits: people.filter(function (e) { return e.status === 'ลาออก' && String(e.endDate).slice(0, 7) === ym; }).length,
      hiresJob: jobsAll.filter(function (e) { return String(e.startDate).slice(0, 7) === ym; }).length,
      exitsJob: jobsAll.filter(function (e) { return e.status === 'ลาออก' && String(e.endDate).slice(0, 7) === ym; }).length,
      leaveDays: r2(part.reduce(function (s, x) { return s + x.d; }, 0)), leaveHours: r2(part.reduce(function (s, x) { return s + x.h; }, 0)) };
  });
  // ข้อสังเกต
  var insights = [];
  insights.push({ level: 'ok', text: 'พนักงานปัจจุบัน ' + active.length + ' คน' + (foreign.length ? ' (ต่างด้าว ' + foreign.length + ' คน)' : '') });
  if (hires.length || exits.length) insights.push({ level: exits.length > hires.length ? 'warn' : 'ok', text: 'เข้าใหม่ ' + hires.length + ' คน' + (jobN(hires) ? ' (Job ' + jobN(hires) + ')' : '') + ' · ลาออก ' + exits.length + ' คน' + (jobN(exits) ? ' (Job ' + jobN(exits) + ')' : '') + (avgHead ? ' · อัตราลาออก ' + Math.round(exits.length / avgHead * 1000) / 10 + '%' : '') });
  var expired = exp.filter(function (x) { return x.left < 0; });
  if (expired.length) insights.push({ level: 'bad', text: 'เอกสารหมดอายุแล้ว ' + expired.length + ' รายการ (เช่น ' + expired[0].name + ' · ' + expired[0].type + ')' });
  if (exp.length - expired.length) insights.push({ level: 'warn', text: 'เอกสารจะหมดอายุใน ' + alertDays + ' วัน ' + (exp.length - expired.length) + ' รายการ' });
  if (noWP.length) insights.push({ level: 'warn', text: 'พนักงานต่างด้าวที่ยังไม่บันทึกใบอนุญาตทำงาน ' + noWP.length + ' คน' });
  if (absenteeism != null) insights.push({ level: absenteeism > 3 ? 'bad' : absenteeism > 1.5 ? 'warn' : 'ok', text: 'อัตราการขาด/ลา (ป่วย กิจ ขาดงาน) ' + absenteeism + '% ของวันทำงาน' });
  // เรียงตามจำนวนครั้งก่อน (ลาบ่อย) แล้วจึงชั่วโมงรวม (ผู้ใช้ขอ 23/11/69)
  var topLeave = Object.keys(perEmp).map(function (k) { return perEmp[k]; }).sort(function (a, b) { return (b.times - a.times) || ((b.sick + b.personal + b.absent) - (a.sick + a.personal + a.absent)); });
  if (topLeave[0] && topLeave[0].days >= 3) insights.push({ level: 'warn', text: 'ลา/ขาดมากสุด: ' + topLeave[0].name + ' (ป่วย ' + topLeave[0].sick + ' · กิจ ' + topLeave[0].personal + ' · ขาด ' + topLeave[0].absent + ' ชม. · รวม ' + topLeave[0].days + ' วัน)' });
  if (lateSum.times) insights.push({ level: lateSum.times > 10 ? 'warn' : 'ok', text: 'มาสาย ' + lateSum.times + ' ครั้ง · ' + Object.keys(lateEmp).length + ' คน' + (lateSum.minutes ? ' · รวม ' + lateSum.minutes + ' นาที' : '') });
  if (disc.length) insights.push({ level: 'warn', text: 'มีการลงโทษทางวินัย ' + disc.length + ' ครั้ง' });
  if (trains.length) insights.push({ level: 'ok', text: 'อบรม ' + trains.length + ' หลักสูตร · ' + Object.keys(trained).length + ' คน · รวม ' + trainHours + ' ชั่วโมง-คน' });
  else insights.push({ level: 'warn', text: 'ยังไม่มีการอบรมในช่วงนี้' });
  var jobsActive = jobsAll.filter(hrActive_);
  return {
    from: from, to: to, today: today, kind: 'hr',
    head: { active: active.length, total: emps.length, foreign: foreign.length, hires: hires.length, exits: exits.length, hiresJob: jobN(hires), exitsJob: jobN(exits),
      turnover: avgHead ? Math.round(exits.length / avgHead * 1000) / 10 : null,
      byGroup: cnt(active, function (e) { return e.group; }), byBuilding: cnt(active, function (e) { return e.building; }),
      byNationality: cnt(active, function (e) { return e.nationality; }), natSplit: hrNatSplit_(active, jobsActive), natGender: hrNatGender_(active.concat(jobsActive)), byGender: cnt(active, function (e) { return e.gender; }),
      byPosition: cnt(active, function (e) { return e.position; }).slice(0, 10),
      avgTenure: ten.length ? Math.round(ten.reduce(function (s, x) { return s + x; }, 0) / ten.length * 10) / 10 : null,
      tenure: band(ten, [1, 3, 5, 10], ['ต่ำกว่า 1 ปี', '1–3 ปี', '3–5 ปี', '5–10 ปี', '10 ปีขึ้นไป']), tenureKnown: ten.length,
      ages: band(ages, [25, 35, 45, 55], ['ต่ำกว่า 25', '25–34', '35–44', '45–54', '55 ขึ้นไป']), agesKnown: ages.length,
      hireList: hires.map(function (e) { return { name: e.fullName, nickname: e.nickname, position: e.isJob ? e.building || '' : e.position, date: e.startDate, job: !!e.isJob }; }),
      exitList: exits.map(function (e) { return { name: e.fullName, nickname: e.nickname, position: e.isJob ? e.building || '' : e.position, date: e.endDate, reason: e.endReason, job: !!e.isJob }; }) },
    leave: { byType: Object.keys(byType).map(function (k) { return byType[k]; }).sort(function (a, b) { return b.hours - a.hours || b.times - a.times; }), absenteeism: absenteeism, stdHours: st.stdHours,
      top: topLeave.slice(0, 8), pending: pend,
      late: { times: lateSum.times, minutes: lateSum.minutes, people: Object.keys(lateEmp).length,
        top: Object.keys(lateEmp).map(function (k) { return lateEmp[k]; }).sort(function (a, b) { return (b.times - a.times) || (b.minutes - a.minutes); }).slice(0, 8) } },
    docs: { expiring: exp.slice(0, 30), expired: expired.length, soon: exp.length - expired.length, alertDays: alertDays, noWorkPermit: noWP.length },
    training: { sessions: trains.length, people: Object.keys(trained).length, hours: trainHours, coverage: active.length ? Math.round(Object.keys(trained).filter(function (id) { return idx[id] && hrActive_(idx[id]); }).length / active.length * 100) : null,
      list: trains.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 8).map(function (t) { return { title: t.title, date: t.date, hours: t.hours, n: sheJson_(t.attendees, []).length }; }) },
    disc: { total: disc.length, byLevel: cnt(disc, function (x) { return HR_DISC_LEVELS_[x.level]; }) },
    birthdays: bdays, trend: trend, insights: insights
  };
}
