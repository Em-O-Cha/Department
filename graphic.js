// ==================== ฝ่าย Graphic Design (GD) — ระบบงานออกแบบ (ผู้ใช้ขอ 1/12/69) ====================
// หน้าเว็บของโมดูล "graphic" — index.html เรียก GDM.menus() / GDM.render(page) · API ใน Gd.gs (repo apps-script/departments)
// 1) งานออกแบบฉลาก & สินค้า: รับ Brief (ชื่องาน · แบรนด์ · กลุ่มลูกค้า · ข้อมูลฉลาก/สินค้า · ความเร่งด่วน · วันที่รับงาน · กำหนดเสร็จ)
//    → ไฟล์ Artwork (PNG / JPG) → วันที่เสร็จจริง · เอกสารลูกค้าเซ็น Approve (รูป / PDF) · วันที่ส่งโรงพิมพ์
// 2) งาน Artwork โฆษณา: ชื่องาน · แบรนด์ · แพลตฟอร์ม · วันที่รับงาน · กำหนดเสร็จ · วันที่เสร็จจริง · ไฟล์งาน
// สถานะ 6 แบบใช้ร่วมกัน · Dashboard คิดในหน้าเว็บจากข้อมูลที่โหลดมา (ไม่อยู่ในการ์ดผู้บริหาร)
(function () {
  var H = window.GDM = { data: null, loading: null, q: {} };
  Object.assign(ICONS, {
    brush: '<path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
    mega: '<path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><path d="M7 7h.01"/>'
  });
  var MENUS = [
    { id: 'gd_dash', label: 'Dashboard งานออกแบบ', ic: 'chart' },
    { section: 'งานออกแบบ', tone: 'main' },
    { group: 'ฉลาก & สินค้า', color: '#2563EB' },
    { id: 'gd_label', label: 'งานออกแบบฉลาก & สินค้า', ic: 'tag' },
    { group: 'โฆษณา', color: '#7C3AED' },
    { id: 'gd_ad', label: 'งาน Artwork โฆษณา', ic: 'mega' },
    { section: 'รายงาน & ตั้งค่า', tone: 'sys' },
    { id: 'gd_set', label: 'แบรนด์ / ลูกค้า / แพลตฟอร์ม / รายชื่อ', ic: 'gear' },
    { id: 'gd_log', label: 'ประวัติการแก้ไข', ic: 'clock' }
  ];
  var KIND = { label: 'ฉลาก & สินค้า', ad: 'Artwork โฆษณา' };
  var ST = { wait: 'รอการออกแบบ', doing: 'กำลังออกแบบ', approve: 'รอลูกค้าเซ็น Approve กลับ', done: 'ออกแบบเรียบร้อย', hold: 'พักงานออกแบบ', cancel: 'ยกเลิกออกแบบ' };
  var STK = ['wait', 'doing', 'approve', 'done', 'hold', 'cancel'];
  var STC = { wait: '#64748b', doing: '#2563eb', approve: '#d97706', done: '#16a34a', hold: '#7c3aed', cancel: '#94a3b8' };
  var STI = { wait: '⏳', doing: '✏️', approve: '✍️', done: '✓', hold: '⏸', cancel: '✕' };
  var URG = { low: 'ไม่เร่ง', normal: 'ปกติ', high: 'ด่วน', urgent: 'ด่วนมาก' }, URGC = { low: '#0277bd', normal: '#15803d', high: '#ea580c', urgent: '#dc2626' };   // ไม่เร่ง = ฟ้า · ปกติ = เขียว (ผู้ใช้ขอ 1/12/69) · เฉดเข้มพอให้ตัวหนังสือขาวอ่านชัด
  var MAX_MB = 20, MAXN = { files: 30, approve: 5, briefFiles: 10, final1: 5, final2: 5, final3: 5, final4: 5, final5: 5 }, MAX_FIN = 5;   // จำนวนไฟล์สูงสุดต่องาน ต้องตรงกับ Gd.gs (Artwork 30 ไฟล์ · ผู้ใช้ขอ 1/12/69)

  // ---------- ตัวช่วย ----------
  function pad(n) { return ('0' + n).slice(-2); }
  function dd(iso) { return iso ? (window.thDay ? window.thDay(iso) : esc(iso)) : '-'; }
  function days(a, b) { var x = a.split('-'), y = b.split('-'); return Math.round((Date.UTC(+y[0], +y[1] - 1, +y[2]) - Date.UTC(+x[0], +x[1] - 1, +x[2])) / 864e5); }
  function list(s) { return String(s || '').split(/[,\n]/).map(function (x) { return x.trim(); }).filter(String); }
  function on(sel, ev, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s.\-_()]/g, '').replace(/[ัิ-ฺ็-๎]/g, ''); }
  function S_() { return H.data.settings; }
  function upsert(a, o) { var i = a.map(function (x) { return x.id; }).indexOf(o.id); if (i >= 0) a[i] = o; else a.unshift(o); }
  function stTag(s) { return '<span class="gdst" style="--s:' + (STC[s] || '#475569') + '">' + (STI[s] || '') + ' ' + esc(ST[s] || s) + '</span>'; }
  function urgTag(u) { return u === 'high' || u === 'urgent' ? '<span class="gdst" style="--s:' + URGC[u] + '">🔥 ' + URG[u] + '</span>' : ''; }
  // ภาพประจำงาน: ไฟล์ Artwork ใบแรก หรือภาพแรกของการส่ง Final ครั้งล่าสุด (งานฉลากไม่มีช่องไฟล์ Artwork แล้ว · ผู้ใช้ขอ 1/12/69)
  function artOf(j) {
    if (j.files && j.files[0]) return j.files[0];
    var fl = j.finals || [];
    for (var i = fl.length - 1; i >= 0; i--) if (fl[i] && fl[i].files && fl[i].files[0]) return fl[i].files[0];
    return null;
  }
  function thumb(f, w) { return f && f.url ? esc(f.url) + '=w' + (w || 320) : ''; }
  function view(f) { return 'https://drive.google.com/file/d/' + encodeURIComponent(f.id) + '/view'; }
  function isImg(f) { return !f.mime || /^image\//.test(f.mime); }
  function mb(n) { return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB'; }
  function dueInfo(j, today) {
    if (!j.dueDate) return '';
    if (j.open) {
      var n = days(today, j.dueDate);
      return n < 0 ? '<b class="gdbad">เกินกำหนด ' + (-n) + ' วัน</b>' : n === 0 ? '<b class="gdwarn">ครบกำหนดวันนี้</b>' : n <= 3 ? '<b class="gdwarn">อีก ' + n + ' วัน</b>' : 'อีก ' + n + ' วัน';
    }
    if (j.status === 'done' && j.doneDate) return j.doneDate <= j.dueDate ? '<b class="gdok">ทันกำหนด</b>' : '<b class="gdbad">ช้า ' + days(j.dueDate, j.doneDate) + ' วัน</b>';
    return '';
  }
  function sortJobs(a) {
    var rank = { wait: 1, doing: 0, approve: 2, hold: 3, done: 4, cancel: 5 }, ur = { urgent: 0, high: 1, normal: 2, low: 3 };
    return a.slice().sort(function (x, y) {
      if (x.overdue !== y.overdue) return x.overdue ? -1 : 1;
      if (x.open !== y.open) return x.open ? -1 : 1;
      if (x.open) {
        if ((x.dueDate || '9') !== (y.dueDate || '9')) return (x.dueDate || '9') < (y.dueDate || '9') ? -1 : 1;
        if (ur[x.urgency] !== ur[y.urgency]) return ur[x.urgency] - ur[y.urgency];
        return rank[x.status] - rank[y.status];
      }
      return String(y.doneDate || y.updatedAt || '').localeCompare(String(x.doneDate || x.updatedAt || ''));
    });
  }
  function reload(msg) { H.data = null; return H.load().then(function () { renderNav(); if (msg) toast(msg); H.render(state.page); }); }

  // ---------- โหลด ----------
  H.load = function () {
    if (H.loading) return H.loading;
    H.loading = call('gdLoad', state.token).then(function (d) { H.data = d; H.loading = null; return d; }, function (e) { H.loading = null; throw e; });
    return H.loading;
  };
  H.reset = function () { H.data = null; H.q = {}; };
  H.menus = function () {
    var d = H.data, cnt = function (k) { return d ? d.jobs.filter(function (j) { return j.kind === k && j.overdue; }).length : 0; };
    return MENUS.map(function (m) {
      var n = m.id === 'gd_label' ? cnt('label') : m.id === 'gd_ad' ? cnt('ad') : 0;
      return n ? Object.assign({}, m, { label: m.label + ' ⚠ ' + n }) : m;
    });
  };
  H.render = function (page) {
    if (!H.data) {
      $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
      H.load().then(function () { renderNav(); if (state.page === page) H.render(page); }).catch(function (e) {
        if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
        $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>' + esc(e.message) + '</b><span>ให้ผู้ดูแลระบบตั้งลิงก์ Google Sheet / โฟลเดอร์ของฝ่าย แล้วลองใหม่</span></div></div>';
      });
      return;
    }
    ({ gd_dash: dash, gd_label: function () { listPage('label'); }, gd_ad: function () { listPage('ad'); }, gd_set: setPage, gd_log: logPage }[page] || dash)();
  };
  // Dashboard รีเฟรชเงียบ ๆ ทุก 1 นาที (index.html dashAuto)
  H.autoRefresh = function (done) {
    call.quiet = true; var p = call('gdLoad', state.token); call.quiet = false;
    p.then(function (d) {
      var changed = JSON.stringify([d.jobs, d.settings]) !== JSON.stringify([H.data.jobs, H.data.settings]);
      if (changed) { H.data = d; renderNav(); if (state.page === 'gd_dash') dash(); }
      done(changed);
    }).catch(function () { done(false); });
  };
  // ปุ่ม Excel ด้านบน: รายการงานทั้งหมดของหน้านั้น (ทุกช่อง)
  H.exportData = function (page) {
    if (!H.data || (page !== 'gd_label' && page !== 'gd_ad')) return null;
    var kind = page === 'gd_ad' ? 'ad' : 'label';
    var head = ['เลขที่งาน', 'ชื่องาน', 'แบรนด์', kind === 'ad' ? 'แพลตฟอร์ม' : 'กลุ่มลูกค้า'].concat(kind === 'label' ? ['ชื่อสินค้า', 'ขนาด / น้ำหนัก'] : [])
      .concat(['ความเร่งด่วน', 'สถานะ', 'วันที่รับงาน', 'กำหนดเสร็จ', 'วันที่เสร็จจริง'])
      .concat(['ภาพประกอบ Brief']).concat(kind === 'ad' ? ['ไฟล์ Artwork'] : []).concat(['ส่ง Artwork Final (ครั้ง)', 'ส่ง Final: วันที่ · สิ่งที่แก้ไข', 'ผู้สั่งงาน', 'ผู้ออกแบบ', 'รายละเอียด Brief', 'หมายเหตุ']);
    var rows = sortJobs(H.data.jobs.filter(function (j) { return j.kind === kind; })).map(function (j) {
      return [j.code, j.name, j.brand, (kind === 'ad' ? j.platforms : j.customers).join(', ')].concat(kind === 'label' ? [j.product, j.size] : [])
        .concat([URG[j.urgency], ST[j.status], j.recvDate, j.dueDate, j.doneDate])
        .concat([(j.briefFiles || []).length]).concat(kind === 'ad' ? [j.files.length] : []).concat([(j.finals || []).length,
          (j.finals || []).map(function (f, i) { return 'ครั้งที่ ' + (i + 1) + ' ' + (window.thDay ? window.thDay(f.date) : f.date) + (f.note ? ': ' + f.note : '') + (f.files && f.files.length ? ' (' + f.files.length + ' ภาพ)' : ''); }).join('\n'),
          j.requester, j.designer, j.brief, j.note]);
    });
    if (kind === 'ad') {   // งานโฆษณาไม่มีการส่ง Artwork Final (ผู้ใช้ 1/12/69) → ตัด 2 คอลัมน์นี้ออก
      var fi = head.indexOf('ส่ง Artwork Final (ครั้ง)');
      if (fi >= 0) { head.splice(fi, 2); rows.forEach(function (r) { r.splice(fi, 2); }); }
    }
    return { sheets: [{ name: KIND[kind], rows: [head].concat(rows) }] };
  };

  // ==================== Dashboard ====================
  function dash() {
    var d = H.data, t = d.today, q = H.q;
    // ช่วงวันที่ (ผู้ใช้ขอ 1/12/69): ค่าเริ่มต้น = ต้นเดือนนี้ → วันนี้ · "ทั้งหมด" = ไม่กรองวันที่
    if (q.dFrom == null) { q.dFrom = t.slice(0, 8) + '01'; q.dTo = t; }
    var addD = function (iso, n) { var p = iso.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2] + n); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
    var quick = [['เดือนนี้', t.slice(0, 8) + '01', t], ['3 เดือน', addD(t, -89), t], ['ปีนี้', t.slice(0, 4) + '-01-01', t], ['12 เดือน', addD(t, -364), t], ['ทั้งหมด', '', '']];
    $('main').innerHTML = '<h3>Dashboard งานออกแบบ</h3>'
      + '<div class="pbar noprint gdrange"><div class="pchips" style="margin:0">' + quick.map(function (x) { return '<button type="button" class="chip' + (q.dFrom === x[1] && q.dTo === x[2] ? ' on' : '') + '" data-dq="' + x[1] + '|' + x[2] + '">' + x[0] + '</button>'; }).join('') + '</div>'
      + '<span class="gdrin"><input type="date" id="gdFrom" value="' + esc(q.dFrom || '') + '" aria-label="ตั้งแต่วันที่"> – <input type="date" id="gdTo" value="' + esc(q.dTo || '') + '" aria-label="ถึงวันที่"></span></div>'
      + H.dashHtml(d, { from: q.dFrom, to: q.dTo, click: true });
    on('[data-job]', 'click', function (el) { var j = jobOf(el.getAttribute('data-job')); if (j) openJob(j.kind, j.id); }, $('main'));
    on('[data-job]', 'keydown', function (el, e) { if (e.key === 'Enter') el.click(); }, $('main'));
    on('[data-go]', 'click', function (el) { go(el.getAttribute('data-go')); }, $('main'));
    on('[data-gok]', 'click', function (el) { var p = el.getAttribute('data-gok').split('|'); H.q[p[0] + 'St'] = p[1]; H.q[p[0] + 'Q'] = ''; H.q[p[0] + 'B'] = ''; H.q[p[0] + 'F'] = ''; go(p[0] === 'ad' ? 'gd_ad' : 'gd_label'); }, $('main'));
    on('[data-new]', 'click', function (el) { openJob(el.getAttribute('data-new')); }, $('main'));
    on('[data-dq]', 'click', function (el) { var p = el.getAttribute('data-dq').split('|'); q.dFrom = p[0]; q.dTo = p[1]; dash(); }, $('main'));
    ['gdFrom', 'gdTo'].forEach(function (id) { $(id).addEventListener('change', function () {
      var a = $('gdFrom').value, b = $('gdTo').value;
      if (a && b && a > b) { toast('วันที่เริ่มต้องไม่หลังวันที่สิ้นสุด'); $(id).value = id === 'gdFrom' ? q.dFrom : q.dTo; return; }
      q.dFrom = a; q.dTo = b; dash();
    }); });
  }
  // ตัววาด Dashboard ใช้ร่วมกัน: หน้าฝ่าย (click = กดไปหน้ารายการ / เปิดงานได้) และหน้าผู้บริหาร (ดูอย่างเดียว · executive.js)
  // d = { today, jobs } · opt = { from, to (ว่าง = ไม่กรอง), click }
  H.dashHtml = function (d, opt) {
    opt = opt || {};
    var t = d.today, jobs = d.jobs || [], from = opt.from || '', to = opt.to || '', ck = !!opt.click;
    var inR = function (x) { return !!x && (!from || x >= from) && (!to || x <= to); };
    var rangeTxt = from || to ? (from ? dd(from) : 'เริ่มต้น') + ' – ' + (to ? dd(to) : 'ล่าสุด') : 'ทุกช่วงเวลา';
    var recvR = jobs.filter(function (j) { return inR(j.recvDate); });
    var open = jobs.filter(function (j) { return j.open; }), over = open.filter(function (j) { return j.overdue; });
    var doneM = jobs.filter(function (j) { return j.status === 'done' && inR(j.doneDate); });
    var onTime = doneM.filter(function (j) { return j.dueDate && j.doneDate <= j.dueDate; }).length, withDue = doneM.filter(function (j) { return j.dueDate; }).length;
    // ส่ง Artwork Final ในช่วงวันที่ (นับครั้ง + จำนวนงาน) แทนกล่องส่งโรงพิมพ์ / เอกสาร Approve ที่เอาออกจากงานฉลาก (ผู้ใช้ขอ 1/12/69)
    var finN = 0, finJobs = 0;
    jobs.forEach(function (j) { var n = (j.finals || []).filter(function (f) { return inR(f.date); }).length; finN += n; if (n) finJobs++; });
    var tile = function (v, label, color, sub, go2) { go2 = ck && go2; return '<' + (go2 ? 'button type="button" data-go="' + go2 + '"' : 'div') + ' class="kpi" style="--k:' + color + '"><b>' + v + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</' + (go2 ? 'button' : 'div') + '>'; };
    // กล่องตัวเลขที่พาไปหน้ารายการ: มีงานประเภทเดียว = กดทั้งกล่อง · มี 2 ประเภท = ปุ่มแยก ฉลาก / โฆษณา
    var ktile = function (arr, label, color, st, emptySub) {
      var nL = arr.filter(function (j) { return j.kind === 'label'; }).length, nA = arr.length - nL;
      var lk = function (kind, n) { return '<button type="button" class="gdkl" data-gok="' + kind + '|' + st + '">' + (kind === 'ad' ? 'โฆษณา ' : 'ฉลาก ') + n + ' ›</button>'; };
      if (!arr.length) return tile(0, label, color, emptySub);
      if (!ck) return tile(arr.length, label, color, [nL ? 'ฉลาก ' + nL : '', nA ? 'โฆษณา ' + nA : ''].filter(String).join(' · '));
      if (!nL || !nA) return '<button type="button" class="kpi" data-gok="' + (nA ? 'ad' : 'label') + '|' + st + '" style="--k:' + color + '"><b>' + arr.length + '</b><span>' + label + '</span><small>' + (nA ? 'งาน Artwork โฆษณา' : 'งานฉลาก & สินค้า') + ' · กดเพื่อดู ›</small></button>';
      return '<div class="kpi" style="--k:' + color + '"><b>' + arr.length + '</b><span>' + label + '</span><small class="gdkls">' + lk('label', nL) + lk('ad', nA) + '</small></div>';
    };
    var cnt = function (arr, fn) { var o = {}; arr.forEach(function (j) { (fn(j) || []).forEach(function (k) { if (k) o[k] = (o[k] || 0) + 1; }); }); return Object.keys(o).map(function (k) { return { name: k, n: o[k] }; }).sort(function (a, b) { return b.n - a.n; }); };
    var bars = function (arr, color) {
      var mx = Math.max.apply(null, arr.map(function (x) { return x.n; }).concat([1]));
      return arr.length ? arr.map(function (x) { return '<div class="gdbr"><span>' + esc(x.name) + '</span><i><em style="width:' + Math.max(4, x.n / mx * 100) + '%;background:' + (x.c || color) + '"></em></i><b>' + x.n + '</b></div>'; }).join('') : '<div class="muted">ยังไม่มีข้อมูล</div>';
    };
    var stBars = function (kind) { return bars(STK.map(function (s) { return { name: STI[s] + ' ' + ST[s], n: recvR.filter(function (j) { return j.kind === kind && j.status === s; }).length, c: STC[s] }; }).filter(function (x) { return x.n; })); };
    var row = function (j) {
      var f = artOf(j);
      return (ck ? '<div class="li gdli tap" data-job="' + esc(j.id) + '" role="button" tabindex="0">' : '<div class="li gdli">') + (f ? '<img class="gdth" src="' + thumb(f, 160) + '" alt="" loading="lazy">' : '<span class="gdth gdnoph">' + icon(j.kind === 'ad' ? 'mega' : 'tag', 22) + '</span>')
        + '<span><b>' + esc(j.name) + '</b><small>' + esc([j.code, KIND[j.kind], j.brand].filter(String).join(' · ')) + '</small><small>' + stTag(j.status) + ' ' + urgTag(j.urgency) + '</small></span>'
        + '<b class="gdd">' + (j.dueDate ? 'กำหนด ' + dd(j.dueDate) : 'รับ ' + dd(j.recvDate)) + '<small>' + dueInfo(j, t) + '</small></b></div>';
    };
    var follow = sortJobs(open), latest = doneM.slice().sort(function (a, b) { return String(b.doneDate).localeCompare(String(a.doneDate)); });
    // แสดง n แรก ที่เหลือกด "ดูอีก x งาน" เปิดในที่เดิม (ผู้ใช้ 1/12/69: หัวข้อบอก 10 แต่ขึ้น 8)
    var more = function (arr, n) { return arr.slice(0, n).map(row).join('') + (arr.length > n ? '<details class="gdmore"><summary>ดูอีก ' + (arr.length - n) + ' งาน</summary>' + arr.slice(n).map(row).join('') + '</details>' : ''); };
    return '<div class="gdrnote">กล่อง 2 ช่องแรก = งานตอนนี้ · ตัวเลขอื่น = ช่วง <b>' + rangeTxt + '</b></div>'
      + (!jobs.length ? (ck ? '<div class="panel empty"><div>ยังไม่มีงานออกแบบ — เริ่มที่เมนู "งานออกแบบฉลาก & สินค้า" หรือ "งาน Artwork โฆษณา"</div><div class="gdrow" style="justify-content:center;margin-top:10px"><button class="btn btn-primary btn-sm" data-new="label" style="width:auto">＋ รับ Brief งานฉลากใหม่</button><button class="btn btn-line btn-sm" data-new="ad" style="width:auto">＋ งาน Artwork โฆษณาใหม่</button></div></div>' : '<div class="panel empty"><div>ฝ่าย Graphic Design ยังไม่มีงานออกแบบในระบบ</div></div>') : '')
      + '<div class="kpis">'
      // กดกล่องแล้วไปหน้าของงานประเภทนั้นจริง + ตัวกรองตรงกับกล่อง (ผู้ใช้ 1/12/69: งานค้างเป็นโฆษณา แต่กดแล้วไปหน้าฉลาก)
      + ktile(open, 'งานที่ยังไม่เสร็จ', open.length ? '#2563eb' : '#16a34a', 'open', open.length ? '' : 'ไม่มีงานค้าง')
      + ktile(over, 'เกินกำหนด', over.length ? '#dc2626' : '#16a34a', 'over', over.length ? '' : 'ไม่มีงานเกินกำหนด')
      // กล่อง "รอลูกค้าเซ็น Approve" เอาออก (ผู้ใช้ 1/12/69: จริง ๆ ฝ่าย QA เป็นผู้ Approve ไม่ใช่ลูกค้า)
      + tile(recvR.length, 'รับงานเข้ามาในช่วงนี้', '#FF3EB5', 'ฉลาก ' + recvR.filter(function (j) { return j.kind === 'label'; }).length + ' · โฆษณา ' + recvR.filter(function (j) { return j.kind === 'ad'; }).length)
      + tile(doneM.length, 'ออกแบบเสร็จในช่วงนี้', '#16a34a', withDue ? 'ทันกำหนด ' + onTime + ' จาก ' + withDue : '')
      + tile(finN, 'ส่ง Artwork Final ในช่วงนี้ (ครั้ง)', '#be185d', finN ? finJobs + ' งาน' : 'ยังไม่มีการส่ง Final')
      + '</div><div class="pgrid">'
      + '<div class="panel pbox"><h4>' + icon('clock', 18) + ' งานที่ต้องตามต่อ (' + open.length + ')</h4>' + (follow.length ? more(follow, 8) : '<div class="gdokbox">✓ ไม่มีงานค้าง</div>') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('chart', 18) + ' สถานะงานที่รับเข้ามาในช่วงนี้ (' + recvR.length + ')</h4><div class="xsub2">ฉลาก & สินค้า</div>' + stBars('label') + '<div class="xsub2">Artwork โฆษณา</div>' + stBars('ad') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('tag', 18) + ' แยกแบรนด์ (รับงานในช่วงนี้)</h4>' + bars(cnt(recvR, function (j) { return [j.brand || 'ไม่ระบุแบรนด์']; }), '#FF3EB5') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('users', 18) + ' กลุ่มลูกค้า (งานฉลาก ในช่วงนี้)</h4>' + bars(cnt(recvR.filter(function (j) { return j.kind === 'label'; }), function (j) { return j.customers.length ? j.customers : ['ไม่ระบุ']; }), '#2563eb')
      + '<h4 style="margin-top:16px">' + icon('mega', 18) + ' แพลตฟอร์ม (งานโฆษณา ในช่วงนี้)</h4>' + bars(cnt(recvR.filter(function (j) { return j.kind === 'ad'; }), function (j) { return j.platforms; }), '#7c3aed') + '</div>'
      + (latest.length ? '<div class="panel pbox"><h4>' + icon('check', 18) + ' ออกแบบเสร็จในช่วงนี้ (' + doneM.length + ')</h4>' + more(latest, 8) + '</div>' : '')
      + '</div>';
  };
  function jobOf(id) { return H.data.jobs.filter(function (j) { return j.id === id; })[0]; }

  // ==================== รายการงาน ====================
  function listPage(kind) {
    var q = H.q, t = H.data.today, sk = kind + 'St', fk = kind + 'F';
    if (!q[sk]) q[sk] = 'open';
    var all = H.data.jobs.filter(function (j) { return j.kind === kind; });
    var groups = kind === 'ad' ? list(S_().platforms) : list(S_().customers);
    all.forEach(function (j) { (kind === 'ad' ? j.platforms : j.customers).forEach(function (g) { if (groups.indexOf(g) < 0) groups.push(g); }); });
    var brands = list(S_().brands); all.forEach(function (j) { if (j.brand && brands.indexOf(j.brand) < 0) brands.push(j.brand); });
    var match = function (j, st) { return st === 'all' ? true : st === 'open' ? j.open : st === 'over' ? j.overdue : j.status === st; };
    var chips = [['open', 'ยังไม่เสร็จ'], ['over', 'เกินกำหนด']].concat(STK.map(function (s) { return [s, STI[s] + ' ' + ST[s]]; })).concat([['all', 'ทั้งหมด']]);
    var addLbl = kind === 'ad' ? '＋ เพิ่มงาน Artwork โฆษณา' : '＋ รับ Brief งานใหม่';
    $('main').innerHTML = '<h3>' + (kind === 'ad' ? 'งาน Artwork โฆษณา' : 'งานออกแบบฉลาก & สินค้า') + '</h3>'
      + '<div class="gdtool"><button class="btn btn-primary" id="gNew" style="width:auto">' + addLbl + '</button>'
      + '<input type="search" id="gQ" class="gdsearch" placeholder="ค้นหา ชื่องาน / เลขที่ / สินค้า / แบรนด์" value="' + esc(q[kind + 'Q'] || '') + '" aria-label="ค้นหางาน">'
      + '<select id="gB" aria-label="แบรนด์"><option value="">ทุกแบรนด์</option>' + brands.map(function (b) { return '<option' + (q[kind + 'B'] === b ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select>'
      + '<select id="gG" aria-label="' + (kind === 'ad' ? 'แพลตฟอร์ม' : 'กลุ่มลูกค้า') + '"><option value="">' + (kind === 'ad' ? 'ทุกแพลตฟอร์ม' : 'ทุกกลุ่มลูกค้า') + '</option>' + groups.map(function (g) { return '<option' + (q[fk] === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select></div>'
      + '<div class="pchips gdchipbar">' + chips.map(function (c) { var n = all.filter(function (j) { return match(j, c[0]); }).length; return '<button class="chip' + (q[sk] === c[0] ? ' on' : '') + (c[0] === 'over' && n ? ' gdred' : '') + '" data-st="' + c[0] + '">' + c[1] + ' <em>' + n + '</em></button>'; }).join('') + '</div>'
      + '<div id="gList"></div>';
    var draw = function () {
      var qs = norm(q[kind + 'Q']), b = q[kind + 'B'] || '', g = q[fk] || '';
      var rows = sortJobs(all.filter(function (j) {
        if (!match(j, q[sk])) return false;
        if (b && j.brand !== b) return false;
        if (g && (kind === 'ad' ? j.platforms : j.customers).indexOf(g) < 0) return false;
        return !qs || norm([j.code, j.name, j.product, j.brand, j.size, j.designer, j.requester].join(' ')).indexOf(qs) >= 0;
      }));
      $('gList').innerHTML = rows.length ? '<div class="gdcards">' + rows.map(function (j) { return card(j, t); }).join('') + '</div>'
        : '<div class="panel empty">' + (all.length ? 'ไม่พบงานตามเงื่อนไขนี้ — ลองเปลี่ยนสถานะ / ล้างคำค้น' : 'ยังไม่มีงาน — กด "' + addLbl.replace('＋ ', '') + '" เพื่อเริ่ม') + '</div>';
      on('[data-job]', 'click', function (el) { openJob(kind, el.getAttribute('data-job')); }, $('gList'));
    };
    draw();
    $('gNew').addEventListener('click', function () { openJob(kind); });
    on('[data-st]', 'click', function (el) { q[sk] = el.getAttribute('data-st'); listPage(kind); }, $('main'));
    var tq; $('gQ').addEventListener('input', function () { clearTimeout(tq); tq = setTimeout(function () { q[kind + 'Q'] = $('gQ').value; draw(); }, 200); });
    $('gB').addEventListener('change', function () { q[kind + 'B'] = $('gB').value; draw(); });
    $('gG').addEventListener('change', function () { q[fk] = $('gG').value; draw(); });
  }
  function card(j, t) {
    var f = artOf(j), grp = j.kind === 'ad' ? j.platforms : j.customers;
    var dates = ['รับ ' + dd(j.recvDate)].concat(j.dueDate ? ['กำหนด ' + dd(j.dueDate)] : []).concat(j.doneDate ? ['เสร็จ ' + dd(j.doneDate)] : []).concat(j.printDate ? ['ส่งโรงพิมพ์ ' + dd(j.printDate)] : []);
    var due = dueInfo(j, t);
    return '<button type="button" class="gdcard' + (j.overdue ? ' over' : '') + '" data-job="' + esc(j.id) + '" style="--s:' + STC[j.status] + '">'
      + (f ? '<img class="gdcimg" src="' + thumb(f, 360) + '" alt="" loading="lazy">' : '<span class="gdcimg gdnoph">' + icon(j.kind === 'ad' ? 'mega' : 'tag', 30) + '<small>' + (j.kind === 'label' ? 'ยังไม่ได้ส่ง Final' : 'ยังไม่มี Artwork') + '</small></span>')
      + '<span class="gdci"><span class="gdch"><small class="gdcode">' + esc(j.code) + '</small>' + stTag(j.status) + '</span>'
      + '<b>' + esc(j.name) + '</b>'
      + '<small>' + esc([j.brand, j.product, j.size].filter(String).join(' · ') || 'ยังไม่ระบุแบรนด์') + '</small>'
      + (grp.length || j.urgency === 'high' || j.urgency === 'urgent' ? '<span class="gdtags">' + grp.map(function (x) { return '<em>' + esc(x) + '</em>'; }).join('') + urgTag(j.urgency) + '</span>' : '')
      + '<small class="gddates">' + dates.join(' · ') + (due ? ' · ' + due : '') + '</small>'
      + '<small class="gdmeta">' + (j.briefFiles && j.briefFiles.length ? '📎 ภาพ Brief ' + j.briefFiles.length + ' · ' : '') + (j.kind === 'label' ? (j.finals && j.finals.length ? '<b class="gdfint">🔁 ส่ง Final ' + j.finals.length + ' ครั้ง</b>' : '🔁 ยังไม่ได้ส่ง Final')
          : '🖼 Artwork ' + j.files.length + (j.finals && j.finals.length ? ' · <b class="gdfint">🔁 ส่ง Final ' + j.finals.length + ' ครั้ง</b>' : '')) + (j.designer ? ' · 👤 ' + esc(j.designer) : '') + '</small>'
      + '</span></button>';
  }

  // ==================== ฟอร์มงาน ====================
  function chipField(key, opts, sel, multi, addLabel) {
    opts = opts.slice(); sel.forEach(function (x) { if (x && opts.indexOf(x) < 0) opts.push(x); });
    return '<div class="gdchips" data-f="' + key + '" data-multi="' + (multi ? 1 : 0) + '">' + opts.map(function (o) {
      return '<button type="button" class="gdpk' + (sel.indexOf(o) >= 0 ? ' on' : '') + '" aria-pressed="' + (sel.indexOf(o) >= 0) + '" data-v="' + esc(o) + '">' + (sel.indexOf(o) >= 0 ? '✓ ' : '') + esc(o) + '</button>';
    }).join('') + '<button type="button" class="gdpk gdadd" data-add="' + key + '">' + esc(addLabel) + '</button></div>'
      + '<div class="gdaddrow hidden" data-addrow="' + key + '"><input type="text" maxlength="80" placeholder="พิมพ์ชื่อใหม่" aria-label="' + esc(addLabel) + '"><button type="button" class="btn btn-sm btn-primary" style="width:auto">เพิ่ม</button><button type="button" class="btn btn-sm btn-line" style="width:auto">ยกเลิก</button></div>';
  }
  function pickedOf(key) { return Array.prototype.map.call(document.querySelectorAll('[data-f="' + key + '"] .gdpk.on'), function (b) { return b.getAttribute('data-v'); }); }
  function bindChips(onChange, extra) {
    on('.gdchips .gdpk:not(.gdadd)', 'click', function (b) {
      var box = b.parentNode, multi = box.getAttribute('data-multi') === '1', was = b.classList.contains('on');
      if (!multi) Array.prototype.forEach.call(box.querySelectorAll('.gdpk.on'), function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); x.textContent = x.getAttribute('data-v'); });
      var now = multi ? !was : !was;
      b.classList.toggle('on', now); b.setAttribute('aria-pressed', String(now)); b.textContent = (now ? '✓ ' : '') + b.getAttribute('data-v');
      if (onChange) onChange(box.getAttribute('data-f'));
    }, $('mBody'));
    on('[data-add]', 'click', function (b) {
      var row = document.querySelector('[data-addrow="' + b.getAttribute('data-add') + '"]'); row.classList.remove('hidden'); row.querySelector('input').focus();
    }, $('mBody'));
    on('[data-addrow]', 'keydown', function (row, e) { if (e.key === 'Enter') { e.preventDefault(); row.querySelector('.btn-primary').click(); } if (e.key === 'Escape') { e.stopPropagation(); row.querySelector('.btn-line').click(); } }, $('mBody'));
    Array.prototype.forEach.call($('mBody').querySelectorAll('[data-addrow]'), function (row) {
      var key = row.getAttribute('data-addrow'), inp = row.querySelector('input');
      row.querySelector('.btn-line').addEventListener('click', function () { inp.value = ''; row.classList.add('hidden'); });
      row.querySelector('.btn-primary').addEventListener('click', function () {
        var v = inp.value.replace(/[,\n]/g, ' ').trim();
        if (!v) { inp.focus(); return; }
        var box = document.querySelector('[data-f="' + key + '"]'), ex = Array.prototype.filter.call(box.querySelectorAll('.gdpk:not(.gdadd)'), function (x) { return norm(x.getAttribute('data-v')) === norm(v); })[0];
        if (!ex) {
          ex = document.createElement('button'); ex.type = 'button'; ex.className = 'gdpk'; ex.setAttribute('data-v', v); ex.textContent = v;
          box.insertBefore(ex, box.querySelector('.gdadd'));
          ex.addEventListener('click', function () { var multi = box.getAttribute('data-multi') === '1', was = ex.classList.contains('on'); if (!multi) Array.prototype.forEach.call(box.querySelectorAll('.gdpk.on'), function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); x.textContent = x.getAttribute('data-v'); }); ex.classList.toggle('on', !was); ex.setAttribute('aria-pressed', String(!was)); ex.textContent = (!was ? '✓ ' : '') + v; if (onChange) onChange(key); });
          // จำชื่อใหม่ไว้ในตั้งค่า (ใช้ได้ทุกเครื่อง)
          var sk = Object.assign({ brand: 'brands', customers: 'customers', platforms: 'platforms' }, extra || {})[key], s = {};
          if (sk && list(S_()[sk]).map(norm).indexOf(norm(v)) < 0) {
            s[sk] = list(S_()[sk]).concat([v]).join(', ');
            call.quiet = true; var p = call('gdSaveSettings', state.token, s); call.quiet = false;
            p.then(function (r) { if (r.ok) { H.data.settings = r.settings; toast('เพิ่ม "' + v + '" ในรายการแล้ว'); } }).catch(function () {});
          }
        }
        if (!ex.classList.contains('on')) ex.click();
        inp.value = ''; row.classList.add('hidden');
      });
    });
  }
  function fileTile(f, slot, pend) {
    var img = pend ? (pend.url && /^image\//.test(pend.type) ? '<img src="' + pend.url + '" alt="">' : '<span class="gdpdf">📄 PDF</span>') : (isImg(f) ? '<img src="' + thumb(f, 240) + '" alt="" loading="lazy">' : '<span class="gdpdf">📄 PDF</span>');
    var name = pend ? pend.name : f.name;
    return '<span class="gdft' + (pend ? ' pend' : '') + '">' + (pend ? img : '<a href="' + view(f) + '" target="_blank" rel="noopener" title="เปิดไฟล์เต็ม">' + img + '</a>')
      + '<small title="' + esc(name) + '">' + esc(name) + '</small>' + (pend ? '<i class="gdnew">ยังไม่บันทึก · ' + mb(pend.size) + '</i>' : '')
      + '<button type="button" class="gdx" ' + (pend ? 'data-unpend="' + slot + '|' + pend.k + '"' : 'data-rm="' + slot + '|' + esc(f.id) + '"') + ' aria-label="ลบไฟล์ ' + esc(name) + '">✕</button></span>';
  }
  function openJob(kind, id) {
    var old = id ? jobOf(id) : null, t = H.data.today, s = S_();
    var j = old ? JSON.parse(JSON.stringify(old)) : { kind: kind, recvDate: t, dueDate: '', urgency: 'normal', status: 'wait', customers: [], platforms: [], files: [], approve: [], briefFiles: [], finals: [], brand: '' };
    j.finals = j.finals || [];
    var pend = { files: [], approve: [], briefFiles: [], final1: [], final2: [], final3: [], final4: [], final5: [] }, pk = 0, isL = kind === 'label';
    var GAL = { files: 'gGalF', approve: 'gGalA', briefFiles: 'gGalB', final1: 'gGalR1', final2: 'gGalR2', final3: 'gGalR3', final4: 'gGalR4', final5: 'gGalR5' };
    // ส่ง Artwork Final (ผู้ใช้ขอ 1/12/69): ครั้งที่ 1–5 · วันที่ + สิ่งที่แก้ไข + ภาพไม่เกิน 5 ภาพ · ช่องไฟล์ final1 … final5
    var fin = function (slot) { var m = /^final(\d)$/.exec(slot); return m ? +m[1] - 1 : -1; };
    var fget = function (o, slot) { var i = fin(slot); return i < 0 ? (o[slot] || []) : (((o.finals || [])[i] || {}).files || []); };
    var fset = function (o, slot, files) { var i = fin(slot); if (i < 0) o[slot] = files; else { o.finals = o.finals || []; if (o.finals[i]) o.finals[i].files = files; } };
    // รายชื่อผู้สั่งงาน / ผู้ออกแบบ แยกตามประเภทงาน (ผู้ใช้ขอ 1/12/69) · งานใหม่: ฉลาก = พี่เก้ / มิ้ว, โฆษณา = ผู้ออกแบบชื่อแรก (ผู้สั่งงานมีหลายคน ให้เลือกเอง)
    var PK = isL ? { req: 'reqLabel', des: 'desLabel' } : { req: 'reqAd', des: 'desAd' };
    var pre = old ? { req: j.requester || '', des: j.designer || '' } : { req: isL ? (list(s[PK.req])[0] || '') : (list(s[PK.req]).length === 1 ? list(s[PK.req])[0] : ''), des: list(s[PK.des])[0] || '' };
    var seg = function (name, obj, cur, colors) { return '<div class="gdseg" role="radiogroup">' + Object.keys(obj).map(function (k) { return '<label class="gdsg' + (cur === k ? ' on' : '') + '" style="--s:' + (colors ? colors[k] : '#475569') + '"><input type="radio" name="' + name + '" value="' + k + '"' + (cur === k ? ' checked' : '') + '>' + (name === 'gSt' ? STI[k] + ' ' : '') + esc(obj[k]) + '</label>'; }).join('') + '</div>'; };
    var gal = function (slot) { return fget(j, slot).map(function (f) { return fileTile(f, slot); }).join('') + pend[slot].map(function (p) { return fileTile(null, slot, p); }).join(''); };
    var body = '<div class="gdsec">1. ' + (isL ? 'รับ Brief งาน' : 'ข้อมูลงาน') + '</div>'
      + '<label class="gdf"><span>ชื่องาน <b class="req">*</b></span><input id="gName" maxlength="150" value="' + esc(j.name || '') + '" placeholder="' + (isL ? 'เช่น ฉลากน้ำพริกหนังไก่ 50g (7-11)' : 'เช่น โปสเตอร์โปรปีใหม่ 2570') + '"></label>'
      + '<div class="gdf"><span>แบรนด์</span>' + chipField('brand', list(s.brands), j.brand ? [j.brand] : [], false, '＋ เพิ่มแบรนด์') + '</div>'
      + (isL ? '<div class="gdf"><span>ทำให้กลุ่มลูกค้าไหน <small>(เลือกได้หลายกลุ่ม)</small></span>' + chipField('customers', list(s.customers), j.customers, true, '＋ เพิ่มกลุ่มลูกค้า') + '</div>'
        : '<div class="gdf" id="gPlatF"><span>แพลตฟอร์ม <b class="req">*</b> <small>(เลือกได้หลายช่องทาง)</small></span>' + chipField('platforms', list(s.platforms), j.platforms, true, '＋ เพิ่มแพลตฟอร์ม') + '</div>')
      + '<div class="gdf"><span>ความเร่งด่วน</span>' + seg('gUrg', URG, j.urgency, URGC) + '</div>'
      + '<div class="gd2"><label class="gdf"><span>วันที่รับงาน <b class="req">*</b></span><input type="date" id="gRecv" value="' + esc(j.recvDate || '') + '"></label>'
      + '<label class="gdf"><span>กำหนดเสร็จ' + (isL ? ' <b class="req">*</b>' : ' <small>(ถ้ามี)</small>') + '</span><input type="date" id="gDue" value="' + esc(j.dueDate || '') + '"></label></div>'
      + '<div class="gdf"><span>ผู้สั่งงาน</span>' + chipField('requester', list(s[PK.req]), pre.req ? [pre.req] : [], false, '＋ ชื่ออื่น') + '</div>'
      + (isL ? '<div class="gdsub">ข้อมูลฉลากและสินค้า</div><div class="gd2"><label class="gdf"><span>ชื่อสินค้า</span><input id="gProd" maxlength="150" value="' + esc(j.product || '') + '"></label>'
        + '<label class="gdf"><span>ขนาด / น้ำหนัก</span><input id="gSize" maxlength="80" value="' + esc(j.size || '') + '" placeholder="เช่น 50 กรัม"></label></div>' : '')
      + '<label class="gdf"><span>' + (isL ? 'ข้อมูลบนฉลาก / รายละเอียด Brief' : 'รายละเอียด Brief') + '</span><textarea id="gBrief" rows="4" maxlength="3000" placeholder="' + (isL ? 'เช่น ส่วนประกอบ · เลข อย. · บาร์โค้ด · ข้อความบังคับ · สีที่ต้องการ · ขนาดฉลาก' : 'เช่น ข้อความโปร · ขนาดภาพ · โทนสี · วันที่ลงโฆษณา') + '">' + esc(j.brief || '') + '</textarea></label>'
      + '<div class="gdf"><span>ภาพประกอบ Brief <small>(PNG / JPG · เช่น รูปสินค้า ฉลากเดิม แบบตัวอย่างที่ลูกค้าส่งมา)</small></span><div class="gdgal" id="gGalB">' + gal('briefFiles') + '</div><button type="button" class="btn btn-line btn-sm gdaddf" id="gAddB">' + icon('image', 16) + ' ＋ เพิ่มภาพประกอบ Brief</button></div>'
      + '<div class="gdsec">2. สถานะงาน</div>' + seg('gSt', ST, j.status, STC)
      + '<div class="gdf" style="margin-top:10px"><span>ผู้ออกแบบ</span>' + chipField('designer', list(s[PK.des]), pre.des ? [pre.des] : [], false, '＋ ชื่ออื่น') + '</div>'
      + '<div class="gdsec">3. ออกแบบเสร็จสิ้น</div>'
      // งานฉลาก (ผู้ใช้ขอ 1/12/69): ข้อ 3 เหลือแค่ "ส่ง Artwork Final" (ไม่มีช่องเพิ่มไฟล์ Artwork) และไม่มีข้อ 4 · ไฟล์ที่แนบไว้ก่อนหน้ายังแสดง (ลบได้) ไม่หายไป
      + (!isL ? '<div class="gdf"><span>ไฟล์ Artwork' + (isL ? ' ฉลากและสินค้า' : '') + ' <small>(PNG / JPG · สูงสุด ' + MAXN.files + ' ไฟล์ · ไม่เกิน ' + MAX_MB + ' MB ต่อไฟล์)</small></span>'
        + '<div class="gdgal" id="gGalF">' + gal('files') + '</div><button type="button" class="btn btn-line btn-sm gdaddf" id="gAddF">' + icon('image', 16) + ' ＋ เพิ่มไฟล์ Artwork</button></div>'
        : (j.files || []).length ? '<div class="gdf"><span>ไฟล์ Artwork ที่แนบไว้ก่อนหน้า</span><div class="gdgal" id="gGalF">' + gal('files') + '</div></div>' : '')
      + (isL ? '<div class="gdfin"><div class="gdfinh">🔁 ส่ง Artwork Final <small>(แก้ไขได้สูงสุด ' + MAX_FIN + ' ครั้ง · ครั้งละไม่เกิน 5 ภาพ — เก็บว่าแต่ละครั้งแก้อะไรไปบ้าง)</small></div><div id="gFins"></div></div>' : '')   // ส่ง Artwork Final เฉพาะงานฉลาก (ผู้ใช้ 1/12/69: งานโฆษณาคนละแบบ)
      + (isL && (j.approve || []).length ? '<div class="gdf"><span>เอกสาร Approve ที่แนบไว้ก่อนหน้า</span><div class="gdgal" id="gGalA">' + gal('approve') + '</div></div>' : '')
      + ('<div class="gdsec">4. หลังออกแบบเสร็จ</div>'
        + '<div class="gd2"><label class="gdf"><span>วันที่เสร็จจริง</span><input type="date" id="gDone" value="' + esc(j.doneDate || '') + '"><small class="gdhint hidden" id="gDoneHint">✓ ใส่เป็นวันนี้ให้แล้ว — แก้ได้</small></label>' + '</div>')
      + '<label class="gdf"><span>หมายเหตุ</span><textarea id="gNote" rows="2" maxlength="1000">' + esc(j.note || '') + '</textarea></label>'
      + '<div id="gWarn"></div>';
    var finSync = function () {   // เก็บค่าที่พิมพ์ในช่องของแต่ละครั้งไว้ก่อนวาดใหม่
      Array.prototype.forEach.call($('mBody').querySelectorAll('.gdfr'), function (box) {
        var i = +box.getAttribute('data-r'); if (!j.finals[i]) return;
        j.finals[i].date = box.querySelector('[data-fd]').value; j.finals[i].note = box.querySelector('[data-fn]').value;
      });
    };
    var finHtml = function () {
      var n = j.finals.length;
      return j.finals.map(function (r, i) {
        var slot = 'final' + (i + 1), last = i === n - 1;
        return '<div class="gdfr" data-r="' + i + '"><div class="gdfrh"><b>ส่ง Final ครั้งที่ ' + (i + 1) + '</b>'
          + (last ? '<button type="button" class="gdfrdel" data-frdel="' + i + '">🗑 ลบครั้งนี้</button>' : '') + '</div>'
          + '<div class="gdfrg"><label class="gdf"><span>วันที่ส่ง <b class="req">*</b></span><input type="date" data-fd value="' + esc(r.date || '') + '"></label>'
          + '<label class="gdf"><span>สิ่งที่แก้ไขในครั้งนี้</span><textarea data-fn rows="2" maxlength="1000" placeholder="' + (i ? 'เช่น แก้สีโลโก้ตามที่ลูกค้าขอ · เปลี่ยนรูปสินค้า' : 'เช่น ส่งแบบ Final ครั้งแรกให้ลูกค้า') + '">' + esc(r.note || '') + '</textarea></label></div>'
          + '<div class="gdf"><span>ภาพ <small>(PNG / JPG · ไม่เกิน 5 ภาพ)</small></span><div class="gdgal" id="' + GAL[slot] + '">' + gal(slot) + '</div>'
          + '<button type="button" class="btn btn-line btn-sm gdaddf" data-fradd="' + slot + '">' + icon('image', 16) + ' ＋ เพิ่มภาพครั้งที่ ' + (i + 1) + '</button></div></div>';
      }).join('') + (n < MAX_FIN ? '<button type="button" class="btn btn-line btn-sm gdfinadd" id="gFinAdd">＋ เพิ่มการส่ง Final ครั้งที่ ' + (n + 1) + '</button>'
        : '<div class="gdfinmax">ครบ ' + MAX_FIN + ' ครั้งแล้ว</div>');
    };
    var finDraw = function () {
      var box = $('gFins'); if (!box) return;
      box.innerHTML = finHtml();
      j.finals.forEach(function (r, i) { bindGal('final' + (i + 1)); });
      on('[data-fradd]', 'click', function (b) { addFiles(b.getAttribute('data-fradd')); }, box);
      on('[data-fd]', 'input', function (el) { el.classList.remove('gdbadin'); }, box);
      if ($('gFinAdd')) $('gFinAdd').addEventListener('click', function () {
        finSync(); j.finals.push({ date: t, note: '', files: [] }); finDraw();
        var last = box.querySelector('.gdfr:last-of-type textarea'); if (last) { last.scrollIntoView({ block: 'center', behavior: 'smooth' }); last.focus(); }
      });
      on('[data-frdel]', 'click', function (b) {
        var i = +b.getAttribute('data-frdel'), slot = 'final' + (i + 1), nSaved = ((j.finals[i] || {}).files || []).length;
        var go = function () { finSync(); pend[slot].forEach(function (x) { if (x.url) URL.revokeObjectURL(x.url); }); pend[slot] = []; j.finals.splice(i, 1); finDraw(); };
        if (!nSaved && !pend[slot].length && !(j.finals[i].note || '').trim()) return go();
        ask({ title: 'ลบการส่ง Final ครั้งที่ ' + (i + 1) + '?', text: 'วันที่ สิ่งที่แก้ไข' + (nSaved ? ' และภาพ ' + nSaved + ' ภาพ (ภาพไปอยู่ในถังขยะของ Drive เมื่อกดบันทึก)' : '') + ' ของครั้งนี้จะถูกลบ', ok: 'ลบครั้งนี้', tone: 'danger' }).then(function (yes) { if (yes) go(); });
      }, box);
      warn();
    };
    var redrawGal = function (slot) { var el = $(GAL[slot]); if (el) { el.innerHTML = gal(slot); bindGal(slot); } warn(); };
    var bindGal = function (slot) {
      var root = $(GAL[slot]); if (!root) return;
      on('[data-unpend]', 'click', function (b) { var p = b.getAttribute('data-unpend').split('|'); pend[p[0]] = pend[p[0]].filter(function (x) { if (String(x.k) === p[1] && x.url) URL.revokeObjectURL(x.url); return String(x.k) !== p[1]; }); redrawGal(p[0]); }, root);
      on('[data-rm]', 'click', function (b) {
        var p = b.getAttribute('data-rm').split('|'), f = fget(j, p[0]).filter(function (x) { return x.id === p[1]; })[0];
        ask({ title: 'ลบไฟล์นี้?', text: '"' + (f ? f.name : '') + '" จะถูกลบออกจากงานนี้และย้ายไปถังขยะใน Drive', ok: 'ลบไฟล์', tone: 'danger' }).then(function (yes) {
          if (!yes) return;
          call('gdRemoveFile', state.token, j.id, p[0], p[1]).then(function (r) {
            if (!r.ok) return toast(r.error);
            fset(j, p[0], r.files); var o = jobOf(j.id); if (o) fset(o, p[0], r.files); redrawGal(p[0]); toast('ลบไฟล์แล้ว');
          }).catch(onServerError);
        });
      }, root);
    };
    var addFiles = function (slot) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true;
      inp.accept = slot === 'approve' ? 'image/png,image/jpeg,application/pdf' : 'image/png,image/jpeg';
      inp.style.display = 'none'; document.body.appendChild(inp);
      inp.addEventListener('change', function () {
        var bad = [], over = [];
        Array.prototype.forEach.call(inp.files || [], function (f) {
          var okType = slot === 'approve' ? /^(image\/(png|jpeg)|application\/pdf)$/.test(f.type) : /^image\/(png|jpeg)$/.test(f.type);
          if (!okType) return bad.push(f.name + ' (ชนิดไฟล์ไม่รองรับ)');
          if (f.size > MAX_MB * 1048576) return bad.push(f.name + ' (ใหญ่เกิน ' + MAX_MB + ' MB)');
          if (fget(j, slot).length + pend[slot].length >= MAXN[slot]) return over.push(f.name);
          pend[slot].push({ k: ++pk, file: f, name: f.name, type: f.type, size: f.size, url: /^image\//.test(f.type) ? URL.createObjectURL(f) : '' });
        });
        document.body.removeChild(inp);
        if (bad.length) toast('ข้ามไฟล์: ' + bad.join(', '));
        if (over.length) ask({ title: 'ใส่ได้สูงสุด ' + MAXN[slot] + (fin(slot) >= 0 ? ' ภาพต่อครั้ง' : ' ไฟล์ต่องาน'), text: 'ไม่ได้เพิ่ม ' + over.length + ' ไฟล์: ' + over.slice(0, 5).join(', ') + (over.length > 5 ? ' และอีก ' + (over.length - 5) + ' ไฟล์' : '') + ' — ลบไฟล์เก่าที่ไม่ใช้ออกก่อน แล้วค่อยเพิ่มใหม่', ok: 'เข้าใจแล้ว', cancel: false, tone: 'info' });
        redrawGal(slot);
      });
      inp.click();
    };
    var stNow = function () { var r = $('mBody').querySelector('input[name="gSt"]:checked'); return r ? r.value : 'wait'; };
    var warn = function () {
      var w = [], st = stNow(), nf = (j.files || []).length + pend.files.length, na = (j.approve || []).length + pend.approve.length;
      // งานฉลาก: ไม่มีช่องไฟล์ Artwork / Approve / ส่งโรงพิมพ์แล้ว → เตือนเฉพาะเรื่องส่ง Final
      if (isL) {
        var nFin = $('mBody').querySelectorAll('.gdfr').length || (j.finals || []).length;
        if ((st === 'done' || st === 'approve') && !nFin) w.push('ยังไม่มีการส่ง Artwork Final — กด "＋ เพิ่มการส่ง Final" เพื่อเก็บว่าส่งอะไรไปให้ลูกค้า');
        $('gWarn').innerHTML = w.length ? '<div class="gdwbox">⚠ ' + w.map(esc).join('<br>⚠ ') + '<small>บันทึกได้ — เป็นการเตือนเท่านั้น</small></div>' : '';
        return;
      }
      if (st === 'done' && !nf) w.push('ยังไม่มีไฟล์ Artwork — แนบไฟล์งานที่เสร็จแล้วไว้ด้วย');
      if (isL && (st === 'done' || $('gPrint').value) && !na) w.push('ยังไม่มีเอกสารลูกค้าเซ็น Approve');
      if (isL && $('gPrint').value && st !== 'done') w.push('ใส่วันที่ส่งโรงพิมพ์แล้ว แต่สถานะยังไม่ใช่ "ออกแบบเรียบร้อย"');
      if (st === 'approve' && !nf) w.push('สถานะรอลูกค้าเซ็น Approve แต่ยังไม่มีไฟล์ Artwork ให้ลูกค้าดู');
      $('gWarn').innerHTML = w.length ? '<div class="gdwbox">⚠ ' + w.map(esc).join('<br>⚠ ') + '<small>บันทึกได้ — เป็นการเตือนเท่านั้น</small></div>' : '';
    };
    openModal({
      wide: true, color: state.dept.color, icon: isL ? 'tag' : 'mega',
      title: old ? old.code + ' · ' + KIND[kind] : (isL ? 'รับ Brief งานออกแบบฉลาก & สินค้า' : 'เพิ่มงาน Artwork โฆษณา'),
      sub: old ? 'แก้ไขล่าสุด ' + (window.thDay ? window.thDay(old.updatedAt, true) : old.updatedAt) : 'ช่องที่มี * ต้องกรอก',
      ok: 'บันทึก', body: body,
      foot: old ? '<button type="button" class="btn btn-line btn-sm gddel" id="gDel" style="width:auto">' + icon('trash', 15) + ' ลบงานนี้</button>' : '',
      onOpen: function () {
        bindChips(function () { var f = $('gPlatF'); if (f) f.classList.remove('gdneed'); }, { requester: PK.req, designer: PK.des });
        bindGal('files'); bindGal('approve'); bindGal('briefFiles'); finDraw();
        $('gAddB').addEventListener('click', function () { addFiles('briefFiles'); });
        if ($('gAddF')) $('gAddF').addEventListener('click', function () { addFiles('files'); });
        if ($('gAddA')) $('gAddA').addEventListener('click', function () { addFiles('approve'); });
        on('input[name="gSt"]', 'change', function (r) {
          Array.prototype.forEach.call(r.closest('.gdseg').querySelectorAll('.gdsg'), function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
          if (r.value === 'done' && $('gDone') && !$('gDone').value) { $('gDone').value = t; $('gDone').dispatchEvent(new Event('input')); $('gDoneHint').classList.remove('hidden'); }   // บอกใต้ช่องเลย ไม่ใช้ป้ายลอยด้านล่าง (ผู้ใช้ 1/12/69: ลอยตามเวลาเลื่อนหน้า)
          warn();
        }, $('mBody'));
        on('input[name="gUrg"]', 'change', function (r) { Array.prototype.forEach.call(r.closest('.gdseg').querySelectorAll('.gdsg'), function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); }, $('mBody'));
        if ($('gPrint')) $('gPrint').addEventListener('change', warn);
        if ($('gDone')) $('gDone').addEventListener('change', function () { $('gDoneHint').classList.add('hidden'); });
        on('#gName,#gRecv,#gDue', 'input', function (el) { el.classList.remove('gdbadin'); }, $('mBody'));
        if ($('gDel')) $('gDel').addEventListener('click', function () {
          ask({ title: 'ลบงาน ' + old.code + '?', text: '"' + old.name + '" และไฟล์ทั้งหมดในงานนี้จะถูกลบ (ไฟล์ไปอยู่ในถังขยะของ Drive)', ok: 'ลบงาน', tone: 'danger' }).then(function (yes) {
            if (!yes) return;
            call('gdDeleteJob', state.token, old.id).then(function (r) {
              if (!r.ok) return toast(r.error);
              H.data.jobs = H.data.jobs.filter(function (x) { return x.id !== old.id; }); closeModal(); renderNav(); H.render(state.page); toast('ลบงานแล้ว');
            }).catch(onServerError);
          });
        });
        warn();
      },
      check: function () {
        var miss = [];
        if (!$('gName').value.trim()) miss.push(['gName', 'ชื่องาน']);
        if (!$('gRecv').value) miss.push(['gRecv', 'วันที่รับงาน']);
        if (isL && !$('gDue').value) miss.push(['gDue', 'กำหนดเสร็จ']);
        if (!isL && !pickedOf('platforms').length) { miss.push(['gPlatF', 'แพลตฟอร์ม']); }
        miss.forEach(function (m) { var el = $(m[0]); if (el) el.classList.add(el.tagName === 'DIV' ? 'gdneed' : 'gdbadin'); });
        if (miss.length) { var f = $(miss[0][0]); if (f) { f.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (f.focus && f.tagName !== 'DIV') f.focus(); } return 'กรอกให้ครบก่อนบันทึก: ' + miss.map(function (m) { return m[1]; }).join(', '); }
        var r = $('gRecv').value, d = $('gDue').value, dn = $('gDone') ? $('gDone').value : '', pr = $('gPrint') ? $('gPrint').value : '';
        if (d && d < r) return 'กำหนดเสร็จต้องไม่ก่อนวันที่รับงาน';
        if (dn && dn < r) return 'วันที่เสร็จจริงต้องไม่ก่อนวันที่รับงาน';
        if (pr && pr < r) return 'วันที่ส่งโรงพิมพ์ต้องไม่ก่อนวันที่รับงาน';
        finSync();
        for (var fi = 0; fi < j.finals.length; fi++) {
          var fdEl = $('mBody').querySelector('.gdfr[data-r="' + fi + '"] [data-fd]'), fd = j.finals[fi].date;
          if (!fd || fd < r) { if (fdEl) { fdEl.classList.add('gdbadin'); fdEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); fdEl.focus(); }
            return 'ส่ง Artwork Final ครั้งที่ ' + (fi + 1) + (fd ? ': วันที่ต้องไม่ก่อนวันที่รับงาน' : ': ใส่วันที่ส่ง'); }
        }
        return '';
      },
      submit: function () {
        var rec = { id: j.id || '', kind: kind, name: $('gName').value, brand: pickedOf('brand')[0] || '', customers: isL ? pickedOf('customers') : [], platforms: isL ? [] : pickedOf('platforms'),
          urgency: ($('mBody').querySelector('input[name="gUrg"]:checked') || {}).value || 'normal', recvDate: $('gRecv').value, dueDate: $('gDue').value,
          requester: pickedOf('requester')[0] || '', product: $('gProd') ? $('gProd').value : '', size: $('gSize') ? $('gSize').value : '', brief: $('gBrief').value,
          status: stNow(), designer: pickedOf('designer')[0] || '', doneDate: $('gDone') ? $('gDone').value : (stNow() === 'done' ? (j.doneDate || '') : ''), printDate: $('gPrint') ? $('gPrint').value : (j.printDate || ''), note: $('gNote').value,
          finals: (finSync(), (j.finals || []).map(function (x) { return { date: x.date, note: x.note }; })) };   // งานโฆษณา: ไม่มีกล่อง Final → ส่งค่าเดิมกลับ ไม่ลบของเก่า
        return call('gdSaveJob', state.token, rec).then(function (r) {
          if (!r.ok) return r.error;
          var job = r.job; upsert(H.data.jobs, job); j.id = job.id;
          var queue = []; ['briefFiles', 'files', 'approve', 'final1', 'final2', 'final3', 'final4', 'final5'].forEach(function (sl) { pend[sl].forEach(function (p) { queue.push([sl, p]); }); });
          var fails = 0, i = 0;
          var next = function () {
            if (i >= queue.length) return Promise.resolve();
            var it = queue[i++]; $('mOk').innerHTML = '<span class="spinner"></span>กำลังอัปโหลดไฟล์ ' + i + ' / ' + queue.length;
            return readB64(it[1].file).then(function (b64) { return call('gdUploadFile', state.token, job.id, it[0], it[1].name, it[1].type, b64); })
              .then(function (u) { if (u && u.ok) { fset(job, it[0], u.files); pend[it[0]] = pend[it[0]].filter(function (x) { return x !== it[1]; }); if (it[1].url) URL.revokeObjectURL(it[1].url); } else fails++; }, function () { fails++; })
              .then(next);
          };
          return next().then(function () {
            upsert(H.data.jobs, job);
            if (fails) { j.files = job.files; j.approve = job.approve; j.briefFiles = job.briefFiles; j.finals = job.finals || []; redrawGal('files'); redrawGal('approve'); redrawGal('briefFiles'); finDraw(); $('mSub').textContent = 'บันทึกข้อมูลแล้ว · ' + job.code; return 'บันทึกข้อมูลแล้ว แต่อัปโหลดไม่สำเร็จ ' + fails + ' ไฟล์ — กดบันทึกอีกครั้งเพื่อลองใหม่'; }
            closeModal(); renderNav(); H.render(state.page);
            toast(old ? 'บันทึกแล้ว' : 'บันทึกงานแล้ว เลขที่ ' + job.code);
          });
        });
      }
    });
  }
  function readB64(file) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = function () { rej(new Error('อ่านไฟล์ไม่ได้')); }; r.readAsDataURL(file); });
  }

  // ==================== ตั้งค่า ====================
  function setPage() {
    var s = S_();
    var box = function (id, title, hint, val) { return '<label class="gdf"><span>' + title + ' <small>' + hint + '</small></span><textarea id="' + id + '" rows="4">' + esc(list(val).join('\n')) + '</textarea></label>'; };
    $('main').innerHTML = '<h3>แบรนด์ / ลูกค้า / แพลตฟอร์ม / รายชื่อ</h3><div class="panel" style="max-width:760px">'
      + '<p class="muted" style="margin-top:0">พิมพ์บรรทัดละ 1 รายการ · รายการเหล่านี้เป็นตัวเลือกในฟอร์มงาน (เพิ่มจากในฟอร์มได้เลยด้วยปุ่ม "＋ เพิ่ม…") · ลบชื่อออกจากที่นี่ งานเดิมที่ใช้ชื่อนั้นยังอยู่เหมือนเดิม</p>'
      + box('sBrands', 'แบรนด์', '', s.brands) + box('sCust', 'กลุ่มลูกค้า (งานฉลาก & สินค้า)', '', s.customers)
      + box('sPlat', 'แพลตฟอร์ม (งาน Artwork โฆษณา)', '', s.platforms) + '<div class="gd2">' + box('sReqL', 'ผู้สั่งงาน — งานฉลาก & สินค้า', '', s.reqLabel) + box('sDesL', 'ผู้ออกแบบ — งานฉลาก & สินค้า', '', s.desLabel) + '</div>'
      + '<div class="gd2">' + box('sReqA', 'ผู้สั่งงาน — งาน Artwork โฆษณา', '', s.reqAd) + box('sDesA', 'ผู้ออกแบบ — งาน Artwork โฆษณา', '', s.desAd) + '</div>'
      + '<p class="muted" style="margin:4px 0 12px">ชื่อแรกของรายการ = ชื่อที่เลือกไว้ให้ก่อนเมื่อเปิดงานใหม่</p>'
      + '<button class="btn btn-primary" id="sSave" style="width:auto">บันทึกตั้งค่า</button></div>';
    $('sSave').addEventListener('click', function () {
      var b = $('sSave'); b.disabled = true;
      call('gdSaveSettings', state.token, { brands: $('sBrands').value, customers: $('sCust').value, platforms: $('sPlat').value, reqLabel: $('sReqL').value, desLabel: $('sDesL').value, reqAd: $('sReqA').value, desAd: $('sDesA').value }).then(function (r) {
        b.disabled = false; if (!r.ok) return toast(r.error);
        H.data.settings = r.settings; toast('บันทึกตั้งค่าแล้ว'); setPage();
      }).catch(function (e) { b.disabled = false; onServerError(e); });
    });
  }

  // ==================== ประวัติ ====================
  function logPage() {
    $('main').innerHTML = '<h3>ประวัติการแก้ไข</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
    call('gdLog', state.token, 300).then(function (r) {
      if (state.page !== 'gd_log') return;
      if (!r.ok) { $('main').innerHTML = '<h3>ประวัติการแก้ไข</h3><div class="panel">' + esc(r.error) + '</div>'; return; }
      $('main').innerHTML = '<h3>ประวัติการแก้ไข</h3>' + (r.rows.length ? '<div class="panel" style="overflow-x:auto"><table class="tbl"><thead><tr><th>เวลา</th><th>การทำงาน</th><th>เลขที่ / รายละเอียด</th></tr></thead><tbody>'
        + r.rows.map(function (x) { return '<tr><td style="white-space:nowrap">' + esc(window.thDay ? window.thDay(x.time, true) : x.time) + '</td><td>' + esc(x.action || '') + '</td><td>' + esc(x.detail || '') + '</td></tr>'; }).join('')
        + '</tbody></table></div>' : '<div class="panel empty">ยังไม่มีประวัติ</div>');
    }).catch(onServerError);
  }

  // ==================== CSS ====================
  var css = document.createElement('style');
  css.textContent = [
    '.gdst{display:inline-flex;align-items:center;gap:3px;border-radius:99px;padding:2px 9px;font-size:12.5px;font-weight:700;color:var(--s);background:color-mix(in srgb,var(--s) 13%,#fff);border:1px solid color-mix(in srgb,var(--s) 35%,#fff);white-space:nowrap}',
    '.gdtool{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}.gdtool select{min-height:42px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;background:#fff;max-width:220px}',
    '.gdsearch{flex:1 1 240px;min-height:42px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;font:inherit}',
    '.gdchipbar .chip em{font-style:normal;opacity:.75;margin-left:2px}.gdchipbar .chip.gdred{border-color:#fca5a5;color:#b91c1c}.gdchipbar .chip.gdred.on{background:#dc2626;color:#fff;border-color:#dc2626}',
    '.gdcards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}',
    '.gdcard{display:flex;gap:12px;align-items:flex-start;text-align:left;background:#fff;border:1.5px solid var(--line);border-left:6px solid var(--s);border-radius:14px;padding:10px 12px;box-shadow:var(--shadow);cursor:pointer;font:inherit;color:var(--ink)}',
    '.gdcard:hover{border-color:color-mix(in srgb,var(--s) 50%,#fff)}.gdcard:focus-visible{outline:3px solid #FF3EB5;outline-offset:2px}.gdcard.over{background:#fffafa}',
    '.gdcimg{width:96px;height:96px;flex:none;border-radius:10px;object-fit:cover;background:#f1f5f9;border:1px solid #e2e8f0}',
    '.gdnoph{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#94a3b8;text-align:center}.gdnoph small{font-size:11px;line-height:1.2}',
    '.gdci{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}.gdci>b{font-size:15.5px;line-height:1.35}.gdci>small{color:var(--muted);font-size:12.5px}',
    '.gdch{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}.gdcode{font-size:12px;color:var(--muted);font-weight:700;letter-spacing:.3px}',
    '.gdtags{display:flex;flex-wrap:wrap;gap:4px}.gdtags em{font-style:normal;font-size:12px;background:#f1f5f9;color:#334155;border-radius:99px;padding:1px 8px}',
    '.gdfint{color:#9d174d}.gddates{color:#334155!important}.gdmeta{color:#475569!important}.gdbad{color:#b91c1c}.gdwarn{color:#c2410c}.gdok{color:#15803d}',
    '.gdsec{font-weight:800;font-size:15px;color:#0f172a;border-top:1px solid var(--line);padding-top:12px;margin:14px 0 8px}.gdsec:first-child{border-top:0;padding-top:0;margin-top:0}.gdsec small{font-weight:400;color:var(--muted);font-size:12.5px}',
    '.gdf{display:flex;flex-direction:column;gap:5px;margin-top:10px;min-width:0}.gdf>span{font-weight:700;font-size:14px;color:#334155}.gdf>span small{font-weight:400;color:var(--muted)}',
    '.gdf input,.gdf textarea{width:100%;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;font:inherit;font-size:16px;background:#fff;color:var(--ink);min-height:44px}.gdf textarea{resize:vertical;line-height:1.5}',
    '.gdf input:focus,.gdf textarea:focus{outline:none;border-color:#be185d;box-shadow:0 0 0 3px rgba(190,24,93,.15)}.req{color:#dc2626}',
    '.gdkls{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.gdkl{border:1.5px solid var(--line);background:#fff;border-radius:99px;min-height:36px;padding:0 12px;font:inherit;font-size:13px;font-weight:700;color:#334155;cursor:pointer}.gdkl:hover{border-color:#be185d;color:#be185d}',
    '.gdrange{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.gdrin{display:inline-flex;gap:6px;align-items:center}.gdrin input{min-height:42px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;background:#fff;max-width:165px}.gdrnote{font-size:13px;color:#475569;margin:2px 0 10px}',
    '.gdhint{color:#15803d;font-size:12.5px;font-weight:700}',
    '.gdsub{font-weight:700;font-size:13.5px;color:#334155;margin:16px 0 0}',
    '.gd2,.gd3{display:grid;gap:0 12px;align-items:start}.gd2{grid-template-columns:repeat(2,minmax(0,1fr))}.gd3{grid-template-columns:repeat(3,minmax(0,1fr))}',
    '.gdchips{display:flex;flex-wrap:wrap;gap:6px}.gdpk{min-height:40px;border:1.5px solid var(--line);border-radius:99px;background:#fff;padding:0 14px;font:inherit;font-size:14px;cursor:pointer;color:#334155}',
    '.gdpk.on{background:#be185d;border-color:#be185d;color:#fff;font-weight:700}.gdpk.gdadd{border-style:dashed;color:#be185d;background:#fff5fb}',
    '.gdaddrow{display:flex;gap:6px;margin-top:6px;align-items:center}.gdaddrow input{flex:1;min-width:0;min-height:40px}',
    '.gdseg{display:flex;flex-wrap:wrap;gap:6px}.gdsg{display:inline-flex;align-items:center;gap:4px;min-height:40px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;cursor:pointer;font-size:14px;background:#fff;color:#334155}',
    '.gdsg input{position:absolute;opacity:0;pointer-events:none}.gdsg.on{background:var(--s);border-color:var(--s);color:#fff;font-weight:700}.gdsg:focus-within{outline:2px solid var(--s);outline-offset:2px}',
    '.gdgal{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:8px}.gdft{position:relative;width:120px;display:flex;flex-direction:column;gap:3px}.gdft img,.gdpdf{width:120px;height:120px;object-fit:cover;border-radius:10px;border:1px solid #e2e8f0;display:block;background:#f8fafc}',
    '.gdpdf{display:grid;place-items:center;font-weight:700;color:#b91c1c;font-size:15px}.gdft small{font-size:11.5px;color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.gdft.pend img,.gdft.pend .gdpdf{outline:2px dashed #f59e0b;outline-offset:-2px}.gdnew{font-style:normal;font-size:11px;color:#b45309;font-weight:700}',
    '.gdx{position:absolute;top:-6px;right:-6px;width:28px;height:28px;border-radius:50%;border:1.5px solid #fecaca;background:#fff;color:#b91c1c;font-weight:800;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.15)}',
    '.gdfin{margin-top:14px;border:1px solid #f9a8d4;border-radius:14px;padding:12px;background:#fff7fb}.gdfinh{font-weight:800;color:#9d174d;margin-bottom:8px}.gdfinh small{display:block;font-weight:400;color:var(--muted);font-size:12.5px;margin-top:2px}',
    '.gdfr{background:#fff;border:1px solid var(--line);border-left:4px solid #FF3EB5;border-radius:12px;padding:10px 12px;margin-bottom:10px}.gdfrh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}.gdfrh b{color:#9d174d}',
    '.gdfrdel{border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:10px;min-height:36px;padding:0 10px;font:inherit;font-size:13px;cursor:pointer}',
    '.gdfrg{display:grid;grid-template-columns:180px minmax(0,1fr);gap:0 12px;align-items:start}@media(max-width:640px){.gdfrg{grid-template-columns:1fr}}',
    '.gdfinadd{width:auto!important;border-style:dashed!important;color:#be185d!important;border-color:#f9a8d4!important;min-height:44px}.gdfinmax{color:var(--muted);font-size:13px}',
    '.gdaddf{width:auto!important;align-self:flex-start}.gddel{color:#b91c1c!important;border-color:#fecaca!important}',
    '.gdwbox{background:#fff7ed;border:1px solid #fdba74;color:#7c2d12;border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.6;margin-top:6px}.gdwbox small{display:block;color:#9a3412;font-size:12px}',
    '.gdbadin{border-color:#dc2626!important;background:#fef2f2!important}.gdneed .gdchips{outline:2px solid #dc2626;outline-offset:4px;border-radius:12px}',
    '.gdbr{display:grid;grid-template-columns:minmax(0,1.4fr) 1fr 34px;gap:8px;align-items:center;padding:4px 0;font-size:13px}.gdbr span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gdbr i{display:block;height:10px;background:#f1f5f9;border-radius:99px;overflow:hidden}.gdbr em{display:block;height:100%;border-radius:99px}.gdbr b{text-align:right}',
    '.li.gdli{display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:10px;align-items:center}.gdth{width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid #e2e8f0;background:#f8fafc}.gdth.gdnoph{display:grid;place-items:center}',
    '.gdmore>summary{list-style:none;cursor:pointer;margin-top:8px;min-height:44px;display:flex;align-items:center;justify-content:center;border:1px dashed #f9a8d4;border-radius:12px;color:#be185d;font-weight:700;background:#fdf2f8}.gdmore>summary::-webkit-details-marker{display:none}.gdmore>summary::after{content:" ▾";margin-left:4px}.gdmore[open]>summary{order:2}.gdmore[open]>summary::after{content:" ▴";font-size:14px}.gdmore[open]{display:flex;flex-direction:column}.gdmore[open]>summary{font-size:0}.gdmore[open]>summary::before{content:"ย่อรายการ";font-size:14px}',
    '.gdd{text-align:right;font-size:13px}.gdd small{display:block;font-weight:400}.gdokbox{color:#15803d;font-weight:700;padding:6px 0}.gdrow{display:flex;gap:8px;flex-wrap:wrap}',
    '@media (max-width:760px){.gdrin{width:100%}.gdrin input{flex:1;min-width:0;max-width:none}.gd2,.gd3{grid-template-columns:minmax(0,1fr)}.gdcards{grid-template-columns:minmax(0,1fr)}.gdcimg{width:80px;height:80px}.gdtool select{flex:1 1 45%;max-width:none}.gdtool .btn{flex:1 1 100%}}'
  ].join('\n');
  document.head.appendChild(css);
})();
