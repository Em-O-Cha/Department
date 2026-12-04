// ==================== ฝ่ายบุคคล: แบบฟอร์มประเมินผลการปฏิบัติงานประจำปี ====================
// ผู้ใช้ขอ 4/12/69 พร้อมไฟล์ Excel "แบบฟอร์มประเมิน" — window.HREVAL · hr.js เรียก page() (เมนู h_eval)
// ข้อมูล: API hrEvalLoad / hrEvalSave / hrEvalSetApprover (HrEval.gs)
// รอบประเมิน 1 ม.ค. – 15 ธ.ค. · วันที่ประเมิน / วันที่ลงชื่อ = 15 ธ.ค. ของปีนั้น
// ผู้ใช้แก้ 4/12/69: HR ให้คะแนนเฉพาะส่วนที่ 1 (ตามเกณฑ์วันลา / ขาด / สาย) + ส่วนที่ 3 (คะแนนเต็มของช่วงอายุงาน) อัตโนมัติ
// ส่วนที่ 2 / ส่วนที่ 4 และชื่อผู้ประเมิน = หัวหน้างานกรอกเอง
// ผู้ใช้แก้ 4/12/69 (v8): ไม่เก็บไฟล์สแกน / คะแนนรวม / เกรด อีกต่อไป — ดาวน์โหลดแบบประเมินเป็น Excel ตามไฟล์ต้นฉบับ (สูตรครบ)
// รายคน หรือหลายคน (รวมไฟล์เดียว 1 คน = 1 แท็บ / แยกไฟล์ละคน) · เก็บแค่ตัวเลขวันลาที่แก้ + วันที่ได้รับแบบประเมินคืน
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
  function isDone(p) { return !!(p.ev && p.ev.done); }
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
    var done = all.filter(isDone).length;
    if ((q.f === 'nostart' && !nost) || (q.f === 'edit' && !ed)) q.f = 'all';
    var chip = function (k, t, n) { return '<button class="chip' + (q.f === k ? ' on' : '') + '" data-evf="' + k + '">' + t + ' <b>' + n + '</b></button>'; };
    $('evOut').innerHTML = ''
      + '<div class="kpis"><div class="kpi" style="--k:#2563eb"><b>' + all.length + '</b><span>พนักงานที่ต้องประเมิน</span></div>'
      + '<div class="kpi" style="--k:#16a34a"><b>' + done + '</b><span>ได้เอกสารคืนแล้ว</span></div>'
      + '<div class="kpi" style="--k:#ea580c"><b>' + (all.length - done) + '</b><span>ยังไม่ได้เอกสารคืน</span></div>'
      + '<div class="kpi" style="--k:' + (nost ? '#dc2626' : '#64748b') + '"><b>' + nost + '</b><span>ไม่มีวันเริ่มงาน</span><small>' + (nost ? 'ส่วนที่ 3 คิดไม่ได้ — ใส่ในทะเบียนพนักงาน' : 'ครบทุกคน') + '</small></div></div>'
      + '<div class="pbar evtools noprint"><select id="evYear" class="hsel" aria-label="ปีที่ประเมิน">' + yearOpts() + '</select><input type="search" id="evQ" placeholder="🔍 ค้นหาชื่อ / ชื่อเล่น / รหัส / แผนก" value="' + esc(q.s) + '" aria-label="ค้นหาพนักงาน">'
      + '<span class="evchips">' + chip('all', 'ทั้งหมด', all.length) + chip('wait', '⏳ ยังไม่ได้คืน', all.length - done) + chip('done', '✓ ได้คืนแล้ว', done) + (nost ? chip('nostart', '⚠ ไม่มีวันเริ่มงาน', nost) : '') + (ed ? chip('edit', '✎ แก้ตัวเลขแล้ว', ed) : '') + '</span>'
      + '<span style="flex:1"></span><button class="btn btn-sm btn-line" id="evCrit">' + icon('book', 16) + ' เกณฑ์การให้คะแนน</button>'
      + '<button class="btn btn-sm ' + (d.approver ? 'btn-line' : 'btn-line evapwarn') + '" id="evAppr" title="ชื่อในช่องลงชื่อ ผู้อนุมัติ / HR">' + (d.approver ? '✎ ผู้อนุมัติ: ' + esc(d.approver) : '⚠ ตั้งชื่อผู้อนุมัติ / HR') + '</button>'
      + '<button class="btn btn-sm btn-primary" id="evAll">⬇ ดาวน์โหลด Excel ทุกคน (' + list.length + ' คน)</button></div>'
      + '<div class="evselbar noprint" id="evSelBar"></div>'
      + '<div class="evlist" id="evList">' + (list.length ? list.map(rowHtml).join('') : '<div class="panel muted">' + (all.length ? 'ไม่พบพนักงานตามที่ค้นหา / กรอง — ลองล้างคำค้นหรือกด "ทั้งหมด"' : 'ไม่มีพนักงานที่ทำงานอยู่ ณ วันที่ประเมิน') + '</div>') + '</div>';
    on('[data-evf]', 'click', function (el) { q.f = el.getAttribute('data-evf'); draw(); });
    $('evYear').addEventListener('change', function () { E.year = this.value; E.sel = {}; $('evList').innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังโหลดปี ' + (+E.year + 543) + '…</div>'; load(); });
    var tq; $('evQ').addEventListener('input', function () { var t = this; clearTimeout(tq); tq = setTimeout(function () { q.s = t.value; var pos = t.selectionStart; draw(); var n = $('evQ'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }, 250); });
    $('evAppr').addEventListener('click', approverDlg);
    $('evCrit').addEventListener('click', criteriaDlg);
    on('[data-evsel]', 'change', function (el) { var id = el.getAttribute('data-evsel'); if (el.checked) E.sel[id] = 1; else delete E.sel[id]; el.closest('.evrow').classList.toggle('sel', el.checked); selBar(list); });
    selBar(list);
    $('evAll').addEventListener('click', function () { xlsDlg(list, q.f === 'all' && !q.s ? 'ทุกคน' : 'ตามที่กรอง'); });
    on('[data-eved]', 'click', function (el) { editDlg(byId(el.getAttribute('data-eved'))); });
    on('[data-evx]', 'click', function (el) { xlsOne(byId(el.getAttribute('data-evx'))); });
    on('[data-evres]', 'click', function (el) { recvDlg(byId(el.getAttribute('data-evres'))); });
  }
  function selBar(list) {
    var b = $('evSelBar'); if (!b) return;
    var ids = {}; E.data.people.forEach(function (p) { ids[p.id] = 1; });
    Object.keys(E.sel).forEach(function (k) { if (!ids[k]) delete E.sel[k]; });
    var pick = E.data.people.filter(function (p) { return E.sel[p.id]; }), n = pick.length;
    var shown = list.filter(function (p) { return !E.sel[p.id]; }).length;
    b.className = 'evselbar noprint' + (n ? ' on' : '');
    var ea = $('evAll'); if (ea) { ea.classList.toggle('btn-primary', !n); ea.classList.toggle('btn-line', !!n); }   // เลือกแล้ว → ปุ่มหลักคือ ดาวน์โหลดที่เลือก
    b.innerHTML = n
      ? '<span class="evselt">☑ เลือกไว้ <b>' + n + '</b> คน</span><span class="evselb">'
        + (shown ? '<button type="button" class="btn btn-sm btn-line" id="evSelAll">เลือกทั้งหมดที่แสดง (+' + shown + ')</button>' : '')
        + '<button type="button" class="btn btn-sm btn-line" id="evSelClr">✕ ล้างที่เลือก</button>'
        + '<button type="button" class="btn btn-sm btn-primary" id="evSelPr">⬇ ดาวน์โหลด Excel ที่เลือก (' + n + ' คน)</button></span>'
      : '<span class="evselh">☐ ติ๊กช่องหน้าชื่อเพื่อเลือกดาวน์โหลดบางคน (ค้นหา / กรองแล้วติ๊กต่อได้ ที่เลือกไว้ไม่หาย)</span>' + (list.length ? '<button type="button" class="btn btn-sm btn-line" id="evSelAll">เลือกทั้งหมดที่แสดง (' + list.length + ' คน)</button>' : '');
    var all = $('evSelAll'); if (all) all.addEventListener('click', function () { list.forEach(function (p) { E.sel[p.id] = 1; }); draw(); });
    var clr = $('evSelClr'); if (clr) clr.addEventListener('click', function () { E.sel = {}; draw(); });
    var pr = $('evSelPr'); if (pr) pr.addEventListener('click', function () { xlsDlg(pick, 'ที่เลือก'); });
  }
  function yearOpts() { var ty = +(E.data ? E.data.today : String(new Date().getFullYear())).slice(0, 4); return [ty + 1, ty, ty - 1, ty - 2].map(function (y) { return '<option value="' + y + '"' + (E.year === String(y) ? ' selected' : '') + '>ปี ' + (y + 543) + '</option>'; }).join(''); }
  function photoOf(p) { try { return window.HRM && HRM.photoHtml && HRM.photos ? HRM.photoHtml(p, 'hph') : ''; } catch (e) { return ''; } }
  function byId(id) { return E.data.people.filter(function (p) { return p.id === id; })[0]; }
  function rowHtml(p) {
    var sc = score(p, p.ev), t = sc.ten, ph = photoOf(p), ev = p.ev || {};
    var st = isDone(p) ? '<span class="evst ok">✓ ได้เอกสารคืนแล้ว' + (ev.doneDate ? ' · ' + esc(thLong(ev.doneDate)) : '') + '</span>'
      : '<span class="evst wait">⏳ ยังไม่ได้เอกสารคืน</span>';
    var on1 = !!E.sel[p.id];
    return '<div class="evrow' + (isDone(p) ? ' done' : '') + (on1 ? ' sel' : '') + '"><label class="evpick" title="เลือกเพื่อดาวน์โหลด"><input type="checkbox" data-evsel="' + esc(p.id) + '"' + (on1 ? ' checked' : '') + ' aria-label="เลือก ' + esc(p.fullName) + ' เพื่อดาวน์โหลด"></label>' + ph + '<div class="evm"><b>' + esc(p.fullName) + (p.nickname ? ' <small>(' + esc(p.nickname) + ')</small>' : '') + '</b>'
      + '<small>' + esc([p.position, p.group].filter(Boolean).join(' · ') || '-') + '</small>'
      + '<small>ส่วนที่ 1: <b>' + sc.p1 + '/20</b> (ป่วย+กิจ ' + n2(sc.sp) + ' วัน · ขาด ' + n2(sc.ab) + ' วัน · สาย ' + sc.lt + ' ครั้ง)' + (p.ev && HREV_OV(p.ev) ? ' <span class="evedt">✎ แก้ตัวเลข</span>' : '') + '</small>'
      + '<small>ส่วนที่ 3: <b>' + (sc.p3 === '' ? '–' : sc.p3 + '/20') + '</b> (อายุงาน ' + (t ? t.y + ' ปี ' + t.m + ' เดือน' : '<span class="everr">ไม่มีวันเริ่มงาน</span>') + ')</small>'
      + '</div>'
      + '<div class="evr">' + st + '<span class="evbtns"><button class="btn btn-sm btn-line" data-eved="' + esc(p.id) + '">แก้ตัวเลขวันลา</button>'
      + '<button class="btn btn-sm btn-line" data-evx="' + esc(p.id) + '">⬇ Excel</button></span>'
      + '<button class="btn btn-sm ' + (isDone(p) ? 'btn-line' : 'btn-primary') + ' evresb" data-evres="' + esc(p.id) + '">' + (isDone(p) ? '✎ แก้วันที่ได้คืน' : '📅 บันทึกวันที่ได้เอกสารคืน') + '</button></div></div>';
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
      + '</div><p class="evhint">ส่วนที่ 2 และส่วนที่ 4 หัวหน้างานเป็นผู้กรอกในไฟล์ Excel / แบบฟอร์ม</p></div>';
    openModal({
      wide: true, color: color(), icon: 'check', title: 'แก้ตัวเลขวันลา / ขาด / สาย · ปี ' + (+d.year + 543), sub: p.fullName + (p.nickname ? ' (' + p.nickname + ')' : '') + ' · ' + [p.position, p.group].filter(Boolean).join(' · '),
      body: body, ok: 'บันทึกตัวเลข', sticky: true,
      foot: '<div class="pfoot"><button type="button" class="btn btn-sm btn-line" id="evSavePr">⬇ บันทึกแล้วดาวน์โหลด Excel</button></div>',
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
          if (E.afterPrint === p.id) { E.afterPrint = ''; xlsOne(p); }
        });
      }
    });
  }
  // ==================== ได้รับแบบประเมินคืนแล้ว (เก็บแค่วันที่ · ผู้ใช้ขอ 4/12/69: ไม่เก็บไฟล์สแกน / คะแนน) ====================
  function recvDlg(p) {
    if (!p) return;
    var d = E.data, ev = p.ev || {}, done = isDone(p);
    openModal({
      color: color(), icon: 'check', title: 'ได้รับแบบประเมินคืน', sub: p.fullName + (p.nickname ? ' (' + p.nickname + ')' : '') + ' · ปี ' + (+d.year + 543),
      body: '<label class="evck"><input type="checkbox" id="evDone"' + (done || !ev.id ? ' checked' : '') + '> ได้รับแบบประเมินที่หัวหน้างานกรอกแล้วคืนมาแล้ว</label>'
        + '<div class="pf full"><label for="evDD">วันที่ได้รับเอกสารคืน *</label><input type="date" id="evDD" value="' + esc(ev.doneDate || d.today) + '" max="' + esc(d.today) + '"></div>'
        + '<p class="evhint">ระบบเก็บแค่วันที่ได้รับคืน · คะแนนส่วนที่ 2 / รวม / เกรด อยู่ในเอกสารกระดาษหรือไฟล์ Excel</p>',
      ok: 'บันทึกวันที่',
      onOpen: function () {
        var sync = function () { $('evDD').disabled = !$('evDone').checked; };
        $('evDone').addEventListener('change', sync); sync();
      },
      check: function () {
        if (!$('evDone').checked) return '';
        var v = $('evDD').value; if (!v) { $('evDD').classList.add('bad'); return 'ใส่วันที่ได้รับเอกสารคืน'; }
        if (v > d.today) return 'วันที่ได้รับคืนต้องไม่เกินวันนี้';
        return '';
      },
      submit: function () {
        var on1 = $('evDone').checked, dd = on1 ? $('evDD').value : '';
        return call('hrEvalSaveResult', state.token, d.year, p.id, { done: on1, doneDate: dd, total: '', note: '', stat: p.stat }).then(function (r) {
          if (!r.ok) return r.error;
          p.ev = Object.assign({}, p.ev || {}, r.ev); closeModal(); draw();
          toast(on1 ? 'บันทึกแล้ว · ได้รับคืน ' + thLong(dd) : 'ยกเลิกวันที่ได้รับคืนแล้ว');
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

  // ==================== ดาวน์โหลดแบบประเมินเป็นไฟล์ Excel (ผู้ใช้ขอ 4/12/69 แทนการพิมพ์ / PDF) ====================
  // ใช้ไฟล์ต้นฉบับของผู้ใช้ (hreval-form.xlsx) เป็นแม่แบบ: หน้าตา สี ขนาด สูตร และช่องเลือกคะแนน 1–5 เหมือนเดิม
  // 1 คน = 1 แท็บ (รวมไฟล์เดียว หรือแยกไฟล์ละคน) + แท็บ "เกณฑ์การให้คะแนน" · Excel คำนวณใหม่ทุกครั้งที่เปิด
  var XJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js', TPL_URL = 'hreval-form.xlsx?v=1';
  var xjsP = null, tplP = null;
  function needXjs() {
    if (window.ExcelJS) return Promise.resolve();
    if (!xjsP) xjsP = new Promise(function (ok, no) {
      var sc = document.createElement('script'); sc.src = XJS_URL;
      sc.onload = function () { ok(); };
      sc.onerror = function () { xjsP = null; sc.remove(); no(new Error('โหลดตัวสร้างไฟล์ Excel ไม่ได้ — ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่')); };
      document.head.appendChild(sc);
    });
    return xjsP;
  }
  function needTpl() {
    if (!tplP) tplP = needXjs().then(function () { return fetch(TPL_URL); }).then(function (r) {
      if (!r.ok) throw new Error('โหลดแม่แบบแบบประเมินไม่ได้'); return r.arrayBuffer();
    }).catch(function (e) { tplP = null; throw e; });
    return tplP.then(function (buf) { var wb = new window.ExcelJS.Workbook(); return wb.xlsx.load(buf.slice(0)).then(function () { return wb; }); });
  }
  function xDate(iso) { if (!iso) return null; var a = String(iso).slice(0, 10).split('-').map(Number); return a.length === 3 && a[0] ? new Date(Date.UTC(a[0], a[1] - 1, a[2])) : null; }
  function cloneSheet(wb, src, name) {
    var ws = wb.addWorksheet(name);
    ws.model = Object.assign({}, src.model, { id: ws.id, name: name, mergeCells: src.model.merges });
    ws.name = name;
    return ws;
  }
  function sheetName(p, used) {
    var b = String(p.nickname || cleanName(p.fullName).split(/\s+/)[0] || 'พนักงาน') + (p.code ? ' ' + p.code : '');
    b = b.replace(/[\[\]:*?\/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) || 'พนักงาน';
    var n = b, i = 2; while (used[n.toLowerCase()]) n = b.slice(0, 26) + ' ' + (i++);
    used[n.toLowerCase()] = 1; return n;
  }
  function fillSheet(ws, p) {
    var d = E.data, ev = p.ev || {}, by = +d.year + 543, V = function (a, v) { ws.getCell(a).value = v; };
    var lv = function (k) { return r2(val(p, ev, k)); };
    V('A1', 'แบบฟอร์มประเมินผลการปฏิบัติงานประจำปี ' + by + ' (รอบ ' + thLong(d.from) + ' – ' + thLong(d.evalDate) + ')');
    V('C5', cleanName(p.fullName) + (p.nickname ? ' (' + p.nickname + ')' : '')); V('F5', p.code || '');
    V('C6', p.position || ''); V('F6', p.group || '');
    V('C7', xDate(p.startDate)); V('F7', xDate(d.evalDate));   // วันที่ประเมิน = 15 ธ.ค. (แทน TODAY() ในไฟล์เดิม)
    V('C9', ''); V('F9', '');
    // ส่วนที่ 1: สิทธิ์ (วัน) + ใช้ไปจริง (วัน / ครั้ง) จากระบบ (หรือที่ HR แก้) — สูตรคงเหลือ / คะแนนตามไฟล์เดิม
    [['13', 'sick'], ['14', 'personal'], ['15', 'vacation']].forEach(function (x) {
      var q = p.quota[x[1]];
      if (q === '' || q == null || !isFinite(Number(q))) { V('C' + x[0], '-'); V('E' + x[0], '-'); }
      else { V('C' + x[0], r2(q)); V('E' + x[0], { formula: 'C' + x[0] + '-D' + x[0] }); }
      V('D' + x[0], lv(x[1]));
    });
    V('D16', lv('absent')); V('D17', lv('late'));
    // ส่วนที่ 2: หัวหน้างานกรอก 1–5 · คะแนนสุทธิ = คะแนน × 2 (เต็ม 60 ตามหมายเหตุ "(คะแนนรวม ÷ 30) × 60")
    for (var r = 22; r <= 27; r++) { V('E' + r, null); V('F' + r, { formula: 'IF(ISNUMBER(E' + r + '),E' + r + '/5*10,"")' }); V('G' + r, null); }
    // ส่วนที่ 3: คะแนนเต็มของช่วงอายุงานจริงอัตโนมัติ (ไม่มีวันเริ่มงาน = ว่าง)
    V('E32', { formula: 'IF(ISNUMBER(C7),IF(C8<1,D32,0),"")' });
    V('E33', { formula: 'IF(ISNUMBER(C7),IF(AND(C8>=1,C8<=3),D33,0),"")' });
    V('E34', { formula: 'IF(ISNUMBER(C7),IF(C8>3,D34,0),"")' });
    V('G32', 'ให้คะแนนเต็มตามช่วงอายุงานจริงอัตโนมัติ');
    V('G35', 'คำนวณจากวันที่เริ่มงาน ณ วันที่ประเมิน');
    // ลงชื่อ
    V('A43', '( ' + cleanName(p.fullName) + ' )'); V('C43', '( .................................................. )'); V('F43', '( ' + (d.approver ? cleanName(d.approver) : '..................................................') + ' )');
    V('A44', 'วันที่ 15 / 12 / ' + by); V('C44', 'วันที่ ........ / ........ / ............'); V('F44', 'วันที่ 15 / 12 / ' + by);
    // วันที่ได้รับแบบประเมินคืน (HR)
    var lab = ws.getCell('A46'), box = ws.getCell('C46');
    ws.mergeCells('A46:B46'); ws.mergeCells('C46:D46');
    lab.value = 'วันที่ HR ได้รับแบบประเมินคืน:'; lab.style = JSON.parse(JSON.stringify(ws.getCell('A9').style));
    box.value = isDone(p) ? xDate(ev.doneDate) : null; box.style = JSON.parse(JSON.stringify(ws.getCell('C7').style));
    ws.getRow(46).height = ws.getRow(9).height || 20;
    ws.views = [{ state: 'normal', zoomScale: 85, activeCell: 'E22', showGridLines: true }];
    // ค่าที่คำนวณไว้ในไฟล์ (cached) ต้องตรงกับคนนี้ — โปรแกรมดูไฟล์บางตัว (มือถือ / พรีวิว) ไม่คำนวณสูตรใหม่ จะโชว์ค่านี้
    ws.eachRow({ includeEmpty: false }, function (row) { row.eachCell({ includeEmpty: false }, function (c) {
      if (c.isMerged && c.master.address !== c.address) return;   // ช่องลูกของช่องผสาน = ค่าเดียวกับช่องหลัก
      var v = c.value; if (v && typeof v === 'object' && (v.formula != null || v.sharedFormula != null)) c.value = { formula: c.formula };
    }); });
    var sc = score(p, ev), t = sc.ten, y = t ? t.y : 0, R = function (a, res) { var v = ws.getCell(a).value; if (v && v.formula != null) ws.getCell(a).value = { formula: v.formula, result: res }; };
    R('C8', y); R('F8', t ? t.m : 0);
    ['13', '14', '15'].forEach(function (r) { var c = ws.getCell('C' + r).value, d = ws.getCell('D' + r).value; if (typeof c === 'number') R('E' + r, r2(c - d)); });
    for (var k = 13; k <= 17; k++) R('F' + k, sc.p1);
    R('F18', sc.p1); R('D28', 60); R('E28', 0); R('F28', 0);
    var ok = '✔ ตรงเกณฑ์อายุงาน', has = !!t;
    R('F32', y < 1 ? ok : '-'); R('F33', y >= 1 && y <= 3 ? ok : '-'); R('F34', y > 3 ? ok : '-');
    R('E32', has ? (y < 1 ? 15 : 0) : ''); R('E33', has ? (y >= 1 && y <= 3 ? 18 : 0) : ''); R('E34', has ? (y > 3 ? 20 : 0) : '');
    var p3 = has ? Math.min(20, y < 1 ? 15 : y <= 3 ? 18 : 20) : 0, tot = sc.p1 + p3;
    R('F35', p3); R('D38', tot);
    R('F38', tot >= 90 ? 'เกรด A (ดีเยี่ยม)' : tot >= 80 ? 'เกรด B (ดีมาก)' : tot >= 70 ? 'เกรด C (ดี)' : tot >= 60 ? 'เกรด D (ควรปรับปรุง)' : 'เกรด E (ไม่ผ่านเกณฑ์)');
  }
  function bookOf(tpl, list) {
    var wb = new window.ExcelJS.Workbook(), used = {};
    wb.creator = 'ระบบงานองค์กร · ฝ่ายบุคคล'; wb.calcProperties = { fullCalcOnLoad: true };
    list.forEach(function (p) { fillSheet(cloneSheet(wb, tpl.worksheets[0], sheetName(p, used)), p); });
    cloneSheet(wb, tpl.worksheets[1], 'เกณฑ์การให้คะแนน');
    return wb;
  }
  function saveBook(wb, name) {
    return wb.xlsx.writeBuffer().then(function (buf) {
      var a = document.createElement('a'), u = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      a.href = u; a.download = name.replace(/[\\\/:*?"<>|]/g, ' ') + '.xlsx'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 4000);
    });
  }
  function fileTitle(p) { return 'แบบประเมินผลงาน ' + (+E.data.year + 543) + ' - ' + (p.nickname ? p.nickname + ' ' : '') + cleanName(p.fullName); }
  // mode: 'one' = ไฟล์เดียว คนละแท็บ · 'each' = แยกไฟล์ละคน · prog(i, n) = ข้อความความคืบหน้า
  function makeXlsx(list, mode, label, prog) {
    return needTpl().then(function (tpl) {
      if (list.length === 1 || mode === 'one') {
        prog && prog(0, 1);
        return saveBook(bookOf(tpl, list), list.length === 1 ? fileTitle(list[0]) : 'แบบประเมินผลงาน ' + (+E.data.year + 543) + ' - ' + label + ' (' + list.length + ' คน)');
      }
      var i = 0;
      var next = function () {
        if (i >= list.length) return Promise.resolve();
        var p = list[i]; prog && prog(i, list.length);
        return (i ? needTpl() : Promise.resolve(tpl)).then(function (t) { return saveBook(bookOf(t, [p]), fileTitle(p)); })
          .then(function () { i++; return new Promise(function (ok) { setTimeout(ok, 700); }); }).then(next);   // เว้นจังหวะให้เบราว์เซอร์ดาวน์โหลดทีละไฟล์
      };
      return next();
    });
  }
  function xlsOne(p) {
    if (!p) return;
    toast('กำลังสร้างไฟล์ Excel…');
    makeXlsx([p], 'one').then(function () { toast('ดาวน์โหลด Excel แล้ว · ' + (p.nickname || cleanName(p.fullName))); })
      .catch(function (e) { ask({ title: 'สร้างไฟล์ Excel ไม่ได้', text: (e && e.message) || 'ลองใหม่อีกครั้ง', ok: 'ตกลง', cancel: false, tone: 'danger' }); });
  }
  function xlsDlg(list, label) {
    if (!list.length) return toast('ไม่มีพนักงานในรายการ');
    if (list.length === 1) return xlsOne(list[0]);
    var miss = list.filter(function (p) { return !p.startDate; }).length;
    openModal({
      color: color(), icon: 'sheet', title: 'ดาวน์โหลดแบบประเมิน Excel · ' + list.length + ' คน', sub: label + ' · ปี ' + (+E.data.year + 543),
      body: '<div class="evopt"><label><input type="radio" name="evXm" value="one" checked><span><b>รวมเป็นไฟล์เดียว</b><small>1 คน = 1 แท็บ · ได้ 1 ไฟล์</small></span></label>'
        + '<label><input type="radio" name="evXm" value="each"><span><b>แยกไฟล์ละคน</b><small>ได้ ' + list.length + ' ไฟล์ · เบราว์เซอร์อาจถามว่า "อนุญาตให้ดาวน์โหลดหลายไฟล์" ให้กดอนุญาต</small></span></label></div>'
        + '<p class="evhint">ส่วนที่ 1 (วันลา / ขาด / สาย) และส่วนที่ 3 (อายุงาน) ใส่ให้แล้ว · หัวหน้างานกรอกคะแนน 1–5 ในส่วนที่ 2 แล้ว Excel รวมคะแนนและตัดเกรดให้เอง</p>'
        + (miss ? '<div class="evwarn">⚠ มี ' + miss + ' คนไม่มีวันเริ่มงาน — ส่วนที่ 3 จะเป็นช่องว่าง (ใส่วันเริ่มงานในไฟล์ได้ แล้ว Excel คิดให้)</div>' : ''),
      ok: 'ดาวน์โหลด Excel',
      submit: function () {
        var m = (document.querySelector('input[name="evXm"]:checked') || {}).value || 'one', ok = $('mOk');
        return makeXlsx(list, m, label, function (i, n) { if (ok) ok.innerHTML = '<span class="spinner"></span> กำลังสร้างไฟล์' + (n > 1 ? ' ' + (i + 1) + ' / ' + n : '') + '…'; })
          .then(function () { closeModal(); toast(m === 'each' ? 'ดาวน์โหลดครบ ' + list.length + ' ไฟล์แล้ว' : 'ดาวน์โหลด Excel แล้ว (' + list.length + ' แท็บ)'); })
          .catch(function (e) { return (e && e.message) || 'สร้างไฟล์ Excel ไม่ได้'; });
      }
    });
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
  function criteriaDlg() {
    openModal({ wide: true, color: color(), icon: 'book', title: 'เกณฑ์การให้คะแนน', sub: 'ตามไฟล์แบบฟอร์มประเมิน (HR Reference)', body: '<div class="evprev">' + criteriaHtml() + '</div>', ok: 'พิมพ์ / บันทึก PDF', cancel: 'ปิด',
      submit: function () { closeModal(); printHtml(criteriaHtml(), 'เกณฑ์การให้คะแนน แบบประเมินผลงาน'); } });
  }
  function printHtml(html, title) {
    var box = $('evPrt'); if (!box) { box = document.createElement('div'); box.id = 'evPrt'; document.body.appendChild(box); }
    box.innerHTML = html;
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
      'ส่วนที่ 1 (20)', 'ส่วนที่ 3 (20)', 'รวมส่วน HR (40)', 'ได้เอกสารคืนแล้ว', 'วันที่ได้รับคืน']];
    E.data.people.forEach(function (p, i) {
      var ev = p.ev || {}, sc = score(p, ev), t = sc.ten;
      rows.push([i + 1, p.fullName, p.nickname || '', p.code || '', p.position || '', p.group || '', thLong(p.startDate), t ? t.y + ' ปี ' + t.m + ' เดือน' : '',
        val(p, ev, 'sick'), val(p, ev, 'personal'), val(p, ev, 'vacation'), val(p, ev, 'absent'), val(p, ev, 'late'), sc.p1, sc.p3, sc.hr, ev.done ? 'ได้คืนแล้ว' : 'ยังไม่ได้คืน', ev.done ? thLong(ev.doneDate) : '']);
    });
    return { sheets: [{ name: 'ประเมินผลงาน ' + (+E.data.year + 543), rows: rows }] };
  };
  E.redraw = function () { if (E.data && $('evList') && state.page === 'h_eval') draw(); };
  E.reset = function () { E.data = null; E.year = ''; E.q = { f: 'all', s: '' }; E.sel = {}; };

  var css = document.createElement('style');
  css.textContent = [
    '.evinfo{display:grid;gap:4px;font-size:14px}.evinfo .muted{font-size:13px}.everr{color:#b45309;font-weight:600}.evapwarn{border-color:#ea580c!important;color:#b45309!important;background:#fff7ed!important}',
    '.evtools{flex-wrap:wrap;gap:8px;align-items:center}.evtools input[type=search]{flex:1 1 220px;min-width:0;min-height:42px;border:1px solid #cbd5e1;border-radius:10px;padding:6px 12px;font-size:14px}.evtools select{min-height:42px}.evchips{display:flex;gap:6px;flex-wrap:wrap}',
    '.evlist{display:grid;gap:8px}@media (min-width:1000px){.evlist{grid-template-columns:1fr 1fr}}',
    '.evrow{display:flex;gap:10px;align-items:center;background:#fff;border:1px solid var(--line,#e5e7eb);border-radius:14px;padding:10px 12px}',
    '.evrow .hph{width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none;display:flex;align-items:center;justify-content:center;background:#eef2ff;color:#3730a3;font-weight:700}',
    '.evm{flex:1;min-width:0;display:grid;gap:2px}.evm b{font-size:15px}.evm small{color:#475569;font-size:13px}.evr{display:grid;gap:6px;justify-items:end;flex:none}.evbtns{display:flex;gap:6px}',
    '.evst{font-size:13px;font-weight:700;border-radius:999px;padding:3px 10px;white-space:nowrap}.evst.ok{--g:#15803d;background:color-mix(in srgb,var(--g) 14%,#fff);color:var(--g)}.evst.wait{background:#fff7ed;color:#c2410c}.evst.bad{background:#fef2f2;color:#b91c1c}',
    '.evpick{flex:none;display:flex;align-items:center;justify-content:center;width:40px;height:44px;margin:-6px -4px -6px -6px;cursor:pointer}.evpick input{width:22px;height:22px;cursor:pointer}.evrow.sel{border-color:var(--c,#2563eb);box-shadow:0 0 0 2px color-mix(in srgb,var(--c,#2563eb) 30%,transparent)}',
    '.evopt{display:grid;gap:8px;margin-bottom:10px}.evopt label{display:flex;gap:10px;align-items:flex-start;border:1px solid #cbd5e1;border-radius:12px;padding:10px 12px;cursor:pointer;min-height:44px}.evopt label:has(input:checked){border-color:var(--c,#2563eb);background:#eff6ff}.evopt input{width:20px;height:20px;margin-top:2px;flex:none}.evopt span{display:grid;gap:2px}.evopt b{font-size:15px}.evopt small{color:#475569;font-size:13px}',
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
