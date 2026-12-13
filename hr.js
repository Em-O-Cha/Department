// ==================== ฝ่ายบุคคล (HR) ====================
// หน้าเว็บของโมดูล "hr" — index.html เรียก HRM.menus() / HRM.render(page)
// ข้อมูลอยู่ใน Google Sheet ของฝ่าย ผ่าน API Hr.gs (hrLoad, hrSaveEmp, ...) · ไฟล์เอกสาร/รูปเก็บในโฟลเดอร์ Drive ของฝ่าย (ไม่เปิดสาธารณะ)
// รูปพนักงาน: รูปย่อเก็บในชีต (โหลดด้วย hrPhotos) · รูปเต็มเก็บใน Drive
(function () {
  var H = window.HRM = { data: null, loading: null, q: {}, photos: {} };

  Object.assign(ICONS, {
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    idcard: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2.5"/><path d="M14 10h5M14 14h4"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
    gavel: '<path d="M14 13l-7.5 7.5a2.1 2.1 0 0 1-3-3L11 10"/><path d="M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8"/>'
  });

  var MENUS = [
    { id: 'h_dash', label: 'ภาพรวม / Dashboard', ic: 'home' },
    { section: 'งานบุคคล', tone: 'main' },
    { group: 'พนักงาน', color: '#2563EB' },
    { id: 'h_day', label: 'เช็คพนักงานรายวัน (ส่ง LINE)', ic: 'users' },
    { id: 'h_emp', label: 'ทะเบียนพนักงาน', ic: 'users' },
    { id: 'h_job', label: 'ทะเบียนพนักงาน Job', ic: 'users' },
    { id: 'h_eval', label: 'ประเมินผลงานประจำปี', ic: 'check' },
    { group: 'เวลาทำงาน & การลา', color: '#16A34A' },
    { id: 'h_leave', label: 'การลา / ขาด / มาสาย', ic: 'cal' },
    { id: 'h_time', label: 'ลงเวลาเข้า-ออก', ic: 'cal' },
    { group: 'เอกสาร & อบรม', color: '#7C3AED' },
    { id: 'h_doc', label: 'เอกสาร & วันหมดอายุ', ic: 'idcard' },
    { id: 'h_train', label: 'การอบรม', ic: 'book' },
    { id: 'h_disc', label: 'วินัย / ใบเตือน', ic: 'gavel' },
    { section: 'รายงาน & ตั้งค่า', tone: 'sys' },
    { id: 'h_rep', label: 'รายงาน / พิมพ์ PDF', ic: 'print' },
    { id: 'h_set', label: 'ตั้งค่า', ic: 'gear' },
    { id: 'h_log', label: 'ประวัติการแก้ไข', ic: 'clock' }
  ];
  var LT = { sick: 'ลาป่วย', personal: 'ลากิจ', unpaid: 'ลากิจไม่รับค่าจ้าง', vacation: 'ลาพักร้อน', birthday: 'ลาวันเกิด', maternity: 'ลาคลอด', paternity: 'ลาดูแลบุตร (ชาย)', ordain: 'ลาบวช', military: 'ลารับราชการทหาร', training: 'ลาเพื่อฝึกอบรม', other: 'ลาอื่นๆ', absent: 'ขาดงาน', late: 'มาสาย' };
  var DT = { idcard: 'บัตรประชาชน', passport: 'พาสปอร์ต', visa: 'วีซ่า', workpermit: 'ใบอนุญาตทำงาน (Work Permit)', pink: 'บัตรชมพู / บัตรประจำตัวคนต่างด้าว',
    health: 'ตรวจสุขภาพประจำปี / ใบรับรองแพทย์', food: 'อบรมสุขาภิบาลอาหาร', driving: 'ใบขับขี่', contract: 'สัญญาจ้าง', other: 'อื่นๆ' };
  var DL = { verbal: 'ตักเตือนด้วยวาจา', written1: 'ใบเตือนครั้งที่ 1', written2: 'ใบเตือนครั้งที่ 2', suspend: 'พักงาน', terminate: 'เลิกจ้าง' };
  var STATUS = ['ทำงาน', 'ทดลองงาน', 'พักงาน', 'ลาออก'];
  var MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var COMPANY_TH = 'บริษัท สปังกี้ ฟู้ด จำกัด', COMPANY_EN = 'Spunky Food Co., Ltd.';

  // ---------- ตัวช่วย ----------
  function pad(n) { return ('0' + n).slice(-2); }
  function addDays(iso, n) { var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dd(iso) { return esc(window.thDay(iso)); }   // วันที่ไทยแบบเดียวกันทุกฝ่าย (28 พ.ย. 69)
  var MONTH_TH = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  // ตัวเลือกเดือนภาษาไทย พ.ศ. (เดิม input type=month แสดงอังกฤษ / ค.ศ. ตามเครื่อง): 24 เดือนย้อนหลัง – 6 เดือนข้างหน้า
  function monthSel(id, cur) {
    var p = H.data.today.split('-'), y = +p[0], m = +p[1] + 6, out = [];
    while (m > 12) { m -= 12; y++; }
    for (var i = 0; i < 31; i++) { out.push(y + '-' + ('0' + m).slice(-2)); if (--m < 1) { m = 12; y--; } }
    if (cur && out.indexOf(cur) < 0) out.push(cur);
    return '<select id="' + id + '" class="hsel" aria-label="เลือกเดือน">' + out.map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + MONTH_TH[+k.slice(5) - 1] + ' ' + (+k.slice(0, 4) + 543) + '</option>'; }).join('') + '</select>';
  }
  function thDate(iso) { return window.thDay(iso); }
  function days(a, b) { var p = a.split('-'), q = b.split('-'); return Math.round((new Date(+q[0], +q[1] - 1, +q[2]) - new Date(+p[0], +p[1] - 1, +p[2])) / 864e5); }
  // อายุงาน / อายุ นับจากวันที่จริงถึงวันนี้ (ขึ้นเองทุกวัน · ผู้ใช้ขอ 4/12/69)
  function todayIso() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ymdDiff(a, b) {
    if (!a) return null;
    var p = a.split('-').map(Number), q = (b || todayIso()).split('-').map(Number);
    var y = q[0] - p[0], m = q[1] - p[1], d = q[2] - p[2];
    if (d < 0) { m--; d += new Date(q[0], q[1] - 1, 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return y < 0 ? null : { y: y, m: m, d: d };
  }
  function tenure(e) {   // จนถึงวันที่ออก ถ้าลาออกแล้ว
    var t = ymdDiff(e.startDate, e.status === 'ลาออก' && e.endDate ? e.endDate : '');
    if (!t) return '';
    return [t.y ? t.y + ' ปี' : '', t.m ? t.m + ' เดือน' : '', t.d + ' วัน'].filter(String).join(' ');
  }
  function ageOf(birth) { var t = ymdDiff(birth); return t ? t.y + ' ปี' : ''; }
  function yrs(a) { if (!a) return ''; var n = days(a, H.data.today) / 365.25; return n < 1 ? Math.max(0, Math.round(n * 12)) + ' เดือน' : (Math.floor(n * 10) / 10) + ' ปี'; }
  function ymLabel(ym) { return MONTHS[+ym.slice(5, 7) - 1] + ' ' + (+ym.slice(0, 4) + 543); }
  function jobTag(x) { return x && x.job ? ' <em class="hjobtag">Job</em>' : ''; }   // ป้าย Job ในรายชื่อเข้า-ออก (ผู้ใช้ขอ 3/12/69)
  function ymShort(ym) { return MONTHS[+ym.slice(5, 7) - 1]; }
  function fmtD(v) { return String(Math.round((Number(v) || 0) * 100) / 100); }
  function F(id, label, value, type, attrs) { return '<div class="pf"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(value == null ? '' : value) + '"' + (attrs || '') + '></div>'; }
  function S(id, label, options, value, attrs) {
    return '<div class="pf"><label for="' + id + '">' + label + '</label><select id="' + id + '"' + (attrs || '') + '>' + options.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value == null ? '' : value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select></div>';
  }
  function T(id, label, value, ph) { return '<div class="pf full"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" rows="2" placeholder="' + esc(ph || '') + '">' + esc(value || '') + '</textarea></div>'; }
  function v(id) { var el = $(id); return el ? el.value.trim() : ''; }
  function on(sel, ev, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }
  function wide(cfg) { cfg.wide = true; cfg.color = cfg.color || state.dept.color; openModal(cfg); }
  function list(s) { return String(s || '').split(/[,\n]/).map(function (x) { return x.trim(); }).filter(String); }
  function opts(arr, blank) { return (blank ? [['', blank]] : []).concat(arr.map(function (x) { return [x, x]; })); }
  // ระยะเวลาการลา: มาสาย = นาที · ลาเป็นชั่วโมง (นาทีในช่อง minutes, ผู้ใช้ขอ 19/11/69) = ชม. · อื่น ๆ = วัน
  // การลาคิดเป็นชั่วโมง (ผู้ใช้กำหนด 20/11/69): จ.–พฤ. 10 ชม. · ศ. 8 ชม. · เสาร์ไม่ทำงาน — ชั่วโมงของแต่ละใบลาคำนวณจากระบบ (l.hours)
  function fhN(h, d) { return (Math.round((Number(h) || 0) * 100) / 100).toLocaleString('en-US') + ' ชม. (' + (Math.round((Number(d) || 0) * 100) / 100) + ' วัน)'; }   // วันตามจริง (ศุกร์ 8 ชม. = 1 วัน) จาก Dashboard
  function fhD(h, std) { var v = Math.round((Number(h) || 0) * 100) / 100; return v.toLocaleString('en-US') + ' ชม. (' + Math.round(v / (Number(std) || 10) * 100) / 100 + ' วัน)'; }
  function stdH() { return Number(H.data && H.data.settings && H.data.settings.stdHours) || 10; }
  function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function hrsOf(l) { return l.type === 'late' ? 0 : Number(l.hours) || 0; }
  function fhs(h) { return r2(h).toLocaleString('en-US') + ' ชม.'; }
  function fh(h) { return fhs(h) + ' (' + r2(h / stdH()) + ' วัน)'; }   // "20 ชม. (2 วัน)"
  function lvLen(l) {
    var m = Number(l.minutes) || 0;
    if (l.type === 'late') return m + ' นาที';
    return fh(hrsOf(l));
  }
  // ชั่วโมงทำงานของวันในสัปดาห์ [อา…ส] (จากตั้งค่า) — ใช้คำนวณในหน้าบันทึกการลา
  function dayHrs() { var d = H.data.settings.dayHours; return Array.isArray(d) && d.length === 7 ? d : [0, 10, 10, 10, 10, 8, 0]; }
  function rangeInfo(f, to) {   // { n: วันทำงาน, h: ชั่วโมงรวม }
    var dh = dayHrs(), n = 0, h = 0, d = f;
    if (!f || !to || to < f) return { n: 0, h: 0 };
    while (d <= to) { var w = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay(); if (dh[w] > 0) { n++; h += dh[w]; } d = addDays(d, 1); }
    return { n: n, h: h };
  }
  // สถานะใบลา: อนุมัติ = เขียว · รออนุมัติ = ส้ม · ไม่อนุมัติ = แดง (ผู้ใช้ขอ 20/11/69)
  function stTag(l) { var c = l.status === 'อนุมัติ' ? 'ok' : l.status === 'ไม่อนุมัติ' ? 'no' : 'wait'; return '<span class="hst ' + c + '">' + (l.status === 'อนุมัติ' ? '✓ อนุมัติแล้ว' : l.status === 'ไม่อนุมัติ' ? '✕ ไม่อนุมัติ' : '⏳ ' + esc(l.status || 'รออนุมัติ')) + '</span>'; }
  function emp(id) { return H.idx[id] || null; }
  // ผู้กรอกแบบสั้นในรายการ (ผู้ใช้ขอ 27/11/69): "กรอกเอง · พี่ก้อย (ชื่อเต็ม)" → "กรอกเอง" · "หัวหน้ากรอกให้ · มายด์ (ชื่อเต็ม)" → "หัวหน้า มายด์ กรอกให้"
  function byShort(t) { t = String(t || ''); if (/^กรอกเอง/.test(t)) return 'กรอกเอง'; var m = t.match(/^หัวหน้ากรอกให้\s*·\s*([^(]+)/); return m ? 'หัวหน้า ' + m[1].trim() + ' กรอกให้' : t; }
  function active() { return H.data.emps.filter(function (e) { return e.status !== 'ลาออก'; }); }
  function uniq(arr) { return arr.filter(function (x, i, a) { return x && a.indexOf(x) === i; }); }
  function confirmBox(msg, fn) { openModal({ color: '#dc2626', icon: 'warn', title: 'ยืนยัน', body: '<p>' + esc(msg) + '</p>', ok: 'ยืนยัน', submit: fn }); }
  H.photoHtml = function (e, cls) { return photo(e, cls); };
  function photo(e, cls) {
    var src = e && H.photos[e.id];
    return src ? '<img class="' + (cls || 'hph') + '" src="' + src + '" alt="">' : '<span class="' + (cls || 'hph') + ' none">' + esc(String((e && (e.nickname || e.fullName)) || '?').replace(/^(นาย|นางสาว|นาง|คุณ|MISS\.?|MR\.?|MRS\.?)\s*/i, '').slice(0, 1)) + '</span>';
  }
  // ---------- สิทธิ์วันลา (นับตามปีปฏิทิน ม.ค.–ธ.ค. · ขึ้นปีใหม่เริ่มนับใหม่เอง) ----------
  var QK = ['sick', 'personal', 'vacation', 'birthday', 'maternity', 'paternity', 'ordain'];
  var CAL = { maternity: 1, paternity: 1 };   // ลาคลอด / ลาดูแลบุตร (ชาย): นับทุกวันรวมวันหยุด (20/11/69)
  // ลาคลอด: จ่ายค่าจ้าง n วันแรกของปี (ตั้งค่า maternityPaidDays = 90) — คืนข้อความ "จ่าย x วัน · ไม่รับค่าจ้าง y วัน"
  function matPay(usedBeforeH, thisH) {   // เป็นชั่วโมง (ผู้ใช้ขอ 20/11/69)
    var s = H.data.settings, paidMax = Number(s.maternityPaidH) || (Number(s.maternityPaidDays) || 90) * stdH(), paid = Math.max(0, Math.min(thisH, paidMax - usedBeforeH)), un = r2(thisH - paid);
    return 'จ่ายค่าจ้าง ' + fh(paid) + (un > 0 ? ' · ไม่รับค่าจ้าง ' + fh(un) : '') + ' (สิทธิ์จ่าย ' + fh(paidMax) + ')';
  }
  // ลาพักร้อนรายคน (ผู้ใช้ขอ 20/11/69): วันในทะเบียน × ชม. จ.–พฤ. · ไม่ได้ใส่ = ค่าเริ่มต้นในหน้าตั้งค่า (วัน)
  function vacDaysOf(e) { return e && e.vacDays !== '' && e.vacDays != null && isFinite(Number(e.vacDays)) ? Number(e.vacDays) : null; }
  // สิทธิ์พักร้อนของปี (ผู้ใช้ขอ 4/12/69): ครบ 1 ปีได้สิทธิ์ตั้งต้น · ปีถัดไป + vacStep วัน/ปี · ไม่เกิน vacMaxDays · ใช้ไม่หมดตัดทิ้งทุกปี (เหมือน hrVacDays_ ใน HrPublic.gs)
  function vacYearDays(e, year) {
    var s = H.data.settings, qd = s.quotaDays || {}, d = vacDaysOf(e);
    if (d == null) d = qd.vacation === '' || qd.vacation == null ? null : Number(qd.vacation) || 0;
    if (d == null) return null;
    var sy = e && /^\d{4}-/.test(String(e.startDate || '')) ? +String(e.startDate).slice(0, 4) : 0, y = +year || 0;
    var step = s.vacStep === '' || s.vacStep == null ? 1 : Number(s.vacStep) || 0, add = sy && y ? Math.max(0, y - sy - 1) * step : 0;
    var mx = s.vacMaxDays === '' || s.vacMaxDays == null ? 0 : Number(s.vacMaxDays) || 0, tot = d + add;
    return mx && tot > mx ? Math.max(d, mx) : tot;
  }
  function vacNote(e, year) {   // "6 วัน + อายุงาน 3 วัน = 9 วัน"
    var b = vacDaysOf(e); if (b == null) { var qd = H.data.settings.quotaDays || {}; b = qd.vacation === '' || qd.vacation == null ? null : Number(qd.vacation) || 0; }
    var t = vacYearDays(e, year); if (t == null) return 'ไม่จำกัด';
    if (quotaOf(e, 'vacation', year) === 0 && e.startDate) return 'ยังทำงานไม่ครบ 1 ปี';
    return t > b ? b + ' + อายุงาน ' + r2(t - b) + ' = ' + r2(t) + ' วัน' : r2(t) + ' วัน';
  }
  function quotaOf(e, k, year) {   // null = ไม่จำกัด/ไม่ได้ตั้ง · พักร้อน: ต้องทำงานครบ 1 ปี (ถ้ารู้วันเริ่มงาน) + เพิ่มตามอายุงาน
    var vy = k === 'vacation' ? vacYearDays(e, year) : null;
    var q = k === 'vacation' ? (vy == null ? null : r2(vy * stdH())) : (H.data.settings.quotaMap || {})[k];
    if (q == null || q === '' || QK.indexOf(k) < 0) return null;
    q = Number(q) || 0;
    if (k === 'vacation' && e && e.startDate) { var ref = year + '-12-31' < H.data.today ? year + '-12-31' : H.data.today; if (days(e.startDate, ref) < 365) return 0; }
    return q;
  }
  function usedOf(empId, k, year, skipId) {
    return H.data.leaves.filter(function (l) { return l.empId === empId && l.type === k && String(l.dateFrom).slice(0, 4) === year && l.status !== 'ไม่อนุมัติ' && l.id !== skipId; })
      .reduce(function (s, l) { return r2(s + (k === 'late' ? 1 : hrsOf(l))); }, 0);   // ชั่วโมง (มาสาย = ครั้ง)
  }
  function loadedYear(y) { return y >= String(+H.data.today.slice(0, 4) - 1); }
  function empLabel(e) { return (e.code ? e.code + ' · ' : '') + e.fullName + (e.nickname ? ' (' + e.nickname + ')' : ''); }
  // ช่องเลือกพนักงาน (พิมพ์ค้นชื่อ/ชื่อเล่น/รหัส)
  function empField(id, label, empId, withJobs) {
    var e = emp(empId), jobs = withJobs ? (H.data.jobs || []).filter(function (x) { return x.status !== 'ลาออก'; }) : [];
    return '<div class="pf"><label for="' + id + '">' + label + '</label><input id="' + id + '" list="' + id + 'L" value="' + esc(e ? empLabel(e) : '') + '" placeholder="พิมพ์ชื่อ / ชื่อเล่น / รหัส">'
      + '<datalist id="' + id + 'L">' + active().concat(jobs).concat(e && e.status === 'ลาออก' ? [e] : []).map(function (x) { return '<option value="' + esc(empLabel(x)) + '">'; }).join('') + '</datalist></div>';
  }
  function empIdOf(id) { var val = v(id), hit = H.data.emps.concat(H.data.jobs || []).filter(function (x) { return empLabel(x) === val; })[0]; return hit ? hit.id : ''; }
  function fileLinks(files, kind, ownerId) {
    return (files || []).map(function (f) {
      return '<span class="hfile"><a href="' + esc(f.url) + '" target="_blank" rel="noopener">' + icon('clip', 14) + esc(f.name) + '</a>'
        + (kind ? '<button type="button" class="link-btn danger" data-rmf="' + esc(f.id) + '" data-k="' + kind + '" data-o="' + esc(ownerId) + '">ลบ</button>' : '') + '</span>';
    }).join('');
  }

  // ---------- ไฟล์ / รูป ----------
  function pick(cb, cam, accept) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept || 'image/*';
    if (cam) inp.setAttribute('capture', 'environment'); else inp.multiple = true;
    inp.style.display = 'none'; document.body.appendChild(inp);
    inp.addEventListener('change', function () { var f = Array.prototype.slice.call(inp.files || []); document.body.removeChild(inp); cb(f); });
    inp.click();
  }
  function readB64(blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsDataURL(blob); }); }
  function loadImg(file) { return new Promise(function (res, rej) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { res({ im: im, u: u }); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('เปิดรูปไม่ได้')); }; im.src = u; }); }
  function canvasOf(im, w, h, crop) {
    var c = document.createElement('canvas'), sw = im.width, sh = im.height, sx = 0, sy = 0;
    if (crop) { var r = w / h; if (sw / sh > r) { sx = (sw - sh * r) / 2; sw = sh * r; } else { sy = (sh - sw / r) / 4; sh = sw / r; } }
    c.width = w; c.height = h; c.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, w, h); return c;
  }
  // ไฟล์ → { b64, mime, name } (รูปใหญ่ย่อเหลือด้านยาว 1800px)
  H.prepFile = prepFile;
  function prepFile(file) {
    var mime = file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : '');
    if (mime === 'application/pdf') return readB64(file).then(function (d) { return { b64: d.split(',')[1], mime: mime, name: file.name }; });
    if (!/^image\//.test(mime)) return Promise.reject(new Error('แนบได้เฉพาะรูปภาพหรือ PDF'));
    return loadImg(file).then(function (x) {
      var k = Math.min(1, 1800 / Math.max(x.im.width, x.im.height)), c = canvasOf(x.im, Math.round(x.im.width * k), Math.round(x.im.height * k));
      URL.revokeObjectURL(x.u);
      return { b64: c.toDataURL('image/jpeg', 0.85).split(',')[1], mime: 'image/jpeg', name: (file.name || 'photo').replace(/\.\w+$/, '') + '.jpg' };
    });
  }
  function uploadFiles(kind, ownerId, files) {
    var i = 0, fails = 0, out = null;
    function next() {
      if (i >= files.length) return Promise.resolve({ fails: fails, files: out });
      var f = files[i++]; toast('กำลังอัปโหลดไฟล์ ' + i + '/' + files.length + '…');
      return prepFile(f).then(function (p) { return call('hrUploadFile', state.token, kind, ownerId, p.name, p.mime, p.b64, ''); })
        .then(function (r) { if (!r.ok) throw new Error(r.error); out = r.files; }).catch(function () { fails++; }).then(next);
    }
    return next();
  }
  // รูปพนักงาน: รูปย่อ 240×300 (เก็บในชีต) + รูปเต็ม (Drive)
  function uploadPhoto(empId, file) {
    return loadImg(file).then(function (x) {
      var thumb = canvasOf(x.im, 240, 300, true).toDataURL('image/jpeg', 0.75);
      var k = Math.min(1, 1600 / Math.max(x.im.width, x.im.height)), full = canvasOf(x.im, Math.round(x.im.width * k), Math.round(x.im.height * k)).toDataURL('image/jpeg', 0.85);
      URL.revokeObjectURL(x.u);
      return call('hrUploadFile', state.token, 'photo', empId, 'photo.jpg', 'image/jpeg', full.split(',')[1], thumb).then(function (r) { if (!r.ok) throw new Error(r.error); H.photos[empId] = thumb; return r; });
    });
  }
  function attachBtns(kind) {
    return '<button type="button" class="btn btn-sm btn-line" data-att="' + kind + '" data-src="cam">' + icon('camera', 16) + ' ถ่ายรูป</button>'
      + '<button type="button" class="btn btn-sm btn-line" data-att="' + kind + '" data-src="lib">' + icon('clip', 16) + ' เลือกไฟล์ / รูปจากเครื่อง</button>';
  }

  // ---------- โหลดข้อมูล ----------
  H.load = function () {
    if (H.loading) return H.loading;
    H.loading = call('hrLoad', state.token).then(function (d) {
      H.data = d; H.idx = {}; d.emps.concat(d.jobs || []).forEach(function (e) { H.idx[e.id] = e; }); H.loading = null;   // jobs = พนักงาน Job (ใช้ในการลาเท่านั้น)
      if (!H.pollT) H.pollT = setInterval(hrTick, 5000);   // ทุก 5 วินาที (ผู้ใช้ขอ 1/12/69 ทุกหน้า) · เดิมทุก 10 วินาที (ผู้ใช้ขอ 30/11/69; เดิม 1 นาที)
      if (!H.photosLoaded) { H.photosLoaded = true; call('hrPhotos', state.token).then(function (r) { if (r.ok) { H.photos = r.photos; if (String(state.page).indexOf('h_') === 0 && state.page !== 'h_dash') keepScroll(function () { H.redraw(); }); } }).catch(function () { H.photosLoaded = false; }); }
      return d;
    }, function (e) { H.loading = null; throw e; });
    return H.loading;
  };
  // หน้าที่เปิดอยู่จริง (ผู้ใช้แจ้ง 4/12/69: ออกจากหน้าประวัติ / แก้ไขพนักงานแล้วเด้งกลับมา) — งานที่เสร็จทีหลังวาดเฉพาะหน้าที่ยังเปิดอยู่
  H.view = '';
  H.redraw = function () {
    var m = /^p:(.+)$/.exec(H.view || '');
    if (m && state.page === 'h_emp' && emp(m[1])) return profile(m[1], true);
    if (state.page === 'h_eval' && window.HREVAL && HREVAL.redraw) return HREVAL.redraw();   // รูปโหลดเสร็จ → วาดรายการใหม่ ไม่โหลดซ้ำ
    H.render(state.page);
  };
  function again(id) { if (H.view === 'p:' + id && state.page === 'h_emp') profile(id, true); }
  function reload(msg) {
    if (msg) toast(msg);
    return H.load().then(function () { if (String(state.page).indexOf('h_') === 0) H.redraw(); }).catch(onServerError);
  }
  // คำขอลาใหม่จากแบบฟอร์มพนักงาน (สแกน QR): เช็คเองทุก 1 นาที + ตอนเปิดหน้าภาพรวม / การลา — ไม่ต้องรีเฟรชหน้า (19/11/69)
  function addDays(iso, n) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function pollLeaves(now) {
    if (!H.data || !state.token || String(state.page).indexOf('h_') !== 0 || (document.hidden && !now) || H.polling) return;
    var from = addDays(H.data.today, -60), to = addDays(H.data.today, 400), inWin = function (l) { return l.dateFrom <= to && (l.dateTo || l.dateFrom) >= from; };
    H.polling = true; call.quiet = true;
    var lp = call('hrLeaves', state.token, from, to); call.quiet = false;
    lp.then(function (r) {
      H.polling = false;
      if (!r.ok || !H.data || !r.leaves) return;
      H.synced();
      var sig = function (arr) { return arr.filter(inWin).map(function (l) { return l.id + ':' + l.status + ':' + (l.files || []).length + ':' + newFiles(l).length; }).sort().join(','); };
      var nsig = function (arr) { return arr.filter(function (l) { return newFiles(l).length; }).map(function (l) { return l.id + ':' + newFiles(l).length; }).sort().join(','); };
      var notes = r.notices || [];
      if (sig(H.data.leaves) === sig(r.leaves) && nsig(H.data.leaves) === nsig(notes)) return;
      var had = {}, oldN = {}; H.data.leaves.forEach(function (l) { had[l.id] = 1; oldN[l.id] = newFiles(l).length; });
      var fresh = r.leaves.filter(function (l) { return !had[l.id] && l.status === 'รออนุมัติ'; }).length;
      var got = {}; r.leaves.concat(notes).forEach(function (l) { got[l.id] = l; });
      var newAtt = Object.keys(got).filter(function (id) { return newFiles(got[id]).length > (oldN[id] || 0); }).length;
      // ใบที่ไม่อยู่ในช่วงที่ดึงมา: แทนด้วยข้อมูลล่าสุดถ้ามี (ใบเก่าที่เพิ่งแนบเอกสาร) · ใบที่กดรับทราบไปแล้วจากเครื่องอื่นก็หายจากกล่อง
      H.data.leaves = H.data.leaves.filter(function (l) { return !inWin(l) && !got[l.id]; }).map(function (l) { if (newFiles(l).length) l.files = l.files.map(function (f) { var c = Object.assign({}, f); delete c.notice; return c; }); return l; })
        .concat(Object.keys(got).map(function (id) { return got[id]; }));
      if (fresh) toast('🔔 มีคำขอลาใหม่ ' + fresh + ' รายการ');
      if (newAtt) setTimeout(function () { toast('📎 พนักงานแนบเอกสารการลาใหม่ ' + newAtt + ' รายการ'); }, fresh ? 2500 : 0);
      renderNav();
      var busy = !$('modalOverlay').classList.contains('hidden') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
      if (!busy && state.page === 'h_leave') keepScroll(function () { H.render('h_leave'); });
      else if (!busy && state.page === 'h_dash') dash(true);   // Dashboard: อัปเดตเงียบ ๆ ไม่ล้างหน้า (ผู้ใช้ถาม 27/11/69 ว่าทำไมต้องโหลดอีกรอบ)
    }, function (e) { H.polling = false; if (String(e && e.message).indexOf('SESSION_EXPIRED') >= 0) { clearInterval(H.pollT); H.pollT = null; } });
  }
  H.dirtyLeaves = function () { pollLeaves(true); };
  // วาดหน้าใหม่โดยไม่เด้งกลับขึ้นบน (ตำแหน่งเลื่อนหน้า + ตารางที่เลื่อนข้าง)
  function keepScroll(fn) {
    var y = window.scrollY, boxes = Array.prototype.map.call(document.querySelectorAll('#main .hmwrap, #main .ptable-wrap'), function (b) { return [b.scrollLeft, b.scrollTop]; });
    fn();
    if (H.synced) H.synced();
    window.scrollTo(0, y);
    Array.prototype.forEach.call(document.querySelectorAll('#main .hmwrap, #main .ptable-wrap'), function (b, i) { if (boxes[i]) { b.scrollLeft = boxes[i][0]; b.scrollTop = boxes[i][1]; } });
  }
  // รีเฟรชข้อมูลทุก 5 วินาที (ผู้ใช้ขอ 30/11/69): เงียบ ๆ ไม่มีหน้าต่างรอ · วาดใหม่เฉพาะเมื่อข้อมูลเปลี่ยน · ไม่ทำตอนเปิดหน้าต่าง / กำลังพิมพ์ / แท็บถูกซ่อน
  // หยุดรีเฟรชเฉพาะตอนเปิดหน้าต่าง หรือกำลังพิมพ์ในช่องข้อความ (ช่องเลือก / ติ๊กไม่นับ — เดิมเลือกเรียงวันที่แล้วช่องค้างโฟกัส หน้าไม่รีเฟรชเลย 30/11/69)
  function typing() { var a = document.activeElement || {}; return a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|date|month|time)$/i.test(a.type || '')); }
  function hrBusy() { return !$('modalOverlay').classList.contains('hidden') || typing(); }
  H.busy = hrBusy;
  // ป้าย "อัปเดตอัตโนมัติทุก 5 วินาที · ล่าสุด hh:mm:ss" ใต้หัวหน้า (ให้เห็นว่ายังรีเฟรชอยู่ แม้ข้อมูลไม่เปลี่ยน)
  H.synced = function () {
    var t = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; }, txt = '🔄 อัปเดตอัตโนมัติทุก 5 วินาที · ล่าสุด ' + p2(t.getHours()) + ':' + p2(t.getMinutes()) + ':' + p2(t.getSeconds()) + ' น.';
    var el = $('hrSync'); if (el) { el.textContent = txt; return; }
    var h = document.querySelector('#main > h3'); if (!h) return;
    h.insertAdjacentHTML('afterend', '<div id="hrSync" class="hrsync noprint" role="status">' + txt + '</div>');
  };
  function hrSig(d) { return JSON.stringify([d.emps, d.leaves, d.docs, d.trainings, d.disc, d.settings]); }
  function hrTick() {
    var pg = String(state.page);
    if (!H.data || !state.token || document.hidden || pg.indexOf('h_') !== 0 || hrBusy()) return;
    if (pg === 'h_leave') return pollLeaves(false);
    if (pg === 'h_dash') return pollLeaves(false);   // Dashboard รีเฟรชผ่าน autoRefresh (index.html) ตัวเดียว — เดิมขอซ้ำ 2 ครั้งทุก 5 วินาที (13/12/69)
    if (pg === 'h_day') return window.HRDAILY && HRDAILY.refresh && HRDAILY.refresh();   // เช็คพนักงานรายวัน (ผู้ใช้ขอ 30/11/69)
    if (pg === 'h_time') return window.HRTIME && HRTIME.refresh && HRTIME.refresh();     // ลงเวลาเข้า-ออก
    if (!/^h_(emp|doc|train|disc)$/.test(pg) || H.ticking) return;
    H.ticking = true; call.quiet = true;
    var pr = call('hrLoad', state.token); call.quiet = false;
    pr.then(function (d) {
      H.ticking = false;
      if (d && d.emps && state.page === pg) H.synced();
      if (!d || !d.emps || !H.data || state.page !== pg || hrBusy() || hrSig(d) === hrSig(H.data)) return;
      H.data = d; H.idx = {}; d.emps.concat(d.jobs || []).forEach(function (e) { H.idx[e.id] = e; });
      keepScroll(function () { H.redraw(); });
    }, function () { H.ticking = false; });
  }   // หน้าลงเวลานำเข้าแล้ว → ดึงการลาใหม่ (มาสาย / ขาดงานจากเครื่องสแกน)
  H.reset = function () { H.dcache = null; H.dashSig = ''; if (window.HRTIME) HRTIME.reset(); H.jobs = null; if (H.pollT) { clearInterval(H.pollT); H.pollT = null; } if (window.HRDAILY) HRDAILY.reset(); if (window.HREVAL) HREVAL.reset(); H.data = null; H.q = {}; H.photos = {}; H.photosLoaded = false; pageSize(''); };
  // ปุ่ม "Excel" บนแถบด้านบน: ทะเบียนพนักงาน / พนักงาน Job ส่งข้อมูลครบทุกช่อง (หน้าอื่นอ่านจากหน้าจอ)
  var XP_EMP = [['code', 'รหัสพนักงาน'], ['seq', 'ลำดับ'], ['vacDays', 'วันลาพักร้อน (วัน/ปี)'], ['fullName', 'ชื่อ-นามสกุล'], ['nameAlt', 'ชื่อ-นามสกุล (อีกภาษา)'], ['nickname', 'ชื่อเล่น'], ['gender', 'เพศ'], ['nationality', 'สัญชาติ'], ['religion', 'ศาสนา'],
    ['birthDate', 'วันเกิด'], ['_age', 'อายุ'], ['idNo', 'เลขบัตรประชาชน / พาสปอร์ต'], ['phone', 'เบอร์โทร'], ['addrReg', 'ที่อยู่ตามทะเบียนบ้าน'], ['addrNow', 'ที่อยู่ปัจจุบัน'], ['building', 'อาคาร'],
    ['position', 'ตำแหน่ง'], ['group', 'แผนก'], ['empType', 'ประเภทการจ้าง'], ['startDate', 'วันเริ่มงาน'], ['_tenure', 'อายุงาน'], ['status', 'สถานะ'], ['endDate', 'วันที่ออก'], ['endReason', 'เหตุผลที่ออก'],
    ['emergencyName', 'ผู้ติดต่อฉุกเฉิน'], ['emergencyPhone', 'เบอร์ผู้ติดต่อฉุกเฉิน'], ['education', 'วุฒิการศึกษา'], ['note', 'หมายเหตุ']];
  var XP_JOB = [['seq', 'ลำดับ'], ['name', 'ชื่อ'], ['nickname', 'ชื่อเล่น'], ['gender', 'เพศ'], ['nationality', 'สัญชาติ'], ['building', 'อาคาร'], ['startDate', 'วันเริ่มงาน'],
    ['religion', 'ศาสนา'], ['agent', 'ผู้แนะนำ / ผู้ดูแล'], ['phone', 'เบอร์โทร'], ['status', 'สถานะ'], ['endDate', 'วันที่ออก'], ['note', 'หมายเหตุ']];
  function xpRows(cols, list) {
    return [cols.map(function (c) { return c[1]; })].concat(list.map(function (r) {
      return cols.map(function (c) { if (c[0] === '_age') return ageOf(r.birthDate); if (c[0] === '_tenure') return tenure(r); var v = r[c[0]]; if (v == null) return ''; if (/Date$/.test(c[0])) return v ? dd(v) : ''; return c[0] === 'seq' && v !== '' && !isNaN(v) ? Number(v) : String(v); });
    }));
  }
  H.XP_EMP = XP_EMP; H.XP_JOB = XP_JOB; H.ageOf = ageOf; H.tenure = tenure;
  // ปุ่ม Excel ด้านบน: ทะเบียนพนักงาน / Job = ไฟล์จัดรูปแบบพร้อมรูป · หน้าการลา = ตารางสรุปการลารายเดือน (ผู้ใช้ขอ 27/11/69, hrxls.js)
  H.exportFile = function (page) {
    if (!window.HRXLS || !H.data) return null;
    if (page === 'h_emp' || page === 'h_job') return HRXLS.registry(page);
    if (page === 'h_leave') return HRXLS.leaveMonth(H.q.lm || H.data.today.slice(0, 7));
    if (page === 'h_rep' && H.q.rep === 'year') return yearFile('excel') || Promise.resolve();
    return null;
  };
  H.exportData = function (page) {
    if (page === 'h_eval' && window.HREVAL) return HREVAL.exportData();
    if (page === 'h_emp' && H.data) {
      var e = H.data.emps.slice().sort(function (a, b) { return (Number(a.seq) || 9999) - (Number(b.seq) || 9999); });
      return { sheets: [{ name: 'ทำงานอยู่', rows: xpRows(XP_EMP, e.filter(function (x) { return x.status !== 'ลาออก'; })) }, { name: 'ลาออกแล้ว', rows: xpRows(XP_EMP, e.filter(function (x) { return x.status === 'ลาออก'; })) }] };
    }
    if (page === 'h_job' && H.jobs) {
      var j = H.jobs.jobs;
      return { sheets: [{ name: 'พนักงาน Job ทำงานอยู่', rows: xpRows(XP_JOB, j.filter(function (x) { return x.status !== 'ลาออก'; })) }, { name: 'พนักงาน Job ลาออก', rows: xpRows(XP_JOB, j.filter(function (x) { return x.status === 'ลาออก'; })) }] };
    }
    return null;
  };
  H.menus = function () {   // เมนูการลาโชว์จำนวนคำขอที่รออนุมัติ
    var n = H.data ? pendingLeaves().length : 0;
    var a = H.data ? attachNotices().length : 0;
    return MENUS.map(function (m) { return m.id === 'h_leave' && (n || a) ? Object.assign({}, m, { label: m.label + (n ? ' 🔴 ' + n : '') + (a ? ' 📎 ' + a : '') }) : m; });
  };
  function pendingLeaves() { return H.data.leaves.filter(function (l) { return l.status === 'รออนุมัติ'; }).sort(function (a, b) { return String(a.createdAt).localeCompare(String(b.createdAt)); }); }
  // กล่องคำขอลาที่รออนุมัติ (หน้าการลา)
  // ---------- เอกสารที่พนักงานแนบภายหลังจากแบบฟอร์ม QR (เช่น ใบรับรองแพทย์) — แจ้งจนกว่า HR กด "รับทราบ" (ผู้ใช้ขอ 23/11/69) ----------
  function newFiles(l) { return (l.files || []).filter(function (f) { return f && f.notice; }); }
  function attachNotices() {
    return H.data ? H.data.leaves.filter(function (l) { return newFiles(l).length; }).sort(function (a, b) {
      var t = function (l) { return newFiles(l).map(function (f) { return String(f.at || ''); }).sort().pop() || ''; }; return t(b).localeCompare(t(a)); }) : [];
  }
  // เปิดใบลาที่มีเอกสารแนบใหม่ = รับทราบ → ป้ายแดงกระพริบ "แนบเอกสารใหม่" เปลี่ยนเป็นป้ายน้ำเงิน "เอกสารแนบ" (ผู้ใช้ขอ 23/11/69)
  function attTag(l) {
    var n = newFiles(l).length, all = (l.files || []).length;
    return n ? '<span class="hnew">📎 แนบเอกสารใหม่ ' + n + ' ไฟล์</span>' : all ? '<span class="hnew seen">📎 เอกสารแนบ ' + all + ' ไฟล์</span>' : '';
  }
  function ackAttach(l, rowEl) {
    if (!l || !newFiles(l).length) return;
    var tag = rowEl && rowEl.querySelector('.hnew'); if (tag) { tag.classList.add('seen'); tag.textContent = '📎 เอกสารแนบ ' + l.files.length + ' ไฟล์'; }
    l.files = l.files.map(function (f) { var c = Object.assign({}, f); delete c.notice; return c; }); renderNav();
    call('hrAckAttach', state.token, l.id).then(function (r) { if (r.ok) H.data.leaves = H.data.leaves.map(function (x) { return x.id === r.leave.id ? r.leave : x; }); }).catch(function () {});
  }
  function pendingBox() {
    var rows = pendingLeaves(); if (!rows.length) return '';
    return '<div class="hpend"><h4>🔔 คำขอลารออนุมัติ (' + rows.length + ')</h4><div class="hpcs">' + rows.map(function (l) {
      var e = emp(l.empId) || { fullName: '-' }, y = String(l.dateFrom).slice(0, 4), qq = quotaOf(e, l.type, y), left = qq == null ? null : qq - usedOf(e.id, l.type, y, l.id);
      // 1 คำขอ = 1 กล่อง แยกรายคนชัดเจน (ผู้ใช้ขอ 22/11/69)
      var ca = String(l.createdAt || ''), after = left == null ? null : left - hrsOf(l);
      return '<div class="hpc">'
        + '<div class="hpc-head">' + photo(e, 'hph sm') + '<div class="hpc-who"><b>' + esc(e.fullName) + '</b>' + (e.nickname ? '<span class="hpc-nick">' + esc(e.nickname) + '</span>' : '') + '</div></div>'
        + '<div class="hpc-what"><span class="htype ' + l.type + '">' + LT[l.type] + '</span><b>' + dd(l.dateFrom) + (l.dateTo && l.dateTo !== l.dateFrom ? ' – ' + dd(l.dateTo) : '') + '</b><span class="hpc-len">' + lvLen(l) + '</span></div>'
        + (left != null ? '<div class="hpc-bal ' + (after < 0 ? 'neg' : 'pos') + '"><span>คงเหลือ<b>' + fh(left) + '</b></span><i>→</i><span>หลังอนุมัติ<b>' + fh(after) + '</b></span></div>' : '')
        + '<div class="hpc-info">'
        + (l.reason ? '<div><span>เหตุผล</span>' + esc(l.reason) + '</div>' : '')
        + (l.filledBy ? '<div><span>ผู้กรอกใบลา</span>' + esc(l.filledBy) + '</div>' : l.supervisor ? '<div><span>หัวหน้างาน</span>' + esc(l.supervisor) + '</div>' : '')
        + (l.files.length ? '<div><span>ไฟล์แนบ</span>' + fileLinks(l.files) + '</div>' : '')
        + '<div class="muted"><span>ส่งเมื่อ</span>' + (ca ? dd(ca.slice(0, 10)) + ' ' + esc(ca.slice(11, 16)) : '-') + (l.source ? ' · ' + esc(l.source) : '') + '</div>'
        + '</div>'
        + '<div class="hpr-btns hpc-btns"><button class="btn hok" data-ok="' + l.id + '">✅ อนุมัติ</button><button class="btn hno" data-no="' + l.id + '">❌ ไม่อนุมัติ</button></div></div>';
    }).join('') + '</div></div>';
  }
  function bindPending(root) {
    // กดแล้วปุ่มทั้งคู่เป็นสีเทาทันที · ถ้ามีคนจัดการไปแล้ว (เช่นกดใน LINE) ขึ้นป้ายสีเทา "อนุมัติไปแล้ว โดย …" แทนปุ่ม (ผู้ใช้ขอ 20/11/69)
    var go2 = function (el, ok) {
      var box = el.closest('.hpr-btns'), btns = box ? box.querySelectorAll('button') : [el];
      Array.prototype.forEach.call(btns, function (b) { b.disabled = true; b.classList.add('hdone'); });
      var done = function (st, who) { if (box) box.innerHTML = '<span class="hdone-tag">' + (st === 'อนุมัติ' ? '✓ อนุมัติไปแล้ว' : '✕ ไม่อนุมัติไปแล้ว') + (who ? ' · ' + esc(who) : '') + '</span>'; };
      call('hrDecideLeave', state.token, el.getAttribute(ok ? 'data-ok' : 'data-no'), ok).then(function (r) {
        if (r.ok) done(r.status, ''); else if (r.already) done(r.status, r.approver);
        setTimeout(function () { reload(r.ok ? (ok ? 'อนุมัติแล้ว' : 'ไม่อนุมัติแล้ว') : r.error).then(function () { renderNav(); }); }, r.already ? 1500 : 300);
      }).catch(function (e) { Array.prototype.forEach.call(btns, function (b) { b.disabled = false; b.classList.remove('hdone'); }); onServerError(e); });
    };
    on('[data-ok]', 'click', function (el) { go2(el, true); }, root);
    on('[data-no]', 'click', function (el) { ask({ title: 'ไม่อนุมัติคำขอลานี้?', ok: 'ไม่อนุมัติ', tone: 'danger' }).then(function (ok) { if (ok) go2(el, false); }); }, root);
  }
  H.render = function (page) {
    pageSize('');
    if (!H.data && page === 'h_dash') {   // Dashboard ไม่ต้องรอข้อมูลพนักงาน (ผู้ใช้ถาม 13/12/69 ว่าทำไมช้า): ขอพร้อมกัน แล้วโหลดข้อมูลพนักงานเบื้องหลัง
      H.view = page; dash();
      H.load().then(function () { if (state.page === 'h_dash') pollLeaves(true); }).catch(function (e) { if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) onServerError(e); });
      return;
    }
    if (!H.data) {
      $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><p class="lead">กำลังโหลดข้อมูลจาก Google Sheet…</p><div class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
      H.load().then(function () { if (state.page === page) H.render(page); }).catch(function (e) {
        if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
        $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><p class="lead">เปิดข้อมูลไม่ได้</p><div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>' + esc(e.message) + '</b><span>ให้ผู้ดูแลระบบตั้งลิงก์ Google Sheet และโฟลเดอร์ของฝ่าย แล้วแชร์ให้บัญชีของระบบเป็นผู้แก้ไข</span></div></div>';
      });
      return;
    }
    if ((page === 'h_leave' || page === 'h_dash') && !H.justPolled) { H.justPolled = true; setTimeout(function () { H.justPolled = false; pollLeaves(true); }, 300); }
    H.view = page;
    ({ h_dash: dash, h_day: function () { window.HRDAILY.page(); }, h_emp: emps, h_job: jobs, h_time: function () { window.HRTIME.page(); }, h_eval: function () { if (window.HREVAL) HREVAL.page(); else $('main').innerHTML = '<div class="panel">โหลดหน้าประเมินไม่ครบ — กดรีเฟรชหน้าเว็บแล้วลองใหม่</div>'; }, h_leave: leaves, h_doc: docs, h_train: trainings, h_disc: discs, h_rep: report, h_set: settings, h_log: logPage }[page] || dash)();
  };
  function pageSize(sz) {   // ขนาดกระดาษตอนพิมพ์ (แนวนอน/แนวตั้ง) ของรายงานที่เปิดอยู่
    var el = document.getElementById('hrPage');
    if (!sz) { if (el) el.parentNode.removeChild(el); return; }
    if (!el) { el = document.createElement('style'); el.id = 'hrPage'; document.head.appendChild(el); }
    el.textContent = '@page{size:A4 ' + sz + ';margin:9mm 9mm 12mm 9mm}';
  }

  // ==================== ภาพรวม / Dashboard ====================
  // เช็กข้อมูลใหม่ทุก 1 นาที (index.html dashAuto, ผู้ใช้ขอ 28/11/69)
  H.autoRefresh = function (done) {
    if (state.page !== 'h_dash' || !$('dOut')) return;
    var before = H.dashSig; dash(true);
    clearInterval(H.arT);   // ตัวเฝ้าเดียว (ทุก 5 วินาทีจะไม่ซ้อนกันจนแจ้งซ้ำหลายครั้ง)
    var t = H.arT = setInterval(function () { if (H.dashSig !== before) { clearInterval(t); done(true); } }, 500); setTimeout(function () { clearInterval(t); }, 30000);
  };
  // ขอ Dashboard ช่วงเดียวกันซ้ำระหว่างรอ = ใช้คำขอเดิม · ผลล่าสุดเก็บในมือถือ (hr_dash_v1) ให้เปิดหน้าแล้วขึ้นทันที (13/12/69)
  function dashReq(from, to, quiet) {
    var k = from + '|' + to; H.dInf = H.dInf || {};
    if (H.dInf[k]) return H.dInf[k];
    if (quiet) call.quiet = true;
    var pr = call('hrDashboard', state.token, from, to); call.quiet = false;
    pr = pr.then(function (r) {
      delete H.dInf[k];
      if (r && r.ok) { H.dcache = H.dcache || {}; H.dcache[k] = { r: r, at: Date.now() }; try { localStorage.setItem('hr_dash_v1', JSON.stringify({ k: k, r: r, at: Date.now() })); } catch (e) {} }
      return r;
    }, function (e) { delete H.dInf[k]; throw e; });
    return H.dInf[k] = pr;
  }
  function phoneDash(k) { try { var c = JSON.parse(localStorage.getItem('hr_dash_v1') || 'null'); return c && c.k === k && c.r && Date.now() - c.at < 86400000 ? c : null; } catch (e) { return null; } }
  function todayLocal() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dash(silent) {
    var t = H.data ? H.data.today : todayLocal(), q = H.q;
    if (silent === true && !H.dashSig) return;   // รอบแรกยังโหลดอยู่ — ไม่วาดหน้าใหม่ซ้อน
    if (silent === true && $('dOut') && H.dashSig) {   // เปลี่ยนเฉพาะเมื่อข้อมูลสรุปเปลี่ยนจริง · ไม่ขึ้น "กำลังสรุป…"
      var mine = H.dseq = (H.dseq || 0) + 1, k = q.from + '|' + q.to;
      dashReq(q.from, q.to, true).then(function (r) {
        if (mine !== H.dseq || state.page !== 'h_dash' || !r.ok) return;
        H.synced();
        var sig = k + JSON.stringify(r);
        if (sig !== H.dashSig) { H.dashSig = sig; drawDash(r); }
      }).catch(function () {});
      return;
    }
    if (!q.from) { q.from = t.slice(0, 8) + '01'; q.to = t; }
    var quick = [['เดือนนี้', t.slice(0, 8) + '01', t], ['เดือนก่อน', addDays(t.slice(0, 8) + '01', -1).slice(0, 8) + '01', addDays(t.slice(0, 8) + '01', -1)],
      ['3 เดือน', addDays(t, -89), t], ['ปีนี้', t.slice(0, 4) + '-01-01', t]];
    $('main').innerHTML = '<h3>ภาพรวม ฝ่ายบุคคล</h3><p class="lead">ข้อมูล ณ ' + dd(t) + (H.data ? ' · <a href="' + esc(H.data.sheetUrl) + '" target="_blank" rel="noopener">เปิด Google Sheet</a>' : '') + '</p>'   // คำขอลารออนุมัติอยู่หน้าการลาเท่านั้น (ผู้ใช้ขอ 21/11/69: ซ้ำซ้อน)
      + '<div class="pbar noprint"><div class="pchips" style="margin:0">' + quick.map(function (x) { return '<button class="chip' + (q.from === x[1] && q.to === x[2] ? ' on' : '') + '" data-q="' + x[1] + '|' + x[2] + '">' + x[0] + '</button>'; }).join('') + '</div>'
      + '<input type="date" id="dFrom" value="' + q.from + '"> – <input type="date" id="dTo" value="' + q.to + '"><button class="btn btn-sm btn-line" id="dPrint">' + icon('print', 16) + ' พิมพ์</button></div>'
      + '<div id="dOut"><div class="panel"><span class="spinner dark"></span> กำลังสรุป…</div></div>';
    on('[data-q]', 'click', function (el) { var p = el.getAttribute('data-q').split('|'); q.from = p[0]; q.to = p[1]; dash(); }, $('main'));
    ['dFrom', 'dTo'].forEach(function (id) { $(id).addEventListener('change', function () { if (v('dFrom') && v('dTo') && v('dFrom') <= v('dTo')) { q.from = v('dFrom'); q.to = v('dTo'); dash(); } }); });
    $('dPrint').addEventListener('click', function () { window.print(); });
    // เหมือนฝ่ายบัญชี (ผู้ใช้ขอ 27/11/69): ผลสรุปที่เคยโหลดในช่วงวันที่เดียวกัน (ไม่เกิน 5 นาที) ขึ้นทันที แล้วเช็คข้อมูลใหม่เงียบ ๆ เบื้องหลัง
    var key = q.from + '|' + q.to, hit = (H.dcache || {})[key];
    if (!(hit && Date.now() - hit.at < 300000)) hit = phoneDash(key);   // ผลล่าสุดในมือถือ (ไม่เกิน 1 วัน) — ขึ้นทันที แล้วเช็คข้อมูลใหม่เงียบ ๆ
    if (hit) { H.dashSig = key + JSON.stringify(hit.r); drawDash(hit.r); dash(true); return; }
    var my = H.dseq = (H.dseq || 0) + 1;
    dashReq(q.from, q.to).then(function (r) {
      if (my !== H.dseq || state.page !== 'h_dash') return;
      H.dashSig = r.ok ? key + JSON.stringify(r) : '';
      drawDash(r);
    }).catch(onServerError);
  }
  function drawDash(r) {
    $('dOut').innerHTML = r.ok ? H.dashHtml(r) : '<div class="panel">' + esc(r.error) + '</div>';
    on('[data-emp]', 'click', function (el) { var id = el.getAttribute('data-emp'); if (H.data) return profile(id); H.load().then(function () { profile(id); }).catch(onServerError); }, $('dOut'));
    on('.hpendl.click', 'click', function () { go('h_leave'); }, $('dOut'));
  }
  // ใช้ร่วมกับ Dashboard ผู้บริหาร (executive.js)
  H.dashHtml = function (r) {
    var h = r.head, L = r.leave, D = r.docs, Tn = r.training;
    var tile = function (val, label, color, sub) { return '<div class="kpi" style="--k:' + color + '"><b>' + val + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
    var box = function (title, rows, empty) { return '<div class="panel pbox"><h4>' + title + '</h4>' + (rows.length ? rows.join('') : '<div class="muted">' + empty + '</div>') + '</div>'; };
    var bar = function (label, n, max, color, right) { return '<div class="sbar"><span>' + esc(label) + '</span><i><em style="width:' + Math.max(2, Math.round(n / Math.max(1, max) * 100)) + '%;background:' + (color || 'var(--c)') + '"></em></i><b>' + (right != null ? right : n) + '</b></div>'; };
    var natTable = function (rows) {   // สัญชาติ × ชาย / หญิง (ผู้ใช้ขอ 19/11/69)
      var t = { m: 0, f: 0, u: 0, n: 0 }, anyU = rows.some(function (x) { return x.u; });
      rows.forEach(function (x) { t.m += x.m; t.f += x.f; t.u += x.u; t.n += x.n; });
      var tr = function (x, b) { return '<tr' + (b ? ' class="tot"' : x.job ? ' class="job"' : '') + '><td>' + esc(x.name) + '</td><td class="m">' + x.m + '</td><td class="f">' + x.f + '</td>' + (anyU ? '<td class="u">' + x.u + '</td>' : '') + '<td><b>' + x.n + '</b></td></tr>'; };
      return '<table class="hnat"><thead><tr><th>สัญชาติ</th><th class="m">ชาย</th><th class="f">หญิง</th>' + (anyU ? '<th class="u">ไม่ระบุเพศ</th>' : '') + '<th>รวม</th></tr></thead><tbody>'
        + rows.map(function (x) { return tr(x); }).join('') + tr({ name: 'รวมทั้งหมด', m: t.m, f: t.f, u: t.u, n: t.n }, true) + '</tbody></table>';
    };
    var bars = function (arr, color, unit) { var m = arr.length ? Math.max.apply(null, arr.map(function (x) { return x.n; })) : 1; return arr.map(function (x) { return bar(x.name, x.n, m, color, x.n + (unit || '')); }); };
    var html = '<div class="kpis">'
      + tile(h.active, 'พนักงานปัจจุบัน', '#2563eb', 'ต่างด้าว ' + h.foreign + ' · ทั้งหมดในทะเบียน ' + h.total)
      + (h.natSplit ? (function (n) {   // คนไทย / พม่า (รวมพนักงาน Job) — ผู้ใช้ขอ 19/11/69
        var sexTxt = function (g) { return '<span class="hsex">ชาย ' + g.m + ' · หญิง ' + g.f + (g.u ? ' · ไม่ระบุ ' + g.u : '') + '</span>'; };
        var sub2 = function (x) { return (x.m != null ? '<span class="hsex">ชาย ' + x.m + ' · หญิง ' + x.f + (x.u ? ' · ไม่ระบุ ' + x.u : '') + '</span>' : '') + 'พนักงาน ' + x.staff + (x.job ? ' + Job ' + x.job : ''); };
        return tile(n.thai.staff + n.thai.job, 'คนไทย', '#16a34a', sub2(n.thai)) + (n.mm.s && n.mm.job   // พม่า: แยกกล่องพนักงานประจำ กับ Job (ผู้ใช้ขอ 19/11/69)
          ? tile(n.mm.staff, 'พม่า · พนักงาน', '#b45309', sexTxt(n.mm.s) + 'พนักงานประจำ') + tile(n.mm.job, 'พม่า · Job', '#ea580c', sexTxt(n.mm.j) + 'พนักงาน Job')
          : tile(n.mm.staff + n.mm.job, 'พม่า (เมียนมา)', '#b45309', sub2(n.mm)))
          + (n.other.staff + n.other.job ? tile(n.other.staff + n.other.job, 'สัญชาติอื่น / ไม่ระบุ', '#64748b', sub2(n.other)) : '');
      })(h.natSplit) : '')
      + tile('+' + h.hires + ' / −' + h.exits, 'เข้าใหม่ / ลาออก (ช่วงนี้)', h.exits > h.hires ? '#dc2626' : '#16a34a', [h.hiresJob || h.exitsJob ? 'พนักงาน +' + (h.hires - (h.hiresJob || 0)) + ' / −' + (h.exits - (h.exitsJob || 0)) + ' · Job +' + (h.hiresJob || 0) + ' / −' + (h.exitsJob || 0) : '', h.turnover == null ? '' : 'อัตราลาออก ' + h.turnover + '%'].filter(String).join(' · '))
      + tile(L.absenteeism == null ? '–' : L.absenteeism + '%', 'อัตราการลา/ขาด', L.absenteeism > 3 ? '#dc2626' : L.absenteeism > 1.5 ? '#d97706' : '#16a34a', 'ป่วย + กิจ + ขาดงาน ต่อวันทำงาน')
      + tile(D.expired + ' / ' + D.soon, 'เอกสารหมดอายุ / ใกล้หมด', D.expired ? '#dc2626' : D.soon ? '#d97706' : '#16a34a', 'ใน ' + D.alertDays + ' วัน' + (D.noWorkPermit ? ' · ต่างด้าวไม่มี WP ' + D.noWorkPermit : ''))
      + tile(Tn.hours, 'ชั่วโมงอบรม (คน-ชม.)', '#7c3aed', Tn.sessions + ' หลักสูตร · ' + Tn.people + ' คน' + (Tn.coverage != null ? ' · ' + Tn.coverage + '% ของพนักงาน' : ''))
      + '</div>';
    html += '<div class="panel pbox sins"><h4>' + icon('chart', 18) + ' ข้อสังเกต</h4>' + r.insights.map(function (s) { return '<div class="sin ' + s.level + '">' + esc(s.text) + '</div>'; }).join('') + '</div>';
    var maxT = Math.max.apply(null, r.trend.map(function (m) { return Math.max(m.hires, m.exits); }).concat([1]));
    r.trend.forEach(function (m) { if (m.leaveHours != null && m.leaveDaysN == null) { m.leaveDaysN = m.leaveDays; m.leaveDays = m.leaveHours; } });   // แนวโน้ม: ชั่วโมงลา
    var maxLd = Math.max.apply(null, r.trend.map(function (m) { return m.leaveDays; }).concat([1]));
    html += '<div class="pgrid">'
      + box(icon('users', 18) + ' พนักงานแยกแผนก / อาคาร', bars(h.byGroup, '#2563eb', ' คน').concat(['<div class="xsep"></div>']).concat(bars(h.byBuilding, '#0891b2', ' คน')), 'ยังไม่มีข้อมูล')
      + (h.natGender ? box(icon('users', 18) + ' สัญชาติ แยกชาย / หญิง <small class="muted">(รวม Job)</small>', h.natGender.length ? [(window.DCH ? window.DCH.donut(h.natGender.map(function (x) { return { name: x.name, n: x.n, color: /ไทย/.test(x.name) ? '#16a34a' : /Job/.test(x.name) ? '#f59e0b' : /เมียนมา|พม่า/.test(x.name) ? '#f97316' : null }; }), { center: h.natGender.reduce(function (s2, x) { return s2 + x.n; }, 0), sub: 'คนทั้งหมด', unit: ' คน', title: 'สัดส่วนสัญชาติ' }) + '<div class="xsep" style="margin:14px 0 6px"></div>' : '') + natTable(h.natGender)] : [], 'ยังไม่มีข้อมูล')
        : box(icon('users', 18) + ' สัญชาติ / เพศ', bars(h.byNationality, '#7c3aed', ' คน').concat(['<div class="xsep"></div>']).concat(bars(h.byGender, '#db2777', ' คน')), 'ยังไม่มีข้อมูล'))
      + box(icon('cal', 18) + ' การลาแยกประเภท <small class="muted">(ช่วงนี้ · อนุมัติแล้ว)</small>', L.byType.filter(function (x) { return x.name !== 'มาสาย'; }).map(function (x) { var hv = function (y) { return y.name === 'มาสาย' ? y.times : (y.hours != null ? y.hours : y.days); }; return bar(x.name, hv(x), Math.max.apply(null, L.byType.map(hv).concat([1])), x.name === 'ขาดงาน' ? '#dc2626' : '#d97706', x.name === 'มาสาย' ? x.times + ' ครั้ง' + (x.minutes ? ' · ' + x.minutes + ' นาที' : '') : (x.dayN != null ? fhN(x.hours, x.dayN) : x.hours != null ? fhD(x.hours, L.stdHours) : x.days + ' วัน') + ' · ' + x.times + ' ครั้ง'); }).concat(L.pending && L.pending.all ? ['<div class="hpendl' + (state.dept && state.dept.module === 'hr' ? ' click' : '') + '" data-golv="1">⏳ รออนุมัติในช่วงนี้ <b>' + L.pending.n + ' ใบ</b>' + (L.pending.n ? ' · ' + fhN(L.pending.h, L.pending.d) : '') + ' — ยังไม่นับในตัวเลขด้านบน' + (L.pending.all !== L.pending.n ? '<br><small>รออนุมัติทั้งหมด ' + L.pending.all + ' ใบ (รวมวันอื่น)</small>' : '') + '</div>'] : []), 'ไม่มีการลาที่อนุมัติแล้วในช่วงนี้')
      // มาสาย (ต่อจากกล่องการลา — ผู้ใช้ขอ 30/11/69) แยกเป็นตารางของตัวเอง (ผู้ใช้ขอ 30/11/69)
      + (function (lt) {
        lt = lt || { times: 0, minutes: 0, people: 0, top: [] };
        var mx = Math.max.apply(null, lt.top.map(function (x) { return x.times; }).concat([1]));
        return box(icon('clock', 18) + ' การมาทำงานสาย <small class="muted">(ช่วงนี้ · เรียงตามจำนวนครั้ง)</small>',
          (lt.times ? ['<div class="hlsum"><div><b>' + lt.times + '</b><span>ครั้ง</span></div><div><b>' + lt.people + '</b><span>คน</span></div><div><b>' + lt.minutes + '</b><span>นาทีรวม</span></div></div>'] : [])
          .concat(lt.top.map(function (x) { return '<div class="li click" data-emp="' + esc(x.id) + '"><span>' + esc(x.name) + '</span><b class="hred">' + x.times + ' ครั้ง</b><small><i class="hlbar"><em style="width:' + Math.max(4, Math.round(x.times / mx * 100)) + '%"></em></i>รวม ' + x.minutes + ' นาที' + (x.times ? ' · เฉลี่ย ' + Math.round(x.minutes / x.times) + ' นาที/ครั้ง' : '') + '</small></div>'; })),
          'ไม่มีคนมาสายในช่วงนี้ 🎉');
      })(L.late)
      + box(icon('warn', 18) + ' ลา / ขาด มากที่สุด <small class="muted">(เรียงตามจำนวนครั้ง)</small>', L.top.filter(function (x) { return x.sick || x.personal || x.absent; }).map(function (x) {   // ตัวเลขที่มีการลา / ขาด / สาย เป็นตัวแดง (ผู้ใช้ขอ 19/11/69) · เรียงตามจำนวนครั้ง (23/11/69)
        var n = x.n || {};
        var rd = function (label, v, cnt) { return v ? '<b class="hred">' + label + ' ' + v + ' ชม.' + (cnt ? ' (' + cnt + ' ครั้ง)' : '') + '</b>' : label + ' 0'; };
        var tot = Math.round((x.sick + x.personal + x.absent) * 100) / 100;   // ชั่วโมง (20/11/69)
        var times = L.late ? x.times : ((n.sick || 0) + (n.personal || 0) + (n.absent || 0));   // ข้อมูลเก่า (ยังนับสายรวม) = นับใหม่เฉพาะลา / ขาด
        return '<div class="li click" data-emp="' + esc(x.id) + '"><span>' + esc(x.name) + '</span><b class="hred">' + times + ' ครั้ง</b><small>' + (tot ? 'รวม ' + (x.days != null ? fhN(tot, x.days) : fhD(tot, L.stdHours)) + ' · ' : '') + rd('ป่วย', x.sick, n.sick) + ' · ' + rd('กิจ', x.personal, n.personal) + ' · ' + rd('ขาด', x.absent, n.absent) + '</small></div>'; }), 'ไม่มีการลา / ขาดงานในช่วงนี้')

      + box(icon('idcard', 18) + ' เอกสารหมดอายุ / ใกล้หมดอายุ', D.expiring.map(function (x) { return '<div class="li click" data-emp="' + esc(x.empId) + '"><span>' + esc(x.name) + '</span><b class="' + (x.left < 0 ? 'neg' : 'warn') + '">' + (x.left < 0 ? 'หมดแล้ว ' + (-x.left) + ' วัน' : 'อีก ' + x.left + ' วัน') + '</b><small>' + esc(x.type) + (x.number ? ' ' + esc(x.number) : '') + ' · หมด ' + dd(x.expiryDate) + '</small></div>'; }), 'ไม่มีเอกสารที่หมดอายุใน ' + D.alertDays + ' วัน')
      + (window.DCH ? (function () {   // กราฟเส้นแบบใหม่ (21/11/69): จำนวนพนักงาน + วันลา / เข้า-ออก รายเดือน
        var T = r.trend, lab = T.map(function (m) { return ymShort(m.ym); }), last = T[T.length - 1] || {}, prev = T[T.length - 2] || {};
        var sumOf = function (k) { return T.reduce(function (s2, m) { return s2 + (Number(m[k]) || 0); }, 0); };
        return '<div class="panel pbox"><h4>' + icon('users', 18) + ' จำนวนพนักงาน 6 เดือน</h4>'
          + '<div class="dch-head"><b>' + (last.head || 0) + '</b><span>คน (สิ้นเดือนล่าสุด)</span>' + window.DCH.delta(last.head, prev.head, { pct: false, unit: ' คน', label: 'จากเดือนก่อน' }) + '</div>'
          + window.DCH.area({ labels: lab, series: [{ name: 'พนักงาน', color: '#7c3aed', values: T.map(function (m) { return m.head; }) }], unit: ' คน', height: 190, calloutLabel: function (i) { return ymLabel(T[i].ym); } })
          + '<div class="dch-stats"><div><b>' + sumOf('hires') + '</b><span>เข้าใหม่ (6 เดือน)' + (sumOf('hiresJob') ? ' · Job ' + sumOf('hiresJob') : '') + '</span></div><div><b>' + sumOf('exits') + '</b><span>ลาออก (6 เดือน)' + (sumOf('exitsJob') ? ' · Job ' + sumOf('exitsJob') : '') + '</span></div><div><b>' + (h.turnover == null ? '–' : h.turnover + '%') + '</b><span>อัตราลาออก (ช่วงที่เลือก)</span></div></div></div>'
          + '<div class="panel pbox"><h4>' + icon('cal', 18) + ' วันลา / เข้า-ออก รายเดือน <small class="muted">(อนุมัติแล้ว)</small></h4>'
          + '<div class="dch-head"><b>' + fmtD(last.leaveDaysN != null ? last.leaveDaysN : 0) + '</b><span>วันลา เดือนล่าสุด</span>' + window.DCH.delta(last.leaveDaysN, prev.leaveDaysN, { good: 'down', label: 'จากเดือนก่อน' }) + '</div>'
          + window.DCH.area({ labels: lab, series: [{ name: 'วันลา', color: '#f97316', values: T.map(function (m) { return m.leaveDaysN != null ? m.leaveDaysN : m.leaveDays; }) },
            { name: 'เข้าใหม่ (คน)', color: '#16a34a', fill: false, values: T.map(function (m) { return m.hires; }) }, { name: 'ลาออก (คน)', color: '#dc2626', fill: false, dash: true, values: T.map(function (m) { return m.exits; }) }],
            height: 190, calloutLabel: function (i) { return ymLabel(T[i].ym); }, fmt: function (v) { return fmtD(v); } }) + '</div>';
      })() : box(icon('chart', 18) + ' แนวโน้ม 6 เดือน', ['<div class="muted">โหลดกราฟไม่ได้</div>'], ''))
      + box(icon('users', 18) + ' อายุงาน / อายุตัว', (h.tenureKnown ? bars(h.tenure, '#16a34a', ' คน').concat(['<small class="muted">เฉลี่ย ' + h.avgTenure + ' ปี (' + h.tenureKnown + ' คนที่มีวันเริ่มงาน)</small>']) : ['<div class="muted">ยังไม่มีวันเริ่มงาน — ใส่ได้ในทะเบียนพนักงาน</div>'])
        .concat(['<div class="xsep"></div>']).concat(h.agesKnown ? bars(h.ages, '#0891b2', ' คน') : ['<div class="muted">ยังไม่มีวันเกิด</div>']), '')
      + box(icon('book', 18) + ' การอบรมล่าสุด', Tn.list.map(function (t) { return '<div class="li"><span>' + esc(t.title) + '</span><b>' + t.n + ' คน</b><small>' + dd(t.date) + ' · ' + t.hours + ' ชม.</small></div>'; }), 'ยังไม่มีการอบรมในช่วงนี้')
      // เข้าใหม่ + ลาออก รวมกัน เรียงตามวันที่ เก่า → ใหม่ (ผู้ใช้ขอ 8/12/69)
      + box(icon('users', 18) + ' เข้าใหม่ / ลาออก', h.hireList.map(function (x) { return { d: String(x.date || '').slice(0, 10), o: 0, h: '<div class="li"><span>' + esc(x.name) + (x.nickname ? ' (' + esc(x.nickname) + ')' : '') + jobTag(x) + '</span><b class="pos">เข้า ' + dd(x.date) + '</b><small>' + esc(x.position || '') + '</small></div>' }; })
        .concat(h.exitList.map(function (x) { return { d: String(x.date || '').slice(0, 10), o: 1, h: '<div class="li"><span>' + esc(x.name) + (x.nickname ? ' (' + esc(x.nickname) + ')' : '') + jobTag(x) + '</span><b class="neg">ออก ' + dd(x.date) + '</b><small>' + esc([x.position, x.reason].filter(String).join(' · ')) + '</small></div>' }; }))
        .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.o - b.o; }).map(function (x) { return x.h; }), 'ไม่มีคนเข้า-ออกในช่วงนี้')
      + (r.birthdays.length ? box('🎂 วันเกิดเดือนนี้', (function () { var td = String(r.today || ''), tm = MONTHS[(+td.slice(5, 7) || 1) - 1], tdd = +td.slice(8, 10); return r.birthdays.map(function (b) { var now = b.day === tdd; return '<div class="li' + (now ? ' hbdnow' : '') + '"><span>' + (now ? '<i class="hbdtag">🎉 วันเกิดวันนี้</i>' : '') + esc(b.name) + (b.nickname ? ' (' + esc(b.nickname) + ')' : '') + '</span><b>' + b.day + ' ' + tm + '</b></div>'; }); })(), '') : '')
      + '</div>';
    return html;
  };

  // ==================== ทะเบียนพนักงาน ====================
  // ==================== ทะเบียนพนักงาน Job (แยกจากทะเบียนพนักงาน — แท็บ "พนักงาน Job", HrJob.gs) ====================
  function jph(j, cls) {
    return j && j.photoThumb ? '<img class="' + (cls || 'hph') + '" src="' + j.photoThumb + '" alt="">'
      : '<span class="' + (cls || 'hph') + ' none">' + esc(String((j && (j.nickname || j.name)) || '?').slice(0, 1)) + '</span>';
  }
  function jobs() {
    if (!H.jobs) {
      $('main').innerHTML = '<h3>ทะเบียนพนักงาน Job</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
      call('hrJobs', state.token).then(function (r) { H.jobs = r; if (state.page === 'h_job') jobs(); }).catch(onServerError);
      return;
    }
    var q = H.q, all = H.jobs.jobs, act = all.filter(function (j) { return j.status !== 'ลาออก'; });
    q.jst = q.jst || 'active';
    var rows = all.filter(function (j) {
      if (q.jst === 'active' && j.status === 'ลาออก') return false;
      if (q.jst === 'out' && j.status !== 'ลาออก') return false;
      if (q.jb && j.building !== q.jb) return false;
      var s = String(q.jq || '').toLowerCase();
      return !s || [j.name, j.nickname, j.agent, j.phone].join(' ').toLowerCase().indexOf(s) >= 0;
    });
    var blds = uniq(list(H.jobs.buildings).concat(all.map(function (j) { return j.building; })));
    var groups = uniq(rows.map(function (j) { return j.building || '— ไม่ระบุอาคาร —'; })).sort(function (a, b) { var ia = blds.indexOf(a), ib = blds.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    $('main').innerHTML = '<h3>ทะเบียนพนักงาน Job</h3><p class="lead">แยกจากทะเบียนพนักงานประจำ · ทำงานอยู่ ' + act.length + ' คน'
      + (act.length ? ' (' + uniq(act.map(function (j) { return j.building; })).map(function (b) { return esc(b) + ' ' + act.filter(function (j) { return j.building === b; }).length; }).join(' · ') + ')' : '') + ' · แตะการ์ดเพื่อแก้ไข / เปลี่ยนรูป</p>'
      + '<div class="pchips">' + [['active', 'ทำงานอยู่'], ['out', 'ออกแล้ว'], ['all', 'ทั้งหมด']].map(function (c) { return '<button class="chip' + (q.jst === c[0] ? ' on' : '') + '" data-jst="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>'
      + '<div class="pbar"><div class="psearch">' + icon('search', 18) + '<input id="jq" type="search" placeholder="ค้นหา ชื่อ / ชื่อเล่น / ผู้ดูแล" value="' + esc(q.jq || '') + '"></div>'
      + '<select id="jB"><option value="">ทุกอาคาร</option>' + blds.map(function (b) { return '<option' + (b === q.jb ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select>'
      + '<button class="btn btn-sm btn-primary" id="jNew">' + icon('plus', 16) + ' เพิ่มพนักงาน Job</button></div>'
      + (groups.map(function (g) {
        var gr = rows.filter(function (j) { return (j.building || '— ไม่ระบุอาคาร —') === g; });
        return '<h4 class="hjb">' + esc(g) + ' <span>' + gr.length + ' คน</span></h4><div class="hgrid">' + gr.map(function (j) {
          return '<button class="hcard' + (j.status === 'ลาออก' ? ' off' : '') + '" data-job="' + j.id + '">' + jph(j) + '<div class="hinfo"><b>' + esc(j.name) + '</b>'
            + '<span>' + esc([j.nickname, j.gender, j.nationality, j.religion].filter(String).join(' · ')) + '</span>'
            + '<small>เริ่มงาน ' + (j.startDate ? thDate(j.startDate) + ' · ' + yrs(j.startDate) : '-') + '</small>'
            + '<small class="muted">' + esc(j.agent ? 'ผู้ดูแล: ' + j.agent : '') + (j.status === 'ลาออก' ? ' <b class="neg">ออกแล้ว' + (j.endDate ? ' ' + thDate(j.endDate) : '') + '</b>' : '') + '</small></div></button>';
        }).join('') + '</div>';
      }).join('') || '<div class="panel muted">ไม่พบรายชื่อ</div>');
    on('[data-jst]', 'click', function (el) { q.jst = el.getAttribute('data-jst'); jobs(); }, $('main'));
    $('jq').addEventListener('input', function () { q.jq = $('jq').value; clearTimeout(H.jt); H.jt = setTimeout(function () { jobs(); var e = $('jq'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); }, 250); });
    $('jB').addEventListener('change', function () { q.jb = $('jB').value; jobs(); });
    $('jNew').addEventListener('click', function () { jobModal(null); });
    on('[data-job]', 'click', function (el) { jobModal(all.filter(function (j) { return j.id === el.getAttribute('data-job'); })[0]); }, $('main'));
  }
  function jobModal(j) {
    var isNew = !j, all = H.jobs.jobs, thumb = null, removed = false;
    j = j || { status: 'ทำงานอยู่', startDate: H.jobs.today, nationality: 'เมียนมา' };
    var blds = uniq(list(H.jobs.buildings).concat(all.map(function (x) { return x.building; })).concat([j.building]));
    wide({
      icon: 'users', title: isNew ? 'เพิ่มพนักงาน Job' : j.name, sub: 'ทะเบียนพนักงาน Job',
      body: '<div class="hnewph"><span id="jPrev">' + jph(j) + '</span><button type="button" class="btn btn-sm btn-line" data-jp="cam">' + icon('camera', 16) + ' ถ่ายรูป</button>'
        + '<button type="button" class="btn btn-sm btn-line" data-jp="lib">' + icon('clip', 16) + ' เลือกรูป</button>'
        + (j.photoThumb ? '<button type="button" class="link-btn danger" id="jRmPh">ลบรูป</button>' : '') + '</div>'
        + '<div class="pform">' + F('jName', 'ชื่อ *', j.name) + F('jNick', 'ชื่อเล่น', j.nickname)
        + S('jBld', 'อาคาร', opts(blds, '— ไม่ระบุ —'), j.building) + F('jStart', 'วันเริ่มงาน', j.startDate, 'date')
        + S('jSex', 'เพศ', opts(['ชาย', 'หญิง'], '— ไม่ระบุ —'), j.gender) + F('jNat', 'สัญชาติ', j.nationality, 'text', ' list="hNatJ"') + '<datalist id="hNatJ"><option value="เมียนมา"><option value="ไทย"><option value="กัมพูชา"><option value="ลาว"></datalist>'
        + F('jRel', 'ศาสนา', j.religion, 'text', ' list="jRelL"') + '<datalist id="jRelL"><option value="พุทธ"><option value="อิสลาม"><option value="คริสต์"></datalist>'
        + F('jAgent', 'ผู้แนะนำ / ผู้ดูแล', j.agent, 'text', ' list="jAgL"') + '<datalist id="jAgL">' + uniq(all.map(function (x) { return x.agent; })).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'
        + F('jPhone', 'เบอร์โทร', j.phone, 'tel') + S('jSt', 'สถานะ', opts(['ทำงานอยู่', 'ลาออก']), j.status || 'ทำงานอยู่')
        + F('jEnd', 'วันที่ออก (ถ้าออกแล้ว)', j.endDate, 'date') + T('jNote', 'หมายเหตุ', j.note) + '</div>',
      foot: isNew ? '' : '<div class="pfoot"><button type="button" class="link-btn danger" id="jDel">' + icon('trash', 16) + ' ลบรายชื่อ (ใช้กรณีบันทึกผิด)</button></div>',
      ok: 'บันทึก',
      onOpen: function () {
        $('jSt').addEventListener('change', function () { if ($('jSt').value === 'ลาออก' && !v('jEnd')) $('jEnd').value = H.jobs.today; });
        on('[data-jp]', 'click', function (el) {
          pick(function (f) {
            if (!f[0]) return;
            loadImg(f[0]).then(function (x) { thumb = canvasOf(x.im, 240, 300, true).toDataURL('image/jpeg', 0.75); URL.revokeObjectURL(x.u); removed = false; $('jPrev').innerHTML = '<img class="hph" src="' + thumb + '" alt="">'; })
              .catch(function () { toast('เปิดรูปไม่ได้'); });
          }, el.getAttribute('data-jp') === 'cam');
        }, $('mBody'));
        if ($('jRmPh')) $('jRmPh').addEventListener('click', function () { thumb = null; removed = true; $('jPrev').innerHTML = jph(null); });
        if (!isNew) $('jDel').addEventListener('click', function () {
          ask({ title: 'ลบ ' + j.name + ' ออกจากทะเบียน Job?', text: 'ถ้าออกจากงาน ให้เปลี่ยนสถานะเป็น "ลาออก" แทน จะได้เก็บประวัติไว้', ok: 'ลบ', tone: 'danger' }).then(function (y) {
            if (!y) return;
            call('hrDeleteJob', state.token, j.id).then(function (r) {
              if (!r.ok) return toast(r.error);
              H.jobs.jobs = all.filter(function (x) { return x.id !== j.id; }); closeModal(); toast('ลบแล้ว'); jobs();
            }).catch(onServerError);
          });
        });
      },
      submit: function () {
        var rec = { id: j.id || '', name: v('jName'), nickname: v('jNick'), building: v('jBld'), startDate: v('jStart'), nationality: v('jNat'), gender: v('jSex'), religion: v('jRel'), agent: v('jAgent'),
          phone: v('jPhone'), status: v('jSt'), endDate: v('jEnd'), note: v('jNote'), photoThumb: thumb || '', removePhoto: removed };
        if (!rec.name) return Promise.resolve('ระบุชื่อ');
        return call('hrSaveJob', state.token, rec).then(function (r) {
          if (!r.ok) return r.error;
          var i = all.map(function (x) { return x.id; }).indexOf(r.job.id);
          if (i >= 0) all[i] = r.job; else all.push(r.job);
          closeModal(); toast('บันทึกแล้ว'); jobs();
        });
      }
    });
  }
  function emps() {
    H.view = 'h_emp';
    var q = H.q, all = H.data.emps;
    q.est = q.est || 'active';
    var rows = all.filter(function (e) {
      if (q.est === 'active' && e.status === 'ลาออก') return false;
      if (q.est === 'out' && e.status !== 'ลาออก') return false;
      if (q.eg && e.group !== q.eg) return false;
      if (q.eb && e.building !== q.eb) return false;
      if (q.en && e.nationality !== q.en) return false;
      var s = String(q.eq || '').toLowerCase();
      return !s || [e.code, e.fullName, e.nickname, e.position, e.phone].join(' ').toLowerCase().indexOf(s) >= 0;
    });
    var sel = function (id, label, vals, cur) { return '<select id="' + id + '"><option value="">' + label + '</option>' + vals.map(function (x) { return '<option' + (x === cur ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>'; };
    $('main').innerHTML = '<h3>ทะเบียนพนักงาน</h3><p class="lead">แตะการ์ดเพื่อดูประวัติ / แก้ไข / เปลี่ยนรูป · ทั้งหมด ' + all.length + ' คน · ทำงานอยู่ ' + active().length + ' คน</p>'
      + '<div class="pchips">' + [['active', 'ทำงานอยู่'], ['out', 'ลาออกแล้ว'], ['all', 'ทั้งหมด']].map(function (c) { return '<button class="chip' + (q.est === c[0] ? ' on' : '') + '" data-est="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>'
      + '<div class="pbar"><div class="psearch">' + icon('search', 18) + '<input id="eq" type="search" placeholder="ค้นหา ชื่อ / ชื่อเล่น / รหัส / ตำแหน่ง" value="' + esc(q.eq || '') + '"></div>'
      + sel('eG', 'ทุกแผนก', uniq(all.map(function (e) { return e.group; })), q.eg) + sel('eB', 'ทุกอาคาร', uniq(all.map(function (e) { return e.building; })), q.eb)
      + sel('eN', 'ทุกสัญชาติ', uniq(all.map(function (e) { return e.nationality; })), q.en)
      + '<button class="btn btn-sm btn-primary" id="eNew">' + icon('plus', 16) + ' เพิ่มพนักงาน</button></div>'
      + '<div class="hgrid">' + (rows.map(function (e) {
        return '<button class="hcard' + (e.status === 'ลาออก' ? ' off' : '') + '" data-emp="' + e.id + '">' + photo(e) + '<div class="hinfo"><b>' + esc(e.fullName) + '</b>'
          + '<span>' + esc([e.nickname, e.code].filter(String).join(' · ')) + '</span><small>' + esc(e.position || '-') + '</small>' + (e.startDate ? '<small class="htenure">อายุงาน ' + esc(tenure(e)) + '</small>' : '')
          + '<small class="muted">' + esc([e.group, e.building, e.nationality].filter(String).join(' · ')) + (e.status !== 'ทำงาน' ? ' · <b class="' + (e.status === 'ลาออก' ? 'neg' : 'warn') + '">' + esc(e.status) + '</b>' : '') + '</small></div></button>';
      }).join('') || '<div class="panel muted">ไม่พบพนักงาน</div>') + '</div>';
    on('[data-est]', 'click', function (el) { q.est = el.getAttribute('data-est'); emps(); }, $('main'));
    $('eq').addEventListener('input', function () { q.eq = $('eq').value; clearTimeout(H.et); H.et = setTimeout(function () { emps(); var e = $('eq'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); }, 250); });
    $('eG').addEventListener('change', function () { q.eg = $('eG').value; emps(); });
    $('eB').addEventListener('change', function () { q.eb = $('eB').value; emps(); });
    $('eN').addEventListener('change', function () { q.en = $('eN').value; emps(); });
    $('eNew').addEventListener('click', function () { empModal(null); });
    on('[data-emp]', 'click', function (el) { profile(el.getAttribute('data-emp')); }, $('main'));
  }
  // ประวัติรายบุคคล (หน้าเต็ม)
  function profile(id, keep) {
    var e = emp(id); if (!e) return;
    H.view = 'p:' + id;
    if (state.page !== 'h_emp') { state.page = 'h_emp'; renderNav(); }
    var y = H.data.today.slice(0, 4), quotas = H.data.settings.quotaMap || {};
    var lv = H.data.leaves.filter(function (l) { return l.empId === id; }).sort(function (a, b) { return String(b.dateFrom).localeCompare(String(a.dateFrom)); });
    var used = {}; lv.filter(function (l) { return l.dateFrom.slice(0, 4) === y && l.status !== 'ไม่อนุมัติ'; }).forEach(function (l) { used[l.type] = r2((used[l.type] || 0) + (l.type === 'late' ? 1 : hrsOf(l))); });
    var dc = H.data.docs.filter(function (d) { return d.empId === id; }).sort(function (a, b) { return String(a.expiryDate || '9').localeCompare(String(b.expiryDate || '9')); });
    var tr = H.data.trainings.filter(function (t) { return t.attendees.indexOf(id) >= 0; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var ds = H.data.disc.filter(function (x) { return x.empId === id; });
    var row = function (k, val) { return val ? '<div class="hkv"><span>' + k + '</span><b>' + esc(val) + '</b></div>' : ''; };
    $('main').innerHTML = '<div class="swalk-h"><button class="btn btn-sm btn-line" id="pBack">' + icon('back', 16) + ' ทะเบียนพนักงาน</button><div><h3 style="margin:0">' + esc(e.fullName) + '</h3><span class="muted">' + esc([e.nickname, e.code, e.position].filter(String).join(' · ')) + '</span></div>'
      + '<button class="btn btn-sm btn-line" id="pCard">' + icon('print', 16) + ' บัตรบันทึกการลา</button><button class="btn btn-sm btn-line" id="pPrint">' + icon('print', 16) + ' พิมพ์ประวัติ</button><button class="btn btn-sm btn-primary" id="pEdit">' + icon('edit', 16) + ' แก้ไข</button></div>'
      + '<div class="hprof panel"><div class="hprof-ph">' + photo(e, 'hbig') + '<button type="button" class="btn btn-sm btn-line" data-ph="cam">' + icon('camera', 16) + ' ถ่ายรูป</button><button type="button" class="btn btn-sm btn-line" data-ph="lib">' + icon('clip', 16) + ' เลือกรูป</button></div>'
      + '<div class="hkvs">' + row('สถานะ', e.status + (e.status === 'ลาออก' && e.endDate ? ' (' + thDate(e.endDate) + ')' : '')) + row('ชื่ออีกภาษา', e.nameAlt) + row('รหัสพนักงาน', e.code) + row('ตำแหน่ง', e.position) + row('แผนก', e.group) + row('อาคาร', e.building)
      + row('ประเภทการจ้าง', e.empType) + row('วันเริ่มงาน', e.startDate ? thDate(e.startDate) : '') + row('อายุงาน', tenure(e)) + row('เพศ', e.gender) + row('สัญชาติ', e.nationality) + row('ศาสนา', e.religion)
      + row('วันเกิด', e.birthDate ? thDate(e.birthDate) : '') + row('อายุ', ageOf(e.birthDate)) + row('เลขบัตร / พาสปอร์ต', e.idNo) + row('เบอร์โทร', e.phone) + row('วุฒิการศึกษา', e.education)
      + row('ที่อยู่ตามทะเบียนบ้าน', e.addrReg) + row('ที่อยู่ปัจจุบัน', e.addrNow) + row('ผู้ติดต่อฉุกเฉิน', [e.emergencyName, e.emergencyPhone].filter(String).join(' · ')) + row('เหตุผลที่ออก', e.endReason) + row('หมายเหตุ', e.note)
      + '</div></div>'
      + '<div class="pgrid">'
      + '<div class="panel pbox"><h4>' + icon('cal', 18) + ' วันลาปี ' + (+y + 543) + ' <button class="btn btn-sm btn-line" style="margin-left:auto" data-new="leave">' + icon('plus', 14) + ' บันทึกการลา</button></h4><div class="hquota">'
        + ['sick', 'personal', 'vacation'].concat(['maternity', 'paternity'].filter(function (k) { return used[k] || (k === 'maternity' ? e.gender !== 'ชาย' : e.gender !== 'หญิง') && e.gender; })).concat(['absent', 'late']).map(function (k) {
          var u = used[k] || 0, qq = quotaOf(e, k, y);
          return '<div><span>' + LT[k] + '</span><b class="' + (qq != null && u > qq ? 'neg' : '') + '">' + r2(u) + (qq != null ? '/' + r2(qq) : '') + '</b><small>' + (k === 'late' ? 'ครั้ง' : 'ชม.') + '</small>'
            + (qq != null ? '<em class="' + (qq - u < 0 ? 'neg' : '') + '">' + (qq - u < 0 ? 'เกิน ' + fh(u - qq) : 'เหลือ ' + fh(qq - u)) + '</em>' : '') + (k === 'vacation' && qq === 0 && e.startDate ? '<em>ยังไม่ครบ 1 ปี</em>' : '') + (k === 'vacation' && qq ? '<small class="hvacn" title="ใช้ไม่หมดตัดทิ้งสิ้นปี">' + vacNote(e, y) + '</small>' : '') + '</div>';
        }).join('') + '</div>'
        + lv.slice(0, 12).map(function (l) { return '<div class="li click" data-lv="' + l.id + '"><span>' + LT[l.type] + (l.reason ? ' · ' + esc(l.reason) : '') + '</span><b>' + lvLen(l) + '</b><small>' + dd(l.dateFrom) + (l.dateTo && l.dateTo !== l.dateFrom ? ' – ' + dd(l.dateTo) : '') + '</small>' + stTag(l) + '</div>'; }).join('') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('idcard', 18) + ' เอกสาร <button class="btn btn-sm btn-line" style="margin-left:auto" data-new="doc">' + icon('plus', 14) + ' เพิ่มเอกสาร</button></h4>'
        + (dc.map(function (d) { var left = d.expiryDate ? days(H.data.today, d.expiryDate) : null; return '<div class="li click" data-dc="' + d.id + '"><span>' + esc(DT[d.type] || d.type) + (d.number ? ' · ' + esc(d.number) : '') + '</span><b class="' + (left != null && left < 0 ? 'neg' : left != null && left <= Number(H.data.settings.alertDays || 60) ? 'warn' : '') + '">' + (d.expiryDate ? 'หมด ' + dd(d.expiryDate) : '-') + '</b><small>' + (left != null ? (left < 0 ? 'หมดอายุแล้ว ' + (-left) + ' วัน' : 'เหลือ ' + left + ' วัน') : '') + (d.files.length ? ' · ไฟล์ ' + d.files.length : '') + '</small></div>'; }).join('') || '<div class="muted">ยังไม่มีเอกสาร</div>') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('book', 18) + ' การอบรม (' + tr.length + ' หลักสูตร · ' + tr.reduce(function (s, t) { return s + (Number(t.hours) || 0); }, 0) + ' ชม.)</h4>'
        + (tr.map(function (t) { return '<div class="li"><span>' + esc(t.title) + '</span><b>' + t.hours + ' ชม.</b><small>' + dd(t.date) + (t.trainer ? ' · ' + esc(t.trainer) : '') + '</small></div>'; }).join('') || '<div class="muted">ยังไม่มีประวัติอบรม</div>') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('gavel', 18) + ' วินัย / ใบเตือน <button class="btn btn-sm btn-line" style="margin-left:auto" data-new="disc">' + icon('plus', 14) + ' บันทึก</button></h4>'
        + (ds.map(function (x) { return '<div class="li click" data-ds="' + x.id + '"><span>' + esc(DL[x.level]) + '</span><b>' + dd(x.date) + '</b><small>' + esc(x.reason) + '</small></div>'; }).join('') || '<div class="muted">ไม่มี</div>') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('clip', 18) + ' ไฟล์แนบของพนักงาน</h4><div class="hfiles">' + (fileLinks(e.files, 'emp', e.id) || '<span class="muted">ยังไม่มีไฟล์ (เช่น ใบสมัคร สำเนาบัตร สัญญาจ้าง)</span>') + '</div><div class="pfoot">' + attachBtns('emp') + '</div></div>'
      + '</div>';
    $('pBack').addEventListener('click', function () { emps(); });
    $('pEdit').addEventListener('click', function () { empModal(e); });
    $('pPrint').addEventListener('click', function () { H.q.rep = 'profile'; H.q.rEmp = id; go('h_rep'); });
    $('pCard').addEventListener('click', function () { H.q.rep = 'card'; H.q.rEmp = id; H.q.rY = y; go('h_rep'); });
    on('[data-ph]', 'click', function (el) {
      pick(function (files) { if (!files[0]) return; toast('กำลังอัปโหลดรูป…'); uploadPhoto(id, files[0]).then(function () { toast('เปลี่ยนรูปแล้ว'); again(id); }).catch(function (err) { toast(err.message); }); }, el.getAttribute('data-ph') === 'cam');
    }, $('main'));
    on('[data-new]', 'click', function (el) { var k = el.getAttribute('data-new'); ({ leave: leaveModal, doc: docModal, disc: discModal })[k](null, id); }, $('main'));
    on('[data-lv]', 'click', function (el) { leaveModal(H.data.leaves.filter(function (x) { return x.id === el.getAttribute('data-lv'); })[0]); }, $('main'));
    on('[data-dc]', 'click', function (el) { docModal(H.data.docs.filter(function (x) { return x.id === el.getAttribute('data-dc'); })[0]); }, $('main'));
    on('[data-ds]', 'click', function (el) { discModal(H.data.disc.filter(function (x) { return x.id === el.getAttribute('data-ds'); })[0]); }, $('main'));
    on('[data-att]', 'click', function (el) { pick(function (files) { uploadFiles('emp', id, files).then(function (r) { reload(r.fails ? 'อัปโหลดไม่สำเร็จ ' + r.fails + ' ไฟล์' : 'แนบไฟล์แล้ว'); }); }, el.getAttribute('data-src') === 'cam', 'image/*,application/pdf'); }, $('main'));
    on('[data-rmf]', 'click', function (el) { removeFile(el, function () { again(id); }); }, $('main'));
    if (!keep) window.scrollTo(0, 0);
  }
  function removeFile(el, after) {
    ask('ลบไฟล์นี้?').then(function (ok) {
      if (!ok) return;
      call('hrRemoveFile', state.token, el.getAttribute('data-k'), el.getAttribute('data-o'), el.getAttribute('data-rmf')).then(function (r) {
        if (!r.ok) return toast(r.error);
        reload('ลบไฟล์แล้ว').then(after);
      }).catch(onServerError);
    });
  }
  function empModal(e) {
    var isNew = !e, s = H.data.settings;
    e = e || { status: 'ทำงาน', nationality: 'ไทย', startDate: H.data.today };
    var pend = null;
    wide({
      icon: 'HR', title: isNew ? 'เพิ่มพนักงาน' : 'แก้ไขข้อมูล ' + e.fullName, sub: 'ทะเบียนประวัติพนักงาน',
      body: (isNew ? '<div class="hnewph"><span id="npPrev">' + photo(null) + '</span><button type="button" class="btn btn-sm btn-line" data-np="cam">' + icon('camera', 16) + ' ถ่ายรูป</button><button type="button" class="btn btn-sm btn-line" data-np="lib">' + icon('clip', 16) + ' เลือกรูป</button></div>' : '')
        + '<div class="pform">' + F('mName', 'ชื่อ-นามสกุล * (มีคำนำหน้า เช่น นาย / นางสาว / MISS.)', e.fullName) + F('mAlt', 'ชื่อ-นามสกุล อีกภาษา (อังกฤษ หรือ ไทย)', e.nameAlt) + F('mNick', 'ชื่อเล่น', e.nickname)
        + F('mCode', 'รหัสพนักงาน', e.code) + S('mStatus', 'สถานะ', STATUS.map(function (x) { return [x, x]; }), e.status)
        + F('mPos', 'ตำแหน่ง', e.position, 'text', ' list="hPos"') + '<datalist id="hPos">' + uniq(H.data.emps.map(function (x) { return x.position; })).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'
        + S('mGroup', 'แผนก', opts(uniq(list(s.groups).concat([e.group])), '— ไม่ระบุ —'), e.group) + S('mBld', 'อาคาร', opts(uniq(list(s.buildings).concat([e.building])), '— ไม่ระบุ —'), e.building)
        + S('mType', 'ประเภทการจ้าง', opts(uniq(['รายเดือน', 'รายวัน', 'สัญญาจ้าง', 'พาร์ทไทม์', e.empType]), '— ไม่ระบุ —'), e.empType)
        + F('mStart', 'วันเริ่มงาน', e.startDate, 'date') + F('mEnd', 'วันที่ออก (ถ้าลาออก)', e.endDate, 'date')
        + F('mVac', 'วันลาพักร้อนตั้งต้น (วัน/ปี · ปีที่ครบ 1 ปี) · คิดเป็น ' + stdH() + ' ชม./วัน · ว่าง = ค่าเริ่มต้น' + (s.quotaDays && s.quotaDays.vacation != null ? ' ' + s.quotaDays.vacation + ' วัน' : ''), vacDaysOf(e) == null ? '' : vacDaysOf(e), 'number', ' min="0" max="60" step="0.5"')
        + S('mGender', 'เพศ', opts(['หญิง', 'ชาย'], '— ไม่ระบุ —'), e.gender) + F('mNat', 'สัญชาติ', e.nationality, 'text', ' list="hNat"') + '<datalist id="hNat"><option value="ไทย"><option value="เมียนมา"><option value="กัมพูชา"><option value="ลาว"></datalist>'
        + F('mRel', 'ศาสนา', e.religion) + F('mBirth', 'วันเกิด', e.birthDate, 'date') + F('mIdNo', 'เลขบัตรประชาชน / พาสปอร์ต', e.idNo) + F('mPhone', 'เบอร์โทร', e.phone, 'tel')
        + F('mEdu', 'วุฒิการศึกษา', e.education) + F('mEmName', 'ผู้ติดต่อฉุกเฉิน', e.emergencyName) + F('mEmPhone', 'เบอร์ผู้ติดต่อฉุกเฉิน', e.emergencyPhone, 'tel')
        + T('mAddr1', 'ที่อยู่ตามทะเบียนบ้าน', e.addrReg) + T('mAddr2', 'ที่อยู่ปัจจุบัน', e.addrNow) + T('mEndR', 'เหตุผลที่ออก', e.endReason) + T('mNote', 'หมายเหตุ', e.note) + '</div>',
      foot: isNew ? '' : '<div class="pfoot"><button type="button" class="link-btn danger" id="mDel">' + icon('trash', 16) + ' ลบพนักงาน (ใช้กรณีบันทึกผิด)</button></div>',
      ok: 'บันทึก',
      onOpen: function () {
        $('mStatus').addEventListener('change', function () { if ($('mStatus').value === 'ลาออก' && !v('mEnd')) $('mEnd').value = H.data.today; });
        on('[data-np]', 'click', function (el) { pick(function (f) { if (!f[0]) return; pend = f[0]; loadImg(f[0]).then(function (x) { $('npPrev').innerHTML = '<img class="hph" src="' + canvasOf(x.im, 240, 300, true).toDataURL('image/jpeg', 0.7) + '">'; URL.revokeObjectURL(x.u); }); }, el.getAttribute('data-np') === 'cam'); }, $('mBody'));
        if (!isNew) $('mDel').addEventListener('click', function () { confirmBox('ลบ ' + e.fullName + ' ออกจากทะเบียน? (ถ้าพนักงานลาออก ให้เปลี่ยนสถานะเป็น "ลาออก" แทน)', function () { return call('hrDeleteEmp', state.token, e.id).then(function (r) { if (!r.ok) return r.error; closeModal(); H.q.est = 'active'; reload('ลบแล้ว'); }); }); });
      },
      check: function () { return v('mName') ? '' : 'ระบุชื่อ-นามสกุล'; },
      submit: function () {
        var rec = { id: e.id || '', fullName: v('mName'), nameAlt: v('mAlt'), nickname: v('mNick'), code: v('mCode'), status: v('mStatus'), position: v('mPos'), group: v('mGroup'), building: v('mBld'), empType: v('mType'),
          startDate: v('mStart'), endDate: v('mEnd'), vacDays: v('mVac'), gender: v('mGender'), nationality: v('mNat'), religion: v('mRel'), birthDate: v('mBirth'), idNo: v('mIdNo'), phone: v('mPhone'),
          education: v('mEdu'), emergencyName: v('mEmName'), emergencyPhone: v('mEmPhone'), addrReg: v('mAddr1'), addrNow: v('mAddr2'), endReason: v('mEndR'), note: v('mNote') };
        return call('hrSaveEmp', state.token, rec).then(function (r) {
          if (!r.ok) return r.error;
          var id = r.emp.id;
          return (pend ? uploadPhoto(id, pend).catch(function () { toast('อัปโหลดรูปไม่สำเร็จ'); }) : Promise.resolve()).then(function () {
            var from = H.view; closeModal(); return reload('บันทึกแล้ว').then(function () { if (from === 'p:' + id ? H.view === from && state.page === 'h_emp' : isNew && from === 'h_emp' && H.view === 'h_emp' && state.page === 'h_emp') profile(id, from === 'p:' + id); });
          });
        });
      }
    });
  }

  // ==================== การลา ====================
  // หน้าการลา: แยกหมวด การลา / ขาดงาน / มาสาย + เรียงตามวันที่ + ตารางสรุปเดือนท้ายหน้า (ผู้ใช้ขอ 30/11/69)
  var LCAT = [['leave', '📅 การลา', '#2563eb'], ['absent', '✕ ขาดงาน', '#dc2626'], ['late', '⏰ มาสาย', '#ea580c']];
  function lcat(l) { return l.type === 'late' ? 'late' : l.type === 'absent' ? 'absent' : 'leave'; }
  // แถวรายการแบบตาราง (ผู้ใช้ขอ 30/11/69: การ์ด 2 คอลัมน์ + ป้าย "อนุมัติแล้ว" บนขาดงาน / มาสาย ดูสับสน)
  // วันที่ | พนักงาน | ประเภท | จำนวน | สถานะ — ขาดงาน / มาสายไม่ใช่คำขอ → ไม่มีป้ายอนุมัติ แต่บอกว่าใครบันทึก
  var MSHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function dBlock(l) {
    var f = String(l.dateFrom), t = String(l.dateTo || l.dateFrom), mo = MSHORT[+f.slice(5, 7) - 1] + ' ' + String(+f.slice(0, 4) + 543).slice(2);
    return '<div class="hld"><b>' + (+f.slice(8, 10)) + '</b><span>' + mo + '</span>' + (t !== f ? '<small>ถึง ' + (+t.slice(8, 10)) + ' ' + MSHORT[+t.slice(5, 7) - 1] + '</small>' : '') + '</div>';
  }
  function srcTag2(l) {
    var sc = /สแกน/.test(String(l.source || '') + String(l.approver || '')) && !/HR/.test(String(l.approver || ''));
    return '<span class="hsrc">' + (sc ? '🖐 บันทึกจากการสแกน' : '✎ HR บันทึก') + '</span>';
  }
  function lvRow(l) {
    var e = emp(l.empId) || { fullName: '(ไม่พบพนักงาน)' }, c = lcat(l), req = c === 'leave';
    var sub = c === 'late' ? 'สแกนเข้างานช้ากว่าเวลา' : c === 'absent' ? (l.reason || 'ไม่มาทำงาน') : [l.reason, l.filledBy ? byShort(l.filledBy) : l.supervisor ? 'หัวหน้างาน ' + String(l.supervisor).replace(/\s*\(.*\)\s*$/, '') : ''].filter(String).join(' · ');
    return '<button class="hlr c-' + c + '" data-lv="' + l.id + '">' + dBlock(l)
      + '<div class="hlp">' + photo(e, 'hph sm') + '<div><b>' + esc(e.fullName) + (e.nickname ? ' <span class="hnk">(' + esc(e.nickname) + ')</span>' : '') + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + (req ? attTag(l) : '') + '</div></div>'
      + '<div class="hlm"><div class="hlt"><span class="htype ' + l.type + '">' + LT[l.type] + '</span></div>'
      + '<div class="hla">' + (c === 'late' ? 'สาย <b>' + (Number(l.minutes) || 0) + '</b> นาที' : '<b>' + esc(lvLen(l)) + '</b>') + '</div></div>'
      + '<div class="hls">' + (req ? stTag(l) : srcTag2(l)) + '</div></button>';
  }
  function leaves() {
    var q = H.q, t = H.data.today;
    if (!q.lm) q.lm = t.slice(0, 7);
    q.lc = q.lc || 'all'; q.ls = q.ls || 'asc'; if (q.lt === 'late' || q.lt === 'absent') q.lt = '';
    var inMonth = H.data.leaves.filter(function (l) { return (!q.lm || l.dateFrom.slice(0, 7) === q.lm || String(l.dateTo).slice(0, 7) === q.lm) && (!q.lt || l.type === q.lt || lcat(l) !== 'leave'); });
    var cnt = { leave: 0, absent: 0, late: 0 }; inMonth.forEach(function (l) { cnt[lcat(l)]++; });
    var rows = inMonth.filter(function (l) { return q.lc === 'all' || lcat(l) === q.lc; }).sort(function (a, b) {
      var c = String(a.dateFrom).localeCompare(String(b.dateFrom)); if (q.ls === 'desc') c = -c;
      return c || String((emp(a.empId) || {}).fullName || '').localeCompare(String((emp(b.empId) || {}).fullName || ''), 'th');
    });
    var y = q.lm.slice(0, 4), sum = {};
    H.data.leaves.filter(function (l) { return l.dateFrom.slice(0, 4) === y && l.status !== 'ไม่อนุมัติ'; }).forEach(function (l) { sum[l.empId] = sum[l.empId] || {}; sum[l.empId][l.type] = r2((sum[l.empId][l.type] || 0) + (l.type === 'late' ? 1 : hrsOf(l))); });
    var over = Object.keys(sum).filter(function (id) { return ['sick', 'personal', 'vacation'].some(function (k) { var qq = quotaOf(emp(id) || {}, k, y); return qq != null && (sum[id][k] || 0) > qq; }); });
    q.lview = q.lview || 'list';
    if (q.lview === 'bal') return leaveBalances(y);
    var mt = window.HRXLS && HRXLS.monthHtml ? HRXLS.monthHtml(q.lm, q.lall) : null;
    var sections = LCAT.filter(function (c) { return q.lc === 'all' || q.lc === c[0]; }).map(function (c) {
      var list = rows.filter(function (l) { return lcat(l) === c[0]; });
      if (!list.length && q.lc === 'all') return '';
      // หัวหมวดอยู่ในกล่องเดียวกับตาราง: ปุ่มสีของหมวด (ยาวอย่างน้อย 1 นิ้ว) + จำนวน + คำอธิบายสั้นด้านขวา (ผู้ใช้เลือกแบบ A 30/11/69)
      var hint = c[0] === 'late' ? 'บันทึกอัตโนมัติจากการสแกน · ไม่ต้องอนุมัติ' : c[0] === 'absent' ? 'ไม่ใช่ใบลา · ไม่ต้องอนุมัติ' : 'คำขอลาจากพนักงาน / HR';
      return '<div class="hlsec" style="--sc:' + c[2] + '"><div class="hlist"><div class="hlsh"><h4 class="hlsb">' + c[1] + ' <span>' + list.length + '</span></h4><span class="hlshint">' + hint + '</span></div>'
        + (list.length ? '<div class="hlr hlh" aria-hidden="true"><span>วันที่</span><span>พนักงาน</span><span>ประเภท</span><span>' + (c[0] === 'late' ? 'สาย' : 'จำนวน') + '</span><span>' + (c[0] === 'leave' ? 'สถานะใบลา' : 'ผู้บันทึก') + '</span></div>' + '<div class="hlbody">' + list.map(lvRow).join('') + '</div>' : '<div class="hlempty">ไม่มีรายการในเดือนนี้</div>') + '</div></div>';
    }).join('');
    $('main').innerHTML = '<h3>การลา / ขาดงาน / มาสาย</h3>'
      + (over.length ? '<div class="panel sins" style="margin-bottom:12px"><div class="sin bad">ลาเกินสิทธิ์ปี ' + (+y + 543) + ': ' + over.map(function (id) { return esc((emp(id) || {}).fullName || id); }).join(', ') + '</div></div>' : '')
      + pendingBox()
      + leaveTabs()
      + '<div class="pbar hlvbar"><label class="pchk">เดือน ' + monthSel('lM', q.lm) + '</label>'
      + '<select id="lS" class="hsel" aria-label="เรียงตามวันที่"><option value="asc"' + (q.ls === 'asc' ? ' selected' : '') + '>วันที่ เก่า → ใหม่</option><option value="desc"' + (q.ls === 'desc' ? ' selected' : '') + '>วันที่ ใหม่ → เก่า</option></select>'
      + (q.lc === 'all' || q.lc === 'leave' ? '<select id="lT" class="hsel" aria-label="ประเภทการลา"><option value="">การลาทุกประเภท</option>' + Object.keys(LT).filter(function (k) { return k !== 'late' && k !== 'absent'; }).map(function (k) { return '<option value="' + k + '"' + (q.lt === k ? ' selected' : '') + '>' + LT[k] + '</option>'; }).join('') + '</select>' : '')
      + '<span style="flex:1"></span><button class="btn btn-sm btn-line" id="lYear">' + icon('print', 16) + ' สรุปการลาประจำปี</button><button class="btn btn-sm btn-line" id="lCard">' + icon('print', 16) + ' บัตรบันทึกการลา</button><button class="btn btn-sm btn-primary" id="lNew">' + icon('plus', 16) + ' บันทึกการลา</button></div>'
      + '<div class="pchips hlcats">' + [['all', 'ทั้งหมด', cnt.leave + cnt.absent + cnt.late]].concat(LCAT.map(function (c) { return [c[0], c[1], cnt[c[0]]]; })).map(function (c) { return '<button class="chip' + (q.lc === c[0] ? ' on' : '') + '" data-lc="' + c[0] + '">' + c[1] + ' <b>' + c[2] + '</b></button>'; }).join('') + '</div>'
      + (sections || '<div class="panel muted">ไม่มีรายการในเดือนนี้</div>')
      + '<div class="panel hmpanel"><div class="hmhead"><h4>📊 ' + esc(mt ? mt.title : 'ตารางสรุปเดือนนี้') + ' <small class="muted">(นับเฉพาะที่อนุมัติแล้ว)</small></h4>'
      + '<label class="pchk"><input type="checkbox" id="lAll"' + (q.lall ? ' checked' : '') + '> แสดงทุกคน</label><button class="btn btn-sm btn-line" id="lXls">' + icon('dl', 16) + ' ดาวน์โหลด Excel</button></div>'
      + (mt && mt.html ? mt.html + '<p class="hmlegs">' + (mt.legend || '') + '</p><p class="muted hmleg">ตัวเลข = ชั่วโมงที่ลาในวันนั้น (มาสาย = นาที ตามเวลาสแกน) · <span class="hmr">ลาออก</span> = ออกตั้งแต่วันนั้น · ช่องสีชมพู = วันหยุด' + (q.lall ? '' : ' · แสดง ' + mt.shown + ' คนที่มีรายการ จาก ' + mt.total + ' คน') + '</p>' : '<div class="muted">ยังไม่มีการลา / ขาด / มาสายที่อนุมัติแล้วในเดือนนี้</div>') + '</div>';
    $('lM').addEventListener('change', function () { q.lm = v('lM'); if (q.lm && q.lm.slice(0, 4) < String(+H.data.today.slice(0, 4) - 1)) loadOld(q.lm); else leaves(); });
    if ($('lT')) $('lT').addEventListener('change', function () { q.lt = v('lT'); leaves(); });
    $('lS').addEventListener('change', function () { q.ls = v('lS'); leaves(); });
    $('lAll').addEventListener('change', function () { q.lall = this.checked; leaves(); });
    on('[data-lc]', 'click', function (el) { q.lc = el.getAttribute('data-lc'); leaves(); }, $('main'));
    $('lNew').addEventListener('click', function () { leaveModal(null); });
    $('lCard').addEventListener('click', function () { H.q.rep = 'card'; go('h_rep'); });
    $('lYear').addEventListener('click', function () { H.q.rep = 'year'; go('h_rep'); });   // ผู้ใช้ขอ 4/12/69: ปุ่มลัดไปรายงานสรุปการลาประจำปี
    $('lXls').addEventListener('click', function () {
      var b = this; b.disabled = true; b.innerHTML = '<span class="spinner dark"></span> กำลังสร้างไฟล์…';
      HRXLS.leaveMonth(q.lm).catch(function (e) { toast('สร้างไฟล์ไม่ได้: ' + (e && e.message || e)); }).then(function () { b.disabled = false; b.innerHTML = icon('dl', 16) + ' ดาวน์โหลด Excel'; });
    });
    on('[data-lv]', 'click', function (el) { var l = H.data.leaves.filter(function (x) { return x.id === el.getAttribute('data-lv'); })[0], nf = l ? newFiles(l) : []; ackAttach(l, el); H.newAtt = nf; leaveModal(l); H.newAtt = null; }, $('main'));
    bindLeaveTabs(); bindPending($('main'));
    // ตารางสรุปเดือน: ดึงมาสายจากเวลาสแกนมาใส่ด้วย แล้ววาดใหม่เมื่อมีข้อมูลเปลี่ยน (ผู้ใช้ขอ 4/12/69)
    if (window.HRXLS && HRXLS.loadScan) { var ym0 = q.lm; HRXLS.loadScan(ym0, function () { if (state.page === 'h_leave' && H.q.lm === ym0 && (H.q.lview || 'list') === 'list') keepScroll(leaves); }); }
  }
  function leaveTabs() { return '<div class="pchips">' + [['list', 'รายการลา'], ['bal', 'สิทธิ์คงเหลือรายคน']].map(function (c) { return '<button class="chip' + (H.q.lview === c[0] ? ' on' : '') + '" data-lview="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>'; }
  function bindLeaveTabs() { on('[data-lview]', 'click', function (el) { H.q.lview = el.getAttribute('data-lview'); leaves(); }, $('main')); }
  // สิทธิ์วันลาคงเหลือของทุกคน ในปีที่เลือก
  function leaveBalances(y) {
    var q = H.q, years = [H.data.today.slice(0, 4), String(+H.data.today.slice(0, 4) - 1)];
    if (years.indexOf(y) < 0) y = years[0];
    var ks = ['sick', 'personal', 'vacation'], s = String(q.bq || '').toLowerCase();
    var rows = active().filter(function (e) { return !s || (e.fullName + ' ' + e.nickname + ' ' + e.code).toLowerCase().indexOf(s) >= 0; });
    var cell = function (e, k) {
      var u = usedOf(e.id, k, y), qq = quotaOf(e, k, y);
      if (qq == null) return '<td class="c">' + (u ? fh(u) : '') + '</td>';
      var r = r2(qq - u);
      return '<td class="c"><b class="' + (r < 0 ? 'neg' : r <= stdH() && qq ? 'warn' : '') + '">' + (r < 0 ? 'เกิน ' + fh(-r) : fh(r)) + '</b><small>ใช้ ' + r2(u) + '/' + r2(qq) + ' ชม.</small></td>';
    };
    var card = function (e) {   // มือถือ: การ์ดต่อคน (ตาราง 6 คอลัมน์อ่านยากบนจอแคบ · UX 28/11/69)
      var box = function (k) {
        var u = usedOf(e.id, k, y), qq = quotaOf(e, k, y);
        if (qq == null) return '<div><span>' + LT[k] + '</span><b>' + (u ? 'ใช้ ' + fh(u) : '—') + '</b><small>ไม่จำกัดสิทธิ์</small></div>';
        var r = r2(qq - u);
        return '<div class="' + (r < 0 ? 'neg' : r <= stdH() && qq ? 'warn' : '') + '"><span>' + LT[k] + '</span><b>' + (r < 0 ? 'เกิน ' + fh(-r) : fh(r)) + '</b><small>ใช้ ' + r2(u) + ' / ' + r2(qq) + ' ชม.</small></div>';
      };
      var ab = usedOf(e.id, 'absent', y), lt = usedOf(e.id, 'late', y);
      return '<button class="hbc" data-emp="' + e.id + '"><b>' + esc(e.fullName) + (e.nickname ? ' <small>(' + esc(e.nickname) + ')</small>' : '') + '</b><div class="hbcg">' + ks.map(box).join('') + '</div>'
        + (ab || lt ? '<div class="hbcx">' + (ab ? '<span class="neg">✕ ขาดงาน ' + fh(ab) + '</span>' : '') + (lt ? '<span class="warn">⏰ มาสาย ' + lt + ' ครั้ง</span>' : '') + '</div>' : '') + '</button>';
    };
    $('main').innerHTML = '<h3>การลา / ขาดงาน / มาสาย</h3><p class="lead">สิทธิ์คงเหลือ = สิทธิ์ต่อปี − วันที่ลาไปแล้วในปีนั้น (ไม่นับรายการ "ไม่อนุมัติ") · ขึ้นปีใหม่ระบบเริ่มนับใหม่ให้เอง</p>'
      + leaveTabs()
      + '<div class="pbar hlvbar"><select id="bY" class="hsel" aria-label="เลือกปี">' + years.map(function (x) { return '<option value="' + x + '"' + (x === y ? ' selected' : '') + '>ปี ' + (+x + 543) + '</option>'; }).join('') + '</select>'
      + '<div class="psearch">' + icon('search', 18) + '<input id="bq" type="search" placeholder="ค้นหาชื่อ" value="' + esc(q.bq || '') + '"></div></div>'
      + '<div class="hbcards">' + rows.map(card).join('') + (rows.length ? '' : '<div class="panel muted">ไม่พบชื่อนี้</div>') + '</div>'
      + '<div class="ptable-wrap hbalw"><table class="ptable hbal"><thead><tr><th>พนักงาน</th>' + ks.map(function (k) { return '<th class="c">' + LT[k] + '<br><small>คงเหลือ (ชม.)</small></th>'; }).join('') + '<th class="c">ขาดงาน<br><small>ชม.</small></th><th class="c">มาสาย<br><small>ครั้ง</small></th></tr></thead><tbody>'
      + rows.map(function (e) { return '<tr data-emp="' + e.id + '"><td>' + esc(e.fullName) + (e.nickname ? ' <small>(' + esc(e.nickname) + ')</small>' : '') + '</td>' + ks.map(function (k) { return cell(e, k); }).join('')
        + '<td class="c">' + (usedOf(e.id, 'absent', y) ? fh(usedOf(e.id, 'absent', y)) : '') + '</td><td class="c">' + (usedOf(e.id, 'late', y) || '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    bindLeaveTabs();
    $('bY').addEventListener('change', function () { q.lm = v('bY') + H.q.lm.slice(4); leaves(); });
    $('bq').addEventListener('input', function () { q.bq = $('bq').value; clearTimeout(H.bt); H.bt = setTimeout(function () { leaves(); var el = $('bq'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 250); });
    on('[data-emp]', 'click', function (el) { profile(el.getAttribute('data-emp')); }, $('main'));
  }
  function loadOld(ym) {   // เดือนที่เก่ากว่าที่โหลดไว้ → ดึงเพิ่ม
    call('hrLeaves', state.token, ym + '-01', ym + '-31').then(function (r) {
      if (!r.ok) return toast(r.error);
      var have = {}; H.data.leaves.forEach(function (l) { have[l.id] = 1; }); r.leaves.forEach(function (l) { if (!have[l.id]) H.data.leaves.push(l); });
      leaves();
    }).catch(onServerError);
  }
  function leaveModal(l, empId) {
    var isNew = !l, t = H.data.today, pend = [];
    l = l || { empId: empId || '', type: 'sick', dateFrom: t, dateTo: t, status: 'อนุมัติ', files: [] };
    var overAck = false;
    // ชั่วโมงของรายการนี้ (ตามวันทำงานจริง: จ.–พฤ. 10 · ศ. 8 ชม.) — ลาเป็นชั่วโมงเดิม (จากแบบฟอร์ม) คงชั่วโมงไว้ถ้าไม่ได้แก้วัน / จำนวนวัน
    var entryH = function () {
      var k = v('lType'); if (k === 'late') return 1;
      var f = v('lFrom'), to = v('lTo') || f, ri = rangeInfo(f, to), d = Number(v('lDays'));
      if (CAL[k]) { var cal = f && to >= f ? days(f, to) + 1 : 0; return r2((v('lDays') === '' || isNaN(d) || d >= cal ? cal : d) * stdH()); }   // นับทุกวัน
      if (!isNew && Number(l.minutes) && l.type !== 'late' && f === l.dateFrom && to === (l.dateTo || l.dateFrom) && String(v('lDays')) === String(l.days)) return hrsOf(l);
      if (!ri.n) return 0;
      if (v('lDays') === '' || isNaN(d) || d >= ri.n) return ri.h;
      return r2(ri.h * d / ri.n);
    };
    var supOpts = [['', '- ไม่ระบุ -']].concat((H.data.supervisors || []).map(function (x) { var t = x.nick ? x.nick + ' (' + x.name + ')' : x.name; return [t, t + (x.position ? ' · ' + x.position : '')]; }));
    if (l.supervisor && !supOpts.some(function (o) { return o[0] === l.supervisor; })) supOpts.push([l.supervisor, l.supervisor]);
    // แสดงสิทธิ์: ปีของวันที่ลา · สิทธิ์ · ใช้ไปแล้ว (ไม่รวมรายการนี้) · คงเหลือหลังบันทึก — คืนจำนวนวันที่เกินสิทธิ์
    var quotaInfo = function () {
      var box = $('lQuota'); if (!box) return 0;
      var id = empIdOf('lEmp'), e = emp(id), k = v('lType'), y = String(v('lFrom') || t).slice(0, 4);
      if (!e) { box.innerHTML = ''; return 0; }
      if (!loadedYear(y)) { box.innerHTML = '<span class="muted">ปี ' + (+y + 543) + ' เก่ากว่าข้อมูลที่โหลดไว้ — ระบบไม่ได้คำนวณสิทธิ์คงเหลือ</span>'; return 0; }
      var used = usedOf(id, k, y, l.id), qq = quotaOf(e, k, y), now = v('lSt') === 'ไม่อนุมัติ' ? 0 : entryH();
      var nowTxt = k === 'late' ? '' : ' · ครั้งนี้ <b>' + fh(entryH()) + '</b>' + (CAL[k] ? ' <small>(นับทุกวันรวมวันหยุด)</small>' : '') + (k === 'maternity' ? '<br><small>' + matPay(used, entryH()) + '</small>' : '');
      if (qq == null) { box.innerHTML = '<b>' + esc(LT[k]) + ' ปี ' + (+y + 543) + '</b> · ' + esc(e.nickname || e.fullName) + ' ใช้ไปแล้ว ' + (k === 'late' ? used + ' ครั้ง' : fh(used)) + ' (ไม่มีกำหนดสิทธิ์)' + nowTxt; box.className = 'hqinfo'; return 0; }
      var left = r2(qq - used), after = r2(left - now);
      box.className = 'hqinfo' + (after < 0 ? ' bad' : after <= stdH() ? ' warn' : ' ok');
      box.innerHTML = '<b>สิทธิ์' + esc(LT[k]) + ' ปี ' + (+y + 543) + ' ของ ' + esc(e.nickname || e.fullName) + '</b>' + nowTxt
        + '<div class="hqrow"><span>สิทธิ์ทั้งปี <b>' + fh(qq) + '</b></span><span>ใช้ไปแล้ว <b>' + fh(used) + '</b></span><span>คงเหลือ <b>' + fh(left) + '</b></span><span>หลังบันทึกครั้งนี้ <b>' + (after < 0 ? 'เกิน ' + fh(-after) : fh(after)) + '</b></span></div>'
        + (k === 'vacation' && qq === 0 && e.startDate ? '<small>ยังทำงานไม่ครบ 1 ปี จึงยังไม่มีสิทธิ์ลาพักร้อน</small>' : '');
      return after < 0 ? -after : 0;
    };
    var calc = function () {
      if (v('lType') === 'late') return;
      var f = v('lFrom'), to = v('lTo') || f; if (!f || to < f) return;
      $('lDays').value = CAL[v('lType')] ? days(f, to) + 1 : rangeInfo(f, to).n; quotaInfo();
    };
    wide({
      icon: 'cal', title: isNew ? 'บันทึกการลา' : 'แก้ไขการลา', sub: (emp(l.empId) || {}).fullName || 'การลา / ขาดงาน / มาสาย',
      body: (H.newAtt && H.newAtt.length ? '<div class="hnewbox"><b>📎 เอกสารที่พนักงานแนบมาใหม่ (' + H.newAtt.length + ' ไฟล์)</b><div class="hfiles">' + fileLinks(H.newAtt) + '</div></div>' : '') + '<div class="pform">' + empField('lEmp', 'พนักงาน * (รวมพนักงาน Job)', l.empId, true) + S('lType', 'ประเภท *', Object.keys(LT).map(function (k) { return [k, LT[k]]; }), l.type)
        + F('lFrom', 'ตั้งแต่วันที่ *', l.dateFrom, 'date') + F('lTo', 'ถึงวันที่', l.dateTo || l.dateFrom, 'date')
        + F('lDays', 'จำนวนวันทำงาน (ครึ่งวัน = 0.5 · ระบบคิดเป็นชั่วโมงให้)', l.days === '' || l.days == null ? '' : l.days, 'number', ' step="0.5" min="0"') + F('lMin', 'มาสาย (นาที)', l.minutes, 'number', ' min="0"')
        + S('lSt', 'สถานะ', [['อนุมัติ', 'อนุมัติ'], ['รออนุมัติ', 'รออนุมัติ'], ['ไม่อนุมัติ', 'ไม่อนุมัติ']], l.status) + F('lAppr', 'ผู้อนุมัติ', l.approver) + S('lSup', 'หัวหน้างาน', supOpts, l.supervisor || '')
        + T('lReason', 'เหตุผล', l.reason) + '</div>' + (l.filledBy ? '<p class="hqinfo">ผู้กรอกใบลา (จาก QR): <b>' + esc(l.filledBy) + '</b></p>' : '') + '<div id="lQuota" class="hqinfo"></div>'
        + '<div class="psec"><div class="psec-h"><b>ใบรับรองแพทย์ / เอกสารประกอบ</b></div><div class="hfiles" id="lFiles"></div><div class="pfoot">' + attachBtns('leave') + '</div></div>',
      foot: isNew ? '' : '<div class="pfoot"><button type="button" class="link-btn danger" id="lDel">' + icon('trash', 16) + ' ลบรายการนี้</button></div>',
      ok: 'บันทึก',
      onOpen: function () {
        var drawF = function () { $('lFiles').innerHTML = fileLinks(l.files, isNew ? '' : 'leave', l.id) + pend.map(function (f) { return '<span class="hfile">' + icon('clip', 14) + esc(f.name) + ' (รอบันทึก)</span>'; }).join(''); on('[data-rmf]', 'click', function (el) { removeFile(el, function () { closeModal(); }); }, $('lFiles')); };
        drawF();
        on('[data-att]', 'click', function (el) { pick(function (f) { pend = pend.concat(f); drawF(); }, el.getAttribute('data-src') === 'cam', 'image/*,application/pdf'); }, $('mBody'));
        var syncT = function () { var late = v('lType') === 'late'; $('lMin').closest('.pf').style.display = late ? '' : 'none'; $('lDays').closest('.pf').style.display = late ? 'none' : ''; };
        syncT(); $('lType').addEventListener('change', function () { syncT(); calc(); });
        $('lFrom').addEventListener('change', function () { if (!v('lTo') || v('lTo') < v('lFrom')) $('lTo').value = v('lFrom'); calc(); });
        $('lTo').addEventListener('change', calc);
        if (isNew) calc();
        ['lEmp', 'lType', 'lFrom', 'lTo', 'lDays', 'lSt'].forEach(function (id) { ['input', 'change'].forEach(function (ev) { $(id).addEventListener(ev, function () { overAck = false; quotaInfo(); }); }); });
        quotaInfo();
        if (!isNew) $('lDel').addEventListener('click', function () { confirmBox('ลบรายการลานี้?', function () { return call('hrDeleteRow', state.token, 'leave', l.id).then(function (r) { if (!r.ok) return r.error; closeModal(); reload('ลบแล้ว'); }); }); });
      },
      check: function () {
        if (!empIdOf('lEmp')) return 'เลือกพนักงานจากรายชื่อ';
        var o = quotaInfo();
        if (o > 0 && !overAck) { overAck = true; return 'ลาเกินสิทธิ์ ' + fh(o) + ' — ถ้ายืนยัน (เช่น ลาไม่รับค่าจ้าง) กด "บันทึก" อีกครั้ง'; }
        return '';
      },
      submit: function () {
        return call('hrSaveLeave', state.token, { id: l.id || '', empId: empIdOf('lEmp'), type: v('lType'), dateFrom: v('lFrom'), dateTo: v('lTo'), days: v('lDays'), minutes: v('lMin'), status: v('lSt'), approver: v('lAppr'), supervisor: v('lSup'), reason: v('lReason') }).then(function (r) {
          if (!r.ok) return r.error;
          return uploadFiles('leave', r.row.id, pend).then(function (u) { closeModal(); reload('บันทึกแล้ว' + (u.fails ? ' · อัปโหลดไม่สำเร็จ ' + u.fails + ' ไฟล์' : '')); });
        });
      }
    });
  }

  // ==================== เอกสาร & วันหมดอายุ ====================
  function docs() {
    var q = H.q, t = H.data.today, alert = Number(H.data.settings.alertDays) || 60;
    q.dst = q.dst || 'soon';
    var rows = H.data.docs.filter(function (d) { var e = emp(d.empId); return e && (q.dst === 'all' || e.status !== 'ลาออก'); }).map(function (d) { d._left = d.expiryDate ? days(t, d.expiryDate) : null; return d; })
      .filter(function (d) { return q.dst === 'soon' ? d._left != null && d._left <= alert : q.dst === 'expired' ? d._left != null && d._left < 0 : true; })
      .filter(function (d) { return !q.dtype || d.type === q.dtype; })
      .sort(function (a, b) { return (a._left == null ? 99999 : a._left) - (b._left == null ? 99999 : b._left); });
    var foreign = active().filter(function (e) { return e.nationality && e.nationality !== 'ไทย'; });
    var noWP = foreign.filter(function (e) { return !H.data.docs.some(function (d) { return d.empId === e.id && (d.type === 'workpermit' || d.type === 'pink'); }); });
    $('main').innerHTML = '<h3>เอกสารพนักงาน & วันหมดอายุ</h3><p class="lead">บัตรประชาชน พาสปอร์ต วีซ่า ใบอนุญาตทำงาน ตรวจสุขภาพ ฯลฯ · แจ้งเตือนล่วงหน้า ' + alert + ' วัน (แก้ได้ในตั้งค่า)</p>'
      + (noWP.length ? '<div class="panel sins" style="margin-bottom:12px"><div class="sin warn">พนักงานต่างด้าวที่ยังไม่บันทึกใบอนุญาตทำงาน / บัตรชมพู ' + noWP.length + ' คน: ' + noWP.slice(0, 12).map(function (e) { return esc(e.nickname || e.fullName); }).join(', ') + (noWP.length > 12 ? ' …' : '') + '</div></div>' : '')
      + '<div class="pchips">' + [['soon', 'หมดแล้ว / ใกล้หมด'], ['expired', 'หมดอายุแล้ว'], ['all', 'ทั้งหมด']].map(function (c) { return '<button class="chip' + (q.dst === c[0] ? ' on' : '') + '" data-dst="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>'
      + '<div class="pbar"><select id="dType"><option value="">ทุกประเภท</option>' + Object.keys(DT).map(function (k) { return '<option value="' + k + '"' + (q.dtype === k ? ' selected' : '') + '>' + DT[k] + '</option>'; }).join('') + '</select><b style="flex:1">' + rows.length + ' รายการ</b>'
      + '<button class="btn btn-sm btn-primary" id="dNew">' + icon('plus', 16) + ' เพิ่มเอกสาร</button></div>'
      + '<div class="plist">' + (rows.map(function (d) {
        var e = emp(d.empId);
        return '<button class="prow click" data-dc="' + d.id + '">' + photo(e, 'hph sm') + '<div class="pinfo"><b>' + esc(e.fullName) + '</b><small>' + esc(DT[d.type] || d.type) + (d.number ? ' · ' + esc(d.number) : '') + (d.files.length ? ' · ไฟล์ ' + d.files.length : '') + '</small></div>'
          + '<div class="pprice ' + (d._left != null && d._left < 0 ? 'neg' : d._left != null && d._left <= alert ? 'warn' : '') + '">' + (d.expiryDate ? dd(d.expiryDate) : '-') + '<small>' + (d._left == null ? 'ไม่มีวันหมดอายุ' : d._left < 0 ? 'หมดแล้ว ' + (-d._left) + ' วัน' : 'เหลือ ' + d._left + ' วัน') + '</small></div></button>';
      }).join('') || '<div class="panel muted">ไม่มีรายการ</div>') + '</div>';
    on('[data-dst]', 'click', function (el) { q.dst = el.getAttribute('data-dst'); docs(); }, $('main'));
    $('dType').addEventListener('change', function () { q.dtype = v('dType'); docs(); });
    $('dNew').addEventListener('click', function () { docModal(null); });
    on('[data-dc]', 'click', function (el) { docModal(H.data.docs.filter(function (x) { return x.id === el.getAttribute('data-dc'); })[0]); }, $('main'));
  }
  function docModal(d, empId) {
    var isNew = !d, pend = [];
    d = d || { empId: empId || '', type: (emp(empId) || {}).nationality && emp(empId).nationality !== 'ไทย' ? 'workpermit' : 'idcard', files: [] };
    wide({
      icon: 'idcard', title: isNew ? 'เพิ่มเอกสารพนักงาน' : 'แก้ไขเอกสาร', sub: (emp(d.empId) || {}).fullName || '',
      body: '<div class="pform">' + empField('dEmp', 'พนักงาน *', d.empId) + S('dTypeM', 'ประเภทเอกสาร *', Object.keys(DT).map(function (k) { return [k, DT[k]]; }), d.type)
        + F('dNo', 'เลขที่เอกสาร', d.number) + F('dIssue', 'วันที่ออก', d.issueDate, 'date') + F('dExp', 'วันหมดอายุ', d.expiryDate, 'date') + T('dNote', 'หมายเหตุ', d.note) + '</div>'
        + '<div class="psec"><div class="psec-h"><b>ไฟล์ / รูปเอกสาร</b></div><div class="hfiles" id="dFiles"></div><div class="pfoot">' + attachBtns('doc') + '</div></div>',
      foot: isNew ? '' : '<div class="pfoot"><button type="button" class="link-btn danger" id="dDel">' + icon('trash', 16) + ' ลบเอกสารนี้</button></div>',
      ok: 'บันทึก',
      onOpen: function () {
        var drawF = function () { $('dFiles').innerHTML = fileLinks(d.files, isNew ? '' : 'doc', d.id) + pend.map(function (f) { return '<span class="hfile">' + icon('clip', 14) + esc(f.name) + ' (รอบันทึก)</span>'; }).join(''); on('[data-rmf]', 'click', function (el) { removeFile(el, function () { closeModal(); }); }, $('dFiles')); };
        drawF();
        on('[data-att]', 'click', function (el) { pick(function (f) { pend = pend.concat(f); drawF(); }, el.getAttribute('data-src') === 'cam', 'image/*,application/pdf'); }, $('mBody'));
        if (!isNew) $('dDel').addEventListener('click', function () { confirmBox('ลบเอกสารนี้และไฟล์แนบ?', function () { return call('hrDeleteRow', state.token, 'doc', d.id).then(function (r) { if (!r.ok) return r.error; closeModal(); reload('ลบแล้ว'); }); }); });
      },
      check: function () { return empIdOf('dEmp') ? '' : 'เลือกพนักงานจากรายชื่อ'; },
      submit: function () {
        return call('hrSaveDoc', state.token, { id: d.id || '', empId: empIdOf('dEmp'), type: v('dTypeM'), number: v('dNo'), issueDate: v('dIssue'), expiryDate: v('dExp'), note: v('dNote') }).then(function (r) {
          if (!r.ok) return r.error;
          return uploadFiles('doc', r.row.id, pend).then(function (u) { closeModal(); reload('บันทึกแล้ว' + (u.fails ? ' · อัปโหลดไม่สำเร็จ ' + u.fails + ' ไฟล์' : '')); });
        });
      }
    });
  }

  // ==================== การอบรม ====================
  function trainings() {
    var rows = H.data.trainings.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var y = H.data.today.slice(0, 4), yr = rows.filter(function (t) { return t.date.slice(0, 4) === y; });
    $('main').innerHTML = '<h3>การอบรม</h3><p class="lead">บันทึกหลักสูตรและรายชื่อผู้เข้าอบรม · ใช้ทำรายงานชั่วโมงอบรมต่อคน</p>'
      + '<div class="kpis">' + [[yr.length, 'หลักสูตรปีนี้', '#7c3aed'], [yr.reduce(function (s, t) { return s + (Number(t.hours) || 0) * t.attendees.length; }, 0), 'คน-ชั่วโมง ปีนี้', '#2563eb'],
        [uniq([].concat.apply([], yr.map(function (t) { return t.attendees; }))).length, 'พนักงานที่ได้อบรมปีนี้', '#16a34a']].map(function (k) { return '<div class="kpi" style="--k:' + k[2] + '"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>'; }).join('') + '</div>'
      + '<div class="pbar"><b style="flex:1">ทั้งหมด ' + rows.length + ' หลักสูตร</b><button class="btn btn-sm btn-primary" id="tNew">' + icon('plus', 16) + ' บันทึกการอบรม</button></div>'
      + '<div class="plist">' + (rows.map(function (t) {
        return '<button class="prow click" data-tr="' + t.id + '"><div class="pinfo"><b>' + esc(t.title) + '</b><small>' + dd(t.date) + ' · ' + t.hours + ' ชม.' + (t.kind ? ' · ' + esc(t.kind) : '') + (t.trainer ? ' · ' + esc(t.trainer) : '') + '</small></div><div class="pprice">' + t.attendees.length + ' คน</div></button>';
      }).join('') || '<div class="panel muted">ยังไม่มีการอบรม</div>') + '</div>';
    $('tNew').addEventListener('click', function () { trainingModal(null); });
    on('[data-tr]', 'click', function (el) { trainingModal(H.data.trainings.filter(function (x) { return x.id === el.getAttribute('data-tr'); })[0]); }, $('main'));
  }
  function trainingModal(t) {
    var isNew = !t, pend = [];
    t = t || { date: H.data.today, hours: 1, attendees: [], files: [], kind: 'ภายใน' };
    var picked = {}; t.attendees.forEach(function (id) { picked[id] = 1; });
    function drawPeople() {
      var s = String(v('tFind') || '').toLowerCase(), g = v('tGroup');
      var people = H.data.emps.filter(function (e) { return (e.status !== 'ลาออก' || picked[e.id]) && (!g || e.group === g || e.building === g) && (!s || (e.fullName + ' ' + e.nickname + ' ' + e.code).toLowerCase().indexOf(s) >= 0); });
      $('tPeople').innerHTML = people.map(function (e) { return '<label class="hpick' + (picked[e.id] ? ' on' : '') + '"><input type="checkbox" data-pp="' + e.id + '"' + (picked[e.id] ? ' checked' : '') + '>' + photo(e, 'hph xs') + '<span>' + esc(e.nickname || e.fullName) + '<small>' + esc(e.fullName) + '</small></span></label>'; }).join('');
      $('tCount').textContent = 'เลือกแล้ว ' + Object.keys(picked).length + ' คน';
      on('[data-pp]', 'change', function (el) { var id = el.getAttribute('data-pp'); if (el.checked) picked[id] = 1; else delete picked[id]; el.closest('.hpick').classList.toggle('on', el.checked); $('tCount').textContent = 'เลือกแล้ว ' + Object.keys(picked).length + ' คน'; }, $('tPeople'));
    }
    var groups = uniq(H.data.emps.map(function (e) { return e.group; }).concat(H.data.emps.map(function (e) { return e.building; })));
    wide({
      icon: 'book', title: isNew ? 'บันทึกการอบรม' : 'แก้ไขการอบรม', sub: 'หลักสูตร + รายชื่อผู้เข้าอบรม',
      body: '<div class="pform">' + F('tTitle', 'หลักสูตร *', t.title) + F('tDate', 'วันที่อบรม *', t.date, 'date') + F('tHours', 'จำนวนชั่วโมง', t.hours, 'number', ' step="0.5" min="0"')
        + S('tKind', 'ประเภท', opts(uniq(['ภายใน', 'ภายนอก', 'ตามกฎหมายกำหนด', 'ปฐมนิเทศพนักงานใหม่', t.kind])), t.kind) + F('tTrainer', 'วิทยากร', t.trainer) + F('tPlace', 'สถานที่', t.place) + T('tNote', 'หมายเหตุ', t.note) + '</div>'
        + '<div class="psec"><div class="psec-h"><b id="tCount"></b><span class="pfoot" style="margin:0"><button type="button" class="btn btn-sm btn-line" id="tAll">เลือกทั้งหมดที่แสดง</button><button type="button" class="btn btn-sm btn-line" id="tNone">ล้าง</button></span></div>'
        + '<div class="pbar" style="box-shadow:none;padding:0"><div class="psearch">' + icon('search', 18) + '<input id="tFind" type="search" placeholder="ค้นชื่อ"></div><select id="tGroup"><option value="">ทุกแผนก/อาคาร</option>' + groups.map(function (g) { return '<option>' + esc(g) + '</option>'; }).join('') + '</select></div>'
        + '<div class="hpicks" id="tPeople"></div></div>'
        + '<div class="psec"><div class="psec-h"><b>ไฟล์ (ใบลงชื่อ / รูปการอบรม / ใบประกาศ)</b></div><div class="hfiles" id="tFiles"></div><div class="pfoot">' + attachBtns('training') + '</div></div>',
      foot: isNew ? '' : '<div class="pfoot"><button type="button" class="link-btn danger" id="tDel">' + icon('trash', 16) + ' ลบการอบรมนี้</button></div>',
      ok: 'บันทึก',
      onOpen: function () {
        drawPeople();
        $('tFind').addEventListener('input', drawPeople); $('tGroup').addEventListener('change', drawPeople);
        $('tAll').addEventListener('click', function () { Array.prototype.forEach.call(document.querySelectorAll('[data-pp]'), function (el) { picked[el.getAttribute('data-pp')] = 1; }); drawPeople(); });
        $('tNone').addEventListener('click', function () { picked = {}; drawPeople(); });
        var drawF = function () { $('tFiles').innerHTML = fileLinks(t.files, isNew ? '' : 'training', t.id) + pend.map(function (f) { return '<span class="hfile">' + icon('clip', 14) + esc(f.name) + ' (รอบันทึก)</span>'; }).join(''); on('[data-rmf]', 'click', function (el) { removeFile(el, function () { closeModal(); }); }, $('tFiles')); };
        drawF();
        on('[data-att]', 'click', function (el) { pick(function (f) { pend = pend.concat(f); drawF(); }, el.getAttribute('data-src') === 'cam', 'image/*,application/pdf'); }, $('mBody'));
        if (!isNew) $('tDel').addEventListener('click', function () { confirmBox('ลบการอบรม "' + t.title + '"?', function () { return call('hrDeleteRow', state.token, 'training', t.id).then(function (r) { if (!r.ok) return r.error; closeModal(); reload('ลบแล้ว'); }); }); });
      },
      check: function () { if (!v('tTitle')) return 'ระบุหลักสูตร'; if (!Object.keys(picked).length) return 'เลือกผู้เข้าอบรมอย่างน้อย 1 คน'; return ''; },
      submit: function () {
        return call('hrSaveTraining', state.token, { id: t.id || '', title: v('tTitle'), date: v('tDate'), hours: v('tHours'), kind: v('tKind'), trainer: v('tTrainer'), place: v('tPlace'), note: v('tNote'), attendees: Object.keys(picked) }).then(function (r) {
          if (!r.ok) return r.error;
          return uploadFiles('training', r.row.id, pend).then(function (u) { closeModal(); reload('บันทึกแล้ว' + (u.fails ? ' · อัปโหลดไม่สำเร็จ ' + u.fails + ' ไฟล์' : '')); });
        });
      }
    });
  }

  // ==================== วินัย / ใบเตือน ====================
  function discs() {
    var rows = H.data.disc.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    $('main').innerHTML = '<h3>วินัย / ใบเตือน</h3><p class="lead">บันทึกการตักเตือน ใบเตือน พักงาน เลิกจ้าง พร้อมแนบเอกสาร</p>'
      + '<div class="pbar"><b style="flex:1">ทั้งหมด ' + rows.length + ' รายการ</b><button class="btn btn-sm btn-primary" id="xNew">' + icon('plus', 16) + ' บันทึก</button></div>'
      + '<div class="plist">' + (rows.map(function (x) {
        var e = emp(x.empId) || { fullName: '-' };
        return '<button class="prow click" data-ds="' + x.id + '">' + photo(e, 'hph sm') + '<div class="pinfo"><b>' + esc(e.fullName) + '</b><small>' + dd(x.date) + ' · ' + esc(x.reason) + '</small></div><div class="pprice warn">' + esc(DL[x.level] || x.level) + '</div></button>';
      }).join('') || '<div class="panel muted">ไม่มีรายการ</div>') + '</div>';
    $('xNew').addEventListener('click', function () { discModal(null); });
    on('[data-ds]', 'click', function (el) { discModal(H.data.disc.filter(function (x) { return x.id === el.getAttribute('data-ds'); })[0]); }, $('main'));
  }
  function discModal(x, empId) {
    var isNew = !x, pend = [];
    x = x || { empId: empId || '', date: H.data.today, level: 'verbal', files: [] };
    wide({
      icon: 'gavel', title: isNew ? 'บันทึกวินัย / ใบเตือน' : 'แก้ไข', sub: (emp(x.empId) || {}).fullName || '',
      body: '<div class="pform">' + empField('xEmp', 'พนักงาน *', x.empId) + F('xDate', 'วันที่ *', x.date, 'date') + S('xLevel', 'ระดับ', Object.keys(DL).map(function (k) { return [k, DL[k]]; }), x.level)
        + T('xReason', 'ความผิด / เหตุผล', x.reason) + T('xAction', 'การดำเนินการ', x.action) + '</div>'
        + '<div class="psec"><div class="psec-h"><b>ไฟล์ (ใบเตือนที่เซ็นแล้ว ฯลฯ)</b></div><div class="hfiles" id="xFiles"></div><div class="pfoot">' + attachBtns('disc') + '</div></div>',
      foot: isNew ? '' : '<div class="pfoot"><button type="button" class="link-btn danger" id="xDel">' + icon('trash', 16) + ' ลบรายการนี้</button></div>',
      ok: 'บันทึก',
      onOpen: function () {
        var drawF = function () { $('xFiles').innerHTML = fileLinks(x.files, isNew ? '' : 'disc', x.id) + pend.map(function (f) { return '<span class="hfile">' + icon('clip', 14) + esc(f.name) + ' (รอบันทึก)</span>'; }).join(''); on('[data-rmf]', 'click', function (el) { removeFile(el, function () { closeModal(); }); }, $('xFiles')); };
        drawF();
        on('[data-att]', 'click', function (el) { pick(function (f) { pend = pend.concat(f); drawF(); }, el.getAttribute('data-src') === 'cam', 'image/*,application/pdf'); }, $('mBody'));
        if (!isNew) $('xDel').addEventListener('click', function () { confirmBox('ลบรายการนี้?', function () { return call('hrDeleteRow', state.token, 'disc', x.id).then(function (r) { if (!r.ok) return r.error; closeModal(); reload('ลบแล้ว'); }); }); });
      },
      check: function () { return empIdOf('xEmp') ? '' : 'เลือกพนักงานจากรายชื่อ'; },
      submit: function () {
        return call('hrSaveDisc', state.token, { id: x.id || '', empId: empIdOf('xEmp'), date: v('xDate'), level: v('xLevel'), reason: v('xReason'), action: v('xAction') }).then(function (r) {
          if (!r.ok) return r.error;
          return uploadFiles('disc', r.row.id, pend).then(function (u) { closeModal(); reload('บันทึกแล้ว' + (u.fails ? ' · อัปโหลดไม่สำเร็จ ' + u.fails + ' ไฟล์' : '')); });
        });
      }
    });
  }

  // ==================== รายงาน / พิมพ์ PDF ====================
  var REPS = [['register', 'ทะเบียนประวัติพนักงาน'], ['profile', 'ประวัติพนักงานรายบุคคล'], ['leave', 'สรุปการลารายบุคคล'], ['year', 'สรุปการลาประจำปี (แบบไฟล์ Excel)'], ['card', 'บัตรบันทึกการลา (FM-HR-01-12)'], ['docs', 'เอกสารใกล้หมดอายุ'], ['train', 'สรุปการอบรม'], ['move', 'พนักงานเข้า-ออก'], ['year1', 'อายุงานครบ 1 ปี'], ['prob', 'ครบโปรเบชั่น 3 เดือน']];
  function report() {
    var q = H.q, t = H.data.today;
    q.rep = q.rep || 'register';
    if (!q.rFrom) { q.rFrom = t.slice(0, 4) + '-01-01'; q.rTo = t; }
    var ctl = '';
    if (q.rep === 'register') ctl = '<select id="rSt"><option value="active"' + (q.rSt !== 'all' ? ' selected' : '') + '>เฉพาะที่ทำงานอยู่</option><option value="all"' + (q.rSt === 'all' ? ' selected' : '') + '>รวมที่ลาออก</option></select>'
      + '<select id="rG"><option value="">ทุกแผนก</option>' + uniq(H.data.emps.map(function (e) { return e.group; })).map(function (g) { return '<option' + (q.rG === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select>'
      + '<select id="rB"><option value="">ทุกอาคาร</option>' + uniq(H.data.emps.map(function (e) { return e.building; })).map(function (g) { return '<option' + (q.rB === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select>';
    else if (q.rep === 'profile') ctl = '<select id="rEmp">' + H.data.emps.map(function (e) { return '<option value="' + e.id + '"' + (q.rEmp === e.id ? ' selected' : '') + '>' + esc(empLabel(e)) + '</option>'; }).join('') + '</select>';
    else if (q.rep === 'card') {
      var ty = +t.slice(0, 4); q.rY = q.rY || String(ty);
      if (!q.rEmp || (q.rEmp !== '*' && !emp(q.rEmp))) q.rEmp = (active()[0] || {}).id || '*';
      ctl = '<input type="search" id="rQ" class="hcq" placeholder="🔍 ค้นหาชื่อ / ชื่อเล่น / รหัส / แผนก" aria-label="ค้นหาพนักงาน" autocomplete="off">'
        + '<select id="rEmp" aria-label="พนักงาน"><option value="*"' + (q.rEmp === '*' ? ' selected' : '') + '>ทุกคนที่ทำงานอยู่ (1 คน / หน้า)</option>' + H.data.emps.filter(function (e) { return e.status !== 'ลาออก' || e.id === q.rEmp; }).map(function (e) { return '<option value="' + e.id + '" data-k="' + esc(cardKey(e)) + '"' + (q.rEmp === e.id ? ' selected' : '') + '>' + esc(empLabel(e)) + (e.group ? ' · ' + esc(e.group) : '') + '</option>'; }).join('') + '</select>'
        + '<select id="rY" aria-label="ปี">' + [ty + 1, ty, ty - 1, ty - 2].map(function (y) { return '<option value="' + y + '"' + (q.rY === String(y) ? ' selected' : '') + '>ปี ' + (y + 543) + '</option>'; }).join('') + '</select>';
    }
    else if (q.rep === 'year') {
      var yy = +t.slice(0, 4); q.rYear = q.rYear || String(yy);
      ctl = '<select id="rYear" aria-label="ปี">' + [yy, yy - 1, yy - 2].map(function (y) { return '<option value="' + y + '"' + (q.rYear === String(y) ? ' selected' : '') + '>ปี ' + (y + 543) + '</option>'; }).join('') + '</select>';
    }
    else if (q.rep === 'year1' || q.rep === 'prob') {
      if (!q.mFrom) { q.mFrom = t.slice(0, 8) + '01'; q.mTo = msEnd(addMon(t.slice(0, 8) + '01', 1)); }
      q.mMode = q.mMode || 'range';
      ctl = '<select id="mMode" aria-label="แสดง"><option value="range"' + (q.mMode === 'range' ? ' selected' : '') + '>ครบในช่วงวันที่</option><option value="done"' + (q.mMode === 'done' ? ' selected' : '') + '>ครบแล้วทุกคน (ไม่จำกัดวันที่)</option><option value="wait"' + (q.mMode === 'wait' ? ' selected' : '') + '>ยังไม่ครบ (เรียงตามวันที่จะครบ)</option></select>'
        + '<label class="pchk"' + (q.mMode !== 'range' ? ' style="display:none"' : '') + '>ตั้งแต่ <input type="date" id="mFrom" value="' + q.mFrom + '"></label><label class="pchk"' + (q.mMode !== 'range' ? ' style="display:none"' : '') + '>ถึง <input type="date" id="mTo" value="' + q.mTo + '"></label>'
        + '<select id="rG" aria-label="แผนก"><option value="">ทุกแผนก</option>' + uniq(active().map(function (e) { return e.group; })).map(function (g) { return '<option' + (q.rG === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select>';
    }
    else if (q.rep !== 'docs') ctl = '<label class="pchk">ตั้งแต่ <input type="date" id="rFrom" value="' + q.rFrom + '"></label><label class="pchk">ถึง <input type="date" id="rTo" value="' + q.rTo + '"></label>';
    if (q.rep === 'leave') ctl += '<label class="pchk"><input type="checkbox" id="rAll"' + (q.rAll ? ' checked' : '') + '> แสดงทุกคน (รวมคนที่ไม่ได้ลา)</label>';
    $('main').innerHTML = '<h3>รายงาน / พิมพ์ PDF</h3><p class="lead">กด "พิมพ์ / บันทึก PDF" แล้วเลือกบันทึกเป็น PDF</p>'
      + '<div class="pchips hrep noprint" role="tablist" aria-label="เลือกรายงาน">' + REPS.map(function (c) { return '<button class="chip' + (q.rep === c[0] ? ' on' : '') + '" data-rep="' + c[0] + '" role="tab" aria-selected="' + (q.rep === c[0]) + '">' + c[1].replace(/ \((.+)\)$/, ' <small>($1)</small>') + '</button>'; }).join('') + '</div>'
      + '<div class="pbar noprint' + (q.rep === 'year' ? ' hybar' : '') + '">' + ctl + (q.rep === 'year'
        ? '<button class="btn btn-sm btn-primary" id="yXls">ดาวน์โหลด Excel</button><button class="btn btn-sm btn-line" id="yPdf">' + icon('print', 16) + ' ดาวน์โหลด PDF</button>'
        : '<button class="btn btn-sm btn-primary" id="rGo">ดูรายงาน</button><button class="btn btn-sm btn-line" id="rPrint">' + icon('print', 16) + ' พิมพ์ / บันทึก PDF</button>') + '</div><div id="rOut"></div>';
    on('[data-rep]', 'click', function (el) { q.rep = el.getAttribute('data-rep'); report(); }, $('main'));
    if (q.rep === 'year') {
      $('rYear').addEventListener('change', function () { q.rYear = v('rYear'); run(); });
      $('yXls').addEventListener('click', function () { yearFile('excel'); });
      $('yPdf').addEventListener('click', function () { yearFile('pdf'); });
      return run();
    }
    if ($('mMode')) {   // อายุงานครบ 1 ปี / ครบโปรเบชั่น: เปลี่ยนตัวเลือก = แสดงผลทันที
      ['mMode', 'mFrom', 'mTo', 'rG'].forEach(function (id) { $(id).addEventListener('change', function () { q[id] = v(id); if (id === 'mMode') return report(); if (q.mFrom && q.mTo) run(); }); });
    }
    var read = function () { ['rSt', 'rG', 'rB', 'rEmp', 'rFrom', 'rTo', 'rY', 'mMode', 'mFrom', 'mTo'].forEach(function (id) { if ($(id)) q[id] = v(id); }); if ($('rAll')) q.rAll = $('rAll').checked; };
    $('rGo').addEventListener('click', function () { read(); run(); });
    if (q.rep === 'card') cardBind(read);
    $('rPrint').addEventListener('click', function () {
      var old = document.title; document.title = 'HR_' + (REPS.filter(function (r) { return r[0] === q.rep; })[0] || [])[1] + '_' + t;
      window.print(); setTimeout(function () { document.title = old; }, 1500);
    });
    run();
  }
  function run() {
    var q = H.q, out = $('rOut');
    if (q.rep === 'card') return cardRun();
    if (q.rep === 'year') return yearRun();
    if (q.rep === 'leave' && q.rFrom < String(+H.data.today.slice(0, 4) - 1) + '-01-01') {
      out.innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังโหลด…</div>';
      return call('hrLeaves', state.token, q.rFrom, q.rTo).then(function (r) { out.innerHTML = r.ok ? leaveRep(r.leaves) : esc(r.error); }).catch(onServerError);
    }
    pageSize(q.rep === 'register' || q.rep === 'leave' ? 'landscape' : 'portrait');
    out.innerHTML = { year1: function () { return msRep(12); }, prob: function () { return msRep(3); }, register: regRep, profile: profRep, leave: function () { return leaveRep(H.data.leaves); }, docs: docRep, train: trainRep, move: moveRep }[q.rep]();
  }
  // ==================== อายุงานครบ 1 ปี / ครบโปรเบชั่น 3 เดือน (ผู้ใช้ขอ 8/12/69) ====================
  // วันที่ครบ = วันเริ่มงาน + 12 / 3 เดือน (วันที่เกินสิ้นเดือน = วันสุดท้ายของเดือน) · เฉพาะพนักงานที่ทำงานอยู่ (ไม่รวม Job)
  function addMon(iso, n) {
    var y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + n, d = +iso.slice(8, 10);
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    var last = new Date(y, m + 1, 0).getDate();
    return y + '-' + pad(m + 1) + '-' + pad(Math.min(d, last));
  }
  function msEnd(iso) { var y = +iso.slice(0, 4), m = +iso.slice(5, 7); return iso.slice(0, 8) + pad(new Date(y, m, 0).getDate()); }
  function dayGap(a, b) { return Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86400000); }
  function msRep(months) {
    var q = H.q, t = H.data.today, one = months === 12, title = one ? 'พนักงานอายุงานครบ 1 ปี' : 'พนักงานครบทดลองงาน (โปรเบชั่น) 3 เดือน';
    var pool = active().filter(function (e) { return !q.rG || e.group === q.rG; });
    var noStart = pool.filter(function (e) { return !/^\d{4}-\d{2}-\d{2}/.test(String(e.startDate || '')); });
    var rows = pool.filter(function (e) { return noStart.indexOf(e) < 0; }).map(function (e) { return { e: e, at: addMon(String(e.startDate).slice(0, 10), months) }; })
      .filter(function (r) { return q.mMode === 'done' ? r.at <= t : q.mMode === 'wait' ? r.at > t : r.at >= q.mFrom && r.at <= q.mTo; })
      .sort(function (a, b) { return q.mMode === 'done' ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at); });
    var done = rows.filter(function (r) { return r.at <= t; }).length;
    var body = '<table class="hrt"><thead><tr><th style="width:4%">ลำดับ</th><th style="width:7%">รูป</th><th>ชื่อ-นามสกุล</th><th>ตำแหน่ง</th><th>แผนก</th><th>ประเภทการจ้าง</th><th>วันเริ่มงาน</th><th>' + (one ? 'วันที่ครบ 1 ปี' : 'วันที่ครบ 3 เดือน') + '</th><th>อายุงานวันนี้</th><th>สถานะ</th></tr></thead><tbody>'
      + rows.map(function (r, i) {
        var e = r.e, g = dayGap(t, r.at);
        var st = g <= 0 ? '<span class="hst ok">✓ ครบแล้ว' + (g < 0 && q.mMode !== 'done' ? '' : g === 0 ? ' (วันนี้)' : '') + '</span>' : '<span class="hst wait">⏳ อีก ' + g + ' วัน</span>';
        return '<tr' + (g === 0 ? ' class="hmsnow"' : '') + '><td class="c">' + (i + 1) + '</td><td class="c">' + photo(e, 'hrimg') + '</td><td><b>' + esc(e.fullName) + '</b>' + (e.nickname ? ' (' + esc(e.nickname) + ')' : '') + (e.code ? '<div class="ssm">' + esc(e.code) + '</div>' : '') + '</td>'
          + '<td>' + esc(e.position) + '</td><td>' + esc(e.group) + '</td><td>' + esc(e.empType) + '</td><td class="c">' + thDate(e.startDate) + '</td><td class="c b">' + thDate(r.at) + '</td><td>' + esc(tenure(e)) + '</td><td class="c">' + st + '</td></tr>';
      }).join('') + (rows.length ? '' : '<tr><td colspan="10" class="c muted" style="padding:20px">' + (q.mMode === 'range' ? 'ไม่มีพนักงานที่' + (one ? 'อายุงานครบ 1 ปี' : 'ครบ 3 เดือน') + 'ในช่วงวันที่นี้ — ลองขยายช่วงวันที่' : q.mMode === 'done' ? 'ยังไม่มีพนักงานที่ครบ' : 'ทุกคนครบแล้ว') + '</td></tr>') + '</tbody></table>'
      + (noStart.length ? '<div class="hmsno noprint">⚠️ ไม่มีวันเริ่มงาน ' + noStart.length + ' คน — คำนวณไม่ได้: ' + noStart.map(function (e) { return esc(e.nickname || e.fullName); }).join(', ') + ' (เพิ่มวันเริ่มงานในทะเบียนพนักงาน)</div>' : '');
    var info = (q.mMode === 'range' ? '<span>ครบในช่วง <b>' + thDate(q.mFrom) + ' – ' + thDate(q.mTo) + '</b></span>' : '<span><b>' + (q.mMode === 'done' ? 'ครบแล้วทุกคน' : 'ยังไม่ครบ') + '</b></span>')
      + (q.rG ? '<span>แผนก <b>' + esc(q.rG) + '</b></span>' : '') + '<span>รวม <b>' + rows.length + '</b> คน' + (q.mMode === 'range' ? ' · ครบแล้ว ' + done + ' · ยังไม่ครบ ' + (rows.length - done) : '') + '</span>' + printedAt();
    return wrap(title, info, '', body);
  }
  function logoHtml() { var l = document.querySelector('.brand-logo'); return l ? '<img class="slogo" src="' + l.src + '" alt="">' : ''; }
  function wrap(title, info, fm, body) {
    var head = '<div class="shead">' + logoHtml() + '<div class="sco"><b>' + COMPANY_TH + '</b><span>' + COMPANY_EN + ' · ฝ่ายบุคคล</span></div><div class="stitle">' + title + '</div>'
      + (fm ? '<div class="sfm">' + esc(fm).replace(' วันที่', '<br>วันที่') + '</div>' : '<div></div>') + '</div>' + (info ? '<div class="sinfo">' + info + '</div>' : '');
    return '<div class="sreport"><table class="rwrap"><thead><tr><td>' + head + '</td></tr></thead><tbody><tr><td>' + body + '</td></tr></tbody></table></div>';
  }
  function printedAt() { var n = new Date(); return '<span>พิมพ์เมื่อ ' + dd(H.data.today) + ' ' + pad(n.getHours()) + ':' + pad(n.getMinutes()) + ' น.</span>'; }
  function regRep() {
    var q = H.q, rows = H.data.emps.filter(function (e) { return (q.rSt === 'all' || e.status !== 'ลาออก') && (!q.rG || e.group === q.rG) && (!q.rB || e.building === q.rB); });
    var f = rows.filter(function (e) { return e.gender === 'หญิง'; }).length, m = rows.filter(function (e) { return e.gender === 'ชาย'; }).length;
    var body = '<table class="hrt"><thead><tr><th style="width:3%">ลำดับ<br><small>No.</small></th><th style="width:5%">อาคาร</th><th style="width:7%">รูป</th><th style="width:15%">ชื่อ-นามสกุล<br><small>Full Name</small></th><th style="width:3.5%">หญิง</th><th style="width:3.5%">ชาย</th>'
      + '<th style="width:7%">ชื่อเล่น<br><small>Nickname</small></th><th style="width:5%">สัญชาติ</th><th style="width:5%">ศาสนา</th><th style="width:17%">ที่อยู่ ตามทะเบียนบ้าน</th><th style="width:17%">ที่อยู่ ปัจจุบัน</th><th style="width:8%">ตำแหน่ง<br><small>Position</small></th><th style="width:5%">แผนก</th></tr></thead><tbody>'
      + rows.map(function (e, i) {
        return '<tr><td class="c">' + (i + 1) + '</td><td class="c">' + esc(e.building || '') + '</td><td class="c">' + photo(e, 'hrimg') + '</td><td><b>' + esc(e.fullName) + '</b>' + (e.code ? '<div class="ssm">' + esc(e.code) + '</div>' : '') + '</td>'
          + '<td class="c">' + (e.gender === 'หญิง' ? '1' : '') + '</td><td class="c">' + (e.gender === 'ชาย' ? '1' : '') + '</td><td>' + esc(e.nickname) + '</td><td>' + esc(e.nationality) + '</td><td>' + esc(e.religion) + '</td>'
          + '<td>' + esc(e.addrReg) + '</td><td>' + esc(e.addrNow) + '</td><td>' + esc(e.position) + (e.status !== 'ทำงาน' ? '<div class="ssm">' + esc(e.status) + '</div>' : '') + '</td><td>' + esc(e.group) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="4" class="r">รวม ' + rows.length + ' คน</td><td class="c">' + f + '</td><td class="c">' + m + '</td><td colspan="7"></td></tr></tfoot></table>';
    return wrap('ทะเบียนประวัติพนักงาน (Employee Profile Record)', [q.rG ? '<span>แผนก <b>' + esc(q.rG) + '</b></span>' : '', q.rB ? '<span>อาคาร <b>' + esc(q.rB) + '</b></span>' : ''].join('') + printedAt(), H.data.settings.fmRegister, body);
  }
  function profRep() {
    var e = emp(H.q.rEmp) || H.data.emps[0]; if (!e) return '<div class="panel">ยังไม่มีพนักงาน</div>';
    H.q.rEmp = e.id;
    var y = H.data.today.slice(0, 4), used = {};
    H.data.leaves.filter(function (l) { return l.empId === e.id && l.dateFrom.slice(0, 4) === y && l.status !== 'ไม่อนุมัติ'; }).forEach(function (l) { used[l.type] = r2((used[l.type] || 0) + (l.type === 'late' ? 1 : hrsOf(l))); });
    var r = function (k, val) { return '<tr><th>' + k + '</th><td>' + esc(val || '-') + '</td></tr>'; };
    var dc = H.data.docs.filter(function (d) { return d.empId === e.id; });
    var tr = H.data.trainings.filter(function (t) { return t.attendees.indexOf(e.id) >= 0; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var ds = H.data.disc.filter(function (x) { return x.empId === e.id; });
    var body = '<div class="hpr"><div>' + photo(e, 'hprimg') + '</div><table class="hkt">' + r('ชื่อ-นามสกุล', e.fullName) + r('ชื่อเล่น', e.nickname) + r('รหัสพนักงาน', e.code) + r('ตำแหน่ง', e.position) + r('แผนก / อาคาร', [e.group, e.building].filter(String).join(' / '))
      + r('ประเภทการจ้าง', e.empType) + r('วันเริ่มงาน', e.startDate ? thDate(e.startDate) : '') + r('อายุงาน', tenure(e)) + r('สิทธิ์ลาพักร้อนปี ' + (+H.data.today.slice(0, 4) + 543), vacNote(e, H.data.today.slice(0, 4))) + r('สถานะ', e.status + (e.endDate ? ' ' + thDate(e.endDate) : '')) + '</table></div>'
      + '<h5 class="hh">ข้อมูลส่วนตัว</h5><table class="hkt full">' + r('เพศ', e.gender) + r('สัญชาติ / ศาสนา', [e.nationality, e.religion].filter(String).join(' / ')) + r('วันเกิด', e.birthDate ? thDate(e.birthDate) : '') + r('อายุ', ageOf(e.birthDate))
      + r('เลขบัตรประชาชน / พาสปอร์ต', e.idNo) + r('เบอร์โทร', e.phone) + r('วุฒิการศึกษา', e.education) + r('ที่อยู่ตามทะเบียนบ้าน', e.addrReg) + r('ที่อยู่ปัจจุบัน', e.addrNow)
      + r('ผู้ติดต่อฉุกเฉิน', [e.emergencyName, e.emergencyPhone].filter(String).join(' · ')) + '</table>'
      + '<h5 class="hh">เอกสาร</h5><table class="hrt sm"><thead><tr><th>ประเภท</th><th>เลขที่</th><th>วันที่ออก</th><th>วันหมดอายุ</th></tr></thead><tbody>' + (dc.map(function (d) { return '<tr><td>' + esc(DT[d.type] || d.type) + '</td><td>' + esc(d.number) + '</td><td>' + dd(d.issueDate) + '</td><td>' + dd(d.expiryDate) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="c muted">-</td></tr>') + '</tbody></table>'
      + '<h5 class="hh">สรุปการลา ปี ' + (+y + 543) + ' (ชั่วโมง · มาสาย = ครั้ง)</h5><table class="hrt sm"><thead><tr>' + ['sick', 'personal', 'unpaid', 'vacation', 'birthday', 'maternity', 'paternity', 'ordain', 'absent', 'late'].map(function (k) { return '<th>' + LT[k] + '</th>'; }).join('') + '</tr></thead><tbody><tr>'
      + ['sick', 'personal', 'unpaid', 'vacation', 'birthday', 'maternity', 'paternity', 'ordain', 'absent', 'late'].map(function (k) { var qq = quotaOf(e, k, y); return '<td class="c">' + r2(used[k] || 0) + (qq ? ' / ' + r2(qq) : '') + '</td>'; }).join('') + '</tr></tbody></table>'
      + '<h5 class="hh">ประวัติการอบรม</h5><table class="hrt sm"><thead><tr><th>วันที่</th><th>หลักสูตร</th><th>ชั่วโมง</th><th>วิทยากร</th></tr></thead><tbody>' + (tr.map(function (t) { return '<tr><td>' + dd(t.date) + '</td><td>' + esc(t.title) + '</td><td class="c">' + t.hours + '</td><td>' + esc(t.trainer) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="c muted">-</td></tr>') + '</tbody></table>'
      + (ds.length ? '<h5 class="hh">วินัย / ใบเตือน</h5><table class="hrt sm"><thead><tr><th>วันที่</th><th>ระดับ</th><th>เหตุผล</th></tr></thead><tbody>' + ds.map(function (x) { return '<tr><td>' + dd(x.date) + '</td><td>' + esc(DL[x.level]) + '</td><td>' + esc(x.reason) + '</td></tr>'; }).join('') + '</tbody></table>' : '');
    return wrap('ประวัติพนักงาน', printedAt(), H.data.settings.fmProfile, body);
  }
  function leaveRep(all) {
    var q = H.q, from = q.rFrom, to = q.rTo, quotas = H.data.settings.quotaMap || {};
    var ks = ['sick', 'personal', 'unpaid', 'vacation', 'birthday', 'maternity', 'paternity', 'ordain', 'other', 'absent', 'late'];
    var sum = {};
    all.filter(function (l) { return l.status !== 'ไม่อนุมัติ' && l.dateFrom <= to && (l.dateTo || l.dateFrom) >= from; }).forEach(function (l) {
      sum[l.empId] = sum[l.empId] || {}; var k = ks.indexOf(l.type) >= 0 ? l.type : 'other';
      sum[l.empId][k] = r2((sum[l.empId][k] || 0) + (l.type === 'late' ? 1 : hrsOf(l)));   // ชั่วโมง · มาสาย = ครั้ง
      if (l.type === 'late') sum[l.empId].min = (sum[l.empId].min || 0) + (Number(l.minutes) || 0);
    });
    var rows = H.data.emps.filter(function (e) { return sum[e.id] || (q.rAll && e.status !== 'ลาออก'); });   // ค่าเริ่มต้น: เฉพาะคนที่มีการลา
    var oneYear = from.slice(0, 4) === to.slice(0, 4) && loadedYear(from.slice(0, 4));   // คงเหลือ = สิทธิ์ทั้งปีของปีนั้น
    var body = '<table class="hrt"><thead><tr><th>ลำดับ</th><th>รูป</th><th>ชื่อ-นามสกุล</th><th>ตำแหน่ง</th><th>แผนก</th>' + ks.map(function (k) { return '<th class="c">' + LT[k] + (k === 'vacation' ? '<br><small>สิทธิ์รายคน (ชม.)</small>' : quotas[k] && k !== 'late' && k !== 'absent' ? '<br><small>สิทธิ์ ' + r2(quotas[k]) + ' ชม.</small>' : k === 'late' ? '<br><small>ครั้ง</small>' : '<br><small>ชม.</small>') + '</th>'; }).join('') + '<th class="c">รวมชั่วโมงลา</th></tr></thead><tbody>'
      + rows.map(function (e, i) {
        var s = sum[e.id] || {}, tot = ks.filter(function (k) { return k !== 'late'; }).reduce(function (a, k) { return a + (s[k] || 0); }, 0);
        return '<tr><td class="c">' + (i + 1) + '</td><td class="c">' + photo(e, 'hrimg') + '</td><td>' + esc(e.fullName) + (e.nickname ? ' (' + esc(e.nickname) + ')' : '') + '</td><td>' + esc(e.position) + '</td><td>' + esc(e.group) + '</td>'
          + ks.map(function (k) {
            var n = s[k] || 0, qq = oneYear ? quotaOf(e, k, from.slice(0, 4)) : null, rem = qq != null ? qq - usedOf(e.id, k, from.slice(0, 4)) : null;
            return '<td class="c' + (rem != null && rem < 0 ? ' neg b' : '') + '">' + (n ? r2(n) + (k === 'late' ? ' ครั้ง' + (s.min ? '<br><small>' + s.min + ' นาที</small>' : '') : '') : '')
              + (rem != null ? '<br><small>' + (rem < 0 ? 'เกิน ' + r2(-rem) : 'เหลือ ' + r2(rem)) + '</small>' : '') + '</td>';
          }).join('') + '<td class="c b">' + (tot ? fh(tot) : '') + '</td></tr>';
      }).join('') + (rows.length ? '' : '<tr><td colspan="' + (ks.length + 6) + '" class="c muted" style="padding:20px">ไม่มีการลาในช่วงวันที่นี้</td></tr>') + '</tbody></table>';
    return wrap('สรุปการลา ขาดงาน มาสาย รายบุคคล', '<span>ช่วงวันที่ <b>' + thDate(from) + ' – ' + thDate(to) + '</b></span><span>' + (q.rAll ? 'พนักงานทุกคน' : 'เฉพาะคนที่มีการลา') + ' <b>' + rows.length + '</b> คน</span>' + printedAt(), H.data.settings.fmLeave, body);
  }
  // ==================== สรุปการลาประจำปี แบบไฟล์ Excel ของ HR (ผู้ใช้ขอ 3/12/69, hryear.js) ====================
  // ม.ค.–พ.ย. 69 = ตัวเลขจากไฟล์ที่นำเข้า (แท็บ "สรุปการลารายเดือน (นำเข้าไฟล์)") · เดือนอื่น = ใบลาที่อนุมัติในระบบ · รวมเป็นวันคิด 8 ชม. = 1 วัน
  function yearName() { return 'HR_สรุปการลาปี_' + (+(H.q.rYear || H.data.today.slice(0, 4)) + 543); }
  function yearRun() {
    var q = H.q, out = $('rOut'), y = q.rYear || H.data.today.slice(0, 4);
    if (!window.HRYEAR) { out.innerHTML = '<div class="panel">โหลดหน้ารายงานไม่ครบ — กดรีเฟรชหน้าเว็บแล้วลองใหม่</div>'; return; }
    var yd = H.yearData;
    if (yd && yd.y === y && Date.now() - yd.at < 60000) { HRYEAR.mount(out, yd.d, H.photos); return; }
    out.innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังดึงข้อมูลการลาทั้งปี…</div>';
    var seq = (H.yearSeq = (H.yearSeq || 0) + 1);
    call('hrLeaveYear', state.token, y).then(function (r) {
      if (seq !== H.yearSeq || state.page !== 'h_rep' || H.q.rep !== 'year') return;
      if (!r || !r.ok) { out.innerHTML = '<div class="panel">' + esc((r && r.error) || 'โหลดข้อมูลไม่ได้') + '</div>'; return; }
      H.yearData = { y: y, at: Date.now(), d: r };
      HRYEAR.mount(out, r, H.photos);
    }).catch(onServerError);
  }
  function yearFile(kind) {
    var yd = H.yearData, y = H.q.rYear || H.data.today.slice(0, 4);
    if (!window.HRYEAR || !yd || yd.y !== y) { toast('รอให้ตารางขึ้นก่อน แล้วกดอีกครั้ง'); return null; }
    var go = function (ph) { return kind === 'pdf' ? HRYEAR.pdf(yd.d, ph, yearName()) : HRYEAR.excel(yd.d, ph, yearName()); };
    if (H.photosLoaded && Object.keys(H.photos || {}).length) return go(H.photos);
    return call('hrPhotos', state.token).then(function (r) { if (r && r.ok) { H.photos = r.photos; H.photosLoaded = true; } return go(H.photos || {}); }).catch(function () { return go(H.photos || {}); });
  }
  H.exportPdf = function (page) { return page === 'h_rep' && H.q.rep === 'year' ? (yearFile('pdf') || true) : null; };

  // ==================== บัตรบันทึกการลา FM-HR-01-12 (ผู้ใช้ส่งแบบฟอร์ม Excel 30/11/69) ====================
  // เปิดดูทุกครั้ง = ดึงข้อมูลพนักงาน + การลาของปีนั้นจากระบบใหม่ (ไม่ใช้ของที่ค้างในหน้า) · นับเฉพาะใบลาที่อนุมัติแล้ว
  // ค้นหาพนักงานในบัตรบันทึกการลา (ผู้ใช้ขอ 30/11/69): พิมพ์แล้วกรองรายชื่อ เลือกคนแรกที่ตรงและแสดงบัตรทันที · เปลี่ยนชื่อ / ปี = แสดงทันที (ไม่ต้องกดดูรายงาน)
  function cardNorm(t) { return String(t || '').toLowerCase().replace(/[\s.()\-_/·]+/g, '').replace(/[ัิ-ฺ็-๎]/g, ''); }
  function cardKey(e) { return cardNorm([e.fullName, e.nickname, e.code, e.group, e.position].join(' ')); }
  function cardBind(read) {
    var sel = $('rEmp'), qi = $('rQ'), tm = null, go = function () { read(); run(); };
    sel.addEventListener('change', go); $('rY').addEventListener('change', go);
    qi.addEventListener('input', function () {
      var k = cardNorm(qi.value), first = null, n = 0;
      Array.prototype.forEach.call(sel.options, function (o) {
        var hit = o.value === '*' ? !k : (!k || o.getAttribute('data-k').indexOf(k) >= 0);
        o.hidden = !hit; o.disabled = !hit; if (hit && o.value !== '*') { n++; if (!first) first = o; }
      });
      qi.classList.toggle('none', !!k && !n);
      qi.title = k ? (n ? 'พบ ' + n + ' คน' : 'ไม่พบชื่อนี้') : '';
      clearTimeout(tm);
      if (!k || !first || (sel.selectedOptions[0] && !sel.selectedOptions[0].hidden && sel.value !== '*')) return;
      tm = setTimeout(function () { sel.value = first.value; go(); }, 350);
    });
    qi.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); var o = Array.prototype.filter.call(sel.options, function (x) { return !x.hidden && x.value !== '*'; })[0]; if (o) { clearTimeout(tm); sel.value = o.value; go(); } } });
  }
  // พิมพ์ = 1 คน 1 หน้าเสมอ (ผู้ใช้ขอ 30/11/69): ซ่อนส่วนอื่นตอนพิมพ์ + ย่อบัตรเองถ้าสูงเกินกระดาษ A4 (พื้นที่พิมพ์ ~276 มม.)
  if (!window.__hcFit) {
    window.__hcFit = 1;
    window.addEventListener('beforeprint', function () {
      Array.prototype.forEach.call(document.querySelectorAll('.hlcard'), function (c) { c.style.zoom = ''; var h = c.scrollHeight, max = 990; if (h > max) c.style.zoom = String(Math.floor(max / h * 100) / 100); });
    });
    window.addEventListener('afterprint', function () { Array.prototype.forEach.call(document.querySelectorAll('.hlcard'), function (c) { c.style.zoom = ''; }); });
  }
  function cardRun() {
    var q = H.q, out = $('rOut'), y = q.rY || H.data.today.slice(0, 4);
    pageSize('portrait');
    out.innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังดึงข้อมูลการลาล่าสุด…</div>';
    var seq = (H.cardSeq = (H.cardSeq || 0) + 1);
    Promise.all([call('hrLoad', state.token), call('hrLeaves', state.token, y + '-01-01', y + '-12-31')]).then(function (a) {
      if (seq !== H.cardSeq || state.page !== 'h_rep' || H.q.rep !== 'card') return;
      var d = a[0], r = a[1];
      if (d && d.emps) { H.data = d; H.idx = {}; d.emps.concat(d.jobs || []).forEach(function (e) { H.idx[e.id] = e; }); }
      if (!r || !r.ok) { out.innerHTML = '<div class="panel">' + esc((r && r.error) || 'โหลดข้อมูลไม่ได้') + '</div>'; return; }
      var list = q.rEmp === '*' ? active() : [emp(q.rEmp) || active()[0]].filter(Boolean);
      if (q.rEmp !== '*' && list[0]) q.rEmp = list[0].id;
      var n = new Date();
      var ids = {}; list.forEach(function (e) { ids[e.id] = 1; });
      var mine = r.leaves.filter(function (l) { return ids[l.empId] && l.type !== 'late' && String(l.dateFrom).slice(0, 4) === y; });
      var ok = mine.filter(function (l) { return l.status === 'อนุมัติ'; }).length, wait = mine.filter(function (l) { return l.status === 'รออนุมัติ'; }).length;
      out.innerHTML = '<div class="hcnote noprint">✓ ข้อมูลล่าสุด ณ ' + pad(n.getHours()) + ':' + pad(n.getMinutes()) + ' น. · ปี ' + (+y + 543) + ' · ลงในบัตร ' + ok + ' ใบ (เฉพาะที่อนุมัติแล้ว ไม่รวมมาสาย)'
        + (wait ? ' · <b>⏳ รออนุมัติอีก ' + wait + ' ใบ ยังไม่ลงในบัตร</b>' : '') + (ok ? '' : ' · ยังไม่มีใบลาที่อนุมัติในปีนี้ — พิมพ์เป็นบัตรเปล่าได้') + '<br>ช่องลายมือชื่อเว้นไว้ให้เซ็นบนกระดาษ · กด "พิมพ์ / บันทึก PDF" ด้านบน</div>'
        + (list.map(function (e) { return cardHtml(e, y, r.leaves); }).join('') || '<div class="panel">ยังไม่มีพนักงาน</div>');
    }).catch(onServerError);
  }
  // ช่วงวันที่สั้น ๆ ให้อยู่ในช่องเดียว: "12–13 เม.ย. 69" / "28 เม.ย.–2 พ.ค. 69"
  var THM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function cardRange(a, b) {
    var p = function (x) { return { d: +x.slice(8, 10), m: +x.slice(5, 7) - 1, y: String(+x.slice(0, 4) + 543).slice(2) }; }, A = p(a), B = p(b);
    if (A.y !== B.y) return A.d + ' ' + THM[A.m] + A.y + '–' + B.d + ' ' + THM[B.m] + B.y;
    return A.d + (A.m !== B.m ? ' ' + THM[A.m] : '') + '–' + B.d + ' ' + THM[B.m] + ' ' + B.y;
  }
  function nextWorkDay(iso) { var dh = dayHrs(), d = iso; for (var i = 0; i < 14; i++) { d = addDays(d, 1); var w = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay(); if (dh[w] > 0) return d; } return addDays(iso, 1); }
  var CARD_COL = { personal: 'ก', sick: 'ป', vacation: 'พ', absent: 'ข' };
  function cardHtml(e, y, all) {
    var std = stdH(), th = function (iso) { return iso ? (window.thDay ? thDay(iso) : dd(iso)) : ''; };
    var lv = all.filter(function (l) { return l.empId === e.id && l.status === 'อนุมัติ' && l.type !== 'late' && String(l.dateFrom).slice(0, 4) === y; })
      .sort(function (a, b) { return String(a.dateFrom).localeCompare(String(b.dateFrom)) || String(a.createdAt).localeCompare(String(b.createdAt)); });
    var cum = { personal: 0, sick: 0, vacation: 0, absent: 0 };
    var rows = lv.map(function (l) {
      var h = hrsOf(l); if (cum[l.type] != null) cum[l.type] = r2(cum[l.type] + h);
      var back = Number(l.minutes) > 0 ? l.dateFrom : nextWorkDay(l.dateTo || l.dateFrom), multi = l.dateTo && l.dateTo !== l.dateFrom;
      var why = (CARD_COL[l.type] ? '' : LT[l.type] || l.type) + (l.reason ? (CARD_COL[l.type] ? '' : ' · ') + l.reason : '');
      if (l.type === 'absent' && !l.reason) why = 'ขาดงาน';
      return '<tr><td class="c' + (multi ? ' rg' : '') + '" title="' + esc(th(l.dateFrom) + (multi ? ' – ' + th(l.dateTo) : '')) + '">' + (multi ? cardRange(l.dateFrom, l.dateTo) : th(l.dateFrom)) + '</td><td class="c">' + th(back) + '</td><td class="c b">' + r2(h) + '</td>'
        + ['personal', 'sick', 'vacation', 'absent'].map(function (k) { return '<td class="c' + (l.type === k ? ' on' : '') + '">' + (l.type === k || cum[k] ? r2(cum[k]) : '') + '</td>'; }).join('')
        + '<td></td><td></td><td></td><td></td><td class="why" title="' + esc(why) + '">' + esc(why) + '</td></tr>';
    });
    var PER = 30, pages = [], i = 0;
    do { pages.push(rows.slice(i, i + PER)); i += PER; } while (i < rows.length);
    var qd = function (k) { var h = quotaOf(e, k, y); return h == null ? null : h; };
    var vac = qd('vacation'), vd = vac == null ? null : Math.floor(vac / std + 1e-9), vh = vac == null ? null : r2(vac - vd * std);
    var dayTxt = function (k, label) { var h = qd(k); return label + ' ' + (h == null ? '–' : r2(h / std) + ' วัน (' + r2(h) + ' ชม.)') + '/ปี'; };
    var et = String(e.empType || ''), daily = /รายวัน/.test(et), monthly = /รายเดือน/.test(et);
    var fm = H.data.settings.fmCard || 'FM-HR-01-12 Rev.00 เริ่มใช้วันที่ 1/11/2025';
    var left = function (k) { var h = qd(k); if (h == null) return ''; var rem = r2(h - cum[k]); return '<span>' + LT[k] + ' ใช้ ' + r2(cum[k]) + ' / ' + r2(h) + ' ชม. · <b class="' + (rem < 0 ? 'neg' : '') + '">' + (rem < 0 ? 'เกิน ' + r2(-rem) : 'เหลือ ' + r2(rem)) + ' ชม.</b></span>'; };
    return pages.map(function (pr, pi) {
      var blanks = ''; for (var b = pr.length; b < PER; b++) blanks += '<tr class="blank"><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
      return '<div class="hlcard">'
        + '<div class="hc-top">' + logoHtml().replace('slogo', 'hc-logo') + '<div class="hc-co"><b>' + COMPANY_TH + '</b><span>' + COMPANY_EN + '</span><span>62/54-56 หมู่ 3 ตำบลคลองหนึ่ง อำเภอคลองหลวง จังหวัดปทุมธานี 12120</span><span>โทรศัพท์ 02-1931799</span></div>'
        + '<div class="hc-fm"><span>' + esc(fm) + '</span><b>ประจำปี ' + (+y + 543) + '</b>' + (pages.length > 1 ? '<small>แผ่นที่ ' + (pi + 1) + ' / ' + pages.length + '</small>' : '') + '</div></div>'
        + '<div class="hc-title">บัตรบันทึกการลา</div>'
        + '<div class="hc-info"><div class="hc-kv">'
        + '<div><span>ชื่อ - สกุล :</span><b>' + esc(e.fullName) + (e.nickname ? ' (' + esc(e.nickname) + ')' : '') + '</b></div><div><span>ตำแหน่ง :</span><b>' + esc(e.position || '') + '</b></div>'
        + '<div><span>วันที่เริ่มปฏิบัติงาน :</span><b>' + th(e.startDate) + '</b></div><div><span>แผนก :</span><b>' + esc([e.group, e.building].filter(Boolean).join(' / ')) + '</b></div>'
        + '<div><span>ที่อยู่บริษัท :</span><b>62/54-56 ม.3 ต.คลองหนึ่ง อ.คลองหลวง ปทุมธานี</b></div><div><span>ลาออก :</span><b>' + (e.endDate ? th(e.endDate) : '') + '</b></div>'
        + '<div><span>เบอร์โทรศัพท์ :</span><b>' + esc(e.phone || '') + '</b></div><div class="hc-pay"><span>' + (daily ? '☑' : '☐') + ' รายวัน</span><span>' + (monthly ? '☑' : '☐') + ' รายเดือน</span></div>'
        + '<div class="hc-q"><span>ลาพักผ่อนได้ <u>' + (vd == null ? '&nbsp;–&nbsp;' : vd) + '</u> วัน <u>' + (vh == null ? '&nbsp;–&nbsp;' : vh) + '</u> ชั่วโมง</span><span>' + dayTxt('sick', 'ลาป่วย') + '</span><span>' + dayTxt('personal', 'ลากิจ') + '</span></div>'
        + '</div><div class="hc-ph">' + photo(e, 'hc-img') + '</div></div>'
        + '<table class="hc-t"><colgroup><col style="width:10.5%"><col style="width:9.5%"><col style="width:7%"><col style="width:5%"><col style="width:5%"><col style="width:5%"><col style="width:5%"><col style="width:6%"><col style="width:9.5%"><col style="width:9.5%"><col style="width:9%"><col></colgroup>'
        + '<thead><tr><th rowspan="2">วันที่เริ่มลา</th><th>กำหนดวันมา</th><th>ลาครั้งนี้</th><th colspan="5"><u>รวมลาตั้งแต่ต้นปี</u> <small>(ชม.)</small></th><th>ลายมือชื่อ</th><th>ลายมือชื่อ</th><th>ลายมือชื่อ</th><th rowspan="2">สาเหตุที่ลา</th></tr>'
        + '<tr><th>ปฏิบัติงาน</th><th>(ชั่วโมง)</th><th>ก</th><th>ป</th><th>พ</th><th>ข</th><th>W-F-H</th><th>พนักงาน</th><th>หัวหน้างาน</th><th>กรรมการ</th></tr></thead>'
        + '<tbody>' + pr.join('') + blanks + '</tbody></table>'
        + (pi === pages.length - 1 ? '<div class="hc-sum">' + ['sick', 'personal', 'vacation'].map(left).filter(Boolean).join('') + (cum.absent ? '<span>ขาดงาน ' + r2(cum.absent) + ' ชม.</span>' : '') + '<span class="muted">พิมพ์เมื่อ ' + th(H.data.today) + '</span></div>' : '')
        + '<div class="hc-note"><b>หมายเหตุ :</b><div>- พนักงานต้องยื่นใบลากิจ, ลาคลอด, ลาอุปสมบท ล่วงหน้า เมื่อได้รับอนุมัติจึงหยุดงานได้<br>- ลาพักผ่อนห้ามลาติดต่อกันเกิน 2 วันทำการ &nbsp; ก = ลากิจ &nbsp; ป = ลาป่วย &nbsp; พ = ลาพักผ่อน &nbsp; ข = ขาดงาน · หน่วยเป็นชั่วโมง (1 วัน = ' + std + ' ชม.)</div></div>'
        + '</div>';
    }).join('');
  }
  function docRep() {
    var t = H.data.today, alert = Number(H.data.settings.alertDays) || 60;
    var rows = H.data.docs.filter(function (d) { var e = emp(d.empId); return e && e.status !== 'ลาออก' && d.expiryDate && days(t, d.expiryDate) <= alert; }).sort(function (a, b) { return String(a.expiryDate).localeCompare(String(b.expiryDate)); });
    var body = '<table class="hrt"><thead><tr><th>ลำดับ</th><th>ชื่อ-นามสกุล</th><th>ตำแหน่ง</th><th>ประเภทเอกสาร</th><th>เลขที่</th><th>วันหมดอายุ</th><th>สถานะ</th></tr></thead><tbody>'
      + (rows.map(function (d, i) { var e = emp(d.empId), left = days(t, d.expiryDate); return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(e.fullName) + '</td><td>' + esc(e.position) + '</td><td>' + esc(DT[d.type] || d.type) + '</td><td>' + esc(d.number) + '</td><td class="c">' + dd(d.expiryDate) + '</td><td class="c ' + (left < 0 ? 'neg b' : 'warn') + '">' + (left < 0 ? 'หมดแล้ว ' + (-left) + ' วัน' : 'อีก ' + left + ' วัน') + '</td></tr>'; }).join('') || '<tr><td colspan="7" class="c muted">ไม่มีเอกสารที่หมดอายุใน ' + alert + ' วัน</td></tr>') + '</tbody></table>';
    return wrap('รายงานเอกสารพนักงานหมดอายุ / ใกล้หมดอายุ', '<span>ภายใน <b>' + alert + ' วัน</b></span>' + printedAt(), '', body);
  }
  function trainRep() {
    var q = H.q, rows = H.data.trainings.filter(function (t) { return t.date >= q.rFrom && t.date <= q.rTo; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var per = {}; rows.forEach(function (t) { t.attendees.forEach(function (id) { per[id] = (per[id] || 0) + (Number(t.hours) || 0); }); });
    var body = '<h5 class="hh">หลักสูตร (' + rows.length + ')</h5><table class="hrt"><thead><tr><th>วันที่</th><th>หลักสูตร</th><th>ประเภท</th><th>วิทยากร</th><th class="c">ชั่วโมง</th><th class="c">ผู้เข้าอบรม</th><th class="c">คน-ชั่วโมง</th></tr></thead><tbody>'
      + (rows.map(function (t) { return '<tr><td>' + dd(t.date) + '</td><td>' + esc(t.title) + '</td><td>' + esc(t.kind) + '</td><td>' + esc(t.trainer) + '</td><td class="c">' + t.hours + '</td><td class="c">' + t.attendees.length + '</td><td class="c">' + (t.hours * t.attendees.length) + '</td></tr>'; }).join('') || '<tr><td colspan="7" class="c muted">-</td></tr>') + '</tbody></table>'
      + '<h5 class="hh">ชั่วโมงอบรมรายบุคคล</h5><table class="hrt"><thead><tr><th>ชื่อ-นามสกุล</th><th>ตำแหน่ง</th><th>แผนก</th><th class="c">ชั่วโมงรวม</th></tr></thead><tbody>'
      + active().map(function (e) { return '<tr><td>' + esc(e.fullName) + '</td><td>' + esc(e.position) + '</td><td>' + esc(e.group) + '</td><td class="c' + (per[e.id] ? '' : ' muted') + '">' + (per[e.id] || 0) + '</td></tr>'; }).join('') + '</tbody></table>';
    return wrap('รายงานการอบรม', '<span>ช่วงวันที่ <b>' + thDate(q.rFrom) + ' – ' + thDate(q.rTo) + '</b></span>' + printedAt(), '', body);
  }
  function moveRep() {
    var q = H.q, ins = H.data.emps.filter(function (e) { return e.startDate && e.startDate >= q.rFrom && e.startDate <= q.rTo; }), outs = H.data.emps.filter(function (e) { return e.status === 'ลาออก' && e.endDate && e.endDate >= q.rFrom && e.endDate <= q.rTo; });
    var tb = function (rows, k, extra) { return '<table class="hrt"><thead><tr><th>ลำดับ</th><th>ชื่อ-นามสกุล</th><th>ตำแหน่ง</th><th>แผนก</th><th>วันที่</th>' + (extra ? '<th>เหตุผล</th>' : '') + '</tr></thead><tbody>' + (rows.map(function (e, i) { return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(e.fullName) + '</td><td>' + esc(e.position) + '</td><td>' + esc(e.group) + '</td><td>' + dd(e[k]) + '</td>' + (extra ? '<td>' + esc(e.endReason) + '</td>' : '') + '</tr>'; }).join('') || '<tr><td colspan="6" class="c muted">-</td></tr>') + '</tbody></table>'; };
    return wrap('รายงานพนักงานเข้า-ออก', '<span>ช่วงวันที่ <b>' + thDate(q.rFrom) + ' – ' + thDate(q.rTo) + '</b></span><span>เข้าใหม่ <b>' + ins.length + '</b> · ลาออก <b>' + outs.length + '</b> · ปัจจุบัน <b>' + active().length + '</b> คน</span>' + printedAt(), '',
      '<h5 class="hh">พนักงานเข้าใหม่</h5>' + tb(ins, 'startDate') + '<h5 class="hh">พนักงานลาออก</h5>' + tb(outs, 'endDate', true));
  }

  // ==================== ตั้งค่า ====================
  function settings() {
    var s = H.data.settings, qm = s.quotaMap || {};
    $('main').innerHTML = '<h3>ตั้งค่าฝ่ายบุคคล</h3><p class="lead">ชั่วโมงทำงาน สิทธิ์ลาต่อปี (ชั่วโมง) รายชื่อแผนก/อาคาร การแจ้งเตือนเอกสาร และรหัสแบบฟอร์มบนรายงาน</p>'
      + '<div class="panel"><h4 style="margin-top:0">ชั่วโมงทำงานต่อวัน (ใช้คิดการลาเป็นชั่วโมง)</h4><div class="pform">'
      + F('sHMT', 'จันทร์ – พฤหัสบดี (ชม. / วัน)', s.hoursMonThu, 'number', ' min="0" max="24" step="0.5"') + F('sHF', 'ศุกร์ (ชม. / วัน)', s.hoursFri, 'number', ' min="0" max="24" step="0.5"')
      + F('sHS', 'เสาร์ (ชม. / วัน · 0 = ไม่ทำงาน)', s.hoursSat, 'number', ' min="0" max="24" step="0.5"') + '</div>'
      + '<h4>สิทธิ์ลาต่อปี (ชั่วโมง)</h4>'
      + ((s.quotaFromDays || []).length ? '<p class="hqinfo warn" style="margin:0 0 8px">' + s.quotaFromDays.map(function (k) { return LT[k]; }).join(', ') + ' ยังเป็นค่าที่แปลงจากวันเดิม × ' + stdH() + ' ชม. — ตรวจตัวเลขแล้วกด "บันทึกการตั้งค่า" เพื่อยืนยัน</p>' : '')
      + '<div class="pform">' + ['sick', 'personal', 'birthday', 'ordain'].map(function (k) { return F('q_' + k, LT[k] + ' (ชม.)' + (s.quotaDays && s.quotaDays[k] != null ? ' · เดิม ' + s.quotaDays[k] + ' วัน' : ''), qm[k] == null ? '' : r2(qm[k]), 'number', ' min="0" step="0.5"'); }).join('') + '</div>'
      + '<h4>ลาพักร้อน</h4><p class="hqinfo" style="margin:0 0 8px">กติกา: ทำงานครบ 1 ปีจึงได้สิทธิ์ตั้งต้น · ปีถัดไปเพิ่มปีละตามช่อง "เพิ่มทุกปี" · ใช้ไม่หมดตัดทิ้งทุกสิ้นปี (ไม่ยกไปปีหน้า) · คิดเป็นชั่วโมง = วัน × ' + stdH() + ' ชม.<br>ตัวอย่าง: เริ่มงาน มี.ค. 67 → ปี 68 ได้ 6 วัน (นับตั้งแต่ครบ 1 ปี) · ปี 69 ได้ 7 วัน · ปี 70 ได้ 8 วัน<br>สิทธิ์ตั้งต้นรายคนใส่ในทะเบียนพนักงานได้ (ว่าง = ใช้ค่าเริ่มต้นด้านล่าง)</p><div class="pform">'
      + F('qVacDef', 'สิทธิ์ตั้งต้น เมื่อครบ 1 ปี (วัน/ปี · ว่าง = ไม่จำกัด)', s.quotaDays && s.quotaDays.vacation != null && s.quotaDays.vacation !== '' ? s.quotaDays.vacation : '', 'number', ' min="0" max="60" step="0.5"')
      + F('sVacStep', 'เพิ่มทุกปี (วัน)', s.vacStep == null || s.vacStep === '' ? 1 : s.vacStep, 'number', ' min="0" max="10" step="0.5"')
      + F('sVacMax', 'สูงสุดไม่เกิน (วัน/ปี · ว่าง = ไม่จำกัด)', s.vacMaxDays || '', 'number', ' min="1" max="365" step="0.5"') + '</div>'
      + '<h4>ลาคลอด / ลาดูแลบุตร (ชั่วโมง · นับทุกวันรวมวันหยุด 1 วัน = ' + stdH() + ' ชม.)</h4><div class="pform">'
      + F('q_maternity', 'ลาคลอด (ชม.) · ' + r2((qm.maternity || 0) / stdH()) + ' วัน', qm.maternity == null ? '' : r2(qm.maternity), 'number', ' min="0" step="0.5"')
      + F('sMatPaidH', 'ลาคลอด จ่ายค่าจ้าง (ชม.) · ' + r2((s.maternityPaidH || 0) / stdH()) + ' วัน', s.maternityPaidH == null ? '' : r2(s.maternityPaidH), 'number', ' min="0" step="0.5"')
      + F('q_paternity', 'ลาดูแลบุตร · ชาย (ชม.) · ' + r2((qm.paternity || 0) / stdH()) + ' วัน', qm.paternity == null ? '' : r2(qm.paternity), 'number', ' min="0" step="0.5"') + '</div>'
      + '<h4>รายชื่อ / การแจ้งเตือน</h4><div class="pform">' + F('sGroups', 'แผนก (คั่นด้วย , )', s.groups) + F('sBld', 'อาคาร (คั่นด้วย , )', s.buildings)
      + F('sAlert', 'แจ้งเตือนเอกสารล่วงหน้า (วัน)', s.alertDays, 'number', ' min="7"') + '</div>'
      + '<h4>รหัสแบบฟอร์ม (แสดงมุมขวาบนของรายงาน · เว้นว่าง = ไม่แสดง)</h4><div class="pform">' + F('sFmR', 'ทะเบียนประวัติพนักงาน', s.fmRegister, 'text', ' placeholder="เช่น FM-HR-01-01 Rev.00 วันที่ประกาศใช้ 01/01/2026"')
      + F('sFmP', 'ประวัติพนักงานรายบุคคล', s.fmProfile) + F('sFmL', 'สรุปการลา', s.fmLeave) + F('sFmC', 'บัตรบันทึกการลา', s.fmCard) + '</div>'
      + '<button class="btn btn-primary" id="sSave">' + icon('check', 16) + ' บันทึกการตั้งค่า</button></div>'
      + '<div class="panel" id="hrnBox" style="margin-top:14px"></div>'
      + '<div class="panel" id="formBox" style="margin-top:14px"><span class="spinner dark"></span> กำลังโหลดลิงก์แบบฟอร์มขอลา…</div>'
      + '<div class="panel" id="clockBox" style="margin-top:14px"><span class="spinner dark"></span> กำลังโหลดการตั้งค่าลงเวลาด้วยใบหน้า…</div>';
    formSettings(); clockSettings();
    if (window.HRNOTIFY) HRNOTIFY.mount($('hrnBox')); else $('hrnBox').style.display = 'none';   // แจ้งเตือน LINE ส่วนตัว (hrnotify.js)
    $('sSave').addEventListener('click', function () {
      var qq = {}; ['sick', 'personal', 'birthday', 'ordain', 'maternity', 'paternity'].forEach(function (k) { if (v('q_' + k) !== '') qq[k] = Number(v('q_' + k)); });
      var qd = Object.assign({}, s.quotaDays || {}); if (v('qVacDef') === '') delete qd.vacation; else qd.vacation = Number(v('qVacDef'));
      var b = $('sSave'); b.disabled = true;
      call('hrSaveSettings', state.token, { quotaHours: JSON.stringify(qq), quotas: JSON.stringify(qd), maternityPaidHours: v('sMatPaidH'), hoursMonThu: v('sHMT'), hoursFri: v('sHF'), hoursSat: v('sHS'), vacStep: v('sVacStep'), vacMaxDays: v('sVacMax'), workDays: Number(v('sHS')) > 0 ? 'จ-ส' : 'จ-ศ', groups: v('sGroups'), buildings: v('sBld'), alertDays: v('sAlert'), fmRegister: v('sFmR'), fmProfile: v('sFmP'), fmLeave: v('sFmL'), fmCard: v('sFmC') })
        .then(function (r) { b.disabled = false; if (!r.ok) return toast(r.error); H.data.settings = r.settings; toast('บันทึกการตั้งค่าแล้ว'); }).catch(onServerError);
    });
  }
  // ลงเวลาด้วยใบหน้า + GPS ผ่าน LINE (ผู้ใช้ขอ 27/11/69, HrClock.gs + clock.html)
  function ckNorm(x) { return String(x || '').toLowerCase().replace(/[\s.()\-·]/g, '').replace(/[\u0E48-\u0E4C]/g, ''); }
  function clockSettings() {
    call('hrClockAdmin', state.token).then(function (r) {
      var box = $('clockBox'); if (!box || !r.ok) return;
      var c = r.cfg, sel = {}; (c.emps || []).forEach(function (id) { sel[id] = 1; });
      var faced = {}; (r.faces || []).forEach(function (f) { faced[f.empId] = f; });
      var groups = {}; (r.people || []).forEach(function (p) { var g = p.group || 'ไม่ระบุแผนก'; (groups[g] = groups[g] || []).push(p); });
      var gk = Object.keys(groups).sort(function (a, b) { return a.localeCompare(b, 'th'); });
      var inp = function (id, label, val, type, extra) { return '<div class="pf"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '"' + (extra || '') + '></div>'; };
      box.innerHTML = '<h4 style="margin-top:0">🕘 ลงเวลาเข้า-ออกงานด้วยใบหน้า + GPS (ปุ่มในเมนู LINE)</h4>'
        + '<div class="hline"><div class="' + (r.liffId ? 'ok' : '') + '">1. หน้าลงเวลาใน LINE (LIFF) ' + (r.liffId ? '✅ ตั้งแล้ว' : '⏳ ยังไม่ได้ตั้ง') + '</div>'
        + '<p class="muted" style="margin:2px 0 6px;font-size:13.5px">ใน LINE Developers → LINE Login channel เดียวกับหน้าอนุมัติใบลา (อยู่ provider เดียวกับ OA "HR spunkyfood") → แท็บ LIFF → Add: Size <b>Full</b>, Endpoint URL ด้านล่าง, Scope <b>openid + profile</b> → คัดลอก LIFF ID มาใส่</p>'
        + '<div class="pf"><label>Endpoint URL</label><input id="ckPage" readonly value="' + esc(r.page) + '"></div>'
        + '<div class="pfoot"><input id="ckLiff" autocomplete="off" aria-label="LIFF ID หน้าลงเวลา" placeholder="LIFF ID เช่น 1234567890-AbCdEfGh" value="' + esc(r.liffId || '') + '" style="flex:1;min-width:200px;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;font:inherit">'
        + '<button class="btn btn-sm btn-primary" id="ckLiffSave">บันทึก LIFF ID</button><button class="btn btn-sm btn-line" id="ckPageCopy">' + icon('copy', 16) + ' คัดลอก Endpoint URL</button></div>'
        + (r.liffUrl ? '<div class="pf"><label>ลิงก์สำหรับปุ่ม "ลงเวลา" ในเมนู LINE (Rich menu → Action: Link)</label><input id="ckUrl" readonly value="' + esc(r.liffUrl) + '"></div><div class="pfoot"><button class="btn btn-sm btn-line" id="ckUrlCopy">' + icon('copy', 16) + ' คัดลอกลิงก์ปุ่ม</button></div>'
          + '<div class="pf"><label>ลิงก์สำหรับปุ่ม "ขอลา" ในเมนู LINE (เปิดแบบฟอร์มขอลา · คนที่ลงทะเบียนหน้าแล้วระบบเลือกชื่อให้เลย)</label><input id="ckLvUrl" readonly value="' + esc(r.liffUrl + '?go=leave') + '"></div><div class="pfoot"><button class="btn btn-sm btn-line" id="ckLvCopy">' + icon('copy', 16) + ' คัดลอกลิงก์ปุ่มขอลา</button></div>' : '')
        + '<div class="' + (c.lat && c.lng ? 'ok' : '') + '">2. จุดลงเวลา (บริษัท) ' + (c.lat && c.lng ? '✅' : '⏳ ยังไม่ได้ตั้ง') + '</div>'
        + '<p class="muted" style="margin:2px 0 6px;font-size:13.5px">วิธีง่ายสุด: ยืนอยู่ที่บริษัทแล้วกด "ใช้ตำแหน่งที่ยืนอยู่ตอนนี้" · หรือวางพิกัด / ลิงก์ Google Maps ที่มีพิกัด (กดค้างบนแผนที่ → คัดลอกตัวเลขพิกัด)</p>'
        + '<div class="pform">' + inp('ckLat', 'ละติจูด', c.lat, 'text', ' inputmode="decimal" placeholder="เช่น 14.0712"') + inp('ckLng', 'ลองจิจูด', c.lng, 'text', ' inputmode="decimal" placeholder="เช่น 100.6123"')
        + '<div class="pf full"><label for="ckPaste">วางพิกัด / ลิงก์ Google Maps</label><input id="ckPaste" placeholder="เช่น 14.0712, 100.6123 หรือลิงก์ที่มี @14.07,100.61"></div>'
        + inp('ckRad', 'รัศมีที่ยอมให้ลงเวลา (เมตร)', c.radius, 'number', ' min="50" max="2000" inputmode="numeric"') + inp('ckAcc', 'ยอมให้ GPS คลาดเคลื่อนได้ไม่เกิน (เมตร)', c.maxAcc, 'number', ' min="20" max="500" inputmode="numeric"') + '</div>'
        + '<div class="pfoot"><button class="btn btn-sm btn-line" id="ckHere">📍 ใช้ตำแหน่งที่ยืนอยู่ตอนนี้</button><a class="btn btn-sm btn-line" id="ckMap" target="_blank" rel="noopener" href="#">ดูจุดบนแผนที่ ↗</a></div>'
        + '<div class="ok">3. เวลาเข้า-ออกงาน (นับสาย / ออกก่อน)</div><div class="pform">' + inp('ckIn', 'เข้างาน (ทุกวัน)', c.inTime, 'time') + inp('ckOutMT', 'ออกงาน จันทร์–พฤหัส', c.outMonThu, 'time') + inp('ckOutF', 'ออกงาน วันศุกร์', c.outFri, 'time') + '</div>'
        + '<p class="muted" style="margin:2px 0 6px;font-size:13.5px">เสาร์–อาทิตย์ลงเวลาได้ แต่ไม่นับสาย · มาสายลงหน้าการลา "มาสาย" อัตโนมัติเหมือนเครื่องสแกน</p>'
        + '<div class="ok">3.1 เวลาทำงานเฉพาะคน (คนที่เข้า-ออกไม่ตรงเวลาปกติข้างบน)</div>'
        + '<p class="muted" style="margin:2px 0 6px;font-size:13.5px">เช่น กะบ่าย หรือคนที่ทำงานวันเสาร์ · ตั้งวัน + เวลาเข้า-ออก แล้วเลือกคน → ระบบนับสาย / ออกก่อน / ไม่ลงเวลา ตามเวลาของคนนั้น · คนที่ไม่ได้อยู่ในรายการนี้ใช้เวลาปกติ · บันทึกทันที (ไม่ต้องกดปุ่มบันทึกด้านล่าง)</p>'
        + '<div id="ckSch"></div><div class="pfoot"><button type="button" class="btn btn-sm btn-line" id="ckSchAdd">＋ เพิ่มเวลาทำงานเฉพาะคน</button></div>'
        + '<div class="' + ((c.emps || []).length ? 'ok' : '') + '">4. พนักงานที่ใช้ลงเวลาด้วยใบหน้า <span id="ckCnt"></span></div>'
        + '<div class="ckqbar"><input type="search" id="ckQ" class="ckq" placeholder="🔍 ค้นหาชื่อ / ชื่อเล่น / แผนก" aria-label="ค้นหาพนักงาน" autocomplete="off"><label class="ckonly"><input type="checkbox" id="ckOnly"> แสดงเฉพาะที่เลือกไว้</label></div><div class="ckqres muted" id="ckQRes"></div>'
        + '<div class="ckemp" id="ckEmp">' + gk.map(function (g) {
            return '<div class="ckg" data-gq="' + esc(g) + '"><label class="ckgh"><input type="checkbox" data-grp="' + esc(g) + '"> <b>' + esc(g) + '</b> <small class="muted">(' + groups[g].length + ')</small></label>'
              + groups[g].map(function (p) { return '<label class="cke" data-q="' + esc(ckNorm(p.name + ' ' + p.nick + ' ' + g)) + '"><input type="checkbox" data-emp="' + esc(p.id) + '" data-g="' + esc(g) + '"' + (sel[p.id] ? ' checked' : '') + '> ' + esc(p.nick ? p.nick + ' · ' + p.name : p.name) + (faced[p.id] ? ' <span class="cktag">✓ ลงทะเบียนหน้าแล้ว</span>' : '') + '</label>'; }).join('') + '</div>';
          }).join('') + '</div>'
        + '<div class="pfoot"><button class="btn btn-primary" id="ckSave">บันทึกการตั้งค่าลงเวลา</button></div>'
        + '<div class="ok">5. ลงทะเบียนใบหน้าแล้ว ' + (r.faces || []).length + ' คน</div>'
        + '<div class="pfoot" style="justify-content:flex-start;margin-top:4px"><button type="button" class="btn btn-sm btn-line" data-cklog="" data-nm="">📋 ประวัติการใช้งานทุกคน (รวมคนที่ยังไม่ลงทะเบียน)</button></div>'
        + ((r.faces || []).length > 3 ? '<div class="ckqbar"><input type="search" id="ckFQ" class="ckq" placeholder="🔍 ค้นหาคนที่ลงทะเบียนหน้าแล้ว (ชื่อ / ชื่อ LINE)" aria-label="ค้นหาคนที่ลงทะเบียนใบหน้า" autocomplete="off"></div><div class="ckqres muted" id="ckFQRes"></div>' : '')
        + ((r.faces || []).length ? '<div class="ckfaces">' + r.faces.map(function (f) {
            return '<div class="ckf" data-q="' + esc(ckNorm(f.name + ' ' + (f.lineName || ''))) + '"><div><b>' + esc(f.name) + '</b><small class="muted">LINE: ' + esc(f.lineName || '-') + ' · ลงทะเบียน ' + dd(f.enrolledAt) + (f.lastUsedAt ? ' · ใช้ล่าสุด ' + dd(f.lastUsedAt) + ' ' + esc(f.lastUsedAt.slice(11, 16)) : '') + '</small><div data-ckimg="' + esc(f.photo) + '"></div></div>'
              + '<div class="ckfb"><button class="btn btn-sm btn-line" data-cklog="' + esc(f.empId) + '" data-nm="' + esc(f.name) + '">📋 ประวัติการใช้งาน</button>' + (f.photo ? '<button class="btn btn-sm btn-line" data-ckph="' + esc(f.photo) + '">ดูรูป</button>' : '') + '<button class="btn btn-sm btn-line" data-ckdel="' + esc(f.empId) + '" data-nm="' + esc(f.name) + '">ล้างข้อมูลใบหน้า</button></div></div>';
          }).join('') + '</div>' : '<p class="muted" style="margin:2px 0">ยังไม่มี — พนักงานกดปุ่ม "ลงเวลา" ในเมนู LINE ครั้งแรกแล้วลงทะเบียนเอง</p>')
        + '<small class="muted">ล้างข้อมูลใบหน้า = ลบรหัสใบหน้า + รูปลงทะเบียน คนนั้นต้องลงทะเบียนใหม่ (ใช้เมื่อเปลี่ยนมือถือ / บัญชี LINE หรือพนักงานขอลบตาม PDPA) · ประวัติลงเวลาเดิมยังอยู่</small></div>';
      // ---------- 3.1 เวลาทำงานเฉพาะคน (ผู้ใช้ขอ 7/12/69) ----------
      var DN = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'], SN = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'], ORD = [1, 2, 3, 4, 5, 6, 0];
      var pById = {}; (r.people || []).forEach(function (p) { pById[p.id] = p; });
      var pName = function (id) { var p = pById[id]; return p ? (p.nick || p.name) : ''; };
      var schSum = function (days) {
        var parts = [], run = null;
        ORD.forEach(function (i) {
          var x = (days || [])[i], k = x ? x.in + '–' + x.out : '';
          if (run && x && run.k === k) { run.e = i; return; }
          if (run) parts.push(run);
          run = x ? { s: i, e: i, k: k } : null;
        });
        if (run) parts.push(run);
        return parts.map(function (p) { return (p.s === p.e ? SN[p.s] : SN[p.s] + '–' + SN[p.e]) + ' ' + p.k + ' น.'; }).join(' · ') || '-';
      };
      var drawSch = function () {
        var c2 = r.cfg, L = c2.scheds || [], es = c2.empSched || {};
        $('ckSch').innerHTML = L.length ? L.map(function (sc) {
          var who = Object.keys(es).filter(function (k) { return es[k] === sc.id && pById[k]; });
          return '<div class="cksch"><div class="ckschm"><b>' + esc(sc.name) + '</b><div class="ckscht">🕘 ' + esc(schSum(sc.days)) + '</div>'
            + '<div class="ckschp">' + (who.length ? who.map(function (k) { return '<span>' + esc(pName(k)) + '</span>'; }).join('') : '<em class="muted">ยังไม่ได้เลือกคน</em>') + '</div></div>'
            + '<div class="ckfb"><button type="button" class="btn btn-sm btn-line" data-schedit="' + esc(sc.id) + '">' + icon('edit', 15) + ' แก้ไข</button><button type="button" class="btn btn-sm btn-line" style="color:#b42318;border-color:#f4b4ac" data-schdel="' + esc(sc.id) + '">ลบ</button></div></div>';
        }).join('') : '<p class="muted" style="margin:2px 0">ยังไม่มี — ทุกคนใช้เวลาปกติข้างบน</p>';
        Array.prototype.forEach.call($('ckSch').querySelectorAll('[data-schedit]'), function (b) { b.addEventListener('click', function () { schDlg((r.cfg.scheds || []).filter(function (x) { return x.id === b.getAttribute('data-schedit'); })[0]); }); });
        Array.prototype.forEach.call($('ckSch').querySelectorAll('[data-schdel]'), function (b) {
          b.addEventListener('click', function () {
            var sc = (r.cfg.scheds || []).filter(function (x) { return x.id === b.getAttribute('data-schdel'); })[0]; if (!sc) return;
            var n = Object.keys(r.cfg.empSched || {}).filter(function (k) { return r.cfg.empSched[k] === sc.id; }).length;
            ask({ title: 'ลบเวลาทำงาน "' + sc.name + '"?', text: (n ? n + ' คนที่ใช้เวลานี้จะกลับไปใช้เวลาปกติของบริษัท · ' : '') + 'เวลาที่ลงไปแล้วไม่เปลี่ยน', ok: 'ลบ', tone: 'danger' }).then(function (ok) {
              if (!ok) return; b.disabled = true;
              call('hrClockDeleteSched', state.token, sc.id).then(function (x) { if (!x.ok) { b.disabled = false; return toast(x.error); } r.cfg = Object.assign(r.cfg, { scheds: x.cfg.scheds, empSched: x.cfg.empSched }); drawSch(); toast('ลบเวลาทำงานแล้ว'); })
                .catch(function (e) { b.disabled = false; onServerError(e); });
            });
          });
        });
      };
      var schDlg = function (sc) {
        var c2 = r.cfg, es = c2.empSched || {}, isNew = !sc;
        var def = function (i) { return i === 0 || i === 6 ? null : { in: c2.inTime || '07:00', out: i === 5 ? (c2.outFri || '16:00') : (c2.outMonThu || '18:00') }; };
        var days = ORD.map(function (i) { return { i: i, x: sc ? (sc.days || [])[i] : def(i) }; });
        var staff = (c2.emps || []).filter(function (id) { return pById[id]; }).sort(function (a, b) { return pName(a).localeCompare(pName(b), 'th'); });
        var other = function (id) { var s2 = es[id] && (c2.scheds || []).filter(function (x) { return x.id === es[id]; })[0]; return s2 && (!sc || s2.id !== sc.id) ? s2.name : ''; };
        var body = '<div class="pf"><label for="schName">ชื่อเวลาทำงาน *</label><input id="schName" maxlength="40" placeholder="เช่น กะบ่าย / ทำงานวันเสาร์" value="' + esc(sc ? sc.name : '') + '"></div>'
          + '<div class="schh"><b>วันทำงาน + เวลาเข้า-ออก</b><button type="button" class="btn btn-sm btn-line" id="schSame">ใช้เวลาแถวแรกที่ติ๊กกับทุกวัน</button></div>'
          + '<div class="schdays">' + days.map(function (d) {
              var on = !!d.x;
              return '<div class="schd' + (on ? '' : ' off') + '" data-d="' + d.i + '"><label class="schdn"><input type="checkbox" data-don="' + d.i + '"' + (on ? ' checked' : '') + '> ' + DN[d.i] + '</label>'
                + '<label class="scht"><span>เข้า</span><input type="time" data-din="' + d.i + '" value="' + esc(on ? d.x.in : '') + '"' + (on ? '' : ' disabled') + ' aria-label="เวลาเข้า วัน' + DN[d.i] + '"></label>'
                + '<label class="scht"><span>ออก</span><input type="time" data-dout="' + d.i + '" value="' + esc(on ? d.x.out : '') + '"' + (on ? '' : ' disabled') + ' aria-label="เวลาออก วัน' + DN[d.i] + '"></label></div>';
            }).join('') + '</div><small class="muted">ไม่ติ๊ก = วันหยุดของคนนี้ (ลงเวลาได้แต่ไม่นับสาย) · ยังไม่รองรับกะข้ามคืน</small>'
          + '<div class="schh" style="margin-top:12px"><b>ใช้กับใคร <span id="schCnt" class="muted"></span></b></div>'
          + (staff.length ? '<input type="search" id="schQ" class="ckq" placeholder="🔍 ค้นหาชื่อ / ชื่อเล่น" aria-label="ค้นหาพนักงาน" autocomplete="off" style="width:100%;box-sizing:border-box">'
            + '<div class="ckemp schppl">' + staff.map(function (id) {
                var p = pById[id], o = other(id);
                return '<label class="cke" data-q="' + esc(ckNorm(p.name + ' ' + p.nick + ' ' + (p.group || ''))) + '"><input type="checkbox" data-sp="' + esc(id) + '"' + (sc && es[id] === sc.id ? ' checked' : '') + '> ' + esc(p.nick ? p.nick + ' · ' + p.name : p.name)
                  + (o ? ' <span class="schot">ตอนนี้ใช้ "' + esc(o) + '" · ติ๊ก = ย้ายมาเวลานี้</span>' : '') + '</label>';
              }).join('') + '</div>'
            : '<p class="muted">ยังไม่มีพนักงานที่ใช้ลงเวลาด้วยใบหน้า — ติ๊กชื่อในข้อ 4 แล้วกดบันทึกก่อน</p>');
        var read = function () {
          var out = [null, null, null, null, null, null, null], err = '';
          for (var i = 0; i < 7; i++) {
            if (!document.querySelector('[data-don="' + i + '"]').checked) continue;
            var a = document.querySelector('[data-din="' + i + '"]').value, b = document.querySelector('[data-dout="' + i + '"]').value;
            if (!err && (!a || !b)) err = 'ใส่เวลาเข้า-ออกของวัน' + DN[i] + 'ให้ครบ';
            else if (!err && b <= a) err = 'วัน' + DN[i] + ': เวลาออกต้องหลังเวลาเข้า';
            out[i] = { in: a, out: b };
          }
          if (!err && !out.some(Boolean)) err = 'ติ๊กวันทำงานอย่างน้อย 1 วัน';
          return { days: out, err: err };
        };
        var picked = function () { return Array.prototype.filter.call(document.querySelectorAll('[data-sp]'), function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-sp'); }); };
        openModal({ color: state.dept.color, icon: 'gear', wide: true, title: isNew ? 'เพิ่มเวลาทำงานเฉพาะคน' : 'แก้เวลาทำงาน "' + sc.name + '"', ok: 'บันทึกเวลาทำงาน', body: body,
          onOpen: function () {
            var cnt = function () { if ($('schCnt')) $('schCnt').textContent = '(เลือกไว้ ' + picked().length + ' คน)'; };
            Array.prototype.forEach.call(document.querySelectorAll('[data-don]'), function (cb) {
              cb.addEventListener('change', function () {
                var i = cb.getAttribute('data-don'), row = cb.closest('.schd'), a = row.querySelector('[data-din]'), b = row.querySelector('[data-dout]');
                a.disabled = b.disabled = !cb.checked; row.classList.toggle('off', !cb.checked);
                if (cb.checked && !a.value) { var d0 = def(+i) || def(1); a.value = d0.in; b.value = d0.out; }
              });
            });
            $('schSame').addEventListener('click', function () {
              var f = Array.prototype.filter.call(document.querySelectorAll('[data-don]'), function (x) { return x.checked; })[0];
              if (!f) return toast('ติ๊กวันทำงานก่อนอย่างน้อย 1 วัน');
              var i = f.getAttribute('data-don'), a = document.querySelector('[data-din="' + i + '"]').value, b = document.querySelector('[data-dout="' + i + '"]').value;
              Array.prototype.forEach.call(document.querySelectorAll('[data-don]'), function (x) { if (!x.checked) return; var j = x.getAttribute('data-don'); document.querySelector('[data-din="' + j + '"]').value = a; document.querySelector('[data-dout="' + j + '"]').value = b; });
              toast('ใช้เวลา ' + a + '–' + b + ' กับทุกวันที่ติ๊กแล้ว');
            });
            Array.prototype.forEach.call(document.querySelectorAll('[data-sp]'), function (x) { x.addEventListener('change', cnt); });
            if ($('schQ')) $('schQ').addEventListener('input', function () { var q = ckNorm(this.value); Array.prototype.forEach.call(document.querySelectorAll('.schppl .cke'), function (l) { l.style.display = !q || l.getAttribute('data-q').indexOf(q) >= 0 ? '' : 'none'; }); });
            cnt();
          },
          check: function () { if (!$('schName').value.trim()) { $('schName').focus(); return 'ตั้งชื่อเวลาทำงานก่อน เช่น "กะบ่าย"'; } return read().err; },
          submit: function () {
            var d = read();
            return call('hrClockSaveSched', state.token, { id: sc ? sc.id : '', name: $('schName').value.trim(), days: d.days }, picked()).then(function (x) {
              if (!x.ok) return x.error;
              r.cfg = Object.assign(r.cfg, { scheds: x.cfg.scheds, empSched: x.cfg.empSched }); closeModal(); drawSch(); toast('บันทึกเวลาทำงานแล้ว');
            });
          } });
      };
      drawSch();
      $('ckSchAdd').addEventListener('click', function () { schDlg(null); });
      var copy = function (id, txt) { var i = $(id); i.select(); try { navigator.clipboard.writeText(txt); } catch (e) { document.execCommand('copy'); } toast('คัดลอกแล้ว'); };
      $('ckPageCopy').addEventListener('click', function () { copy('ckPage', r.page); });
      if ($('ckUrlCopy')) $('ckUrlCopy').addEventListener('click', function () { copy('ckUrl', r.liffUrl); });
      if ($('ckLvCopy')) $('ckLvCopy').addEventListener('click', function () { copy('ckLvUrl', r.liffUrl + '?go=leave'); });
      $('ckLiffSave').addEventListener('click', function () {
        var b = this; b.disabled = true;
        call('hrClockSetLiff', state.token, $('ckLiff').value.trim()).then(function (x) { b.disabled = false; if (!x.ok) return toast(x.error); toast(x.liffId ? 'บันทึก LIFF ID แล้ว — คัดลอกลิงก์ปุ่มไปใส่ในเมนู LINE' : 'ลบ LIFF ID แล้ว'); clockSettings(); })
          .catch(function (e) { b.disabled = false; onServerError(e); });
      });
      var mapLink = function () { var a = $('ckLat').value.trim(), b = $('ckLng').value.trim(); $('ckMap').href = a && b ? 'https://www.google.com/maps?q=' + encodeURIComponent(a + ',' + b) : '#'; $('ckMap').style.opacity = a && b ? 1 : .5; };
      ['ckLat', 'ckLng'].forEach(function (id) { $(id).addEventListener('input', mapLink); }); mapLink();
      $('ckPaste').addEventListener('input', function () {
        var t = this.value, m = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || t.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || t.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || t.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/);
        if (m) { $('ckLat').value = (+m[1]).toFixed(6); $('ckLng').value = (+m[2]).toFixed(6); mapLink(); toast('ใส่พิกัดแล้ว — ตรวจบนแผนที่ แล้วกดบันทึก'); }
        else if (/maps\.app\.goo\.gl|goo\.gl/.test(t)) toast('ลิงก์ย่อแบบนี้ไม่มีตัวเลขพิกัด — เปิดลิงก์ในเบราว์เซอร์ กดค้างบนจุดแล้วคัดลอกตัวเลขพิกัดมาวาง');
      });
      $('ckHere').addEventListener('click', function () {
        var b = this; if (!navigator.geolocation) return toast('เครื่องนี้ใช้ตำแหน่งไม่ได้');
        b.disabled = true; b.textContent = 'กำลังหาตำแหน่ง…';
        navigator.geolocation.getCurrentPosition(function (p) {
          b.disabled = false; b.textContent = '📍 ใช้ตำแหน่งที่ยืนอยู่ตอนนี้';
          $('ckLat').value = p.coords.latitude.toFixed(6); $('ckLng').value = p.coords.longitude.toFixed(6); mapLink();
          toast('ได้ตำแหน่งแล้ว (คลาดเคลื่อน ' + Math.round(p.coords.accuracy) + ' ม.) — กดบันทึก');
        }, function () { b.disabled = false; b.textContent = '📍 ใช้ตำแหน่งที่ยืนอยู่ตอนนี้'; toast('หาตำแหน่งไม่ได้ — อนุญาตให้เบราว์เซอร์ใช้ตำแหน่ง แล้วลองใหม่'); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
      });
      var emps = function () { return Array.prototype.filter.call(document.querySelectorAll('[data-emp]'), function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-emp'); }); };
      var grpSync = function () {
        Array.prototype.forEach.call(document.querySelectorAll('[data-grp]'), function (g) { var all = document.querySelectorAll('[data-emp][data-g="' + g.getAttribute('data-grp').replace(/"/g, '\\"') + '"]'), on = Array.prototype.filter.call(all, function (x) { return x.checked; }).length; g.checked = on && on === all.length; g.indeterminate = on > 0 && on < all.length; });
        $('ckCnt').textContent = '(เลือกไว้ ' + emps().length + ' คน)';
      };
      Array.prototype.forEach.call(document.querySelectorAll('[data-grp]'), function (g) { g.addEventListener('change', function () { Array.prototype.forEach.call(document.querySelectorAll('[data-emp][data-g="' + g.getAttribute('data-grp').replace(/"/g, '\\"') + '"]'), function (x) { x.checked = g.checked; }); grpSync(); }); });
      Array.prototype.forEach.call(document.querySelectorAll('[data-emp]'), function (x) { x.addEventListener('change', grpSync); });
      grpSync();
      // ค้นหาพนักงาน (ผู้ใช้ขอ 28/11/69): ไม่สนเว้นวรรค / วรรณยุกต์ · ค้นแผนกได้ · ซ่อนแผนกที่ไม่มีคนตรง · บอกจำนวนที่เจอ
      var ckFilter = function () {
        var q = ckNorm($('ckQ').value), only = $('ckOnly').checked, n = 0, tot = 0;
        Array.prototype.forEach.call(document.querySelectorAll('.ckg'), function (g) {
          var vis = 0;
          Array.prototype.forEach.call(g.querySelectorAll('.cke'), function (l) { tot++; var on = (!q || l.getAttribute('data-q').indexOf(q) >= 0) && (!only || l.querySelector('input').checked); l.style.display = on ? '' : 'none'; if (on) vis++; });
          g.style.display = vis ? '' : 'none'; n += vis;
        });
        $('ckQRes').innerHTML = q || only ? (n ? 'พบ ' + n + ' คน จาก ' + tot + ' คน' : '<b style="color:#b45309">ไม่พบ' + (q ? ' "' + esc($('ckQ').value.trim()) + '"' : 'คนที่เลือกไว้') + '</b> — ลองพิมพ์ชื่อเล่น หรือบางส่วนของชื่อ') : '';
      };
      $('ckQ').addEventListener('input', ckFilter); $('ckOnly').addEventListener('change', ckFilter);
      if ($('ckFQ')) $('ckFQ').addEventListener('input', function () {
        var q = ckNorm(this.value), n = 0;
        Array.prototype.forEach.call(document.querySelectorAll('.ckf'), function (f) { var on = !q || f.getAttribute('data-q').indexOf(q) >= 0; f.style.display = on ? '' : 'none'; if (on) n++; });
        $('ckFQRes').innerHTML = q ? (n ? 'พบ ' + n + ' คน' : '<b style="color:#b45309">ไม่พบ "' + esc(this.value.trim()) + '"</b>') : '';
      });
      $('ckSave').addEventListener('click', function () {
        var b = this, lat = $('ckLat').value.trim(), lng = $('ckLng').value.trim();
        if ((lat === '') !== (lng === '')) return toast('ใส่ละติจูดและลองจิจูดให้ครบทั้งสองช่อง');
        if (lat !== '' && (isNaN(+lat) || isNaN(+lng))) return toast('พิกัดต้องเป็นตัวเลข เช่น 14.0712, 100.6123');
        b.disabled = true;
        call('hrClockSave', state.token, { lat: lat, lng: lng, radius: $('ckRad').value, maxAcc: $('ckAcc').value, inTime: $('ckIn').value, outMonThu: $('ckOutMT').value, outFri: $('ckOutF').value, emps: emps() })
          .then(function (x) { b.disabled = false; if (!x.ok) return toast(x.error); toast('บันทึกการตั้งค่าลงเวลาแล้ว'); clockSettings(); })
          .catch(function (e) { b.disabled = false; onServerError(e); });
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-ckph]'), function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-ckph'); b.disabled = true; b.textContent = 'กำลังโหลด…';
          call('hrClockPhoto', state.token, id).then(function (x) { if (!x.ok) { b.disabled = false; b.textContent = 'ดูรูป'; return toast(x.error); } b.remove(); box.querySelector('[data-ckimg="' + id + '"]').innerHTML = '<img src="' + x.url + '" alt="รูปลงทะเบียนใบหน้า" class="ckimg">'; })
            .catch(function (e) { b.disabled = false; b.textContent = 'ดูรูป'; onServerError(e); });
        });
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-cklog]'), function (b) {
        b.addEventListener('click', function () { clockLog(b.getAttribute('data-cklog'), b.getAttribute('data-nm')); });
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-ckdel]'), function (b) {
        b.addEventListener('click', function () {
          ask({ title: 'ล้างข้อมูลใบหน้าของ ' + b.getAttribute('data-nm') + '?', text: 'ลบรหัสใบหน้าและรูปลงทะเบียน คนนี้ต้องลงทะเบียนใหม่ก่อนลงเวลาครั้งถัดไป · ประวัติลงเวลาเดิมยังอยู่', ok: 'ล้างข้อมูล', tone: 'danger' }).then(function (ok) {
            if (!ok) return; b.disabled = true;
            call('hrClockReset', state.token, b.getAttribute('data-ckdel')).then(function (x) { if (!x.ok) { b.disabled = false; return toast(x.error); } toast('ล้างข้อมูลใบหน้าแล้ว'); clockSettings(); }).catch(function (e) { b.disabled = false; onServerError(e); });
          });
        });
      });
    }).catch(onServerError);
  }
  // ---------- ประวัติการใช้งานหน้าลงเวลา (ผู้ใช้ขอ 7/12/69: ทุกครั้ง ตั้งแต่เปิดหน้า แม้ไม่ได้สแกน) ----------
  var CKL = { per: '7', kind: 'all' };
  function clockLog(empId, name) {
    var all = !empId, rows = [];
    var PER = [['0', 'วันนี้'], ['7', '7 วัน'], ['30', '30 วัน'], ['', 'ทั้งหมด']];
    var KIND = [['all', 'ทั้งหมด'], ['punch', 'ลงเวลา'], ['fail', '✕ ไม่สำเร็จ'], ['open', 'เปิดหน้า'], ['other', 'ทดสอบ / ลงทะเบียน']];
    var kindOf = function (x) { return /^เปิดหน้า/.test(x.action) ? 'open' : /^ลงเวลา/.test(x.action) ? 'punch' : 'other'; };
    var ico = function (x) { var k = kindOf(x); return k === 'open' ? '👁' : k === 'punch' ? (/เข้า/.test(x.action) ? '⬇' : '⬆') : /ทดสอบ/.test(x.action) ? '🧪' : '📝'; };
    var fromOf = function () { if (CKL.per === '') return ''; var d = new Date(); d.setDate(d.getDate() - Number(CKL.per)); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
    var draw = function () {
      var box = $('cklBody'); if (!box) return;
      var list = rows.filter(function (x) { return CKL.kind === 'all' || (CKL.kind === 'fail' ? x.result === 'ไม่สำเร็จ' : kindOf(x) === CKL.kind); });
      var nOpen = rows.filter(function (x) { return kindOf(x) === 'open'; }).length, nOk = rows.filter(function (x) { return kindOf(x) === 'punch' && x.result === 'สำเร็จ'; }).length, nFail = rows.filter(function (x) { return x.result === 'ไม่สำเร็จ'; }).length;
      var days = {}; list.forEach(function (x) { var d = x.at.slice(0, 10); (days[d] = days[d] || []).push(x); });
      box.innerHTML = '<div class="cklsum"><span>👁 เปิดหน้า <b>' + nOpen + '</b> ครั้ง</span><span class="g">✓ ลงเวลาสำเร็จ <b>' + nOk + '</b></span><span class="' + (nFail ? 'r' : '') + '">✕ ไม่สำเร็จ <b>' + nFail + '</b></span></div>'
        + (list.length ? Object.keys(days).map(function (d) {
          return '<div class="ckld">' + esc(window.thDay(d)) + ' <small>(' + days[d].length + ' ครั้ง)</small></div>' + days[d].map(function (x) {
            var st = x.result === 'สำเร็จ' ? '<span class="cklp ok">✓ สำเร็จ</span>' : x.result === 'ไม่สำเร็จ' ? '<span class="cklp no">✕ ไม่สำเร็จ</span>' : '';
            return '<div class="cklr' + (x.result === 'ไม่สำเร็จ' ? ' bad' : '') + '"><span class="cklt">' + esc(x.at.slice(11, 16)) + '</span><span class="ckli" aria-hidden="true">' + ico(x) + '</span>'
              + '<div class="cklm"><b>' + esc(x.action) + '</b>' + st + (all ? '<span class="ckln">' + esc(x.name || ('ยังไม่ลงทะเบียน · LINE: ' + (x.lineName || '-'))) + '</span>' : '')
              + (x.detail ? '<small>' + esc(x.detail) + '</small>' : '') + '</div></div>';
          }).join('');
        }).join('') : '<p class="muted" style="margin:10px 0">ไม่มีการใช้งานในช่วงนี้' + (CKL.kind !== 'all' ? ' (ตามตัวกรองที่เลือก)' : '') + '</p>');
    };
    var load = function () {
      var box = $('cklBody'); if (box) box.innerHTML = '<span class="spinner dark"></span> กำลังโหลดประวัติ…';
      call('hrClockLog', state.token, empId || '', fromOf(), '').then(function (r) {
        if (!r.ok) { if ($('cklBody')) $('cklBody').innerHTML = '<div class="msg err">' + esc(r.error || 'โหลดไม่สำเร็จ') + '</div>'; return; }
        rows = r.rows || []; draw();
      }).catch(function (e) { if ($('cklBody')) $('cklBody').innerHTML = '<div class="msg err">โหลดประวัติไม่สำเร็จ — ' + esc(String(e.message || e)) + '</div>'; });
    };
    var chips = function (id, arr, cur) { return '<div class="pchips" id="' + id + '">' + arr.map(function (a) { return '<button type="button" class="chip' + (a[0] === cur ? ' on' : '') + '" data-v="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>'; };
    openModal({ color: state.dept.color, icon: 'clock', wide: true, noCancel: true, ok: 'ปิด',
      title: all ? 'ประวัติการใช้งานหน้าลงเวลา (ทุกคน)' : 'ประวัติการใช้งาน · ' + name,
      body: '<p class="muted" style="margin:0 0 8px;font-size:13.5px">บันทึกทุกครั้งที่เปิดหน้าลงเวลาใน LINE (แม้ไม่ได้สแกน) · ลงเวลาเข้า / ออก ทั้งสำเร็จและไม่สำเร็จพร้อมเหตุผล · ทดสอบสแกน · ลงทะเบียนใบหน้า</p>'
        + chips('cklPer', PER, CKL.per) + chips('cklKind', KIND, CKL.kind) + '<div id="cklBody"></div>',
      onOpen: function () {
        ['cklPer', 'cklKind'].forEach(function (id) {
          $(id).addEventListener('click', function (e) {
            var b = e.target.closest('[data-v]'); if (!b) return;
            Array.prototype.forEach.call($(id).children, function (c) { c.classList.toggle('on', c === b); });
            if (id === 'cklPer') { CKL.per = b.getAttribute('data-v'); load(); } else { CKL.kind = b.getAttribute('data-v'); draw(); }
          });
        });
        load();
      },
      submit: function () { closeModal(); return Promise.resolve(); } });
  }
  // แบบฟอร์มขอลาของพนักงาน (ลิงก์ + QR) และการแจ้งเตือน LINE กลุ่ม
  function formSettings() {
    call('hrFormInfo', state.token).then(function (r) {
      var box = $('formBox'); if (!box || !r.ok) return;
      var L = r.line;
      box.innerHTML = '<h4 style="margin-top:0">📝 แบบฟอร์มขอลาของพนักงาน (ไม่ต้องเข้าระบบ)</h4>'
        + '<p class="muted" style="margin:0 0 8px">พนักงานสแกน QR → พิมพ์ชื่อค้นหาตัวเอง → กรอกการลา → คำขอเข้าระบบเป็น "รออนุมัติ" ทันที · ภาษาไทย / ภาษาเมียนมา</p>'
        + '<div class="hform"><div id="qrBox" class="hqr"></div><div style="flex:1;min-width:220px"><div class="pf"><label>ลิงก์แบบฟอร์ม</label><input id="fUrl" readonly value="' + esc(r.url) + '"></div>'
        + '<div class="pfoot"><button class="btn btn-sm btn-line" id="fCopy">' + icon('copy', 16) + ' คัดลอกลิงก์</button><a class="btn btn-sm btn-line" href="' + esc(r.url) + '" target="_blank" rel="noopener">เปิดดูแบบฟอร์ม</a>'
        + '<button class="btn btn-sm btn-line" id="fPoster">' + icon('print', 16) + ' พิมพ์ป้าย QR</button><button class="btn btn-sm btn-line" id="fNew">เปลี่ยนลิงก์ใหม่</button></div>'
        + '<small class="muted">เปลี่ยนลิงก์ใหม่ = QR เดิมใช้ไม่ได้ทันที (ใช้เมื่อลิงก์หลุดไปนอกบริษัท)</small></div></div>'
        + '<h4>🔔 แจ้งเตือนคำขอลาเข้า LINE กลุ่ม (ใช้ LINE OA แยก ไม่ใช่บอทส่งรายงาน)</h4>'
        + '<div class="hline"><div class="' + (L.token ? 'ok' : '') + '">1. สร้าง LINE OA ใหม่ของฝ่ายบุคคล + เปิด Messaging API · ใน LINE Developers ใส่ Webhook URL ด้านล่าง เปิด Use webhook และอนุญาตให้บอทเข้ากลุ่มได้</div>'
        + '<div class="pf"><label>Webhook URL (คัดลอกไปใส่ใน LINE Developers)</label><input id="fHook" readonly value="' + esc(L.webhook) + '"></div>'
        + '<div class="' + (L.token ? 'ok' : '') + '">2. วาง Channel access token ของ OA ใหม่ ' + (L.token ? '✅ ' + (L.botName ? 'บอท "' + esc(L.botName) + '"' : 'ใส่แล้ว') : '⏳ ยังไม่ได้ใส่') + '</div>'
        + '<div class="pfoot"><input id="fTok" type="password" autocomplete="off" placeholder="' + (L.token ? 'วาง token ใหม่ถ้าต้องการเปลี่ยน OA' : 'วาง Channel access token (long-lived)') + '" style="flex:1;min-width:200px;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;font:inherit">'
        + '<button class="btn btn-sm btn-primary" id="fTokSave">บันทึก token</button><button class="btn btn-sm btn-line" id="fHookCopy">' + icon('copy', 16) + ' คัดลอก Webhook URL</button></div>'
        + '<div class="' + (L.group ? 'ok' : '') + '">3. ผูกกลุ่ม LINE ที่รับแจ้งการลา ' + (L.group ? '✅ ผูกแล้ว — คำขอลาจะส่งเข้ากลุ่มนี้' : '⏳ ยังไม่ได้ผูก') + '</div>'
        + (L.token ? '<div class="pfoot">' + (L.group ? '<button class="btn btn-sm btn-line" id="fTest">' + icon('send', 15) + ' ส่งข้อความทดสอบเข้ากลุ่ม</button>' : '')
          + '<button class="btn btn-sm ' + (L.group ? 'btn-line' : 'btn-primary') + '" id="fGroup">' + icon('gear', 15) + ' ' + (L.group ? 'เปลี่ยนกลุ่มที่รับแจ้งการลา' : 'ผูกกลุ่ม LINE') + '</button></div>' : '')
        + (L.group ? '<div class="ok">4. ผู้มีสิทธิ์กดอนุมัติ / ไม่อนุมัติใน LINE</div><div id="apprBox">' + apprHtml(L.approvers || []) + '</div>' : '')
        + '<div class="' + (L.liffId ? 'ok' : '') + '">5. หน้าอนุมัติใบลาใน LINE (LIFF) ' + (L.liffId ? '✅ เปิดใช้แล้ว — การ์ดมีปุ่ม "ดู / อนุมัติใบลา" กดแล้วปุ่มเป็นสีเทา' : '⏳ ยังไม่ได้ตั้ง (ตอนนี้ใช้ปุ่มอนุมัติในการ์ดแบบเดิม)') + '</div>'
        + '<div class="pf"><label>Endpoint URL (คัดลอกไปใส่ตอนสร้าง LIFF app)</label><input id="fLiffUrl" readonly value="' + esc(L.liffPage || '') + '"></div>'
        + '<div class="pfoot"><input id="fLiff" autocomplete="off" inputmode="text" aria-label="LIFF ID" placeholder="LIFF ID เช่น 1234567890-AbCdEfGh" value="' + esc(L.liffId || '') + '" style="flex:1;min-width:200px;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;font:inherit">'
        + '<button class="btn btn-sm btn-primary" id="fLiffSave">บันทึก LIFF ID</button><button class="btn btn-sm btn-line" id="fLiffCopy">' + icon('copy', 16) + ' คัดลอก Endpoint URL</button></div>'
        + '<small class="muted">ลบ LIFF ID แล้วบันทึก = กลับไปใช้ปุ่มอนุมัติในการ์ดแบบเดิม</small></div>';
      loadQr(function () { if (window.QRCode) new window.QRCode($('qrBox'), { text: r.url, width: 160, height: 160, correctLevel: window.QRCode.CorrectLevel.M }); });
      $('fCopy').addEventListener('click', function () { var i = $('fUrl'); i.select(); try { navigator.clipboard.writeText(r.url); } catch (e) { document.execCommand('copy'); } toast('คัดลอกลิงก์แล้ว'); });
      $('fNew').addEventListener('click', function () { ask({ title: 'เปลี่ยนลิงก์ใหม่?', text: 'QR ที่ติดไว้เดิมจะใช้ไม่ได้ ต้องพิมพ์ป้ายใหม่', ok: 'เปลี่ยนลิงก์' }).then(function (ok) { if (!ok) return; call('hrFormNewKey', state.token).then(function () { formSettings(); toast('เปลี่ยนลิงก์แล้ว'); }).catch(onServerError); }); });
      $('fPoster').addEventListener('click', function () { poster(r.url); });
      $('fHookCopy').addEventListener('click', function () { var i = $('fHook'); i.select(); try { navigator.clipboard.writeText(L.webhook); } catch (e) { document.execCommand('copy'); } toast('คัดลอก Webhook URL แล้ว'); });
      $('fTokSave').addEventListener('click', function () {
        var b = this, val = $('fTok').value.trim(); if (!val) { toast('วาง token ก่อน'); return; }
        b.disabled = true;
        call('hrSetLineToken', state.token, val).then(function (x) {
          b.disabled = false;
          if (!x.ok) { toast(x.error); return; }
          toast('บันทึกแล้ว · บอท "' + (x.botName || '') + '"' + (x.regroup ? ' — เปลี่ยน OA แล้ว ต้องผูกกลุ่มใหม่' : '')); formSettings();
        }).catch(function (e) { b.disabled = false; onServerError(e); });
      });
      if ($('fTest')) $('fTest').addEventListener('click', function () { call('hrLineTest', state.token).then(function (x) { toast(x.ok ? 'ส่งข้อความทดสอบแล้ว' : x.error); }).catch(onServerError); });
      if ($('fGroup')) $('fGroup').addEventListener('click', lineGroupDialog);
      $('fLiffCopy').addEventListener('click', function () { var i = $('fLiffUrl'); i.select(); try { navigator.clipboard.writeText(L.liffPage); } catch (e) { document.execCommand('copy'); } toast('คัดลอก Endpoint URL แล้ว'); });
      $('fLiffSave').addEventListener('click', function () {
        var b = this; b.disabled = true;
        call('hrSetLiff', state.token, $('fLiff').value.trim()).then(function (x) {
          b.disabled = false;
          if (!x.ok) { toast(x.error); return; }
          toast(x.liffId ? 'บันทึก LIFF ID แล้ว — คำขอลาใหม่จะใช้หน้าอนุมัติ LIFF' : 'ลบ LIFF ID แล้ว — ใช้ปุ่มในการ์ดแบบเดิม'); formSettings();
        }).catch(function (e) { b.disabled = false; onServerError(e); });
      });
      apprBind();
    }).catch(onServerError);
  }
  // ผู้มีสิทธิ์อนุมัติในการ์ด LINE — กำหนดด้วยบัญชี LINE ของแต่ละคน (เพิ่มด้วยรหัสครั้งเดียวที่คนนั้นพิมพ์ในกลุ่ม)
  function apprHtml(list) {
    return (list.length
      ? '<p class="muted" style="margin:4px 0 6px">เฉพาะคนในรายชื่อนี้ที่กดปุ่มในการ์ดคำขอลาได้ · คนอื่นกดแล้วบอทจะตอบว่าไม่มีสิทธิ์</p><div class="happr">' + list.map(function (a) {
          return '<div class="happr-i"><span>👤 <b>' + esc(a.name || 'LINE') + '</b><small class="muted"> · เพิ่มเมื่อ ' + dd(a.addedAt) + '</small></span><button type="button" class="btn btn-sm btn-line" data-apdel="' + esc(a.id) + '" data-apname="' + esc(a.name || '') + '">ลบสิทธิ์</button></div>';
        }).join('') + '</div>'
      : '<p class="muted" style="margin:4px 0 6px">⚠️ ยังไม่ได้กำหนด — ตอนนี้<b>ทุกคนในกลุ่ม</b>กดอนุมัติได้ · เพิ่มอย่างน้อย 1 คน แล้วจะเหลือเฉพาะคนในรายชื่อ</p>')
      + '<div class="pfoot"><button type="button" class="btn btn-sm btn-primary" id="apAdd">+ เพิ่มผู้อนุมัติ</button></div>';
  }
  function apprBind() {
    var box = $('apprBox'); if (!box) return;
    $('apAdd').addEventListener('click', apprDialog);
    Array.prototype.forEach.call(box.querySelectorAll('[data-apdel]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-apdel'), nm = b.getAttribute('data-apname');
        ask({ title: 'ลบสิทธิ์อนุมัติของ ' + nm + '?', text: 'คนนี้จะกดอนุมัติ / ไม่อนุมัติในกลุ่ม LINE ไม่ได้อีก (ถ้าลบจนไม่เหลือใคร ทุกคนในกลุ่มจะกดได้)', ok: 'ลบสิทธิ์', tone: 'danger' }).then(function (ok) {
          if (!ok) return;
          call('hrRemoveApprover', state.token, id).then(function (r) { if (!r.ok) return toast(r.error); box.innerHTML = apprHtml(r.approvers); apprBind(); toast('ลบสิทธิ์แล้ว'); }).catch(onServerError);
        });
      });
    });
  }
  function apprDialog() {
    openModal({ color: state.dept.color, icon: 'send', wide: true, title: 'เพิ่มผู้มีสิทธิ์อนุมัติใน LINE', noCancel: true, ok: 'เสร็จแล้ว',
      body: '<div id="apBody"><span class="spinner dark"></span> กำลังสร้างรหัส…</div>',
      onOpen: function () { apprCode(); },
      submit: function () { clearInterval(H.apT); closeModal(); formSettings(); return Promise.resolve(); } });
  }
  function apprCode() {   // รหัสใช้ได้ 1 นาที · กด "ขอรหัสใหม่" ได้ทันที (รหัสเก่าใช้ไม่ได้)
    clearInterval(H.apT);
    call('hrApproverCode', state.token).then(function (r) {
      var g = $('apBody'); if (!g || !r.ok) return;
      var cmd = 'ขอสิทธิ์อนุมัติ ' + r.code, n0 = r.approvers.length, end = Date.now() + (r.sec || 60) * 1000;
      g.innerHTML = '<ol class="hlgol"><li>ให้คนที่จะได้สิทธิ์ (ต้องอยู่ในกลุ่ม LINE แจ้งการลา) พิมพ์ข้อความนี้ในกลุ่ม<div class="hlgcode"><code>' + esc(cmd) + '</code><button type="button" class="btn btn-sm btn-line" id="apCopy">คัดลอก</button></div>'
        + '<small id="apLeft" class="muted"></small></li>'
        + '<li>รอบอทตอบ "✅ เพิ่ม … เป็นผู้มีสิทธิ์อนุมัติ" แล้วกด "ตรวจสอบ" · เพิ่มคนต่อไปให้กด "ขอรหัสใหม่"</li></ol>'
        + '<div id="apNow" class="muted" style="font-size:13px"></div><div class="pfoot"><button type="button" class="btn btn-sm btn-line" id="apCheck">↻ ตรวจสอบ</button><button type="button" class="btn btn-sm btn-line" id="apNew">ขอรหัสใหม่</button></div>';
      var tick = function () {
        var el = $('apLeft'); if (!el) { clearInterval(H.apT); return; }
        var left = Math.max(0, Math.round((end - Date.now()) / 1000));
        el.innerHTML = left ? 'รหัสใช้ได้ 1 คน ครั้งเดียว · หมดอายุใน <b>' + left + '</b> วินาที' : '<b style="color:#dc2626">รหัสหมดอายุแล้ว</b> — กด "ขอรหัสใหม่" ได้เลย';
        if (!left) clearInterval(H.apT);
      };
      tick(); H.apT = setInterval(tick, 1000);
      $('apCopy').addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(cmd) : Promise.reject()).then(function () { toast('คัดลอกแล้ว'); }, function () { toast(cmd); }); });
      $('apNew').addEventListener('click', function () { this.disabled = true; apprCode(); });
      $('apCheck').addEventListener('click', function () {
        var b = this; b.disabled = true;
        call('hrApproverList', state.token).then(function (x) {
          b.disabled = false;
          var add = x.approvers.length > n0 ? x.approvers[x.approvers.length - 1] : null;
          $('apNow').innerHTML = add ? '✅ เพิ่ม <b>' + esc(add.name) + '</b> แล้ว' : 'ยังไม่มีคนใหม่ (ตรวจเมื่อ ' + new Date().toTimeString().slice(0, 5) + ' น.)';
          var box = $('apprBox'); if (box) { box.innerHTML = apprHtml(x.approvers); apprBind(); }
        }).catch(function (e) { b.disabled = false; onServerError(e); });
      });
    }).catch(onServerError);
  }
  // ผูก / เปลี่ยนกลุ่ม LINE ที่รับแจ้งคำขอลา (OA ฝ่ายบุคคล) — ดึงรหัสล่าสุดทุกครั้ง (รหัสใช้ได้ครั้งเดียว)
  function lineGroupDialog() {
    openModal({ color: state.dept.color, icon: 'send', wide: true, title: 'กลุ่ม LINE ที่รับแจ้งคำขอลา', noCancel: true, ok: 'ปิด',
      body: '<div id="lgBody"><span class="spinner dark"></span> กำลังโหลด…</div>',
      onOpen: function () { lineGroupBody(); }, submit: function () { closeModal(); formSettings(); return Promise.resolve(); } });
  }
  function lineGroupBody(msg) {
    return call('hrFormInfo', state.token).then(function (r) {
      var L = r.line, g = $('lgBody'); if (!g) return;
      var cmd = 'ตั้งค่ากลุ่ม HR ' + L.setupCode, bot = L.botName ? '"' + L.botName + '"' : 'ของฝ่ายบุคคล';
      g.innerHTML = '<div class="hlgnow ' + (L.group ? 'ok' : 'bad') + '">' + (L.group ? '✓ ตอนนี้คำขอลาส่งเข้ากลุ่มที่ผูกไว้' : '✕ ยังไม่ได้ผูกกลุ่ม') + '</div>'
        + (msg ? '<p class="muted" style="margin:0 0 10px;font-size:13px">' + esc(msg) + '</p>' : '')
        + '<b>' + (L.group ? 'เปลี่ยนไปส่งเข้ากลุ่มอื่น' : 'ผูกกลุ่ม') + '</b><ol class="hlgol"><li>เชิญบอท ' + esc(bot) + ' เข้ากลุ่ม LINE ที่ต้องการ (ถ้ายังไม่อยู่ในกลุ่ม)</li>'
        + '<li>พิมพ์ข้อความนี้ในกลุ่มนั้น<div class="hlgcode"><code>' + esc(cmd) + '</code><button type="button" class="btn btn-sm btn-line" id="lgCopy">คัดลอก</button></div><small class="muted">รหัสใช้ได้ครั้งเดียว · กลุ่มเดิมจะไม่ได้รับแจ้งอีก</small></li>'
        + '<li>รอบอทตอบ "✅ ตั้งกลุ่มนี้…" แล้วกด "ตรวจสอบ"</li></ol>'
        + '<div class="pfoot"><button type="button" class="btn btn-sm btn-line" id="lgCheck">↻ ตรวจสอบ</button>'
        + (L.group ? '<button type="button" class="btn btn-sm btn-line" id="lgTest">' + icon('send', 15) + ' ส่งข้อความทดสอบเข้ากลุ่ม</button>' : '') + '</div>';
      $('lgCopy').addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(cmd) : Promise.reject()).then(function () { toast('คัดลอกแล้ว'); }, function () { toast(cmd); }); });
      $('lgCheck').addEventListener('click', function () { this.disabled = true; lineGroupBody('ตรวจสอบแล้ว ' + new Date().toTimeString().slice(0, 5) + ' น.'); });
      if ($('lgTest')) $('lgTest').addEventListener('click', function () {
        var b = this; b.disabled = true;
        call('hrLineTest', state.token).then(function (x) { b.disabled = false; toast(x.ok ? 'ส่งข้อความทดสอบแล้ว ดูในกลุ่ม LINE' : (x.error || 'ส่งไม่สำเร็จ')); }).catch(function (e) { b.disabled = false; onServerError(e); });
      });
    }).catch(onServerError);
  }
  function loadQr(cb) {
    if (window.QRCode) return cb();
    var sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; sc.onload = cb; document.head.appendChild(sc);
  }
  function poster(url) {   // ป้าย A4 ติดที่จุดตอกบัตร
    pageSize('portrait');
    $('main').innerHTML = '<div class="pbar noprint"><button class="btn btn-sm btn-line" id="pBack2">' + icon('back', 16) + ' กลับ</button><button class="btn btn-sm btn-primary" id="pPrint2">' + icon('print', 16) + ' พิมพ์</button></div>'
      + '<div class="hposter">' + (document.querySelector('.brand-logo') ? '<img class="slogo" src="' + document.querySelector('.brand-logo').src + '" alt="">' : '') + '<h2>ขอลา สแกนที่นี่</h2><h3 lang="my">ခွင့်တောင်းရန် ဤနေရာတွင် စကင်ဖတ်ပါ</h3><div id="qrBig"></div>'
      + '<p>1. สแกน QR ด้วยกล้องมือถือ · 2. เลือกชื่อตัวเอง · 3. กรอกการลาแล้วกดส่ง</p><p lang="my">၁။ ဖုန်းကင်မရာဖြင့် QR ကို စကင်ဖတ်ပါ · ၂။ သင့်နာမည်ကို ရွေးပါ · ၃။ ခွင့်အချက်အလက်ဖြည့်ပြီး ပို့ပါ</p><small>' + COMPANY_TH + ' · ฝ่ายบุคคล</small></div>';
    loadQr(function () { new window.QRCode($('qrBig'), { text: url, width: 420, height: 420, correctLevel: window.QRCode.CorrectLevel.M }); });
    $('pBack2').addEventListener('click', function () { pageSize(''); settings(); });
    $('pPrint2').addEventListener('click', function () { window.print(); });
  }
  function logPage() {
    $('main').innerHTML = '<h3>ประวัติการแก้ไข</h3><p class="lead">บันทึกทุกครั้งที่เพิ่ม/แก้/ลบข้อมูล</p><div id="lOut" class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
    call('hrLog', state.token, 300).then(function (r) {
      $('lOut').outerHTML = '<div class="ptable-wrap"><table class="ptable"><thead><tr><th>เวลา</th><th>การทำงาน</th><th>ข้อมูล</th><th>รายละเอียด</th></tr></thead><tbody>'
        + (r.rows.map(function (x) { return '<tr><td class="nw">' + esc(x.time) + '</td><td>' + esc(x.action) + '</td><td>' + esc(x.table) + '</td><td>' + esc(String(x.detail).replace(/data:image\/[^"]+/g, '[รูป]')) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="muted">ยังไม่มีประวัติ</td></tr>') + '</tbody></table></div>';
    }).catch(onServerError);
  }

  // ---------- CSS ของโมดูล ----------
  var css = document.createElement('style');
  css.textContent = [
    '.hsel{min-height:42px;padding:6px 10px;border:1.5px solid var(--line);border-radius:10px;font:inherit;background:#fff;color:inherit}.hlvbar .pchk{display:flex;align-items:center;gap:6px;font-weight:600}',
    '.hbcards{display:none}.hbc{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px;margin:0 0 10px;cursor:pointer}.hbc>b{font-size:15.5px}',
    '.hbcg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.hbcg div{background:#f0fdf4;border-radius:10px;padding:6px 8px}.hbcg div.warn{background:#fffbeb}.hbcg div.neg{background:#fef2f2}.hbcg span{display:block;font-size:13px;color:#475569;font-weight:600}.hbcg b{display:block;font-size:14.5px}.hbcg small{font-size:12px;color:#64748b}',
    '.hbcx{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-size:14px;font-weight:600}.hbcx .neg{color:#b91c1c}.hbcx .warn{color:#c2410c}',
    '@media (max-width:700px){.hbcards{display:block}.hbalw{display:none}}',
    '.ckqbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:6px 0 0}.ckq{flex:1 1 240px;min-height:42px;padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;font:inherit;background:#fff}.ckq:focus{outline:none;border-color:var(--c)}.ckonly{display:flex;gap:6px;align-items:center;font-size:14px;min-height:42px;cursor:pointer}.ckonly input{width:18px;height:18px}.ckqres{font-size:13.5px;margin:4px 0 0;min-height:0}.ckemp{max-height:340px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:6px 10px;margin:6px 0}.ckg{padding:6px 0;border-bottom:1px solid #eef2f7}.ckg:last-child{border-bottom:0}.ckgh{display:flex;gap:8px;align-items:center;min-height:36px;cursor:pointer}.cke{display:flex;gap:8px;align-items:center;min-height:36px;padding-left:26px;cursor:pointer;font-size:14.5px;flex-wrap:wrap}.ckg input{width:18px;height:18px}.cktag{background:#dcfce7;color:#166534;border-radius:6px;padding:0 6px;font-size:12px;font-weight:700}.ckfaces{display:flex;flex-direction:column;gap:8px;margin:6px 0}.ckf{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:8px 10px;flex-wrap:wrap}.ckf small{display:block}.ckfb{display:flex;gap:6px;flex-wrap:wrap}.ckimg{width:120px;border-radius:10px;margin-top:6px;display:block}'
    + '.cklsum{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.cklsum span{background:#f1f5f9;border-radius:999px;padding:4px 12px;font-size:14px}.cklsum .g{background:#dcfce7;color:#166534}.cklsum .r{background:#fee2e2;color:#991b1b}'
    + '.ckld{font-weight:700;margin:12px 0 4px;padding:4px 0;border-bottom:2px solid var(--line);font-size:14.5px}.ckld small{color:#64748b;font-weight:400}'
    + '.cklr{display:flex;gap:10px;align-items:flex-start;padding:8px 6px;border-bottom:1px solid #eef2f7}.cklr.bad{background:#fff5f5}.cklt{font-variant-numeric:tabular-nums;font-weight:700;min-width:44px;color:#334155}.ckli{width:22px;text-align:center}'
    + '.cklm{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}.cklm small{flex-basis:100%;color:#475569;font-size:13.5px;overflow-wrap:anywhere}.ckln{color:#334155;font-size:14px}'
    + '.cklp{border-radius:999px;padding:1px 8px;font-size:12.5px;font-weight:700}.cklp.ok{background:#dcfce7;color:#166534}.cklp.no{background:#fee2e2;color:#991b1b}'
    + '.cksch{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;border:1px solid var(--line);border-left:5px solid var(--c);border-radius:10px;padding:10px 12px;margin:6px 0;background:#fff}.ckschm{flex:1 1 260px;min-width:0}.ckschm b{font-size:15.5px}.ckscht{font-size:14px;margin:3px 0 6px;color:#1f2937}.ckschp{display:flex;flex-wrap:wrap;gap:5px}.ckschp span{background:#eef2ff;color:#3730a3;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:600}'
    + '.schh{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 6px}.schdays{display:flex;flex-direction:column;gap:6px}.schd{display:grid;grid-template-columns:minmax(110px,1fr) 1fr 1fr;gap:8px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:6px 10px;background:#fff}.schd.off{background:#f8fafc}.schd.off .scht{opacity:.45}.schdn{display:flex;gap:8px;align-items:center;font-weight:600;min-height:40px;cursor:pointer}.schdn input{width:20px;height:20px}.scht{display:flex;gap:6px;align-items:center;font-size:13.5px}.scht input{flex:1;min-width:0;min-height:40px;padding:4px 8px;border:1.5px solid var(--line);border-radius:8px;font:inherit}.schot{background:#fef3c7;color:#92400e;border-radius:6px;padding:0 6px;font-size:12px;font-weight:600}.schppl{max-height:260px}'
    + '@media(max-width:520px){.schd{grid-template-columns:1fr 1fr}.schdn{grid-column:1/-1;min-height:32px}}',
    '.hnew{display:inline-flex;align-items:center;gap:4px;background:#dc2626;color:#fff;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;margin-top:4px;white-space:nowrap;animation:hnewp 1.2s ease-in-out infinite}.hnew.seen{background:#2563eb;animation:none}',
    '.pinfo .hnew{align-self:flex-start;margin-top:6px}.hnewbox{background:#fef2f2;border:1.5px solid #fca5a5;border-radius:14px;padding:10px 12px;margin:0 0 14px}.hnewbox>b{display:block;color:#b91c1c;margin-bottom:6px}',
    '@keyframes hnewp{0%,100%{box-shadow:0 0 0 0 rgba(220,38,38,.55);opacity:1}50%{box-shadow:0 0 0 6px rgba(220,38,38,0);opacity:.75}}',
    '.hpcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}.hpc{background:#fff;border:1px solid var(--line);border-left:5px solid #f59e0b;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:var(--shadow);min-width:0}',
    // รายการลาแบบกระชับ (ผู้ใช้ขอ 27/11/69: แถวสูงเกิน): ประเภท · ชั่วโมง · สถานะ อยู่บรรทัดเดียวด้านขวา
    '@media (min-width:1000px){.plist.hlvgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.plist.hlvgrid>.prow,.plist.hlvgrid>.panel{margin:0}.plist.hlvgrid>.panel{grid-column:1/-1}.plist.hlvgrid .prow.hlv .pprice{display:grid;grid-template-columns:auto auto;gap:3px 6px;justify-items:end;align-items:center}.plist.hlvgrid .prow.hlv .pprice>.htype{grid-column:1/-1}}'
    + '.prow.hlv{padding:7px 12px;gap:10px;flex-wrap:nowrap}.prow.hlv .hph.sm{width:34px;height:42px}.prow.hlv .pinfo b{font-size:15px}.prow.hlv .pinfo small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.prow.hlv .pinfo{min-width:0;flex:1}'
    + '.prow.hlv .pprice{display:flex;flex-direction:row;align-items:center;gap:8px;flex:0 0 auto}.prow.hlv .pprice small{white-space:nowrap}'
    + '@media (max-width:640px){.prow.hlv .pprice{flex-direction:column;align-items:flex-end;gap:2px}}',
    '.hpc-head{display:flex;gap:12px;align-items:center}.hpc-head .hph{flex:0 0 auto}.hpc-who{min-width:0;display:flex;flex-direction:column;gap:2px}.hpc-who b{font-size:16px;line-height:1.3;word-break:break-word}.hpc-nick{align-self:flex-start;font-size:13px;font-weight:700;color:#1e40af;background:#eff6ff;border-radius:99px;padding:1px 10px}',
    '.hpc-what{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:14.5px}.hpc-len{color:var(--muted)}',
    '.hpc-bal{display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:12px;font-size:12.5px}.hpc-bal span{display:flex;flex-direction:column;flex:1;min-width:0}.hpc-bal b{font-size:14.5px}.hpc-bal i{font-style:normal;font-weight:700}.hpc-bal.pos{background:#f0fdf4;color:#166534}.hpc-bal.neg{background:#fef2f2;color:#b91c1c}',
    '.hpc-info{display:flex;flex-direction:column;gap:4px;font-size:13.5px}.hpc-info>div{display:flex;gap:8px}.hpc-info span{flex:0 0 76px;color:var(--muted);font-size:12.5px}',
    '.hpc-btns{display:grid!important;grid-template-columns:1fr 1fr;gap:8px;margin-top:auto;padding-top:2px}.hpc-btns .btn{width:100%;justify-content:center;min-height:42px;margin:0}.hpc-btns .hdone-tag{grid-column:1/-1}',
    '@media (max-width:560px){.hpcs{grid-template-columns:1fr}}',
    '.hsex{display:block;font-weight:600;color:var(--ink)}.hnat{width:100%;border-collapse:collapse;font-size:14.5px}.hnat th,.hnat td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:right}.hnat th:first-child,.hnat td:first-child{text-align:left}',
    '.hnat th{font-size:13px;color:var(--muted);font-weight:600}.hnat .m{color:#2563eb}.hnat .f{color:#db2777}.hnat .u{color:#64748b}.hnat tr.tot td{border-bottom:0;border-top:2px solid var(--line);font-weight:700}',
    '.hlist{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}.hlr{display:grid;grid-template-columns:64px minmax(0,1fr) 130px 140px 170px;gap:12px;align-items:center;width:100%;padding:10px 14px;border:0;border-bottom:1px solid #eef0f3;background:#fff;text-align:left;font:inherit;color:inherit;cursor:pointer}.hlist>.hlr:last-child{border-bottom:0}.hlr:hover{background:#f8fafc}.hlr.hlh{background:#f8fafc;cursor:default;font-size:12.5px;font-weight:700;color:var(--muted);padding:8px 14px}',
    '.hld{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:50px;border-radius:10px;background:#f1f5f9;line-height:1.1;padding:4px 2px}.hld b{font-size:21px}.hld span{font-size:12px;color:var(--muted)}.hld small{font-size:10.5px;color:var(--muted);margin-top:2px}.hlr.c-absent .hld{background:#fee2e2}.hlr.c-late .hld{background:#ffedd5}.hlr.c-leave .hld{background:#dbeafe}',
    '.hlp{display:flex;align-items:center;gap:10px;min-width:0}.hlp>div{min-width:0}.hlp b{display:block;font-size:15px;line-height:1.3}.hlp .hnk{font-weight:500;color:var(--muted)}.hlp small{display:block;color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hla{font-size:14px;color:#334155}.hla b{font-size:15px}.hls .hst{margin:0}.hsrc{display:inline-block;font-size:12.5px;color:#475569;background:#f1f5f9;border:1px dashed #cbd5e1;border-radius:99px;padding:2px 9px;white-space:nowrap}',
    '.hlm{display:contents}.hlbody>.hlr:last-child{border-bottom:0}',
    // คอมพิวเตอร์: แถวละ 2 รายการ (ผู้ใช้ขอ 30/11/69: รายการยาวเกินไป) — วันที่ | ชื่อ + ประเภท · จำนวน | สถานะ
    '@media (min-width:1000px){.hlist .hlr.hlh{display:none}.hlbody{display:grid;grid-template-columns:1fr 1fr}.hlbody>.hlr{grid-template-columns:58px minmax(0,1fr) auto;grid-template-areas:"d p s" "d m s";row-gap:4px;border-right:1px solid #eef0f3}.hlbody>.hlr:nth-child(2n){border-right:0}.hlbody>.hlr:nth-last-child(2):nth-child(odd){border-bottom:0}.hlbody .hld{grid-area:d}.hlbody .hlp{grid-area:p}.hlbody .hlm{grid-area:m;display:flex;align-items:center;gap:12px;padding-left:50px}.hlbody .hls{grid-area:s;align-self:center}}',
    '@media (max-width:760px){.hlr.hlh{display:none}.hlr{grid-template-columns:56px auto minmax(0,1fr);grid-template-areas:"d p p" "d t a" "d s s";gap:6px 10px;align-items:start}.hlr .hld{grid-area:d;align-self:stretch}.hlr .hlp{grid-area:p}.hlr .hlt{grid-area:t}.hlr .hla{grid-area:a;align-self:center}.hlr .hls{grid-area:s}}',
    '.hmph{width:34px;height:42px;border-radius:8px;object-fit:cover;flex:none;background:#e5e7eb;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:#64748b}.hmnm{display:flex;align-items:center;gap:8px}.hmt .hmname{min-width:160px}',
    '.hrsync{margin:-6px 0 12px;font-size:12.5px;color:var(--muted)}',
    '#main .li.hbdnow{background:linear-gradient(90deg,#fdf2f8,#fce7f3);border:1.5px solid #f472b6;border-radius:12px;padding:8px 10px;margin:2px 0}#main .li.hbdnow b{color:#be185d}',
    '.hbdtag{display:inline-block;margin-right:6px;padding:1px 8px;border-radius:999px;background:#db2777;color:#fff;font-style:normal;font-size:12px;font-weight:700;vertical-align:1px}',
    '.hjobtag{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:#ffedd5;color:#c2410c;font-style:normal;font-size:12px;font-weight:700;vertical-align:1px}',
    '.hlcats{margin:4px 0 12px}.hlcats .chip b{margin-left:4px;font-weight:800}.hlsec{margin-bottom:14px}.hlsec>.hlist{border-left:5px solid var(--sc)}.hlsh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px 14px;border-bottom:1px solid #eef0f3}.hlsb{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:1in;min-height:38px;margin:0;padding:6px 16px;border-radius:10px;background:var(--sc);color:#fff;font-size:16px;font-weight:700;box-sizing:border-box}.hlsb span{background:rgba(255,255,255,.25);border-radius:99px;padding:0 9px;font-size:14px;font-weight:800}.hlshint{margin-left:auto;font-size:13px;color:var(--muted)}.hlempty{padding:14px;color:var(--muted);font-size:14px}@media (max-width:560px){.hlshint{margin-left:0;width:100%}}.hlnote{margin:-2px 0 8px;font-size:13px;color:#9a3412}.prow.hlate{border-left:4px solid #f97316}',
    '.hmpanel{margin-top:6px}.hmhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:10px}.hmhead h4{margin:0;flex:1;min-width:200px}.hmwrap{overflow:auto;max-height:75vh;border:1px solid var(--line);border-radius:10px}.hmt{border-collapse:separate;border-spacing:0;font-size:12px;min-width:100%}.hmt th,.hmt td{border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;padding:4px 5px;text-align:center;white-space:nowrap;line-height:1.25}.hmt thead th{position:sticky;top:0;background:#ecfccb;z-index:2;font-weight:700}.hmt thead tr:nth-child(2) th{top:24px}.hmt th.we,.hmt td.we{background:#fdf2fb}.hmt thead th.we{background:#fbcfe8}.hmt .hmn{width:28px;color:var(--muted)}.hmt .hmname{position:sticky;left:0;background:#fff;z-index:1;text-align:left;min-width:120px}.hmt thead .hmname{z-index:3;background:#ecfccb}.hmt .hmname small{display:block;color:var(--muted);font-size:11px;font-weight:400}.hmt .hmg{text-align:left;color:var(--muted);max-width:110px;overflow:hidden;text-overflow:ellipsis}.hmt td{min-width:54px;height:34px}.hmt .hms{background:#fff7ed;font-weight:600;min-width:44px}.hmt thead .hms{background:#fed7aa}.hmt .hms.b{font-weight:800}.hmt td.hmr,.hmleg .hmr{background:#ef4444;color:#fff;font-weight:700;padding:1px 4px;border-radius:3px}.hmt tfoot td{position:sticky;bottom:0;background:#fbe5d6;font-weight:700;z-index:1}.hmt tfoot .hmft{text-align:right;left:0;z-index:2}.hmleg{font-size:12.5px;margin:8px 0 0}@media (max-width:700px){.hmt .hmn,.hmt .hmg{display:none}.hmt tfoot .hmft{text-align:left}}',
    '.hmpanel{container:hm/inline-size}.hmt .hmshort{display:none}.hmlegs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}.hmlg{font-size:12px;padding:2px 8px;border-radius:6px;color:#1f2937;border:1px solid rgba(0,0,0,.08)}',
    '@container hm (min-width:900px){.hmwrap{overflow:visible;max-height:none}.hmt{table-layout:fixed;width:100%;min-width:0;font-size:11px}.hmt col.cn{width:26px}.hmt col.cname{width:150px}.hmt col.cg{width:58px}.hmt col.cs{width:40px}.hmt thead th,.hmt tfoot td,.hmt .hmname,.hmt thead .hmname,.hmt tfoot .hmft{position:static}.hmt th,.hmt td{padding:2px 1px;min-width:0;overflow:hidden;text-overflow:clip}.hmt td{height:46px}.hmt .hmname{min-width:0;padding-left:4px}.hmnm{gap:5px}.hmnm>div{min-width:0}.hmt .hmname b,.hmt .hmname small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hmt .hmg{font-size:10.5px;max-width:none}.hmt .hms{min-width:0;font-size:11px}.hmt thead .hms{white-space:normal;line-height:1.15;font-size:10px}.hmt .hmfull{display:none}.hmt .hmshort{display:block}.hmshort .hmw{display:none}.hmshort .hmv{display:block;font-weight:700;font-size:11.5px}.hmv small{display:none}.hmph{width:30px;height:38px}}',
    '@container hm (min-width:1450px){.hmshort .hmw{display:block;font-size:10px;letter-spacing:-.3px;line-height:1.2}.hmv small{display:inline;font-size:9px;font-weight:400;margin-left:1px}}',
    '.hlsum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}.hlsum>div{background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:8px 6px;text-align:center}.hlsum b{display:block;font-size:22px;color:#c2410c;line-height:1.2}.hlsum span{font-size:13px;color:#9a3412}.hlbar{display:block;height:6px;border-radius:4px;background:#ffedd5;margin:4px 0 3px;overflow:hidden}.hlbar em{display:block;height:100%;background:#f97316;border-radius:4px}',
    '.hnat tr.job td:first-child{color:#c2410c}.hred{color:#dc2626 !important}.hlgnow{padding:10px 12px;border-radius:10px;font-weight:600;margin-bottom:12px}.hlgnow.ok{background:#dcfce7;color:#15803d}.hlgnow.bad{background:#fee2e2;color:#991b1b}.hlgol{margin:6px 0 12px;padding-left:22px;line-height:1.6}.hlgol li{margin-bottom:6px}',
    '.happr{display:flex;flex-direction:column;gap:6px;margin-bottom:4px}.happr-i{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--surface,#fff);border:1px solid var(--line);border-radius:10px;padding:8px 10px}',
    '.hlgcode{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0 2px}.hlgcode code{background:#f1f5f9;border:1px solid var(--line);border-radius:8px;padding:7px 10px;font-size:15px;font-weight:700;user-select:all}',
    '.hgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}.hcard{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px;text-align:left;box-shadow:var(--shadow);color:inherit}.hcard:hover{border-color:var(--c)}.hcard.off{opacity:.55}.hjb{margin:18px 0 8px;padding:6px 12px;border-radius:10px;background:color-mix(in srgb,var(--c) 12%,white);color:var(--c)}.hjb span{font-weight:600;font-size:14px;color:#475569;margin-left:6px}',
    '.hph{width:64px;height:80px;object-fit:cover;border-radius:10px;flex:none;background:#e2e8f0;display:inline-grid;place-items:center;font-weight:700;font-size:22px;color:#64748b}.hph.sm{width:40px;height:50px;font-size:15px;border-radius:8px}.hph.xs{width:28px;height:35px;font-size:12px;border-radius:6px}',
    '.hinfo{min-width:0;display:flex;flex-direction:column;gap:2px;font-size:13.5px}.hinfo b{font-size:14.5px}.hinfo span{color:#334155}.hinfo small{font-size:12px}.hinfo small.htenure{color:#15803d;font-weight:600}',
    '.hprof{display:flex;gap:18px;flex-wrap:wrap;margin-bottom:14px}.hprof-ph{display:flex;flex-direction:column;gap:6px;align-items:center}.hbig{width:150px;height:188px;object-fit:cover;border-radius:14px;background:#e2e8f0;display:inline-grid;place-items:center;font-size:48px;font-weight:700;color:#64748b}',
    '.hkvs{flex:1;min-width:260px;display:grid;grid-template-columns:1fr 1fr;gap:6px 18px}.hkv{display:flex;flex-direction:column;font-size:14px;border-bottom:1px dashed var(--line);padding-bottom:4px}.hkv span{font-size:12px;color:var(--muted)}',
    '.hquota{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:6px}.hquota div{background:#f8fafc;border-radius:10px;padding:6px;text-align:center}.hquota span{display:block;font-size:11.5px;color:var(--muted)}.hquota b{font-size:18px}.hquota small{font-size:11px;color:var(--muted);margin-left:2px}.hquota em{display:block;font-style:normal;font-size:11.5px;font-weight:600;color:#15803d}.hquota em.neg{color:#dc2626}.hquota small.hvacn{display:block;margin:3px 0 0;line-height:1.35;font-size:11.5px;color:#334155}.hqinfo{margin:4px 0 10px;padding:10px 12px;border-radius:10px;background:#f8fafc;border-left:4px solid #94a3b8;font-size:13.5px}.hqinfo:empty{display:none}.hqinfo.ok{background:#f0fdf4;border-color:#16a34a}.hqinfo.warn{background:#fffbeb;border-color:#d97706}.hqinfo.bad{background:#fef2f2;border-color:#dc2626}.hqrow{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:4px}.hqrow b{font-size:16px}.hbal td small{display:block;font-size:11px;color:var(--muted)}.hbal tr{cursor:pointer}.hbal tr:hover td{background:#f8fafc}',
    '.hfiles{display:flex;flex-direction:column;gap:4px}.hfile{display:flex;align-items:center;gap:8px;font-size:13.5px}.hfile a{display:inline-flex;gap:4px;align-items:center;color:var(--c);word-break:break-all}.hfile svg{width:14px;height:14px}',
    '.hrt tr.hmsnow td{background:#ecfdf5}.hmsno{margin-top:10px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;border-radius:10px;padding:10px 12px;font-size:14px;line-height:1.6}',
    '.hst{display:inline-block;margin-top:4px;font-size:12px;font-weight:700;padding:2px 9px;border-radius:99px}.hst.ok{background:#dcfce7;color:#15803d}.hst.wait{background:#ffedd5;color:#c2410c}.hst.no{background:#fee2e2;color:#b91c1c}.pprice .hst{display:block;width:max-content;margin-left:auto}',
    '.htype{display:inline-block;font-size:12px;font-weight:600;padding:2px 8px;border-radius:99px;background:#fef3c7;color:#b45309}.htype.sick{background:#dbeafe;color:#1d4ed8}.htype.unpaid{background:#ffedd5;color:#9a3412}.htype.birthday{background:#fce7f3;color:#be185d}.htype.absent{background:#fee2e2;color:#b91c1c}.htype.late{background:#f1f5f9;color:#475569}.htype.vacation{background:#dcfce7;color:#15803d}',
    '.hpicks{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;max-height:320px;overflow:auto;margin-top:8px}.hpick{display:flex;align-items:center;gap:8px;border:1.5px solid var(--line);border-radius:10px;padding:5px 8px;font-size:13.5px;cursor:pointer;margin:0}.hpick.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 7%,white)}.hpick small{display:block;font-size:11px;color:var(--muted)}',
    '.hpr-btns .hdone,.hpr-btns button:disabled{background:#e5e7eb!important;border-color:#d1d5db!important;color:#6b7280!important;cursor:not-allowed}.hdone-tag{display:inline-block;padding:7px 12px;border-radius:10px;background:#e5e7eb;color:#4b5563;font-weight:700;font-size:13.5px}',
    '.hpendl{margin-top:10px;padding:8px 10px;border-radius:10px;background:#f1f5f9;color:#475569;font-size:13px}.hpendl.click{cursor:pointer}.hpendl.click:hover{background:#e2e8f0}.hpendl small{color:#64748b}',
    '.hnewph{display:flex;align-items:center;gap:10px;margin-bottom:10px}.xsep{height:1px;background:var(--line);margin:8px 0}.hpend{margin-bottom:16px}.hpend>h4{margin:0 0 10px;padding:10px 14px;border-radius:12px;background:#fff7ed;border:1.5px solid #fdba74;color:#9a3412;font-size:16px}.hpr-row{display:flex;gap:10px;align-items:center;border-top:1px solid var(--line);padding:8px 0;flex-wrap:wrap}.hpr-row .pinfo small{display:block}.hpr-btns{display:flex;gap:6px}.hok{background:#16a34a;color:#fff}.hno{background:#fee2e2;color:#b91c1c}.hform{display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start}.hqr{background:#fff;padding:8px;border-radius:10px;border:1px solid var(--line);min-width:176px;min-height:176px}.hline div{padding:6px 10px;border-radius:8px;background:#fffbeb;margin-bottom:6px;font-size:14px}.hline div.ok{background:#f0fdf4}.hposter{background:#fff;text-align:center;padding:30px;border-radius:14px}.hposter h2{font-size:40px;margin:10px 0 0}.hposter h3{font-size:24px;margin:6px 0 16px;color:#334155}.hposter #qrBig{display:inline-block;padding:14px;border:3px solid #0f172a;border-radius:16px}.hposter p{font-size:17px;margin:10px 0}.hposter .slogo{height:70px}',
    '.hrt{width:100%;border-collapse:collapse;font-size:11.5px;table-layout:auto}.hrt th{background:#f1f5f9;border:1px solid #0f172a;padding:4px;text-align:center;font-size:11px}.hrt th small{font-weight:400;color:#475569}.hrt td{border:1px solid #0f172a;padding:4px;vertical-align:top}.hrt .c{text-align:center}.hrt .r{text-align:right}.hrt .b{font-weight:700}.hrt tfoot td{background:#f1f5f9;font-weight:700}.hrt.sm{font-size:11.5px;margin-bottom:6px}',
    '.hyinfo{font-size:13.5px;color:#334155;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:8px 12px;margin:0 0 8px}.hyzoom{display:flex;gap:6px;align-items:center;margin:0 0 8px}.hyzoom .btn{min-height:40px;min-width:44px}.hyzv{min-width:48px;text-align:center;font-weight:700}.hywrap{overflow:auto;max-height:calc(100vh - 150px);border:1px solid #cbd5e1;border-radius:8px;background:#fff}.hyt{border-collapse:collapse;table-layout:fixed;color:#000;background:#fff}.hyt td{padding:0 2px;white-space:nowrap;overflow:hidden;line-height:1.05}.hyempty{padding:24px;text-align:center;color:#64748b}',
    '.hrimg{width:52px;height:65px;object-fit:cover;border-radius:4px;display:inline-grid;place-items:center;background:#e2e8f0;font-size:16px;font-weight:700;color:#64748b}',
    '.hpr{display:flex;gap:16px;align-items:flex-start;margin:8px 0}.hprimg{width:130px;height:163px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;display:inline-grid;place-items:center;background:#e2e8f0;font-size:40px;color:#64748b}',
    '.hkt{border-collapse:collapse;font-size:12.5px;flex:1}.hkt.full{width:100%}.hkt th{text-align:left;font-weight:600;color:#334155;background:#f8fafc;border:1px solid #cbd5e1;padding:4px 8px;width:30%}.hkt td{border:1px solid #cbd5e1;padding:4px 8px}.hh{font-size:13px;margin:12px 0 4px;padding-left:8px;border-left:4px solid var(--c)}',
    '@media (max-width:700px){.hkvs{grid-template-columns:1fr}.hquota{grid-template-columns:repeat(3,1fr)}.hgrid{grid-template-columns:1fr}}',
    // เมนูเลือกรายงานบนมือถือ: เรียงเป็น 2 คอลัมน์ ปุ่มกว้างเท่ากัน (ผู้ใช้ขอ 3/12/69)
    '@media (max-width:700px){.pchips.hrep{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pchips.hrep .chip{margin:0;width:100%;min-height:52px;border-radius:12px;padding:6px 10px;font-size:14px;line-height:1.3;text-align:center;white-space:normal;display:flex;flex-direction:column;align-items:center;justify-content:center}.pchips.hrep .chip small{font-size:12px;opacity:.8}.hybar{display:grid!important;grid-template-columns:1fr 1fr;gap:8px}.hybar select{grid-column:1 / -1;min-height:44px}.hybar .btn{width:100%;min-height:44px;justify-content:center;margin:0}}',
    '.hcq{min-width:260px;flex:1 1 260px;max-width:420px}.hcq.none{border-color:#dc2626!important;background:#fef2f2}',
    '.hcnote{background:#ecfdf5;border:1px solid #86efac;color:#166534;border-radius:10px;padding:8px 12px;font-size:13.5px;margin-bottom:10px}',
    '.hlcard{background:#fff;color:#000;max-width:800px;margin:0 auto 18px;padding:18px 20px;border:1px solid #cbd5e1;border-radius:6px;font-family:Sarabun,"TH Sarabun New",sans-serif;font-size:13px}',
    '.hc-top{display:grid;grid-template-columns:62px 1fr auto;gap:10px;align-items:start;border-bottom:1.5px solid #000;padding-bottom:6px}.hc-logo{width:60px;height:60px;object-fit:contain}.hc-co{display:flex;flex-direction:column;line-height:1.35;font-size:12.5px}.hc-co b{font-size:15px}',
    '.hc-fm{text-align:right;display:flex;flex-direction:column;gap:2px;font-size:11.5px}.hc-fm b{font-size:14px}.hc-title{text-align:center;font-weight:700;font-size:17px;margin:8px auto 6px;border:1.5px solid #16a34a;border-radius:8px;width:max-content;padding:2px 26px}',
    '.hc-info{display:grid;grid-template-columns:1fr 96px;gap:10px;align-items:start;margin-bottom:6px}.hc-kv{display:grid;grid-template-columns:1.45fr 1fr;gap:3px 14px}.hc-kv>div{display:flex;gap:6px;align-items:baseline;min-width:0}.hc-kv span{font-weight:700;white-space:nowrap}.hc-kv b{font-weight:400;border-bottom:1px dotted #64748b;flex:1;min-width:0;min-height:1.2em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hc-pay{gap:16px!important}.hc-pay span{font-weight:400!important}.hc-q{grid-column:1 / -1;display:flex;gap:14px;white-space:nowrap}.hc-q span{font-weight:700}.hc-q u{display:inline-block;min-width:26px;text-align:center;font-weight:400}',
    '.hc-img{width:92px;height:115px;object-fit:cover;border:1px solid #94a3b8;display:inline-grid;place-items:center;background:#f1f5f9;font-size:28px;color:#64748b}',
    '.hc-t{width:100%;border-collapse:collapse;table-layout:fixed}.hc-t th,.hc-t td{border:1px solid #000;padding:1px 2px;font-size:11px;vertical-align:middle;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hc-t th{font-weight:600;background:#fff;line-height:1.15;height:20px;font-size:10.5px;letter-spacing:-.2px}.hc-t th small{font-weight:400}.hc-t td{height:20px;line-height:1}.hc-t .c{text-align:center}.hc-t .b{font-weight:700}.hc-t td.on{background:#fef9c3;font-weight:700}.hc-t .why{font-size:10.5px;text-align:left}.hc-t td.rg{font-size:9.5px;letter-spacing:-.3px;text-overflow:clip}',
    '.hc-sum{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:6px;font-size:12px}.hc-note{display:flex;gap:8px;margin-top:6px;font-size:11.5px;line-height:1.45}',
    '@media (max-width:700px){.hlcard{padding:10px;font-size:12px}.hc-top{grid-template-columns:44px 1fr}.hc-logo{width:42px;height:42px}.hc-fm{grid-column:1 / -1;text-align:left}.hc-info{grid-template-columns:1fr 70px}.hc-kv{grid-template-columns:1fr}.hc-img{width:68px;height:85px}.hc-t th,.hc-t td{font-size:9.5px;padding:1px}.hlcard{overflow-x:auto}.hc-t{min-width:640px}}',
    '@media print{body:has(.hlcard) #main>*:not(#rOut),body:has(.hlcard) #rOut>:not(.hlcard){display:none!important}.hlcard{break-inside:avoid;page-break-inside:avoid;overflow:hidden}.hlcard{border:0;border-radius:0;padding:0;margin:0;max-width:none;break-after:page;font-size:10.5pt}.hlcard:last-child{break-after:auto}.hc-t th,.hc-t td{font-size:9pt}.hc-t td,.hc-t th{height:17px;font-size:8.5pt}.hc-t td.rg{font-size:7pt}.hc-info{margin-bottom:4px}.hc-title{margin:5px auto 4px}.hc-t tr{break-inside:avoid}.hc-kv,.hc-q{font-size:10pt}}',
    '@media print{.hrt{font-size:7.5pt}.hrt th{font-size:7pt}.hrimg{width:38px;height:48px}.hrt tr{break-inside:avoid}.hkt{font-size:9pt}.hh{font-size:10pt}}'
  ].join('\n');
  document.head.appendChild(css);
})();
