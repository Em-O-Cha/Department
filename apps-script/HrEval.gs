// ==================== แบบฟอร์มประเมินผลการปฏิบัติงานประจำปี (ฝ่ายบุคคล) ====================
// ผู้ใช้ขอ 4/12/69 พร้อมไฟล์ Excel "แบบฟอร์มประเมิน" (2 แท็บ: แบบฟอร์มประเมิน / เกณฑ์การให้คะแนน)
// รอบประเมิน = 1 ม.ค. – 15 ธ.ค. ของปีนั้น · วันที่ประเมิน / วันที่ลงชื่อ = 15 ธ.ค. ทุกปี
// ผู้ประเมิน = พนักงานคนนั้นเอง · ผู้อนุมัติ / HR = ตั้งค่า evalApprover (ค่าเริ่มต้นอยู่ใน HrEvalPeople.gs ที่ไม่คัดลอกไป repo สาธารณะ)
// ส่วนที่ 1 (20) คำนวณจากใบลาที่อนุมัติ (8 ชม. = 1 วัน) + มาสาย (ครั้ง) · HR แก้ตัวเลขได้ (ช่องว่าง = ใช้ค่าจากระบบ)
// ส่วนที่ 2 (60) ให้คะแนน 1–5 ทั้ง 6 ข้อ × 2 (สูตรในไฟล์ =E/10*10 รวมได้แค่ 30 แต่หมายเหตุเขียน "(คะแนนรวม ÷ 30) × 60" → ใช้ × 2)
// ส่วนที่ 3 (20) คะแนนตามช่วงอายุงาน (DATEDIF ปีเต็ม ณ วันที่ประเมิน): < 1 ปี ไม่เกิน 15 · 1–3 ปี ไม่เกิน 18 · > 3 ปี ไม่เกิน 20
var HREV_TABLE_ = { tab: 'ประเมินผลงานประจำปี', cols: [
  ['id', 'รหัส'], ['year', 'ปี (ค.ศ.)'], ['empId', 'รหัสพนักงานในระบบ'], ['name', 'ชื่อ-นามสกุล'],
  ['sick', 'ลาป่วย (วัน) แก้เอง'], ['personal', 'ลากิจ (วัน) แก้เอง'], ['vacation', 'ลาพักร้อน (วัน) แก้เอง'], ['absent', 'ขาดงาน (วัน) แก้เอง'], ['late', 'มาสาย (ครั้ง) แก้เอง'],
  ['s1', 'คุณภาพของงาน (1-5)'], ['s2', 'ปริมาณงานและความรวดเร็ว (1-5)'], ['s3', 'ความรู้ความสามารถในงาน (1-5)'], ['s4', 'ความรับผิดชอบและวินัย (1-5)'], ['s5', 'การทำงานร่วมกับผู้อื่น (1-5)'], ['s6', 'ความคิดริเริ่มและพัฒนาตนเอง (1-5)'],
  ['c1', 'ความคิดเห็น ข้อ 1'], ['c2', 'ความคิดเห็น ข้อ 2'], ['c3', 'ความคิดเห็น ข้อ 3'], ['c4', 'ความคิดเห็น ข้อ 4'], ['c5', 'ความคิดเห็น ข้อ 5'], ['c6', 'ความคิดเห็น ข้อ 6'],
  ['p3', 'คะแนนส่วนที่ 3 (อายุงาน)'], ['strong', 'จุดเด่น'], ['improve', 'สิ่งที่ควรพัฒนา / แผนการอบรม'],
  ['p1', 'คะแนนส่วนที่ 1'], ['p2', 'คะแนนส่วนที่ 2'], ['total', 'คะแนนรวม'], ['grade', 'เกรด'], ['updatedAt', 'แก้ไขเมื่อ']] };
var HREV_DAY_H_ = 8;   // 8 ชม. = 1 วัน (เหมือนรายงานสรุปการลาประจำปี)
var HREV_OVR_ = ['sick', 'personal', 'vacation', 'absent', 'late'];
function hrevPrep_() { PUR_TABLES_.hr_evals = HREV_TABLE_; hrlsPrep_(); }
function hrevDate_(year) { return year + '-12-15'; }
function hrevApprover_(st) {
  var v = String(st.evalApprover || '').trim();
  if (v) return v;
  return typeof HR_EVAL_APPROVER_DEFAULT_ === 'string' ? HR_EVAL_APPROVER_DEFAULT_ : '';
}
// อายุงานแบบ DATEDIF (ปีเต็ม / เดือนเศษ)
function hrevTenure_(start, at) {
  var a = purDate_(start); if (!a || a > at) return null;
  var p = a.split('-').map(Number), q = at.split('-').map(Number);
  var m = (q[0] - p[0]) * 12 + (q[1] - p[1]) - (q[2] < p[2] ? 1 : 0);
  return { y: Math.floor(m / 12), m: m % 12 };
}
function hrevNum_(v) { if (v === '' || v == null) return ''; var n = Number(String(v).replace(/,/g, '')); return isFinite(n) ? n : ''; }
// คะแนนตามไฟล์ (ใช้ทั้งตอนบันทึกและหน้าเว็บ)
function hrevScore_(st, ev, ten) {
  var v = function (k) { return ev[k] !== '' && ev[k] != null ? Number(ev[k]) : Number(st[k]) || 0; };
  var sp = v('sick') + v('personal'), ab = v('absent'), lt = v('late');
  var p1 = ab === 0 && lt === 0 && sp <= 3 ? 20 : ab === 0 && lt <= 2 && sp <= 6 ? 15 : ab <= 1 && lt <= 5 && sp <= 10 ? 10 : 5;
  var s = [1, 2, 3, 4, 5, 6].map(function (i) { return Number(ev['s' + i]) || 0; }), done2 = s.every(function (x) { return x >= 1 && x <= 5; });
  var p2 = done2 ? s.reduce(function (a, b) { return a + b; }, 0) * 2 : '';
  var max3 = !ten ? 0 : ten.y < 1 ? 15 : ten.y <= 3 ? 18 : 20;
  var p3 = ev.p3 === '' || ev.p3 == null ? '' : Math.min(max3, Math.max(0, Number(ev.p3) || 0));
  var total = p2 !== '' && p3 !== '' ? p1 + p2 + p3 : '';
  var grade = total === '' ? '' : total >= 90 ? 'A' : total >= 80 ? 'B' : total >= 70 ? 'C' : total >= 60 ? 'D' : 'E';
  return { p1: p1, p2: p2, p3: p3, max3: max3, total: total, grade: grade };
}

// API: ข้อมูลประเมินทั้งปี (พนักงานที่ทำงานอยู่ ณ วันที่ประเมิน)
function hrEvalLoad(token, year) {
  var dept = requireHr_(token);
  year = String(year || '').slice(0, 4); if (!/^\d{4}$/.test(year)) year = purToday_().slice(0, 4);
  var ss = hrReadBook_(dept, hrevPrep_), st = hrSettings_(ss), y1 = year + '-01-01', at = hrevDate_(year), today = purToday_();
  var people = purRead_(ss, 'hr_emps').filter(function (e) {
    if (!e.startDate || e.startDate > at) return !e.startDate && e.status !== 'ลาออก';
    return e.status !== 'ลาออก' || (e.endDate && e.endDate > at);
  }).sort(function (a, b) { return (Number(a.seq) || 9999) - (Number(b.seq) || 9999) || String(a.fullName).localeCompare(String(b.fullName)); });
  var stat = {}, r2 = function (x) { return Math.round(x * 100) / 100; };
  people.forEach(function (e) { stat[e.id] = { sick: 0, personal: 0, vacation: 0, absent: 0, late: 0, lateMin: 0 }; });
  purRead_(ss, 'hr_leaves').forEach(function (l) {
    var s = stat[l.empId]; if (!s) return;
    var f = purDate_(l.dateFrom); if (!f || f > at) return;
    if (l.type === 'late') { if (f >= y1 && l.status !== 'ไม่อนุมัติ') { s.late++; s.lateMin += Number(l.minutes) || 0; } return; }
    if (l.status !== 'อนุมัติ' || !s.hasOwnProperty(l.type)) return;
    s[l.type] += hrLeavePart_(l, st, y1, at).h;
  });
  // มาสายของเดือนที่นำเข้าจากไฟล์สรุปการลา (มีแต่ชั่วโมง ไม่มีจำนวนครั้ง) — ให้ HR ดูประกอบ
  var fileLate = {};
  try { purRead_(ss, 'hr_leavesum').forEach(function (x) { var m = String(x.ym); if (m.length === 7 && m.slice(0, 4) === year && Number(x.late)) fileLate[x.empId] = r2((fileLate[x.empId] || 0) + Number(x.late)); }); } catch (e) {}
  var evals = {}; try { purRead_(ss, 'hr_evals').forEach(function (x) { if (String(x.year) === year) evals[x.empId] = x; }); } catch (e2) {}
  var out = people.map(function (e) {
    var s = stat[e.id], o = { sick: r2(s.sick / HREV_DAY_H_), personal: r2(s.personal / HREV_DAY_H_), vacation: r2(s.vacation / HREV_DAY_H_), absent: r2(s.absent / HREV_DAY_H_), late: s.late, lateMin: s.lateMin };
    var q = {}; ['sick', 'personal', 'vacation'].forEach(function (k) { var h = hrQuota_(st, e, k, year, at < today ? at : today); q[k] = h == null ? '' : r2(h / HREV_DAY_H_); });
    var ev = evals[e.id] || null, x = {};
    if (ev) { x = { id: ev.id }; HREV_OVR_.concat(['s1', 's2', 's3', 's4', 's5', 's6', 'p3']).forEach(function (k) { x[k] = hrevNum_(ev[k]); }); ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'strong', 'improve', 'updatedAt'].forEach(function (k) { x[k] = String(ev[k] || ''); }); }
    return { id: e.id, seq: e.seq, code: e.code, fullName: e.fullName, nickname: e.nickname, position: e.position, group: e.group, building: e.building, startDate: e.startDate,
      stat: o, quota: q, fileLate: fileLate[e.id] || 0, ev: ev ? x : null };
  });
  return { ok: true, year: year, evalDate: at, from: y1, approver: hrevApprover_(st), today: today, people: out };
}

// API: บันทึกการประเมินของพนักงาน 1 คน
function hrEvalSave(token, year, empId, rec) {
  var dept = requireHr_(token); rec = rec || {};
  year = String(year || '').slice(0, 4); if (!/^\d{4}$/.test(year)) return { ok: false, error: 'ปีไม่ถูกต้อง' };
  return purLocked_(function () {
    var ss = hrBook_(dept); hrevPrep_();
    var e = hrById_(purRead_(ss, 'hr_emps'), empId); if (!e) return { ok: false, error: 'ไม่พบพนักงานคนนี้' };
    var id = 'E' + year + '_' + e.id, old = purRead_(ss, 'hr_evals').filter(function (x) { return x.id === id; })[0];
    var o = { id: id, year: year, empId: e.id, name: e.fullName, updatedAt: purNow_() };
    for (var k = 0; k < HREV_OVR_.length; k++) {
      var n = hrevNum_(rec[HREV_OVR_[k]]);
      if (n !== '' && (n < 0 || n > 366)) return { ok: false, error: 'ตัวเลขวันลา / มาสายต้องอยู่ระหว่าง 0 – 366' };
      o[HREV_OVR_[k]] = n;
    }
    for (var i = 1; i <= 6; i++) {
      var s = hrevNum_(rec['s' + i]);
      if (s !== '' && !(s >= 1 && s <= 5 && Math.round(s) === s)) return { ok: false, error: 'คะแนนส่วนที่ 2 ต้องเป็นจำนวนเต็ม 1 – 5' };
      o['s' + i] = s; o['c' + i] = hrText_(rec['c' + i], 300);
    }
    var ten = hrevTenure_(e.startDate, hrevDate_(year)), max3 = !ten ? 0 : ten.y < 1 ? 15 : ten.y <= 3 ? 18 : 20, p3 = hrevNum_(rec.p3);
    if (p3 !== '' && (p3 < 0 || p3 > max3)) return { ok: false, error: 'คะแนนส่วนที่ 3 ต้องอยู่ระหว่าง 0 – ' + max3 + ' (ตามช่วงอายุงาน)' };
    o.p3 = p3; o.strong = hrText_(rec.strong, 600); o.improve = hrText_(rec.improve, 600);
    var sc = hrevScore_(rec.stat || {}, o, ten);
    o.p1 = sc.p1; o.p2 = sc.p2; o.total = sc.total; o.grade = sc.grade;
    if (old) o._row = old._row;
    purWrite_(ss, 'hr_evals', o);
    purLogWrite_(ss, old ? 'แก้แบบประเมินผลงาน' : 'บันทึกแบบประเมินผลงาน', 'hr_evals', id, e.fullName + ' · ปี ' + (+year + 543) + (sc.total !== '' ? ' · ' + sc.total + ' คะแนน เกรด ' + sc.grade : ''));
    return { ok: true, id: id, total: sc.total, grade: sc.grade };
  });
}
// API: ชื่อผู้อนุมัติ / HR ที่พิมพ์ในแบบฟอร์ม
function hrEvalSetApprover(token, name) {
  var dept = requireHr_(token), v = hrText_(name, 80);
  if (!v) return { ok: false, error: 'กรอกชื่อผู้อนุมัติ / HR' };
  return purLocked_(function () {
    var ss = hrBook_(dept), row = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'evalApprover'; })[0] || { id: 'evalApprover' };
    row.value = v; purWrite_(ss, 'hr_settings', row);
    purLogWrite_(ss, 'ตั้งชื่อผู้อนุมัติแบบประเมิน', 'hr_settings', 'evalApprover', v);
    return { ok: true, approver: v };
  });
}
