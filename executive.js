// ==================== ผู้บริหาร: Dashboard ทุกฝ่าย (ดูอย่างเดียว) ====================
// index.html เรียก EXEC.menus() / EXEC.render(page) เมื่อเข้าด้วยการ์ด "ผู้บริหาร"
// ข้อมูลมาจาก Executive.gs (execOverview / execDashboard) · ใช้สไตล์ร่วมกับ purchasing.js (.kpi .pbox .chip ...)
(function () {
  var X = window.EXEC = { depts: null, q: {}, data: null, seq: 0 };
  var IN_C = '#16a34a', OUT_C = '#dc2626';   // ตรงกับปุ่มรับเข้า (เขียว) / จ่ายออก (แดง) ในระบบจัดซื้อ

  function pad(n) { return ('0' + n).slice(-2); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return iso(new Date()); }
  function shift(s, n) { var p = s.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n); return iso(d); }
  function dd(s) { return window.thDay(s); }
  function n3(v) { return Number(v || 0).toLocaleString('th-TH', { maximumFractionDigits: 3 }); }
  function baht(v) { return '฿' + Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 0 }); }
  var TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

  // เมนู = รายชื่อฝ่าย (ผู้ใช้ขอ 21/11/69: เลือกฝ่ายจากแถบเมนู) · ก่อนโหลดรายชื่อฝ่ายเสร็จมีแค่ "Dashboard ทุกฝ่าย"
  X.menus = function () {
    if (!X.depts) return [{ id: 'x_dash', label: 'Dashboard ทุกฝ่าย', ic: 'chart' }];
    return [{ group: 'เลือกฝ่าย' }].concat(X.depts.map(function (d) { return { id: 'x_dash_' + d.key, label: d.name + (d.ready ? '' : ' (ยังไม่มีข้อมูล)'), ic: d.key }; }));
  };
  X.reset = function () { presOff(); X.depts = null; X.data = null; X.cache = null; X.q = {}; };

  // ===== โหมด Present เต็มจอ (ผู้ใช้ขอ 2/12/69) =====
  // ซ่อนแถบบน + เมนูซ้าย ให้ Dashboard เต็มจอ · แถบลอยด้านล่าง: ‹ ฝ่ายก่อนหน้า · ชื่อฝ่าย n/N · ฝ่ายถัดไป › · ออก
  // ปุ่มลูกศร ← → / PageUp PageDown (รีโมตพรีเซนต์) = เปลี่ยนฝ่าย · Esc = ออก · ไม่ขยับเมาส์ 3 วิ แถบจะจางลง
  var PRES_IC = '<svg class="ic" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var PRES_OUT = '<svg class="ic" viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';   // ไอคอนย่อจอ (ตอนอยู่ในโหมดเต็มจอ)
  function isPres() { return document.body.classList.contains('xpresent'); }
  function presBtn() {
    return '<button type="button" class="xpres" data-pres aria-pressed="' + isPres() + '" aria-label="' + (isPres() ? 'ออกจากเต็มจอ' : 'เต็มจอ (Present)') + '" title="' + (isPres() ? 'ออกจากเต็มจอ (Esc)' : 'ขยายเต็มจอสำหรับนำเสนอ') + '">' + (isPres() ? PRES_OUT : PRES_IC) + '<span>' + (isPres() ? 'ออกจากเต็มจอ' : 'เต็มจอ (Present)') + '</span></button>';
  }
  function presToggle() { if (isPres()) presOff(true); else presOn(); }
  function presOn() {
    document.body.classList.add('xpresent');
    var el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (rq) { try { var p = rq.call(el); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    presSync(); presWake(); window.scrollTo(0, 0);
  }
  function presOff(byUser) {
    if (!document.body.classList.contains('xpresent')) return;
    document.body.classList.remove('xpresent');
    var fe = document.fullscreenElement || document.webkitFullscreenElement, ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (byUser && fe && ex) { try { var p = ex.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    presSync();
  }
  function presList() { return (X.depts || []); }
  function presGo(step) {
    var L = presList(); if (!L.length) return;
    var i = L.map(function (d) { return d.key; }).indexOf(X.q.dept);
    var n = L[(i + step + L.length) % L.length];
    if (typeof go === 'function') go('x_dash_' + n.key);
    presWake();
  }
  // ปุ่มหัวหน้า + แถบลอย ให้ตรงกับสถานะ
  function presSync() {
    var b = document.querySelector('#main .xpres');
    if (b) { var t = document.createElement('div'); t.innerHTML = presBtn(); var nb = t.firstChild; nb.addEventListener('click', presToggle); b.parentNode.replaceChild(nb, b); }
    presBar();
  }
  function presBar() {
    var bar = document.getElementById('xpBar');
    if (!isPres()) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'xpBar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'ควบคุมการนำเสนอ');
      document.body.appendChild(bar);
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-xp]'); if (!b) return;
        var a = b.getAttribute('data-xp');
        if (a === 'prev') presGo(-1); else if (a === 'next') presGo(1); else presOff(true);
      });
    }
    var L = presList(), i = L.map(function (d) { return d.key; }).indexOf(X.q.dept), d = curDept();
    bar.innerHTML = '<button type="button" data-xp="prev" aria-label="ฝ่ายก่อนหน้า" title="ฝ่ายก่อนหน้า (←)"><svg class="ic" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>'
      + '<div class="xpn"><i style="background:' + esc(d.color || '#64748b') + '"></i><b>' + esc(d.name || '') + '</b><small>' + (i + 1) + ' / ' + L.length + '</small></div>'
      + '<button type="button" data-xp="next" aria-label="ฝ่ายถัดไป" title="ฝ่ายถัดไป (→)"><svg class="ic" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>'
      + '<span class="xpsep"></span><button type="button" data-xp="out" class="xpout" title="ออกจากเต็มจอ (Esc)"><svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg><span>ออกจากเต็มจอ</span></button>';
  }
  var presT = null;
  function presWake() {
    var bar = document.getElementById('xpBar'); if (!bar) return;
    bar.classList.remove('dim'); clearTimeout(presT);
    presT = setTimeout(function () { var b2 = document.getElementById('xpBar'); if (b2 && !b2.matches(':hover')) b2.classList.add('dim'); }, 3000);
  }
  function presFsChange() {
    var fe = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fe && isPres()) presOff(false);   // ผู้ใช้กด Esc / ปุ่มของเบราว์เซอร์ → ออกจากโหมด Present ด้วย
  }
  document.addEventListener('fullscreenchange', presFsChange);
  document.addEventListener('webkitfullscreenchange', presFsChange);
  document.addEventListener('mousemove', function () { if (isPres()) presWake(); });
  document.addEventListener('touchstart', function () { if (isPres()) presWake(); }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (!isPres()) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (document.querySelector('#modalOverlay:not(.hidden), .askov')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); presGo(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); presGo(-1); }
    else if (e.key === 'Escape') presOff(true);   // เบราว์เซอร์ที่ไม่มีโหมดเต็มจอ (iPhone)
  });

  X.render = function (page) {
    var t = today();
    if (page && String(page).indexOf('x_dash_') === 0) X.q.dept = String(page).slice(7);
    X.q.from = X.q.from || t.slice(0, 8) + '01'; X.q.to = X.q.to || t;
    if (!X.depts) {
      $('main').innerHTML = '<h3>Dashboard ผู้บริหาร</h3><p class="lead">กำลังโหลด…</p>';
      call('execOverview', state.token).then(function (r) {
        X.depts = r.depts.filter(function (d) { return !d.embed; }).concat(r.depts.filter(function (d) { return d.embed; }));   // ฝ่ายขาย / ฝ่ายการตลาด (หน้าฝัง) ไว้ล่างสุด (ผู้ใช้ขอ 21/11/69)
        if (!X.q.dept || !X.depts.some(function (d) { return d.key === X.q.dept; })) X.q.dept = (X.depts.filter(function (d) { return d.ready; })[0] || X.depts[0]).key;
        state.page = 'x_dash_' + X.q.dept; renderNav();   // เมนูเปลี่ยนเป็นรายชื่อฝ่าย + ไฮไลต์ฝ่ายที่เปิดอยู่
        if (typeof keepSave === 'function') keepSave();
        X.render();
      }).catch(onServerError);
      return;
    }
    var lastM = shift(t.slice(0, 8) + '01', -1);
    var quick = [['เดือนนี้', t.slice(0, 8) + '01', t], ['เดือนก่อน', lastM.slice(0, 8) + '01', lastM], ['7 วัน', shift(t, -6), t], ['30 วัน', shift(t, -29), t], ['90 วัน', shift(t, -89), t], ['ปีนี้', t.slice(0, 4) + '-01-01', t]];
    // หัวหน้าเป็นสีของฝ่ายที่เลือก (ผู้ใช้ขอ 22/11/69)
    $('main').style.setProperty('--xc', curDept().color || 'var(--c)');
    $('main').innerHTML = '<h3 class="xh3">' + icon(curDept().key, 22) + ' <span class="xh3t">Dashboard ผู้บริหาร · ' + esc(curDept().name || '') + '</span>' + presBtn() + '</h3><p class="lead">เลือกฝ่ายที่เมนู · เลือกช่วงวันที่ด้านล่าง · ดูข้อมูลได้อย่างเดียว แก้ไขไม่ได้</p>'
      + '<div class="panel xfilter"' + (curDept().embed ? ' style="display:none"' : '') + '>'
      + '<div class="xdates"' + (curDept().embed ? ' style="display:none"' : '') + '><label>ตั้งแต่<input type="date" id="xFrom" value="' + X.q.from + '"></label><label>ถึง<input type="date" id="xTo" value="' + X.q.to + '"></label>'
      + '<div class="pchips">' + quick.map(function (q) { return '<button class="chip' + (X.q.from === q[1] && X.q.to === q[2] ? ' on' : '') + '" data-q="' + q[1] + '|' + q[2] + '">' + q[0] + '</button>'; }).join('') + '</div></div></div>'
      + '<div id="xOut"></div>';
    on('[data-pres]', function () { presToggle(); });
    presBar();
    on('[data-q]', function (el) { var p = el.getAttribute('data-q').split('|'); X.q.from = p[0]; X.q.to = p[1]; X.render(); });
    ['xFrom', 'xTo'].forEach(function (id) { $(id).addEventListener('change', function () {
      var f = $('xFrom').value, to = $('xTo').value;
      if (!f || !to || f > to) return toast('เลือกช่วงวันที่ให้ถูกต้อง');
      X.q.from = f; X.q.to = to; X.render();
    }); });
    load();
  };
  function on(sel, fn) { Array.prototype.forEach.call($('main').querySelectorAll(sel), function (el) { el.addEventListener('click', function () { fn(el); }); }); }

  function curDept() { return (X.depts || []).filter(function (d) { return d.key === X.q.dept; })[0] || {}; }
  // เช็กข้อมูลใหม่ทุก 1 นาที (index.html dashAuto, ผู้ใช้ขอ 28/11/69): ส่วนหลักของฝ่ายที่เปิดอยู่ · เปลี่ยน → วาดใหม่ (ส่วนเสริมโหลดใหม่ด้วย)
  function sigOf(o) { var c = {}; Object.keys(o).forEach(function (k) { if ((o.parts || []).indexOf(k) < 0) c[k] = o[k]; }); return JSON.stringify(c); }
  X.autoRefresh = function (done) {
    if (String(state.page).indexOf('x_dash') !== 0 || !X.data || !X.q.dept || curDept().embed) return;
    var key = X.q.dept + '|' + X.q.from + '|' + X.q.to, my = X.seq;
    call.quiet = true; var pr = call('execDashboard', state.token, X.q.dept, X.q.from, X.q.to, true); call.quiet = false;
    pr.then(function (r) {
      if (!r || !r.ok || my !== X.seq || String(state.page).indexOf('x_dash') !== 0 || !X.data || X.data.key !== key) return;
      r.key = key;
      var base = sigOf;
      // เทียบกับลายนิ้วมือที่เก็บตอนได้ข้อมูล (ก่อนวาด) · การวาดบางฝ่ายแก้ลำดับข้อมูลในตัว → เดิมเทียบแล้ว "เปลี่ยน" ทุกครั้ง แจ้ง "มีข้อมูลใหม่" ซ้ำ ๆ (ผู้ใช้ 1/12/69)
      var sig = base(r); if (sig === X.sig) return;
      X.data = r; X.sig = sig; X.cache = X.cache || {}; X.cache[key] = { r: r, at: Date.now(), sig: sig }; draw(r); done(true);
    }).catch(function () {});
  };
  function load() {
    if (curDept().embed) return embed(curDept());
    var key = X.q.dept + '|' + X.q.from + '|' + X.q.to;
    if (X.data && X.data.key === key) return draw(X.data);
    // เหมือนฝ่ายบัญชี (ผู้ใช้ขอ 27/11/69): ฝ่าย + ช่วงวันที่ที่เคยเปิดภายใน 5 นาที ขึ้นทันที (รวมส่วนเสริมที่โหลดแล้ว)
    var hit = (X.cache || {})[key];
    if (hit && Date.now() - hit.at < 300000) { X.data = hit.r; X.sig = hit.sig; return draw(hit.r); }
    var my = ++X.seq;
    $('xOut').innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังโหลดข้อมูล…</div>';
    call('execDashboard', state.token, X.q.dept, X.q.from, X.q.to, true).then(function (r) {   // true = ส่วนหลักก่อน ส่วนเสริมโหลดทีละส่วน (execPart)
      if (my !== X.seq || String(state.page).indexOf('x_dash') !== 0) return;
      if (!r.ok) { $('xOut').innerHTML = '<div class="panel err">' + esc(r.error) + '</div>'; return; }
      r.key = key; X.data = r; X.sig = sigOf(r); X.cache = X.cache || {}; X.cache[key] = { r: r, at: Date.now(), sig: X.sig }; draw(r);
    }).catch(onServerError);
  }

  function draw(r) {
    var d = X.depts.filter(function (x) { return x.key === X.q.dept; })[0] || {};
    if (!r.ready) {
      $('xOut').innerHTML = '<div class="empty" style="--c:' + d.color + '"><div class="icon">' + icon(d.key, 28) + '</div><h4>' + esc(d.name) + '</h4><div>' + esc(r.message) + '</div></div>';
      return;
    }
    if (r.kind === 'purchasing') drawPurchasing(r, d);
    else if (r.kind === 'hr' && window.HRM) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + '</span></div>' + window.HRM.dashHtml(r);
    else if (r.kind === 'quality' && window.QAM) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + ' · ข้อร้องเรียนลูกค้า</span></div>' + window.QAM.dashHtml(r, false);
    else if (r.kind === 'accounting' && window.ACC) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + ' · ออเดอร์ 7-11 (ตามวันที่สั่ง)</span></div><div class="a7band in">⬇ รับ (เงินเข้า)</div>' + window.ACC.dashHtml(r);
    else if (r.kind === 'rd' && window.RDM) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + ' · ผลิตภัณฑ์ใหม่ / คู่ค้า</span></div>' + window.RDM.dashHtml(r);
    else if (r.kind === 'cost' && window.COSTM) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>ข้อมูลปัจจุบัน (ไม่ขึ้นกับช่วงวันที่) · ราคาล่าสุดจากฝ่ายจัดซื้อ</span></div>' + window.COSTM.dashHtml(r);
    else if (r.kind === 'production' && window.PRDM) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + ' · Yield / ของเสีย / เสร็จตามกำหนด</span></div>' + window.PRDM.dashHtml(r);
    else if (r.kind === 'maintenance' && window.MNTM) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + ' · แจ้งซ่อม / PM / อะไหล่</span></div>' + window.MNTM.dashHtml(r);
    else if (r.kind === 'graphic' && window.GDM && window.GDM.dashHtml) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + ' · งานออกแบบฉลาก & สินค้า / Artwork โฆษณา</span></div>' + window.GDM.dashHtml(r, { from: r.from, to: r.to });   // ตัววาดเดียวกับหน้าฝ่าย (ดูอย่างเดียว · ผู้ใช้ขอ 1/12/69)
    else if (r.kind === 'logistics' && window.LOGM && window.LOGM.dashHtml) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + ' · สต๊อกการ์ดคลังวัสดุ (FM-WH-01-01)</span></div>' + window.LOGM.dashHtml(r, { from: r.from, to: r.to });   // ตัววาดเดียวกับหน้าฝ่าย (ดูอย่างเดียว · ผู้ใช้ขอ 1/12/69)
    else if (r.kind === 'safety' && window.SHE) $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + '</span></div>' + window.SHE.dashHtml(r);
    extras(r);
  }

  // ฝ่ายบัญชี: รับ (7-11 · เปรียบเทียบ · สรุปรายเดือน) แล้วจึง จ่าย — เรียงเหมือนหน้าฝ่าย (ผู้ใช้ขอ 22/11/69)
  // ส่วนที่เพิ่มในหน้าฝ่ายภายหลัง (ผู้ใช้ขอ 19/11/69): จัดซื้อ = ราคาปรับขึ้น · QA = ค่าใช้จ่าย · บัญชี = เปรียบเทียบยอด + สรุปรายเดือนทุกบริษัท
  // ส่วนเสริมใต้ตัวสรุปหลัก: วางกรอบทุกส่วนตามลำดับก่อน แล้วแต่ละส่วนขึ้นเมื่อโหลดเสร็จ (execPart · ผู้ใช้ขอ 22/11/69)
  // ผลที่โหลดแล้วเก็บไว้ใน r (X.data) จึงไม่โหลดซ้ำเมื่อกลับมาหน้าเดิม
  var PART_TITLE = {
    rises: 'ราคาปรับขึ้น แยกตามสินค้า',
    vendorInfo: 'ตารางเทียบราคาผู้ขาย <small class="muted">(ข้อมูลปัจจุบัน ไม่ขึ้นกับช่วงวันที่)</small>',
    cost: function (r) { return 'ค่าใช้จ่าย QA ปี ' + (+String(r.to).slice(0, 4) + 543) + ' <small class="muted">(ค่าตรวจวิเคราะห์ · ค่าใช้จ่ายอื่น · ชดเชยลูกค้า)</small>'; },
    compare: 'เปรียบเทียบยอดสั่งซื้อ แยกบริษัท / สินค้า',
    monthly: 'สรุปรายเดือน ทุกบริษัท',
    payables: 'การจ่าย (ค่าใช้จ่ายตามรอบจ่าย) <small class="muted">(ช่วงเวลาเลือกในกล่องนี้)</small>',
    budget: 'Dashboard งบประมาณ <small class="muted">(งบกำไรขาดทุนประมาณการรายเดือน · ไม่ขึ้นกับช่วงวันที่)</small>'
  };
  function drawPart(r, name, data, box) {
    var range = dd(r.from) + ' – ' + dd(r.to);
    if (name === 'rises') box.innerHTML = data && data.ok && window.PUR && window.PUR.risesHtml ? '<div class="panel pbox">' + window.PUR.risesHtml(data, range) + '</div>' : '<div class="panel muted">ไม่มีข้อมูล</div>';
    else if (name === 'vendorInfo') box.innerHTML = data && window.PUR && window.PUR.vendorDashHtml ? '<div class="panel pbox">' + window.PUR.vendorDashHtml(data.vendors, data.mats, data.today, { part: 'compare' }).replace(/^<div class="prh"><h4>[\s\S]*?<\/h4><\/div>/, '') + '</div>' : '';
    else if (name === 'cost') box.innerHTML = data && window.QAM && window.QAM.costHtml ? window.QAM.costHtml(data, +String(r.to).slice(0, 4)) : '';
    else if (name === 'compare') { box.innerHTML = '<div class="panel pbox a7cmp"><div class="xcmp"></div></div>'; if (window.ACC && window.ACC.mountCmp) window.ACC.mountCmp(box.querySelector('.xcmp'), data); }
    else if (name === 'monthly') { box.innerHTML = '<div class="xmon"></div>'; if (window.ACC && window.ACC.mountMonthly) window.ACC.mountMonthly(box.querySelector('.xmon'), data); }
    else if (name === 'payables') { box.innerHTML = '<div class="xap"></div>'; if (window.ACCAP && window.ACCAP.mountDash) window.ACCAP.mountDash(box.querySelector('.xap'), data, {}); }
    else if (name === 'budget') { box.innerHTML = '<div class="xbud"></div>'; if (window.ACCBUD) window.ACCBUD.mount(box.querySelector('.xbud'), data, {}); }   // ตัววาดเดียวกับหน้าฝ่ายบัญชี (ผู้ใช้ขอ 3/12/69)
  }
  function extras(r) {
    var out = $('xOut'); if (!out) return;
    var parts = r.parts || ['rises', 'vendorInfo', 'cost', 'compare', 'monthly', 'payables', 'budget'].filter(function (n) { return r[n]; });
    var mine = X.seq;
    parts.forEach(function (name) {
      if (name === 'payables') { var pb = document.createElement('div'); pb.className = 'a7band out'; pb.textContent = '⬆ จ่าย (เงินออก)'; out.appendChild(pb); }
      if (name === 'budget') { var bb = document.createElement('div'); bb.className = 'a7band bud'; bb.textContent = '📊 งบประมาณประจำปี'; out.appendChild(bb); }
      var t = PART_TITLE[name], el = document.createElement('div');
      el.innerHTML = '<h4 class="xsec">' + (typeof t === 'function' ? t(r) : t || name) + '</h4><div class="xpart"></div>';
      out.appendChild(el);
      var box = el.querySelector('.xpart');
      var put = function (data) { try { drawPart(r, name, data, box); } catch (e) { box.innerHTML = '<div class="a7msg bad">แสดงส่วนนี้ไม่ได้: ' + esc(e.message || e) + '</div>'; } };
      if (r[name] !== undefined) return put(r[name]);
      box.innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังโหลด…</div>';
      call('execPart', state.token, X.q.dept, name, r.from, r.to).then(function (x) {
        if (!x.ok) throw new Error(x.error || 'โหลดไม่ได้');
        r[name] = x.data;
        if (mine === X.seq && box.isConnected) put(x.data);
      }).catch(function (e) {
        if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
        if (box.isConnected) box.innerHTML = '<div class="a7msg bad">โหลดส่วนนี้ไม่ได้: ' + esc(e.message || e) + '</div>';
      });
    });
    if (r.extraError) { var er = document.createElement('div'); er.innerHTML = '<div class="a7msg bad">บางส่วนโหลดไม่ได้: ' + esc(r.extraError) + '</div>'; out.appendChild(er); }
  }

  // ---------- ฝ่ายจัดซื้อ & สต๊อก ----------
  function drawPurchasing(r, d) {
    var k = r.kpi;
    var tile = function (v, label, color, sub) { return '<div class="kpi" style="--k:' + color + '"><b>' + v + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
    var html = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + dd(r.from) + ' – ' + dd(r.to) + '</span></div>'
      + (r.insights ? insights(r.insights, tile) : '')
      + '<h4 class="xsec">สต๊อกวัตถุดิบ</h4>'
      + '<div class="kpis xk">'
      + tile(n3(k.inCount), 'รายการรับเข้า', IN_C, r.hasPrices ? 'มูลค่า ' + baht(k.inValue) : '')
      + tile(n3(k.outCount), 'รายการจ่ายออก', OUT_C, r.hasPrices ? 'มูลค่า ' + baht(k.outValue) : (k.returns ? 'ส่งคืนผู้ขาย ' + k.returns : ''))
      + tile(k.poCount + ' ใบ', 'ใบสั่งซื้อ (PO)', '#2563eb', baht(k.poTotal) + ' · ชำระแล้ว ' + baht(k.poPaid))
      + tile(k.prCount + ' ใบ', 'ใบขอซื้อ (PR)', '#7c3aed', baht(k.prTotal) + (k.prDraft ? ' · รออนุมัติ ' + k.prDraft : ''))
      + '</div><div class="kpis xk">'
      + tile(baht(k.unpaidTotal), 'ค้างชำระผู้ขาย (ทั้งหมด)', k.unpaidTotal ? '#b45309' : '#64748b', k.overdueCount ? 'เลยกำหนด ' + k.overdueCount + ' ใบ' : 'ไม่มีเลยกำหนด')
      + tile(k.waitingCount, 'PO รอรับของ', '#0891b2', '')
      + tile(k.low, 'สินค้าที่ต้องจัดซื้อ (ต่ำกว่า Minimum)', k.low ? '#dc2626' : '#64748b', 'จาก ' + k.materials + ' วัตถุดิบ')
      + tile(k.expiring, 'LOT ใกล้หมดอายุ (30 วัน)', k.expiring ? '#d97706' : '#64748b', k.qcFail ? 'QC ไม่ผ่านในช่วงนี้ ' + k.qcFail : '')
      + '</div>';
    html += '<div class="panel xchart"><div class="xch"><b>รับเข้า / จ่ายออก ' + (r.days.length > 62 ? 'รายเดือน' : 'รายวัน') + ' (จำนวนรายการ)</b>'
      + '<span class="xleg"><i style="background:' + IN_C + '"></i>รับเข้า<i style="background:' + OUT_C + '"></i>จ่ายออก</span></div>' + barChart(r) + '</div>';
    var maxTop = Math.max.apply(null, r.top.map(function (t) { return t.count; }).concat([1]));
    html += '<div class="pgrid">'
      + box('วัตถุดิบที่เบิกบ่อย (Top 10)', r.top.map(function (t) {
        return '<div class="xbar" title="' + esc(t.name) + ': ' + t.count + ' ครั้ง · ' + n3(t.qty) + ' ' + esc(t.unit) + '"><span class="xn">' + esc(t.name) + '</span><span class="xtrack"><span style="width:' + Math.max(3, t.count / maxTop * 100) + '%"></span></span><span class="xv">' + t.count + ' ครั้ง<small>' + n3(t.qty) + ' ' + esc(t.unit) + '</small></span></div>';
      }), 'ไม่มีการจ่ายออกในช่วงนี้')
      + box('ค้างชำระผู้ขาย', r.unpaid.map(function (x) {
        return '<div class="li"><span>' + esc(x.docNo) + ' · ' + esc(x.vendorName) + '</span><b class="' + (x.overdue ? 'neg' : '') + '">' + baht(x.due) + '</b><small>ครบกำหนด ' + dd(x.dueDate) + (x.overdue ? ' (เลยกำหนด)' : '') + '</small></div>';
      }), 'ไม่มียอดค้างชำระ')
      + box('สินค้าที่ต้องจัดซื้อ (ต่ำกว่า Minimum)', r.low.map(function (x) {
        return '<div class="li"><span>' + esc(x.name) + '</span><b class="' + (x.balance < 0 ? 'neg' : 'warn') + '">' + n3(x.balance) + ' ' + esc(x.unit) + '</b><small>' + (x.minStock === '' ? 'ยอดติดลบ — ควรนับสต๊อกจริง' : 'Minimum ' + n3(x.minStock)) + '</small></div>';
      }), 'ไม่มี')
      + box('LOT ใกล้หมดอายุ', r.expiring.map(function (x) {
        return '<div class="li"><span>' + esc(x.name) + ' <small>LOT ' + esc(x.lot) + '</small></span><b class="' + (x.left < 0 ? 'neg' : 'warn') + '">' + (x.left < 0 ? 'หมดอายุแล้ว' : 'อีก ' + x.left + ' วัน') + '</b><small>' + dd(x.expDate) + ' · เหลือ ' + n3(x.qty) + ' ' + esc(x.unit) + '</small></div>';
      }), 'ไม่มี LOT ที่หมดอายุใน 30 วัน')
      + box('PO รอรับของ', r.waiting.map(function (x) {
        return '<div class="li"><span>' + esc(x.docNo) + ' · ' + esc(x.vendorName) + '</span><b class="' + (x.late ? 'neg' : '') + '">ส่ง ' + dd(x.deliveryDate) + '</b><small>' + (x.late ? 'เลยวันส่งแล้ว' : '') + '</small></div>';
      }), 'ไม่มี PO ค้างรับ')
      + '</div>';
    $('xOut').innerHTML = html;
  }
  // ฝ่ายขาย: เปิด Meeting Dashboard ทั้งหน้าในกรอบ · ส่งตั๋วผู้บริหารให้ทาง postMessage (ไม่ต้องใส่รหัสซ้ำ)
  var EMBED_ORIGIN = 'https://em-o-cha.github.io';
  function embed(d) {
    $('xOut').innerHTML = '<div class="xhead" style="--c:' + d.color + '"><span class="xi">' + icon(d.key, 20) + '</span><b>' + esc(d.name) + '</b><span>' + esc(d.en) + '</span></div>'
      + '<div class="xframe"><iframe id="xFrame" title="' + esc(d.en || d.name) + '" src="' + esc(d.embed + (window.LANG === 'en' ? (d.embed.indexOf('?') < 0 ? '?' : '&') + 'lang=en' : '')) + '"></iframe></div>';
  }
  // สลับภาษา (EN / ไทย) ขณะเปิดแท็บฝ่ายขาย / ฝ่ายการตลาด → เปิดกรอบใหม่ด้วยภาษาที่เลือก (ผู้ใช้ขอ 28/11/69)
  window.addEventListener('deptlang', function () { if ($('xFrame') && curDept().embed) embed(curDept()); });
  // หน้าในกรอบขอให้แปลข้อความที่ไม่มีในคำแปล (ชื่อสินค้า ผล AI) → deptTranslate (Google Translate) ด้วยตั๋วของหน้านี้
  function mtReply(ev) {
    var texts = (ev.data.texts || []).slice(0, 60).filter(function (t) { return typeof t === 'string' && t.length <= 1500; });
    if (!texts.length || !state.token || window.LANG !== 'en') return;
    call.quiet = true; var pr = call('deptTranslate', state.token, texts); call.quiet = false;
    pr.then(function (r) { try { ev.source.postMessage({ deptI18n: 'mtr', id: ev.data.id, tr: (r && r.tr) || {} }, ev.origin); } catch (e) {} }, function () {});
  }
  // ฝ่ายการตลาด: Marketing Command Center เป็นเว็บแอป Apps Script (หน้าเว็บอยู่ในกรอบย่อยของ googleusercontent)
  // เปิดในกรอบ = ดูอย่างเดียว (ตั๋วผู้บริหารส่งให้ทาง postMessage) · รับเฉพาะข้อความความสูงจากกรอบที่อยู่ใต้ xFrame ของเรา (ไม่ส่งตั๋วผู้บริหารให้)
  var GAS_ORIGIN = /^https:\/\/[a-z0-9-]+-script\.googleusercontent\.com$/;
  function fromFrame(src, f) {
    for (var w = src, i = 0; w && i < 4; i++) { if (w === f.contentWindow) return true; try { if (w === w.parent) break; w = w.parent; } catch (e) { break; } }
    return false;
  }
  window.addEventListener('message', function (ev) {
    var f = $('xFrame');
    if (!f || !ev.data) return;
    if (ev.data.deptI18n === 'mt' && ((ev.origin === EMBED_ORIGIN && ev.source === f.contentWindow) || (GAS_ORIGIN.test(ev.origin) && fromFrame(ev.source, f)))) return mtReply(ev);
    if (ev.origin === EMBED_ORIGIN && ev.source === f.contentWindow) {
      if (ev.data.type === 'meeting-ready' && state.token) f.contentWindow.postMessage({ type: 'exec-token', token: state.token }, EMBED_ORIGIN);
      if (ev.data.type === 'meeting-height') f.style.height = Math.max(600, Number(ev.data.h) || 0) + 'px';
      return;
    }
    if (GAS_ORIGIN.test(ev.origin) && fromFrame(ev.source, f)) {
      if (ev.data.type === 'mkt-height') f.style.height = Math.max(700, Number(ev.data.h) || 0) + 'px';
      // ฝ่ายการตลาดต้องเข้าระบบแล้ว (6/12/69): ส่งตั๋วผู้บริหารให้ → ตรวจกับ execVerify → ดูอย่างเดียว
      if (ev.data.type === 'mkt-ready' && state.token) { try { ev.source.postMessage({ type: 'exec-token', token: state.token }, ev.origin); } catch (e) {} }
    }
  });

  // คำถามผู้บริหาร 6 ข้อ (ข้อมูลจาก purInsights_ ใน PurchasingPlus.gs)
  function insights(x, tile) {
    var s = x.spend, ch = s.changePct;
    var pNm = (s.prevMonths || 1) > 1 ? s.prevMonths + ' เดือนก่อนหน้า' : 'เดือนก่อน', pRng = ''; if (s.prevFrom && s.prevTo) { var pa = dd(s.prevFrom), pb = dd(s.prevTo); if (pa.slice(-3) === pb.slice(-3)) pa = pa.slice(0, -3); pRng = ' (' + pa + ' – ' + pb + ')'; }   // บอกช่วงก่อนให้ชัด (ผู้ใช้ขอ 29/11/69)
    var chTxt = (ch === '' ? '' : (ch > 0 ? '▲ ' : ch < 0 ? '▼ ' : '') + Math.abs(ch) + '% จาก' + pNm + ' · ') + pNm + pRng + ' · ' + (ch === '' ? 'ไม่มีข้อมูล' : baht(s.prevTotal));
    var html = '<h4 class="xsec">1. ซื้อไปทั้งหมดกี่บาท?</h4><div class="kpis xk">'
      + tile(baht(s.poTotal), 'ยอดซื้อตาม PO (' + s.poCount + ' ใบ)', '#2563eb', chTxt)
      + tile(baht(s.invTotal), 'ยอดตามใบแจ้งหนี้ (' + s.invCount + ' ใบ)', '#7c3aed', 'ตามวันที่ในใบแจ้งหนี้')
      + tile(x.priceUp + ' / ' + x.priceDown, 'วัตถุดิบราคาขึ้น / ลง', x.priceUp ? '#dc2626' : '#64748b', 'ดูข้อ 2')
      + tile(baht(x.saveTotal), 'โอกาสประหยัด (ประมาณการ)', x.saveTotal ? '#16a34a' : '#64748b', 'ดูข้อ 6') + '</div>';
    html += '<div class="pgrid">'
      + box('2. ราคาซื้อเพิ่มขึ้นหรือลดลง?', x.priceChanges.map(function (p) {
        return '<div class="li"><span>' + esc(p.name) + (p.vendor ? ' <small>' + esc(p.vendor) + '</small>' : '') + '</span><b class="' + (p.pct > 0 ? 'neg' : 'pos') + '">' + (p.pct > 0 ? '▲ ' : '▼ ') + Math.abs(p.pct) + '%</b><small>' + baht2(p.from) + ' → ' + baht2(p.to) + ' ต่อ' + esc(p.unit || 'หน่วย') + ' · ' + dd(p.toDate) + '</small></div>';
      }), 'ไม่มีการเปลี่ยนราคาในช่วงนี้ (บันทึกราคาที่เมนู "วัตถุดิบ & ราคา")')
      + box('3. Supplier รายไหนส่งของช้า?', x.delivery.filter(function (v) { return v.late; }).map(function (v) {
        return '<div class="li"><span>' + esc(v.name) + '</span><b class="neg">ช้า ' + v.late + '/' + v.delivered + ' ครั้ง</b><small>ส่งตรงเวลา ' + v.onTimeRate + '% · ช้าเฉลี่ย ' + v.avgLateDays + ' วัน</small></div>';
      }).concat(x.overdue.map(function (o) {
        return '<div class="li"><span>' + esc(o.docNo) + ' · ' + esc(o.vendor) + '</span><b class="neg">เลยกำหนด ' + o.daysLate + ' วัน</b><small>ยังไม่ได้รับ' + (o.partial ? 'ครบ' : 'ของ') + ' · กำหนดส่ง ' + dd(o.deliveryDate) + '</small></div>';
      })), x.delivery.length ? 'ทุกรายส่งตรงเวลา 👍' : 'ยังไม่มีข้อมูลรับของตาม PO ในช่วงนี้')
      + box('4. ซื้อจาก Supplier รายใดมากเกินไปไหม?', x.vendorShare.map(function (v) {
        var hi = v.share >= 40;
        return '<div class="xbar" title="' + esc(v.name) + ': ' + baht(v.total) + '"><span class="xn">' + esc(v.name) + '</span><span class="xtrack"><span style="width:' + Math.max(3, v.share) + '%;background:' + (hi ? '#dc2626' : '#2563eb') + '"></span></span><span class="xv">' + v.share + '%<small>' + baht(v.total) + (hi ? ' · พึ่งพาสูง' : '') + '</small></span></div>';
      }).concat(x.singleSource.length ? ['<div class="xsub">วัตถุดิบที่ซื้อจากผู้ขายรายเดียว (12 เดือน)</div>'].concat(x.singleSource.slice(0, 8).map(function (m) {
        return '<div class="li"><span>' + esc(m.name) + '</span><b>' + baht(m.spend) + '</b><small>' + esc(m.vendor) + '</small></div>';
      })) : []), 'ยังไม่มี PO ในช่วงนี้')
      + box('5. PO ไหนยังค้าง?', x.openPOs.map(function (o) {
        var tags = (o.waitGoods ? '<span class="tag no">' + (o.partial ? 'รับบางส่วน' : 'รอรับของ') + '</span>' : '') + (o.unpaid ? '<span class="tag ' + (o.overduePay ? 'lock' : 'code') + '">' + (o.overduePay ? 'เลยกำหนดจ่าย' : 'ค้างจ่าย ' + baht(o.due)) + '</span>' : '');
        return '<div class="li"><span>' + esc(o.docNo) + ' · ' + esc(o.vendor) + '</span><b>' + baht(o.total) + '</b><small>สั่ง ' + dd(o.orderDate) + (o.deliveryDate ? ' · ส่ง ' + dd(o.deliveryDate) : '') + (o.dueDate ? ' · ครบกำหนดจ่าย ' + dd(o.dueDate) : '') + '<br>' + tags + '</small></div>';
      }), 'ไม่มี PO ค้าง')
      + '</div>'
      + '<div class="panel pbox xopp"><h4>6. มีโอกาสลดต้นทุนตรงไหนอีกบ้าง? ' + (x.saveTotal ? '<span class="pos">ประมาณการประหยัดได้ ' + baht(x.saveTotal) + '</span>' : '') + '</h4>'
      + (x.opportunities.length ? x.opportunities.map(function (o) {
        return '<div class="li"><span>' + esc(o.title) + '</span><b class="pos">' + (o.amount ? baht(o.amount) : '') + '</b><small>' + esc(o.detail) + '</small></div>';
      }).join('') : '<div class="muted">ยังไม่พบ — ระบบจะเทียบราคาที่จ่ายกับราคาต่ำสุดที่เคยได้ (PO / ประวัติราคา / ใบเสนอราคา) และการเลือกผู้ขายที่ไม่ใช่ราคาต่ำสุด</div>') + '</div>'
      + (x.rfq ? rfqBlock(x) : '')
      + (x.missingVendor || x.missingDelivery ? '<div class="note" style="margin-bottom:14px">⚠ ข้อมูลยังไม่ครบ: PO ในช่วงนี้ ' + (x.missingVendor ? x.missingVendor + ' ใบไม่ได้เลือกผู้ขายจากรายชื่อ ' : '') + (x.missingDelivery ? x.missingDelivery + ' ใบไม่มีวันที่ส่งของ ' : '') + '— รายงานข้อ 3–4 จะไม่ครบ</div>' : '');
    return html;
  }
  // 7. การเปรียบเทียบราคา (เมนู "เปรียบเทียบราคา" ของฝ่ายจัดซื้อ)
  function rfqBlock(x) {
    var r = x.rfq, tile = function (v, label, color, sub) { return '<div class="kpi" style="--k:' + color + '"><b>' + v + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
    var html = '<h4 class="xsec">7. การเปรียบเทียบราคา</h4><div class="kpis xk">'
      + tile(r.total + ' เรื่อง', 'เปรียบเทียบราคา', '#0891b2', 'ตัดสินแล้ว ' + r.decided + ' · รอตัดสิน ' + r.open)
      + tile(baht(r.saved), 'ประหยัดได้จากการเปรียบเทียบ', r.saved ? '#16a34a' : '#64748b', 'เทียบกับใบเสนอราคาที่แพงที่สุด')
      + tile(r.cheapest + ' / ' + r.decided, 'เลือกราคาต่ำสุด', r.notCheapest ? '#d97706' : '#16a34a', r.notCheapest ? 'ไม่ใช่ต่ำสุด ' + r.notCheapest + ' เรื่อง (จ่ายเพิ่ม ' + baht(r.extra) + ')' : 'เลือกราคาต่ำสุดทุกเรื่อง')
      + tile(r.poWithRfq + ' / ' + r.poCount, 'PO ที่ผ่านการเปรียบเทียบราคา', '#7c3aed', 'เฉลี่ย ' + r.avgQuotes + ' ผู้ขายต่อเรื่อง') + '</div>';
    html += '<div class="panel pbox xopp"><h4>รายการเปรียบเทียบราคา</h4>' + (x.rfqList.length ? x.rfqList.map(function (q) {
      return '<div class="li"><span>' + esc(q.title) + ' <small>' + q.quotes + ' ผู้ขาย' + (q.poNo ? ' · PO ' + esc(q.poNo) : '') + '</small></span>'
        + (q.decided ? '<b class="' + (q.cheapest ? 'pos' : 'warn') + '">' + baht(q.winTotal) + '</b>' : '<b class="muted">รอตัดสิน</b>')
        + '<small>' + (q.decided ? 'เลือก ' + esc(q.winner) + (q.cheapest ? ' (ราคาต่ำสุด)' : ' · แพงกว่าต่ำสุด ' + baht(q.extra) + (q.reason ? ' · เหตุผล: ' + esc(q.reason) : '')) + (q.saved ? ' · ประหยัด ' + baht(q.saved) : '')
          : q.quotes ? 'ราคาต่ำสุด ' + baht(q.minTotal) + ' · สูงสุด ' + baht(q.maxTotal) : 'ยังไม่มีใบเสนอราคา') + '</small></div>';
    }).join('') : '<div class="muted">ยังไม่มีการเปรียบเทียบราคาในช่วงนี้ — ฝ่ายจัดซื้อใช้เมนู "เปรียบเทียบราคา" ก่อนออก PO</div>') + '</div>';
    return html;
  }
  function baht2(v) { return '฿' + Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  function box(title, rows, empty) { return '<div class="panel pbox"><h4>' + title + '</h4>' + (rows.length ? rows.join('') : '<div class="muted">' + empty + '</div>') + '</div>'; }

  // กราฟแท่งคู่ รับเข้า/จ่ายออก (รวมเป็นรายเดือนเมื่อช่วงยาวกว่า 62 วัน) · ชี้/แตะแท่งเพื่อดูตัวเลข
  function barChart(r) {
    var rows = [], i, map = {};
    var monthly = r.days.length > 62 || (new Date(r.to) - new Date(r.from)) / 864e5 > 62;
    if (monthly) {
      r.days.forEach(function (x) { var m = x.date.slice(0, 7); (map[m] = map[m] || { label: m, inN: 0, outN: 0 }); map[m].inN += x.inN; map[m].outN += x.outN; });
      for (var c = r.from.slice(0, 7); c <= r.to.slice(0, 7); c = shift(c + '-01', 32).slice(0, 7)) rows.push(map[c] || { label: c, inN: 0, outN: 0 });
      rows.forEach(function (x) { x.tip = TH_M[+x.label.slice(5) - 1] + ' ' + x.label.slice(0, 4); x.short = TH_M[+x.label.slice(5) - 1]; });
    } else {
      r.days.forEach(function (x) { map[x.date] = x; });
      for (var dt = r.from; dt <= r.to; dt = shift(dt, 1)) { var x = map[dt] || { date: dt, inN: 0, outN: 0 }; rows.push({ label: dt, inN: x.inN, outN: x.outN, tip: dd(dt), short: String(+dt.slice(8)) }); }
    }
    if (!rows.length) return '<div class="muted">ไม่มีข้อมูล</div>';
    var max = Math.max.apply(null, rows.map(function (x) { return Math.max(x.inN, x.outN); }).concat([1]));
    var W = 760, H = 220, padL = 34, padB = 26, padT = 8, cw = (W - padL) / rows.length, bw = Math.max(2, Math.min(18, cw / 2 - 2));
    var step = Math.pow(10, Math.floor(Math.log10(max))), nice = Math.ceil(max / step) * step, ticks = [0, nice / 2, nice];
    var y = function (v) { return H - padB - (v / nice) * (H - padB - padT); };
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="xsvg" role="img" aria-label="กราฟรับเข้าและจ่ายออก">';
    ticks.forEach(function (t) { svg += '<line x1="' + padL + '" x2="' + W + '" y1="' + y(t) + '" y2="' + y(t) + '" stroke="#e2e8f0"/><text x="' + (padL - 6) + '" y="' + (y(t) + 4) + '" text-anchor="end" class="xax">' + n3(t) + '</text>'; });
    var every = Math.ceil(rows.length / 16);
    rows.forEach(function (x, i2) {
      var cx = padL + cw * i2 + cw / 2;
      var bar = function (v, dx, col, name) {
        if (!v) return '';
        var top = y(v), h = H - padB - top, r2 = Math.min(4, bw / 2, h);
        return '<path d="M' + (cx + dx) + ',' + (H - padB) + 'v' + (-(h - r2)) + 'q0,' + (-r2) + ' ' + r2 + ',' + (-r2) + 'h' + (bw - 2 * r2) + 'q' + r2 + ',0 ' + r2 + ',' + r2 + 'v' + (h - r2) + 'z" fill="' + col + '"/>';
      };
      svg += '<g class="xcol"><rect x="' + (cx - cw / 2) + '" y="' + padT + '" width="' + cw + '" height="' + (H - padB - padT) + '" fill="transparent"/>'
        + bar(x.inN, -bw - 1, IN_C) + bar(x.outN, 1, OUT_C)
        + '<title>' + x.tip + '\nรับเข้า ' + x.inN + ' รายการ\nจ่ายออก ' + x.outN + ' รายการ</title></g>';
      if (i2 % every === 0) svg += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle" class="xax">' + x.short + '</text>';
    });
    return svg + '</svg>';
  }

  var css = document.createElement('style');
  css.textContent = [
    '.page-head .xh3 .xh3t{flex:1;min-width:0}.xpres{margin-left:auto;display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:8px 14px;border-radius:11px;border:1.5px solid rgba(255,255,255,.7);background:rgba(255,255,255,.16);color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}.xpres:hover{background:rgba(255,255,255,.3)}.xpres:focus-visible{outline:3px solid #fff;outline-offset:2px}.xpres .ic{width:18px!important;height:18px!important;padding:0!important;background:none!important}',
    '@media (max-width:560px){.xpres span{display:none}.xpres{padding:8px 10px}}',
    'body.xpresent .topbar,body.xpresent .side,body.xpresent .navback{display:none!important}body.xpresent .app{grid-template-columns:1fr!important}body.xpresent .main{padding:18px 26px 96px}body.xpresent .main .page-head{margin-bottom:14px}',
    '#xpBar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:6px;padding:7px;border-radius:999px;background:rgba(15,23,42,.88);color:#fff;box-shadow:0 10px 30px rgba(15,23,42,.35);transition:opacity .4s;max-width:calc(100vw - 24px)}#xpBar.dim{opacity:.18}#xpBar:hover,#xpBar:focus-within{opacity:1}',
    '#xpBar button{display:inline-flex;align-items:center;gap:6px;min-width:44px;min-height:44px;justify-content:center;border:0;border-radius:999px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:14px;cursor:pointer;padding:0 12px}#xpBar button:hover{background:rgba(255,255,255,.26)}#xpBar button:focus-visible{outline:3px solid #fff;outline-offset:1px}#xpBar .ic{width:20px;height:20px}',
    '#xpBar .xpn{display:flex;align-items:center;gap:8px;padding:0 10px;min-width:0}#xpBar .xpn i{width:12px;height:12px;border-radius:4px;flex:none}#xpBar .xpn b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34vw}#xpBar .xpn small{opacity:.75;font-size:12.5px;white-space:nowrap}#xpBar .xpsep{width:1px;height:26px;background:rgba(255,255,255,.25);margin:0 2px}#xpBar .xpout{background:#dc2626}#xpBar .xpout:hover{background:#b91c1c}',
    '@media (max-width:560px){#xpBar .xpout span,#xpBar .xpn small{display:none}#xpBar .xpn b{max-width:46vw}body.xpresent .main{padding:12px 12px 90px}}',
    '@media print{#xpBar,.xpres{display:none!important}}',
    '.page-head:has(> .xh3){background:var(--xc)!important;border:0}.page-head .xh3{color:#fff;display:flex;align-items:center;gap:10px}.page-head .xh3 .ic{width:34px!important;height:34px!important;padding:6px;border-radius:10px;background:rgba(255,255,255,.22);color:#fff}',
    '.xfilter{display:flex;flex-direction:column;gap:12px;margin-bottom:14px}.xdepts{display:flex;flex-wrap:wrap;gap:8px}',
    '.xdept{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:7px 12px;font-size:14px;color:var(--ink)}.xdept small{font-size:11px;color:var(--muted);margin-left:2px}',
    '.xdept .xi{color:var(--dc);display:inline-grid}.xdept .xi svg{width:18px;height:18px}.xdept.on{border-color:var(--dc);background:color-mix(in srgb,var(--dc) 12%,white);font-weight:600}',
    '.xdates{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}.xdates label{display:flex;flex-direction:column;font-size:12.5px;color:var(--muted);margin:0;gap:3px}.xdates input{padding:7px 10px;border:1.5px solid var(--line);border-radius:9px;font:inherit;font-size:14px}.xdates .pchips{margin:0}',
    '.xhead{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--c);color:#fff;border-radius:14px;padding:12px 16px;margin-bottom:12px;box-shadow:0 6px 18px rgba(15,23,42,.16)}.xhead .xi{color:#fff;display:inline-grid;place-items:center;width:34px;height:34px;border-radius:10px;background:rgba(255,255,255,.2)}.xhead b{font-size:17px;color:#fff}.xhead span:last-child{margin-left:auto;color:rgba(255,255,255,.92);font-size:13px;font-weight:600}',
    '.kpis.xk{grid-template-columns:repeat(4,1fr)}.kpi small{display:block;font-size:11.5px;color:var(--muted);margin-top:2px}',
    '.xchart{margin-bottom:14px}.xch{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}.xleg{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--muted)}.xleg i{width:10px;height:10px;border-radius:3px;display:inline-block;margin-left:8px}',
    '.xsvg{width:100%;height:auto;display:block}.xax{font-size:11px;fill:#64748b}.xcol:hover rect{fill:rgba(15,23,42,.05)}',
    '.xbar{display:grid;grid-template-columns:minmax(0,1.3fr) 1fr auto;gap:8px;align-items:center;padding:5px 0;border-top:1px solid var(--line);font-size:13.5px}.xn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.xtrack{height:10px;background:#f1f5f9;border-radius:99px;overflow:hidden}.xtrack span{display:block;height:100%;background:' + OUT_C + ';border-radius:99px}.xv{text-align:right;font-weight:600;white-space:nowrap}.xv small{display:block;font-weight:400;color:var(--muted);font-size:11px}',
    '.xframe{background:#fff;border-radius:14px;overflow:hidden;box-shadow:var(--shadow)}.xframe iframe{display:block;width:100%;height:900px;border:0}',
    '.xsec{margin:18px 0 8px;font-size:15px;background:rgba(255,255,255,.92);display:inline-block;padding:4px 12px;border-radius:9px;box-shadow:var(--shadow)}.xsub{font-size:12.5px;font-weight:600;color:var(--muted);margin:10px 0 2px}',
    '.xopp{margin:14px 0}.xopp h4{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.xopp h4 .pos{font-size:13px}.li .tag{margin-top:3px}',
    '@media (max-width:860px){.kpis.xk{grid-template-columns:repeat(2,1fr)}}'
  ].join('\n');
  document.head.appendChild(css);
})();
