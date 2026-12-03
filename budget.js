// ==================== ฝ่ายบัญชี — งบประมาณประจำปี (window.ACCBUD) · ผู้ใช้ขอ 3/12/69 ====================
// อัปโหลดไฟล์ "งบประมาณ 25xx" (Excel / PDF) = งบกำไรขาดทุนประมาณการรายเดือน: รายได้ · ต้นทุนขาย · ค่าใช้จ่ายขาย · ค่าใช้จ่ายบริหาร · ภาษี · กำไร
// หน้าเว็บอ่านไฟล์เอง → ตรวจตัวเลข → บันทึก (accBudgetSave) · Dashboard ใช้ตัววาดเดียวกันทั้งหน้าฝ่ายบัญชีและหน้าผู้บริหาร (ACCBUD.mount)
(function () {
  var B = window.ACCBUD = { data: null, q: {} };
  var XJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
  var PDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  var PDF_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  var MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var MON_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var MON_EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  // หมวดของบรรทัด (ตามหัวข้อในไฟล์) · สีเดียวกันทุกกราฟ
  var SEC = {
    income: { t: 'รายได้', c: '#16a34a' }, cogs: { t: 'ต้นทุนขาย', c: '#f97316' }, sell: { t: 'ค่าใช้จ่ายในการขาย', c: '#eab308' },
    staff: { t: 'ค่าใช้จ่ายพนักงาน', c: '#6366f1' }, office: { t: 'ค่าใช้จ่ายสำนักงาน', c: '#0ea5e9' }, admin: { t: 'ค่าใช้จ่ายในการบริหาร', c: '#6366f1' },
    tax: { t: 'ภาษีเงินได้', c: '#94a3b8' }, other: { t: 'อื่น ๆ', c: '#a855f7' }
  };
  var COST_SECS = ['cogs', 'sell', 'staff', 'office', 'admin', 'other'];

  function esc2(s) { return window.esc ? esc(s) : String(s == null ? '' : s); }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : 0; }
  function fmt(v) { return Math.round(num(v)).toLocaleString('en-US'); }
  function mb(v) { return (num(v) / 1e6).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function pct(v, base) { return base ? (num(v) / base * 100).toFixed(1) + '%' : '–'; }
  function yy(y) { return String(y).slice(-2); }
  function loadJs(url, ok) { if (ok()) return Promise.resolve(); return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = url; s.onload = res; s.onerror = function () { rej(new Error('โหลดตัวอ่านไฟล์ไม่ได้ — ตรวจอินเทอร์เน็ตแล้วลองใหม่')); }; document.head.appendChild(s); }); }

  // ==================== สรุปตัวเลขจากบรรทัดในไฟล์ ====================
  // คำนวณจากรายการ (item) เท่านั้น — ไม่พึ่งบรรทัดรวมในไฟล์ · บรรทัดรวม / กำไรในไฟล์ใช้ตรวจทานตอนนำเข้า
  function model(rows) {
    var z = function () { return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; };
    var by = {}; Object.keys(SEC).forEach(function (k) { by[k] = { m: z(), t: 0 }; });
    var items = [], fixed = { m: z(), t: 0 }, taxM = z(), taxT = 0, taxSeen = false;
    rows.forEach(function (r) {
      if (r.kind === 'tax') { taxSeen = true; r.m.forEach(function (v, i) { taxM[i] += num(v); }); taxT += num(r.total); return; }
      if (r.kind !== 'item') return;
      var s = by[r.sec] ? r.sec : 'other';
      r.m.forEach(function (v, i) { by[s].m[i] += num(v); }); by[s].t += num(r.total);
      if (s !== 'income') { items.push(r); if (r.fixed) { r.m.forEach(function (v, i) { fixed.m[i] += num(v); }); fixed.t += num(r.total); } }
    });
    if (taxSeen) { by.tax.m = taxM; by.tax.t = taxT; }
    var rev = by.income, cost = { m: z(), t: 0 };
    COST_SECS.forEach(function (k) { by[k].m.forEach(function (v, i) { cost.m[i] += v; }); cost.t += by[k].t; });
    var gross = { m: rev.m.map(function (v, i) { return v - by.cogs.m[i]; }), t: rev.t - by.cogs.t };
    var pbt = { m: rev.m.map(function (v, i) { return v - cost.m[i]; }), t: rev.t - cost.t };
    var net = { m: pbt.m.map(function (v, i) { return v - by.tax.m[i]; }), t: pbt.t - by.tax.t };
    var varT = cost.t - fixed.t, varRate = rev.t ? varT / rev.t : 0;
    return { by: by, rev: rev, cost: cost, gross: gross, pbt: pbt, net: net, fixed: fixed, varRate: varRate,
      breakeven: varRate < 1 ? fixed.t / 12 / (1 - varRate) : 0, items: items };
  }

  // ==================== Dashboard (หน้าฝ่ายบัญชี + ผู้บริหาร) ====================
  B.dashHtml = function (d, opt) {
    opt = opt || {};
    var years = (d && d.years) || [];
    if (!years.length) return '<div class="panel bdempty"><b>ยังไม่มีข้อมูลงบประมาณ</b><span>' + (opt.click ? 'นำเข้าไฟล์งบประมาณ (Excel / PDF) ที่เมนู "นำเข้างบประมาณ"' : 'ฝ่ายบัญชียังไม่ได้นำเข้าไฟล์งบประมาณ') + '</span>'
      + (opt.click ? '<div><button type="button" class="btn btn-primary bdw" data-bdgo="imp">นำเข้าไฟล์งบประมาณ</button></div>' : '') + '</div>';
    var y = opt.year && years.some(function (t) { return t.year === opt.year; }) ? opt.year : years[0].year;
    var cur = years.filter(function (t) { return t.year === y; })[0], M = model(cur.rows), rev = M.rev.t;
    var lab = MON.map(function (m) { return m + ' ' + yy(y); });
    var tile = function (v, label, color, sub) { return '<div class="kpi" style="--k:' + color + '"><b>' + v + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
    var chips = years.length > 1 ? '<div class="pchips bdyrs">' + years.map(function (t) { return '<button type="button" class="chip' + (t.year === y ? ' on' : '') + '" data-bdy="' + t.year + '">งบปี ' + t.year + '</button>'; }).join('') + '</div>' : '';
    // ข้อสังเกต
    var best = 0, worst = 0;
    M.rev.m.forEach(function (v, i) { if (v > M.rev.m[best]) best = i; });
    var mg = M.net.m.map(function (v, i) { return M.rev.m[i] ? v / M.rev.m[i] : 0; });
    mg.forEach(function (v, i) { if (v < mg[worst]) worst = i; });
    var top = M.items.slice().sort(function (a, b) { return num(b.total) - num(a.total); }).slice(0, 10);
    var lossM = M.net.m.filter(function (v) { return v < 0; }).length;
    var ins = [
      ['ok', 'ยอดขายสูงสุด ' + MON_FULL[best] + ' ' + y + ' · ' + mb(M.rev.m[best]) + ' ล้านบาท'],
      [mg[worst] < 0 ? 'bad' : 'warn', 'กำไรสุทธิต่อยอดขายต่ำสุด ' + MON_FULL[worst] + ' · ' + (mg[worst] * 100).toFixed(1) + '%' + (lossM ? ' · ขาดทุน ' + lossM + ' เดือน' : '')],
      top[0] ? ['warn', 'ค่าใช้จ่ายก้อนใหญ่สุด: ' + top[0].name + ' · ' + mb(top[0].total) + ' ล้านบาท (' + pct(top[0].total, rev) + ' ของยอดขาย)'] : null,
      M.breakeven ? ['ok', 'ยอดขายจุดคุ้มทุนประมาณ ' + mb(M.breakeven) + ' ล้านบาท/เดือน (ต้นทุนคงที่ ' + mb(M.fixed.t / 12) + ' ล้าน/เดือน · ต้นทุนผันแปร ' + (M.varRate * 100).toFixed(1) + '% ของยอดขาย)'] : null
    ].filter(Boolean);
    var bars = function (list, base) {
      var mx = Math.max.apply(null, list.map(function (r) { return num(r.total); }).concat([1]));
      return list.map(function (r) {
        var c = (SEC[r.sec] || SEC.other).c;
        return '<div class="bdbar"><span title="' + esc2(r.name) + '">' + esc2(r.name.replace(/^\d{6}\s*-\s*/, '')) + '</span><i><em style="width:' + Math.max(3, num(r.total) / mx * 100) + '%;background:' + c + '"></em></i><b>' + mb(r.total) + '<small>' + pct(r.total, base) + '</small></b></div>';
      }).join('');
    };
    var q = [0, 1, 2, 3].map(function (k) {
      var s = function (arr) { return arr[k * 3] + arr[k * 3 + 1] + arr[k * 3 + 2]; };
      return { r: s(M.rev.m), c: s(M.cost.m) + s(M.by.tax.m), n: s(M.net.m) };
    });
    var secRows = ['cogs', 'sell', 'staff', 'office', 'admin', 'other', 'tax'].filter(function (k) { return M.by[k].t; });
    return chips
      + '<div class="bdnote">งบประมาณปี ' + y + ' (ม.ค.–ธ.ค. ' + y + ') · ไฟล์ ' + esc2(cur.file || '-') + (cur.at ? ' · นำเข้าเมื่อ ' + (window.thDay ? thDay(cur.at.slice(0, 16), true) : cur.at) : '') + ' · หน่วย: ล้านบาท</div>'
      + '<div class="kpis">'
      + tile(mb(rev), 'รายได้จากการขาย (ทั้งปี)', '#16a34a', 'เฉลี่ย ' + mb(rev / 12) + ' ล้าน/เดือน')
      + tile(mb(M.by.cogs.t), 'ต้นทุนขาย', '#f97316', pct(M.by.cogs.t, rev) + ' ของยอดขาย')
      + tile(mb(M.gross.t), 'กำไรขั้นต้น', '#0d9488', pct(M.gross.t, rev) + ' ของยอดขาย')
      + tile(mb(M.cost.t - M.by.cogs.t), 'ค่าใช้จ่ายขาย + บริหาร', '#6366f1', pct(M.cost.t - M.by.cogs.t, rev) + ' ของยอดขาย')
      + tile(mb(M.pbt.t), 'กำไรก่อนภาษี', '#2563eb', pct(M.pbt.t, rev) + ' ของยอดขาย')
      + tile(mb(M.net.t), 'กำไรสุทธิ', M.net.t < 0 ? '#dc2626' : '#15803d', pct(M.net.t, rev) + ' ของยอดขาย')
      + '</div>'
      + '<div class="panel pbox"><h4>' + (window.icon ? icon('chart', 18) : '') + ' ข้อสังเกตจากงบประมาณ</h4>' + ins.map(function (x) { return '<div class="sin ' + x[0] + '">' + esc2(x[1]) + '</div>'; }).join('') + '</div>'
      + '<div class="panel pbox"><h4>' + (window.icon ? icon('chart', 18) : '') + ' รายได้ · ต้นทุนและค่าใช้จ่าย · กำไรสุทธิ รายเดือน <small class="muted">(บาท)</small></h4>'
      + (window.DCH ? DCH.area({ labels: lab, height: 220, series: [
          { name: 'รายได้จากการขาย', color: '#16a34a', values: M.rev.m },
          { name: 'ต้นทุน + ค่าใช้จ่าย + ภาษี', color: '#ef4444', values: M.cost.m.map(function (v, i) { return v + M.by.tax.m[i]; }), fill: false },
          { name: 'กำไรสุทธิ', color: '#2563eb', values: M.net.m, fill: false }], unit: ' บาท' }) : '')
      + '</div>'
      + '<div class="pgrid">'
      + '<div class="panel pbox"><h4>' + (window.icon ? icon('chart', 18) : '') + ' ยอดขาย 100 บาท ใช้ไปกับอะไร</h4>'
      + (window.DCH ? DCH.donut(secRows.map(function (k) { return { name: SEC[k].t, n: M.by[k].t, color: SEC[k].c }; }).concat(M.net.t > 0 ? [{ name: 'กำไรสุทธิ', n: M.net.t, color: '#15803d' }] : []),
          { center: pct(M.net.t, rev), sub: 'กำไรสุทธิ', fmt: function (v) { return mb(v) + ' ล้าน'; }, max: 8 }) : '') + '</div>'
      + '<div class="panel pbox"><h4>' + (window.icon ? icon('chart', 18) : '') + ' ค่าใช้จ่ายสูงสุด 10 รายการ <small class="muted">(ล้านบาท · % ของยอดขาย)</small></h4>' + bars(top, rev) + '</div>'
      + '<div class="panel pbox"><h4>' + (window.icon ? icon('chart', 18) : '') + ' สรุปรายไตรมาส <small class="muted">(ล้านบาท)</small></h4><div class="bdtw"><table class="tbl bdq"><thead><tr><th>ไตรมาส</th><th>รายได้</th><th>ต้นทุน+ค่าใช้จ่าย</th><th>กำไรสุทธิ</th><th>% กำไร</th></tr></thead><tbody>'
      + q.map(function (x, k) { return '<tr><td>Q' + (k + 1) + ' (' + MON[k * 3] + '–' + MON[k * 3 + 2] + ')</td><td class="n">' + mb(x.r) + '</td><td class="n">' + mb(x.c) + '</td><td class="n' + (x.n < 0 ? ' neg' : '') + '">' + mb(x.n) + '</td><td class="n">' + pct(x.n, x.r) + '</td></tr>'; }).join('')
      + '<tr class="bdtot"><td>รวมทั้งปี</td><td class="n">' + mb(rev) + '</td><td class="n">' + mb(M.cost.t + M.by.tax.t) + '</td><td class="n">' + mb(M.net.t) + '</td><td class="n">' + pct(M.net.t, rev) + '</td></tr></tbody></table></div></div>'
      + '<div class="panel pbox"><h4>' + (window.icon ? icon('chart', 18) : '') + ' ต้นทุนคงที่ vs ผันแปร <small class="muted">(ตามป้าย Fixed Cost ในไฟล์)</small></h4>'
      + '<div class="bdfv"><div><small>ต้นทุนคงที่ / เดือน</small><b>' + mb(M.fixed.t / 12) + '</b><small>ล้านบาท · ทั้งปี ' + mb(M.fixed.t) + '</small></div><div><small>ต้นทุนผันแปร</small><b>' + (M.varRate * 100).toFixed(1) + '%</b><small>ของยอดขาย</small></div><div class="hl"><small>ยอดขายจุดคุ้มทุน / เดือน</small><b>' + (M.breakeven ? mb(M.breakeven) : '–') + '</b><small>ล้านบาท</small></div></div>'
      + '<div class="bdmini">' + M.rev.m.map(function (v, i) { var ok = v >= M.breakeven; return '<span class="' + (ok ? 'ok' : 'bad') + '" title="' + MON_FULL[i] + ': ยอดขาย ' + mb(v) + ' ล้าน"><i style="height:' + Math.max(8, Math.min(100, v / Math.max.apply(null, M.rev.m) * 100)) + '%"></i><em>' + MON[i] + '</em></span>'; }).join('') + '</div>'
      + '<div class="bdlegs">แท่งเขียว = ยอดขายเดือนนั้นเกินจุดคุ้มทุน · แดง = ต่ำกว่า</div></div>'
      + '</div>'
      + '<div class="panel pbox"><h4>' + (window.icon ? icon('table', 18) : '') + ' งบกำไรขาดทุนประมาณการ ปี ' + y + ' <small class="muted">(บาท · ตามไฟล์)</small></h4>' + tableHtml(cur.rows, rev, y) + '</div>';
  };
  function tableHtml(rows, rev, y) {
    return '<div class="bdtw bdfull"><table class="bdt"><thead><tr><th class="nm">รายการ</th><th>% ยอดขาย</th>' + MON.map(function (m) { return '<th>' + m + ' ' + yy(y) + '</th>'; }).join('') + '<th>รวม</th></tr></thead><tbody>'
      + rows.map(function (r) {
        if (r.kind === 'head') return '<tr class="h"><td class="nm" colspan="15">' + esc2(r.name) + '</td></tr>';
        var cls = r.kind === 'item' ? '' : r.kind;
        return '<tr class="' + cls + '"><td class="nm">' + esc2(r.name) + (r.fixed ? ' <em class="bdfx">Fixed</em>' : '') + '</td><td class="n">' + pct(r.total, rev) + '</td>'
          + r.m.map(function (v) { return '<td class="n' + (v < 0 ? ' neg' : '') + '">' + fmt(v) + '</td>'; }).join('') + '<td class="n b' + (r.total < 0 ? ' neg' : '') + '">' + fmt(r.total) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  // วางลงกล่อง + ปุ่มเลือกปี (ใช้ทั้งหน้าฝ่ายและหน้าผู้บริหาร)
  B.mount = function (box, d, opt) {
    opt = opt || {};
    var draw = function () {
      box.innerHTML = B.dashHtml(d, opt);
      Array.prototype.forEach.call(box.querySelectorAll('[data-bdy]'), function (b) { b.addEventListener('click', function () { opt.year = +b.getAttribute('data-bdy'); B.q.year = opt.year; draw(); }); });
      Array.prototype.forEach.call(box.querySelectorAll('[data-bdgo]'), function (b) { b.addEventListener('click', function () { go('a_budin'); }); });
    };
    draw();
  };

  // ==================== หน้าในระบบบัญชี ====================
  B.load = function (quiet) {
    if (quiet) call.quiet = true;
    var p = call('accBudgetLoad', state.token); call.quiet = false;
    return p.then(function (d) { if (!d || !d.ok) throw new Error((d && d.error) || 'โหลดงบประมาณไม่ได้'); B.data = d; B.at = Date.now(); return d; });
  };
  B.reset = function () { B.data = null; B.q = {}; B.imp = null; };
  B.dashPage = function () {
    $('main').innerHTML = '<h3>Dashboard งบประมาณ</h3><div class="pbar noprint bdtool"><span class="muted" id="bdInfo"></span><button type="button" class="btn btn-line btn-sm bdw" id="bdUp">⬆ นำเข้า / อัปเดตไฟล์งบประมาณ</button></div><div id="bdBox">'
      + (B.data ? '' : '<div class="panel"><span class="spinner dark"></span> กำลังโหลดงบประมาณ…</div>') + '</div>';
    $('bdUp').addEventListener('click', function () { go('a_budin'); });
    var draw = function () { if (state.page !== 'a_bud') return; B.sig = JSON.stringify(B.data.years); B.mount($('bdBox'), B.data, { click: true, year: B.q.year }); };
    if (B.data) draw();
    if (B.data && B.age() < 15000) return;   // เพิ่งโหลด (เช่น รีเฟรชอัตโนมัติ) ไม่ต้องโหลดซ้ำ
    B.load(!!B.data).then(function () { if (B.sig !== JSON.stringify(B.data.years) || !$('bdBox').firstChild || /spinner/.test($('bdBox').innerHTML)) draw(); }).catch(function (e) {
      if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
      if (state.page === 'a_bud') $('bdBox').innerHTML = '<div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>' + esc(e.message) + '</b><span>ลองใหม่อีกครั้ง</span></div></div>';
    });
  };
  // รีเฟรชเงียบ (ระบบเช็กทุก 5 วินาทีของฝ่ายบัญชี)
  B.refresh = function () {
    var sig = B.data ? JSON.stringify(B.data.years) : '';
    return B.load(true).then(function () { return JSON.stringify(B.data.years) !== sig; });   // เปลี่ยน → ระบบบัญชีวาดหน้าใหม่ (คงตำแหน่งเลื่อน)
  };
  B.age = function () { return Date.now() - (B.at || 0); };

  // ---------- นำเข้า ----------
  B.importPage = function () {
    var imp = B.imp, saved = (B.data && B.data.years) || [];
    $('main').innerHTML = '<h3>นำเข้างบประมาณ (Excel / PDF)</h3>'
      + '<div class="panel bddrop"><label class="bdpick"><input type="file" id="bdFile" accept=".xlsx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"><span>' + icon('upload', 22) + ' เลือกไฟล์งบประมาณ (.xlsx หรือ .pdf)</span></label>'
      + '<div class="muted bdhelp">ไฟล์แบบ "งบประมาณ 2570": คอลัมน์แรก = รายการ (หัวข้อ รายได้ / ต้นทุนขาย / ค่าใช้จ่ายในการขาย / ค่าใช้จ่ายในการบริหาร / ค่าใช้จ่ายสำนักงาน) · ถัดไป % · เดือน ม.ค.–ธ.ค. · รวม · อัปโหลดปีเดิมซ้ำ = แทนที่ทั้งปี</div></div>'
      + (imp ? previewHtml(imp, saved) : '')
      + '<div class="panel pbox"><h4>' + icon('table', 18) + ' งบประมาณที่อยู่ในระบบ</h4>' + (saved.length ? saved.map(function (t) {
        var M = model(t.rows);
        return '<div class="bdsv"><span><b>งบปี ' + t.year + '</b><small>' + esc(t.file || '-') + ' · ' + t.rows.length + ' บรรทัด · นำเข้า ' + (window.thDay ? thDay(String(t.at).slice(0, 16), true) : t.at) + '</small><small>รายได้ ' + mb(M.rev.t) + ' ล้าน · กำไรสุทธิ ' + mb(M.net.t) + ' ล้าน</small></span>'
          + '<span class="bdsvb"><button type="button" class="btn btn-line btn-sm bdw" data-bdview="' + t.year + '">ดู Dashboard</button><button type="button" class="btn btn-line btn-sm bdw bddel" data-bddel="' + t.year + '">ลบ</button></span></div>';
      }).join('') : '<div class="muted">ยังไม่มี — เลือกไฟล์ด้านบนเพื่อนำเข้า</div>') + '</div>';
    $('bdFile').addEventListener('change', function () { var f = this.files && this.files[0]; if (f) readFile(f); });
    on2('[data-bdview]', function (b) { B.q.year = +b.getAttribute('data-bdview'); go('a_bud'); });
    on2('[data-bddel]', function (b) {
      var y = +b.getAttribute('data-bddel');
      ask({ title: 'ลบงบประมาณปี ' + y + '?', text: 'Dashboard งบประมาณปีนี้จะหายทั้งในหน้าฝ่ายบัญชีและหน้าผู้บริหาร (ไฟล์ต้นฉบับในเครื่องไม่หาย นำเข้าใหม่ได้)', ok: 'ลบงบปี ' + y, tone: 'danger' }).then(function (ok) {
        if (!ok) return;
        call('accBudgetDelete', state.token, y).then(function (d) { B.data = d; toast('ลบงบประมาณปี ' + y + ' แล้ว'); B.importPage(); }).catch(onServerError);
      });
    });
    if (imp) bindPreview(imp, saved);
    if (!B.data) B.load(true).then(function () { if (state.page === 'a_budin') B.importPage(); }).catch(function () {});
  };
  function on2(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) { el.addEventListener('click', function () { fn(el); }); }); }
  function wait(t) {
    var b = $('bdWait');
    if (!t) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'bdWait'; b.className = 'bdwait'; b.setAttribute('role', 'alertdialog'); document.body.appendChild(b); }
    b.innerHTML = '<div><span class="spinner dark"></span><b>' + esc(t) + '</b><small>กรุณารอสักครู่ ไม่ต้องกดซ้ำ</small></div>';
  }
  function readFile(f) {
    var isPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf';
    if (!isPdf && !/\.xlsx$/i.test(f.name)) { toast('รองรับไฟล์ .xlsx และ .pdf — ไฟล์ .xls ให้บันทึกเป็น .xlsx ก่อน'); return; }
    wait('กำลังอ่านไฟล์ ' + f.name + '…');
    (isPdf ? readPdf(f) : readXlsx(f)).then(function (grid) {
      var r = parseGrid(grid.rows, f.name, isPdf ? 'pdf' : 'xlsx');
      if (!r.rows.some(function (x) { return x.kind === 'item'; })) throw new Error('ไม่พบรายการงบประมาณในไฟล์ — ต้องมีคอลัมน์รายการ + ตัวเลข 12 เดือน');
      r.file = f.name; r.src = isPdf ? 'PDF' : 'Excel';
      B.imp = r; wait(); B.importPage();
      var p = document.querySelector('.bdprev'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }).catch(function (e) { wait(); ask({ title: 'อ่านไฟล์ไม่ได้', text: (e && e.message) || String(e), ok: 'ตกลง', cancel: false, tone: 'danger' }); });
  }
  // ---------- Excel: ค่าที่คำนวณแล้ว (ผลของสูตร) ทุกช่อง ----------
  function cellVal(c) {
    var v = c.value;
    if (v == null) return null;
    if (v instanceof Date) return v;
    if (typeof v === 'object') {
      if ('result' in v) return v.result instanceof Date ? v.result : v.result == null ? null : v.result;
      if (v.richText) return v.richText.map(function (t) { return t.text; }).join('');
      if (v.text) return v.text;
      if (v.error) return null;
      return null;
    }
    return v;
  }
  function readXlsx(f) {
    return loadJs(XJS_URL, function () { return !!window.ExcelJS; }).then(function () { return f.arrayBuffer(); }).then(function (buf) {
      var wb = new window.ExcelJS.Workbook(); return wb.xlsx.load(buf).then(function () { return wb; });
    }).then(function (wb) {
      // ชีตที่มีบรรทัดตัวเลขเดือนมากที่สุด
      var best = null;
      wb.worksheets.forEach(function (ws) {
        var rows = [];
        ws.eachRow({ includeEmpty: false }, function (row, rn) { var a = []; for (var c = 1; c <= Math.min(ws.columnCount, 40); c++) a.push(cellVal(row.getCell(c))); rows.push(a); });
        var score = rows.filter(function (a) { return a.filter(function (v) { return typeof v === 'number'; }).length >= 12; }).length;
        if (!best || score > best.score) best = { score: score, rows: rows };
      });
      return { rows: best ? best.rows : [] };
    });
  }
  // ---------- PDF: แถวข้อความตามแนวบรรทัด (ใช้ได้กับ PDF ที่พิมพ์จาก Excel / มีข้อความ) ----------
  function readPdf(f) {
    return loadJs(PDF_URL, function () { return !!window.pdfjsLib; }).then(function () {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER;
      return f.arrayBuffer();
    }).then(function (buf) { return window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise; }).then(function (pdf) {
      var all = [], chain = Promise.resolve();
      for (var p = 1; p <= Math.min(pdf.numPages, 20); p++) (function (p) {
        chain = chain.then(function () { return pdf.getPage(p); }).then(function (page) {
          var vp = page.getViewport({ scale: 1 });
          return page.getTextContent().then(function (tc) {
            var items = tc.items.filter(function (it) { return String(it.str).trim(); }).map(function (it) {
              var t = window.pdfjsLib.Util.transform(vp.transform, it.transform);
              return { x: t[4], y: t[5], s: String(it.str).trim(), w: it.width };
            });
            items.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
            var lines = [];
            items.forEach(function (it) { var L = lines[lines.length - 1]; if (L && Math.abs(L.y - it.y) <= 3) L.items.push(it); else lines.push({ y: it.y, items: [it] }); });
            lines.forEach(function (L) { L.items.sort(function (a, b) { return a.x - b.x; }); all.push(pdfLine(L.items)); });
          });
        });
      })(p);
      if (!pdf.numPages) throw new Error('PDF ไม่มีหน้า');
      return chain.then(function () {
        if (!all.some(function (a) { return a.filter(function (v) { return typeof v === 'number'; }).length >= 12; })) throw new Error('PDF นี้ไม่มีตัวอักษรให้อ่าน (อาจเป็นภาพสแกน) — ใช้ไฟล์ Excel หรือ PDF ที่บันทึกจาก Excel');
        return { rows: all };
      });
    });
  }
  // บรรทัด PDF → [ชื่อรายการ, ตัวเลข…, ข้อความท้าย] (เหมือนแถว Excel)
  function pdfLine(items) {
    var out = [], label = [];
    // ชิ้นข้อความที่ติดกัน (ช่องว่างแคบ) = คำเดียวกัน · ตัดอักขระควบคุมที่ฟอนต์ภาษาไทยบางแบบใส่มา
    var grp = [], last = null;
    items.forEach(function (it) {
      var str = String(it.s).replace(/[\u0000-\u001f\u007f\uf700-\uf8ff]/g, '');
      if (!str.trim()) return;
      if (last && it.x <= last.end + 1.5) { last.s += str; last.end = Math.max(last.end, it.x + (it.w || 0)); }
      else { last = { s: str, end: it.x + (it.w || 0) }; grp.push(last); }
    });
    var toks = [];
    grp.forEach(function (g) { g.s.replace(/\u0E4D\u0E32/g, '\u0E33').split(/\s{2,}/).forEach(function (p) { if (p.trim()) toks.push(p.trim()); }); });
    toks.forEach(function (s, i) {
      if (!out.length && /^\d{6}$/.test(s) && /^[-–]/.test(toks[i + 1] || '')) { label.push(s); return; }   // รหัสบัญชีหน้าชื่อรายการ ไม่ใช่ตัวเลข
      if (!out.length && label.length && /^\d{6}$/.test(label[label.length - 1]) && /^[-–]$/.test(s)) { label.push(s); return; }
      var v = numTok(s);
      if (v === undefined) { if (out.length) out.push(s); else label.push(s); }
      else { if (!out.length) out.push(label.join(' ')); out.push(v); }
    });
    if (!out.length) out.push(label.join(' '));
    return out;
  }
  // "13,000,000" "(1,234.50)" "-" "0.50%" → ตัวเลข · ไม่ใช่ตัวเลข → undefined
  function numTok(s) {
    s = String(s).trim();
    if (s === '-' || s === '–') return 0;
    var m = /^(\()?\s*(-)?\s*([\d,]+(?:\.\d+)?)\s*(\))?\s*(%)?$/.exec(s);
    if (!m) return undefined;
    var v = parseFloat(m[3].replace(/,/g, ''));
    if (!isFinite(v)) return undefined;
    if (m[1] && m[4] || m[2]) v = -v;
    if (m[5]) return { pct: v / 100 };
    return v;
  }
  // ---------- แปลงตาราง (แถวของ Excel / PDF) → บรรทัดงบประมาณ ----------
  function monthIdx(v) {
    if (v instanceof Date) return { m: v.getMonth(), y: v.getFullYear() };
    var s = String(v == null ? '' : v).trim().toLowerCase();
    if (!s) return null;
    for (var i = 0; i < 12; i++) {
      if (s.indexOf(MON_FULL[i]) === 0 || s.indexOf(MON[i].replace(/\./g, '')) === 0 || s.indexOf(MON[i]) === 0 || s.indexOf(MON_EN[i]) === 0) {
        var y = (/(\d{2,4})\s*$/.exec(s) || [])[1]; y = y ? +y : null;
        if (y && y < 100) y = y >= 50 ? 2500 + y - 543 : 2000 + y;   // "Jan-27" = 2027 · "ม.ค. 70" = 2570
        if (y && y > 2400) y -= 543;
        return { m: i, y: y };
      }
    }
    return null;
  }
  // เทียบคำด้วย "พยัญชนะล้วน" — PDF บางไฟล์อ่านสระ / วรรณยุกต์ภาษาไทยหายหรือสลับ แต่พยัญชนะยังครบ (กำไร → กร · ภาษีเงินได้ → ภษงนด)
  function skel(s) { return String(s || '').replace(/[^\u0E01-\u0E2Ea-zA-Z0-9]/g, ''); }
  var K = { rev: skel('รายได้'), cogs: skel('ต้นทุนขาย'), sell: skel('ค่าใช้จ่ายในการขาย'), sell2: skel('ค่าใช้จ่ายขาย'), office: skel('สำนักงาน'), staff: skel('พนักงาน'), admin: skel('บริหาร'),
    sum: skel('รวม'), profit: skel('กำไร'), loss: skel('ขาดทุน'), tax: skel('ภาษีเงินได้'), net: skel('สุทธิ') };
  function secOf(label) {
    var s = skel(label);
    if (s.indexOf(K.rev) === 0) return 'income';
    if (s.indexOf(K.cogs) >= 0) return 'cogs';
    if (s.indexOf(K.sell) >= 0 || s.indexOf(K.sell2) >= 0) return 'sell';
    if (s.indexOf(K.office) >= 0) return 'office';
    if (s.indexOf(K.staff) >= 0) return 'staff';
    if (s.indexOf(K.admin) >= 0) return 'staff';   // ในไฟล์: หัวข้อ "ค่าใช้จ่ายในการบริหาร" ตามด้วยกลุ่มพนักงาน แล้วจึงหัวข้อ "ค่าใช้จ่ายสำนักงาน"
    return null;
  }
  function parseGrid(rows, fileName, mode) {
    // หัวตาราง: แถวที่มีเดือนอย่างน้อย 10 ช่อง (ตำแหน่งคอลัมน์ของเดือนแต่ละเดือน)
    var mcol = null, totCol = -1, pctCol = -1, year = null;
    rows.some(function (a) {
      var hit = {}, n = 0;
      a.forEach(function (v, c) { var mi = monthIdx(v); if (mi && hit[mi.m] == null) { hit[mi.m] = c; n++; if (mi.y && !year) year = mi.y + 543; } });
      if (n >= 10) {
        mcol = hit;
        a.forEach(function (v, c) { var s = String(v == null ? '' : v).trim(); if (/^(รวม|total)/i.test(s) && totCol < 0 && c > hit[0]) totCol = c; if (s === '%' && pctCol < 0) pctCol = c; });
        return true;
      }
      return false;
    });
    if (!year) { var fy = /(25[6-9]\d)/.exec(fileName || ''); year = fy ? +fy[1] : new Date().getFullYear() + 544; }
    var out = [], sec = 'income', warn = [];
    rows.forEach(function (a) {
      var label = '', li = -1;
      for (var c = 0; c < a.length; c++) { if (typeof a[c] === 'string' && a[c].trim() && !/^%$/.test(a[c].trim())) { label = a[c].replace(/\s+/g, ' ').trim(); li = c; break; } if (typeof a[c] === 'number' || a[c] instanceof Date) break; }
      var nums = a.map(function (v, c) { return { v: v, c: c }; }).filter(function (x) { return x.c > li && (typeof x.v === 'number' || (x.v && typeof x.v === 'object' && 'pct' in x.v)); });
      if (!label) return;
      if (monthIdx(label) || /^(รายการ|บัญชี)$/.test(label)) return;
      var fixed = a.some(function (v) { return typeof v === 'string' && /fixed\s*cost/i.test(v); });
      var m = [], total = null, pc = '';
      if (mode === 'xlsx' && mcol) {
        // Excel: ตามคอลัมน์หัวตาราง
        var any = false;
        for (var i = 0; i < 12; i++) { var v = a[mcol[i]]; if (typeof v === 'number') any = true; m.push(typeof v === 'number' ? v : 0); }
        if (!any) { m = []; }
        if (any && totCol >= 0 && typeof a[totCol] === 'number') total = a[totCol];
        if (any && pctCol >= 0 && typeof a[pctCol] === 'number') pc = a[pctCol];
      } else {
        // PDF: ตามลำดับตัวเลขในบรรทัด (ตัวที่มี % = สัดส่วน)
        var ns = nums.map(function (x) { return x.v; }), pcs = ns.filter(function (v) { return typeof v === 'object'; }), vals = ns.filter(function (v) { return typeof v === 'number'; });
        if (pcs.length) pc = pcs[0].pct;
        if (vals.length >= 12) {
          // ตัวเลขนำหน้าเล็ก ๆ (สัดส่วน % ที่ไม่มีเครื่องหมาย เช่น 0.005) → ตัดออกเมื่อมีตัวเลขเกิน 13 ตัว
          if (vals.length >= 14) { if (pc === '') pc = vals[0]; vals = vals.slice(1); }
          m = vals.slice(0, 12); if (vals.length >= 13) total = vals[12];
        }
      }
      var s2 = skel(label);
      if (!m.length) {
        var sc = secOf(label); if (sc) { sec = sc; out.push({ sec: sec, kind: 'head', code: '', name: label, pct: '', m: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], total: 0, fixed: false }); }
        return;
      }
      var kind = s2.indexOf(K.sum) === 0 ? 'sum' : s2.indexOf(K.profit) === 0 || s2.indexOf(K.loss) === 0 ? 'profit' : s2.indexOf(K.tax) === 0 ? 'tax' : 'item';
      if (kind === 'item' && s2.indexOf(K.rev) === 0) sec = 'income';
      var code0 = (/^(\d{6})\s*-/.exec(label) || [])[1];
      if (kind === 'item' && code0 && sec === 'income') sec = /^51/.test(code0) ? 'cogs' : /^52/.test(code0) ? 'sell' : 'staff';   // หัวข้ออ่านไม่ได้ → เดาหมวดจากรหัสบัญชี
      var sum = m.reduce(function (x, v) { return x + v; }, 0);
      if (total == null) total = sum;
      else if (Math.abs(total - sum) > 1) warn.push(label + ': รวมทั้งปีในไฟล์ ' + fmt(total) + ' ≠ รวม 12 เดือน ' + fmt(sum));
      var code = (/^(\d{6})\s*-/.exec(label) || [])[1] || '';
      out.push({ sec: kind === 'tax' ? 'tax' : sec, kind: kind, code: code, name: label, pct: pc, m: m, total: total, fixed: fixed });
    });
    // ตรวจ: กำไรสุทธิที่คำนวณ เทียบบรรทัดกำไรสุทธิในไฟล์
    // ชื่อรายการที่อ่านเพี้ยน (PDF) → ใช้ชื่อเดิมของรหัสบัญชีเดียวกันจากงบที่เคยนำเข้า
    var names = {}; ((B.data && B.data.years) || []).forEach(function (t) { t.rows.forEach(function (r) { if (r.code && !names[r.code]) names[r.code] = r.name; }); });
    if (mode === 'pdf') out.forEach(function (r) { if (r.code && names[r.code]) { r.name = names[r.code]; r.renamed = 1; } });
    var M = model(out), np = out.filter(function (r) { return r.kind === 'profit' && skel(r.name).indexOf(K.net) >= 0; }).pop();
    if (!np) np = out.filter(function (r) { return r.kind === 'profit'; }).pop();
    var check = np ? { file: np.total, calc: M.net.t, ok: Math.abs(np.total - M.net.t) <= Math.max(5, Math.abs(np.total) * 0.0005) } : null;
    return { year: year, rows: out, warn: warn, check: check };
  }
  function previewHtml(imp, saved) {
    var M = model(imp.rows), rev = M.rev.t, old = saved.filter(function (t) { return t.year === imp.year; })[0];
    var nItem = imp.rows.filter(function (r) { return r.kind === 'item'; }).length;
    var yrs = []; for (var y = imp.year - 3; y <= imp.year + 3; y++) yrs.push(y);
    return '<div class="panel bdprev"><div class="bdph"><b>📄 ' + esc(imp.file) + '</b><span class="muted">อ่านจาก ' + imp.src + ' · ' + nItem + ' รายการ · ' + imp.rows.length + ' บรรทัด</span></div>'
      + '<label class="bdf"><span>ปีงบประมาณ (พ.ศ.) <b class="req">*</b></span><select id="bdYear">' + yrs.map(function (y) { return '<option value="' + y + '"' + (y === imp.year ? ' selected' : '') + '>' + y + ' (ม.ค.–ธ.ค. ' + y + ')</option>'; }).join('') + '</select></label>'
      + '<div class="bdchk">'
      + '<div><small>รายได้ทั้งปี</small><b>' + mb(rev) + '</b><small>ล้านบาท</small></div><div><small>ต้นทุน + ค่าใช้จ่าย</small><b>' + mb(M.cost.t) + '</b><small>ล้านบาท</small></div><div><small>กำไรสุทธิ</small><b>' + mb(M.net.t) + '</b><small>ล้านบาท (' + pct(M.net.t, rev) + ')</small></div></div>'
      + (imp.check ? '<div class="sin ' + (imp.check.ok ? 'ok' : 'bad') + '">' + (imp.check.ok ? '✓ ตัวเลขตรงกับไฟล์: กำไรสุทธิที่ระบบคำนวณจากทุกรายการ = ' + fmt(imp.check.calc) + ' บาท เท่ากับบรรทัดกำไรสุทธิในไฟล์' : '⚠ กำไรสุทธิที่คำนวณได้ ' + fmt(imp.check.calc) + ' บาท ไม่เท่ากับในไฟล์ ' + fmt(imp.check.file) + ' บาท — ตรวจว่ารายการไหนอ่านผิดหมวด') + '</div>' : '<div class="sin warn">ไม่พบบรรทัด "กำไร (ขาดทุน) สุทธิ" ในไฟล์ — ตรวจตัวเลขในตารางด้านล่างก่อนบันทึก</div>')
      + (imp.warn.length ? '<div class="sin warn">ยอดรวมทั้งปีในไฟล์ไม่เท่ากับรวม 12 เดือน ' + imp.warn.length + ' บรรทัด: ' + esc(imp.warn.slice(0, 3).join(' · ')) + (imp.warn.length > 3 ? ' …' : '') + '</div>' : '')
      + (old ? '<div class="sin warn">มีงบปี ' + imp.year + ' ในระบบแล้ว (นำเข้า ' + (window.thDay ? thDay(String(old.at).slice(0, 16), true) : old.at) + ') — บันทึกแล้วจะแทนที่ทั้งปี</div>' : '')
      + '<div class="bdacts"><button type="button" class="btn btn-primary bdw" id="bdSave">บันทึกงบประมาณปี ' + imp.year + '</button><button type="button" class="btn btn-line bdw" id="bdCancel">ยกเลิก (ไม่บันทึก)</button></div>'
      + '<details class="bdmore" open><summary>ดูทุกบรรทัดที่อ่านได้ (' + imp.rows.length + ')</summary>' + tableHtml(imp.rows, rev, imp.year) + '</details></div>';
  }
  function bindPreview(imp, saved) {
    $('bdYear').addEventListener('change', function () { imp.year = +this.value; B.importPage(); });
    $('bdCancel').addEventListener('click', function () { B.imp = null; B.importPage(); });
    $('bdSave').addEventListener('click', function () {
      var btn = this, old = saved.some(function (t) { return t.year === imp.year; });
      var doSave = function () {
        btn.disabled = true; btn.textContent = 'กำลังบันทึก…'; wait('กำลังบันทึกงบประมาณปี ' + imp.year + '…');
        call('accBudgetSave', state.token, { year: imp.year, file: imp.file, rows: imp.rows }).then(function (d) {
          wait(); B.data = d; B.at = Date.now(); B.q.year = imp.year; B.imp = null;
          toast('บันทึกงบประมาณปี ' + imp.year + ' แล้ว'); go('a_bud');
        }).catch(function (e) { wait(); btn.disabled = false; btn.textContent = 'บันทึกงบประมาณปี ' + imp.year; onServerError(e); });
      };
      if (!old) return doSave();
      ask({ title: 'แทนที่งบประมาณปี ' + imp.year + '?', text: 'งบปีนี้ที่อยู่ในระบบจะถูกแทนที่ด้วยไฟล์ ' + imp.file + ' ทั้งปี', ok: 'แทนที่งบปี ' + imp.year, tone: 'warn' }).then(function (ok) { if (ok) doSave(); });
    });
  }

  // ==================== CSS ====================
  var css = document.createElement('style');
  css.textContent = [
    '.bdw{width:auto!important}.bdnote{display:inline-block;background:#fff;border:1px solid var(--line);border-radius:10px;padding:6px 12px;color:#334155;font-size:13.5px;margin:0 0 10px}.bdyrs{margin:0 0 10px}',
    '.bdempty{display:flex;flex-direction:column;gap:6px}.bdempty b{font-size:16px}.bdempty span{color:var(--muted)}',
    '.bdleg{display:flex;flex-wrap:wrap;gap:14px;font-size:13px;color:#475569;margin-top:6px}.bdleg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}',
    '.bdbar{display:grid;grid-template-columns:minmax(0,1.6fr) 1fr auto;gap:8px;align-items:center;padding:5px 0;font-size:13.5px}.bdbar>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bdbar i{height:10px;background:#f1f5f9;border-radius:99px;overflow:hidden}.bdbar em{display:block;height:100%;border-radius:99px}.bdbar b{text-align:right;white-space:nowrap}.bdbar b small{display:block;font-size:11.5px;color:var(--muted);font-weight:600}',
    '.bdtool{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end}',
    '.bdtw{overflow:auto}.bdq th,.bdq td{padding:7px 10px;white-space:nowrap}.bdq td.n,.bdq th{text-align:right}.bdq td:first-child,.bdq th:first-child{text-align:left}.bdq .bdtot td{font-weight:800;border-top:2px solid #cbd5e1}.neg{color:#dc2626}',
    '.bdfv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.bdfv>div{background:#f8fafc;border:1px solid var(--line);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column}.bdfv>div.hl{background:#eff6ff;border-color:#bfdbfe}.bdfv small{color:var(--muted);font-size:12px}.bdfv b{font-size:20px}',
    '.bdmini{display:grid;grid-template-columns:repeat(12,1fr);gap:4px;height:110px;align-items:end;margin-top:12px}.bdmini span{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}.bdmini i{display:block;width:100%;border-radius:6px 6px 0 0}.bdmini .ok i{background:#22c55e}.bdmini .bad i{background:#ef4444}.bdmini em{font-style:normal;font-size:11px;color:#475569;margin-top:3px}.bdlegs{font-size:12px;color:var(--muted);margin-top:4px}',
    '.bdfull{max-height:70vh}.bdt{border-collapse:collapse;font-size:13px;min-width:1200px;width:100%}.bdt th,.bdt td{border:1px solid #e2e8f0;padding:4px 6px;white-space:nowrap}.bdt thead th{background:#f1f5f9;position:sticky;top:0;z-index:1;text-align:right}.bdt th.nm,.bdt td.nm{text-align:left;position:sticky;left:0;background:#fff;z-index:2;max-width:300px;overflow:hidden;text-overflow:ellipsis}.bdt thead th.nm{z-index:3;background:#f1f5f9}',
    '.bdt td.n{text-align:right}.bdt td.b{font-weight:800}.bdt tr.h td{background:#fdf6e3;font-weight:800;color:#92400e}.bdt tr.sum td{background:#f8fafc;font-weight:800}.bdt tr.sum td.nm{background:#f8fafc}.bdt tr.profit td{background:#ecfdf5;font-weight:800;color:#065f46}.bdt tr.profit td.nm{background:#ecfdf5}.bdt tr.tax td{color:#475569}.bdfx{font-style:normal;font-size:11px;background:#e0e7ff;color:#3730a3;border-radius:99px;padding:0 6px;margin-left:4px}',
    '.bddrop{display:flex;flex-direction:column;gap:8px}.bdpick{display:flex;align-items:center;justify-content:center;min-height:64px;border:2px dashed #86efac;border-radius:14px;background:#f0fdf4;color:#166534;font-weight:700;cursor:pointer;text-align:center;padding:8px}.bdpick input{position:absolute;opacity:0;width:1px;height:1px}.bdpick span{display:inline-flex;gap:8px;align-items:center}.bdhelp{font-size:13px}',
    '.bdprev{border-left:6px solid #16a34a}.bdph{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;margin-bottom:6px}.bdf{display:flex;flex-direction:column;gap:5px;margin:8px 0;max-width:340px}.bdf>span{font-weight:700;font-size:14px}.bdf select{min-height:44px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;font-size:16px;background:#fff}',
    '.bdchk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:8px 0}.bdchk>div{background:#f8fafc;border:1px solid var(--line);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column}.bdchk small{color:var(--muted);font-size:12px}.bdchk b{font-size:20px}',
    '.bdacts{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.bdacts .btn{min-height:44px}.bdmore summary{cursor:pointer;font-weight:700;padding:6px 0;min-height:36px}',
    '.bdsv{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 0;border-top:1px solid var(--line)}.bdsv small{display:block;color:var(--muted);font-size:12.5px}.bdsvb{display:flex;gap:6px}.bdsvb .btn{min-height:44px}.bddel{color:#b91c1c!important;border-color:#fecaca!important}',
    '.bdwait{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:3000;display:grid;place-items:center;padding:16px}.bdwait>div{background:#fff;border-radius:16px;padding:20px 24px;display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;max-width:360px}.bdwait small{color:var(--muted)}',
    '.a7band.bud{background:linear-gradient(90deg,#7c3aed,#a855f7);margin-top:30px}',
    '@media (max-width:760px){.bdfv,.bdchk{grid-template-columns:minmax(0,1fr)}.bdbar{grid-template-columns:minmax(0,1fr) auto}.bdbar i{grid-column:1/-1;grid-row:2}}'
  ].join('\n');
  document.head.appendChild(css);
})();
