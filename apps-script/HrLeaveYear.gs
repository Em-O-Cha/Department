// ==================== สรุปการลาประจำปี (ตามไฟล์ Excel "สรุปการลาปี 2569" ของฝ่ายบุคคล) ====================
// ผู้ใช้ขอ 3/12/69: รายงานเมนูรายงานของ HR หน้าตาเหมือนไฟล์ (เดือนละ 8 ช่อง: มาสาย / ลากิจ / ลาป่วย / พักผ่อน / ขาดงาน / ใบผ่าน / กลับก่อน / สป)
// หน่วยในตาราง = ชั่วโมง · ช่องรวมเป็นวัน "x วัน y ชั่วโมง" คิด 8 ชม. = 1 วัน (เฉพาะรายงานนี้ — ส่วนอื่นของระบบยังคิดตามชั่วโมงทำงานจริงของวันนั้น)
// เดือนที่นำเข้าจากไฟล์ (ตั้งค่า leaveSumMonths เช่น ม.ค.–พ.ย. 69) ใช้ตัวเลขจากไฟล์ตามที่ฝ่ายบุคคลส่งมา (ใบลาในระบบของเดือนนั้นไม่นับในตารางนี้ แต่ไม่ได้ลบ)
// เดือนอื่น (เช่น ธ.ค. 69 เป็นต้นไป) คำนวณจากใบลาที่อนุมัติแล้วในระบบ
var HRLS_TABLE_ = { tab: 'สรุปการลารายเดือน (นำเข้าไฟล์)', cols: [
  ['id', 'รหัส'], ['empId', 'รหัสพนักงานในระบบ'], ['name', 'ชื่อในไฟล์'], ['ym', 'เดือน (ปี-เดือน) / ปี'],
  ['late', 'มาสาย (ชม.)'], ['personal', 'ลากิจ (ชม.)'], ['sick', 'ลาป่วย (ชม.)'], ['vacation', 'ลาพักผ่อน (ชม.)'], ['absent', 'ขาดงาน (ชม.)'],
  ['pass', 'ใบผ่าน (ชม.)'], ['early', 'กลับก่อน (ชม.)'], ['sp', 'สป'], ['vacEnt', 'สิทธิ์พักร้อนทั้งปี (ชม.)'], ['src', 'ที่มา'], ['at', 'นำเข้าเมื่อ']] };
var HRLS_KEYS_ = ['late', 'personal', 'sick', 'vacation', 'absent', 'pass', 'early', 'sp'];
var HRLS_DAY_H_ = 8;   // รายงานนี้เท่านั้น: 8 ชม. = 1 วัน
function hrlsPrep_() { PUR_TABLES_.hr_leavesum = HRLS_TABLE_; HRLS_KEYS_.concat(['vacEnt']).forEach(function (k) { PUR_NUM_KEYS_[k] = 1; }); }

function hrLeaveYear(token, year) {
  var dept = requireHr_(token);
  year = String(year || '').slice(0, 4); if (!/^\d{4}$/.test(year)) year = purToday_().slice(0, 4);
  var ss = hrReadBook_(dept, hrlsPrep_), st = hrSettings_(ss), y1 = year + '-01-01', y2 = year + '-12-31';
  var fileM = {}; try { (JSON.parse(st.leaveSumMonths || '[]') || []).forEach(function (m) { if (String(m).slice(0, 4) === year) fileM[m] = 1; }); } catch (e) {}
  var sums = [];
  try { sums = purRead_(ss, 'hr_leavesum').filter(function (x) { return String(x.ym).slice(0, 4) === year; }); } catch (e2) {}
  var inFile = {}; sums.forEach(function (x) { inFile[x.empId] = 1; });
  var people = purRead_(ss, 'hr_emps').filter(function (e) {
    if (inFile[e.id]) return true;
    if (e.startDate && e.startDate > y2) return false;
    return !(e.status === 'ลาออก' && (!e.endDate || e.endDate < y1));
  }).sort(function (a, b) { return (Number(a.seq) || 9999) - (Number(b.seq) || 9999) || String(a.fullName).localeCompare(String(b.fullName)); });
  var data = {}, blank = function () { var o = {}; HRLS_KEYS_.forEach(function (k) { o[k] = 0; }); return o; };
  people.forEach(function (e) { var m = []; for (var i = 0; i < 12; i++) m.push(blank()); data[e.id] = { m: m, vacEnt: null, other: {} }; });
  sums.forEach(function (x) {
    var d = data[x.empId]; if (!d) return;
    if (String(x.ym).length === 4) { if (x.vacEnt !== '' && x.vacEnt != null) d.vacEnt = Number(x.vacEnt) || 0; return; }
    var mi = Number(String(x.ym).slice(5, 7)) - 1; if (!(mi >= 0 && mi < 12) || !fileM[x.ym]) return;
    HRLS_KEYS_.forEach(function (k) { d.m[mi][k] = Math.round(((d.m[mi][k] || 0) + (Number(x[k]) || 0)) * 100) / 100; });
  });
  var r2 = function (v) { return Math.round(v * 100) / 100; }, MAP = { personal: 1, sick: 1, vacation: 1, absent: 1 };
  purRead_(ss, 'hr_leaves').forEach(function (l) {
    var d = data[l.empId]; if (!d || l.status !== 'อนุมัติ') return;
    var f = purDate_(l.dateFrom), t = purDate_(l.dateTo) || f; if (!f || t < y1 || f > y2) return;
    for (var mi = 0; mi < 12; mi++) {
      var ym = year + '-' + ('0' + (mi + 1)).slice(-2), a = ym + '-01', b = ym + '-' + ('0' + new Date(+year, mi + 1, 0).getDate()).slice(-2);
      if (t < a || f > b) continue;
      if (l.type === 'late') { if (!fileM[ym] && f >= a && f <= b) d.m[mi].late = r2(d.m[mi].late + (Number(l.minutes) || 0) / 60); continue; }
      var h = hrLeavePart_(l, st, a, b).h; if (!h) continue;
      if (!MAP[l.type]) { d.other[l.type] = r2((d.other[l.type] || 0) + h); continue; }   // ลาวันเกิด / ลาอื่นๆ ฯลฯ ไม่มีช่องในไฟล์ → หมายเหตุ
      if (fileM[ym]) continue;   // เดือนที่ใช้ตัวเลขจากไฟล์
      d.m[mi][l.type] = r2(d.m[mi][l.type] + h);
    }
  });
  var defVac = st.quotaDays && st.quotaDays.vacation !== '' && st.quotaDays.vacation != null ? Number(st.quotaDays.vacation) || 0 : null;
  var out = people.map(function (e) {
    var d = data[e.id], qv = hrQuota_(st, e, 'vacation', String(year), purToday_()), vd = qv == null ? null : qv / (st.stdHours || 10);   // พักร้อนตามอายุงาน (4/12/69)
    var note = Object.keys(d.other).map(function (k) { return (HR_LEAVE_TYPES_[k] || k) + ' ' + d.other[k] + ' ชม.'; }).join(', ');
    return { id: e.id, seq: e.seq, fullName: e.fullName, nickname: e.nickname, position: e.position, group: e.group, startDate: e.startDate, endDate: e.endDate, status: e.status,
      m: d.m, vacEnt: d.vacEnt != null ? d.vacEnt : (vd != null ? r2(vd * HRLS_DAY_H_) : ''), note: note };
  });
  return { ok: true, year: year, today: purToday_(), fileMonths: Object.keys(fileM).sort(), people: out };
}
