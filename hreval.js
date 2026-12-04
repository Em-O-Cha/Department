// ==================== ฝ่ายบุคคล: แบบฟอร์มประเมินผลการปฏิบัติงานประจำปี ====================
// ผู้ใช้ขอ 4/12/69 พร้อมไฟล์ Excel "แบบฟอร์มประเมิน" — window.HREVAL · hr.js เรียก page() (เมนู h_eval)
// ข้อมูล: API hrEvalLoad / hrEvalSave / hrEvalSetApprover (HrEval.gs)
// รอบประเมิน 1 ม.ค. – 15 ธ.ค. · วันที่ประเมิน / วันที่ลงชื่อ = 15 ธ.ค. ของปีนั้น
// ผู้ใช้แก้ 4/12/69: HR ให้คะแนนเฉพาะส่วนที่ 1 (ตามเกณฑ์วันลา / ขาด / สาย) + ส่วนที่ 3 (คะแนนเต็มของช่วงอายุงาน) อัตโนมัติ
// ส่วนที่ 2 / ส่วนที่ 4 และชื่อผู้ประเมิน = หัวหน้างานเขียนในกระดาษ (พิมพ์เว้นว่าง) · พิมพ์ได้รายคน และทุกคน (1 คน / A4 แนวตั้ง)
// สแกนรวมหลายคน (4/12/69): QR มุมล่างขวาของแบบที่พิมพ์ → อ่านแล้วแยกหน้าให้แต่ละคน (แบบเก่าไม่มี QR → OCR ชื่อ)
(function () {
  var E = window.HREVAL = { data: null, year: '', q: { f: 'all', s: '' }, sel: {} };
  var DAY_H = 8;
  var TM = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var ITEMS = [
    ['คุณภาพของงาน (Quality of Work)', 'ความถูกต้อง แม่นยำ รอบคอบ และความเรียบร้อยของผลงาน'],
    ['ปริมาณงานและความรวดเร็ว (Quantity & Speed)', 'สามารถส่งมอบงานได้ตามเป้าหมายและทันกำหนดเวลา'],
    ['ความรู้ความสามารถในงาน (Job Knowledge)', 'ความเข้าใจในหน้าที่ ทักษะวิชาชีพ และการแก้ปัญหาเฉพาะหน้า'],
    ['ความรับผิดชอบและวินัย (Responsibility)', 'ความเอาใจใส่ในหน้าที่ การปฏิบัติตามกฎระเบียบ และการตรงต่อเวลา'],
    ['การทำงานร่วมกับผู้อื่น (Teamwork)', 'การประสานงาน การสื่อสาร และการให้ความร่วมมือภายในทีม'],
    ['ความคิดริเริ่มและพัฒนาตนเอง (Initiative)', 'การเสนอแนวทางปรับปรุงงานและการเรียนรู้ทักษะใหม่ๆ']];
  var GRADES = { A: 'เกรด A (ดีเยี่ยม)', B: 'เกรด B (ดีมาก)', C: 'เกรด C (ดี)', D: 'เกรด D (ควรปรับปรุง)', E: 'เกรด E (ไม่ผ่านเกณฑ์)' };
  var GCOL = { A: '#15803d', B: '#2563eb', C: '#0891b2', D: '#d97706', E: '#dc2626' };
  function gradeOf(t) { return t === '' || t == null || !isFinite(Number(t)) ? '' : t >= 90 ? 'A' : t >= 80 ? 'B' : t >= 70 ? 'C' : t >= 60 ? 'D' : 'E'; }
  function isDone(p) { return !!(p.ev && p.ev.done); }
  function filesOf(p) { return (p.ev && p.ev.files) || []; }
  var TENS = [['น้อยกว่า 1 ปี', 'การปรับตัว การเรียนรู้งาน และการผ่านเกณฑ์มาตรฐานเบื้องต้น', 15, 'กรอกคะแนนตามช่วงอายุงานจริง'],
    ['1 – 3 ปี', 'ความชำนาญงาน การทำงานได้ด้วยตนเอง และการลดข้อผิดพลาด', 18, 'คะแนนสูงสุดไม่เกิน 18 คะแนน'],
    ['มากกว่า 3 ปีขึ้นไป', 'ความเชี่ยวชาญเชิงลึก การสอนงานรุ่นน้อง และความผูกพันองค์กร', 20, 'คะแนนสูงสุดไม่เกิน 20 คะแนน']];

  function $(id) { return document.getElementById(id); }
  function on(sel, ev, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function num(v) { return v === '' || v == null || !isFinite(Number(v)) ? '' : Number(v); }
  function n2(v) { return v === '' || v == null ? '' : r2(v).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function thLong(iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? (+p[2]) + ' ' + TM[+p[1] - 1] + ' ' + (+p[0] + 543) : String(iso); }
  function color() { return (state.dept && state.dept.color) || '#2563eb'; }
  function tenure(start, at) {   // DATEDIF ปี / เดือนเศษ
    if (!start || start > at) return null;
    var p = start.split('-').map(Number), q = at.split('-').map(Number), m = (q[0] - p[0]) * 12 + (q[1] - p[1]) - (q[2] < p[2] ? 1 : 0);
    return m < 0 ? null : { y: Math.floor(m / 12), m: m % 12 };
  }
  function tenRow(t) { return !t ? -1 : t.y < 1 ? 0 : t.y <= 3 ? 1 : 2; }
  function cleanName(n) { return String(n || '').trim(); }
  // ค่าที่ใช้คำนวณ (แก้เอง > ค่าจากระบบ)
  function val(p, ev, k) { return ev && ev[k] !== '' && ev[k] != null ? Number(ev[k]) : Number(p.stat[k]) || 0; }
  function score(p, ev) {
    ev = ev || {};
    var sp = val(p, ev, 'sick') + val(p, ev, 'personal'), ab = val(p, ev, 'absent'), lt = val(p, ev, 'late');
    var p1 = ab === 0 && lt === 0 && sp <= 3 ? 20 : ab === 0 && lt <= 2 && sp <= 6 ? 15 : ab <= 1 && lt <= 5 && sp <= 10 ? 10 : 5;
    var t = tenure(p.startDate, E.data.evalDate), row = tenRow(t), p3 = row < 0 ? '' : TENS[row][2];   // ส่วนที่ 3 = คะแนนเต็มของช่วงอายุงาน
    return { p1: p1, sp: sp, ab: ab, lt: lt, p3: p3, row: row, ten: t, hr: p3 === '' ? '' : p1 + p3 };
  }
  function people() {
    var q = E.q, k = q.s.replace(/\s+/g, '').toLowerCase();
    return E.data.people.filter(function (p) {
      if (q.f === 'done' && !isDone(p)) return false;
      if (q.f === 'wait' && isDone(p)) return false;
      if (q.f === 'nostart' && p.startDate) return false;
      if (q.f === 'edit' && !(p.ev && HREV_OV(p.ev))) return false;
      if (!k) return true;
      return [p.fullName, p.nickname, p.code, p.group, p.position].join(' ').replace(/\s+/g, '').toLowerCase().indexOf(k) >= 0;
    });
  }

  // ==================== หน้าหลัก ====================
  E.page = function () {
    var ty = +(window.HRM && HRM.data ? HRM.data.today : new Date().toISOString()).slice(0, 4);
    if (!E.year) E.year = String(ty);
    $('main').innerHTML = '<h3>ประเมินผลงานประจำปี</h3><div id="evOut"><div class="panel"><span class="spinner dark"></span> กำลังโหลดข้อมูลการลาและคะแนน…</div></div>';
    load();
  };
  function load() {
    var y = E.year, seq = E.seq = (E.seq || 0) + 1;
    if (E.data && E.data.year === y) draw();
    call('hrEvalLoad', state.token, y).then(function (r) {
      if (seq !== E.seq || state.page !== 'h_eval') return;
      if (!r.ok) { $('evOut').innerHTML = '<div class="panel status off"><b>' + esc(r.error || 'เปิดข้อมูลไม่ได้') + '</b></div>'; return; }
      E.data = r; draw();
    }).catch(onServerError);
  }
  function draw() {
    var d = E.data, q = E.q, all = d.people, list = people();
    var nost = all.filter(function (p) { return !p.startDate; }).length, ed = all.filter(function (p) { return p.ev && HREV_OV(p.ev); }).length;
    var done = all.filter(isDone).length, gc = {}; all.forEach(function (p) { var g = isDone(p) && p.ev.grade; if (g) gc[g] = (gc[g] || 0) + 1; });
    if ((q.f === 'nostart' && !nost) || (q.f === 'edit' && !ed)) q.f = 'all';
    var chip = function (k, t, n) { return '<button class="chip' + (q.f === k ? ' on' : '') + '" data-evf="' + k + '">' + t + ' <b>' + n + '</b></button>'; };
    $('evOut').innerHTML = '<div class="panel pbox evinfo"><div><b>รอบประเมิน</b> ' + esc(thLong(d.from)) + ' – ' + esc(thLong(d.evalDate)) + ' · <b>วันที่ประเมิน / ลงชื่อ</b> ' + esc(thLong(d.evalDate)) + '</div>'
      + '<div><b>ผู้อนุมัติ / HR</b> ' + (d.approver ? esc(d.approver) : '<span class="everr">ยังไม่ได้ตั้งชื่อ</span>') + ' <button class="link-btn" id="evAppr">แก้ชื่อ</button></div>'
      + '<div class="evparts"><span class="evpt hr">HR · คิดให้อัตโนมัติ</span> ส่วนที่ 1 วันลา / ขาด / สาย (20) + ส่วนที่ 3 อายุงาน (20)'
      + '<br><span class="evpt sup">หัวหน้างาน · เขียนในกระดาษ</span> ชื่อผู้ประเมิน · ส่วนที่ 2 ผลการปฏิบัติงาน (60) · ส่วนที่ 4 สรุป / เกรด / ข้อเสนอแนะ</div>'
      + '<div class="muted">ส่วนที่ 1 คิดจากใบลาที่อนุมัติแล้วในระบบ (8 ชม. = 1 วัน) และจำนวนครั้งที่มาสาย · แก้ตัวเลขได้ที่ปุ่ม "แก้ตัวเลขวันลา" · ได้แบบประเมินคืนแล้ว กด "บันทึกผล / แนบไฟล์สแกน"</div></div>'
      + '<div class="kpis"><div class="kpi" style="--k:#2563eb"><b>' + all.length + '</b><span>พนักงานที่ต้องประเมิน</span></div>'
      + '<div class="kpi" style="--k:#16a34a"><b>' + done + '</b><span>ประเมินเสร็จแล้ว</span>' + (Object.keys(gc).length ? '<small>' + Object.keys(GRADES).filter(function (g) { return gc[g]; }).map(function (g) { return g + ' ' + gc[g]; }).join(' · ') + '</small>' : '') + '</div>'
      + '<div class="kpi" style="--k:#ea580c"><b>' + (all.length - done) + '</b><span>รอผลจากหัวหน้างาน</span></div>'
      + '<div class="kpi" style="--k:' + (nost ? '#dc2626' : '#64748b') + '"><b>' + nost + '</b><span>ไม่มีวันเริ่มงาน</span><small>' + (nost ? 'ส่วนที่ 3 คิดไม่ได้ — ใส่ในทะเบียนพนักงาน' : 'ครบทุกคน') + '</small></div></div>'
      + '<div class="pbar evtools noprint"><select id="evYear" class="hsel" aria-label="ปีที่ประเมิน">' + yearOpts() + '</select><input type="search" id="evQ" placeholder="🔍 ค้นหาชื่อ / ชื่อเล่น / รหัส / แผนก" value="' + esc(q.s) + '" aria-label="ค้นหาพนักงาน">'
      + '<span class="evchips">' + chip('all', 'ทั้งหมด', all.length) + chip('wait', '⏳ รอผล', all.length - done) + chip('done', '✓ เสร็จแล้ว', done) + (nost ? chip('nostart', '⚠ ไม่มีวันเริ่มงาน', nost) : '') + (ed ? chip('edit', '✎ แก้ตัวเลขแล้ว', ed) : '') + '</span>'
      + '<span style="flex:1"></span><button class="btn btn-sm btn-line" id="evCrit">' + icon('book', 16) + ' เกณฑ์การให้คะแนน</button>'
      + '<button class="btn btn-sm btn-line" id="evScan">📑 อัปโหลดสแกนรวมหลายคน</button>'
      + '<button class="btn btn-sm btn-primary" id="evAll">' + icon('print', 16) + ' พิมพ์ทุกคน (' + list.length + ' คน)</button></div>'
      + '<div class="evselbar noprint" id="evSelBar"></div>'
      + '<div class="evlist" id="evList">' + (list.length ? list.map(rowHtml).join('') : '<div class="panel muted">' + (all.length ? 'ไม่พบพนักงานตามที่ค้นหา / กรอง — ลองล้างคำค้นหรือกด "ทั้งหมด"' : 'ไม่มีพนักงานที่ทำงานอยู่ ณ วันที่ประเมิน') + '</div>') + '</div>';
    on('[data-evf]', 'click', function (el) { q.f = el.getAttribute('data-evf'); draw(); });
    $('evYear').addEventListener('change', function () { E.year = this.value; E.sel = {}; $('evList').innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังโหลดปี ' + (+E.year + 543) + '…</div>'; load(); });
    var tq; $('evQ').addEventListener('input', function () { var t = this; clearTimeout(tq); tq = setTimeout(function () { q.s = t.value; var pos = t.selectionStart; draw(); var n = $('evQ'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }, 250); });
    $('evAppr').addEventListener('click', approverDlg);
    $('evCrit').addEventListener('click', criteriaDlg);
    $('evScan').addEventListener('click', function () { scanPick(); });
    on('[data-evsel]', 'change', function (el) { var id = el.getAttribute('data-evsel'); if (el.checked) E.sel[id] = 1; else delete E.sel[id]; el.closest('.evrow').classList.toggle('sel', el.checked); selBar(list); });
    selBar(list);
    $('evAll').addEventListener('click', function () {
      if (!list.length) return toast('ไม่มีพนักงานในรายการ');
      var miss = list.filter(function (p) { return !p.startDate; }).length;
      ask({ title: 'พิมพ์แบบประเมิน ' + list.length + ' คน?', text: '1 คน / 1 หน้า A4 · ส่วนที่ 1 และ 3 ใส่คะแนนให้แล้ว · ส่วนที่ 2, 4 และชื่อผู้ประเมินเว้นว่างให้หัวหน้างานเขียน' + (miss ? ' · มี ' + miss + ' คนไม่มีวันเริ่มงาน ส่วนที่ 3 จะเว้นว่าง' : ''), ok: 'พิมพ์ / บันทึก PDF', cancel: 'ยกเลิก', tone: 'info' })
        .then(function (ok) { if (ok) printForms(list, 'แบบประเมินผลงาน ปี ' + (+d.year + 543) + ' ทุกคน'); });
    });
    on('[data-eved]', 'click', function (el) { editDlg(byId(el.getAttribute('data-eved'))); });
    on('[data-evpr]', 'click', function (el) { previewDlg(byId(el.getAttribute('data-evpr'))); });
    on('[data-evres]', 'click', function (el) { resultDlg(byId(el.getAttribute('data-evres'))); });
  }
  function selBar(list) {
    var b = $('evSelBar'); if (!b) return;
    var ids = {}; E.data.people.forEach(function (p) { ids[p.id] = 1; });
    Object.keys(E.sel).forEach(function (k) { if (!ids[k]) delete E.sel[k]; });
    var pick = E.data.people.filter(function (p) { return E.sel[p.id]; }), n = pick.length;
    var shown = list.filter(function (p) { return !E.sel[p.id]; }).length;
    b.className = 'evselbar noprint' + (n ? ' on' : '');
    var ea = $('evAll'); if (ea) { ea.classList.toggle('btn-primary', !n); ea.classList.toggle('btn-line', !!n); }   // เลือกแล้ว → ปุ่มหลักคือ พิมพ์ที่เลือก
    b.innerHTML = n
      ? '<span class="evselt">☑ เลือกไว้ <b>' + n + '</b> คน</span><span class="evselb">'
        + (shown ? '<button type="button" class="btn btn-sm btn-line" id="evSelAll">เลือกทั้งหมดที่แสดง (+' + shown + ')</button>' : '')
        + '<button type="button" class="btn btn-sm btn-line" id="evSelClr">✕ ล้างที่เลือก</button>'
        + '<button type="button" class="btn btn-sm btn-primary" id="evSelPr">' + icon('print', 16) + ' พิมพ์ที่เลือก (' + n + ' คน)</button></span>'
      : '<span class="evselh">☐ ติ๊กช่องหน้าชื่อเพื่อเลือกพิมพ์บางคน (ค้นหา / กรองแล้วติ๊กต่อได้ ที่เลือกไว้ไม่หาย)</span>' + (list.length ? '<button type="button" class="btn btn-sm btn-line" id="evSelAll">เลือกทั้งหมดที่แสดง (' + list.length + ' คน)</button>' : '');
    var all = $('evSelAll'); if (all) all.addEventListener('click', function () { list.forEach(function (p) { E.sel[p.id] = 1; }); draw(); });
    var clr = $('evSelClr'); if (clr) clr.addEventListener('click', function () { E.sel = {}; draw(); });
    var pr = $('evSelPr'); if (pr) pr.addEventListener('click', function () {
      var miss = pick.filter(function (p) { return !p.startDate; }).length;
      ask({ title: 'พิมพ์แบบประเมิน ' + n + ' คนที่เลือก?', text: pick.slice(0, 6).map(function (p) { return p.nickname || cleanName(p.fullName); }).join(', ') + (n > 6 ? ' และอีก ' + (n - 6) + ' คน' : '') + ' · 1 คน / 1 หน้า A4' + (miss ? ' · มี ' + miss + ' คนไม่มีวันเริ่มงาน ส่วนที่ 3 จะเว้นว่าง' : ''), ok: 'พิมพ์ / บันทึก PDF', cancel: 'ยกเลิก', tone: 'info' })
        .then(function (ok) { if (ok) printForms(pick, 'แบบประเมินผลงาน ปี ' + (+E.data.year + 543) + ' ' + n + ' คน'); });
    });
  }
  function yearOpts() { var ty = +(E.data ? E.data.today : String(new Date().getFullYear())).slice(0, 4); return [ty + 1, ty, ty - 1, ty - 2].map(function (y) { return '<option value="' + y + '"' + (E.year === String(y) ? ' selected' : '') + '>ปี ' + (y + 543) + '</option>'; }).join(''); }
  function photoOf(p) { try { return window.HRM && HRM.photoHtml && HRM.photos ? HRM.photoHtml(p, 'hph') : ''; } catch (e) { return ''; } }
  function byId(id) { return E.data.people.filter(function (p) { return p.id === id; })[0]; }
  function rowHtml(p) {
    var sc = score(p, p.ev), t = sc.ten, ph = photoOf(p), ev = p.ev || {}, nf = filesOf(p).length;
    var st = isDone(p) ? '<span class="evst ok"' + (ev.grade ? ' style="--g:' + GCOL[ev.grade] + '"' : '') + '>✓ ประเมินเสร็จ' + (ev.total !== '' && ev.total != null ? ' · ' + ev.total + ' คะแนน เกรด ' + ev.grade : '') + '</span>'
      : '<span class="evst wait">⏳ รอผลจากหัวหน้างาน</span>';
    var on1 = !!E.sel[p.id];
    return '<div class="evrow' + (isDone(p) ? ' done' : '') + (on1 ? ' sel' : '') + '"><label class="evpick" title="เลือกเพื่อพิมพ์"><input type="checkbox" data-evsel="' + esc(p.id) + '"' + (on1 ? ' checked' : '') + ' aria-label="เลือก ' + esc(p.fullName) + ' เพื่อพิมพ์"></label>' + ph + '<div class="evm"><b>' + esc(p.fullName) + (p.nickname ? ' <small>(' + esc(p.nickname) + ')</small>' : '') + '</b>'
      + '<small>' + esc([p.position, p.group].filter(Boolean).join(' · ') || '-') + '</small>'
      + '<small>ส่วนที่ 1: <b>' + sc.p1 + '/20</b> (ป่วย+กิจ ' + n2(sc.sp) + ' วัน · ขาด ' + n2(sc.ab) + ' วัน · สาย ' + sc.lt + ' ครั้ง)' + (p.ev && HREV_OV(p.ev) ? ' <span class="evedt">✎ แก้ตัวเลข</span>' : '') + '</small>'
      + '<small>ส่วนที่ 3: <b>' + (sc.p3 === '' ? '–' : sc.p3 + '/20') + '</b> (อายุงาน ' + (t ? t.y + ' ปี ' + t.m + ' เดือน' : '<span class="everr">ไม่มีวันเริ่มงาน</span>') + ')</small>'
      + (nf || (isDone(p) && ev.doneDate) ? '<small class="evfl">' + (nf ? '📎 ไฟล์สแกน ' + nf + ' ไฟล์' : '📎 ยังไม่มีไฟล์สแกน') + (isDone(p) && ev.doneDate ? ' · ได้รับคืน ' + esc(thLong(ev.doneDate)) : '') + '</small>' : '') + '</div>'
      + '<div class="evr">' + st + '<span class="evbtns"><button class="btn btn-sm btn-line" data-eved="' + esc(p.id) + '">แก้ตัวเลขวันลา</button>'
      + '<button class="btn btn-sm btn-line" data-evpr="' + esc(p.id) + '">' + icon('print', 15) + ' พิมพ์</button></span>'
      + '<button class="btn btn-sm btn-primary evresb" data-evres="' + esc(p.id) + '">' + (isDone(p) ? '✓ ดู / แก้ผลประเมิน' : '📎 บันทึกผล / แนบไฟล์สแกน') + '</button></div></div>';
  }
  function HREV_OV(ev) { return ['sick', 'personal', 'vacation', 'absent', 'late'].some(function (k) { return ev[k] !== '' && ev[k] != null; }); }

  // ==================== แก้ตัวเลขวันลา / ขาด / สาย (ส่วนที่ 1) ====================
  function editDlg(p, draft) {
    if (!p) return;
    var ev = Object.assign({}, draft || p.ev || {}), d = E.data, dirty = !!draft;
    var inp = function (k, ph) { return '<input type="number" inputmode="decimal" min="0" step="any" class="evin" data-ov="' + k + '" value="' + (ev[k] === '' || ev[k] == null ? '' : ev[k]) + '" placeholder="' + esc(ph) + '" aria-label="แก้ตัวเลข">'; };
    var q = p.quota, s = p.stat;
    var lrow = function (lab, k, quota, unit, note) { return '<tr><td>' + lab + '</td><td class="c">' + (quota === '' || quota == null ? '-' : n2(quota)) + '</td><td class="c">' + n2(s[k]) + ' ' + unit + '</td><td class="c">' + inp(k, n2(s[k])) + '</td><td class="evnote">' + note + '</td></tr>'; };
    var sc0 = score(p, ev), t = sc0.ten;
    var body = '<div class="evdlg">'
      + '<div class="evsec"><h4>ส่วนที่ 1: สถิติวันลาและการมาปฏิบัติงาน <small>(20 คะแนน · คิดตามเกณฑ์อัตโนมัติ)</small></h4>'
      + '<div class="evtw"><table class="evt"><thead><tr><th>ประเภท</th><th>สิทธิ์ (วัน)</th><th>จากระบบ</th><th>แก้เป็น<br><small>(ว่าง = ใช้ค่าจากระบบ)</small></th><th>หมายเหตุ</th></tr></thead><tbody>'
      + lrow('ลาป่วย', 'sick', q.sick, 'วัน', 'นับรวมกับลากิจ') + lrow('ลากิจ', 'personal', q.personal, 'วัน', '')
      + lrow('ลาพักร้อน', 'vacation', q.vacation, 'วัน', 'ไม่นำมาหักคะแนน') + lrow('ขาดงาน', 'absent', '', 'วัน', '')
      + lrow('มาสาย', 'late', '', 'ครั้ง', (s.lateMin ? 'รวม ' + s.lateMin + ' นาที' : '') + (p.fileLate ? (s.lateMin ? ' · ' : '') + 'ไฟล์สรุปการลา (ก่อนใช้ระบบ) มาสายรวม ' + n2(p.fileLate) + ' ชม. — ไม่มีจำนวนครั้ง' : ''))
      + '</tbody></table></div><div class="evsum" id="evP1"></div>'
      + '<p class="evhint">เกณฑ์: 20 = ไม่ขาด ไม่สาย ป่วย+กิจ ≤ 3 วัน · 15 = ไม่ขาด สาย ≤ 2 ครั้ง ป่วย+กิจ ≤ 6 วัน · 10 = ขาด ≤ 1 วัน สาย ≤ 5 ครั้ง ป่วย+กิจ ≤ 10 วัน · นอกนั้น 5</p></div>'
      + '<div class="evsec"><h4>ส่วนที่ 3: อายุงานและความต่อเนื่อง <small>(20 คะแนน · ให้ตามเกณฑ์อัตโนมัติ)</small></h4>'
      + (sc0.row < 0 ? '<p class="everr">ไม่มีวันเริ่มงานในทะเบียนพนักงาน — ใส่วันเริ่มงานก่อน ส่วนนี้จึงจะได้คะแนน (ตอนนี้พิมพ์เว้นว่าง)</p>'
        : '<p class="evsum">อายุงาน ณ ' + esc(thLong(d.evalDate)) + ' <b>' + t.y + ' ปี ' + t.m + ' เดือน</b> (เริ่มงาน ' + esc(thLong(p.startDate)) + ') → ช่วง ' + TENS[sc0.row][0] + ' → <b class="evbig">' + sc0.p3 + ' / 20</b> คะแนน</p>')
      + '</div><p class="evhint">ส่วนที่ 2 และส่วนที่ 4 หัวหน้างานเป็นผู้กรอกในแบบฟอร์มที่พิมพ์ออกไป</p></div>';
    openModal({
      wide: true, color: color(), icon: 'check', title: 'แก้ตัวเลขวันลา / ขาด / สาย · ปี ' + (+d.year + 543), sub: p.fullName + (p.nickname ? ' (' + p.nickname + ')' : '') + ' · ' + [p.position, p.group].filter(Boolean).join(' · '),
      body: body, ok: 'บันทึกตัวเลข', sticky: true,
      foot: '<div class="pfoot"><button type="button" class="btn btn-sm btn-line" id="evSavePr">' + icon('print', 15) + ' บันทึกแล้วพิมพ์</button></div>',
      onCancel: function () {   // แก้แล้วยังไม่บันทึก → ถามก่อนทิ้ง (กลับไปแก้ต่อได้ ค่าเดิมยังอยู่)
        if (!dirty) return;
        var keep = Object.assign({}, ev);
        ask({ title: 'ปิดโดยไม่บันทึก?', text: 'ตัวเลขที่แก้ไว้จะไม่ถูกเก็บ', ok: 'ปิด ไม่บันทึก', cancel: 'กลับไปแก้ต่อ', tone: 'danger' }).then(function (ok) { if (!ok) editDlg(p, keep); });
      },
      onOpen: function () {
        var box = $('mBody');
        var paint = function () {
          var sc = score(p, ev);
          $('evP1').innerHTML = 'ป่วย + กิจ <b>' + n2(sc.sp) + '</b> วัน · ขาดงาน <b>' + n2(sc.ab) + '</b> วัน · มาสาย <b>' + sc.lt + '</b> ครั้ง → <b class="evbig">' + sc.p1 + ' / 20</b> คะแนน';
          Array.prototype.forEach.call(box.querySelectorAll('[data-ov]'), function (el) { var v = ev[el.getAttribute('data-ov')]; el.classList.toggle('bad', v !== '' && v != null && (v < 0 || v > 366)); });
        };
        on('[data-ov]', 'input', function (el) { ev[el.getAttribute('data-ov')] = num(el.value); dirty = true; paint(); }, box);
        paint();
        setTimeout(function () { var a = document.activeElement; if (a && box.contains(a)) a.blur(); }, 60);   // ไม่ให้แป้นพิมพ์มือถือเด้งขึ้นทันที
        $('evSavePr').addEventListener('click', function () { E.afterPrint = p.id; $('mOk').click(); });
      },
      check: function () {
        var bad = ['sick', 'personal', 'vacation', 'absent', 'late'].filter(function (k) { return ev[k] !== '' && ev[k] != null && (ev[k] < 0 || ev[k] > 366); });
        if (bad.length) { E.afterPrint = ''; return 'ตัวเลขวันลา / มาสายต้องอยู่ระหว่าง 0 – 366'; }
        return '';
      },
      submit: function () {
        var rec = { stat: p.stat }; ['sick', 'personal', 'vacation', 'absent', 'late'].forEach(function (k) { rec[k] = num(ev[k]); });
        return call('hrEvalSave', state.token, E.data.year, p.id, rec).then(function (r) {
          if (!r.ok) { E.afterPrint = ''; return r.error; }
          var x = { id: r.id }; ['sick', 'personal', 'vacation', 'absent', 'late'].forEach(function (k) { x[k] = rec[k]; });
          p.ev = Object.assign({}, p.ev || {}, x); dirty = false;
          closeModal(); draw();
          toast('บันทึกแล้ว · ส่วนที่ 1 = ' + r.p1 + ' คะแนน' + (r.hr !== '' ? ' · ส่วน HR ' + r.hr + ' / 40' : ''));
          if (E.afterPrint === p.id) { E.afterPrint = ''; previewDlg(p); }
        });
      }
    });
  }
  // ==================== บันทึกผลเมื่อประเมินเสร็จ + แนบไฟล์สแกน (หลายไฟล์) ====================
  function resultDlg(p, draft) {
    if (!p) return;
    var ev = p.ev || {}, d = E.data, MAXF = 20, MAXB = 15 * 1024 * 1024;
    // ยังไม่เคยบันทึกผล + ยังไม่มีไฟล์ = เปิดมาเพื่อบันทึกว่าเสร็จ → ติ๊ก "เสร็จแล้ว" ไว้ให้
    var f = draft || { done: !!ev.done || (!filesOf(p).length && (ev.total === '' || ev.total == null) && !ev.note), doneDate: ev.doneDate || d.today, total: ev.total == null ? '' : ev.total, note: ev.note || '', pend: [] };
    var dirty = !!draft;
    var fileRow = function (x) { return '<div class="evfile"><span class="evfi">' + (/pdf/.test(x.mime) ? 'PDF' : 'รูป') + '</span><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.name) + '</a><small>' + esc(window.thDay ? thDay(x.at, true) : x.at) + '</small><button type="button" class="btn btn-sm btn-line evdel" data-evdel="' + esc(x.id) + '" aria-label="ลบไฟล์ ' + esc(x.name) + '">🗑 ลบ</button></div>'; };
    var body = '<div class="evdlg">'
      + '<div class="evsec"><h4>1. ไฟล์แบบประเมินที่สแกน <small>(PDF / รูป · ได้หลายไฟล์ · สูงสุด ' + MAXF + ' ไฟล์)</small></h4>'
      + '<div id="evFiles"></div>'
      + '<div class="evup"><label class="btn btn-line evupb">📄 เลือกไฟล์ (PDF / รูป)<input type="file" id="evPick" accept="application/pdf,image/*" multiple hidden></label>'
      + '<label class="btn btn-line evupb">📷 ถ่ายรูป<input type="file" id="evCam" accept="image/*" capture="environment" hidden></label></div>'
      + '<p class="evhint">ไฟล์จะถูกอัปโหลดเมื่อกด "บันทึกผล" · เก็บในโฟลเดอร์ฝ่ายบุคคล (ไม่เปิดสาธารณะ)</p></div>'
      + '<div class="evsec"><h4>2. ผลการประเมิน <small>(ตามแบบที่หัวหน้างานกรอก)</small></h4>'
      + '<label class="evck"><input type="checkbox" id="evDone"' + (f.done ? ' checked' : '') + '> <b>ประเมินเสร็จเรียบร้อยแล้ว</b> (ได้รับแบบประเมินคืนครบ)</label>'
      + '<div class="pgrid evrg"><div class="pf"><label for="evDD">วันที่ได้รับแบบประเมินคืน</label><input type="date" id="evDD" value="' + esc(f.doneDate || '') + '"></div>'
      + '<div class="pf"><label for="evTot">คะแนนรวม (เต็ม 100) <small>ไม่บังคับ</small></label><input type="number" id="evTot" inputmode="decimal" min="0" max="100" step="any" value="' + esc(f.total === '' ? '' : f.total) + '" placeholder="เช่น 85"></div></div>'
      + '<div id="evGr" class="evgr"></div>'
      + '<p class="evhint">ส่วน HR ในระบบ = ' + (function () { var sc = score(p, ev); return 'ส่วนที่ 1: ' + sc.p1 + ' + ส่วนที่ 3: ' + (sc.p3 === '' ? '–' : sc.p3) + (sc.hr === '' ? '' : ' = ' + sc.hr + ' / 40'); })() + ' · คะแนนรวมใส่ตามที่เขียนในกระดาษ (รวมส่วนที่ 2 ของหัวหน้างานแล้ว)</p>'
      + '<div class="pf full"><label for="evNote">หมายเหตุ <small>ไม่บังคับ</small></label><textarea id="evNote" rows="2" maxlength="600">' + esc(f.note) + '</textarea></div></div></div>';
    openModal({
      wide: true, color: color(), icon: 'check', title: 'บันทึกผลประเมิน ปี ' + (+d.year + 543), sub: p.fullName + (p.nickname ? ' (' + p.nickname + ')' : '') + ' · ' + [p.position, p.group].filter(Boolean).join(' · '),
      body: body, ok: 'บันทึกผล', sticky: true,
      onCancel: function () {
        if (!dirty) return;
        var keep = f;
        ask({ title: 'ปิดโดยไม่บันทึก?', text: (f.pend.length ? 'ไฟล์ที่เลือกไว้ ' + f.pend.length + ' ไฟล์จะยังไม่ถูกอัปโหลด · ' : '') + 'สิ่งที่แก้ไว้จะไม่ถูกเก็บ', ok: 'ปิด ไม่บันทึก', cancel: 'กลับไปแก้ต่อ', tone: 'danger' }).then(function (ok) { if (!ok) resultDlg(p, keep); });
      },
      onOpen: function () {
        var box = $('mBody');
        var paintFiles = function () {
          var cur = filesOf(p), html = cur.map(fileRow).join('')
            + f.pend.map(function (x, i) { return '<div class="evfile new"><span class="evfi">' + (/pdf/i.test(x.type || x.name) ? 'PDF' : 'รูป') + '</span><span class="evfn">' + esc(x.name || 'รูปถ่าย') + '</span><small>ใหม่ · ' + (x.size / 1048576).toFixed(1) + ' MB · รออัปโหลด</small><button type="button" class="btn btn-sm btn-line evdel" data-evpx="' + i + '" aria-label="เอาออก">✕ เอาออก</button></div>'; }).join('');
          $('evFiles').innerHTML = html || '<div class="evnofile">ยังไม่มีไฟล์ — กด "เลือกไฟล์" หรือ "ถ่ายรูป" (เลือกหลายไฟล์พร้อมกันได้)</div>';
          on('[data-evpx]', 'click', function (el) { f.pend.splice(+el.getAttribute('data-evpx'), 1); paintFiles(); }, box);
          on('[data-evdel]', 'click', function (el) {
            var id = el.getAttribute('data-evdel'), x = cur.filter(function (y) { return y.id === id; })[0];
            ask({ title: 'ลบไฟล์นี้?', text: (x ? x.name : '') + ' จะถูกลบออกจากระบบ', ok: 'ลบไฟล์', cancel: 'ยกเลิก', tone: 'danger' }).then(function (ok) {
              if (!ok) return;
              el.disabled = true; el.textContent = 'กำลังลบ…';
              call('hrEvalRemoveFile', state.token, d.year, p.id, id).then(function (r) {
                if (!r.ok) { el.disabled = false; el.textContent = '🗑 ลบ'; return toast(r.error || 'ลบไม่ได้'); }
                p.ev = Object.assign({}, p.ev || {}, { files: r.ev.files }); paintFiles(); draw(); toast('ลบไฟล์แล้ว');
              }).catch(onServerError);
            });
          }, box);
        };
        var add = function (list) {
          var bad = [];
          Array.prototype.forEach.call(list || [], function (x) {
            var ok = /pdf$/i.test(x.type) || /\.pdf$/i.test(x.name) || /^image\//.test(x.type);
            if (!ok) bad.push(x.name + ' (ไม่ใช่ PDF / รูป)');
            else if (/pdf/i.test(x.type || x.name) && x.size > MAXB) bad.push(x.name + ' (ใหญ่เกิน 15 MB)');
            else if (filesOf(p).length + f.pend.length >= MAXF) bad.push(x.name + ' (เกิน ' + MAXF + ' ไฟล์)');
            else f.pend.push(x);
          });
          dirty = true; paintFiles();
          if (bad.length) ask({ title: 'เพิ่มไม่ได้ ' + bad.length + ' ไฟล์', text: bad.join(' · '), ok: 'ตกลง', cancel: false, tone: 'info' });
        };
        $('evPick').addEventListener('change', function () { add(this.files); this.value = ''; });
        $('evCam').addEventListener('change', function () { add(this.files); this.value = ''; });
        var gr = function () {
          var t = num($('evTot').value), g = gradeOf(t), bad = t !== '' && (t < 0 || t > 100);
          $('evTot').classList.toggle('bad', bad);
          $('evGr').innerHTML = bad ? '<span class="everr">คะแนนรวมต้องอยู่ระหว่าง 0 – 100</span>' : g ? '<span class="evgrade" style="--g:' + GCOL[g] + '">' + t + ' คะแนน → ' + GRADES[g] + '</span>' : '';
        };
        $('evTot').addEventListener('input', function () { f.total = num(this.value); dirty = true; gr(); });
        $('evDD').addEventListener('change', function () { f.doneDate = this.value; dirty = true; });
        $('evDone').addEventListener('change', function () { f.done = this.checked; dirty = true; if (f.done && !$('evDD').value) { $('evDD').value = d.today; f.doneDate = d.today; } });
        $('evNote').addEventListener('input', function () { f.note = this.value; dirty = true; });
        paintFiles(); gr();
        setTimeout(function () { var a = document.activeElement; if (a && box.contains(a)) a.blur(); }, 60);
      },
      check: function () {
        var t = num($('evTot').value);
        if (t !== '' && (t < 0 || t > 100)) return 'คะแนนรวมต้องอยู่ระหว่าง 0 – 100';
        if (f.done && !$('evDD').value) return 'ใส่วันที่ได้รับแบบประเมินคืน';
        return '';
      },
      submit: function () {
        var ok = $('mOk'), list = f.pend.slice(), i = 0, fails = [];
        var label = function (t) { if (ok) ok.innerHTML = '<span class="spinner"></span> ' + t; };
        var up = function () {
          if (i >= list.length) return Promise.resolve();
          var x = list[i++]; label('กำลังอัปโหลดไฟล์ ' + i + ' / ' + list.length + '…');
          return HRM.prepFile(x).then(function (pp) { return call('hrEvalUpload', state.token, d.year, p.id, pp.name, pp.mime, pp.b64, p.stat); })
            .then(function (r) { if (!r.ok) throw new Error(r.error); p.ev = Object.assign({}, p.ev || {}, r.ev); f.pend.splice(f.pend.indexOf(x), 1); })
            .catch(function (e) { fails.push((x.name || 'รูปถ่าย') + ': ' + (e && e.message || 'อัปโหลดไม่ได้')); }).then(up);
        };
        return up().then(function () {
          label('กำลังบันทึกผล…');
          return call('hrEvalSaveResult', state.token, d.year, p.id, { done: f.done, doneDate: $('evDD').value, total: num($('evTot').value), note: f.note, stat: p.stat });
        }).then(function (r) {
          if (!r.ok) return r.error;
          p.ev = Object.assign({}, p.ev || {}, r.ev); dirty = false;
          if (fails.length) { draw(); dirty = true; resultDlg(p, f); return 'อัปโหลดไม่สำเร็จ ' + fails.length + ' ไฟล์ — ' + fails.join(' · ') + ' (กดบันทึกผลอีกครั้งเพื่อลองใหม่)'; }
          closeModal(); draw();
          toast(r.ev.done ? 'บันทึกผลประเมินเสร็จแล้ว' + (list.length ? ' · แนบไฟล์ ' + list.length + ' ไฟล์' : '') : 'บันทึกแล้ว (ยังไม่เสร็จ)');
        });
      }
    });
  }
  function approverDlg() {
    openModal({
      color: color(), icon: 'users', title: 'ชื่อผู้อนุมัติ / HR', sub: 'พิมพ์ในช่องลงชื่อ "ผู้อนุมัติ / HR" ของแบบประเมินทุกคน',
      body: '<div class="pf full"><label for="evApN">ชื่อ-นามสกุล</label><input id="evApN" value="' + esc(E.data.approver || '') + '" maxlength="80"></div>', ok: 'บันทึกชื่อ',
      check: function () { return $('evApN').value.trim() ? '' : 'กรอกชื่อผู้อนุมัติ / HR'; },
      submit: function () { return call('hrEvalSetApprover', state.token, $('evApN').value).then(function (r) { if (!r.ok) return r.error; E.data.approver = r.approver; closeModal(); draw(); toast('บันทึกชื่อแล้ว'); }); }
    });
  }

  // ==================== สแกนรวมหลายคน → แยกหน้าให้แต่ละคน (ผู้ใช้ขอ 4/12/69) ====================
  // แบบที่พิมพ์จากระบบมี QR (HREV|ปี|รหัสพนักงานในระบบ) มุมล่างขวา → อ่าน QR ได้แม่นยำ
  // แบบที่ไม่มี QR (พิมพ์ก่อนหน้านี้) → OCR ไทย + อังกฤษ ส่วนบนของหน้า แล้วเทียบรหัส / ชื่อพนักงาน (ต้องตรวจในหน้าตัวอย่าง)
  // หน้าที่หาไม่พบ = ต่อจากหน้าก่อนในไฟล์เดียวกัน · หน้าว่าง (สแกน 2 หน้า) = ไม่ใช้ · ผู้ใช้เปลี่ยนคน / ไม่ใช้หน้าได้ทุกหน้า
  // บันทึก: รวมหน้าของแต่ละคนเป็น PDF 1 ไฟล์ (pdf-lib) → hrEvalUpload → (ถ้าติ๊ก) hrEvalSaveResult = ประเมินเสร็จแล้ว
  var QR_TAG = 'HREV';
  var LIB = {
    qr: 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
    jsqr: 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
    pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    pdfw: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
    pdflib: 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js',
    ocr: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'
  };
  var libP = {}, ocrW = null;
  function lib(u, ready) {
    if (ready()) return Promise.resolve();
    if (!libP[u]) libP[u] = new Promise(function (ok, no) {
      var sc = document.createElement('script'); sc.src = u;
      sc.onload = function () { ok(); };
      sc.onerror = function () { delete libP[u]; sc.remove(); no(new Error('โหลดตัวอ่านไฟล์ไม่ได้ — ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่')); };
      document.head.appendChild(sc);
    });
    return libP[u];
  }
  function needPdf() { return lib(LIB.pdf, function () { return !!window.pdfjsLib; }).then(function () { if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) window.pdfjsLib.GlobalWorkerOptions.workerSrc = LIB.pdfw; }); }
  // ใส่รูป QR ลงใน [data-qr] (สร้างครั้งเดียวต่อช่อง) · โหลดไลบรารีไม่ได้ = พิมพ์ได้ตามปกติแต่ไม่มี QR
  function qrFill(root) {
    var els = Array.prototype.filter.call(root.querySelectorAll('[data-qr]'), function (el) { return !el.firstChild; });
    if (!els.length) return Promise.resolve();
    return lib(LIB.qr, function () { return !!window.QRCode; }).then(function () {
      els.forEach(function (el) {
        try {
          var tmp = document.createElement('div');
          new window.QRCode(tmp, { text: el.getAttribute('data-qr'), width: 160, height: 160, correctLevel: window.QRCode.CorrectLevel.M });
          var cv = tmp.querySelector('canvas'), src = cv ? cv.toDataURL('image/png') : (tmp.querySelector('img') || {}).src;
          if (src) el.innerHTML = '<img src="' + src + '" alt="QR">';
        } catch (e) {}
      });
    }).catch(function () {});
  }
  function skel(s) {   // เทียบชื่อจาก OCR: เหลือแต่พยัญชนะไทย + A-Z 0-9 (OCR มักอ่านสระ / วรรณยุกต์ผิด)
    return String(s || '').toUpperCase().replace(/^\s*(นางสาว|น\.ส\.|นาง|นาย|ด\.ช\.|ด\.ญ\.|MRS\.?|MR\.?|MISS\.?|MS\.?)\s*/, '').replace(/[^ก-ฮA-Z0-9]/g, '');
  }
  function bigr(s) { var o = []; for (var i = 0; i < s.length - 1; i++) o.push(s.substr(i, 2)); return o; }
  function matchText(text) {   // → { id, how: 'code' | 'name', sc } หรือ null
    var ppl = E.data.people, up = String(text || '').toUpperCase().replace(/\s+/g, '');
    var byCode = ppl.filter(function (p) { var c = String(p.code || '').toUpperCase().replace(/\s+/g, ''); return c.length >= 4 && up.indexOf(c) >= 0; });
    if (byCode.length === 1) return { id: byCode[0].id, how: 'code', sc: 100 };
    var t = skel(text), set = {}; bigr(t).forEach(function (b) { set[b] = 1; });
    var best = null, second = 0;
    ppl.forEach(function (p) {
      var bg = bigr(skel(p.fullName)); if (bg.length < 3) return;
      var hit = bg.filter(function (b) { return set[b]; }).length / bg.length;
      if (!best || hit > best.sc) { if (best) second = Math.max(second, best.sc); best = { id: p.id, how: 'name', sc: hit }; } else second = Math.max(second, hit);
    });
    return best && best.sc >= 0.6 && best.sc - second >= 0.15 ? { id: best.id, how: 'name', sc: Math.round(best.sc * 100) } : null;
  }
  function cvCrop(src, x, y, w, h, maxW) {
    var s = Math.min(1, maxW / w), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    var g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(src, x, y, w, h, 0, 0, c.width, c.height); return c;
  }
  function qrRead(c) {
    try { var im = c.getContext('2d').getImageData(0, 0, c.width, c.height), r = window.jsQR(im.data, c.width, c.height, { inversionAttempts: 'attemptBoth' }); return r && r.data || ''; } catch (e) { return ''; }
  }
  function qrPage(cv) {   // มุมล่างขวา → มุมบนซ้าย (สแกนกลับหัว) → ทั้งหน้า (หมุน 90°)
    var W = cv.width, H = cv.height, tries = [[W * 0.45, H * 0.6, W * 0.55, H * 0.4, 1100], [0, 0, W * 0.55, H * 0.4, 1100], [0, 0, W, H, 1300]];
    for (var i = 0; i < tries.length; i++) {
      var t = tries[i], v = qrRead(cvCrop(cv, t[0], t[1], t[2], t[3], t[4])), m = /^HREV\|(\d{4})\|(.+)$/.exec(v);
      if (m) return { year: m[1], id: m[2] };
    }
    return null;
  }
  function inkRatio(c) {   // หน้าว่าง = แทบไม่มีหมึก
    var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = 0;
    for (var i = 0; i < d.length; i += 16) if ((d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000 < 150) n++;
    return n / (d.length / 16);
  }
  function imgEl(file) { return new Promise(function (ok, no) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error('เปิดรูป ' + file.name + ' ไม่ได้')); }; im.src = u; }); }
  function isPdf(f) { return /pdf/i.test(f.type || '') || /\.pdf$/i.test(f.name || ''); }
  // อ่านทุกหน้าของทุกไฟล์ → units [{fi, pi, kind, thumb, jpg?, qr?, hit?, blank, ocr?}]
  function scanRead(files, prog) {
    var units = [], srcs = [];
    var unitOf = function (cv, fi, pi, kind) {
      var th = cvCrop(cv, 0, 0, cv.width, cv.height, 520), u = { fi: fi, pi: pi, kind: kind, thumb: th.toDataURL('image/jpeg', 0.72), blank: inkRatio(th) < 0.004 };
      if (kind === 'img') u.jpg = cvCrop(cv, 0, 0, cv.width, cv.height, 1800).toDataURL('image/jpeg', 0.85);
      if (!u.blank) { u.qr = qrPage(cv); if (!u.qr) u.ocr = cvCrop(cv, 0, 0, cv.width, cv.height * 0.42, 1800).toDataURL('image/jpeg', 0.9); }
      units.push(u);
    };
    var total = 0, done = 0, tick = function () { done++; prog('กำลังอ่านหน้า ' + done + (total ? ' / ' + total : '') + '…'); };
    return Promise.all([lib(LIB.jsqr, function () { return !!window.jsQR; }), files.some(isPdf) ? needPdf() : null]).then(function () {
      var fi = 0;
      var next = function () {
        if (fi >= files.length) return Promise.resolve();
        var f = files[fi], my = fi++;
        if (!isPdf(f)) { total++; return imgEl(f).then(function (im) { var c = cvCrop(im, 0, 0, im.naturalWidth, im.naturalHeight, 1800); unitOf(c, my, 0, 'img'); srcs[my] = { name: f.name || 'รูปถ่าย' }; tick(); }).then(next); }
        return f.arrayBuffer().then(function (buf) {
          var bytes = new Uint8Array(buf); srcs[my] = { name: f.name, bytes: bytes };
          return window.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise.then(function (pdf) {
            total += pdf.numPages; var pi = 1;
            var pg = function () {
              if (pi > pdf.numPages) return Promise.resolve();
              var at = pi++;
              return pdf.getPage(at).then(function (page) {
                var v1 = page.getViewport({ scale: 1 }), sc = Math.min(3, 1700 / v1.width), vp = page.getViewport({ scale: sc });
                var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
                var g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
                return page.render({ canvasContext: g, viewport: vp }).promise.then(function () { unitOf(c, my, at - 1, 'pdf'); c.width = c.height = 1; tick(); });
              }).then(pg);
            };
            return pg();
          });
        }).catch(function (e) { throw new Error('เปิดไฟล์ ' + f.name + ' ไม่ได้ (' + (e && e.message || e) + ')'); }).then(next);
      };
      return next();
    }).then(function () {
      var need = units.filter(function (u) { return u.ocr; });
      if (!need.length) return;
      var i = 0;
      return lib(LIB.ocr, function () { return !!window.Tesseract; }).then(function () {
        return ocrW || window.Tesseract.createWorker(['tha', 'eng'], 1).then(function (w) { ocrW = w; return w; });
      }).then(function (w) {
        var one = function () {
          if (i >= need.length) return Promise.resolve();
          var u = need[i++]; prog('ไม่มี QR — กำลังอ่านชื่อจากหน้า ' + i + ' / ' + need.length + '…');
          return w.recognize(u.ocr).then(function (r) { u.hit = matchText(r.data && r.data.text); }).catch(function () {}).then(function () { delete u.ocr; }).then(one);
        };
        return one();
      }).catch(function () { need.forEach(function (u) { delete u.ocr; u.ocrFail = true; }); });   // อ่านชื่อไม่ได้ → ให้ผู้ใช้เลือกเอง
    }).then(function () {
      // กำหนดคน: QR → OCR → ต่อจากหน้าก่อน (ไฟล์เดียวกัน) · หน้าว่าง = ไม่ใช้
      var ids = {}; E.data.people.forEach(function (p) { ids[p.id] = 1; });
      var prev = null;
      units.forEach(function (u) {
        if (prev && prev.fi !== u.fi) prev = null;
        if (u.blank) { u.emp = '-'; u.src = 'blank'; return; }
        if (u.qr && u.qr.year !== String(E.data.year)) { u.emp = '-'; u.src = 'year'; prev = null; return; }
        if (u.qr && ids[u.qr.id]) { u.emp = u.qr.id; u.src = 'qr'; }
        else if (u.qr) { u.emp = ''; u.src = 'gone'; }
        else if (u.hit) { u.emp = u.hit.id; u.src = u.hit.how; }
        else if (prev && prev.emp && prev.emp !== '-') { u.emp = prev.emp; u.src = 'cont'; }
        else { u.emp = ''; u.src = 'none'; }
        prev = u;
      });
      return { units: units, srcs: srcs };
    });
  }
  function scanPick(keep) {
    var files = keep || [];
    var draw2 = function () {
      var b = $('evScF'); if (!b) return;
      b.innerHTML = files.length ? files.map(function (f, i) { return '<div class="evfile new"><span class="evfi">' + (isPdf(f) ? 'PDF' : 'รูป') + '</span><span class="evfn">' + esc(f.name || 'รูปถ่าย') + '</span><small>' + (f.size / 1048576).toFixed(1) + ' MB</small><button type="button" class="btn btn-sm btn-line evdel" data-evsx="' + i + '" aria-label="เอาออก">✕ เอาออก</button></div>'; }).join('')
        : '<div class="evnofile">ยังไม่ได้เลือกไฟล์</div>';
      on('[data-evsx]', 'click', function (el) { files.splice(+el.getAttribute('data-evsx'), 1); draw2(); }, b);
    };
    openModal({
      color: color(), icon: 'doc', title: 'อัปโหลดสแกนรวมหลายคน', sub: 'ปี ' + (+E.data.year + 543) + ' · ระบบแยกหน้าให้แต่ละคนเอง',
      body: '<div class="evscinfo"><b>วิธีใช้</b><ol><li>สแกนแบบประเมินที่หัวหน้างานเขียนแล้ว รวมหลายคนเป็นไฟล์ PDF เดียวได้ (หรือถ่ายรูปทีละหน้า)</li>'
        + '<li>ระบบอ่าน <b>QR มุมล่างขวา</b> ของแต่ละหน้า แล้วแนบเฉพาะหน้าของคนนั้นให้คนนั้น</li>'
        + '<li>แบบที่พิมพ์ก่อนมี QR → ระบบอ่านชื่อจากตัวหนังสือแทน (ช้ากว่า) — ตรวจรายชื่อก่อนบันทึก</li></ol></div>'
        + '<div id="evScF"></div><div class="evup"><label class="btn btn-line evupb">📄 เลือกไฟล์ PDF / รูป (หลายไฟล์ได้)<input type="file" id="evScPick" accept="application/pdf,.pdf,image/*" multiple hidden></label>'
        + '<label class="btn btn-line evupb">📷 ถ่ายรูป<input type="file" id="evScCam" accept="image/*" capture="environment" hidden></label></div>',
      ok: 'อ่านไฟล์ & แยกหน้า', cancel: 'ยกเลิก', sticky: true,
      onOpen: function () {
        var add = function (l) { Array.prototype.forEach.call(l || [], function (x) { if (isPdf(x) || /^image\//.test(x.type || '')) files.push(x); else toast('ข้ามไฟล์ ' + x.name + ' — รับเฉพาะ PDF / รูป'); }); draw2(); };
        $('evScPick').addEventListener('change', function () { add(this.files); this.value = ''; });
        $('evScCam').addEventListener('change', function () { add(this.files); this.value = ''; });
        draw2();
      },
      check: function () { return files.length ? '' : 'เลือกไฟล์สแกนก่อน (กด "เลือกไฟล์ PDF / รูป")'; },
      submit: function () {
        var ok = $('mOk'), prog = function (t) { if (ok) ok.innerHTML = '<span class="spinner"></span> ' + esc(t); };
        prog('กำลังเปิดไฟล์…');
        return scanRead(files, prog).then(function (r) {
          if (!r.units.length) return 'ไม่พบหน้าในไฟล์ที่เลือก';
          closeModal(); scanSplit(r, files);
        }).catch(function (e) { return (e && e.message) || 'อ่านไฟล์ไม่ได้ ลองใหม่อีกครั้ง'; });
      }
    });
  }
  var SRC = {
    qr: ['ok', '✓ อ่าน QR'], code: ['info', '✓ อ่านรหัสพนักงาน'], name: ['info', 'อ่านจากชื่อ · ตรวจด้วย'], cont: ['warn', '⚠ ต่อจากหน้าก่อน · ตรวจด้วย'],
    none: ['bad', '⚠ หาชื่อไม่พบ · เลือกพนักงาน'], gone: ['bad', '⚠ QR ของคนที่ไม่อยู่ในรายชื่อปีนี้'], blank: ['gray', 'หน้าว่าง · ไม่ใช้'], year: ['bad', '⚠ QR เป็นแบบประเมินปีอื่น · ไม่ใช้']
  };
  function scanSplit(r, files) {
    var d = E.data, U = r.units, opt = { done: true, date: d.today }, ppl = d.people.slice().sort(function (a, b) { return String(a.fullName).localeCompare(String(b.fullName), 'th'); });
    var dup = {}; ppl.forEach(function (p) { var k = cleanName(p.fullName); dup[k] = (dup[k] || 0) + 1; });
    var pname = function (id) { var p = byId(id); return p ? (p.nickname ? p.nickname + ' · ' : '') + cleanName(p.fullName) : ''; };
    var sel = function (u, i) {
      return '<select class="evscsel' + (u.emp === '' ? ' bad' : '') + '" data-evsu="' + i + '" aria-label="พนักงานของหน้า ' + (i + 1) + '"><option value=""' + (u.emp === '' ? ' selected' : '') + '>— เลือกพนักงาน —</option><option value="-"' + (u.emp === '-' ? ' selected' : '') + '>✕ ไม่ใช้หน้านี้</option>'
        + ppl.map(function (p) { return '<option value="' + esc(p.id) + '"' + (u.emp === p.id ? ' selected' : '') + '>' + esc(cleanName(p.fullName) + (p.nickname ? ' (' + p.nickname + ')' : '') + (dup[cleanName(p.fullName)] > 1 && p.code ? ' · ' + p.code : '')) + '</option>'; }).join('') + '</select>';
    };
    var groups = function () { var g = [], at = {}; U.forEach(function (u) { if (!u.emp || u.emp === '-') return; if (!(u.emp in at)) { at[u.emp] = g.length; g.push({ id: u.emp, units: [] }); } g[at[u.emp]].units.push(u); }); return g; };
    var summary = function () {
      var g = groups(), miss = U.filter(function (u) { return u.emp === ''; }).length, chk = U.filter(function (u) { return u.emp && u.emp !== '-' && u.src !== 'qr' && !u.seen; }).length;
      var el = $('evScSum'); if (!el) return;
      el.innerHTML = '<div class="evscst"><span><b>' + U.length + '</b> หน้า</span><span class="ok"><b>' + g.length + '</b> คน จะได้ไฟล์</span>' + (miss ? '<span class="bad">⚠ <b>' + miss + '</b> หน้ายังไม่ได้เลือกพนักงาน</span>' : '') + (chk ? '<span class="warn"><b>' + chk + '</b> หน้าควรตรวจชื่อ</span>' : '') + '</div>'
        + (g.length ? '<details class="evscwho"' + (g.length <= 8 ? ' open' : '') + '><summary>รายชื่อที่จะได้ไฟล์ (' + g.length + ' คน)</summary><div>' + g.map(function (x) { var p = byId(x.id); return '<span>' + esc(pname(x.id)) + ' · ' + x.units.length + ' หน้า' + (p && isDone(p) ? ' <i>(เสร็จแล้ว · เพิ่มไฟล์)</i>' : '') + '</span>'; }).join('') + '</div></details>' : '')
        + (U.length > 6 && (miss || chk) ? '<label class="evck evonly"><input type="checkbox" id="evScOnly"' + (opt.only ? ' checked' : '') + '> แสดงเฉพาะหน้าที่ต้องตรวจ / ต้องเลือก</label>' : '');
      var oc = $('evScOnly'); if (oc) oc.addEventListener('change', function () { opt.only = this.checked; paintOnly(); });
      paintOnly();
      var b = $('mOk'); if (b && !b.disabled) b.textContent = g.length ? 'บันทึกเข้าระบบ (' + g.length + ' คน)' : 'บันทึกเข้าระบบ';
    };
    var paintOnly = function () {
      Array.prototype.forEach.call(document.querySelectorAll('.evsc'), function (c) { var u = U[+c.getAttribute('data-evsc')]; c.classList.toggle('hide', !!opt.only && !!u && !(u.emp === '' || (u.emp !== '-' && u.src !== 'qr' && !u.seen))); });
    };
    var card = function (u, i) {
      var s = SRC[u.src] || SRC.none, src = r.srcs[u.fi] || {};
      return '<div class="evsc ' + s[0] + (u.emp === '-' ? ' off' : '') + '" data-evsc="' + i + '"><button type="button" class="evscimg" data-evzoom="' + i + '" aria-label="ดูหน้า ' + (i + 1) + ' ขนาดใหญ่"><img src="' + u.thumb + '" alt=""></button>'
        + '<div class="evscm"><b>หน้า ' + (i + 1) + '</b><small>' + esc(src.name || '') + (u.kind === 'pdf' ? ' · หน้า ' + (u.pi + 1) : '') + '</small><span class="evsctag">' + s[1] + (u.src === 'name' && u.hit ? ' ' + u.hit.sc + '%' : '') + '</span>' + sel(u, i) + '</div></div>';
    };
    openModal({
      wide: true, color: color(), icon: 'doc', title: 'แยกหน้าตามพนักงาน', sub: 'ตรวจว่าแต่ละหน้าเป็นของใคร แล้วกดบันทึก · ปี ' + (+d.year + 543), sticky: true,
      body: '<div id="evScSum"></div>'
        + '<div class="evscopt"><label class="evck"><input type="checkbox" id="evScDone"' + (opt.done ? ' checked' : '') + '> ติ๊กว่า "ประเมินเสร็จแล้ว" ให้ทุกคนที่ได้ไฟล์</label><div class="pf"><label for="evScDate">วันที่ได้รับแบบประเมินคืน</label><input type="date" id="evScDate" value="' + esc(opt.date) + '"></div></div>'
        + '<div class="evscgrid">' + U.map(card).join('') + '</div>',
      ok: 'บันทึกเข้าระบบ', cancel: 'ยกเลิก',
      onCancel: function () { ask({ title: 'ยกเลิกการแยกหน้า?', text: 'ยังไม่มีไฟล์ถูกบันทึก · ต้องอ่านไฟล์ใหม่อีกครั้งถ้าจะทำต่อ', ok: 'ยกเลิก ไม่บันทึก', cancel: 'กลับไปตรวจต่อ', tone: 'danger' }).then(function (y) { if (!y) scanSplit(r, files); }); },
      onOpen: function () {
        var box = $('mBody');
        on('[data-evsu]', 'change', function (el) {
          var u = U[+el.getAttribute('data-evsu')]; u.emp = el.value; u.seen = true; if (u.src === 'none' || u.src === 'gone') u.src = u.emp === '-' ? 'blank' : 'cont';
          el.classList.toggle('bad', !u.emp); var c = el.closest('.evsc'); c.classList.toggle('off', u.emp === '-'); summary();
        }, box);
        on('[data-evzoom]', 'click', function (el) { el.closest('.evsc').classList.toggle('big'); }, box);
        $('evScDone').addEventListener('change', function () { opt.done = this.checked; $('evScDate').disabled = !opt.done; });
        $('evScDate').addEventListener('change', function () { opt.date = this.value; });
        summary();
        setTimeout(function () { var a = document.activeElement; if (a && box.contains(a)) a.blur(); }, 60);
      },
      check: function () {
        var miss = []; U.forEach(function (u, i) { if (u.emp === '') miss.push(i + 1); });
        if (miss.length) { var f = box1('[data-evsu="' + (miss[0] - 1) + '"]'); if (f) f.scrollIntoView({ block: 'center', behavior: 'smooth' }); return 'หน้า ' + miss.join(', ') + ' ยังไม่ได้เลือกพนักงาน (ถ้าไม่ใช่แบบประเมิน เลือก "ไม่ใช้หน้านี้")'; }
        if (!groups().length) return 'ยังไม่มีหน้าที่จะบันทึก';
        if (opt.done && !$('evScDate').value) return 'ใส่วันที่ได้รับแบบประเมินคืน';
        return '';
      },
      submit: function () {
        var ok = $('mOk'), g = groups(), i = 0, fails = [], okN = 0, cache = {};
        var label = function (t) { if (ok) ok.innerHTML = '<span class="spinner"></span> ' + esc(t); };
        var srcDoc = function (fi) { return cache[fi] || (cache[fi] = window.PDFLib.PDFDocument.load(r.srcs[fi].bytes, { ignoreEncryption: true })); };
        var build = function (grp) {
          var PL = window.PDFLib;
          return PL.PDFDocument.create().then(function (out) {
            var k = 0;
            var add = function () {
              if (k >= grp.units.length) return out.save();
              var u = grp.units[k++];
              if (u.kind === 'pdf') return srcDoc(u.fi).then(function (src) { return out.copyPages(src, [u.pi]); }).then(function (pp) { out.addPage(pp[0]); }).then(add);
              return out.embedJpg(u.jpg).then(function (im) {
                var W = 595.28, H = 841.89, s = Math.min(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
                out.addPage([W, H]).drawImage(im, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
              }).then(add);
            };
            return add();
          });
        };
        var b64 = function (bytes) { var s = '', n = 0x8000; for (var j = 0; j < bytes.length; j += n) s += String.fromCharCode.apply(null, bytes.subarray(j, j + n)); return btoa(s); };
        var one = function () {
          if (i >= g.length) return Promise.resolve();
          var grp = g[i++], p = byId(grp.id); label('กำลังบันทึก ' + i + ' / ' + g.length + ' · ' + (p ? p.nickname || cleanName(p.fullName) : '') + '…');
          return build(grp).then(function (bytes) {
            if (bytes.length > 15 * 1048576) throw new Error('ไฟล์ใหญ่เกิน 15 MB (' + grp.units.length + ' หน้า)');
            return call('hrEvalUpload', state.token, d.year, p.id, 'สแกน ' + grp.units.length + ' หน้า.pdf', 'application/pdf', b64(bytes), p.stat);
          }).then(function (x) {
            if (!x.ok) throw new Error(x.error);
            p.ev = Object.assign({}, p.ev || {}, x.ev);
            if (!opt.done || isDone(p)) return;
            var ev = p.ev || {};
            return call('hrEvalSaveResult', state.token, d.year, p.id, { done: true, doneDate: opt.date, total: ev.total == null ? '' : ev.total, note: ev.note || '', stat: p.stat }).then(function (y) { if (y.ok) p.ev = Object.assign({}, p.ev, y.ev); });
          }).then(function () { okN++; grp.units.forEach(function (u) { u.saved = true; }); })
            .catch(function (e) { fails.push(cleanName(p ? p.fullName : grp.id) + ': ' + (e && e.message || 'บันทึกไม่ได้')); }).then(one);
        };
        label('กำลังเตรียมไฟล์…');
        return lib(LIB.pdflib, function () { return !!window.PDFLib; }).then(one).then(function () {
          draw();
          if (fails.length) {
            r.units = U = U.filter(function (u) { return !u.saved; });
            scanSplit(r, files);
            $('mErr').textContent = (okN ? 'บันทึกแล้ว ' + okN + ' คน · ' : '') + 'ไม่สำเร็จ ' + fails.length + ' คน — ' + fails.join(' · ') + ' (กดบันทึกอีกครั้งเพื่อลองใหม่)';
            return;
          }
          closeModal(); toast('แนบไฟล์สแกนให้ ' + okN + ' คนแล้ว' + (opt.done ? ' · ติ๊กประเมินเสร็จแล้ว' : ''));
        });
      }
    });
  }
  function box1(sel) { return $('mBody') && $('mBody').querySelector(sel); }

  // ==================== แบบฟอร์ม (หน้าตาตามไฟล์ Excel) ====================
  function formHtml(p) {
    var d = E.data, ev = p.ev || {}, sc = score(p, ev), t = sc.ten, at = d.evalDate, by = +d.year + 543;
    var c = function (v, cls, extra) { return '<td class="' + (cls || '') + '"' + (extra || '') + '>' + (v == null ? '' : v) + '</td>'; };
    var sect = function (t2, dark) { return '<tr class="evsh"><td colspan="7" class="' + (dark ? 'dk' : '') + '">' + t2 + '</td></tr>'; };
    var gap = '<tr class="evgap"><td colspan="7"></td></tr>';
    var lv = function (k) { return val(p, ev, k); };
    var leave = function (i, lab, quota, k, note) {
      var used = lv(k), qn = quota === '' || quota == null ? '' : Number(quota);
      return '<tr>' + c(i, 'c') + c(lab) + c(qn === '' ? '-' : n2(qn), 'c in') + c(n2(used), 'c in') + c(qn === '' ? '-' : n2(r2(qn - used)), 'c au')
        + (i === 1 ? '<td rowspan="5" class="c tot evp1">' + sc.p1 + '</td>' : '') + c(note, 'sm') + '</tr>';
    };
    var sigDate = '15 / 12 / ' + by;
    return '<div class="evpg">'
      + '<table class="evf"><colgroup><col style="width:5%"><col style="width:20.5%"><col style="width:21%"><col style="width:11%"><col style="width:11%"><col style="width:13.5%"><col style="width:18%"></colgroup><tbody>'
      + '<tr class="evtitle"><td colspan="7">แบบฟอร์มประเมินผลการปฏิบัติงานประจำปี ' + by + '</td></tr>' + gap
      + sect('ข้อมูลทั่วไปของผู้รับการประเมิน')
      + '<tr>' + c('ชื่อ-นามสกุล:', 'lb', ' colspan="2"') + c(esc(p.fullName) + (p.nickname ? ' (' + esc(p.nickname) + ')' : ''), 'in', ' colspan="2"') + c('รหัสพนักงาน:', 'lb') + c(esc(p.code || ''), 'in', ' colspan="2"') + '</tr>'
      + '<tr>' + c('ตำแหน่ง:', 'lb', ' colspan="2"') + c(esc(p.position || ''), 'in', ' colspan="2"') + c('แผนก / ฝ่าย:', 'lb') + c(esc(p.group || ''), 'in', ' colspan="2"') + '</tr>'
      + '<tr>' + c('วันที่เริ่มงาน:', 'lb', ' colspan="2"') + c(esc(thLong(p.startDate)), 'in', ' colspan="2"') + c('วันที่ประเมิน:', 'lb') + c(esc(thLong(at)), 'in c', ' colspan="2"') + '</tr>'
      + '<tr>' + c('อายุงานรวม (ปี):', 'lb', ' colspan="2"') + c(t ? t.y : 0, 'au c b', ' colspan="2"') + c('อายุงานเศษ (เดือน):', 'lb') + c(t ? t.m : 0, 'au c b', ' colspan="2"') + '</tr>'
      + '<tr>' + c('ผู้ประเมิน:', 'lb', ' colspan="2"') + c('', 'in', ' colspan="2"') + c('ตำแหน่งผู้ประเมิน:', 'lb') + c('', 'in', ' colspan="2"') + '</tr>' + gap
      + sect('ส่วนที่ 1: สถิติวันลาและการมาปฏิบัติงาน (น้ำหนัก 20 คะแนน)')
      + '<tr class="evth">' + ['ลำดับ', 'ประเภทการลา / สถิติการมาทำงาน', 'สิทธิ์ที่ได้รับ (วัน)', 'ใช้ไปจริง (วัน/ครั้ง)', 'คงเหลือ (วัน)', 'คะแนนประเมินส่วนที่ 1', 'หมายเหตุ / หลักเกณฑ์'].map(function (h) { return '<td>' + h + '</td>'; }).join('') + '</tr>'
      + leave(1, 'ลาป่วย (Sick Leave)', p.quota.sick, 'sick', 'ตามกฎหมายแรงงานไม่เกิน 30 วัน/ปี')
      + leave(2, 'ลากิจ (Personal Leave)', p.quota.personal, 'personal', 'ตามระเบียบบริษัท')
      + leave(3, 'ลาพักร้อน (Annual Leave)', p.quota.vacation, 'vacation', 'ไม่นำมาหักคะแนนประเมิน')
      + '<tr>' + c(4, 'c') + c('ขาดงาน (Absence) - หน่วย: วัน') + c('-', 'c au') + c(n2(lv('absent')), 'c in') + c('-', 'c au') + c('ขาดงานส่งผลต่อคะแนนวินัยโดยตรง', 'sm') + '</tr>'
      + '<tr>' + c(5, 'c') + c('มาสาย (Late) - หน่วย: ครั้ง') + c('-', 'c au') + c(n2(lv('late')), 'c in') + c('-', 'c au') + c('นับจำนวนครั้งที่มาสายในรอบประเมิน', 'sm') + '</tr>'
      + '<tr class="evsum2">' + c('คะแนนรวมส่วนที่ 1: สถิติวันลาและการมาปฏิบัติงาน (เต็ม 20 คะแนน)', 'r b', ' colspan="5"') + c(sc.p1, 'c b big') + c('คำนวณอัตโนมัติจากสถิติวันลา/ขาด/สาย', 'xs') + '</tr>' + gap
      + sect('ส่วนที่ 2: การประเมินผลการปฏิบัติงาน (น้ำหนัก 60 คะแนน) — เลือกระดับคะแนน 1 ถึง 5')
      + '<tr class="evth">' + ['ข้อ', 'หัวข้อการประเมินผลการปฏิบัติงาน', 'รายละเอียดตัวชี้วัด', 'คะแนนเต็ม', 'คะแนนที่ได้ (1-5)', 'คะแนนสุทธิ (ถ่วงน้ำหนัก)', 'ความคิดเห็นผู้ประเมิน'].map(function (h) { return '<td>' + h + '</td>'; }).join('') + '</tr>'
      + ITEMS.map(function (it, i) {
        return '<tr class="' + (i % 2 ? 'alt' : '') + '">' + c(i + 1, 'c') + c(esc(it[0]), 'b') + c(esc(it[1]), 'sm') + c(10, 'c') + c('', 'c in b') + c('', 'c in') + c('', 'sm in') + '</tr>';
      }).join('')
      + '<tr class="evsum2">' + c('คะแนนรวมส่วนที่ 2: การประเมินผลการปฏิบัติงาน (เต็ม 60 คะแนน)', 'r b', ' colspan="3"') + c(60, 'c b') + c('', 'c b in') + c('', 'c b big in') + c('สูตรคำนวณ: (คะแนนรวม ÷ 30) × 60', 'xs') + '</tr>' + gap
      + sect('ส่วนที่ 3: เกณฑ์พิจารณาด้านอายุงานและความต่อเนื่อง (น้ำหนัก 20 คะแนน)')
      + '<tr class="evth">' + ['ระดับ', 'ช่วงอายุงาน', 'เกณฑ์การพิจารณาความเชี่ยวชาญและการมีส่วนร่วม', 'คะแนนเต็มตามเกณฑ์', 'คะแนนประเมินที่ได้', 'สถานะสิทธิ์ตามอายุงาน', 'หมายเหตุ'].map(function (h) { return '<td>' + h + '</td>'; }).join('') + '</tr>'
      + TENS.map(function (r, i) {
        var me = i === sc.row;
        return '<tr class="' + (i % 2 ? 'alt' : '') + '">' + c(i + 1, 'c') + c(r[0], 'c b') + c(r[1], 'sm') + c(r[2], 'c') + c(me ? sc.p3 : '', 'c au b') + c(me ? '✔ ตรงเกณฑ์อายุงาน' : '-', 'c b' + (me ? ' ok' : '')) + c(r[3], 'sm') + '</tr>';
      }).join('')
      + '<tr class="evsum2">' + c('คะแนนรวมส่วนที่ 3: ด้านอายุงานและความต่อเนื่อง (เต็ม 20 คะแนน)', 'r b', ' colspan="5"') + c(sc.p3, 'c b big') + c('ให้คะแนนเต็มตามช่วงอายุงานจริงอัตโนมัติ', 'xs') + '</tr>' + gap
      + sect('ส่วนที่ 4: สรุปผลการประเมินและข้อเสนอแนะ', true)
      + '<tr class="evfin">' + c('คะแนนรวมทั้งหมด (ส่วนที่ 1 + ส่วนที่ 2 + ส่วนที่ 3)', 'r b', ' colspan="3"') + c('', 'c b huge in') + c('เกรดที่ได้:', 'r b') + c('', 'c b gr in', ' colspan="2"') + '</tr>'
      + '<tr>' + c('จุดเด่นของผู้รับการประเมิน:', 'lb', ' colspan="2"') + c('', 'in tall', ' colspan="5"') + '</tr>'
      + '<tr>' + c('สิ่งที่ควรพัฒนา / แผนการอบรม:', 'lb', ' colspan="2"') + c('', 'in tall', ' colspan="5"') + '</tr>'
      + '</tbody></table>'
      + '<div class="evsig">' + [['ผู้รับการประเมิน', p.fullName, sigDate], ['ผู้ประเมิน', '', '...... / ...... / ..........'], ['ผู้อนุมัติ / HR', d.approver, sigDate]].map(function (s) {
        return '<div><span>ลงชื่อ ....................................... ' + s[0] + '</span><span>( ' + (s[1] ? esc(cleanName(s[1])) : '..................................................') + ' )</span><small>วันที่ ' + s[2] + '</small></div>';
      }).join('') + '</div>'
      + '<div class="evqrrow"><small>QR สำหรับแยกไฟล์สแกนเข้าระบบอัตโนมัติ · ห้ามขีดเขียนทับ<br>' + esc(p.code || '') + ' · ปี ' + by + '</small><div class="evqr" data-qr="' + esc(QR_TAG + '|' + d.year + '|' + p.id) + '"></div></div></div>';
  }
  function criteriaHtml() {
    var tr = function (cells, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '>' + cells.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; };
    return '<div class="evpg evcrit"><table class="evf"><colgroup><col style="width:13%"><col style="width:20%"><col style="width:37%"><col style="width:30%"></colgroup><tbody>'
      + '<tr class="evtitle"><td colspan="4">คู่มือและหลักเกณฑ์การประเมินผลการปฏิบัติงาน (HR Reference)</td></tr><tr class="evgap"><td colspan="4"></td></tr>'
      + '<tr class="evsh"><td colspan="4">1. เกณฑ์การให้คะแนนส่วนที่ 1: สถิติวันลาและการมาปฏิบัติงาน (20 คะแนน)</td></tr>'
      + tr(['คะแนนที่ได้', 'เงื่อนไขการขาดงาน', 'เงื่อนไขการมาสาย', 'เงื่อนไขวันลาป่วย + ลากิจรวมกัน'], 'evth')
      + tr(['<b>20 คะแนน</b>', 'ไม่ขาดงาน (0 วัน)', 'ไม่มาสาย (0 ครั้ง)', 'รวมกันไม่เกิน 3 วัน']) + tr(['<b>15 คะแนน</b>', 'ไม่ขาดงาน (0 วัน)', 'มาสายไม่เกิน 2 ครั้ง', 'รวมกันไม่เกิน 6 วัน'], 'alt')
      + tr(['<b>10 คะแนน</b>', 'ขาดงานไม่เกิน 1 วัน', 'มาสาย 3 – 5 ครั้ง', 'รวมกัน 7 – 10 วัน']) + tr(['<b>5 คะแนน</b>', 'ขาดงาน 2 วันขึ้นไป', 'มาสายมากกว่า 5 ครั้ง', 'รวมกันมากกว่า 10 วัน'], 'alt')
      + '<tr class="evgap"><td colspan="4"></td></tr><tr class="evsh"><td colspan="4">2. ความหมายระดับคะแนนส่วนที่ 2: การประเมินผลการปฏิบัติงาน (ระดับ 1 - 5)</td></tr>'
      + tr(['ระดับคะแนน', 'คำจำกัดความ', 'คำอธิบายพฤติกรรมและผลลัพธ์การทำงาน', 'เทียบเท่าร้อยละ'], 'evth')
      + tr(['<b>5</b>', '<b>ดีเยี่ยม (Outstanding)</b>', 'ผลงานสูงกว่าเป้าหมายอย่างชัดเจน มีความแม่นยำสูง เป็นแบบอย่างที่ดี', '90% – 100%'])
      + tr(['<b>4</b>', '<b>ดีมาก (Exceeds Expectations)</b>', 'ผลงานสูงกว่ามาตรฐานที่กำหนด แก้ปัญหาได้ด้วยตนเองสม่ำเสมอ', '80% – 89%'], 'alt')
      + tr(['<b>3</b>', '<b>ดี (Meets Expectations)</b>', 'ปฏิบัติงานได้ครบถ้วนตามมาตรฐานหน้าที่รับผิดชอบที่กำหนด', '70% – 79%'])
      + tr(['<b>2</b>', '<b>ควรปรับปรุง (Needs Improvement)</b>', 'ผลงานต่ำกว่ามาตรฐานในบางส่วน ต้องได้รับการติดตามดูแลใกล้ชิด', '60% – 69%'], 'alt')
      + tr(['<b>1</b>', '<b>ต้องปรับปรุงเร่งด่วน (Unsatisfactory)</b>', 'ผลงานต่ำกว่าเกณฑ์มาก ไม่สามารถปฏิบัติงานตามหน้าที่ได้', 'ต่ำกว่า 60%'])
      + '<tr class="evgap"><td colspan="4"></td></tr><tr class="evsh"><td colspan="4">3. เกณฑ์การตัดเกรดผลการประเมินรวม (100 คะแนน)</td></tr>'
      + tr(['เกรด', 'ช่วงคะแนนรวม', 'ระดับผลการประเมิน', 'แนวทางการพิจารณาผลตอบแทน / การพัฒนา'], 'evth')
      + tr(['<b>เกรด A</b>', '90 – 100 คะแนน', 'ดีเยี่ยม (Outstanding)', 'พิจารณาปรับเงินเดือน/โบนัสระดับสูงสุด และวางแผนเลื่อนตำแหน่ง'])
      + tr(['<b>เกรด B</b>', '80 – 89 คะแนน', 'ดีมาก (Exceeds Expectations)', 'พิจารณาปรับเงินเดือน/โบนัสระดับดีมาก และพัฒนาทักษะเชิงลึก'], 'alt')
      + tr(['<b>เกรด C</b>', '70 – 79 คะแนน', 'ดี (Meets Expectations)', 'พิจารณาปรับเงินเดือน/โบนัสตามเกณฑ์มาตรฐานบริษัท'])
      + tr(['<b>เกรด D</b>', '60 – 69 คะแนน', 'ควรปรับปรุง (Needs Improvement)', 'จัดทำแผนพัฒนาปรับปรุงผลการปฏิบัติงาน (IDP) และติดตามผล'], 'alt')
      + tr(['<b>เกรด E</b>', 'ต่ำกว่า 60 คะแนน', 'ไม่ผ่านเกณฑ์ (Unsatisfactory)', 'เข้าสู่กระบวนการปรับปรุงประสิทธิภาพ (PIP) ตามระเบียบบริษัท'])
      + '</tbody></table></div>';
  }
  function previewDlg(p) {
    if (!p) return;
    var sc = score(p, p.ev);
    openModal({
      wide: true, color: color(), icon: 'print', title: 'ตัวอย่างแบบประเมิน', sub: p.fullName + ' · ปี ' + (+E.data.year + 543),
      body: '<div class="evwarn">ส่วนที่ 1 และ 3 ใส่คะแนนให้แล้ว · ชื่อผู้ประเมิน ส่วนที่ 2 และส่วนที่ 4 เว้นว่างให้หัวหน้างานเขียน' + (sc.p3 === '' ? ' · ⚠ ไม่มีวันเริ่มงาน ส่วนที่ 3 จะเว้นว่าง' : '') + '</div>' + '<div class="evprev">' + formHtml(p) + '</div>',
      ok: 'พิมพ์ / บันทึก PDF', cancel: 'ปิด',
      onOpen: function () { qrFill($('mBody')); },
      submit: function () { closeModal(); printForms([p], 'แบบประเมินผลงาน ' + (+E.data.year + 543) + ' ' + p.fullName); }
    });
  }
  function criteriaDlg() {
    openModal({ wide: true, color: color(), icon: 'book', title: 'เกณฑ์การให้คะแนน', sub: 'ตามไฟล์แบบฟอร์มประเมิน (HR Reference)', body: '<div class="evprev">' + criteriaHtml() + '</div>', ok: 'พิมพ์ / บันทึก PDF', cancel: 'ปิด',
      submit: function () { closeModal(); printHtml(criteriaHtml(), 'เกณฑ์การให้คะแนน แบบประเมินผลงาน'); } });
  }
  function printForms(list, title) { printHtml(list.map(formHtml).join(''), title); }
  function printHtml(html, title) {
    var box = $('evPrt'); if (!box) { box = document.createElement('div'); box.id = 'evPrt'; document.body.appendChild(box); }
    box.innerHTML = html;
    if (box.querySelector('[data-qr]')) return qrFill(box).then(function () { printNow(box, title); });
    printNow(box, title);
  }
  function printNow(box, title) {
    var pg = $('evPage'); if (!pg) { pg = document.createElement('style'); pg.id = 'evPage'; document.head.appendChild(pg); }
    pg.textContent = '@page{size:A4 portrait;margin:8mm}';
    var hrp = $('hrPage'), keep = hrp ? hrp.textContent : null; if (hrp) hrp.textContent = '';
    document.body.classList.add('evprint');
    // ให้แต่ละคนพอดี 1 หน้า A4 (ย่อเมื่อสูงเกิน)
    Array.prototype.forEach.call(box.querySelectorAll('.evpg'), function (c) { c.style.zoom = ''; var h = c.scrollHeight, max = 1045; if (h > max) c.style.zoom = String(Math.floor(max / h * 100) / 100); });
    var old = document.title; document.title = title || old;
    var done = function () {
      window.removeEventListener('afterprint', done);
      document.body.classList.remove('evprint'); document.title = old; if (hrp && keep != null) hrp.textContent = keep; pg.textContent = ''; box.innerHTML = '';
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); setTimeout(function () { if (document.body.classList.contains('evprint') && !window.matchMedia('print').matches) done(); }, 1500); }, 60);
  }

  // ปุ่ม Excel ด้านบน: สรุปคะแนนทุกคน
  E.exportData = function () {
    if (!E.data) return null;
    var rows = [['ลำดับ', 'ชื่อ-นามสกุล', 'ชื่อเล่น', 'รหัส', 'ตำแหน่ง', 'แผนก / ฝ่าย', 'วันที่เริ่มงาน', 'อายุงาน', 'ลาป่วย (วัน)', 'ลากิจ (วัน)', 'ลาพักร้อน (วัน)', 'ขาดงาน (วัน)', 'มาสาย (ครั้ง)',
      'ส่วนที่ 1 (20)', 'ส่วนที่ 3 (20)', 'รวมส่วน HR (40)', 'ประเมินเสร็จแล้ว', 'วันที่ได้รับคืน', 'คะแนนรวม (100)', 'เกรด', 'ไฟล์สแกน (ไฟล์)', 'หมายเหตุ']];
    E.data.people.forEach(function (p, i) {
      var ev = p.ev || {}, sc = score(p, ev), t = sc.ten;
      rows.push([i + 1, p.fullName, p.nickname || '', p.code || '', p.position || '', p.group || '', thLong(p.startDate), t ? t.y + ' ปี ' + t.m + ' เดือน' : '',
        val(p, ev, 'sick'), val(p, ev, 'personal'), val(p, ev, 'vacation'), val(p, ev, 'absent'), val(p, ev, 'late'), sc.p1, sc.p3, sc.hr, ev.done ? 'เสร็จแล้ว' : 'รอผล', ev.done ? thLong(ev.doneDate) : '', ev.total == null ? '' : ev.total, ev.grade ? GRADES[ev.grade] : '', filesOf(p).length, ev.note || '']);
    });
    return { sheets: [{ name: 'ประเมินผลงาน ' + (+E.data.year + 543), rows: rows }] };
  };
  E.redraw = function () { if (E.data && $('evList') && state.page === 'h_eval') draw(); };
  E.reset = function () { E.data = null; E.year = ''; E.q = { f: 'all', s: '' }; E.sel = {}; };

  var css = document.createElement('style');
  css.textContent = [
    '.evinfo{display:grid;gap:4px;font-size:14px}.evinfo .muted{font-size:13px}.everr{color:#b45309;font-weight:600}',
    '.evtools{flex-wrap:wrap;gap:8px;align-items:center}.evtools input[type=search]{flex:1 1 220px;min-width:0;min-height:42px;border:1px solid #cbd5e1;border-radius:10px;padding:6px 12px;font-size:14px}.evtools select{min-height:42px}.evchips{display:flex;gap:6px;flex-wrap:wrap}',
    '.evlist{display:grid;gap:8px}@media (min-width:1000px){.evlist{grid-template-columns:1fr 1fr}}',
    '.evrow{display:flex;gap:10px;align-items:center;background:#fff;border:1px solid var(--line,#e5e7eb);border-radius:14px;padding:10px 12px}',
    '.evrow .hph{width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none;display:flex;align-items:center;justify-content:center;background:#eef2ff;color:#3730a3;font-weight:700}',
    '.evm{flex:1;min-width:0;display:grid;gap:2px}.evm b{font-size:15px}.evm small{color:#475569;font-size:13px}.evr{display:grid;gap:6px;justify-items:end;flex:none}.evbtns{display:flex;gap:6px}',
    '.evst{font-size:13px;font-weight:700;border-radius:999px;padding:3px 10px;white-space:nowrap}.evst.ok{--g:#15803d;background:color-mix(in srgb,var(--g) 14%,#fff);color:var(--g)}.evst.wait{background:#fff7ed;color:#c2410c}.evst.bad{background:#fef2f2;color:#b91c1c}',
    '.evpick{flex:none;display:flex;align-items:center;justify-content:center;width:40px;height:44px;margin:-6px -4px -6px -6px;cursor:pointer}.evpick input{width:22px;height:22px;cursor:pointer}.evrow.sel{border-color:var(--c,#2563eb);box-shadow:0 0 0 2px color-mix(in srgb,var(--c,#2563eb) 30%,transparent)}',
    '.evselbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px;font-size:14px;color:#475569}.evselbar.on{position:sticky;top:76px;z-index:5;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:8px 12px;color:#1e3a8a}.evselbar .btn{min-height:40px}.evselb{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}',
    '@media (max-width:640px){.evselb{width:100%;margin:0}.evselb .btn{flex:1 1 auto}}',
    '.evrow.done{border-color:#bbf7d0;background:#f7fef9}.evfl{color:#1d4ed8!important}.evresb{min-height:40px}',
    '.evfile{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px dashed #e2e8f0;flex-wrap:wrap}.evfile a,.evfile .evfn{flex:1 1 160px;min-width:0;word-break:break-all;font-weight:600}.evfile small{color:#64748b;font-size:12.5px}.evfile.new{background:#eff6ff;border-radius:8px;padding:8px}',
    '.evfi{flex:none;font-size:11px;font-weight:700;background:#1e3a5f;color:#fff;border-radius:6px;padding:2px 6px}.evdel{min-height:40px}.evnofile{color:#64748b;font-size:14px;padding:8px 0}',
    '.evup{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.evupb{min-height:44px;display:inline-flex;align-items:center;cursor:pointer}.evck{display:flex;gap:8px;align-items:center;font-size:15px;margin-bottom:10px;min-height:44px}.evck input{width:22px;height:22px}',
    '.evrg{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media (max-width:640px){.evrg{grid-template-columns:1fr}}.evgr{margin:6px 0 8px}.evgrade{display:inline-block;background:color-mix(in srgb,var(--g) 14%,#fff);color:var(--g);border-radius:10px;padding:6px 12px;font-weight:700;font-size:15px}#evTot.bad{border-color:#dc2626;background:#fef2f2}.evedt{color:#1d4ed8;font-weight:600}',
    '.evparts{font-size:13.5px;line-height:1.9}.evpt{display:inline-block;border-radius:999px;padding:1px 10px;font-weight:700;font-size:12.5px;margin-right:4px}.evpt.hr{background:#dcfce7;color:#166534}.evpt.sup{background:#fef3c7;color:#92400e}',
    '@media (max-width:640px){.evrow{flex-wrap:wrap}.evr{width:100%;justify-items:stretch}.evbtns .btn{flex:1;min-height:44px}.evst{justify-self:start}}',
    '.evdlg{display:grid;gap:14px}.evsec{border:1px solid #e2e8f0;border-radius:12px;padding:12px}.evsec h4{margin:0 0 8px;color:#1e3a5f}.evsec h4 small{color:#64748b;font-weight:400}',
    '.evtw{overflow-x:auto}.evt{width:100%;border-collapse:collapse;font-size:14px}.evt th,.evt td{border:1px solid #e2e8f0;padding:6px;text-align:left}.evt th{background:#ebf3fa;color:#1e3a5f;font-size:13px}.evt td.c{text-align:center}.evt .evnote{font-size:12.5px;color:#64748b}',
    '.evt tr.evon{background:#f0fdf4}.evin{width:90px;min-height:40px;text-align:center}.evin.bad{border-color:#dc2626;background:#fef2f2}',
    '.evsum{margin-top:8px;font-size:14px}.evbig{font-size:17px;color:#1e3a5f}.evhint{font-size:13px;color:#475569;margin:0 0 8px}',
    '.evwarn{background:#fff7ed;color:#9a3412;border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:14px}',
    '.evprev{overflow:auto;background:#f1f5f9;border-radius:10px;padding:10px}.evprev .evpg{margin:0 auto;box-shadow:0 2px 10px rgba(0,0,0,.12)}',
    // แบบฟอร์ม (ตามไฟล์ Excel: Tahoma, สีน้ำเงิน #1E3A5F / #2C5282, หัวตาราง #EBF3FA, ช่องกรอก #FFFDF0, ช่องคำนวณ #E2E8F0)
    '.evpg{width:740px;background:#fff;color:#1e293b;padding:14px;font-family:Tahoma,Sarabun,sans-serif;font-size:10.5px;line-height:1.3;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.evf{width:100%;border-collapse:collapse;table-layout:fixed}.evf td{border:1px solid #cbd5e1;padding:3px 5px;vertical-align:middle;word-wrap:break-word;height:19px}',
    '.evf .evtitle td{background:#1e3a5f;color:#fff;font-size:15px;font-weight:700;text-align:center;height:34px;border-color:#1e3a5f}',
    '.evf .evgap td{border:0;height:6px;padding:0}.evf .evsh td{background:#2c5282;color:#fff;font-weight:700;font-size:12px;height:22px;border-color:#2c5282}.evf .evsh td.dk{background:#1e3a5f;border-color:#1e3a5f}',
    '.evf .evth td{background:#ebf3fa;color:#1e3a5f;font-weight:700;text-align:center;font-size:10px}.evf td.lb{background:#f8fafc;font-weight:700}.evf td.in{background:#fffdf0}.evf td.au{background:#f8fafc}',
    '.evf td.c{text-align:center}.evf td.r{text-align:right}.evf td.b{font-weight:700}.evf td.sm{font-size:9.5px}.evf td.xs{font-size:9px;background:#e2e8f0}.evf tr.alt td:not(.in){background:#f8fafc}',
    '.evf td.tot{background:#e2e8f0;color:#1e3a5f;font-size:18px;font-weight:700}.evf tr.evsum2 td{background:#e2e8f0;color:#1e3a5f;border-bottom:3px double #1e3a5f}.evf td.big{font-size:13px}',
    '.evf tr.evfin td{background:#ebf3fa;color:#1e3a5f;border-bottom:3px double #1e3a5f;height:30px}.evf td.huge{font-size:18px}.evf td.gr{font-size:13px}.evf td.ok{color:#15803d}.evf td.tall{height:30px}',
    '.evsig{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:36px;text-align:center}.evsig div{display:grid;gap:6px}.evsig small{font-size:9.5px}',
    '.evcrit .evf td{height:22px}',
    '.evqrrow{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:14px}.evqrrow small{font-size:8.5px;color:#64748b;text-align:right;line-height:1.4}.evqr{width:68px;height:68px;flex:none}.evqr img{width:68px;height:68px;display:block;image-rendering:pixelated}',
    '.evscinfo{background:#eff6ff;border-radius:10px;padding:10px 12px;font-size:14px;margin-bottom:10px}.evscinfo ol{margin:6px 0 0;padding-left:20px;display:grid;gap:4px}',
    '.evscst{display:flex;flex-wrap:wrap;gap:8px;font-size:14px;margin-bottom:6px}.evscst span{background:#f1f5f9;border-radius:999px;padding:4px 12px}.evscst .ok{background:#dcfce7;color:#166534}.evscst .bad{background:#fef2f2;color:#b91c1c}.evscst .warn{background:#fff7ed;color:#c2410c}',
    '.evscwho{font-size:13px;margin-bottom:10px}.evscwho summary{cursor:pointer;font-weight:700;color:#166534;min-height:32px;display:flex;align-items:center}.evscwho>div{display:flex;flex-wrap:wrap;gap:6px}.evsc.hide{display:none}.evonly{font-size:14px}.evscwho span{border:1px solid #bbf7d0;background:#f7fef9;border-radius:8px;padding:3px 8px}.evscwho i{color:#64748b;font-style:normal}',
    '.evscopt{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:flex-end;border:1px solid #e2e8f0;border-radius:12px;padding:8px 12px;margin-bottom:10px}.evscopt .evck{margin:0}.evscopt .pf{min-width:180px}',
    '.evscgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}',
    '.evsc{display:flex;gap:10px;border:2px solid #e2e8f0;border-radius:12px;padding:8px;background:#fff}.evsc.ok{border-color:#86efac}.evsc.info{border-color:#93c5fd}.evsc.warn{border-color:#fdba74;background:#fffbf5}.evsc.bad{border-color:#fca5a5;background:#fff8f8}.evsc.gray,.evsc.off{opacity:.6}',
    '.evscimg{flex:none;width:92px;padding:0;border:1px solid #cbd5e1;border-radius:6px;background:#fff;cursor:zoom-in;align-self:flex-start}.evscimg img{width:100%;display:block;border-radius:5px}',
    '.evsc.big{flex-direction:column;grid-column:1/-1}.evsc.big .evscimg{width:100%;max-width:720px;cursor:zoom-out}',
    '.evscm{flex:1;min-width:0;display:grid;gap:4px;align-content:start}.evscm b{font-size:15px}.evscm small{color:#64748b;font-size:12.5px;word-break:break-all}',
    '.evsctag{font-size:12.5px;font-weight:700}.evsc.ok .evsctag{color:#15803d}.evsc.info .evsctag{color:#1d4ed8}.evsc.warn .evsctag{color:#c2410c}.evsc.bad .evsctag{color:#b91c1c}.evsc.gray .evsctag{color:#64748b}',
    '.evscsel{width:100%;min-height:44px;font-size:14px;border:1px solid #cbd5e1;border-radius:8px}.evscsel.bad{border:2px solid #dc2626;background:#fef2f2}',
    '#evPrt{position:absolute;left:-10000px;top:0;visibility:hidden}#evPrt .evpg{width:733px;padding:0}',
    '@media print{body.evprint>*:not(#evPrt){display:none!important}body.evprint #evPrt{display:block!important;position:static;visibility:visible}#evPrt .evpg{width:733px;padding:0;margin:0;break-after:page;page-break-after:always;box-shadow:none}#evPrt .evpg:last-child{break-after:auto;page-break-after:auto}#evPrt .evf tr{break-inside:avoid}}'
  ].join('\n');
  document.head.appendChild(css);
})();
