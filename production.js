// ==================== ฝ่ายผลิต (PROD) ====================
// หน้าเว็บของโมดูล "production" — index.html เรียก PRDM.menus() / PRDM.render(page)
// ข้อมูลผ่าน API Prod.gs (prdLoad, prdSavePlans, ...) · กลุ่มงาน G2 งานผัด · G1 บรรจุลงซอง/ถ้วย · G3 บรรจุลงลัง
// หน้าหลัก "แผนผลิต / บันทึกผล": เช้าใส่แผน → ส่งแผนเข้า LINE · เย็นแต่ละกลุ่มใส่ผลจริง ปัญหา รูป → ส่งสรุปของกลุ่มตัวเอง
(function () {
  var H = window.PRDM = { data: null, loading: null, q: {}, day: null };
  Object.assign(ICONS, {
    flame: '<path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-4 2-5 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
    gear2: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>', back: '<path d="M19 12H5"/><path d="M11 18l-6-6 6-6"/>', chev: '<path d="M9 18l6-6-6-6"/>'
  });
  var MENUS = [
    { section: 'งานผลิต', tone: 'main' },
    { group: 'ประจำวัน', color: '#EA580C' },
    { id: 'p_day', label: 'แผนผลิต / บันทึกผล', ic: 'list' },
    { id: 'p_dash', label: 'ภาพรวม / Dashboard', ic: 'chart' },
    { id: 'p_bd', label: 'Breakdown เครื่องจักร', ic: 'gear2' },
    { group: 'สินค้า & Yield', color: '#2563EB' },
    { id: 'p_prod', label: 'สินค้า & มาตรฐาน Yield', ic: 'box' },
    { id: 'p_imp', label: 'นำเข้าไฟล์ Yield (Excel)', ic: 'upload' },
    { section: 'รายงาน & ตั้งค่า', tone: 'sys' },
    { id: 'p_set', label: 'ตั้งค่า / LINE', ic: 'gear' },
    { id: 'p_log', label: 'ประวัติการแก้ไข', ic: 'clock' }
  ];
  var GROUPS = [['G2', 'งานผัด', '#EA580C'], ['G1', 'บรรจุลงซอง/ถ้วย', '#2563EB'], ['G3', 'บรรจุลงลัง', '#16A34A']];
  var GNAME = { G2: 'งานผัด', G1: 'บรรจุลงซอง/ถ้วย', G3: 'บรรจุลงลัง' }, GCOLOR = { G2: '#EA580C', G1: '#2563EB', G3: '#16A34A' };
  var MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];

  // ---------- ตัวช่วย ----------
  function pad(n) { return ('0' + n).slice(-2); }
  function addDays(iso, n) { var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  // วันทำงานถัดไป (ข้ามเสาร์ / อาทิตย์ → วันจันทร์) — ตรงกับ prdNextWork_ ใน Prod.gs
  // เสาร์ / อาทิตย์ = วันทำงาน เมื่อตั้งไว้ (setting workDates) หรือมีแผนผลิตของวันนั้น (ผู้ใช้ขอ 24/11/69) — ตรงกับ prdIsWork_
  function wday(x) { var p = x.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getDay(); }
  function workMarked(d) { return String((H.data && H.data.settings && H.data.settings.workDates) || '').split(/[,\s]+/).indexOf(d) >= 0; }
  function hasPlans(d) { return ((H.data && H.data.plans) || []).some(function (x) { return x.date === d && x.status !== 'cancel'; }); }
  function isWork(d) { var w = wday(d); return (w !== 0 && w !== 6) || workMarked(d) || hasPlans(d); }
  function nextWork(iso) { var d = addDays(iso, 1); for (var k = 0; k < 7 && !isWork(d); k++) d = addDays(d, 1); return d; }
  function dd(iso) { if (!iso) return '-'; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? +p[2] + ' ' + MONTHS[+p[1] - 1] + ' ' + String(+p[0] + 543).slice(2) : esc(iso); }
  function dayName(iso) { var p = iso.split('-'); return 'วัน' + DAYS[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; }
  function list(s) { return String(s || '').split(/[,\n]/).map(function (x) { return x.trim(); }).filter(String); }
  function num(v) { if (v === '' || v == null) return ''; var n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : ''; }
  function fmt(n, d) { return n === '' || n == null || isNaN(n) ? '-' : Number(n).toLocaleString('th-TH', { maximumFractionDigits: d == null ? 2 : d }); }
  function on(sel, ev, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }
  function S_() { return H.data.settings; }
  function target(p) { var t = p && p.target !== '' && p.target != null ? Number(p.target) : NaN; return isFinite(t) && t > 0 ? t : (Number(S_().target) || 85); }
  function prodOf(id) { return H.data.products.filter(function (p) { return p.id === id; })[0]; }
  function me() { try { return localStorage.getItem('prd_by') || ''; } catch (e) { return ''; } }
  function setMe(v) { try { localStorage.setItem('prd_by', v); } catch (e) {} var l = document.querySelector('.xme'); if (l) l.classList.toggle('need', !v); }
  // ต้องเลือกผู้บันทึกก่อนส่ง LINE (ชื่อขึ้นในการ์ดเป็น "รายงานโดย …" — ผู้ใช้ขอให้บังคับ 23/11/69)
  function needMe() {
    if (me()) return false;
    var l = document.querySelector('.xme'), sel = $('dMe');
    if (l) { l.classList.add('need', 'shake'); setTimeout(function () { l.classList.remove('shake'); }, 600); l.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    if (sel) sel.focus();
    toast('เลือกชื่อ "ผู้บันทึก" ก่อนส่ง — ชื่อจะขึ้นในการ์ด LINE ว่า รายงานโดย …');
    return true;
  }
  // ช่องผู้บันทึก: เลือกจากรายชื่อ (ตั้งค่า → รายชื่อผู้บันทึก) หรือ "＋ เพิ่มชื่อใหม่" แล้วชื่อนั้นเข้ารายชื่อให้ทุกเครื่อง (ผู้ใช้ขอ 21/11/69)
  function meOpts() {
    var names = list(S_().people), cur = me();
    if (cur && names.indexOf(cur) < 0) names.push(cur);
    return '<option value=""' + (cur ? '' : ' selected') + '>— เลือกชื่อ —</option>' + names.map(function (n) { return '<option value="' + esc(n) + '"' + (n === cur ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('')
      + '<option value="__add">＋ เพิ่มชื่อใหม่…</option>';
  }
  function addPerson() {
    wide({ icon: 'users', title: 'เพิ่มชื่อผู้บันทึก', sub: 'ชื่อนี้จะอยู่ในรายชื่อให้เลือกได้ทุกเครื่อง (ลบ / แก้ได้ที่เมนู ตั้งค่า)', ok: 'เพิ่มชื่อ',
      body: '<div class="pf full"><label for="nmNew">ชื่อ</label><input id="nmNew" maxlength="40" placeholder="เช่น ชื่อเล่น หรือชื่อจริง" autocomplete="off"></div>',
      check: function () { var v = $('nmNew').value.trim(); return !v ? 'พิมพ์ชื่อก่อน' : /[,\n]/.test(v) ? 'ชื่อห้ามมีเครื่องหมาย ,' : ''; },
      submit: function () {
        var v = $('nmNew').value.trim(), names = list(S_().people);
        var done = function () { setMe(v); closeModal(); if ($('dMe')) $('dMe').innerHTML = meOpts(); toast('ผู้บันทึก: ' + v); };
        if (names.indexOf(v) >= 0) { done(); return; }
        return call('prdSaveSettings', state.token, { people: names.concat([v]).join(', ') }).then(function (r) {
          if (!r.ok) return r.error || 'บันทึกชื่อไม่ได้';
          H.data.settings = r.settings; done();
        });
      } });
  }
  function wide(cfg) { cfg.wide = true; cfg.color = cfg.color || state.dept.color; openModal(cfg); }
  // แผน = จำนวน + หน่วย (ตรงกับ prdPlanUnit_ / prdPlanText_ ใน Prod.gs): G1/G2 จำนวนอยู่ใน planBatch (เริ่มต้น batch) · G3 อยู่ใน planQty (เริ่มต้น ลัง)
  function planUnit(x) { return String(x.planUnit || '').trim() || (x.grp === 'G3' ? 'ลัง' : 'batch'); }
  function isBatch(u) { return /^batch$/i.test(String(u || '').trim()); }
  // น้ำหนัก: เลือก กก. / กรัม ได้ทุกช่อง (ชีตเก็บเป็น กก. — แปลงไป-กลับให้) · ตรงกับ prdToKg_ / prdBatches_ ใน Prod.gs
  var W = { 'กก.': 1, 'กรัม': 0.001 }, WFIELDS = [['rawKg', 'rawUnit'], ['fryKg', 'fryUnit'], ['coolKg', 'coolUnit'], ['lossKg', 'lossKgUnit']];
  function wUnit(u) { return W[String(u || '').trim()] ? String(u).trim() : 'กก.'; }
  function kgOf(v, u) { v = num(v); return v === '' ? '' : v * W[wUnit(u)]; }
  function batchesOf(n, unit, p) {
    n = num(n); if (n === '') return '';
    if (!String(unit || '').trim() || isBatch(unit)) return n;
    if (W[String(unit).trim()] && p && Number(p.rawKg) > 0) return kgOf(n, unit) / Number(p.rawKg);
    return '';
  }
  function planText(x) { var n = x.grp === 'G3' ? x.planQty : x.planBatch; return n === '' || n == null ? '' : fmt(n) + ' ' + planUnit(x); }
  // ผลคำนวณของรายการ (ตรงกับ prdCalc_ ใน Prod.gs)
  function calc(x) {
    var p = prodOf(x.productId), base = num(x.coolKg) !== '' ? kgOf(x.coolKg, x.coolUnit) : kgOf(x.fryKg, x.fryUnit), raw = kgOf(x.rawKg, x.rawUnit);
    var y = x.grp === 'G2' && raw && base !== '' ? Math.round(base / raw * 10000) / 100 : '';
    var pu = planUnit(x), same = p && num(x.planBatch) !== '' && pu === String(p.unit || '').trim();
    // จำนวน batch ตามสัดส่วน: ทำจริงก่อน (มาตรฐานวัตถุดิบ) · ช่วงที่ควรได้คิดจากแผน (ไม่เปลี่ยนตามที่กรอกผล)
    var b = batchesOf(x.actBatch, x.actBatchUnit, p); if (b === '') b = batchesOf(x.planBatch, pu, p);
    var eb = batchesOf(x.planBatch, pu, p); if (eb === '' && !same) eb = batchesOf(x.actBatch, x.actBatchUnit, p);
    var lo = p && x.grp === 'G2' ? (same ? num(x.planBatch) : eb !== '' && p.qtyMin !== '' ? Math.round(p.qtyMin * eb) : '') : '', hi = p && x.grp === 'G2' ? (same ? num(x.planBatch) : eb !== '' && p.qtyMax !== '' ? Math.round(p.qtyMax * eb) : '') : '';
    var q = num(x.actQty), qs = q === '' || lo === '' ? '' : q < lo ? 'low' : q > hi ? 'high' : 'ok';
    return { yieldPct: y, lossPct: y === '' ? '' : Math.round((100 - y) * 100) / 100, target: target(p), expMin: lo, expMax: hi, qtyState: qs, rawStd: p && p.rawKg !== '' && b !== '' ? Math.round(p.rawKg * b / W[wUnit(x.rawUnit)] * 1000) / 1000 : '', batches: b, ebatches: eb, unit: x.unit || (p && p.unit) || 'ชิ้น', punit: (p && p.unit) || 'ชิ้น', usedFry: num(x.coolKg) === '' && num(x.fryKg) !== '' };
  }
  // กำหนดเสร็จ: G2 ภายในวันผลิต · G1 / G3 ไม่เกิน 3 วัน (ตรงกับ prdDeadline_ ใน Prod.gs)
  function deadline(x) { var p = String(x.date || '').split('-'), n = x.grp === 'G2' ? 0 : 3; if (p.length !== 3 || !n) return x.date; var t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return t.toISOString().slice(0, 10); }
  function finState(x) { var dl = deadline(x); return x.finishDate ? (x.finishDate <= dl ? 'ok' : 'late') : (H.data.today > dl ? 'over' : 'wait'); }
  function finHtml(i, x) {
    var fs = finState(x), dl = deadline(x), causes = list(S_().lateCauses), other = x._lcO || (x.lateCause && causes.indexOf(x.lateCause) < 0);
    var head = fs === 'ok' ? '<b class="ok">✓ เสร็จตามกำหนด</b>' : fs === 'wait' ? '<b>กำหนดเสร็จ ' + dd(dl) + '</b><small>' + (x.grp === 'G2' ? 'ต้องเสร็จภายในวันผลิต' : 'ไม่เกิน 3 วันหลังวันผลิต') + ' · เสร็จแล้วให้เลือกวันที่เสร็จ</small>'
      : '<b class="bad">⚠️ ' + (fs === 'late' ? 'เสร็จช้ากว่ากำหนด' : 'ยังไม่เสร็จ เลยกำหนดแล้ว') + '</b><small>กำหนดเสร็จ ' + dd(dl) + (x.grp === 'G2' ? ' (ภายในวันผลิต)' : ' (ไม่เกิน 3 วัน)') + '</small>';
    if (fs === 'ok' || fs === 'wait') return '<div class="xfin ' + fs + '">' + head + '</div>';
    return '<div class="xfin bad">' + head + '<div class="xlc"><label class="xf"><span>สาเหตุ' + (fs === 'late' ? ' (ต้องใส่)' : '') + '</span><span class="xin"><select data-lcs="' + i + '"><option value="">— เลือกสาเหตุ —</option>'
      + causes.map(function (c) { return '<option' + (!other && x.lateCause === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '<option value="__other"' + (other ? ' selected' : '') + '>อื่น ๆ (ระบุ)</option></select></span></label>'
      + (other ? '<label class="xf"><span>ระบุสาเหตุ</span><span class="xin"><input data-i="' + i + '" data-k="lateCause" value="' + esc(x.lateCause || '') + '" maxlength="200" placeholder="พิมพ์สาเหตุ"></span></label>' : '') + '</div></div>';
  }
  // ผลที่กรอกของรายการแผน เป็นข้อความสั้น เช่น "20 ถ้วย" / "30 ชิ้น ; 5 ลัง"
  function resText(x) {
    var u = x.unit || (prodOf(x.productId) || {}).unit || 'ชิ้น', q = num(x.actQty), cs = num(x.actCases);
    if (x.grp === 'G2') {   // เหมือนการ์ด LINE: ค่าที่ G1 กรอก (batch ก่อน) · G1 ยังไม่กรอก → ใช้ "ทำจริง" ของ G2
      var qs = [{ q: q, u: u }, { q: num(x.actQty2), u: x.unit2 || 'batch' }, { q: num(x.actBatch), u: x.actBatchUnit || 'batch', g2: 1 }].filter(function (o) { return o.q !== ''; });
      var g1 = qs.filter(function (o) { return !o.g2; }), pk = g1.filter(function (o) { return /^batch$/i.test(String(o.u).trim()); })[0] || g1[0] || qs[0];
      return pk ? fmt(pk.q) + ' ' + pk.u : '';
    }
    return [q !== '' ? fmt(q) + ' ' + u : '', x.grp === 'G3' && cs !== '' ? fmt(cs) + ' ลัง' : ''].filter(String).join(' ; ');
  }
  function shrink(file) {
    return new Promise(function (res) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res({ b64: c.toDataURL('image/jpeg', 0.85).split(',')[1], name: (file.name || 'photo').replace(/\.\w+$/, '') + '.jpg' });
      };
      im.onerror = function () { URL.revokeObjectURL(url); res(null); };
      im.src = url;
    });
  }

  // ---------- โหลด ----------
  H.load = function (from, to) {
    if (H.loading) return H.loading;
    H.loading = call('prdLoad', state.token, from || '', to || '').then(function (d) { H.data = d; H.loading = null; return d; }, function (e) { H.loading = null; throw e; });
    return H.loading;
  };
  H.reset = function () { H.data = null; H.q = {}; H.day = null; };
  H.menus = function () { return MENUS; };
  H.render = function (page) {
    if (!H.data) {
      $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><p class="lead">กำลังโหลดข้อมูลจาก Google Sheet…</p><div class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
      H.load().then(function () { if (state.page === page) H.render(page); }).catch(function (e) {
        if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
        $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><p class="lead">เปิดข้อมูลไม่ได้</p><div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>' + esc(e.message) + '</b><span>ให้ผู้ดูแลระบบตั้งลิงก์ Google Sheet และโฟลเดอร์ของฝ่าย แล้วแชร์ให้บัญชีของระบบเป็นผู้แก้ไข</span></div></div>';
      });
      return;
    }
    ({ p_day: dayPage, p_dash: dash, p_bd: bdPage, p_prod: prodPage, p_imp: importPage, p_set: settings, p_log: logPage }[page] || dayPage)();
  };

  // ==================== แผนผลิต / บันทึกผล (รายวัน) ====================
  // LOT เป็นวันที่ (yyyy-MM-dd) · ข้อมูลเก่าที่พิมพ์ 16/11/26 แปลงให้
  function lotIso(v) {
    var s = String(v || '').trim().replace(/^'/, ''); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/); if (!m) return '';
    var y = +m[3]; if (y < 100) y += 2000; if (y > 2400) y -= 543; return y + '-' + pad(m[2]) + '-' + pad(m[1]);
  }
  function lotText(v) { var i = lotIso(v); return i ? dd(i) : String(v || ''); }
  // รายการของวัน + งานค้างจากวันก่อน (ย้อน 14 วัน, ยังไม่เสร็จหรือเสร็จวันนี้ — ตรงกับ prdCarried_ ใน Prod.gs) ติดธง _carry
  function dayItems(date) {
    var from = addDays(date, -14);
    // G1 ค้าง → ไปเป็นแผนของวันทำงานถัดไป (เสาร์ / อาทิตย์ → วันจันทร์; ผู้ใช้ขอ 24/11/69)
    return H.data.plans.filter(function (x) { return x.date === date || (x.date < date && x.date >= from && x.status !== 'cancel' && (!x.finishDate || x.finishDate === date) && (x.grp !== 'G1' || nextWork(x.date) <= date)); })
      .sort(function (a, b) { return (a.date === date ? 0 : 1) - (b.date === date ? 0 : 1); })
      .map(function (x) {
        var y = JSON.parse(JSON.stringify(x)); y.lot = lotIso(y.lot) || (y.grp === 'G2' ? y.date : ''); if (x.date !== date) y._carry = true;
        WFIELDS.forEach(function (f) { y[f[1]] = wUnit(y[f[1]]); if (y[f[0]] !== '' && y[f[0]] != null) y[f[0]] = Math.round(Number(y[f[0]]) / W[y[f[1]]] * 1000) / 1000; });   // ชีตเก็บ กก. → แสดงตามหน่วยที่เลือก
        return y;
      });
  }
  function ensureRange(date) {
    if (date >= H.data.from && date <= H.data.to) return Promise.resolve();
    return H.load(addDays(date, -30), addDays(date, 30));
  }
  function dayPage() {
    var q = H.q, t = H.data.today;
    q.date = q.date || t; q.mode = q.mode || 'm'; if (!GNAME[q.tab]) q.tab = 'G2';
    // ข้อมูลโหลดใหม่ (และยังไม่ได้แก้อะไร) หรือเปลี่ยนวัน → อ่านรายการของวันนั้นใหม่
    if (!H.day || H.day.date !== q.date || (H.day.src !== H.data && !H.day.dirty)) H.day = { date: q.date, items: dayItems(q.date), dirty: false, src: H.data };
    var D = H.day, items = D.items;
    var cnt = function (g) { return items.filter(function (x) { return x.grp === g && !x._carry; }).length; };
    var hcnt = function () { return items.filter(function (x) { return x.grp === 'G2' && x.status !== 'cancel' && x.productId; }).length; };
    var ccnt = function (g) { return items.filter(function (x) { return x.grp === g && x._carry; }).length; };
    var rep = function (kind, g) { return H.data.reports.filter(function (r) { return r.date === D.date && r.kind === kind && String(r.grp || '') === String(g || ''); })[0]; };
    var mr = rep('morning', '');
    $('main').innerHTML = '<div class="xdhead"><h3>แผนผลิต / บันทึกผล</h3>'
      + '<div class="xdate"><button class="icon-btn" id="dPrev" aria-label="วันก่อนหน้า">‹</button><label><span>' + dayName(D.date) + '</span><input type="date" id="dDate" value="' + D.date + '"></label><button class="icon-btn" id="dNext" aria-label="วันถัดไป">›</button>'
      + (D.date !== t ? '<button class="btn btn-line btn-sm" id="dToday">วันนี้</button>' : '') + '</div>'
      + '<label class="xme' + (me() ? '' : ' need') + '">ผู้บันทึก <b class="xreq">*</b> <select id="dMe" aria-label="ผู้บันทึก (ต้องเลือก)" required>' + meOpts() + '</select></label></div>'
      // เช้า = ใส่แผน + ส่งแผน · เย็น = ใส่ผลจริงทีละกลุ่ม + ส่งสรุปของกลุ่ม (ไม่ปนกัน)
      + '<div class="xmode" role="tablist">' + [['m', '🌅 แผนเช้า', 'ใส่แผนผลิตของวันนี้ แล้วส่งแผนเข้า LINE', mr && mr.sentAt], ['e', '🌙 สรุปเย็น', 'ใส่ผลผลิตจริงของแต่ละกลุ่ม แล้วส่งสรุป', null]].map(function (x) {
        return '<button role="tab" class="xmb' + (q.mode === x[0] ? ' on' : '') + '" data-mode="' + x[0] + '" aria-selected="' + (q.mode === x[0]) + '"><b>' + x[1] + (x[3] ? ' <small class="xok">✓ ส่งแล้ว</small>' : '') + '</b><span>' + x[2] + '</span></button>';
      }).join('') + '</div>'
      + weekendBox(D.date)
      + (q.mode === 'e' ? '<div class="xtabs xtabs3" role="tablist">' + GROUPS.map(function (g) {
        var r = rep('evening', g[0]);
        return '<button role="tab" class="xtab' + (q.tab === g[0] ? ' on' : '') + '" data-tab="' + g[0] + '" style="--g:' + g[2] + '" aria-selected="' + (q.tab === g[0]) + '"><b>' + g[0] + ' ' + esc(g[1]) + '</b><small>' + cnt(g[0]) + ' รายการ' + (g[0] === 'G1' && hcnt() ? ' · ต่อจาก G2 ' + hcnt() : '') + (ccnt(g[0]) ? ' · ค้าง ' + ccnt(g[0]) : '') + (r && r.sentAt ? ' · ส่งแล้ว ✓' : '') + '</small></button>';
      }).join('') + '</div>' : '') + '<div id="dBody"></div>'
      + '<div class="xsave" id="dSaveBar"' + (D.dirty ? '' : ' hidden') + '><span>มีการแก้ไขที่ยังไม่บันทึก</span><button class="btn btn-line" id="dUndo">ยกเลิก</button><button class="btn btn-primary" id="dSave">' + icon('check', 18) + ' บันทึก</button></div>';
    if (q.mode === 'm') planTab(mr); else groupTab(q.tab, rep('evening', q.tab));
    if ($('dWork')) $('dWork').addEventListener('click', function () { setWork(D.date, this.getAttribute('data-on') === '1', this); });
    var goDate = function (d) {
      if (!d) return;
      var doIt = function () { H.q.date = d; H.day = null; ensureRange(d).then(dayPage).catch(onServerError); };
      if (!D.dirty) return doIt();
      ask({ title: 'ยังไม่ได้บันทึก', text: 'ข้อมูลที่แก้ไขของวันนี้จะหายไป ถ้าเปลี่ยนวันตอนนี้', ok: 'เปลี่ยนวันโดยไม่บันทึก', cancel: 'อยู่ต่อ', tone: 'warn' }).then(function (ok) { if (ok) doIt(); else $('dDate').value = D.date; });
    };
    $('dPrev').addEventListener('click', function () { goDate(addDays(D.date, -1)); });
    $('dNext').addEventListener('click', function () { goDate(addDays(D.date, 1)); });
    $('dDate').addEventListener('change', function () { goDate(this.value); });
    if ($('dToday')) $('dToday').addEventListener('click', function () { goDate(t); });
    $('dMe').addEventListener('change', function () {
      if (this.value !== '__add') { setMe(this.value.trim()); return; }
      this.value = me(); addPerson();
    });
    on('[data-tab]', 'click', function (el) { collect(); H.q.tab = el.getAttribute('data-tab'); dayPage(); }, $('main'));
    on('[data-mode]', 'click', function (el) { collect(); H.q.mode = el.getAttribute('data-mode'); dayPage(); window.scrollTo(0, 0); }, $('main'));
    $('dSave').addEventListener('click', saveDay);
    $('dUndo').addEventListener('click', function () { ask({ title: 'ยกเลิกการแก้ไขทั้งหมดของวันนี้?', ok: 'ยกเลิกการแก้ไข', cancel: 'กลับไปแก้ต่อ', tone: 'warn' }).then(function (ok) { if (ok) { H.day = null; dayPage(); } }); });
  }
  function markDirty() { if (!H.day.dirty) { H.day.dirty = true; var b = $('dSaveBar'); if (b) b.hidden = false; } }
  // อ่านค่าที่พิมพ์ในการ์ดกลับเข้า H.day.items
  function collect() {
    if (!H.day) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-i][data-k]'), function (el) {
      var x = H.day.items[+el.getAttribute('data-i')]; if (x) x[el.getAttribute('data-k')] = el.value.trim();
    });
  }
  function productSelect(i, x) {
    var cats = {}, order = [];
    H.data.products.forEach(function (p) { if (p.active === 'ไม่ใช้' && p.id !== x.productId) return; var c = p.category || 'อื่น ๆ'; if (!cats[c]) { cats[c] = []; order.push(c); } cats[c].push(p); });
    return '<select class="xprod" data-pi="' + i + '" aria-label="สินค้า"><option value="">— เลือกสินค้า —</option>' + order.map(function (c) {
      return '<optgroup label="' + esc(c) + '">' + cats[c].map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === x.productId ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</optgroup>';
    }).join('') + (x.productId && !prodOf(x.productId) && x.product ? '<option value="' + esc(x.productId) + '" selected>' + esc(x.product) + '</option>' : '') + '<option value="__new">+ เพิ่มสินค้าใหม่…</option></select>';
  }
  // ช่องตัวเลข + เลือกหน่วยในกล่องเดียวกัน (แยกหน่วย แก้เองได้)
  function fiU(i, k, label, val, attrs, uk, uval, opts) {
    if (uval && opts.indexOf(uval) < 0) opts = opts.concat([uval]);
    return '<label class="xf"><span>' + label + '</span><span class="xin"><input data-i="' + i + '" data-k="' + k + '" value="' + esc(val == null ? '' : val) + '"' + (attrs || ' inputmode="decimal"') + '>'
      + '<select class="xu" data-i="' + i + '" data-k="' + uk + '" aria-label="หน่วย">' + opts.map(function (o) { return '<option' + (o === uval ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></span></label>';
  }
  function fi(i, k, label, val, attrs, unit) {
    return '<label class="xf"><span>' + label + '</span><span class="xin"><input data-i="' + i + '" data-k="' + k + '" value="' + esc(val == null ? '' : val) + '"' + (attrs || ' inputmode="decimal"') + '>' + (unit ? '<em>' + unit + '</em>' : '') + '</span></label>';
  }
  // ---- แผนเช้า: ใส่แผนของทุกกลุ่ม (เฉพาะช่องแผน) แล้วส่งแผนเข้า LINE เป็นการ์ดเดียว
  function planTab(mr) {
    var D = H.day, s = S_(), html = '<datalist id="xPlanU"><option value="batch"><option value="กก."><option value="ลัง">' + list(s.units).map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>';
    GROUPS.forEach(function (g) {
      var its = [], cits = []; D.items.forEach(function (x, i) { if (x.grp === g[0]) { if (!x._carry) its.push(i); else if (g[0] === 'G1' && !x.finishDate) cits.push(i); } });
      var gl = g[0] === 'G2' ? 'งานเตรียมวัตถุดิบ/ทอด/ผัด/อบ' : g[1];
      html += '<section class="xgsec" style="--g:' + g[2] + '"><h4 class="xgh"><span>' + g[0] + '</span>' + esc(gl) + ' <small>' + its.length + ' รายการ' + (cits.length ? ' + ค้าง ' + cits.length : '') + '</small></h4>'
        + (cits.length ? '<div class="xcarryp"><b>⏳ งานค้างจากวันก่อน — ยกมาเป็นแผนวันนี้ ' + cits.length + ' รายการ</b>' + cits.map(function (i) { return carryRow(D.items[i]); }).join('') + '<small>ส่งไปกับแผนผลิตใน LINE ด้วย · กรอกผลได้ใน "🌙 สรุปเย็น" · แก้แผนได้ที่วันเดิม</small></div>' : '')
        + (g[0] === 'G2' ? '<p class="xhint">หน่วยแผน: batch · กก. / กรัม (= น้ำหนักวัตถุดิบ ระบบแปลงเป็น batch ตามมาตรฐานให้) · หรือหน่วยสินค้า เช่น ชิ้น (= จำนวนที่ควรได้)</p>' : '')
        + its.map(function (i, n) { return itemCard(D.items[i], i, n, 'm'); }).join('')
        + '<button class="btn btn-line xadd" data-add="' + g[0] + '" style="--g:' + g[2] + '">' + icon('plus', 18) + ' เพิ่มแผน ' + g[0] + ' · ' + esc(gl) + '</button></section>';
    });
    html += '<div class="panel pbox xeve" style="--g:#0E7490"><h4>' + icon('send', 18) + ' ส่งแผนผลิตเข้า LINE</h4><p class="muted" style="margin:0 0 10px;font-size:13px">ส่งแผนของทุกกลุ่ม (G2 / G1 / G3) รวมเป็นการ์ดเดียว · กด "บันทึก" ก่อนส่ง</p>'
      + '<label class="xf full"><span>ข้อความท้ายการ์ด</span><span class="xin"><input id="mNote" value="' + esc(mr && mr.note ? mr.note : s.morningNote) + '" maxlength="200"></span></label>'
      + '<div class="xsend"><button class="btn btn-primary" id="mSend" style="--c:#06c755">' + icon('send', 18) + ' ดูตัวอย่าง & ส่งแผนผลิต</button>' + (mr && mr.sentAt ? '<span class="xok">✓ ส่งแล้ว ' + esc(mr.sentAt.slice(11, 16)) + ' น.</span>' : '') + '</div></div>';
    var nc = D.items.filter(function (x) { return x._carry && x.grp !== 'G1'; }).length;
    if (nc) html = '<div class="panel xcarryn">⏳ มีงานค้างจากวันก่อน ' + nc + ' รายการ — ดู / กรอกผลได้ใน "🌙 สรุปเย็น"</div>' + html;
    $('dBody').innerHTML = html;
    bindCards();
    on('[data-add]', 'click', function (el) { addItem(el.getAttribute('data-add')); }, $('dBody'));
    $('mSend').addEventListener('click', function () {
      if (needMe()) return;
      if (H.day.dirty) return toast('กด "บันทึก" ก่อน แล้วค่อยส่ง');
      if (!D.items.filter(function (x) { return !x._carry || (x.grp === 'G1' && !x.finishDate); }).length) return toast('ยังไม่มีแผนของวันนี้');
      var b = this; b.disabled = true;
      call('prdSaveReport', state.token, { date: D.date, kind: 'morning', note: $('mNote').value, by: me() }).then(function (r) {
        b.disabled = false; if (!r.ok) return toast(r.error); upsertReport(r.report); sendLine('morning', D.date, '');
      }).catch(function (e) { b.disabled = false; onServerError(e); });
    });
  }
  // วันเสาร์ / อาทิตย์: บอกว่าเป็นวันทำงานไหม + ปุ่มเปิด / ปิด (งาน G1 ที่ค้างจะยกมาวันทำงาน)
  function weekendBox(d) {
    var w = wday(d); if (w !== 0 && w !== 6) return '';
    var nm = w === 6 ? 'วันเสาร์' : 'วันอาทิตย์', mk = workMarked(d), hp = hasPlans(d);
    if (mk || hp) return '<div class="xwk on" role="status"><span>✓ <b>' + nm + 'นี้เป็นวันทำงาน</b> — งาน G1 ที่ค้างยกมาวันนี้' + (hp && !mk ? ' (มีแผนผลิตของวันนี้ จึงนับเป็นวันทำงานให้เอง)' : '') + '</span>'
      + (mk && !hp ? '<button class="btn btn-line btn-sm" id="dWork" data-on="0">ไม่ทำงานวันนี้</button>' : '') + '</div>';
    return '<div class="xwk" role="status"><span>📅 <b>' + nm + ' — ปกติไม่ใช่วันทำงาน</b> งาน G1 ที่ค้างจะไปขึ้นวันทำงานถัดไป ถ้า' + nm + 'นี้มีทำงาน กดปุ่มนี้ (หรือใส่แผนผลิตของวันนี้)</span>'
      + '<button class="btn btn-primary btn-sm" id="dWork" data-on="1">✓ ' + nm + 'นี้มีทำงาน — ยกงานค้างมา</button></div>';
  }
  function setWork(d, on, b) {
    if (H.day && H.day.dirty) return toast('กด "บันทึก" ก่อน แล้วค่อยเปลี่ยน');
    b.disabled = true;
    call('prdSetWorkDate', state.token, d, on).then(function (r) {
      b.disabled = false; if (!r.ok) return toast(r.error);
      H.data.settings.workDates = r.workDates; H.day = null; dayPage();
      toast(on ? 'ตั้งเป็นวันทำงานแล้ว — ยกงานค้างมาวันนี้' : 'ยกเลิกวันทำงานแล้ว');
    }).catch(function (e) { b.disabled = false; onServerError(e); });
  }
  // แถวงาน G1 ค้าง (แสดงอย่างเดียวในแผนเช้า)
  function carryRow(x) {
    return '<div class="xcrow"><span class="xcn">' + esc(x.product || '-') + '</span><span class="xchips">' + ['ค้างจาก ' + dd(x.date), x.lot ? 'LOT ' + lotText(x.lot) : '', planText(x) ? 'แผน ' + planText(x) : ''].filter(String).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</span></div>';
  }
  function addItem(g) {
    collect();
    var D = H.day, last = D.items.filter(function (x) { return x.grp === g; }).slice(-1)[0];
    D.items.push({ grp: g, date: D.date, productId: '', product: '', lot: g === 'G2' ? D.date : (last ? last.lot : ''), planBatch: '', planQty: '', status: 'plan', _new: true });
    markDirty(); dayPage();
    var cards = document.querySelectorAll('.xcard[data-g="' + g + '"]'); var c = cards[cards.length - 1]; if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); var sel = c.querySelector('select'); if (sel) sel.focus(); }
  }
  function upsertReport(r) { var a = H.data.reports, i = a.map(function (x) { return x.id; }).indexOf(r.id); if (i >= 0) a[i] = r; else a.push(r); }
  // ---- แท็บกลุ่มงาน: การ์ดรายการ (แผน + ผลจริง) + สรุปเย็น
  function groupTab(g, rep) {
    var D = H.day, s = S_(), its = [];
    var cits = [];
    D.items.forEach(function (x, i) { if (x.grp === g) (x._carry ? cits : its).push(i); });
    var hand = []; if (g === 'G1') D.items.forEach(function (x, i) { if (x.grp === 'G2' && x.status !== 'cancel' && x.productId) hand.push(i); });
    var causes = list(s.lossCauses);
    var html = '<datalist id="xUnits">' + list(s.units).map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist><datalist id="xUnits2"><option value="batch"><option value="ชิ้น"><option value="กก.">' + list(s.units).filter(function (c) { return ['batch', 'ชิ้น', 'กก.'].indexOf(c) < 0; }).map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist><datalist id="xCauses">' + causes.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>'
      + (its.length ? '<p class="muted" style="margin:0 0 10px;font-size:13px">รายการดึงมาจากแผนเช้า — กรอกผลลัพธ์ของแต่ละรายการ (ต้องการเพิ่ม / แก้แผน ให้ไปที่ "🌅 แผนเช้า")</p>'
        : '<div class="panel" style="font-size:14px">ยังไม่มีแผนของ ' + g + ' วันนี้ <button class="btn btn-line btn-sm" id="gToPlan" style="margin-left:8px">ไปใส่แผนที่ 🌅 แผนเช้า</button></div>')
      + its.map(function (i, n) { return itemCard(D.items[i], i, n, 'e'); }).join('')
      + (hand.length ? '<h4 class="xhandh">🧊 ต่อจาก G2 งานผัด <small>' + hand.length + ' รายการ · G1 กรอกน้ำหนักหลังทำเย็น / จำนวนที่ผลิตได้จริง / ของเสีย</small></h4>' + hand.map(function (i, n) { return g2HandCard(D.items[i], i, n); }).join('') : '')
      + (cits.length ? '<h4 class="xcarryh">⏳ งานค้างจากวันก่อน <small>' + cits.length + ' รายการ · เสร็จแล้วให้เลือกวันที่เสร็จ</small></h4>' + cits.map(function (i, n) { return itemCard(D.items[i], i, n, 'e'); }).join('') : '');
    // สรุปเย็นของกลุ่ม
    var checks = list(s.checks), done = rep && rep.checks ? list(rep.checks) : [];
    var EVESEC = { G2: 'งานผัด/งานอบ/ทำเย็น', G1: 'งานบรรจุ', G3: 'ยอดสินค้าบรรจุลงลัง' };
    var secs = H.secDraft && H.secDraft.key === D.date + g ? H.secDraft.list : ((rep && rep.sections) || []).map(function (x) {
      return { title: x.title, text: x.text || '', plans: Array.isArray(x.plans) ? x.plans.slice() : null, rows: (x.rows || []).map(function (r) { return { product: r.product, lot: lotIso(r.lot), qty: r.qty, unit: r.unit }; }) };
    });
    // หัวข้อแรก = รายการจากแผน (รายงานเก่าที่ยังไม่มี plans ให้เพิ่มหัวข้อนี้ไว้บนสุด)
    if (!secs.some(function (x) { return Array.isArray(x.plans); })) secs.unshift({ title: EVESEC[g], text: '', rows: [], plans: [] });
    secs.forEach(function (x) { if (!Array.isArray(x.plans)) x.plans = []; });
    H.secDraft = { key: D.date + g, list: secs };
    // รายการจากแผนวันนี้ → หัวข้อที่เลือกไว้ (ไม่ได้เลือก = หัวข้อแรก)
    var planIts = D.items.filter(function (x) { return x.grp === g && !x._carry && x.status !== 'cancel' && x.productId; });
    var secOf = function (x) { for (var k = 0; k < secs.length; k++) if (x.id && secs[k].plans.indexOf(x.id) >= 0) return k; return 0; };
    var EVE = { G2: 'สรุปงานเตรียม/ทอด/ผัด/อบ', G1: 'สรุปงานบรรจุ', G3: 'สรุปงานบรรจุ' };
    // หัวข้อ = ข้อความที่แก้ได้ · วันที่ต่อท้ายให้อัตโนมัติ (แสดงข้างช่อง)
    var dp = D.date.split('-'), dTh = 'ประจำวันที่ ' + dp[2] + '/' + dp[1] + '/' + String(+dp[0] + 543).slice(2);
    var curT = String(rep && rep.title ? rep.title : EVE[g]).replace(/\s*ประจำวันที่.*$/, '');
    html += '<section class="panel pbox xeve" style="--g:' + GCOLOR[g] + '"><h4>🌙 สรุปงานเย็น ' + g + ' · ' + GNAME[g] + '</h4>'
      + '<p class="muted" style="margin:0 0 10px;font-size:13px">คนที่กรอกผลของกลุ่มนี้ เป็นคนกดส่งสรุปเข้า LINE · รูปจะส่งแยกเป็นภาพ ๆ ต่อจากการ์ด</p>'
      + '<label class="xf full"><span>หัวข้อข้อความ</span><span class="xin xtitle"><input id="gTitle" value="' + esc(curT) + '" placeholder="' + esc(EVE[g]) + '" maxlength="80"><em>' + dTh + '</em></span></label>'
      + '<small class="muted" style="display:block;margin:4px 0 0">ขึ้นเป็นหัวการ์ด LINE · แก้ข้อความได้ วันที่ใส่ให้เอง (ลบให้ว่าง = กลับเป็นค่าเริ่มต้น)</small>'
      + '<div class="xsub">รายการในข้อความ LINE</div><small class="muted" style="display:block;margin:-4px 0 8px">รายการจากแผนวันนี้ขึ้นให้เอง (แก้ตัวเลขที่การ์ดด้านบน) · เลือกย้ายไปหัวข้ออื่นได้ · เพิ่มรายการ / หัวข้อเองได้</small><datalist id="xSecT">' + list(s.sectionTitles).map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist>'
      + '<datalist id="xProdL">' + H.data.products.filter(function (p) { return p.active !== 'ไม่ใช้'; }).map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join('') + '</datalist>'
      + '<datalist id="xSecU"><option value="batch"><option value="kg.">' + list(s.units).map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '<option value="ลัง"></datalist>'
      + '<div id="gSecs">' + secs.map(function (x, k) {
        var mine = planIts.filter(function (p) { return secOf(p) === k; });
        return '<div class="xsec"><div class="xsech"><span class="xin"><input data-st="' + k + '" value="' + esc(x.title) + '" list="xSecT" placeholder="ชื่อหัวข้อ เช่น สรุปงานลงถ้วย" maxlength="80"></span><button class="icon-btn" data-sdel="' + k + '" aria-label="ลบหัวข้อนี้">' + icon('trash', 16) + '</button></div>'
          + mine.map(function (p, j) {
            var q = resText(p);
            return '<div class="xsplan"><span class="xsn">' + (j + 1) + '.</span><div class="xspn"><b>' + esc(p.product) + '</b><small>จากแผน' + (p.lot ? ' · LOT ' + lotText(p.lot) : '') + (planText(p) ? ' · แผน ' + planText(p) : '') + '</small></div>'
              + '<b class="xspq' + (q ? '' : ' muted') + '">' + (q || 'ยังไม่กรอก') + '</b>'
              + (secs.length > 1 ? '<label class="xspmv"><span>อยู่ในหัวข้อ</span><select data-pmv="' + esc(p.id || '') + '"' + (p.id ? '' : ' disabled title="กดบันทึกก่อน"') + '>' + secs.map(function (t, kk) { return '<option value="' + kk + '"' + (kk === k ? ' selected' : '') + '>' + esc(t.title || 'หัวข้อที่ ' + (kk + 1)) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
          }).join('')
          + (x.rows || []).map(function (r, j) {
            return '<div class="xsrw"><span class="xsn">' + (mine.length + j + 1) + '.</span><label class="xf xsp"><span>สินค้า / รายการ</span><span class="xin"><input data-sr="' + k + ':' + j + ':product" value="' + esc(r.product || '') + '" list="xProdL" placeholder="เลือกหรือพิมพ์" maxlength="150"></span></label>'
              + '<label class="xf xsl"><span>LOT (วันที่)</span><span class="xin"><input type="date" data-sr="' + k + ':' + j + ':lot" value="' + esc(r.lot || '') + '"></span></label>'
              + '<label class="xf xsq"><span>จำนวน</span><span class="xin"><input data-sr="' + k + ':' + j + ':qty" value="' + esc(r.qty == null ? '' : r.qty) + '" inputmode="decimal"></span></label>'
              + '<label class="xf xsu"><span>หน่วย</span><span class="xin"><input data-sr="' + k + ':' + j + ':unit" value="' + esc(r.unit || '') + '" list="xSecU" placeholder="batch" maxlength="20"></span></label>'
              + '<button class="icon-btn" data-srdel="' + k + ':' + j + '" aria-label="ลบรายการ">' + icon('x', 16) + '</button></div>';
          }).join('')
          + '<button class="btn btn-line btn-sm" data-sradd="' + k + '">' + icon('plus', 16) + ' เพิ่มรายการ (สินค้า + LOT)</button>'
          + '<textarea data-sx="' + k + '" rows="' + Math.max(2, String(x.text || '').split('\n').length) + '" placeholder="ข้อความเพิ่มเติม (ไม่บังคับ) เช่น ทอดเกล็ดขนมปัง 300 kg.">' + esc(x.text) + '</textarea></div>';
      }).join('') + '</div>'
      + '<button class="btn btn-line btn-sm" id="gSecAdd">' + icon('plus', 16) + ' เพิ่มหัวข้อ</button>'
      + '<label class="xf full" style="margin-top:12px"><span>ปัญหาที่พบ</span><textarea id="gProb" rows="3" placeholder="ไม่มี เว้นว่างไว้ได้ (จะขึ้นว่า ไม่พบปัญหา)">' + esc(rep ? rep.problems : '') + '</textarea></label>'
      + '<div class="xsub">ปิดงาน</div><div class="xchecks">' + (checks.length > 1 ? '<label class="xchk xall"><input type="checkbox" id="gChkAll"' + (checks.every(function (c) { return done.indexOf(c) >= 0; }) ? ' checked' : '') + '> เลือกทั้งหมด</label>' : '') + checks.map(function (c) { return '<label class="xchk"><input type="checkbox" data-chk="' + esc(c) + '"' + (done.indexOf(c) >= 0 ? ' checked' : '') + '> ' + esc(c) + '</label>'; }).join('') + '</div>'
      + '<div class="xsub">รูปประกอบ ' + (rep && rep.files.length ? '(' + rep.files.length + ')' : '') + '</div><div class="xphotos" id="gPhotos">' + photosHtml(rep) + '</div>'
      + '<div class="xsend"><button class="btn btn-primary" id="gSend" style="--c:#06c755">' + icon('send', 18) + ' ดูตัวอย่าง & ส่งสรุป ' + g + '</button>' + (rep && rep.sentAt ? '<span class="xok">✓ ส่งแล้ว ' + esc(rep.sentAt.slice(11, 16)) + ' น.</span>' : '') + '</div></section>';
    $('dBody').innerHTML = html;
    bindCards();
    if ($('gToPlan')) $('gToPlan').addEventListener('click', function () { collect(); H.q.mode = 'm'; dayPage(); });
    var readSecs = readSecDraft;
    on('[data-sradd]', 'click', function (el) {
      readSecs(); var k = +el.getAttribute('data-sradd'), rows = secs[k].rows = secs[k].rows || [], last = rows[rows.length - 1];
      rows.push({ product: '', lot: last ? last.lot : '', qty: '', unit: last ? last.unit : 'batch' }); collect(); dayPage();
      var inp = document.querySelector('[data-sr="' + k + ':' + (rows.length - 1) + ':product"]'); if (inp) inp.focus();
    }, $('dBody'));
    on('[data-srdel]', 'click', function (el) { readSecs(); var a = el.getAttribute('data-srdel').split(':'); secs[+a[0]].rows.splice(+a[1], 1); saveEvening(g, true).then(function () { collect(); dayPage(); }); }, $('dBody'));
    on('[data-sr]', 'change', function () { readSecs(); saveEvening(g, true); }, $('dBody'));
    $('gSecAdd').addEventListener('click', function () {
      readSecs(); secs.push({ title: '', text: '', plans: [], rows: [{ product: '', lot: '', qty: '', unit: 'batch' }] }); collect(); dayPage();
      var inps = document.querySelectorAll('[data-st]'); if (inps.length) inps[inps.length - 1].focus();
    });
    on('[data-sdel]', 'click', function (el) {
      readSecs(); var k = +el.getAttribute('data-sdel');
      ask({ title: 'ลบหัวข้อ "' + (secs[k].title || 'ไม่มีชื่อ') + '"?', text: 'รายการที่พิมพ์เพิ่มในหัวข้อนี้จะหายไป' + (secs[k].plans.length || k === 0 ? '\nรายการจากแผนจะย้ายไปอยู่หัวข้อแรก' : '') }).then(function (ok) { if (!ok) return; secs.splice(k, 1); saveEvening(g, true).then(function () { collect(); dayPage(); }); });
    }, $('dBody'));
    on('[data-st],[data-sx]', 'change', function () { readSecs(); saveEvening(g, true); }, $('dBody'));
    on('[data-pmv]', 'change', function (el) {   // ย้ายรายการจากแผนไปหัวข้ออื่น
      readSecs(); var id = el.getAttribute('data-pmv'), k = +el.value;
      secs.forEach(function (x) { x.plans = x.plans.filter(function (y) { return y !== id; }); });
      if (k > 0) secs[k].plans.push(id);
      saveEvening(g, true).then(function () { collect(); dayPage(); });
    }, $('dBody'));
    $('gTitle').addEventListener('change', function () { saveEvening(g, true); });
    var syncAll = function () { var a = $('gChkAll'); if (!a) return; var bs = document.querySelectorAll('[data-chk]'); a.checked = Array.prototype.every.call(bs, function (b) { return b.checked; }); };
    on('[data-chk]', 'change', function () { syncAll(); saveEvening(g, true); }, $('dBody'));
    if ($('gChkAll')) $('gChkAll').addEventListener('change', function () { var v = this.checked; Array.prototype.forEach.call(document.querySelectorAll('[data-chk]'), function (b) { b.checked = v; }); saveEvening(g, true); });
    $('gProb').addEventListener('change', function () { saveEvening(g, true); });
    bindPhotos(g);
    $('gSend').addEventListener('click', function () {
      if (needMe()) return;
      if (H.day.dirty) return toast('กด "บันทึก" ก่อน แล้วค่อยส่ง');
      var b = this; b.disabled = true;
      saveEvening(g).then(function (ok) { b.disabled = false; if (ok) sendLine('evening', D.date, g); });
    });
  }
  // การ์ดรายการ: mode 'm' = เฉพาะช่องแผน · 'e' = ผลจริง (แสดงแผนเป็นบรรทัดสรุป)
  function itemCard(x, i, n, mode) {
    var g = x.grp, c = calc(x), tags = '';
    var head = '<article class="xcard" data-g="' + g + '" style="--g:' + GCOLOR[g] + '"><div class="xch"><span class="xno">' + (n + 1) + '</span>' + productSelect(i, x)
      + '<button class="icon-btn" data-del="' + i + '" aria-label="ลบรายการ" title="ลบรายการ">' + icon('trash', 16) + '</button></div>';
    if (mode === 'm') {
      var plan = fi(i, 'lot', 'LOT (วันที่ผลิต)', x.lot, ' type="date"')
        + (g === 'G3' ? fi(i, 'planQty', 'แผน (จำนวน)', x.planQty) : fi(i, 'planBatch', 'แผน (จำนวน)', x.planBatch))
        + fi(i, 'planUnit', 'หน่วย', x.planUnit, ' list="xPlanU" maxlength="20" placeholder="' + (g === 'G3' ? 'ลัง' : 'batch') + '"')
        + fi(i, 'note', 'หมายเหตุ', x.note, ' maxlength="200"');
      return head + '<div class="xgrid" style="margin-top:10px">' + plan + '</div></article>';
    }
    if (g === 'G2' && c.yieldPct !== '') tags += '<span class="xy ' + (c.yieldPct >= c.target ? 'ok' : 'bad') + '">Yield ' + fmt(c.yieldPct) + '%</span>';
    if (c.qtyState) tags += '<span class="xq ' + c.qtyState + '">' + (c.qtyState === 'ok' ? '✓ ตามช่วง' : c.qtyState === 'low' ? '↓ ต่ำกว่าช่วง' : '↑ เกินช่วง') + '</span>';
    if (x.status === 'cancel') tags += '<span class="xdu late">ยกเลิก</span>';
    var chips = [x._carry ? 'ค้างจาก ' + dd(x.date) : '', x.lot ? 'LOT ' + lotText(x.lot) : '', planText(x) ? 'แผน ' + planText(x) : '', x.note || ''].filter(String);
    var res = g === 'G2'
      ? fiU(i, 'actBatch', 'ทำจริง', x.actBatch, ' inputmode="decimal" placeholder="' + esc(isBatch(planUnit(x)) ? x.planBatch || '' : '') + '"', 'actBatchUnit', x.actBatchUnit || 'batch', ['batch', 'กก.', 'กรัม'])
        + fiU(i, 'rawKg', 'น้ำหนักวัตถุดิบ', x.rawKg, ' inputmode="decimal"' + (c.rawStd !== '' ? ' placeholder="มาตรฐาน ' + c.rawStd + '"' : ''), 'rawUnit', wUnit(x.rawUnit), ['กก.', 'กรัม'])
        + fiU(i, 'fryKg', 'น้ำหนักหลังผัด', x.fryKg, null, 'fryUnit', wUnit(x.fryUnit), ['กก.', 'กรัม'])
        + g1Done(x)
        + '<div class="xcalc" data-calc="' + i + '">' + calcHtml(x, c) + '</div>'
      : fi(i, 'actQty', g === 'G1' ? 'จำนวนที่บรรจุได้' : 'จำนวนที่บรรจุลงลัง', x.actQty, ' inputmode="numeric"')
        + fi(i, 'unit', 'หน่วย', x.unit, ' list="xUnits" maxlength="20" placeholder="' + esc(c.punit) + '"') + (g === 'G3' ? fi(i, 'actCases', 'จำนวนลัง', x.actCases, ' inputmode="numeric"', 'ลัง') : '')
        // G1: บรรจุได้อีกหน่วย (เป็นชิ้น) — ผู้ใช้ขอ 24/11/69
        + (g === 'G1' ? fi(i, 'actQty2', 'จำนวนที่บรรจุได้ (เป็นชิ้น)', x.actQty2, ' inputmode="numeric"') + fi(i, 'unit2', 'หน่วย (แก้ได้)', x.unit2, ' list="xUnits2" maxlength="20" placeholder="ชิ้น"') : '');
    // G2: น้ำหนักหลังทำเย็น / จำนวนที่ผลิตได้จริง / ของเสีย ย้ายไปให้ G1 กรอก (ผู้ใช้ขอ 23/11/69) — การ์ด G2 เหลือแค่วันที่เสร็จ
    res += (g === 'G2' ? '' : lossFields(i, x)) + fi(i, 'finishDate', 'วันที่เสร็จ', x.finishDate, ' type="date" min="' + esc(x.date || '') + '"')
      + '<div class="xfinw" data-fin="' + i + '">' + finHtml(i, x) + '</div>';
    // หัวการ์ดเย็น: สินค้าจากแผนเช้า (แก้ไม่ได้ที่นี่) + ข้อมูลแผน
    return '<article class="xcard" data-g="' + g + '" style="--g:' + GCOLOR[g] + '"><div class="xch"><span class="xno">' + (n + 1) + '</span><div class="xpname"><b>' + esc(x.product || '(ยังไม่เลือกสินค้า)') + '</b>'
      + '<div class="xchips">' + chips.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div></div></div>'
      + (tags ? '<div class="xtags">' + tags + '</div>' : '')
      + '<div class="xgrid" style="margin-top:10px">' + res + '</div>'
      + '<label class="xchk"><input type="checkbox" data-cancel="' + i + '"' + (x.status === 'cancel' ? ' checked' : '') + '> ยกเลิกรายการนี้ (ไม่ได้ผลิต)</label></article>';
  }
  function lossFields(i, x) {
    var qUnits = ['ชิ้น']; list(S_().units).forEach(function (u) { if (qUnits.indexOf(u) < 0) qUnits.push(u); });
    return fiU(i, 'lossKg', 'ของเสีย (น้ำหนัก)', x.lossKg, null, 'lossKgUnit', wUnit(x.lossKgUnit), ['กก.', 'กรัม']) + fiU(i, 'lossQty', 'ของเสีย (จำนวน)', x.lossQty, ' inputmode="numeric"', 'lossQtyUnit', x.lossQtyUnit || 'ชิ้น', qUnits)
      + fi(i, 'lossNote', 'สาเหตุของเสีย', x.lossNote, ' list="xCauses" maxlength="150"');
  }
  // การ์ด G2 (แท็บ G2): ค่าที่ G1 กรอกให้ แสดงอย่างเดียว
  function g1Done(x) {
    var u = function (v, k) { return v === '' || v == null ? '' : fmt(+v) + ' ' + k; };
    var a = [x.coolKg !== '' && x.coolKg != null ? 'หลังทำเย็น ' + u(x.coolKg, wUnit(x.coolUnit)) : '', x.actQty !== '' && x.actQty != null ? 'ได้จริง ' + u(x.actQty, x.unit || calc(x).punit || '') : '', x.actQty2 !== '' && x.actQty2 != null ? u(x.actQty2, x.unit2 || 'batch') : '',
      x.lossKg || x.lossQty ? 'ของเสีย ' + [u(x.lossKg, wUnit(x.lossKgUnit)), u(x.lossQty, x.lossQtyUnit || 'ชิ้น')].filter(String).join(' / ') : ''].filter(String);
    return '<div class="xg1v full"><b>G1 กรอก:</b> ' + (a.length ? esc(a.join(' · ')) : '<span class="muted">ยังไม่ได้กรอก (น้ำหนักหลังทำเย็น / จำนวนที่ผลิตได้จริง / ของเสีย)</span>') + '</div>';
  }
  // แท็บ G1: รายการ G2 ที่ G1 ต้องกรอกต่อ — น้ำหนักหลังทำเย็น + จำนวนที่ผลิตได้จริง + ของเสีย (เก็บในรายการ G2 เดิม)
  function g2HandCard(x, i, n) {
    var c = calc(x), chips = ['G2 ' + GNAME.G2, x._carry ? 'ค้างจาก ' + dd(x.date) : '', x.lot ? 'LOT ' + lotText(x.lot) : '', x.fryKg ? 'หลังผัด ' + fmt(+x.fryKg) + ' ' + wUnit(x.fryUnit) : ''].filter(String);
    return '<article class="xcard xhand" data-g="G2" style="--g:' + GCOLOR.G2 + '"><div class="xch"><span class="xno">' + (n + 1) + '</span><div class="xpname"><b>' + esc(x.product || '(ยังไม่เลือกสินค้า)') + '</b>'
      + '<div class="xchips">' + chips.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div></div></div>'
      + '<div class="xgrid" style="margin-top:10px">'
      + fiU(i, 'coolKg', 'น้ำหนักหลังทำเย็น', x.coolKg, null, 'coolUnit', wUnit(x.coolUnit), ['กก.', 'กรัม'])
      + '<div class="xcalc" data-calc="' + i + '">' + calcHtml(x, c) + '</div>'
      + fi(i, 'actQty', 'จำนวนที่ผลิตได้จริง', x.actQty, ' inputmode="numeric"').replace('class="xin"', 'class="xin' + (c.qtyState ? ' q-' + c.qtyState : '') + '"')
      + fi(i, 'unit', 'หน่วย', x.unit, ' list="xUnits" maxlength="20" placeholder="' + esc(c.punit) + '"')
      // ผลิตได้จริงอีกหน่วย (ค่าเริ่มต้น batch แก้ได้) — ผู้ใช้ขอ 24/11/69
      + fi(i, 'actQty2', 'จำนวนที่ผลิตได้จริง (batch)', x.actQty2, ' inputmode="decimal"') + fi(i, 'unit2', 'หน่วย (แก้ได้)', x.unit2, ' list="xUnits2" maxlength="20" placeholder="batch"')
      + lossFields(i, x) + '</div></article>';
  }
  function calcHtml(x, c) {
    if (x.grp !== 'G2') return '';
    var y = c.yieldPct;
    return '<div class="xyb ' + (y === '' ? '' : y >= c.target ? 'ok' : 'bad') + '"><span>Yield' + (c.usedFry ? ' (ใช้น้ำหนักหลังผัด)' : '') + '</span><b>' + (y === '' ? '–' : fmt(y) + '%') + '</b><small>เป้า ≥ ' + c.target + '%</small></div>'
      + '<div class="xyb"><span>% Lost</span><b>' + (c.lossPct === '' ? '–' : fmt(c.lossPct) + '%') + '</b><small>= 100 − Yield</small></div>'
      + '<div class="xyb ' + (c.qtyState === 'ok' ? 'ok' : c.qtyState === 'low' ? 'bad' : c.qtyState === 'high' ? 'high' : '') + '"><span>ควรได้</span><b>' + (c.expMin === '' ? '–' : fmt(c.expMin, 0) + (c.expMax !== c.expMin ? '–' + fmt(c.expMax, 0) : '')) + '</b><small>' + (c.qtyState === 'ok' ? '✓ ได้ตามช่วง' : c.qtyState === 'low' ? '↓ ได้น้อยกว่าช่วง' : c.qtyState === 'high' ? '↑ ได้มากกว่าช่วง' : c.punit) + (c.ebatches !== '' && c.expMin !== '' && !isBatch(planUnit(x)) ? ' · คิดจาก ≈ ' + fmt(c.ebatches, 2) + ' batch' : '') + '</small></div>';
  }
  function bindCards() {
    var D = H.day, root = $('dBody');
    on('[data-i][data-k]', 'input', function (el) {
      var i = +el.getAttribute('data-i'), x = D.items[i]; x[el.getAttribute('data-k')] = el.value.trim(); markDirty();
      var box = root.querySelector('[data-calc="' + i + '"]'), cc = calc(x); if (box) box.innerHTML = calcHtml(x, cc);
      var rw = root.querySelector('[data-i="' + i + '"][data-k="rawKg"]'); if (rw) rw.placeholder = cc.rawStd !== '' ? 'มาตรฐาน ' + cc.rawStd : '';
      var qi = root.querySelector('[data-i="' + i + '"][data-k="actQty"]');   // สีกรอบช่องผลิตได้จริง: ตามช่วง เขียว · น้อยกว่า แดง · เกิน ส้ม
      if (qi && x.grp === 'G2') qi.parentNode.className = 'xin' + (cc.qtyState ? ' q-' + cc.qtyState : '');
      if (el.getAttribute('data-k') === 'finishDate') { var fb = root.querySelector('[data-fin="' + i + '"]'); if (fb) fb.innerHTML = finHtml(i, x); }
    }, root);
    if (!root._lcs) (root._lcs = 1) && root.addEventListener('change', function (e) {   // ผูกครั้งเดียว (กล่องสาเหตุถูกวาดใหม่บ่อย)
      var el = e.target; if (!el.hasAttribute || !el.hasAttribute('data-lcs') || !H.day) return;
      var i = +el.getAttribute('data-lcs'), x = H.day.items[i];
      if (el.value === '__other') { x._lcO = true; x.lateCause = ''; } else { x._lcO = false; x.lateCause = el.value; }
      markDirty(); var fb = this.querySelector('[data-fin="' + i + '"]'); fb.innerHTML = finHtml(i, x);
      var t = fb.querySelector('input'); if (t) t.focus();
    });
    on('[data-pi]', 'change', function (el) {
      var i = +el.getAttribute('data-pi'), x = D.items[i];
      if (el.value === '__new') { el.value = x.productId || ''; return prodForm({}, function (p) { collect(); x.productId = p.id; x.product = p.name; markDirty(); dayPage(); }); }
      var p = prodOf(el.value); x.productId = el.value; x.product = p ? p.name : ''; markDirty(); collect(); dayPage();
    }, root);
    on('[data-cancel]', 'change', function (el) { collect(); var x = D.items[+el.getAttribute('data-cancel')]; x.status = el.checked ? 'cancel' : 'plan'; markDirty(); dayPage(); }, root);
    on('[data-del]', 'click', function (el) {
      var i = +el.getAttribute('data-del'), x = D.items[i];
      ask({ title: 'ลบรายการนี้?', text: (x.product || 'รายการที่ยังไม่เลือกสินค้า') + (x.id ? '\nข้อมูลผลจริงของรายการนี้จะหายไปด้วย' : '') }).then(function (ok) {
        if (!ok) return;
        collect();
        if (!x.id) { D.items.splice(i, 1); return dayPage(); }
        call('prdDeletePlan', state.token, x.id).then(function (r) {
          if (!r.ok) return toast(r.error);
          D.items.splice(i, 1); H.data.plans = H.data.plans.filter(function (y) { return y.id !== x.id; }); toast('ลบแล้ว'); dayPage();
        }).catch(onServerError);
      });
    }, root);
  }
  function saveDay() {
    collect();
    var D = H.day, items = D.items;
    for (var i = 0; i < items.length; i++) {
      var x = items[i];
      if (!x.productId) { H.q.tab = x.grp; dayPage(); return toast('รายการที่ ' + (items.filter(function (y) { return y.grp === x.grp; }).indexOf(x) + 1) + ' ของ ' + x.grp + ': เลือกสินค้า'); }
      if (x.grp === 'G2' && num(x.coolKg) !== '' && num(x.rawKg) === '') { H.q.tab = 'G2'; dayPage(); return toast(x.product + ': ใส่น้ำหนักวัตถุดิบก่อน จึงคิด Yield ได้'); }
      if (x.status !== 'cancel' && finState(x) === 'late' && !String(x.lateCause || '').trim()) { H.q.tab = x.grp; dayPage(); var fb = document.querySelector('[data-fin="' + i + '"]'); if (fb) fb.scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast(x.grp + ' ' + x.product + ': เสร็จช้ากว่ากำหนด — เลือกสาเหตุ'); }
    }
    var b = $('dSave'); b.disabled = true; b.innerHTML = '<span class="spinner"></span> กำลังบันทึก…';
    var payload = items.map(function (x) { var o = {}; Object.keys(x).forEach(function (k) { if (k[0] !== '_') o[k] = x[k]; }); o.date = x._carry ? x.date : D.date; o.by = o.by || me(); return o; });
    call('prdSavePlans', state.token, payload).then(function (r) {
      if (!r.ok) { b.disabled = false; b.innerHTML = icon('check', 18) + ' บันทึก'; return toast(r.error); }
      var ids = {}; r.plans.forEach(function (p) { ids[p.id] = 1; });
      H.data.plans = H.data.plans.filter(function (p) { return !ids[p.id]; }).concat(r.plans);
      H.day = null; toast('บันทึกแล้ว ' + r.plans.length + ' รายการ'); dayPage();
    }).catch(function (e) { b.disabled = false; b.innerHTML = icon('check', 18) + ' บันทึก'; onServerError(e); });
  }
  // อ่านหัวข้อเพิ่มเติมที่พิมพ์ในหน้า กลับเข้า H.secDraft
  function readSecDraft() {
    if (!H.secDraft) return;
    var L = H.secDraft.list;
    Array.prototype.forEach.call(document.querySelectorAll('[data-st]'), function (el) { var x = L[+el.getAttribute('data-st')]; if (x) x.title = el.value.trim(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-sx]'), function (el) { var x = L[+el.getAttribute('data-sx')]; if (x) x.text = el.value.replace(/\s+$/, ''); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-sr]'), function (el) {
      var a = el.getAttribute('data-sr').split(':'), x = L[+a[0]], r = x && x.rows && x.rows[+a[1]]; if (r) r[a[2]] = el.value.trim();
    });
  }
  function saveEvening(g, quiet) {
    var checks = []; Array.prototype.forEach.call(document.querySelectorAll('[data-chk]'), function (el) { if (el.checked) checks.push(el.getAttribute('data-chk')); });
    readSecDraft();
    return call('prdSaveReport', state.token, { date: H.day.date, kind: 'evening', grp: g, title: $('gTitle') ? $('gTitle').value.trim() : '', sections: H.secDraft ? H.secDraft.list : [],
      problems: $('gProb') ? $('gProb').value : '', checks: checks.join(', '), by: me() }).then(function (r) {
      if (!r.ok) { toast(r.error); return false; }
      upsertReport(r.report); if (quiet) toast('บันทึกสรุปเย็นแล้ว'); return true;
    }).catch(function (e) { onServerError(e); return false; });
  }
  function photosHtml(rep) {
    return (rep ? rep.files : []).map(function (f) { return '<span class="xph"><a href="' + esc(f.url) + '" target="_blank" rel="noopener"><img src="' + esc(f.url) + '=w240" alt="" loading="lazy"></a><button type="button" data-fdel="' + esc(f.id) + '" aria-label="ลบรูป">' + icon('x', 14) + '</button></span>'; }).join('')
      + (H.data.hasFolder ? '<label class="xadd2">' + icon('camera', 22) + '<span>ถ่าย / เลือกรูป</span><input type="file" accept="image/*" multiple id="gPick" hidden></label>' : '<span class="muted">ให้ผู้ดูแลระบบตั้งโฟลเดอร์ของฝ่ายก่อน จึงจะแนบรูปได้</span>');
  }
  function bindPhotos(g) {
    var D = H.day;
    if ($('gPick')) $('gPick').addEventListener('change', function () {
      var files = Array.prototype.slice.call(this.files || []); if (!files.length) return;
      var i = 0, fails = 0;
      var next = function () {
        if (i >= files.length) { toast(fails ? 'อัปโหลดไม่สำเร็จ ' + fails + ' รูป' : 'แนบรูปแล้ว'); return dayPage(); }
        var f = files[i++]; toast('กำลังอัปโหลดรูป ' + i + '/' + files.length + '…');
        shrink(f).then(function (p) {
          if (!p) { fails++; return next(); }
          return call('prdUploadPhoto', state.token, D.date, g, p.name, 'image/jpeg', p.b64).then(function (r) {
            if (!r.ok) { fails++; toast(r.error); return dayPage(); }
            var rep = H.data.reports.filter(function (x) { return x.date === D.date && x.kind === 'evening' && x.grp === g; })[0];
            if (rep) rep.files = r.files; else H.data.reports.push({ id: 'tmp', date: D.date, kind: 'evening', grp: g, files: r.files, problems: '', checks: '' });
            next();
          });
        }).catch(function (e) { onServerError(e); });
      };
      next();
    });
    on('[data-fdel]', 'click', function (el) {
      ask('ลบรูปนี้?').then(function (ok) {
        if (!ok) return;
        call('prdRemovePhoto', state.token, D.date, g, el.getAttribute('data-fdel')).then(function (r) {
          if (!r.ok) return toast(r.error);
          var rep = H.data.reports.filter(function (x) { return x.date === D.date && x.kind === 'evening' && x.grp === g; })[0]; if (rep) rep.files = r.files; dayPage();
        }).catch(onServerError);
      });
    }, $('dBody'));
  }
  // ---- ดูตัวอย่างการ์ด LINE แล้วส่ง
  function sendLine(kind, date, g) {
    if (needMe()) return;
    var L = H.data.line;
    if (!L.token || !L.group) {
      return ask({ title: 'ยังเชื่อม LINE ไม่ครบ', text: 'ตั้งค่า LINE ของฝ่ายผลิตก่อน (ใส่ token และผูกกลุ่ม) ที่เมนู "ตั้งค่า / LINE"', ok: 'ไปที่ตั้งค่า', cancel: 'ปิด', tone: 'info' }).then(function (ok) { if (ok) go('p_set'); });
    }
    wide({ icon: 'send', color: '#06c755', title: kind === 'morning' ? 'ส่งแผนผลิตเข้า LINE' : 'ส่งสรุป ' + g + ' · ' + GNAME[g] + ' เข้า LINE', ok: 'ส่งเข้ากลุ่ม',
      body: '<div class="xprev" id="xPrev"><span class="spinner dark"></span> กำลังสร้างตัวอย่าง…</div><p class="muted" id="xPrevN" style="font-size:13px"></p>',
      onOpen: function () {
        call('prdLinePreview', state.token, kind, date, g || '').then(function (r) {
          if (!$('xPrev')) return;
          $('xPrev').innerHTML = flexHtml(r.flex);
          $('xPrevN').textContent = 'ตัวอย่างการ์ดที่จะขึ้นในกลุ่ม' + (r.photos ? ' · ตามด้วยรูป ' + r.photos + ' รูป (ส่งแยกเป็นภาพ)' : '');
        }).catch(onServerError);
      },
      submit: function () {
        return call('prdSendLine', state.token, kind, date, g || '', me()).then(function (r) {
          if (!r.ok) return r.error;
          closeModal(); toast('ส่ง LINE แล้ว ✅');
          H.load(H.data.from, H.data.to).then(function () { H.day = null; if (state.page === 'p_day') dayPage(); }).catch(onServerError);
        });
      } });
  }
  // แปลง Flex (box / text) เป็น HTML ไว้ดูตัวอย่าง
  function flexHtml(m) {
    var px = { xxs: 10, xs: 11.5, sm: 13, md: 14.5, lg: 16, xl: 19, '3xl': 26 };
    var sp = function (v) { return /px$/.test(String(v)) ? v : ({ none: 0, xs: 2, sm: 4, md: 8, lg: 12, xl: 16, xxl: 20 }[v] || 0) + 'px'; };
    var node = function (n, parentLayout) {
      if (n.type === 'text') {
        var st = 'font-size:' + (px[n.size] || 14) + 'px;color:' + (n.color || '#111') + ';' + (n.weight === 'bold' ? 'font-weight:700;' : '') + (n.align === 'end' ? 'text-align:right;' : n.align === 'center' ? 'text-align:center;' : '')
          + (n.margin ? (parentLayout === 'horizontal' ? 'margin-left:' : 'margin-top:') + sp(n.margin) + ';' : '') + (n.flex === 0 ? 'flex:none;' : n.flex ? 'flex:' + n.flex + ' 1 0;' : '') + 'white-space:pre-wrap;word-break:break-word;min-width:0';
        return '<div style="' + st + '">' + esc(n.text) + '</div>';
      }
      var st2 = 'display:flex;flex-direction:' + (n.layout === 'horizontal' ? 'row' : 'column') + ';' + (n.backgroundColor ? 'background:' + n.backgroundColor + ';' : '') + (n.cornerRadius ? 'border-radius:' + n.cornerRadius + ';' : '')
        + (n.paddingAll ? 'padding:' + n.paddingAll + ';' : '') + (n.paddingStart ? 'padding-left:' + n.paddingStart + ';padding-right:' + (n.paddingEnd || 0) + ';' : '') + (n.paddingTop ? 'padding-top:' + n.paddingTop + ';' : '')
        + (n.margin ? (parentLayout === 'horizontal' ? 'margin-left:' : 'margin-top:') + sp(n.margin) + ';' : '') + (n.spacing && n.layout === 'horizontal' ? 'gap:' + sp(n.spacing) + ';' : '')
        + (n.width ? 'width:' + n.width + ';flex:none;' : n.flex ? 'flex:' + n.flex + ' 1 0;' : '') + 'min-width:0';
      return '<div style="' + st2 + '">' + (n.contents || []).map(function (c) { return node(c, n.layout); }).join('') + '</div>';
    };
    return '<div class="xbubble">' + node(m.contents.body, 'vertical') + '</div>';
  }

  // ==================== Dashboard ====================
  function dash() {
    var t = H.data.today, q = H.q;
    if (!q.from) { q.from = addDays(t, -6); q.to = t; }
    var lm = addDays(t.slice(0, 8) + '01', -1);
    var quick = [['7 วัน', addDays(t, -6), t], ['เดือนนี้', t.slice(0, 8) + '01', t], ['เดือนก่อน', lm.slice(0, 8) + '01', lm], ['3 เดือน', addDays(t, -89), t]];
    $('main').innerHTML = '<h3>ภาพรวมฝ่ายผลิต</h3><p class="lead">Yield · จำนวนผลิตเทียบมาตรฐาน · ของเสีย · Breakdown · <a href="' + esc(H.data.sheetUrl) + '" target="_blank" rel="noopener">เปิด Google Sheet</a></p>'
      + '<div class="pbar noprint"><div class="pchips" style="margin:0">' + quick.map(function (x) { return '<button class="chip' + (q.from === x[1] && q.to === x[2] ? ' on' : '') + '" data-q="' + x[1] + '|' + x[2] + '">' + x[0] + '</button>'; }).join('') + '</div>'
      + '<input type="date" id="qFrom" value="' + q.from + '" aria-label="ตั้งแต่"> – <input type="date" id="qTo" value="' + q.to + '" aria-label="ถึง"><button class="btn btn-sm btn-line" id="qPrint">' + icon('print', 16) + ' พิมพ์</button></div>'
      + '<div id="qOut"><div class="panel"><span class="spinner dark"></span> กำลังสรุป…</div></div>';
    on('[data-q]', 'click', function (el) { var p = el.getAttribute('data-q').split('|'); q.from = p[0]; q.to = p[1]; dash(); }, $('main'));
    ['qFrom', 'qTo'].forEach(function (id) { $(id).addEventListener('change', function () { var a = $('qFrom').value, b = $('qTo').value; if (a && b && a <= b) { q.from = a; q.to = b; dash(); } else toast('เลือกช่วงวันที่ให้ถูกต้อง'); }); });
    $('qPrint').addEventListener('click', function () { window.print(); });
    var my = H.dseq = (H.dseq || 0) + 1;
    dashCall('prdDashboard', [q.from, q.to], function (r) {
      if (my !== H.dseq || state.page !== 'p_dash') return;
      $('qOut').innerHTML = r.ok ? H.dashHtml(r) : '<div class="panel">' + esc(r.error) + '</div>';
    }).catch(onServerError);
  }
  H.dashHtml = function (r) {
    var k = r.kpi, tg = r.target;
    var tile = function (v, label, color, sub) { return '<div class="kpi" style="--k:' + color + '"><b>' + v + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
    var pct = function (a, b) { return b ? Math.round(a / b * 100) + '%' : '–'; };
    var html = '<div class="kpis">'
      + tile(k.yieldPct == null ? '–' : fmt(k.yieldPct, 1) + '%', 'Yield เฉลี่ย (งานผัด)', k.yieldPct == null ? '#64748b' : k.yieldPct >= tg ? '#16a34a' : '#dc2626', 'เป้า ≥ ' + tg + '% · ต่ำกว่าเป้า ' + k.below + ' จาก ' + k.runs + ' รายการ')
      + tile(pct(k.qtyIn, k.qtyRuns), 'ผลิตได้ตามช่วงจำนวน', k.qtyLow ? '#d97706' : '#16a34a', 'ตามช่วง ' + k.qtyIn + ' · ต่ำกว่า ' + k.qtyLow + ' (จาก ' + k.qtyRuns + ')')
      + tile(pct(k.onTime, k.judged), 'เสร็จตามกำหนด', k.late ? '#dc2626' : '#16a34a', 'ตามกำหนด ' + k.onTime + ' จาก ' + k.judged + ' · ช้า/เลยกำหนด ' + k.late + '<br>G2 ภายในวัน · G1/G3 ไม่เกิน 3 วัน')
      + tile(fmt(k.lossKg) + ' กก.', 'ของเสีย', '#b45309', fmt(k.lossQty, 0) + ' ชิ้น')
      + tile(fmt(k.bdMinutes, 0) + ' นาที', 'Breakdown เครื่องจักร', k.bdCount ? '#dc2626' : '#16a34a', k.bdCount + ' ครั้ง')
      + '</div>';
    var mx = 100;
    var pack = '<div class="panel pbox"><h4>' + icon('box', 18) + ' งานบรรจุ</h4><div class="li"><span>บรรจุลงซอง/ถ้วย (G1)</span><b>' + fmt(k.packed, 0) + ' ชิ้น</b></div><div class="li"><span>บรรจุลงลัง (G3)</span><b>' + fmt(k.cases, 0) + ' ลัง</b></div></div>';
    // จัดหน้า (ผู้ใช้ขอ 26/11/69): ซ้าย = Yield แยกสินค้า · ขวา = งานบรรจุ + เสร็จช้ากว่ากำหนด
    html += '<div class="xdg"><div class="xdcol"><div class="panel pbox"><h4>' + icon('chart', 18) + ' Yield แยกสินค้า <small class="muted">(เส้นประ = เป้า ' + tg + '%)</small></h4>' + (r.products.length ? r.products.map(function (p) {
      var y = p.yieldPct, ok = y != null && y >= p.target;
      return '<div class="xyr"><span title="' + esc(p.name) + '">' + esc(p.name) + '<small>' + p.runs + ' ครั้ง · Lost ' + (y == null ? '–' : fmt(100 - y, 1) + '%') + (p.expMin ? ' · ได้ ' + fmt(p.qty, 0) + ' (ควร ' + fmt(p.expMin, 0) + '–' + fmt(p.expMax, 0) + ')' : '') + (p.lossKg ? ' · เสีย ' + fmt(p.lossKg) + ' กก.' : '') + '</small></span>'
        + '<i><em style="width:' + Math.max(2, Math.min(100, (y || 0) / mx * 100)) + '%;background:' + (ok ? '#16a34a' : '#dc2626') + '"></em><u style="left:' + p.target + '%"></u></i><b class="' + (ok ? 'pos' : 'neg') + '">' + (y == null ? '–' : fmt(y, 1) + '%') + '</b></div>';
    }).join('') : '<div class="muted">ยังไม่มีผลงานผัดในช่วงนี้</div>') + '</div></div>'
      + '<div class="xdcol">' + pack + '<div class="panel pbox"><h4>' + icon('warn', 18) + ' เสร็จช้ากว่ากำหนด</h4>' + ((r.lateList || []).length ? (r.lateCauses || []).map(function (c) {
        return '<div class="li"><span>' + esc(c.name) + '</span><b class="neg">' + c.n + ' รายการ</b></div>';
      }).join('') + '<div style="margin-top:8px">' + r.lateList.map(function (x) {
        return '<div class="li"><span>' + esc(x.grp) + ' · ' + esc(x.product) + '</span><b class="neg">' + (x.finishDate ? 'เสร็จ ' + dd(x.finishDate) : 'ยังไม่เสร็จ') + '</b><small>ผลิต ' + dd(x.date) + ' · กำหนด ' + dd(x.deadline) + (x.cause ? ' · ' + esc(x.cause) : '') + '</small></div>';
      }).join('') + '</div>' : '<div class="muted">เสร็จตามกำหนดทุกรายการ 👍</div>')
      + '</div>'
      + '</div></div>';
    if (r.days.length > 1) {
      html += '<div class="panel pbox xdfull"><h4>' + icon('chart', 18) + ' Yield รายวัน</h4>' + (window.DCH ? (function () {   // กราฟเส้น + เส้นเป้า (21/11/69)
        var D2 = r.days, ys = D2.map(function (d) { return d.yieldPct; }).filter(function (v) { return v != null; });
        var lo = ys.length ? Math.max(0, Math.floor((Math.min.apply(null, ys.concat([tg])) - 5) / 5) * 5) : 0;
        return window.DCH.area({ labels: D2.map(function (d) { return dd(d.date).replace(/ \d+$/, ''); }), calloutLabel: function (i) { return dd(D2[i].date); }, unit: '%', target: tg, targetLabel: 'เป้า ' + tg + '%', yMin: lo, yMax: 100, height: 210,
          series: [{ name: 'Yield', color: '#16a34a', values: D2.map(function (d) { return d.yieldPct; }) }], fmt: function (v) { return fmt(v, 1); } });
      })() : '<div class="xdays">' + r.days.map(function (d) {
        var ok = d.yieldPct != null && d.yieldPct >= tg;
        return '<div class="xday" title="' + dd(d.date) + ': ' + (d.yieldPct == null ? '-' : d.yieldPct + '%') + '"><b>' + (d.yieldPct == null ? '-' : fmt(d.yieldPct, 0)) + '</b><em style="height:' + Math.max(3, Math.min(100, d.yieldPct || 0)) + '%;background:' + (ok ? '#16a34a' : '#dc2626') + '"></em><span>' + dd(d.date).replace(/ \d+$/, '') + '</span></div>';
      }).join('') + '</div>') + '</div>';
    }
    // Breakdown: ปัญหา / สาเหตุ / การแก้ไข + รูป (ผู้ใช้ขอ 26/11/69 — ทั้งหน้าฝ่ายผลิตและผู้บริหาร)
    var bl = r.bdList || [];
    html += '<div class="panel pbox xdfull"><h4>' + icon('gear2', 18) + ' Breakdown เครื่องจักร — ปัญหา · สาเหตุ · รูป <small class="muted">(' + (bl.length ? 'ล่าสุด ' + bl.length + ' ครั้ง' : 'ไม่มีในช่วงนี้') + ')</small></h4>'
      + (r.machines.length ? '<div class="xbdsum">' + r.machines.map(function (m) { return '<span class="xbdchip"><b>' + esc(m.name) + '</b> ' + fmt(m.minutes, 0) + ' นาที · ' + m.n + ' ครั้ง</span>'; }).join('') + '</div>' : '')
      + (bl.length ? '<div class="xbdl">' + bl.map(function (b) {
        var f = b.files || [];
        return '<div class="xbdc"><div class="xbdh"><b>' + esc(b.machine) + '</b><span class="xbdm">' + (b.minutes === '' || b.minutes == null ? 'ยังไม่จบ' : fmt(b.minutes, 0) + ' นาที') + '</span></div>'
          + '<small class="muted">' + dd(b.date) + ' · ' + esc(b.start) + (b.end ? '–' + esc(b.end) : '') + (b.grp ? ' · ' + esc(b.grp) : '') + (b.by ? ' · ' + esc(b.by) : '') + '</small>'
          + '<dl><dt>ปัญหา</dt><dd>' + esc(b.problem || '-') + '</dd><dt>สาเหตุ</dt><dd' + (b.cause ? '' : ' class="muted"') + '>' + esc(b.cause || 'ยังไม่ระบุ') + '</dd>' + (b.fix ? '<dt>การแก้ไข</dt><dd>' + esc(b.fix) + '</dd>' : '') + '</dl>'
          + (f.length ? '<div class="xbdimgs">' + f.map(function (x) { return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener" aria-label="ดูรูป ' + esc(b.machine) + '"><img src="' + esc(x.url) + '=w300" alt="" loading="lazy"></a>'; }).join('') + '</div>' : '<small class="muted">ไม่มีรูป</small>')
          + '</div>';
      }).join('') + '</div>' : '<div class="muted">ไม่มี Breakdown ในช่วงนี้ 👍</div>') + '</div>';
    return html;
  };

  // ==================== Breakdown ====================
  function bdPage() {
    var q = H.q, all = H.data.breakdowns.slice().sort(function (a, b) { return (b.date + b.start).localeCompare(a.date + a.start); });
    var mins = all.reduce(function (s, b) { return s + (Number(b.minutes) || 0); }, 0);
    $('main').innerHTML = '<h3>Breakdown เครื่องจักร</h3><p class="lead">เวลาที่เครื่องจักร / อุปกรณ์เสีย · ปัญหา · สาเหตุ · การแก้ไข (ข้อมูล ' + dd(H.data.from) + ' – ' + dd(H.data.to) + ')</p>'
      + '<div class="qtop"><button class="btn btn-primary" id="bAdd">' + icon('plus', 18) + ' บันทึก Breakdown</button><span class="muted">รวม ' + all.length + ' ครั้ง · ' + fmt(mins, 0) + ' นาที</span></div>'
      + '<div class="ptable-wrap"><table class="ptable"><thead><tr><th>วันที่</th><th>เครื่องจักร</th><th>เวลา</th><th>นาที</th><th>ปัญหา</th><th>สาเหตุ</th><th>การแก้ไข</th><th></th></tr></thead><tbody>'
      + (all.map(function (b) {
        return '<tr><td class="nw">' + dd(b.date) + (b.grp ? '<br><small>' + esc(b.grp) + '</small>' : '') + '</td><td><b>' + esc(b.machine) + '</b>' + ((b.files || []).length ? '<br><a href="' + esc(b.files[0].url) + '" target="_blank" rel="noopener" class="xbdph"><img src="' + esc(b.files[0].url) + '=w120" alt="" loading="lazy">' + (b.files.length > 1 ? '<em>+' + (b.files.length - 1) + '</em>' : '') + '</a>' : '') + '</td><td class="nw">' + esc(b.start) + (b.end ? '–' + esc(b.end) : '<br><small class="neg">ยังไม่จบ</small>') + '</td><td class="r">' + (b.minutes === '' ? '-' : b.minutes) + '</td>'
          + '<td>' + esc(b.problem) + '</td><td>' + esc(b.cause || '-') + '</td><td>' + esc(b.fix || '-') + '</td><td><button class="btn btn-line btn-sm" data-bd="' + esc(b.id) + '">แก้ไข</button></td></tr>';
      }).join('') || '<tr><td colspan="8" class="muted">ยังไม่มีรายการ</td></tr>') + '</tbody></table></div>';
    $('bAdd').addEventListener('click', function () { bdForm({ date: H.data.today }, bdPage); });
    on('[data-bd]', 'click', function (el) { bdForm(H.data.breakdowns.filter(function (b) { return b.id === el.getAttribute('data-bd'); })[0], bdPage); }, $('main'));
  }
  function bdForm(b0, after) {
    var b = JSON.parse(JSON.stringify(b0)), isNew = !b.id, machines = list(S_().machines);
    H.data.breakdowns.forEach(function (x) { if (x.machine && machines.indexOf(x.machine) < 0) machines.push(x.machine); });
    var now = new Date(), hhmm = pad(now.getHours()) + ':' + pad(now.getMinutes());
    wide({ icon: 'gear2', title: isNew ? 'บันทึก Breakdown เครื่องจักร' : 'แก้ไข Breakdown', ok: 'บันทึก',
      body: '<div class="pform"><div class="pf"><label for="bDate">วันที่ *</label><input id="bDate" type="date" value="' + esc(b.date || H.data.today) + '"></div>'
        + '<div class="pf"><label for="bGrp">กลุ่มงาน</label><select id="bGrp"><option value="">— ไม่ระบุ —</option>' + GROUPS.map(function (g) { return '<option value="' + g[0] + '"' + (b.grp === g[0] ? ' selected' : '') + '>' + g[0] + ' · ' + g[1] + '</option>'; }).join('') + '</select></div>'
        + '<div class="pf full"><label for="bMac">เครื่องจักร / อุปกรณ์ *</label><input id="bMac" list="bMacL" value="' + esc(b.machine || '') + '" placeholder="พิมพ์ชื่อเครื่อง หรือเลือกจากรายการ" maxlength="80"><datalist id="bMacL">' + machines.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist></div>'
        + '<div class="pf"><label for="bStart">เวลาเริ่ม *</label><input id="bStart" type="time" value="' + esc(b.start || hhmm) + '"></div>'
        + '<div class="pf"><label for="bEnd">เวลาจบ <small class="muted">(ยังไม่จบ เว้นว่าง)</small></label><input id="bEnd" type="time" value="' + esc(b.end || '') + '"></div>'
        + '<div class="pf full"><label for="bProb">ปัญหา *</label><textarea id="bProb" rows="2" placeholder="อาการที่เกิด">' + esc(b.problem || '') + '</textarea></div>'
        + '<div class="pf full"><label for="bCause">สาเหตุ</label><textarea id="bCause" rows="2" placeholder="เกิดจากอะไร เช่น สายพานขาด / ใบมีดสึก">' + esc(b.cause || '') + '</textarea></div>'
        + '<div class="pf full"><label for="bFix">การแก้ไข</label><textarea id="bFix" rows="2" placeholder="ทำอะไรไป / ใครแก้">' + esc(b.fix || '') + '</textarea></div>'
        + '<div class="pf full"><label>รูปถ่าย</label>' + (H.data.hasFolder ? '<div class="xphotos" id="bPh"></div><div class="xbdbtn"><label class="btn btn-line btn-sm">' + icon('camera', 16) + ' ถ่ายรูป<input type="file" accept="image/*" capture="environment" id="bCam" hidden></label>'
          + '<label class="btn btn-line btn-sm">' + icon('box', 16) + ' เลือกจากคลังรูป<input type="file" accept="image/*" multiple id="bLib" hidden></label></div>' : '<span class="muted">ให้ผู้ดูแลระบบตั้งโฟลเดอร์ของฝ่ายก่อน จึงจะแนบรูปได้</span>') + '</div></div>'
        + (isNew ? '' : '<button type="button" class="link-btn danger" id="bDel">' + icon('trash', 14) + ' ลบรายการนี้</button>'),
      onOpen: function () {
        // รูป: ที่บันทึกแล้ว (ลบได้ทันที) + รูปใหม่ที่รออัปโหลดตอนกดบันทึก
        var saved = (b.files || []).slice(), pend = [];
        var draw = function () {
          if (!$('bPh')) return;
          $('bPh').innerHTML = saved.map(function (f) { return '<span class="xph"><a href="' + esc(f.url) + '" target="_blank" rel="noopener"><img src="' + esc(f.url) + '=w240" alt="" loading="lazy"></a><button type="button" data-bdf="' + esc(f.id) + '" aria-label="ลบรูป">' + icon('x', 14) + '</button></span>'; }).join('')
            + pend.map(function (f, k) { return '<span class="xph"><img src="' + f.preview + '" alt=""><em class="xnew">ใหม่</em><button type="button" data-bdp="' + k + '" aria-label="เอารูปออก">' + icon('x', 14) + '</button></span>'; }).join('')
            + (saved.length + pend.length ? '' : '<span class="muted" style="font-size:13px">ยังไม่มีรูป</span>');
        };
        var add = function (input) {
          Array.prototype.slice.call(input.files || []).forEach(function (f) { if (saved.length + pend.length < 10) pend.push({ file: f, preview: URL.createObjectURL(f) }); });
          input.value = ''; draw();
        };
        if ($('bCam')) { $('bCam').addEventListener('change', function () { add(this); }); $('bLib').addEventListener('change', function () { add(this); }); }
        if ($('bPh')) $('bPh').addEventListener('click', function (e) {
          var p = e.target.closest('[data-bdp]'), f = e.target.closest('[data-bdf]');
          if (p) { pend.splice(+p.getAttribute('data-bdp'), 1); draw(); }
          if (f) ask({ title: 'ลบรูปนี้?', ok: 'ลบ', tone: 'danger' }).then(function (ok) {
            if (!ok) return;
            call('prdRemoveBdPhoto', state.token, b.id, f.getAttribute('data-bdf')).then(function (r) { if (!r.ok) return toast(r.error); saved = r.files; b0.files = r.files; draw(); }).catch(onServerError);
          });
        });
        draw();
        H.bdPend = pend;
        if ($('bDel')) $('bDel').addEventListener('click', function () {
          ask({ title: 'ลบ Breakdown นี้?', text: b.machine + ' · ' + dd(b.date) }).then(function (ok) {
            if (!ok) return;
            call('prdDeleteBreakdown', state.token, b.id).then(function (r) { if (!r.ok) return toast(r.error); closeModal(); H.data.breakdowns = H.data.breakdowns.filter(function (x) { return x.id !== b.id; }); toast('ลบแล้ว'); after(); }).catch(onServerError);
          });
        });
      },
      submit: function () {
        var o = { id: b.id, date: $('bDate').value, grp: $('bGrp').value, machine: $('bMac').value.trim(), start: $('bStart').value, end: $('bEnd').value, problem: $('bProb').value.trim(), cause: $('bCause').value.trim(), fix: $('bFix').value.trim(), by: me() };
        if (!o.machine) return Promise.resolve('ใส่ชื่อเครื่องจักร / อุปกรณ์');
        if (!o.start) return Promise.resolve('ใส่เวลาเริ่ม');
        if (!o.problem) return Promise.resolve('เขียนปัญหาที่เกิด');
        var pend = (H.bdPend || []).slice();
        return call('prdSaveBreakdown', state.token, o).then(function (r) {
          if (!r.ok) return r.error;
          var bd = r.breakdown, a = H.data.breakdowns, put = function () { var i = a.map(function (x) { return x.id; }).indexOf(bd.id); if (i >= 0) a[i] = bd; else a.push(bd); };
          put();
          if (!pend.length) { closeModal(); toast('บันทึกแล้ว'); return after(); }
          // อัปโหลดรูปทีละรูป (ย่อก่อนส่ง)
          var i = 0, fails = 0;
          var next = function () {
            if (i >= pend.length) { put(); closeModal(); toast(fails ? 'บันทึกแล้ว · อัปโหลดรูปไม่สำเร็จ ' + fails + ' รูป' : 'บันทึกแล้ว พร้อมรูป ' + pend.length + ' รูป'); return after(); }
            var f = pend[i++]; toast('กำลังอัปโหลดรูป ' + i + '/' + pend.length + '…');
            return shrink(f.file).then(function (x) {
              if (!x) { fails++; return next(); }
              return call('prdUploadBdPhoto', state.token, bd.id, x.name, 'image/jpeg', x.b64).then(function (u) { if (u.ok) bd.files = u.files; else fails++; return next(); });
            });
          };
          return next();
        });
      } });
  }

  // ==================== สินค้า & มาตรฐาน ====================
  function prodPage() {
    var q = H.q, s = (q.ps || '').toLowerCase(), cats = {}, order = [];
    H.data.products.forEach(function (p) { if (s && (p.name + ' ' + p.category).toLowerCase().indexOf(s) < 0) return; var c = p.category || 'อื่น ๆ'; if (!cats[c]) { cats[c] = []; order.push(c); } cats[c].push(p); });
    $('main').innerHTML = '<h3>สินค้า & มาตรฐาน Yield</h3><p class="lead">มาตรฐานต่อ 1 batch: น้ำหนักวัตถุดิบ และช่วงจำนวนที่ควรผลิตได้ · Yield ขั้นต่ำ ' + esc(S_().target) + '% (ตั้งรายสินค้าได้)</p>'
      + '<div class="pbar"><div class="psearch">' + icon('search', 18) + '<input id="pSearch" placeholder="ค้นหาสินค้า" value="' + esc(q.ps || '') + '"></div><button class="btn btn-sm btn-primary" id="pAdd">' + icon('plus', 16) + ' เพิ่มสินค้า</button></div>'
      + order.map(function (c) {
        return '<div class="panel" style="padding:0;overflow:hidden;margin-bottom:12px"><div class="xcat">' + esc(c) + ' <small>' + cats[c].length + ' รายการ</small></div><div class="ptable-wrap"><table class="ptable"><thead><tr><th>สินค้า</th><th class="r">วัตถุดิบ/batch</th><th class="r">ควรได้/batch</th><th class="r">Yield ขั้นต่ำ</th><th></th></tr></thead><tbody>'
          + cats[c].map(function (p) {
            return '<tr' + (p.active === 'ไม่ใช้' ? ' class="xoff"' : '') + '><td><b>' + esc(p.name) + '</b>' + (p.active === 'ไม่ใช้' ? ' <small class="muted">(ไม่ใช้แล้ว)</small>' : '') + '</td><td class="r nw">' + fmt(p.rawKg, 3) + ' กก.</td>'
              + '<td class="r nw">' + fmt(p.qtyMin, 0) + (p.qtyMax !== p.qtyMin ? '–' + fmt(p.qtyMax, 0) : '') + ' ' + esc(p.unit || '') + '</td><td class="r">' + target(p) + '%</td><td><button class="btn btn-line btn-sm" data-pe="' + esc(p.id) + '">แก้ไข</button></td></tr>';
          }).join('') + '</tbody></table></div></div>';
      }).join('') || '<div class="panel muted">ไม่พบสินค้า</div>';
    $('pSearch').addEventListener('input', function () { q.ps = this.value; var pos = this.selectionStart; prodPage(); var el = $('pSearch'); el.focus(); el.setSelectionRange(pos, pos); });
    $('pAdd').addEventListener('click', function () { prodForm({}, prodPage); });
    on('[data-pe]', 'click', function (el) { prodForm(prodOf(el.getAttribute('data-pe')), prodPage); }, $('main'));
  }
  function prodForm(p0, after) {
    var p = JSON.parse(JSON.stringify(p0 || {})), isNew = !p.id, cats = [];
    H.data.products.forEach(function (x) { if (x.category && cats.indexOf(x.category) < 0) cats.push(x.category); });
    wide({ icon: 'box', title: isNew ? 'เพิ่มสินค้า' : 'แก้ไขสินค้า', ok: 'บันทึก',
      body: '<div class="pform"><div class="pf full"><label for="xN">ชื่อสินค้า *</label><input id="xN" value="' + esc(p.name || '') + '" maxlength="120"></div>'
        // หมวด: เลือกจากรายการ (ผู้ใช้ขอ 22/11/69) + "หมวดใหม่…" พิมพ์เองได้
        + '<div class="pf"><label for="xCs">หมวด</label><select id="xCs"><option value="">— เลือกหมวด —</option>' + cats.sort(function (a, b) { return a.localeCompare(b, 'th'); }).map(function (c) { return '<option' + (p.category === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '<option value="__new">＋ หมวดใหม่…</option></select>'
        + '<input id="xC" maxlength="60" placeholder="พิมพ์ชื่อหมวดใหม่" style="display:none;margin-top:6px"></div>'
        + '<div class="pf"><label for="xU">หน่วยนับ</label><input id="xU" list="xUL" value="' + esc(p.unit || '') + '" placeholder="เช่น ซอง" maxlength="20"><datalist id="xUL">' + list(S_().units).map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div>'
        + '<div class="pf"><label for="xR">น้ำหนักวัตถุดิบต่อ batch (กก.)</label><input id="xR" inputmode="decimal" value="' + esc(p.rawKg == null ? '' : p.rawKg) + '"></div>'
        + '<div class="pf"><label for="xT">Yield ขั้นต่ำ (%)</label><input id="xT" inputmode="decimal" value="' + esc(p.target == null ? '' : p.target) + '" placeholder="ว่าง = ' + esc(S_().target) + '"></div>'
        + '<div class="pf"><label for="xMin">ควรได้ต่อ batch — ต่ำสุด</label><input id="xMin" inputmode="numeric" value="' + esc(p.qtyMin == null ? '' : p.qtyMin) + '"></div>'
        + '<div class="pf"><label for="xMax">ควรได้ต่อ batch — สูงสุด</label><input id="xMax" inputmode="numeric" value="' + esc(p.qtyMax == null ? '' : p.qtyMax) + '"></div>'
        + (isNew ? '' : '<label class="xchk pf full"><input type="checkbox" id="xA"' + (p.active === 'ไม่ใช้' ? ' checked' : '') + '> เลิกผลิตสินค้านี้แล้ว (ซ่อนจากรายการให้เลือก)</label>') + '</div>',
      submit: function () {
        var cs = $('xCs').value, o = { id: p.id, name: $('xN').value.trim(), category: cs === '__new' ? $('xC').value.trim() : cs, unit: $('xU').value.trim(), rawKg: $('xR').value, target: $('xT').value, qtyMin: $('xMin').value, qtyMax: $('xMax').value, active: !($('xA') && $('xA').checked) };
        if (!o.name) return Promise.resolve('ใส่ชื่อสินค้า');
        if (num(o.qtyMin) !== '' && num(o.qtyMax) !== '' && num(o.qtyMax) < num(o.qtyMin)) return Promise.resolve('จำนวนสูงสุดต้องไม่น้อยกว่าต่ำสุด');
        return call('prdSaveProduct', state.token, o).then(function (r) {
          if (!r.ok) return r.error;
          var a = H.data.products, i = a.map(function (x) { return x.id; }).indexOf(r.product.id); if (i >= 0) a[i] = r.product; else a.push(r.product);
          closeModal(); toast(isNew ? 'เพิ่มสินค้าแล้ว' : 'บันทึกแล้ว'); after(r.product);
        });
      } });
    var cs = $('xCs');
    if (cs) cs.addEventListener('change', function () { var n = this.value === '__new'; $('xC').style.display = n ? '' : 'none'; if (n) $('xC').focus(); });
  }

  // ==================== ตั้งค่า / LINE ====================
  function settings() {
    var s = S_(), L = H.data.line;
    var ta = function (k, label, hint) { return '<div class="pf full"><label for="s_' + k + '">' + label + '</label><textarea id="s_' + k + '" rows="2" placeholder="' + esc(hint || '') + '">' + esc(s[k] || '') + '</textarea></div>'; };
    $('main').innerHTML = '<h3>ตั้งค่า / LINE</h3><p class="lead">รายการตัวเลือก (คั่นด้วย , ) · เป้าหมาย · การเชื่อม LINE กลุ่มฝ่ายผลิต</p>'
      + '<div class="panel pbox"><h4>' + icon('send', 18) + ' LINE กลุ่มฝ่ายผลิต</h4>'
      + (L.token && L.group
        ? '<div class="a7chk ok"><i>✓</i><span>เชื่อมต่อ LINE เรียบร้อย' + (L.botName ? ' (บอท "' + esc(L.botName) + '")' : '') + ' — แผนผลิตและสรุปงานจะส่งเข้ากลุ่มที่ผูกไว้</span></div>'
          + '<div class="a7lineacts"><button class="btn btn-line btn-sm" id="sTest">' + icon('send', 16) + ' ส่งข้อความทดสอบเข้ากลุ่ม</button>'
          + '<button class="btn btn-line btn-sm" id="sGroup">' + icon('gear', 16) + ' เปลี่ยนกลุ่มที่รับรายงาน</button>'
          + '<button class="btn btn-line btn-sm" id="sTokChg">' + icon('gear', 16) + ' เปลี่ยน token / OA</button></div>'
        : '<div class="a7chk ' + (L.token ? 'ok' : 'bad') + '"><i>' + (L.token ? '✓' : '✕') + '</i><span>PROD_LINE_TOKEN (Channel access token) ' + (L.token ? 'ใส่แล้ว' : 'ยังไม่ได้ใส่') + '</span></div>'
          + '<div class="a7chk bad"><i>✕</i><span>กลุ่ม LINE ที่รับรายงาน ยังไม่ได้ผูก</span></div>'
          + '<ol class="a7ol">'
          + (L.token ? '' : '<li>วาง Channel access token (long-lived) ของ OA ที่จะใช้ส่งรายงานผลิต แล้วกด "บันทึก token" — ระบบตรวจกับ LINE ให้ก่อนบันทึก (ใช้ OA / token เดียวกับฝ่ายบัญชีก็ได้)' + tokenBox() + '</li>')
          + '<li>ใน LINE Developers → Messaging API ของ OA นั้น: ใส่ Webhook URL ด้านล่าง แล้วเปิด Use webhook และ Allow bot to join group chats (ถ้าใช้ OA เดียวกับฝ่ายบัญชี ตั้งไว้แล้ว ข้ามได้)' + copyBox(L.webhook, 'Webhook URL') + '</li>'
          + '<li>' + bindStep(L.setupCode) + '</li></ol>')
      + (L.sharedAcc ? '<p class="muted" style="margin:8px 0 0">ใช้บอทตัวเดียวกับฝ่ายบัญชี — คำสั่งที่มีคำว่า "ผลิต" เป็นของฝ่ายผลิต</p>'
        : L.accBot ? '<div class="a7lineacts"><button class="btn btn-line btn-sm" id="sUseAcc">' + icon('send', 16) + ' ใช้บอทตัวเดียวกับฝ่ายบัญชี</button></div>' : '')
      + '</div>'
      + '<div class="panel pbox" style="margin-top:14px"><h4>' + icon('chart', 18) + ' เป้าหมาย</h4><div class="pform"><div class="pf"><label for="s_target">Yield ขั้นต่ำ (%) ของทุกสินค้า</label><input id="s_target" inputmode="decimal" value="' + esc(s.target) + '"></div></div></div>'
      + '<div class="panel pbox" style="margin-top:14px"><h4>' + icon('list', 18) + ' ตัวเลือก</h4><div class="pform">'
      + ta('machines', 'รายชื่อเครื่องจักร / อุปกรณ์', 'เช่น กระทะผัด 1, เครื่องซีล 2, ตู้เย็น') + ta('people', 'รายชื่อผู้บันทึก (ตัวเลือกในช่อง ผู้บันทึก)', 'เช่น สมชาย, สมหญิง') + ta('lossCauses', 'สาเหตุของเสีย') + ta('lateCauses', 'สาเหตุที่เสร็จช้ากว่ากำหนด', 'Breakdown เครื่องจักร, วัตถุดิบไม่พอ / มาช้า') + ta('checks', 'รายการปิดงานตอนเย็น', 'ปิดน้ำ, ปิดไฟ, ปิดแอร์')
      + ta('units', 'หน่วยนับสินค้า', 'ซอง, ถ้วย, กระปุก, ดวง') + ta('sectionTitles', 'หัวข้อสำเร็จรูปสำหรับข้อความเย็น', 'เตรียมวัตถุดิบ, น้ำพริกค้างแพ็ค') + ta('morningNote', 'ข้อความท้ายแผนผลิตตอนเช้า (ค่าเริ่มต้น)') + '</div></div>'
      + '<div class="qsave"><button class="btn btn-primary" id="sSave">' + icon('check', 18) + ' บันทึกการตั้งค่า</button></div>';
    bindCopy($('main'));
    if ($('sGroup')) $('sGroup').addEventListener('click', changeGroup);
    if ($('sTokSave')) bindToken($('main'));
    if ($('sTokChg')) $('sTokChg').addEventListener('click', function () {
      wide({ icon: 'send', title: 'เปลี่ยน token / OA ของฝ่ายผลิต', noCancel: true, ok: 'ปิด', body: '<p style="margin-top:0">วาง Channel access token ใหม่ ระบบตรวจกับ LINE ก่อนบันทึก · ถ้าเป็น OA ตัวใหม่ ต้องผูกกลุ่มใหม่อีกครั้ง</p>' + tokenBox(),
        onOpen: function () { bindToken($('mBody')); }, submit: function () { closeModal(); return Promise.resolve(); } });
    });
    if ($('sUseAcc')) $('sUseAcc').addEventListener('click', function () {
      ask({ title: 'ใช้บอทตัวเดียวกับฝ่ายบัญชี?', text: 'รายงานฝ่ายผลิตจะส่งด้วยบอทของฝ่ายบัญชี และต้องผูกกลุ่มใหม่: พิมพ์คำสั่งตั้งค่ากลุ่ม ผลิต ในกลุ่มที่ต้องการ (บอทบัญชีต้องอยู่ในกลุ่มนั้น)', ok: 'เปลี่ยนเลย', tone: 'info' }).then(function (yes) {
        if (!yes) return;
        call('prdUseAccBot', state.token).then(function (r) {
          if (!r.ok) return toast(r.error);
          H.data.line = r.line; toast('เปลี่ยนเป็นบอทฝ่ายบัญชีแล้ว — ผูกกลุ่มตามขั้นตอนด้านล่าง'); settings();
        }).catch(onServerError);
      });
    });
    if ($('sTest')) $('sTest').addEventListener('click', function () { call('prdLineTest', state.token).then(function (r) { toast(r.ok ? 'ส่งข้อความทดสอบแล้ว' : r.error); }).catch(onServerError); });
    $('sSave').addEventListener('click', function () {
      var o = {}, b = this; ['target', 'machines', 'people', 'lossCauses', 'lateCauses', 'checks', 'units', 'sectionTitles', 'morningNote'].forEach(function (k) { if ($('s_' + k)) o[k] = $('s_' + k).value.trim(); });
      if (!(Number(o.target) > 0 && Number(o.target) <= 100)) return toast('Yield ขั้นต่ำต้องอยู่ระหว่าง 1–100');
      b.disabled = true;
      call('prdSaveSettings', state.token, o).then(function (r) { b.disabled = false; if (!r.ok) return toast(r.error); H.data.settings = r.settings; toast('บันทึกการตั้งค่าแล้ว'); }).catch(function (e) { b.disabled = false; onServerError(e); });
    });
  }
  // ---- LINE token: ใส่จากหน้านี้ได้เลย (เก็บใน Script Property PROD_LINE_TOKEN ฝั่งระบบ ไม่แสดงค่ากลับ)
  function tokenBox() { return '<div class="a7copy xtok"><input type="password" id="sTok" placeholder="วาง Channel access token ที่นี่" autocomplete="off" spellcheck="false" aria-label="Channel access token"><button class="btn btn-primary btn-sm" id="sTokSave" type="button">บันทึก token</button></div>'; }
  function bindToken(root) {
    var b = root.querySelector('#sTokSave'), inp = root.querySelector('#sTok');
    b.addEventListener('click', function () {
      var v = inp.value.replace(/\s+/g, '');
      if (!v) { inp.focus(); return toast('วาง token ก่อน'); }
      b.disabled = true; b.innerHTML = '<span class="spinner"></span> กำลังตรวจกับ LINE…';
      call('prdSetLineToken', state.token, v).then(function (r) {
        b.disabled = false; b.textContent = 'บันทึก token';
        if (!r.ok) return toast(r.error);
        inp.value = ''; H.data.line = r.line; closeModal();
        toast('บันทึก token แล้ว ✅' + (r.botName ? ' (OA: ' + r.botName + ')' : '') + (r.regroup || !r.line.group ? ' — ต่อไปผูกกลุ่ม LINE' : ''));
        settings();
      }).catch(function (e) { b.disabled = false; b.textContent = 'บันทึก token'; onServerError(e); });
    });
  }
  // ---- LINE: คัดลอกคำสั่ง / เปลี่ยนกลุ่ม (แบบเดียวกับฝ่ายบัญชี)
  function copyBox(text, label) { return '<div class="a7copy"><input readonly value="' + esc(text) + '" aria-label="' + esc(label) + '"><button class="btn btn-line btn-sm" data-copy="' + esc(text) + '">คัดลอก</button></div>'; }
  function bindStep(code) {
    var bn = (H.data.line || {}).botName;
    return ((H.data.line || {}).sharedAcc ? 'ในกลุ่มที่มีบอท' + (bn ? ' <b>"' + esc(bn) + '"</b>' : 'ของฝ่ายบัญชี') + ' อยู่แล้ว พิมพ์ข้อความนี้'
      : 'เชิญบอท LINE ของฝ่ายผลิต' + (bn ? ' <b>"' + esc(bn) + '"</b>' : '') + ' เข้ากลุ่ม (ต้องเป็นบอทตัวนี้ ไม่ใช่บอทฝ่ายบัญชี) แล้วพิมพ์ข้อความนี้ในกลุ่ม') + ' รอบอทตอบ "✅ ตั้งกลุ่มนี้…" จึงเสร็จ' + copyBox('ตั้งค่ากลุ่ม ผลิต ' + (code || ''), 'คำสั่งผูกกลุ่ม')
      + '<small class="muted">รหัสใช้ได้ครั้งเดียว</small>';
  }
  function bindCopy(root) {
    on('[data-copy]', 'click', function (el) {
      var t = el.getAttribute('data-copy'), done = function () { toast('คัดลอกแล้ว'); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () { el.previousSibling.select(); });
      else { el.previousSibling.select(); document.execCommand('copy'); done(); }
    }, root);
  }
  // เปลี่ยนกลุ่ม: ดึงรหัสล่าสุดก่อน (รหัสเดิมใช้ไปแล้ว)
  function changeGroup() {
    wide({ icon: 'send', title: 'เปลี่ยนกลุ่มที่รับรายงาน', noCancel: true, ok: 'ปิด',
      body: '<div id="gBody"><span class="spinner dark"></span> กำลังโหลดรหัสล่าสุด…</div><p class="muted">พิมพ์ในกลุ่มใหม่แล้ว แผนผลิตและสรุปงานครั้งต่อไปจะส่งไปกลุ่มใหม่แทน (กลุ่มเดิมจะไม่ได้รับ)</p>',
      onOpen: function () {
        call('prdLoad', state.token, H.data.from, H.data.to).then(function (d) {
          H.data.line = d.line;
          var g = $('gBody'); if (!g) return;
          g.innerHTML = '<ol class="a7ol"><li>' + bindStep(d.line.setupCode) + '</li></ol>'; bindCopy(g);
        }).catch(onServerError);
      },
      submit: function () { closeModal(); return Promise.resolve(); } });
  }
  // ==================== นำเข้าไฟล์ Yield (Excel) ย้อนหลัง ====================
  // ไฟล์ของฝ่าย: 1 ชีต = 1 วัน (หัว "วันที่ dd/mm/yyyy") · หัวตาราง รายชื่อสินค้า / น้ำหนักวัตถุดิบ / น้ำหนักหลังผัด / น้ำหนักหลังทำเย็น / Yield / จำนวนสินค้า / จำนวนสินค้าที่ได้จริง
  // ส่งเฉพาะแถวที่มีผลจริง → prdImportYield (ตรวจก่อน dry=true แล้วค่อยบันทึก) · ตัวเลขในไฟล์ = ค่าเฉลี่ยต่อ batch
  var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve();
    return new Promise(function (ok, fail) {
      var sc = document.createElement('script'); sc.src = XLSX_URL; sc.onload = ok; sc.onerror = function () { fail(new Error('โหลดตัวอ่านไฟล์ Excel ไม่ได้ — ตรวจอินเทอร์เน็ต')); };
      document.head.appendChild(sc);
    });
  }
  function yieldDate(rows, sheetName) {
    for (var i = 0; i < Math.min(rows.length, 6); i++) for (var j = 0; j < rows[i].length; j++) {
      var c = rows[i][j];
      if (typeof c === 'number' && c > 30000 && c < 80000) { var d = XLSX.SSF.parse_date_code(c); return d.y + '-' + pad(d.m) + '-' + pad(d.d); }
      var m = String(c).match(/(\d{1,2})\s*[\/.]+\s*(\d{1,2})\s*[\/.]+\s*(\d{4})/);
      if (m) { var y = +m[3]; if (y > 2400) y -= 543; return y + '-' + pad(m[2]) + '-' + pad(m[1]); }
    }
    return '';
  }
  H.parseYield = function (wb, fileName) {
    var items = [], skipped = [];
    wb.SheetNames.forEach(function (sn) {
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' }), hi = -1;
      for (var i = 0; i < Math.min(rows.length, 12); i++) if (rows[i].some(function (c) { return String(c).trim() === 'รายชื่อสินค้า'; })) { hi = i; break; }
      if (hi < 0) return skipped.push(sn + ' (ไม่พบหัวตาราง)');
      var hd = rows[hi].map(function (c) { return String(c).replace(/\s+/g, ''); });
      var col = function (fn) { for (var k = 0; k < hd.length; k++) if (fn(hd[k])) return k; return -1; };
      var cN = col(function (h) { return h === 'รายชื่อสินค้า'; }), cR = col(function (h) { return /วัตถุดิบ/.test(h); }), cF = col(function (h) { return /หลังผัด/.test(h); }),
        cC = col(function (h) { return /ทำเย็น/.test(h); }), cA = col(function (h) { return /ได้จริง/.test(h); }), cS = col(function (h) { return /^จำนวนสินค้า$/.test(h); });
      var date = yieldDate(rows.slice(0, hi + 1), sn);
      if (!date) return skipped.push(sn + ' (ไม่พบวันที่)');
      var cat = '', got = 0, at = function (r, k) { return k < 0 ? '' : r[k]; };
      rows.slice(hi + 1).forEach(function (r) {
        var name = String(at(r, cN)).trim(); if (!name) return;
        var vals = [cR, cF, cC, cA, cS].map(function (k) { return at(r, k); });
        if (vals.every(function (v) { return String(v).trim() === ''; })) { cat = name; return; }
        var it = { date: date, cat: cat, name: name, rawKg: num(at(r, cR)), fryKg: num(at(r, cF)), coolKg: num(at(r, cC)), actQty: num(at(r, cA)), std: String(at(r, cS)).trim() };
        if (it.fryKg === '' && it.coolKg === '' && it.actQty === '') return;
        if (it.actQty !== '') it.actQty = Math.round(it.actQty * 100) / 100;
        it._sheet = sn; items.push(it); got++;
      });
      if (!got) skipped.push(sn + ' (ไม่มีผลผลิต)');
    });
    // วันที่ในชีตพิมพ์ผิดเดือน (เช่น ชีต "10.09" เขียนวันที่ 10/10/2026): เดือนไม่ตรงกับเดือนส่วนใหญ่ของไฟล์ แต่ชื่อชีต dd.mm ตรง → ใช้ตามชื่อชีต
    var cnt = {}; items.forEach(function (x) { var k = x.date.slice(0, 7); cnt[k] = (cnt[k] || 0) + 1; });
    var main = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0], fixed = {};
    items.forEach(function (x) {
      var m = String(x._sheet).match(/^\s*(\d{1,2})\.(\d{1,2})/);
      if (main && x.date.slice(0, 7) !== main && m && pad(m[2]) === main.slice(5, 7) && +m[1] >= 1 && +m[1] <= 31) { fixed[x._sheet] = x.date + ' → ' + main + '-' + pad(m[1]); x.date = main + '-' + pad(m[1]); }
      delete x._sheet;
    });
    Object.keys(fixed).forEach(function (k) { skipped.push('ชีต ' + k + ': วันที่ในชีตไม่ตรงชื่อชีต ใช้ตามชื่อชีต (' + fixed[k] + ')'); });
    return { items: items, skipped: skipped, file: fileName };
  };
  function importPage() {
    var st = H.imp || (H.imp = {});
    var html = '<h3>นำเข้าไฟล์ Yield (Excel)</h3><p class="lead">ไฟล์ Yield รายเดือนของฝ่ายผลิต (1 ชีต = 1 วัน) · ระบบอ่านเฉพาะสินค้าที่มีผลจริงในวันนั้น แล้วบันทึกเป็นผลงานผัด (G2) ย้อนหลัง · เลือกได้หลายไฟล์พร้อมกัน · นำเข้าไฟล์เดิมซ้ำ = แก้ของเดิม ไม่เพิ่มซ้ำ</p>'
      + '<div class="panel noprint"><label class="btn btn-primary" style="cursor:pointer">' + icon('upload', 16) + ' เลือกไฟล์ Excel<input type="file" id="yFile" accept=".xlsx,.xls" multiple hidden></label>'
      + (st.files ? ' <span class="muted">' + esc(st.files.join(', ')) + '</span>' : '') + '</div><div id="yOut">' + (st.html || '') + '</div>';
    $('main').innerHTML = html;
    $('yFile').addEventListener('change', function () {
      var files = Array.prototype.slice.call(this.files || []); if (!files.length) return;
      $('yOut').innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังอ่านไฟล์…</div>';
      loadXlsx().then(function () {
        return Promise.all(files.map(function (f) {
          return new Promise(function (ok, fail) { var fr = new FileReader(); fr.onload = function () { try { ok(H.parseYield(XLSX.read(new Uint8Array(fr.result), { type: 'array' }), f.name)); } catch (e) { fail(new Error(f.name + ': อ่านไฟล์ไม่ได้')); } }; fr.onerror = function () { fail(new Error(f.name + ': อ่านไฟล์ไม่ได้')); }; fr.readAsArrayBuffer(f); });
        }));
      }).then(function (res) {
        var items = [], skipped = [];
        res.forEach(function (r) { items = items.concat(r.items); r.skipped.forEach(function (x) { skipped.push(r.file + ' · ' + x); }); });
        st.items = items; st.skipped = skipped; st.files = files.map(function (f) { return f.name; });
        if (!items.length) { st.html = '<div class="panel">ไม่พบแถวที่มีผลผลิตในไฟล์ — ตรวจว่าเป็นไฟล์ Yield (หัวตาราง "รายชื่อสินค้า")</div>'; return importPage(); }
        $('yOut').innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังตรวจกับข้อมูลในระบบ…</div>';
        return call('prdImportYield', state.token, items, true).then(function (r) {
          if (!r.ok) { st.html = '<div class="panel">' + esc(r.error) + '</div>'; return importPage(); }
          st.html = yieldPreview(r, skipped); importPage();
        });
      }).catch(function (e) { onServerError(e); $('yOut').innerHTML = '<div class="panel">' + esc(e.message) + '</div>'; });
    });
    var go2 = $('ySave'); if (go2) go2.addEventListener('click', function () {
      go2.disabled = true; go2.innerHTML = '<span class="spinner"></span> กำลังบันทึก…';
      call('prdImportYield', state.token, st.items, false).then(function (r) {
        if (!r.ok) { go2.disabled = false; go2.textContent = 'บันทึกเข้าระบบ'; return toast(r.error); }
        var ds = st.items.map(function (x) { return x.date; }).sort();
        H.imp = null; H.data = null;
        toast('✓ นำเข้าแล้ว ' + r.total + ' รายการ (' + r.days + ' วัน)');
        H.q.from = ds[0]; H.q.to = ds[ds.length - 1]; go('p_dash');
      }).catch(function (e) { go2.disabled = false; go2.textContent = 'บันทึกเข้าระบบ'; onServerError(e); });
    });
    var cl = $('yClear'); if (cl) cl.addEventListener('click', function () { H.imp = null; importPage(); });
  }
  function yieldPreview(r, skipped) {
    var byDay = {}; r.rows.forEach(function (x) { (byDay[x.date] = byDay[x.date] || []).push(x); });
    var tg = Number(S_().target) || 85;
    var head = '<div class="kpis">' + [[r.days, 'วัน'], [r.total, 'รายการผลผลิต'], [r.fresh, 'รายการใหม่'], [r.update, 'มีอยู่แล้ว (จะแก้ทับ)'], [r.newProducts.length, 'สินค้าใหม่']].map(function (k) { return '<div class="kpi"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>'; }).join('') + '</div>';
    var np = r.newProducts.length ? '<div class="panel"><b>สินค้าที่ยังไม่มีในระบบ — จะเพิ่มให้พร้อมมาตรฐานจากไฟล์</b><ul>' + r.newProducts.map(function (p) { return '<li>' + esc(p.name) + ' <span class="muted">(' + esc(p.category || '-') + ' · ' + fmt(p.rawKg) + ' กก./batch · ' + fmt(p.qtyMin) + (p.qtyMax !== p.qtyMin ? '–' + fmt(p.qtyMax) : '') + ')</span></li>'; }).join('') + '</ul></div>' : '';
    var sk = skipped.length ? '<details class="panel"><summary>หมายเหตุการอ่านไฟล์ ' + skipped.length + ' รายการ (ชีตที่ข้าม / วันที่ที่แก้)</summary><ul>' + skipped.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' : '';
    var tb = '<div class="panel" style="overflow:auto"><table class="ptable"><thead><tr><th>วันที่</th><th>สินค้า</th><th>วัตถุดิบ (กก.)</th><th>หลังผัด</th><th>หลังทำเย็น</th><th>Yield</th><th>ได้จริง</th><th>ควรได้</th></tr></thead><tbody>'
      + Object.keys(byDay).sort().map(function (d) {
        return byDay[d].map(function (x, i) {
          var yc = x.yieldPct === '' ? '' : x.yieldPct >= tg ? 'color:#16a34a' : 'color:#dc2626';
          var qc = x.actQty === '' || x.expMin === '' ? '' : x.actQty < x.expMin ? 'color:#dc2626' : x.actQty > x.expMax ? 'color:#d97706' : 'color:#16a34a';
          return '<tr>' + (i ? '' : '<td rowspan="' + byDay[d].length + '"><b>' + dd(d) + '</b></td>') + '<td>' + esc(x.product) + (x.newProduct ? ' <small style="color:#2563eb">ใหม่</small>' : '') + (x.exists ? ' <small class="muted">มีแล้ว</small>' : '') + '</td>'
            + '<td class="r">' + fmt(x.rawKg, 3) + '</td><td class="r">' + fmt(x.fryKg, 3) + '</td><td class="r">' + fmt(x.coolKg, 3) + '</td><td class="r" style="' + yc + '">' + (x.yieldPct === '' ? '-' : fmt(x.yieldPct, 1) + '%') + '</td>'
            + '<td class="r" style="' + qc + '">' + fmt(x.actQty) + '</td><td class="r muted">' + (x.expMin === '' ? '-' : fmt(x.expMin) + (x.expMax !== x.expMin ? '–' + fmt(x.expMax) : '')) + '</td></tr>';
        }).join('');
      }).join('') + '</tbody></table></div>';
    return head + '<div class="panel" style="background:#fffbeb;border-color:#fde68a">ตัวเลขในไฟล์เป็นค่าเฉลี่ยต่อ batch (ไฟล์ไม่มีจำนวน batch) — ระบบบันทึกเป็น "ทำจริง 1 batch" สถานะเสร็จแล้ว วันที่เสร็จ = วันผลิต</div>' + np + sk + tb
      + '<div class="pbar noprint"><button class="btn btn-primary" id="ySave">' + icon('check', 16) + ' บันทึกเข้าระบบ ' + r.total + ' รายการ</button><button class="btn btn-line" id="yClear">เลือกไฟล์ใหม่</button></div>';
  }

  function logPage() {
    $('main').innerHTML = '<h3>ประวัติการแก้ไข</h3><p class="lead">บันทึกทุกครั้งที่เพิ่ม/แก้/ลบข้อมูล และส่ง LINE</p><div id="lOut" class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
    call('prdLog', state.token, 300).then(function (r) {
      $('lOut').outerHTML = '<div class="ptable-wrap"><table class="ptable"><thead><tr><th>เวลา</th><th>การทำงาน</th><th>รายละเอียด</th></tr></thead><tbody>'
        + (r.rows.map(function (x) { return '<tr><td class="nw">' + esc(x.time) + '</td><td>' + esc(x.action) + '</td><td>' + esc(x.detail) + '</td></tr>'; }).join('') || '<tr><td colspan="3" class="muted">ยังไม่มีประวัติ</td></tr>') + '</tbody></table></div>';
    }).catch(onServerError);
  }

  // ---------- CSS ของโมดูล ----------
  var css = document.createElement('style');
  css.textContent = [
    '.xdhead{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin-bottom:12px}.xdhead h3{margin:0;flex:1 1 auto}',
    '.xdate{display:flex;gap:6px;align-items:center;background:#fff;border-radius:12px;padding:6px 8px;box-shadow:var(--shadow)}.xdate label{display:flex;flex-direction:column;font-size:11px;color:var(--muted);margin:0}.xdate input{border:0;font:inherit;font-size:15px;font-weight:600;padding:0;background:none}.xdate .icon-btn{font-size:20px;line-height:1;width:36px;height:36px;justify-content:center}',
    '.xme.need{outline:2px solid #dc2626;background:#fef2f2;color:#b91c1c}.xme .xreq{color:#dc2626}.xme.shake{animation:xshake .5s}@keyframes xshake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}',
    '.xme{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;color:#334155;margin:0;background:#fff;border-radius:12px;padding:6px 8px 6px 12px;box-shadow:var(--shadow)}.xme input,.xme select{border:1.5px solid var(--line);border-radius:9px;padding:7px 10px;font:inherit;width:190px;background:#fff;color:var(--ink);min-height:40px}',
    '@media (max-width:760px){.xdhead h3{flex:1 1 100%}.xdhead .xdate{flex:1 1 100%;justify-content:space-between}.xdhead .xdate label{flex:1;align-items:center}.xdhead .xme{flex:1 1 100%}.xdhead .xme input,.xdhead .xme select{flex:1;width:auto;min-width:0}}',
    '.xtabs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}.xtab{border:2px solid transparent;background:#fff;border-radius:12px;padding:10px 12px;text-align:left;box-shadow:var(--shadow);cursor:pointer;font:inherit;color:var(--ink);border-top:4px solid var(--g);min-height:56px}',
    '.xtab b{display:block;font-size:14px}.xtab small{color:var(--muted);font-size:12px}.xtab{background:color-mix(in srgb,var(--g) 7%,white)}.xtab.on{border-color:var(--g);background:var(--g);color:#fff}.xtab.on small{color:#fff;opacity:.9}',
    '.xmode{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.xmb{border:2px solid var(--line);background:#fff;border-radius:14px;padding:12px 14px;text-align:left;cursor:pointer;font:inherit;color:var(--ink);box-shadow:var(--shadow);min-height:64px}.xmb b{display:block;font-size:17px}.xmb span{display:block;font-size:12.5px;color:var(--muted);margin-top:2px}.xmb.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 10%,white)}.xmb .xok{font-size:12px}',
    '.xtabs3{grid-template-columns:repeat(3,minmax(0,1fr))}.xgsec{margin-bottom:18px}.xgh{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:16px;background:var(--g);color:#fff;border-radius:12px;padding:10px 12px}.xgh span{background:#fff;color:var(--g);border-radius:8px;padding:2px 8px;font-size:13px;font-weight:800}.xgh small{color:#fff;opacity:.85;font-weight:400}.xgsec{background:color-mix(in srgb,var(--g) 5%,white);border:2px solid color-mix(in srgb,var(--g) 30%,white);border-radius:16px;padding:10px}',
    '.xpname{flex:1;min-width:0}.xpname b{font-size:16px;display:block}.xchips{display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:4px}.xchips span{font-size:12.5px;background:#f1f5f9;color:#334155;border-radius:99px;padding:2px 9px}',
    '.xplanl{margin:8px 0 0 36px;font-size:13px;color:#334155;background:#f8fafc;border-radius:8px;padding:6px 10px}',
    '.xcard{min-width:0;background:color-mix(in srgb,var(--g) 9%,white);border-radius:14px;box-shadow:var(--shadow);border:1.5px solid color-mix(in srgb,var(--g) 35%,white);border-left:7px solid var(--g);padding:12px 14px;margin-bottom:12px}.xch{display:flex;gap:8px;align-items:center}.xno{width:28px;height:28px;border-radius:50%;background:var(--g);color:#fff;display:grid;place-items:center;font-weight:700;font-size:13px;flex:none}',
    '.xprod{flex:1;min-width:0;padding:9px 10px;border:1.5px solid var(--line);border-radius:10px;font:inherit;font-size:15px;font-weight:600;background:#fff}',
    '.xtags{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 0 36px}.xtags span{font-size:12px;font-weight:700;padding:3px 10px;border-radius:99px;border:1.5px solid}',
    '.xy.ok,.xq.ok,.xdu.ok{color:#15803d;border-color:#86efac;background:#f0fdf4}.xy.bad,.xq.low,.xdu.late{color:#b91c1c;border-color:#fca5a5;background:#fef2f2}.xq.high{color:#c2410c;border-color:#fdba74;background:#fff7ed}.xdu.wait{color:#475569;border-color:#cbd5e1;background:#f8fafc}',
    '.xsub{font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.03em;margin:12px 0 6px}',
    '.xgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px 10px}.xf{display:flex;flex-direction:column;gap:3px;margin:0;min-width:0;font-size:12.5px;color:var(--muted)}.xf.full{grid-column:1/-1}',
    '.xin{display:flex;align-items:center;border:1.5px solid var(--line);border-radius:9px;background:#fff;overflow:hidden}.xin:focus-within{border-color:var(--c)}.xin input{flex:1;min-width:0;width:100%;border:0;padding:9px 10px;font:inherit;font-size:15px;color:var(--ink);background:none}.xin input:focus{outline:none}.xin em{font-style:normal;padding:0 10px;color:var(--muted);font-size:13px;background:#f8fafc;align-self:stretch;display:flex;align-items:center}',
    '.xf textarea{border:1.5px solid var(--line);border-radius:9px;padding:9px 10px;font:inherit;font-size:15px;color:var(--ink)}',
    '.xcalc{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.xyb{border-radius:10px;background:#f8fafc;border:1.5px solid var(--line);padding:8px 10px}.xyb span{display:block;font-size:12px;color:var(--muted)}.xyb b{font-size:20px}.xyb small{display:block;font-size:11.5px;color:var(--muted)}',
    '.xyb.ok{background:#f0fdf4;border-color:#86efac}.xyb.ok b{color:#15803d}.xyb.bad{background:#fef2f2;border-color:#fca5a5}.xyb.bad b{color:#b91c1c}.xyb.high{background:#fff7ed;border-color:#fdba74}.xyb.high b{color:#c2410c}.xin.q-ok,.xin.q-high,.xin.q-low{border-width:2.5px}.xin.q-ok{border-color:#16a34a}.xin.q-low{border-color:#dc2626}.xin.q-high{border-color:#f97316}.xin.q-ok input,.xin.q-high input,.xin.q-low input{font-weight:700}',
    '.xres{margin-top:10px;border-top:1px dashed var(--line);padding-top:8px}.xres summary{cursor:pointer;font-weight:700;font-size:14px;padding:6px 0;min-height:32px}.xres summary small{font-weight:400;color:var(--muted)}',
    '.xchk{display:flex;align-items:center;gap:8px;font-size:14px;margin:10px 0 0;cursor:pointer}.xchk input{width:20px;height:20px}',
    '.xadd{width:100%;border:2px dashed var(--g)!important;color:var(--g)!important;background:#fff!important;min-height:48px;margin-bottom:14px}',
    '.xsave[hidden]{display:none!important}.xsave{position:sticky;bottom:10px;z-index:5;display:flex;gap:8px;align-items:center;background:#0f172a;color:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 10px 30px rgba(15,23,42,.35);margin-top:8px}.xsave span{flex:1;font-size:13.5px}.xsave .btn-line{background:#fff}',
    '.xfinw{grid-column:1/-1}.xfin{border-radius:10px;padding:8px 10px;background:#f8fafc;border:1.5px solid var(--line);font-size:13px}.xfin b{display:block;font-size:14px}.xfin small{display:block;color:var(--muted);font-size:12px}.xfin.ok{background:#f0fdf4;border-color:#86efac}.xfin b.ok{color:#15803d}.xfin.bad{background:#fef2f2;border-color:#fca5a5}.xfin b.bad{color:#b91c1c}.xlc{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;margin-top:8px}.xin select{width:100%;border:0;background:transparent;font:inherit;padding:8px;min-width:0}',
    '.xtitle em{white-space:nowrap;font-style:normal;font-weight:700;color:var(--ink)}',
    '.xsplan{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:4px 8px;align-items:center;padding:6px 0;border-bottom:1px dashed var(--line)}.xspn b{display:block;font-size:14px}.xspn small{color:var(--muted);font-size:12px}.xspq{font-size:14px;text-align:right}.xspq.muted{font-weight:400}.xspmv{grid-column:2/-1;display:flex;gap:6px;align-items:center;font-size:12px;color:var(--muted)}.xspmv select{border:1.5px solid var(--line);border-radius:8px;padding:4px 6px;font:inherit;font-size:13px;background:#fff;max-width:100%}',
    '.xhandh{margin:16px 0 8px;font-size:15px;color:#c2410c}.xhandh small{color:var(--muted);font-weight:400;font-size:12.5px}.xg1v{grid-column:1/-1;font-size:13.5px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:8px 10px;color:#1e3a8a}',
    '.xwk{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;background:#fffbeb;border:1.5px solid #fcd34d;color:#78350f;border-radius:14px;padding:10px 14px;margin:0 0 12px;font-size:14px;line-height:1.5}.xwk span{flex:1 1 260px}.xwk.on{background:#f0fdf4;border-color:#86efac;color:#14532d}.xwk .btn{min-height:40px}',
    '.xcarryp{background:#f5f3ff;border:1.5px dashed #c4b5fd;border-radius:14px;padding:10px 12px;margin:0 0 10px}.xcarryp>b{display:block;color:#5b21b6;font-size:14px;margin-bottom:6px}.xcarryp>small{display:block;color:var(--muted);font-size:12.5px;margin-top:6px}.xcrow{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;padding:7px 0;border-top:1px solid #ede9fe}.xcrow:first-of-type{border-top:0}.xcn{font-weight:700;font-size:14.5px}.xcrow .xchips span{background:#ede9fe;color:#5b21b6}',
    '.xcarryh{margin:16px 0 8px;font-size:15px;color:#6d28d9}.xcarryh small{color:var(--muted);font-weight:400;font-size:12.5px}.xcarryn{background:#f5f3ff;border:1.5px solid #ddd6fe;color:#5b21b6;font-size:14px;margin-bottom:12px}',
    '.xin select.xu{flex:none;width:auto;max-width:42%;border:0;border-left:1.5px solid var(--line);background:#f8fafc;color:#334155;font:inherit;font-size:13px;padding:0 6px;align-self:stretch;cursor:pointer}',
    '.xhint{font-size:12.5px;color:#9a3412;margin:-4px 2px 8px}',
    '.xdg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start;margin-bottom:16px}.xdcol{display:flex;flex-direction:column;gap:16px;min-width:0}.xdcol>.panel{margin:0}.xdfull{margin:0 0 16px}@media(max-width:900px){.xdg{grid-template-columns:minmax(0,1fr)}}.xbdsum{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.xbdchip{background:#fef2f2;border:1px solid #fecaca;color:#7f1d1d;border-radius:999px;padding:6px 12px;font-size:14px}.xbdchip b{color:#991b1b}.xbdl{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}.xbdc{border:1px solid #e2e8f0;border-left:5px solid #dc2626;border-radius:14px;padding:12px;background:#fff;break-inside:avoid}.xbdh{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.xbdm{color:#dc2626;font-weight:700;white-space:nowrap}.xbdc dl{margin:8px 0;display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:14px}.xbdc dt{color:#64748b;font-weight:600}.xbdc dd{margin:0;white-space:pre-wrap;word-break:break-word}.xbdimgs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.xbdimgs img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block;background:#f1f5f9}'
    + '.xbdbtn{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.xbdbtn .btn{cursor:pointer}.xnew{position:absolute;left:4px;bottom:4px;font-size:10px;font-style:normal;background:#16a34a;color:#fff;border-radius:6px;padding:1px 5px}.xbdph{position:relative;display:inline-block;margin-top:4px}.xbdph img{width:54px;height:54px;object-fit:cover;border-radius:8px;display:block}.xbdph em{position:absolute;right:2px;bottom:2px;font-size:10px;font-style:normal;background:#000a;color:#fff;border-radius:6px;padding:0 4px}',
    '.xchk.xall{font-weight:700;border-right:1.5px solid var(--line);padding-right:12px;margin-right:2px}.xeve{border-top:4px solid var(--g)}.xbd{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;padding:6px 0;border-bottom:1px dashed var(--line);font-size:13.5px}.xbd small{grid-column:1/-1;color:var(--muted)}',
    '.xsrw{display:grid;grid-template-columns:22px minmax(0,2fr) minmax(0,1.2fr) minmax(0,.8fr) minmax(0,.8fr) 34px;gap:6px;align-items:end;margin-bottom:6px}.xsn{font-weight:700;color:var(--muted);padding-bottom:10px}.xsrw .icon-btn{margin-bottom:6px}',
    '@media (max-width:760px){.xsrw{grid-template-columns:22px minmax(0,1fr) minmax(0,1fr) 34px;border-bottom:1px dashed var(--line);padding-bottom:8px}.xsrw .xsn{grid-row:1;grid-column:1}.xsrw .xsp{grid-row:1;grid-column:2/4}.xsrw .icon-btn{grid-row:1;grid-column:4}.xsrw .xsl{grid-row:2;grid-column:2/4}.xsrw .xsq{grid-row:3;grid-column:2}.xsrw .xsu{grid-row:3;grid-column:3}}',
    '.xsec .btn-sm{margin:2px 0 8px}.xsec{border:1.5px solid var(--line);border-radius:12px;padding:8px;margin-bottom:8px;background:#faf5ff}.xsech{display:flex;gap:6px;align-items:center;margin-bottom:6px}.xsech .xin{flex:1}.xsec textarea{width:100%;border:1.5px solid var(--line);border-radius:9px;padding:9px 10px;font:inherit;font-size:15px;color:var(--ink)}',
    '.xchecks{display:flex;gap:6px 18px;flex-wrap:wrap}.xchecks .xchk{margin:0}',
    '.xphotos{display:flex;gap:8px;flex-wrap:wrap}.xph{position:relative;width:84px;height:84px;border-radius:10px;overflow:hidden;background:#e2e8f0}.xph img{width:100%;height:100%;object-fit:cover}.xph button{position:absolute;top:3px;right:3px;border:0;background:rgba(15,23,42,.7);color:#fff;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;cursor:pointer}',
    '.xadd2{width:84px;height:84px;border-radius:10px;border:2px dashed #94a3b8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:11.5px;color:#334155;cursor:pointer;margin:0;text-align:center}',
    '.xsend{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px}.xsend .btn-primary{flex:none}.xok{color:#15803d;font-weight:700;font-size:13.5px}',
    '.xsum{border-top:4px solid var(--g);padding:12px 14px}.xsumh{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.xsrow{display:flex;flex-wrap:wrap;gap:2px 10px;justify-content:space-between;padding:5px 0;border-bottom:1px dashed var(--line);font-size:14px}.xsrow small{color:var(--muted)}.xsrow .xdue{width:100%;color:#b45309}',
    '.xprev{background:#8da7cf;border-radius:12px;padding:14px;display:flex;justify-content:center;max-height:60vh;overflow:auto}.xbubble{background:#fff;border-radius:14px;width:100%;max-width:380px;font-family:inherit}',
    '.xyr{display:grid;grid-template-columns:minmax(0,1.3fr) 1fr 56px;gap:8px;align-items:center;padding:5px 0;font-size:13px}.xyr span{overflow:hidden;text-overflow:ellipsis}.xyr small{display:block;color:var(--muted);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.xyr i{position:relative;height:12px;background:#f1f5f9;border-radius:99px}.xyr em{position:absolute;left:0;top:0;bottom:0;border-radius:99px}.xyr u{position:absolute;top:-3px;bottom:-3px;border-left:2px dashed #0f172a}.xyr b{text-align:right}',
    '.xdays{display:flex;gap:6px;align-items:flex-end;height:150px;overflow-x:auto}.xday{flex:1;min-width:34px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:11px}.xday em{width:70%;border-radius:6px 6px 0 0}.xday span{color:var(--muted);white-space:nowrap}',
    '.xcat{padding:10px 14px;font-weight:700;background:#f8fafc;border-bottom:1px solid var(--line)}.xcat small{color:var(--muted);font-weight:400}.xoff td{opacity:.55}',
    '.xline div{padding:4px 0;font-size:14px}.xline .ok{color:#15803d}.xline .bad{color:#b91c1c}.xol{padding-left:20px;line-height:1.7;font-size:14px}.xcode{background:#f1f5f9;padding:2px 6px;border-radius:6px;word-break:break-all}',
    '@media (max-width:760px){.xtabs{grid-template-columns:repeat(2,minmax(0,1fr))}.xtabs3{grid-template-columns:repeat(3,minmax(0,1fr))}.xtabs3 .xtab{padding:8px}.xtabs3 .xtab b{font-size:12.5px}.xmb b{font-size:15px}.xplanl{margin-left:0}.xgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.xcalc{grid-template-columns:repeat(3,minmax(0,1fr))}.xyb{padding:6px 8px}.xin input{font-size:16px;padding:9px 8px}.xin em{padding:0 6px}.xyb b{font-size:16px}.xme{width:100%}.xme input{flex:1}.xyr{grid-template-columns:minmax(0,1fr) 70px 50px}}'
  ].join('\n');
  document.head.appendChild(css);
})();
