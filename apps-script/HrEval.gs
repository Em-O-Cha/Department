// ==================== แบบฟอร์มประเมินผลการปฏิบัติงานประจำปี (ฝ่ายบุคคล) ====================
// ผู้ใช้ขอ 4/12/69 พร้อมไฟล์ Excel "แบบฟอร์มประเมิน" (2 แท็บ: แบบฟอร์มประเมิน / เกณฑ์การให้คะแนน)
// รอบประเมิน = 1 ม.ค. – 15 ธ.ค. ของปีนั้น · วันที่ประเมิน / วันที่ลงชื่อ = 15 ธ.ค. ทุกปี
// ผู้ใช้แก้ 4/12/69: ผู้ประเมิน = หัวหน้างาน (แบบฟอร์มเว้นว่างให้เขียนชื่อเอง) · ผู้อนุมัติ / HR = ตั้งค่า evalApprover (ค่าเริ่มต้นอยู่ใน HrEvalPeople.gs ที่ไม่คัดลอกไป repo สาธารณะ)
// ส่วนที่ 1 (20) คำนวณตามเกณฑ์จากใบลาที่อนุมัติ (8 ชม. = 1 วัน) + มาสาย (ครั้ง) · HR แก้ตัวเลขได้ (ช่องว่าง = ใช้ค่าจากระบบ)
// ส่วนที่ 2 (60) และส่วนที่ 4 (สรุป / เกรด / ข้อเสนอแนะ) = หัวหน้างานเขียนในกระดาษ → ระบบไม่เก็บ
// ส่วนที่ 3 (20) ให้คะแนนเต็มของช่วงอายุงานอัตโนมัติ (DATEDIF ปีเต็ม ณ วันที่ประเมิน): < 1 ปี 15 · 1–3 ปี 18 · > 3 ปี 20
var HREV_TABLE_ = { tab: 'ประเมินผลงานประจำปี', cols: [
  ['id', 'รหัส'], ['year', 'ปี (ค.ศ.)'], ['empId', 'รหัสพนักงานในระบบ'], ['name', 'ชื่อ-นามสกุล'],
  ['sick', 'ลาป่วย (วัน) แก้เอง'], ['personal', 'ลากิจ (วัน) แก้เอง'], ['vacation', 'ลาพักร้อน (วัน) แก้เอง'], ['absent', 'ขาดงาน (วัน) แก้เอง'], ['late', 'มาสาย (ครั้ง) แก้เอง'],
  ['p1', 'คะแนนส่วนที่ 1'], ['p3', 'คะแนนส่วนที่ 3 (อายุงาน)'], ['hr', 'คะแนนส่วน HR (1+3)'],
  ['done', 'ประเมินเสร็จแล้ว'], ['doneDate', 'วันที่ได้รับแบบประเมินคืน'], ['total', 'คะแนนรวม (ตามแบบที่หัวหน้างานกรอก)'], ['grade', 'เกรด'], ['note', 'หมายเหตุ'],
  ['files', 'ไฟล์แบบประเมินที่สแกน'], ['updatedAt', 'แก้ไขเมื่อ']] };
// ผู้ใช้ขอ 4/12/69: เก็บผลเมื่อประเมินเสร็จรายคน + แนบไฟล์สแกนได้หลายไฟล์ (โฟลเดอร์ฝ่ายบุคคล / แบบประเมินผลงาน / ปี 25xx · ไม่เปิดสาธารณะ)
var HREV_MAX_FILES_ = 20;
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
function hrevGrade_(t) { return t === '' || t == null ? '' : t >= 90 ? 'A' : t >= 80 ? 'B' : t >= 70 ? 'C' : t >= 60 ? 'D' : 'E'; }
// แถวของปี + พนักงาน (ไม่มี = แถวใหม่) — เก็บค่าที่ไม่ได้แก้ไว้เหมือนเดิม
function hrevRow_(ss, year, e) {
  var id = 'E' + year + '_' + e.id, old = purRead_(ss, 'hr_evals').filter(function (x) { return x.id === id; })[0];
  var o = old ? JSON.parse(JSON.stringify(old)) : { id: id };
  o.year = year; o.empId = e.id; o.name = e.fullName; o.updatedAt = purNow_();
  return { o: o, old: old, id: id };
}
function hrevFolder_(dept, year) {
  var folderId = deptConfig_(dept.key).folderId, parent = null, name = 'แบบประเมินผลงาน';
  if (folderId) try { parent = DriveApp.getFolderById(folderId); parent.getName(); } catch (e) { parent = null; }
  if (!parent) { parent = DriveApp.getRootFolder(); name = 'แบบประเมินผลงาน (ฝ่ายบุคคล)'; }
  var it = parent.getFoldersByName(name), top = it.hasNext() ? it.next() : parent.createFolder(name);
  var yn = 'ปี ' + (+year + 543), it2 = top.getFoldersByName(yn);
  return it2.hasNext() ? it2.next() : top.createFolder(yn);
}
function hrevOut_(ev) {
  var x = { id: ev.id, updatedAt: String(ev.updatedAt || ''), done: String(ev.done) === '1' || ev.done === true, doneDate: purDate_(ev.doneDate) || '', total: hrevNum_(ev.total), grade: String(ev.grade || ''), note: String(ev.note || ''), files: purParseFiles_(ev.files) };
  HREV_OVR_.forEach(function (k) { x[k] = hrevNum_(ev[k]); });
  return x;
}
function hrevNum_(v) { if (v === '' || v == null) return ''; var n = Number(String(v).replace(/,/g, '')); return isFinite(n) ? n : ''; }
// คะแนนส่วนของ HR ตามเกณฑ์ (ส่วนที่ 1 + 3)
function hrevMax3_(ten) { return !ten ? '' : ten.y < 1 ? 15 : ten.y <= 3 ? 18 : 20; }
function hrevScore_(st, ev, ten) {
  var v = function (k) { return ev[k] !== '' && ev[k] != null ? Number(ev[k]) : Number(st[k]) || 0; };
  var sp = v('sick') + v('personal'), ab = v('absent'), lt = v('late');
  var p1 = ab === 0 && lt === 0 && sp <= 3 ? 20 : ab === 0 && lt <= 2 && sp <= 6 ? 15 : ab <= 1 && lt <= 5 && sp <= 10 ? 10 : 5;
  var p3 = hrevMax3_(ten);
  return { p1: p1, p3: p3, hr: p3 === '' ? '' : p1 + p3 };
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
    var ev = evals[e.id] || null, x = ev ? hrevOut_(ev) : {};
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
    var R = hrevRow_(ss, year, e), id = R.id, old = R.old, o = R.o;
    for (var k = 0; k < HREV_OVR_.length; k++) {
      var n = hrevNum_(rec[HREV_OVR_[k]]);
      if (n !== '' && (n < 0 || n > 366)) return { ok: false, error: 'ตัวเลขวันลา / มาสายต้องอยู่ระหว่าง 0 – 366' };
      o[HREV_OVR_[k]] = n;
    }
    var sc = hrevScore_(rec.stat || {}, o, hrevTenure_(e.startDate, hrevDate_(year)));
    o.p1 = sc.p1; o.p3 = sc.p3; o.hr = sc.hr;
    purWrite_(ss, 'hr_evals', o);
    purLogWrite_(ss, old ? 'แก้ตัวเลขวันลา (แบบประเมิน)' : 'บันทึกตัวเลขวันลา (แบบประเมิน)', 'hr_evals', id, e.fullName + ' · ปี ' + (+year + 543) + ' · ส่วนที่ 1 = ' + sc.p1 + (sc.hr !== '' ? ' · ส่วน HR ' + sc.hr + ' / 40' : ''));
    return { ok: true, id: id, p1: sc.p1, p3: sc.p3, hr: sc.hr };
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
// API: บันทึกผลเมื่อประเมินเสร็จ (รับแบบประเมินคืนจากหัวหน้างาน) — res = {done, doneDate, total, note, stat}
function hrEvalSaveResult(token, year, empId, res) {
  var dept = requireHr_(token); res = res || {};
  year = String(year || '').slice(0, 4); if (!/^\d{4}$/.test(year)) return { ok: false, error: 'ปีไม่ถูกต้อง' };
  var total = hrevNum_(res.total);
  if (total !== '' && (total < 0 || total > 100)) return { ok: false, error: 'คะแนนรวมต้องอยู่ระหว่าง 0 – 100' };
  var done = res.done === true || String(res.done) === '1', dd = purDate_(res.doneDate) || '';
  if (done && !dd) dd = purToday_();
  return purLocked_(function () {
    var ss = hrBook_(dept); hrevPrep_();
    var e = hrById_(purRead_(ss, 'hr_emps'), empId); if (!e) return { ok: false, error: 'ไม่พบพนักงานคนนี้' };
    var R = hrevRow_(ss, year, e), o = R.o;
    if (!R.old) { var sc = hrevScore_(res.stat || {}, o, hrevTenure_(e.startDate, hrevDate_(year))); o.p1 = sc.p1; o.p3 = sc.p3; o.hr = sc.hr; }
    o.done = done ? '1' : ''; o.doneDate = done ? dd : ''; o.total = total; o.grade = hrevGrade_(total); o.note = hrText_(res.note, 600);
    purWrite_(ss, 'hr_evals', o);
    purLogWrite_(ss, done ? 'บันทึกผลประเมินเสร็จ' : 'แก้ผลประเมิน (ยังไม่เสร็จ)', 'hr_evals', R.id, e.fullName + ' · ปี ' + (+year + 543) + (total !== '' ? ' · ' + total + ' คะแนน เกรด ' + o.grade : ''));
    return { ok: true, ev: hrevOut_(o) };
  });
}
// API: แนบไฟล์สแกนแบบประเมิน (PDF / รูป · ทีละไฟล์ · ได้หลายไฟล์ต่อคน)
function hrEvalUpload(token, year, empId, fileName, mimeType, base64, stat) {
  var dept = requireHr_(token);
  year = String(year || '').slice(0, 4); if (!/^\d{4}$/.test(year)) return { ok: false, error: 'ปีไม่ถูกต้อง' };
  if (!/^image\/(jpeg|png|webp)$|^application\/pdf$/.test(mimeType)) return { ok: false, error: 'แนบได้เฉพาะ PDF หรือรูปภาพ' };
  var bytes = Utilities.base64Decode(String(base64 || ''));
  if (!bytes.length || bytes.length > 15 * 1024 * 1024) return { ok: false, error: 'ไฟล์ว่างหรือใหญ่เกิน 15 MB' };
  return purLocked_(function () {
    var ss = hrBook_(dept); hrevPrep_();
    var e = hrById_(purRead_(ss, 'hr_emps'), empId); if (!e) return { ok: false, error: 'ไม่พบพนักงานคนนี้' };
    var R = hrevRow_(ss, year, e), o = R.o, files = purParseFiles_(o.files);
    if (files.length >= HREV_MAX_FILES_) return { ok: false, error: 'แนบได้สูงสุด ' + HREV_MAX_FILES_ + ' ไฟล์ต่อคน' };
    if (!R.old) { var sc = hrevScore_(stat || {}, o, hrevTenure_(e.startDate, hrevDate_(year))); o.p1 = sc.p1; o.p3 = sc.p3; o.hr = sc.hr; }
    var safe = purClean_(fileName, 100).replace(/[\\/:*?"<>|]/g, '_') || 'scan';
    var f = hrevFolder_(dept, year).createFile(Utilities.newBlob(bytes, mimeType, (e.code || e.fullName) + '_แบบประเมิน' + (+year + 543) + '_' + safe));
    files.push({ id: f.getId(), name: safe, mime: mimeType, url: 'https://drive.google.com/file/d/' + f.getId() + '/view', at: purNow_() });
    o.files = JSON.stringify(files);
    purWrite_(ss, 'hr_evals', o);
    purLogWrite_(ss, 'แนบไฟล์แบบประเมิน', 'hr_evals', R.id, e.fullName + ' · ' + safe);
    return { ok: true, ev: hrevOut_(o) };
  });
}
function hrEvalRemoveFile(token, year, empId, fileId) {
  var dept = requireHr_(token);
  year = String(year || '').slice(0, 4);
  return purLocked_(function () {
    var ss = hrBook_(dept); hrevPrep_();
    var id = 'E' + year + '_' + empId, row = purRead_(ss, 'hr_evals').filter(function (x) { return x.id === id; })[0];
    if (!row) return { ok: false, error: 'ไม่พบข้อมูล' };
    var files = purParseFiles_(row.files);
    if (!files.some(function (x) { return x.id === fileId; })) return { ok: false, error: 'ไม่พบไฟล์' };
    row.files = JSON.stringify(files.filter(function (x) { return x.id !== fileId; })); row.updatedAt = purNow_();
    purWrite_(ss, 'hr_evals', row);
    try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) {}
    purLogWrite_(ss, 'ลบไฟล์แบบประเมิน', 'hr_evals', id, fileId);
    return { ok: true, ev: hrevOut_(row) };
  });
}
