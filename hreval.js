// ==================== ฝ่ายบุคคล: แบบฟอร์มประเมินผลการปฏิบัติงานประจำปี ====================
// ผู้ใช้ขอ 4/12/69 พร้อมไฟล์ Excel "แบบฟอร์มประเมิน" — window.HREVAL · hr.js เรียก page() (เมนู h_eval)
// ข้อมูล: API hrEvalLoad / hrEvalSave / hrEvalSetApprover (HrEval.gs)
// รอบประเมิน 1 ม.ค. – 15 ธ.ค. · วันที่ประเมิน / วันที่ลงชื่อ = 15 ธ.ค. ของปีนั้น · ผู้ประเมิน = พนักงานคนนั้นเอง
// พิมพ์ได้รายคน และทุกคน (1 คน / A4 แนวตั้ง) · คะแนนที่ยังไม่กรอกจะเว้นว่างให้เขียนด้วยมือ
(function () {
  var E = window.HREVAL = { data: null, year: '', q: { f: 'all', s: '' } };
  var DAY_H = 8;
  var TM = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var ITEMS = [
    ['คุณภาพของงาน (Quality of Work)', 'ความถูกต้อง แม่นยำ รอบคอบ และความเรียบร้อยของผลงาน'],
    ['ปริมาณงานและความรวดเร็ว (Quantity & Speed)', 'สามารถส่งมอบงานได้ตามเป้าหมายและทันกำหนดเวลา'],
    ['ความรู้ความสามารถในงาน (Job Knowledge)', 'ความเข้าใจในหน้าที่ ทักษะวิชาชีพ และการแก้ปัญหาเฉพาะหน้า'],
    ['ความรับผิดชอบและวินัย (Responsibility)', 'ความเอาใจใส่ในหน้าที่ การปฏิบัติตามกฎระเบียบ และการตรงต่อเวลา'],
    ['การทำงานร่วมกับผู้อื่น (Teamwork)', 'การประสานงาน การสื่อสาร และการให้ความร่วมมือภายในทีม'],
    ['ความคิดริเริ่มและพัฒนาตนเอง (Initiative)', 'การเสนอแนวทางปรับปรุงงานและการเรียนรู้ทักษะใหม่ๆ']];
  var LEVELS = [[5, 'ดีเยี่ยม'], [4, 'ดีมาก'], [3, 'ดี'], [2, 'ควรปรับปรุง'], [1, 'ต้องปรับปรุงเร่งด่วน']];
  var GRADES = { A: 'เกรด A (ดีเยี่ยม)', B: 'เกรด B (ดีมาก)', C: 'เกรด C (ดี)', D: 'เกรด D (ควรปรับปรุง)', E: 'เกรด E (ไม่ผ่านเกณฑ์)' };
  var GCOL = { A: '#15803d', B: '#2563eb', C: '#0891b2', D: '#d97706', E: '#dc2626' };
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
    var s = [1, 2, 3, 4, 5, 6].map(function (i) { return Number(ev['s' + i]) || 0; });
    var cnt2 = s.filter(function (x) { return x >= 1 && x <= 5; }).length, sum2 = s.reduce(function (a, b) { return a + b; }, 0);
    var t = tenure(p.startDate, E.data.evalDate), row = tenRow(t), max3 = row < 0 ? 0 : TENS[row][2];
    var p3 = ev.p3 === '' || ev.p3 == null ? '' : Math.min(max3, Math.max(0, Number(ev.p3) || 0));
    var p2 = cnt2 === 6 ? sum2 * 2 : '', total = p2 !== '' && p3 !== '' ? p1 + p2 + p3 : '';
    var grade = total === '' ? '' : total >= 90 ? 'A' : total >= 80 ? 'B' : total >= 70 ? 'C' : total >= 60 ? 'D' : 'E';
    return { p1: p1, sp: sp, ab: ab, lt: lt, p2: p2, sum2: cnt2 ? sum2 : '', cnt2: cnt2, p3: p3, max3: max3, row: row, ten: t, total: total, grade: grade };
  }
  function people() {
    var q = E.q, k = q.s.replace(/\s+/g, '').toLowerCase();
    return E.data.people.filter(function (p) {
      var sc = score(p, p.ev), done = sc.total !== '';
      if (q.f === 'done' && !done) return false;
      if (q.f === 'todo' && done) return false;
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
    var done = all.filter(function (p) { return score(p, p.ev).total !== ''; }).length, part = all.filter(function (p) { var s = score(p, p.ev); return s.total === '' && p.ev; }).length;
    var gc = {}; all.forEach(function (p) { var g = score(p, p.ev).grade; if (g) gc[g] = (gc[g] || 0) + 1; });
    var chip = function (k, t, n) { return '<button class="chip' + (q.f === k ? ' on' : '') + '" data-evf="' + k + '">' + t + ' <b>' + n + '</b></button>'; };
    $('evOut').innerHTML = '<div class="panel pbox evinfo"><div><b>รอบประเมิน</b> ' + esc(thLong(d.from)) + ' – ' + esc(thLong(d.evalDate)) + ' · <b>วันที่ประเมิน / ลงชื่อ</b> ' + esc(thLong(d.evalDate)) + '</div>'
      + '<div><b>ผู้ประเมิน</b> = พนักงานคนนั้น ๆ · <b>ผู้อนุมัติ / HR</b> ' + (d.approver ? esc(d.approver) : '<span class="everr">ยังไม่ได้ตั้งชื่อ</span>') + ' <button class="link-btn" id="evAppr">แก้ชื่อ</button></div>'
      + '<div class="muted">ส่วนที่ 1 คิดจากใบลาที่อนุมัติแล้วในระบบ (8 ชม. = 1 วัน) และจำนวนครั้งที่มาสาย · แก้ตัวเลขได้ในหน้ากรอกคะแนน</div></div>'
      + '<div class="kpis"><div class="kpi" style="--k:#2563eb"><b>' + all.length + '</b><span>พนักงานที่ต้องประเมิน</span></div>'
      + '<div class="kpi" style="--k:#16a34a"><b>' + done + '</b><span>ประเมินครบแล้ว</span>' + (done ? '<small>' + Object.keys(GRADES).filter(function (g) { return gc[g]; }).map(function (g) { return 'เกรด ' + g + ' ' + gc[g]; }).join(' · ') + '</small>' : '') + '</div>'
      + '<div class="kpi" style="--k:#ea580c"><b>' + (all.length - done) + '</b><span>ยังไม่ครบ</span>' + (part ? '<small>กรอกไปบางส่วน ' + part + ' คน</small>' : '') + '</div></div>'
      + '<div class="pbar evtools noprint"><select id="evYear" class="hsel" aria-label="ปีที่ประเมิน">' + yearOpts() + '</select><input type="search" id="evQ" placeholder="🔍 ค้นหาชื่อ / ชื่อเล่น / รหัส / แผนก" value="' + esc(q.s) + '" aria-label="ค้นหาพนักงาน">'
      + '<span class="evchips">' + chip('all', 'ทั้งหมด', all.length) + chip('todo', 'ยังไม่ครบ', all.length - done) + chip('done', 'ครบแล้ว', done) + '</span>'
      + '<span style="flex:1"></span><button class="btn btn-sm btn-line" id="evCrit">' + icon('book', 16) + ' เกณฑ์การให้คะแนน</button>'
      + '<button class="btn btn-sm btn-primary" id="evAll">' + icon('print', 16) + ' พิมพ์ทุกคน (' + list.length + ' คน)</button></div>'
      + '<div class="evlist" id="evList">' + (list.length ? list.map(rowHtml).join('') : '<div class="panel muted">' + (all.length ? 'ไม่พบพนักงานตามที่ค้นหา / กรอง — ลองล้างคำค้นหรือกด "ทั้งหมด"' : 'ไม่มีพนักงานที่ทำงานอยู่ ณ วันที่ประเมิน') + '</div>') + '</div>';
    on('[data-evf]', 'click', function (el) { q.f = el.getAttribute('data-evf'); draw(); });
    $('evYear').addEventListener('change', function () { E.year = this.value; $('evList').innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังโหลดปี ' + (+E.year + 543) + '…</div>'; load(); });
    var tq; $('evQ').addEventListener('input', function () { var t = this; clearTimeout(tq); tq = setTimeout(function () { q.s = t.value; var pos = t.selectionStart; draw(); var n = $('evQ'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }, 250); });
    $('evAppr').addEventListener('click', approverDlg);
    $('evCrit').addEventListener('click', criteriaDlg);
    $('evAll').addEventListener('click', function () {
      if (!list.length) return toast('ไม่มีพนักงานในรายการ');
      var miss = list.filter(function (p) { return score(p, p.ev).total === ''; }).length;
      ask({ title: 'พิมพ์แบบประเมิน ' + list.length + ' คน?', text: '1 คน / 1 หน้า A4' + (miss ? ' · มี ' + miss + ' คนที่ยังกรอกคะแนนไม่ครบ ช่องที่ยังไม่กรอกจะเว้นว่างไว้ให้เขียน' : ''), ok: 'พิมพ์ / บันทึก PDF', cancel: 'ยกเลิก', tone: 'info' })
        .then(function (ok) { if (ok) printForms(list, 'แบบประเมินผลงาน ปี ' + (+d.year + 543) + ' ทุกคน'); });
    });
    on('[data-eved]', 'click', function (el) { editDlg(byId(el.getAttribute('data-eved'))); });
    on('[data-evpr]', 'click', function (el) { previewDlg(byId(el.getAttribute('data-evpr'))); });
  }
  function yearOpts() { var ty = +(E.data ? E.data.today : String(new Date().getFullYear())).slice(0, 4); return [ty + 1, ty, ty - 1, ty - 2].map(function (y) { return '<option value="' + y + '"' + (E.year === String(y) ? ' selected' : '') + '>ปี ' + (y + 543) + '</option>'; }).join(''); }
  function photoOf(p) { try { return window.HRM && HRM.photoHtml && HRM.photos ? HRM.photoHtml(p, 'hph') : ''; } catch (e) { return ''; } }
  function byId(id) { return E.data.people.filter(function (p) { return p.id === id; })[0]; }
  function rowHtml(p) {
    var sc = score(p, p.ev), t = sc.ten, ph = photoOf(p);
    var st = sc.total !== '' ? '<span class="evst ok" style="--g:' + GCOL[sc.grade] + '">✓ ' + sc.total + ' คะแนน · เกรด ' + sc.grade + '</span>'
      : '<span class="evst wait">⏳ ยังไม่ครบ' + (p.ev ? ' (' + [sc.cnt2 < 6 ? 'ส่วนที่ 2' : '', sc.p3 === '' ? 'ส่วนที่ 3' : ''].filter(Boolean).join(' / ') + ')' : '') + '</span>';
    return '<div class="evrow">' + ph + '<div class="evm"><b>' + esc(p.fullName) + (p.nickname ? ' <small>(' + esc(p.nickname) + ')</small>' : '') + '</b>'
      + '<small>' + esc([p.position, p.group].filter(Boolean).join(' · ') || '-') + ' · อายุงาน ' + (t ? t.y + ' ปี ' + t.m + ' เดือน' : '-') + '</small>'
      + '<small>ส่วนที่ 1: <b>' + sc.p1 + '/20</b> (ป่วย+กิจ ' + n2(sc.sp) + ' วัน · ขาด ' + n2(sc.ab) + ' วัน · สาย ' + sc.lt + ' ครั้ง)</small></div>'
      + '<div class="evr">' + st + '<span class="evbtns"><button class="btn btn-sm btn-primary" data-eved="' + esc(p.id) + '">' + (p.ev ? 'แก้คะแนน' : 'กรอกคะแนน') + '</button>'
      + '<button class="btn btn-sm btn-line" data-evpr="' + esc(p.id) + '">' + icon('print', 15) + ' พิมพ์</button></span></div></div>';
  }

  // ==================== กรอกคะแนน ====================
  function editDlg(p, draft) {
    if (!p) return;
    var ev = Object.assign({}, draft || p.ev || {}), d = E.data, dirty = !!draft;
    var inp = function (k, ph, w) { return '<input type="number" inputmode="decimal" min="0" step="any" class="evin" data-ov="' + k + '" value="' + (ev[k] === '' || ev[k] == null ? '' : ev[k]) + '" placeholder="' + esc(ph) + '" aria-label="แก้ตัวเลข"' + (w ? ' style="width:' + w + '"' : '') + '>'; };
    var q = p.quota, s = p.stat;
    var lrow = function (lab, k, quota, unit, note) { return '<tr><td>' + lab + '</td><td class="c">' + (quota === '' || quota == null ? '-' : n2(quota)) + '</td><td class="c">' + n2(s[k]) + ' ' + unit + '</td><td class="c">' + inp(k, n2(s[k])) + '</td><td class="evnote">' + note + '</td></tr>'; };
    var body = '<div class="evdlg">'
      + '<div class="evsec"><h4>ส่วนที่ 1: สถิติวันลาและการมาปฏิบัติงาน <small>(20 คะแนน · คำนวณอัตโนมัติ)</small></h4>'
      + '<div class="evtw"><table class="evt"><thead><tr><th>ประเภท</th><th>สิทธิ์ (วัน)</th><th>จากระบบ</th><th>แก้เป็น<br><small>(ว่าง = ใช้ค่าจากระบบ)</small></th><th>หมายเหตุ</th></tr></thead><tbody>'
      + lrow('ลาป่วย', 'sick', q.sick, 'วัน', 'นับรวมกับลากิจ') + lrow('ลากิจ', 'personal', q.personal, 'วัน', '')
      + lrow('ลาพักร้อน', 'vacation', q.vacation, 'วัน', 'ไม่นำมาหักคะแนน') + lrow('ขาดงาน', 'absent', '', 'วัน', '')
      + lrow('มาสาย', 'late', '', 'ครั้ง', (s.lateMin ? 'รวม ' + s.lateMin + ' นาที' : '') + (p.fileLate ? (s.lateMin ? ' · ' : '') + 'ไฟล์สรุปการลา (ก่อนใช้ระบบ) มาสายรวม ' + n2(p.fileLate) + ' ชม. — ไม่มีจำนวนครั้ง' : ''))
      + '</tbody></table></div><div class="evsum" id="evP1"></div></div>'
      + '<div class="evsec"><h4>ส่วนที่ 2: การประเมินผลการปฏิบัติงาน <small>(60 คะแนน · เลือก 1–5 ทุกข้อ)</small></h4>'
      + '<p class="evhint">5 ดีเยี่ยม · 4 ดีมาก · 3 ดี · 2 ควรปรับปรุง · 1 ต้องปรับปรุงเร่งด่วน — คะแนนสุทธิ = คะแนน × 2 (เต็มข้อละ 10)</p>'
      + ITEMS.map(function (it, i) {
        var k = 's' + (i + 1);
        return '<div class="evitem"><div class="evih"><b>' + (i + 1) + '. ' + esc(it[0]) + '</b><small>' + esc(it[1]) + '</small></div>'
          + '<div class="evseg" role="radiogroup" aria-label="' + esc(it[0]) + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="evsb' + (Number(ev[k]) === n ? ' on' : '') + '" data-sk="' + k + '" data-sv="' + n + '" role="radio" aria-checked="' + (Number(ev[k]) === n) + '">' + n + '</button>'; }).join('') + '</div>'
          + '<input type="text" class="evcm" data-cm="c' + (i + 1) + '" value="' + esc(ev['c' + (i + 1)] || '') + '" placeholder="ความคิดเห็นผู้ประเมิน (ไม่บังคับ)" maxlength="300"></div>';
      }).join('') + '<div class="evsum" id="evP2"></div></div>'
      + '<div class="evsec"><h4>ส่วนที่ 3: อายุงานและความต่อเนื่อง <small>(20 คะแนน)</small></h4><div id="evP3"></div></div>'
      + '<div class="evsec"><h4>ส่วนที่ 4: สรุปผลและข้อเสนอแนะ</h4><div class="evtot" id="evTot"></div>'
      + '<div class="pf full"><label for="evStrong">จุดเด่นของผู้รับการประเมิน</label><textarea id="evStrong" rows="2" maxlength="600">' + esc(ev.strong || '') + '</textarea></div>'
      + '<div class="pf full"><label for="evImp">สิ่งที่ควรพัฒนา / แผนการอบรม</label><textarea id="evImp" rows="2" maxlength="600">' + esc(ev.improve || '') + '</textarea></div></div></div>';
    openModal({
      wide: true, color: color(), icon: 'check', title: 'แบบประเมินผลงาน ปี ' + (+d.year + 543), sub: p.fullName + (p.nickname ? ' (' + p.nickname + ')' : '') + ' · ' + [p.position, p.group].filter(Boolean).join(' · '),
      body: body, ok: 'บันทึกคะแนน', sticky: true,
      foot: '<div class="pfoot"><button type="button" class="btn btn-sm btn-line" id="evSavePr">' + icon('print', 15) + ' บันทึกแล้วพิมพ์</button></div>',
      onCancel: function () {   // แก้แล้วยังไม่บันทึก → ถามก่อนทิ้ง (กลับไปแก้ต่อได้ ค่าเดิมยังอยู่)
        if (!dirty) return;
        var keep = Object.assign({}, ev);
        ask({ title: 'ปิดโดยไม่บันทึกคะแนน?', text: 'คะแนนที่แก้ไว้จะไม่ถูกเก็บ', ok: 'ปิด ไม่บันทึก', cancel: 'กลับไปแก้ต่อ', tone: 'danger' }).then(function (ok) { if (!ok) editDlg(p, keep); });
      },
      onOpen: function () {
        var box = $('mBody');
        var paint = function () {
          var sc = score(p, ev);
          $('evP1').innerHTML = 'ป่วย + กิจ <b>' + n2(sc.sp) + '</b> วัน · ขาดงาน <b>' + n2(sc.ab) + '</b> วัน · มาสาย <b>' + sc.lt + '</b> ครั้ง → <b class="evbig">' + sc.p1 + ' / 20</b> คะแนน';
          $('evP2').innerHTML = sc.cnt2 === 6 ? 'รวม ' + sc.sum2 + ' / 30 → <b class="evbig">' + sc.p2 + ' / 60</b> คะแนน' : '<span class="everr">ให้คะแนนแล้ว ' + sc.cnt2 + ' / 6 ข้อ</span>';
          var t = sc.ten;
          $('evP3').innerHTML = '<p class="evhint">อายุงาน ณ ' + esc(thLong(d.evalDate)) + ': <b>' + (t ? t.y + ' ปี ' + t.m + ' เดือน' : 'ไม่มีวันเริ่มงานในทะเบียน') + '</b>' + (t ? ' (เริ่มงาน ' + esc(thLong(p.startDate)) + ')' : '') + '</p>'
            + (sc.row < 0 ? '<p class="everr">ใส่วันที่เริ่มงานในทะเบียนพนักงานก่อน จึงจะให้คะแนนส่วนนี้ได้</p>'
              : '<div class="evtw"><table class="evt"><thead><tr><th>ช่วงอายุงาน</th><th>เกณฑ์พิจารณา</th><th>เต็ม</th><th>คะแนนที่ได้</th></tr></thead><tbody>' + TENS.map(function (r, i) {
                return '<tr' + (i === sc.row ? ' class="evon"' : '') + '><td>' + (i === sc.row ? '✔ ' : '') + r[0] + '</td><td>' + r[1] + '</td><td class="c">' + r[2] + '</td><td class="c">'
                  + (i === sc.row ? '<input type="number" inputmode="numeric" min="0" max="' + r[2] + '" step="1" class="evin" id="evP3in" value="' + (ev.p3 === '' || ev.p3 == null ? '' : ev.p3) + '" placeholder="0–' + r[2] + '" aria-label="คะแนนส่วนที่ 3">' : '-') + '</td></tr>';
              }).join('') + '</tbody></table></div>');
          var pi = $('evP3in'); if (pi) pi.addEventListener('input', function () { ev.p3 = num(this.value); dirty = true; tot(); });
          tot();
        };
        var tot = function () {
          var sc = score(p, ev), a = $('evP3in');
          if (a) a.classList.toggle('bad', ev.p3 !== '' && ev.p3 != null && (ev.p3 < 0 || ev.p3 > sc.max3));
          $('evTot').innerHTML = '<span>ส่วนที่ 1 <b>' + sc.p1 + '</b></span><span>ส่วนที่ 2 <b>' + (sc.p2 === '' ? '–' : sc.p2) + '</b></span><span>ส่วนที่ 3 <b>' + (sc.p3 === '' ? '–' : sc.p3) + '</b></span>'
            + (sc.total === '' ? '<span class="everr">กรอกส่วนที่ 2 ครบ 6 ข้อ และส่วนที่ 3 แล้วจะได้คะแนนรวม / เกรด</span>'
              : '<span class="evgrade" style="--g:' + GCOL[sc.grade] + '">รวม <b>' + sc.total + '</b> / 100 · ' + GRADES[sc.grade] + '</span>');
        };
        on('[data-ov]', 'input', function (el) { ev[el.getAttribute('data-ov')] = num(el.value); dirty = true; paint(); }, box);
        on('[data-sk]', 'click', function (el) {
          var k = el.getAttribute('data-sk'), n = +el.getAttribute('data-sv');
          ev[k] = Number(ev[k]) === n ? '' : n; dirty = true;
          Array.prototype.forEach.call(box.querySelectorAll('[data-sk="' + k + '"]'), function (b) { var o = Number(ev[k]) === +b.getAttribute('data-sv'); b.classList.toggle('on', o); b.setAttribute('aria-checked', o); });
          var sc = score(p, ev);
          $('evP2').innerHTML = sc.cnt2 === 6 ? 'รวม ' + sc.sum2 + ' / 30 → <b class="evbig">' + sc.p2 + ' / 60</b> คะแนน' : '<span class="everr">ให้คะแนนแล้ว ' + sc.cnt2 + ' / 6 ข้อ</span>';
          tot();
        }, box);
        on('[data-cm]', 'input', function (el) { ev[el.getAttribute('data-cm')] = el.value; dirty = true; }, box);
        $('evStrong').addEventListener('input', function () { ev.strong = this.value; dirty = true; });
        $('evImp').addEventListener('input', function () { ev.improve = this.value; dirty = true; });
        paint();
        setTimeout(function () { var a = document.activeElement; if (a && box.contains(a)) a.blur(); }, 60);   // ไม่ให้แป้นพิมพ์มือถือเด้งขึ้นทันที
        $('evSavePr').addEventListener('click', function () { E.afterPrint = p.id; $('mOk').click(); });
      },
      check: function () {
        var sc = score(p, ev);
        if (ev.p3 !== '' && ev.p3 != null && (Number(ev.p3) < 0 || Number(ev.p3) > sc.max3)) { E.afterPrint = ''; return 'คะแนนส่วนที่ 3 ต้องอยู่ระหว่าง 0 – ' + sc.max3 + ' (ตามช่วงอายุงาน)'; }
        var bad = ['sick', 'personal', 'vacation', 'absent', 'late'].filter(function (k) { return ev[k] !== '' && ev[k] != null && (ev[k] < 0 || ev[k] > 366); });
        if (bad.length) { E.afterPrint = ''; return 'ตัวเลขวันลา / มาสายต้องอยู่ระหว่าง 0 – 366'; }
        return '';
      },
      submit: function () {
        var rec = Object.assign({}, ev, { stat: p.stat }); delete rec.id; delete rec.updatedAt;
        return call('hrEvalSave', state.token, E.data.year, p.id, rec).then(function (r) {
          if (!r.ok) { E.afterPrint = ''; return r.error; }
          var x = {}; ['sick', 'personal', 'vacation', 'absent', 'late', 's1', 's2', 's3', 's4', 's5', 's6', 'p3'].forEach(function (k) { x[k] = num(ev[k]); });
          ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'strong', 'improve'].forEach(function (k) { x[k] = String(ev[k] || ''); });
          x.id = r.id; p.ev = x; dirty = false;
          closeModal(); draw();
          toast('บันทึกแล้ว' + (r.total !== '' ? ' · ' + r.total + ' คะแนน เกรด ' + r.grade : ''));
          if (E.afterPrint === p.id) { E.afterPrint = ''; previewDlg(p); }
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
      + '<tr>' + c('ผู้ประเมิน:', 'lb', ' colspan="2"') + c(esc(p.fullName), 'in', ' colspan="2"') + c('ตำแหน่งผู้ประเมิน:', 'lb') + c(esc(p.position || ''), 'in', ' colspan="2"') + '</tr>' + gap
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
        var s = Number(ev['s' + (i + 1)]) || '';
        return '<tr class="' + (i % 2 ? 'alt' : '') + '">' + c(i + 1, 'c') + c(esc(it[0]), 'b') + c(esc(it[1]), 'sm') + c(10, 'c') + c(s, 'c in b') + c(s ? s * 2 : '', 'c') + c(esc(ev['c' + (i + 1)] || ''), 'sm in') + '</tr>';
      }).join('')
      + '<tr class="evsum2">' + c('คะแนนรวมส่วนที่ 2: การประเมินผลการปฏิบัติงาน (เต็ม 60 คะแนน)', 'r b', ' colspan="3"') + c(60, 'c b') + c(sc.cnt2 === 6 ? sc.sum2 : '', 'c b') + c(sc.p2, 'c b big') + c('สูตรคำนวณ: (คะแนนรวม ÷ 30) × 60', 'xs') + '</tr>' + gap
      + sect('ส่วนที่ 3: เกณฑ์พิจารณาด้านอายุงานและความต่อเนื่อง (น้ำหนัก 20 คะแนน)')
      + '<tr class="evth">' + ['ระดับ', 'ช่วงอายุงาน', 'เกณฑ์การพิจารณาความเชี่ยวชาญและการมีส่วนร่วม', 'คะแนนเต็มตามเกณฑ์', 'คะแนนประเมินที่ได้', 'สถานะสิทธิ์ตามอายุงาน', 'หมายเหตุ'].map(function (h) { return '<td>' + h + '</td>'; }).join('') + '</tr>'
      + TENS.map(function (r, i) {
        var me = i === sc.row;
        return '<tr class="' + (i % 2 ? 'alt' : '') + '">' + c(i + 1, 'c') + c(r[0], 'c b') + c(r[1], 'sm') + c(r[2], 'c') + c(me ? sc.p3 : '', 'c in b') + c(me ? '✔ ตรงเกณฑ์อายุงาน' : '-', 'c b' + (me ? ' ok' : '')) + c(r[3], 'sm') + '</tr>';
      }).join('')
      + '<tr class="evsum2">' + c('คะแนนรวมส่วนที่ 3: ด้านอายุงานและความต่อเนื่อง (เต็ม 20 คะแนน)', 'r b', ' colspan="5"') + c(sc.p3, 'c b big') + c('ระบุคะแนนเฉพาะแถวที่ตรงกับอายุงานจริง', 'xs') + '</tr>' + gap
      + sect('ส่วนที่ 4: สรุปผลการประเมินและข้อเสนอแนะ', true)
      + '<tr class="evfin">' + c('คะแนนรวมทั้งหมด (ส่วนที่ 1 + ส่วนที่ 2 + ส่วนที่ 3)', 'r b', ' colspan="3"') + c(sc.total, 'c b huge') + c('เกรดที่ได้:', 'r b') + c(sc.grade ? GRADES[sc.grade] : '', 'c b gr', ' colspan="2"') + '</tr>'
      + '<tr>' + c('จุดเด่นของผู้รับการประเมิน:', 'lb', ' colspan="2"') + c(esc(ev.strong || ''), 'in tall', ' colspan="5"') + '</tr>'
      + '<tr>' + c('สิ่งที่ควรพัฒนา / แผนการอบรม:', 'lb', ' colspan="2"') + c(esc(ev.improve || ''), 'in tall', ' colspan="5"') + '</tr>'
      + '</tbody></table>'
      + '<div class="evsig">' + [['ผู้รับการประเมิน', p.fullName], ['ผู้ประเมิน', p.fullName], ['ผู้อนุมัติ / HR', d.approver]].map(function (s) {
        return '<div><span>ลงชื่อ ....................................... ' + s[0] + '</span><span>( ' + (s[1] ? esc(cleanName(s[1])) : '..................................................') + ' )</span><small>วันที่ ' + sigDate + '</small></div>';
      }).join('') + '</div></div>';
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
      body: (sc.total === '' ? '<div class="evwarn">⏳ ยังกรอกคะแนนไม่ครบ — ช่องที่ว่างจะพิมพ์เว้นไว้ให้เขียนด้วยมือ</div>' : '') + '<div class="evprev">' + formHtml(p) + '</div>',
      ok: 'พิมพ์ / บันทึก PDF', cancel: 'ปิด',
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
      'ส่วนที่ 1 (20)'].concat(ITEMS.map(function (it, i) { return 'ข้อ ' + (i + 1) + ' (1-5)'; })).concat(['ส่วนที่ 2 (60)', 'ส่วนที่ 3 (20)', 'คะแนนรวม (100)', 'เกรด', 'จุดเด่น', 'สิ่งที่ควรพัฒนา'])];
    E.data.people.forEach(function (p, i) {
      var ev = p.ev || {}, sc = score(p, ev), t = sc.ten;
      rows.push([i + 1, p.fullName, p.nickname || '', p.code || '', p.position || '', p.group || '', thLong(p.startDate), t ? t.y + ' ปี ' + t.m + ' เดือน' : '',
        val(p, ev, 'sick'), val(p, ev, 'personal'), val(p, ev, 'vacation'), val(p, ev, 'absent'), val(p, ev, 'late'), sc.p1]
        .concat([1, 2, 3, 4, 5, 6].map(function (k) { return num(ev['s' + k]); })).concat([sc.p2, sc.p3, sc.total, sc.grade ? GRADES[sc.grade] : '', ev.strong || '', ev.improve || '']));
    });
    return { sheets: [{ name: 'ประเมินผลงาน ' + (+E.data.year + 543), rows: rows }] };
  };
  E.redraw = function () { if (E.data && $('evList') && state.page === 'h_eval') draw(); };
  E.reset = function () { E.data = null; E.year = ''; E.q = { f: 'all', s: '' }; };

  var css = document.createElement('style');
  css.textContent = [
    '.evinfo{display:grid;gap:4px;font-size:14px}.evinfo .muted{font-size:13px}.everr{color:#b45309;font-weight:600}',
    '.evtools{flex-wrap:wrap;gap:8px;align-items:center}.evtools input[type=search]{flex:1 1 220px;min-width:0;min-height:42px;border:1px solid #cbd5e1;border-radius:10px;padding:6px 12px;font-size:14px}.evtools select{min-height:42px}.evchips{display:flex;gap:6px;flex-wrap:wrap}',
    '.evlist{display:grid;gap:8px}@media (min-width:1000px){.evlist{grid-template-columns:1fr 1fr}}',
    '.evrow{display:flex;gap:10px;align-items:center;background:#fff;border:1px solid var(--line,#e5e7eb);border-radius:14px;padding:10px 12px}',
    '.evrow .hph{width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none;display:flex;align-items:center;justify-content:center;background:#eef2ff;color:#3730a3;font-weight:700}',
    '.evm{flex:1;min-width:0;display:grid;gap:2px}.evm b{font-size:15px}.evm small{color:#475569;font-size:13px}.evr{display:grid;gap:6px;justify-items:end;flex:none}.evbtns{display:flex;gap:6px}',
    '.evst{font-size:13px;font-weight:700;border-radius:999px;padding:3px 10px;white-space:nowrap}.evst.ok{background:color-mix(in srgb,var(--g) 14%,#fff);color:var(--g)}.evst.wait{background:#fff7ed;color:#c2410c}',
    '@media (max-width:640px){.evrow{flex-wrap:wrap}.evr{width:100%;justify-items:stretch}.evbtns .btn{flex:1;min-height:44px}.evst{justify-self:start}}',
    '.evdlg{display:grid;gap:14px}.evsec{border:1px solid #e2e8f0;border-radius:12px;padding:12px}.evsec h4{margin:0 0 8px;color:#1e3a5f}.evsec h4 small{color:#64748b;font-weight:400}',
    '.evtw{overflow-x:auto}.evt{width:100%;border-collapse:collapse;font-size:14px}.evt th,.evt td{border:1px solid #e2e8f0;padding:6px;text-align:left}.evt th{background:#ebf3fa;color:#1e3a5f;font-size:13px}.evt td.c{text-align:center}.evt .evnote{font-size:12.5px;color:#64748b}',
    '.evt tr.evon{background:#f0fdf4}.evin{width:90px;min-height:40px;text-align:center}.evin.bad{border-color:#dc2626;background:#fef2f2}',
    '.evsum{margin-top:8px;font-size:14px}.evbig{font-size:17px;color:#1e3a5f}.evhint{font-size:13px;color:#475569;margin:0 0 8px}',
    '.evitem{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;padding:8px 0;border-top:1px dashed #e2e8f0}.evih{display:grid}.evih small{color:#64748b;font-size:12.5px}',
    '.evseg{display:flex;gap:4px}.evsb{width:44px;height:44px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;font-weight:700;font-size:16px;cursor:pointer;color:#1e293b}.evsb.on{background:var(--c);border-color:var(--c);color:#fff}',
    '.evcm{grid-column:1 / -1;min-height:40px}@media (max-width:640px){.evitem{grid-template-columns:1fr}.evseg{justify-content:space-between}.evsb{flex:1}}',
    '.evtot{display:flex;gap:8px 14px;flex-wrap:wrap;align-items:center;margin-bottom:10px;font-size:14px}.evgrade{background:color-mix(in srgb,var(--g) 14%,#fff);color:var(--g);border-radius:10px;padding:6px 12px;font-weight:700;font-size:15px}',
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
    '#evPrt{position:absolute;left:-10000px;top:0;visibility:hidden}#evPrt .evpg{width:733px;padding:0}',
    '@media print{body.evprint>*:not(#evPrt){display:none!important}body.evprint #evPrt{display:block!important;position:static;visibility:visible}#evPrt .evpg{width:733px;padding:0;margin:0;break-after:page;page-break-after:always;box-shadow:none}#evPrt .evpg:last-child{break-after:auto;page-break-after:auto}#evPrt .evf tr{break-inside:avoid}}'
  ].join('\n');
  document.head.appendChild(css);
})();
