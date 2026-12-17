// ==================== ฝ่ายขาย (SALES) — เรื่องร้องเรียนสินค้า (ผู้ใช้ขอ 15/12/69) ====================
// หน้าในการ์ดฝ่ายขาย หัวข้อ "📣 เรื่องร้องเรียนสินค้า" · sales.js เรียก SALESC.render(page) ให้วาดใน #scWrap (กรอบระบบขายเดิมยังอยู่ ไม่โหลดใหม่)
// API ใน departments/SalesCpl.gs: scLoad / scSave / scDelete / scUpload / scRemovePhoto / scPhotos / scSaveSettings / scLog
// แยกเป็นของฝ่ายขายเอง ไม่เชื่อมกับข้อร้องเรียนของ QA (ผู้ใช้เลือก) · รูปเป็นไฟล์ส่วนตัว ขอดูผ่านเซิร์ฟเวอร์ (scPhotos)
(function () {
  var H = window.SALESC = { data: null, loading: null, q: {}, cur: null };
  var ST = { new: 'รับเรื่องแล้ว', doing: 'กำลังดำเนินการ', wait: 'รอลูกค้า / รอสินค้า', check: 'ได้รับสินค้าแล้ว กำลังตรวจสอบ', done: 'ปิดเรื่องแล้ว', cancel: 'ยกเลิก' };
  var STK = ['new', 'doing', 'wait', 'check', 'done', 'cancel'];
  var STC = { new: '#2563eb', doing: '#d97706', wait: '#7c3aed', check: '#0d9488', done: '#16a34a', cancel: '#64748b' };
  var STI = { new: '📥', doing: '🔧', wait: '⏳', check: '🔍', done: '✓', cancel: '✕' };
  var GOLD = '#B8860B', MAXP = 10, MAXV = 3, VMAX_MB = 300, PH = {};
  var isVid = function (f) { return /^video\//.test((f && (f.mime || f.type)) || '') || /\.(mp4|mov|m4v|webm|3gp)$/i.test((f && f.name) || ''); };
  var firstPic = function (c) { var a = c.files || []; return a.filter(function (f) { return !isVid(f); })[0] || a[0]; };

  // ---------- ตัวช่วย ----------
  function R() { return $('scWrap'); }
  function pad(n) { return ('0' + n).slice(-2); }
  function dd(iso) { return iso ? (window.thDay ? window.thDay(iso) : esc(iso)) : '-'; }
  function addD(iso, n) { var p = iso.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2] + n); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); }
  function list(s) { return String(s || '').split(/\n|,(?=\s*\S)/).map(function (x) { return x.trim(); }).filter(String); }
  function on(sel, ev, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s.\-_()/]/g, '').replace(/[ัิ-ฺ็-๎]/g, ''); }
  function baht(n) { return (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function S_() { return H.data.settings; }
  function itemOf(id) { return H.data.items.filter(function (x) { return x.id === id; })[0]; }
  function upsert(o) { var a = H.data.items, i = a.map(function (x) { return x.id; }).indexOf(o.id); if (i >= 0) a[i] = o; else a.unshift(o); }
  function stTag(s) { return '<span class="scst" style="--s:' + (STC[s] || '#475569') + '">' + (STI[s] || '') + ' ' + esc(ST[s] || s) + '</span>'; }
  function closeDays() { return Number(S_().closeDays) || 0; }
  function ageTxt(c) {
    if (!c.open) return c.status === 'done' ? 'ปิดใน ' + (c.age === '' ? '-' : c.age) + ' วัน' : '';
    if (c.overdue) return '<b class="scbad">เกินกำหนด ' + (c.age - closeDays()) + ' วัน (เปิดมา ' + c.age + ' วัน)</b>';
    return c.age === 0 ? 'รับเรื่องวันนี้' : 'เปิดมา ' + c.age + ' วัน';
  }
  function sortItems(a) {
    return a.slice().sort(function (x, y) {
      if (x.open !== y.open) return x.open ? -1 : 1;
      if (x.open) { if (x.overdue !== y.overdue) return x.overdue ? -1 : 1; return String(x.recvDate + x.code).localeCompare(String(y.recvDate + y.code)); }
      return String(y.recvDate + y.code).localeCompare(String(x.recvDate + x.code));
    });
  }

  // ---------- รูป (ขอจากเซิร์ฟเวอร์ทีละชุด) ----------
  function ph(f, w, cls) {
    var k = f.id + '_' + w;
    return '<img class="' + (cls || '') + ' scph" data-scph="' + esc(f.id) + '" data-w="' + w + '" alt=""' + (PH[k] ? ' src="' + PH[k] + '"' : '') + '>';
  }
  function fillPhotos(root) {
    var want = {};
    Array.prototype.forEach.call((root || document).querySelectorAll('img[data-scph]:not([src])'), function (im) {
      var w = im.getAttribute('data-w'), id = im.getAttribute('data-scph');
      if (PH[id + '_' + w]) { im.src = PH[id + '_' + w]; return; }
      (want[w] = want[w] || []).indexOf(id) < 0 && want[w].push(id);
    });
    Object.keys(want).forEach(function (w) {
      for (var i = 0; i < want[w].length; i += 16) (function (ids) {
        call.quiet = true; var p = call('scPhotos', state.token, ids, +w); call.quiet = false;
        p.then(function (r) {
          ids.forEach(function (id) {
            var d = r && r.photos ? r.photos[id] : '';
            if (d) PH[id + '_' + w] = d;
            Array.prototype.forEach.call(document.querySelectorAll('img[data-scph="' + id + '"][data-w="' + w + '"]'), function (im) { if (d) im.src = d; else im.classList.add('scphx'); });
          });
        }).catch(function () {});
      })(want[w].slice(i, i + 16));
    });
  }
  function viewVideo(f) {
    var ov = document.createElement('div');
    ov.className = 'scview'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'ดูวิดีโอ');
    ov.innerHTML = '<button type="button" class="scvx" aria-label="ปิด">✕ ปิด</button><div class="scvin scvv"><iframe src="https://drive.google.com/file/d/' + encodeURIComponent(f.id) + '/preview" allow="autoplay; fullscreen" allowfullscreen title="วิดีโอเรื่องร้องเรียน"></iframe>'
      + '<small>ถ้าขึ้นว่า "กำลังประมวลผลวิดีโอ" ให้รอสักครู่แล้วเปิดใหม่ · <a href="https://drive.google.com/file/d/' + encodeURIComponent(f.id) + '/view" target="_blank" rel="noopener">เปิดใน Google Drive</a></small></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', esc1, true); };
    var esc1 = function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', esc1, true);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.classList.contains('scvx')) close(); });
  }
  // ส่งวิดีโอเป็นชิ้น ๆ (ชิ้นละ 8 MB) — prog(เปอร์เซ็นต์)
  function sendVideo(cid, file, prog, slot) {
    var part = function (a, b) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = function () { rej(new Error('อ่านไฟล์วิดีโอไม่ได้')); }; r.readAsDataURL(file.slice(a, b)); }); };
    var mime = file.type || (/\.mov$/i.test(file.name) ? 'video/quicktime' : 'video/mp4');
    return call('scVideoStart', state.token, cid, file.name || 'video.mp4', mime, file.size, slot || '').then(function (st) {
      if (!st.ok) return st;
      var tries = 0;
      var step = function (off) {
        prog(Math.round(off / file.size * 100));
        return part(off, Math.min(file.size, off + st.chunk)).then(function (b64) { return call('scVideoChunk', state.token, st.up, off, b64); })
          .then(function (r) { tries = 0; if (!r.ok || r.done) return r; return step(r.next); }, function (e) { if (++tries > 3) throw e; return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return step(off); }); });
      };
      return step(0);
    });
  }
  function viewPhoto(id) {
    var ov = document.createElement('div');
    ov.className = 'scview'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'ดูรูป');
    ov.innerHTML = '<button type="button" class="scvx" aria-label="ปิด">✕ ปิด</button><div class="scvin"><span class="spinner"></span></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', esc1, true); };
    var esc1 = function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', esc1, true);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.classList.contains('scvx')) close(); });
    var show = function (d) { var b = ov.querySelector('.scvin'); if (b) b.innerHTML = d ? '<img src="' + d + '" alt="รูปเรื่องร้องเรียน">' : '<div class="scvbad">เปิดรูปไม่ได้ ลองใหม่อีกครั้ง</div>'; };
    if (PH[id + '_1600']) return show(PH[id + '_1600']);
    call('scPhotos', state.token, [id], 1600).then(function (r) { var d = r && r.photos ? r.photos[id] : ''; if (d) PH[id + '_1600'] = d; show(d); }).catch(function () { show(''); });
  }
  // ย่อรูปก่อนส่ง (ด้านยาว ≤ 1600 px, JPEG) — อ่านไม่ได้ (เช่น HEIC บางเครื่อง) = ส่งไฟล์เดิมถ้าเป็น JPG / PNG
  function shrink(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.round(im.naturalWidth * s); cv.height = Math.round(im.naturalHeight * s);
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        res({ b64: cv.toDataURL('image/jpeg', 0.85).split(',')[1], mime: 'image/jpeg' });
      };
      im.onerror = function () {
        URL.revokeObjectURL(url);
        if (!/^image\/(jpeg|png)$/.test(file.type)) return rej(new Error('อ่านรูปนี้ไม่ได้'));
        var r = new FileReader(); r.onload = function () { res({ b64: String(r.result).split(',')[1] || '', mime: file.type }); }; r.onerror = function () { rej(new Error('อ่านรูปนี้ไม่ได้')); }; r.readAsDataURL(file);
      };
      im.src = url;
    });
  }

  // ---------- โหลด / วาด ----------
  H.load = function () {
    if (H.loading) return H.loading;
    H.loading = call('scLoad', state.token).then(function (r) {
      H.loading = null;
      if (!r || !r.ok) throw new Error(r && r.error || 'โหลดข้อมูลไม่ได้');
      H.data = r; H.sig = JSON.stringify([r.items, r.settings]);
      return r;
    }, function (e) { H.loading = null; throw e; });
    return H.loading;
  };
  H.render = function (page) {
    var root = R(); if (!root) return;
    if (!H.data) {
      root.innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังโหลดเรื่องร้องเรียน…</div>';
      H.load().then(function () { if (state.page === page && R()) H.render(page); }).catch(function (e) {
        if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
        if (R()) R().innerHTML = '<div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>โหลดเรื่องร้องเรียนไม่ได้</b><span>' + esc(e.message || e) + ' — กดเมนูอีกครั้งเพื่อลองใหม่</span></div></div>';
      });
      return;
    }
    ({ sc_dash_c: dash, sc_list: listPage, sc_set: setPage, sc_log: logPage }[page] || listPage)();
  };
  H.badge = function () { if (!H.data) return ''; var n = H.data.items.filter(function (c) { return c.overdue; }).length; return n ? '⚠ ' + n : ''; };
  // Dashboard รีเฟรชเงียบ ๆ (index.html dashAuto ทุก 5 วินาที) — เทียบลายนิ้วมือที่จดตอนข้อมูลมาถึง
  H.autoRefresh = function (done) {
    call.quiet = true; var p = call('scLoad', state.token); call.quiet = false;
    p.then(function (r) {
      if (!r || !r.ok) return done(false);
      var sig = JSON.stringify([r.items, r.settings]), changed = sig !== H.sig;
      if (changed) { H.data = r; H.sig = sig; if (state.page === 'sc_dash_c') dash(); }
      done(changed);
    }).catch(function () { done(false); });
  };
  H.exportData = function (page) {
    if (!H.data || page !== 'sc_list') return null;
    var head = ['เลขที่', 'วันที่รับเรื่อง', 'ผู้รับเรื่อง', 'ช่องทาง', 'เลขที่ออเดอร์', 'ชื่อลูกค้า', 'เบอร์โทร', 'สินค้า', 'จำนวนที่มีปัญหา', 'LOT / วันหมดอายุ', 'ประเภทปัญหา', 'รายละเอียดปัญหา', 'รูป (รูป)',
      'สถานะ', 'ผู้รับผิดชอบ', 'วันที่ตอบลูกค้า', 'การชดเชย', 'มูลค่าชดเชย (บาท)', 'รายละเอียดการชดเชย', 'วันที่ QA ตอบกลับ', 'QA ผู้ตอบ', 'QA ตอบกลับลูกค้าอย่างไร', 'วันที่ปิดเรื่อง', 'ระยะเวลา (วัน)', 'สรุปผล'];
    var rows = sortItems(H.data.items).map(function (c) {
      return [c.code, c.recvDate, c.receiver, c.channel, c.orderNo, c.custName, c.custPhone, c.product, c.qty, c.lot, c.issueType, c.detail, (c.files || []).length,
        ST[c.status], c.owner, c.replyDate, c.remedy, c.remedyCost === '' ? '' : Number(c.remedyCost), c.remedyNote, c.qaReplyDate, c.qaBy, c.qaReply, c.closeDate, c.age, c.result];
    });
    return { sheets: [{ name: 'เรื่องร้องเรียนสินค้า', rows: [head].concat(rows) }] };
  };

  // ==================== Dashboard ====================
  function dash() {
    var d = H.data, t = d.today, q = H.q, root = R(); if (!root) return;
    if (q.dFrom == null) { q.dFrom = addD(t, -89); q.dTo = t; }
    var quick = [['เดือนนี้', t.slice(0, 8) + '01', t], ['3 เดือน', addD(t, -89), t], ['ปีนี้', t.slice(0, 4) + '-01-01', t], ['12 เดือน', addD(t, -364), t], ['ทั้งหมด', '', '']];
    var from = q.dFrom || '', to = q.dTo || '';
    var inR = function (x) { return !!x && (!from || x >= from) && (!to || x <= to); };
    var all = d.items, recv = all.filter(function (c) { return inR(c.recvDate); });
    var open = all.filter(function (c) { return c.open; }), over = open.filter(function (c) { return c.overdue; });
    var closed = all.filter(function (c) { return c.status === 'done' && inR(c.closeDate); });
    var avg = closed.length ? Math.round(closed.reduce(function (s, c) { return s + (Number(c.age) || 0); }, 0) / closed.length * 10) / 10 : null;
    var costR = recv.filter(function (c) { return Number(c.remedyCost) > 0; }), cost = costR.reduce(function (s, c) { return s + Number(c.remedyCost); }, 0);
    var rangeTxt = from || to ? (from ? dd(from) : 'เริ่มต้น') + ' – ' + (to ? dd(to) : 'ล่าสุด') : 'ทุกช่วงเวลา';
    var tile = function (v, label, color, sub, goSt) {
      var tag = goSt ? 'button type="button" data-gost="' + goSt + '"' : 'div';
      return '<' + tag + ' class="kpi" style="--k:' + color + '"><b>' + v + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</' + (goSt ? 'button' : 'div') + '>';
    };
    var cnt = function (arr, fn) { var o = {}; arr.forEach(function (c) { var k = fn(c) || 'ไม่ระบุ'; o[k] = (o[k] || 0) + 1; }); return Object.keys(o).map(function (k) { return { name: k, n: o[k] }; }).sort(function (a, b) { return b.n - a.n; }); };
    var bars = function (arr, color, unit) {
      var mx = Math.max.apply(null, arr.map(function (x) { return x.n; }).concat([1]));
      return arr.length ? arr.map(function (x) { return '<div class="scbr"><span>' + esc(x.name) + '</span><i><em style="width:' + Math.max(4, x.n / mx * 100) + '%;background:' + (x.c || color) + '"></em></i><b>' + x.n + (unit || '') + (x.sub ? '<small>' + x.sub + '</small>' : '') + '</b></div>'; }).join('') : '<div class="muted">ยังไม่มีข้อมูลในช่วงนี้</div>';
    };
    // รายเดือน: เดือนในช่วงที่เลือก (ทั้งหมด = ตั้งแต่เดือนแรกที่มีข้อมูล) ไม่เกิน 24 เดือนล่าสุด
    var m0 = (from || (all.length ? all.map(function (c) { return c.recvDate; }).sort()[0] : t) || t).slice(0, 7), m1 = (to || t).slice(0, 7), months = [];
    var yy = +m0.slice(0, 4), mm = +m0.slice(5, 7);
    while (months.length < 400) { var ym0 = yy + '-' + pad(mm); if (ym0 > m1) break; months.push(ym0); if (++mm > 12) { mm = 1; yy++; } }
    months = months.slice(-24);
    var TM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    var mLab = function (ym) { return TM[+ym.slice(5, 7) - 1] + ' ' + String(+ym.slice(0, 4) + 543).slice(2); };
    var trend = window.DCH && months.length ? DCH.area({ labels: months.map(mLab), unit: ' เรื่อง', height: 200, series: [
      { name: 'รับเรื่อง', color: GOLD, values: months.map(function (ym) { return all.filter(function (c) { return String(c.recvDate).slice(0, 7) === ym; }).length; }) },
      { name: 'ปิดเรื่อง', color: '#16a34a', fill: false, values: months.map(function (ym) { return all.filter(function (c) { return c.status === 'done' && String(c.closeDate).slice(0, 7) === ym; }).length; }) }] }) : '<div class="muted">ยังไม่มีข้อมูล</div>';
    var issues = cnt(recv, function (c) { return othV(c.issueType); });
    var rem = {}; recv.forEach(function (c) { if (!c.remedy) return; var rk = othV(c.remedy), r0 = rem[rk] = rem[rk] || { name: rk, n: 0, cost: 0 }; r0.n++; r0.cost += Number(c.remedyCost) || 0; });
    var remA = Object.keys(rem).map(function (k) { var x = rem[k]; x.sub = x.cost ? baht(x.cost) + ' บาท' : ''; return x; }).sort(function (a, b) { return b.n - a.n; });
    var row = function (c) {
      var f = firstPic(c);
      return '<div class="li scli tap" data-cid="' + esc(c.id) + '" role="button" tabindex="0">' + (f ? ph(f, 160, 'scth') : '<span class="scth scnoph">' + icon('warn', 20) + '</span>')
        + '<span><b>' + esc(c.product) + '</b><small>' + esc([c.code, c.issueType, c.channel].filter(String).join(' · ')) + '</small><small>' + stTag(c.status) + (c.owner ? ' <span class="muted">ผู้รับผิดชอบ ' + esc(c.owner) + '</span>' : '') + '</small></span>'
        + '<b class="scd">รับ ' + dd(c.recvDate) + '<small>' + ageTxt(c) + '</small></b></div>';
    };
    var follow = sortItems(open);
    var more = function (arr, n) { return arr.slice(0, n).map(row).join('') + (arr.length > n ? '<details class="scmore"><summary>ดูอีก ' + (arr.length - n) + ' เรื่อง</summary>' + arr.slice(n).map(row).join('') + '</details>' : ''); };
    root.innerHTML = '<h3>Dashboard เรื่องร้องเรียนสินค้า</h3>'
      + '<div class="pbar noprint scrange"><div class="pchips" style="margin:0">' + quick.map(function (x) { return '<button type="button" class="chip' + (q.dFrom === x[1] && q.dTo === x[2] ? ' on' : '') + '" data-dq="' + x[1] + '|' + x[2] + '">' + x[0] + '</button>'; }).join('') + '</div>'
      + '<span class="scrin"><input type="date" id="scFrom" value="' + esc(from) + '" aria-label="ตั้งแต่วันที่"> – <input type="date" id="scTo" value="' + esc(to) + '" aria-label="ถึงวันที่"></span></div>'
      + '<div class="scrnote">กล่อง "ยังไม่ปิด" และ "เกินกำหนด" = เรื่องตอนนี้ · ตัวเลขอื่น = ช่วง <b>' + rangeTxt + '</b> (นับตามวันที่รับเรื่อง)</div>'
      + (!all.length ? '<div class="panel empty"><div>ยังไม่มีเรื่องร้องเรียน — กด "＋ รับเรื่องร้องเรียนใหม่" เมื่อมีลูกค้าแจ้งปัญหาสินค้า</div><div style="margin-top:10px"><button class="btn btn-primary btn-sm" id="scNew0" style="width:auto">＋ รับเรื่องร้องเรียนใหม่</button></div></div>' : '')
      + '<div class="kpis">'
      + tile(open.length, 'ยังไม่ปิดเรื่อง', open.length ? '#2563eb' : '#16a34a', open.length ? 'กดเพื่อดูรายการ ›' : '✓ ไม่มีเรื่องค้าง', open.length ? 'open' : '')
      + tile(over.length, 'เกินกำหนด (เปิดเกิน ' + closeDays() + ' วัน)', over.length ? '#dc2626' : '#16a34a', over.length ? 'กดเพื่อดูรายการ ›' : '✓ ไม่มีเรื่องเกินกำหนด', over.length ? 'over' : '')
      + tile(recv.length, 'รับเรื่องในช่วงนี้', GOLD, recv.length ? 'ปิดแล้ว ' + recv.filter(function (c) { return c.status === 'done'; }).length + ' · ยังไม่ปิด ' + recv.filter(function (c) { return c.open; }).length : '')
      + tile(closed.length, 'ปิดเรื่องในช่วงนี้', '#16a34a', avg == null ? '' : 'เฉลี่ย ' + avg + ' วันต่อเรื่อง')
      + tile(baht(cost), 'ค่าชดเชยลูกค้า (บาท)', '#be123c', costR.length ? costR.length + ' เรื่องที่มีค่าชดเชย' : 'ไม่มีค่าชดเชย')
      + '</div><div class="pgrid">'
      + '<div class="panel pbox"><h4>' + icon('clock', 18) + ' เรื่องที่ต้องตามต่อ (' + open.length + ')</h4>' + (follow.length ? more(follow, 8) : '<div class="scokbox">✓ ไม่มีเรื่องค้าง</div>') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('chart', 18) + ' เรื่องร้องเรียนรายเดือน</h4>' + trend + '</div>'
      + '<div class="panel pbox"><h4>' + icon('warn', 18) + ' ประเภทปัญหา (' + recv.length + ' เรื่อง)</h4>' + (window.DCH && issues.length ? DCH.donut(issues, { sub: 'เรื่องทั้งหมด', unit: ' เรื่อง', max: 7, title: 'ประเภทปัญหา' }) + '<div class="xsep" style="margin:12px 0 4px"></div>' : '') + bars(issues, '#d97706', ' เรื่อง') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('box', 18) + ' สินค้าที่ถูกร้องเรียนมากที่สุด</h4>' + bars(cnt(recv, function (c) { return c.product; }).slice(0, 10), GOLD, ' เรื่อง') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('people', 18) + ' ช่องทางที่ลูกค้าแจ้ง</h4>' + bars(cnt(recv, function (c) { return othV(c.channel); }), '#2563eb', ' เรื่อง') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('check', 18) + ' การชดเชยลูกค้า</h4>' + bars(remA, '#be123c', ' เรื่อง') + '</div>'
      + '</div>';
    on('[data-cid]', 'click', function (el) { openItem(el.getAttribute('data-cid')); }, root);
    on('[data-cid]', 'keydown', function (el, e) { if (e.key === 'Enter') el.click(); }, root);
    on('[data-gost]', 'click', function (el) { H.q.st = el.getAttribute('data-gost'); H.q.s = ''; H.q.ch = ''; go('sc_list'); }, root);
    on('[data-dq]', 'click', function (el) { var p = el.getAttribute('data-dq').split('|'); q.dFrom = p[0]; q.dTo = p[1]; dash(); }, root);
    if ($('scNew0')) $('scNew0').addEventListener('click', function () { openItem(); });
    ['scFrom', 'scTo'].forEach(function (id) { $(id).addEventListener('change', function () {
      var a = $('scFrom').value, b = $('scTo').value;
      if (a && b && a > b) { toast('วันที่เริ่มต้องไม่หลังวันที่สิ้นสุด'); $(id).value = id === 'scFrom' ? q.dFrom : q.dTo; return; }
      q.dFrom = a; q.dTo = b; dash();
    }); });
    fillPhotos(root);
  }

  // ==================== รายการ ====================
  function listPage() {
    var q = H.q, root = R(); if (!root) return;
    if (!q.st) q.st = 'open';
    var all = H.data.items, chans = list(S_().channels);
    all.forEach(function (c) { if (c.channel && chans.indexOf(c.channel) < 0) chans.push(c.channel); });
    var match = function (c, st) { return st === 'all' ? true : st === 'open' ? c.open : st === 'over' ? c.overdue : c.status === st; };
    var chips = [['open', 'ยังไม่ปิด'], ['over', '⚠ เกินกำหนด']].concat(STK.map(function (s) { return [s, STI[s] + ' ' + ST[s]]; })).concat([['all', 'ทั้งหมด']]);
    root.innerHTML = '<h3>เรื่องร้องเรียนสินค้า</h3>'
      + '<div class="sctool"><button class="btn btn-primary" id="scNew" style="width:auto">＋ รับเรื่องร้องเรียนใหม่</button>'
      + '<input type="search" id="scQ" class="scsearch" placeholder="ค้นหา สินค้า / ลูกค้า / ออเดอร์ / เลขที่" value="' + esc(q.s || '') + '" aria-label="ค้นหาเรื่องร้องเรียน">'
      + '<select id="scCh" aria-label="ช่องทาง"><option value="">ทุกช่องทาง</option>' + chans.map(function (c) { return '<option' + (q.ch === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>'
      + '<div class="pchips scchipbar">' + chips.map(function (c) { var n = all.filter(function (x) { return match(x, c[0]); }).length; return '<button class="chip' + (q.st === c[0] ? ' on' : '') + (c[0] === 'over' && n ? ' scred' : '') + '" data-st="' + c[0] + '">' + c[1] + ' <em>' + n + '</em></button>'; }).join('') + '</div>'
      + '<div id="scList"></div>';
    var draw = function () {
      var qs = norm(q.s), ch = q.ch || '';
      var rows = sortItems(all.filter(function (c) {
        if (!match(c, q.st)) return false;
        if (ch && c.channel !== ch) return false;
        return !qs || norm([c.code, c.product, c.custName, c.custPhone, c.orderNo, c.issueType, c.owner, c.receiver, c.lot].join(' ')).indexOf(qs) >= 0;
      }));
      $('scList').innerHTML = rows.length ? '<div class="sccards">' + rows.map(card).join('') + '</div>'
        : '<div class="panel empty">' + (all.length ? 'ไม่พบเรื่องตามเงื่อนไขนี้ — ลองเปลี่ยนสถานะด้านบน หรือล้างคำค้น' : 'ยังไม่มีเรื่องร้องเรียน — กด "＋ รับเรื่องร้องเรียนใหม่" เมื่อมีลูกค้าแจ้งปัญหาสินค้า') + '</div>';
      on('[data-cid]', 'click', function (el) { openItem(el.getAttribute('data-cid')); }, $('scList'));
      fillPhotos($('scList'));
    };
    draw();
    $('scNew').addEventListener('click', function () { openItem(); });
    on('[data-st]', 'click', function (el) { q.st = el.getAttribute('data-st'); listPage(); }, root);
    var tq; $('scQ').addEventListener('input', function () { clearTimeout(tq); tq = setTimeout(function () { q.s = $('scQ').value; draw(); }, 200); });
    $('scCh').addEventListener('change', function () { q.ch = $('scCh').value; draw(); });
  }
  function card(c) {
    var f = firstPic(c), n = (c.files || []).length;
    return '<button type="button" class="sccard' + (c.overdue ? ' over' : '') + '" data-cid="' + esc(c.id) + '" style="--s:' + STC[c.status] + '">'
      + (f ? '<span class="sccimgw">' + ph(f, 320, 'sccimg') + (n > 1 ? '<em>+' + (n - 1) + '</em>' : '') + '</span>' : '<span class="sccimg scnoph">' + icon('warn', 26) + '<small>ไม่มีรูป</small></span>')
      + '<span class="sccb"><span class="scch"><small>' + esc(c.code) + ' · รับ ' + dd(c.recvDate) + '</small>' + stTag(c.status) + '</span>'
      + '<b class="sccp">' + esc(c.product) + (c.qty ? ' <small>(' + esc(c.qty) + ')</small>' : '') + '</b>'
      + '<span class="scct"><span class="sctag">' + esc(c.issueType) + '</span>' + (c.channel ? '<span class="sctag ch">' + esc(c.channel) + '</span>' : '') + '</span>'
      + (c.custName || c.orderNo ? '<small class="sccx">' + esc([c.custName, c.orderNo ? 'ออเดอร์ ' + c.orderNo : ''].filter(String).join(' · ')) + '</small>' : '')
      + (c.qaReply ? '<small class="sccx scqat">💬 QA ตอบแล้ว' + (c.qaReplyDate ? ' ' + dd(c.qaReplyDate) : '') + ': ' + esc(String(c.qaReply).slice(0, 60)) + (String(c.qaReply).length > 60 ? '…' : '') + '</small>' : '')
      + (c.remedy ? '<small class="sccx">ชดเชย: ' + esc(c.remedy) + (Number(c.remedyCost) > 0 ? ' · ' + baht(c.remedyCost) + ' บาท' : '') + '</small>' : '')
      + '<small class="scca">' + ageTxt(c) + (c.owner ? ' · ผู้รับผิดชอบ ' + esc(c.owner) : '') + '</small></span></button>';
  }

  // ==================== ฟอร์มเรื่องร้องเรียน ====================
  // ตัวเลือก "อื่น ๆ" = พิมพ์ระบุได้ · เก็บเป็น "อื่น ๆ: <ข้อความ>" (ผู้ใช้ขอ 15/12/69)
  function isOth(v) { return /^อื่น/.test(v || ''); }
  function othV(v) { v = String(v || ''); var i = v.indexOf(':'); return isOth(v) && i > 0 && v.slice(i + 1).trim() ? v.slice(i + 1).trim() : v; }
  function baseV(v) { v = String(v || ''); return isOth(v) ? v.split(':')[0].trim() : v; }
  function chipsHtml(id, opts, cur) {
    opts = opts.slice(); cur = cur || '';
    var oth = opts.filter(isOth)[0], curB = cur, txt = '';
    if (isOth(cur) && cur.indexOf(':') > 0) { curB = cur.split(':')[0].trim(); txt = cur.slice(cur.indexOf(':') + 1).trim(); if (oth) curB = oth; }
    if (curB && opts.indexOf(curB) < 0) opts.push(curB);
    oth = opts.filter(isOth)[0];
    var on1 = oth && curB === oth;
    return '<div class="scchips" id="' + id + '">' + opts.map(function (o) { return '<button type="button" class="scc' + (o === curB ? ' on' : '') + '" data-v="' + esc(o) + '" aria-pressed="' + (o === curB) + '">' + esc(o) + '</button>'; }).join('') + '</div>'
      + (oth ? '<div class="scoth' + (on1 ? '' : ' hide') + '" id="' + id + '_ow"><input id="' + id + '_o" type="text" maxlength="90" value="' + esc(txt) + '" placeholder="' + (id === 'scIss' ? 'ระบุเหตุผล / ปัญหาที่พบ' : 'ระบุ') + '" aria-label="ระบุ ' + esc(oth) + '"></div>' : '');
  }
  function chipVal(id) {
    var b = $(id) && $(id).querySelector('.scc.on'); if (!b) return '';
    var v = b.getAttribute('data-v'), o = $(id + '_o');
    return isOth(v) && o && o.value.trim() ? v + ': ' + o.value.trim().replace(/\s+/g, ' ') : v;
  }
  function openItem(id) {
    var old = id ? itemOf(id) : null, s = S_(), t = H.data.today;
    var c = old ? JSON.parse(JSON.stringify(old)) : { recvDate: t, status: 'new', receiver: localStorage.getItem('sc_me') || '', files: [] };
    var pend = [], pk = 0;
    var people = list(s.people), stk = H.data.stock || [], prods = stk.map(function (p) { return p.name; });
    list(s.products).forEach(function (p) { if (prods.indexOf(p) < 0) prods.push(p); });
    var skuOf = {}; stk.forEach(function (p) { skuOf[p.name] = p.sku + (p.pack ? ' · ' + p.pack : ''); });
    H.data.items.forEach(function (x) { if (x.product && prods.indexOf(x.product) < 0) prods.push(x.product); [x.owner, x.receiver].forEach(function (p) { if (p && people.indexOf(p) < 0) people.push(p); }); });
    var sec = function (n, title, inner, cls) { return '<section class="scsec' + (cls ? ' ' + cls : '') + '"><h5><i>' + n + '</i>' + title + '</h5>' + inner + '</section>'; };
    var fld = function (id, label, inner, req, full) { return '<label class="scf' + (full ? ' full' : '') + '" id="w_' + id + '"><span>' + label + (req ? ' <b class="screq">*</b>' : '') + '</span>' + inner + '</label>'; };
    var inp = function (id, v, ph0, type, extra) { return '<input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(v == null ? '' : v) + '"' + (ph0 ? ' placeholder="' + esc(ph0) + '"' : '') + (extra || '') + '>'; };
    // slot '' = รูปปัญหา (c.files) · 'qa' = คำตอบของ QA (c.qaFiles)
    var FK = function (slot) { return slot === 'qa' ? 'qaFiles' : 'files'; };
    var GID = function (slot) { return slot === 'qa' ? 'scGalQ' : 'scGal'; };
    var gal = function (slot) {
      var mine = c[FK(slot)] || [], pd = pend.filter(function (p) { return p.slot === slot; });
      var h = mine.map(function (f) {
        var v = isVid(f);
        return '<span class="scg' + (v ? ' vid' : '') + '">' + ph(f, 240, '') + (v ? '<i class="scplay" aria-hidden="true">▶</i>' : '') + '<button type="button" class="scgv" data-view="' + esc(f.id) + '" aria-label="' + (v ? 'เล่นวิดีโอ' : 'ดูรูปใหญ่') + '"></button>' + (c.id ? '<button type="button" class="scgx" data-rm="' + esc(f.id) + '" aria-label="ลบไฟล์นี้">✕</button>' : '') + '</span>';
      }).join('')
        + pd.map(function (p) { return '<span class="scg pend' + (p.vid ? ' vid' : '') + '">' + (p.vid ? '<video src="' + p.url + '#t=0.5" muted playsinline preload="metadata"></video><i class="scplay" aria-hidden="true">▶</i>' : '<img src="' + p.url + '" alt="">') + '<em>รอบันทึก</em><button type="button" class="scgx" data-unpend="' + p.k + '" aria-label="เอาออก">✕</button></span>'; }).join('');
      var all = mine.concat(pd), np = all.filter(function (f) { return !isVid(f); }).length, nv = all.length - np;
      return (h ? '<div class="scgal">' + h + '</div>' : '') + '<div class="scgbtn">' + (np < MAXP || nv < MAXV
        ? '<button type="button" class="btn btn-line btn-sm" data-gpick="' + slot + '|cam">📷 ถ่ายรูป / วิดีโอ</button><button type="button" class="btn btn-line btn-sm" data-gpick="' + slot + '|lib">🖼 เลือกรูป / วิดีโอ (หลายไฟล์ได้)</button>'
        : '') + '<small class="muted">รูป ' + np + ' / ' + MAXP + ' · วิดีโอ ' + nv + ' / ' + MAXV + ' (ไม่เกิน ' + VMAX_MB + ' MB)' + (pd.length ? ' · ไฟล์ใหม่จะอัปโหลดตอนกดบันทึก' : '') + '</small></div>';
    };
    var body = sec(1, 'รับเรื่อง', '<div class="scgrid">'
        + fld('scRecv', 'วันที่รับเรื่อง', inp('scRecv', c.recvDate, '', 'date', ' max="' + t + '"'), true)
        + fld('scRcv', 'ผู้รับเรื่อง', inp('scRcv', c.receiver, 'ชื่อคนรับเรื่อง', 'text', ' list="scPeople"'))
        + '</div>' + fld('scChan', 'ช่องทางที่ลูกค้าแจ้ง', chipsHtml('scChan', list(s.channels), c.channel), false, true)
        + '<div class="scgrid">' + fld('scOrd', 'เลขที่ออเดอร์', inp('scOrd', c.orderNo, 'ถ้ามี'))
        + fld('scCust', 'ชื่อลูกค้า', inp('scCust', c.custName, 'ชื่อ / ชื่อร้าน'))
        + fld('scTel', 'เบอร์โทรลูกค้า', inp('scTel', c.custPhone, '08x-xxx-xxxx', 'tel')) + '</div>')
      + sec(2, 'สินค้าและปัญหา', '<div class="scgrid">'
        + fld('scProd', 'สินค้า', inp('scProd', c.product, stk.length ? 'แตะเพื่อเลือกจาก Stock Flow หรือพิมพ์ค้นหา' : 'พิมพ์หรือเลือกชื่อสินค้า', 'text', ' list="scProds" autocomplete="off"'), true)
        + fld('scQty', 'จำนวนที่มีปัญหา', inp('scQty', c.qty, 'เช่น 2 กระปุก'))
        + fld('scLot', 'LOT / วันหมดอายุ', inp('scLot', c.lot, 'ดูจากฉลาก (ถ้ามี)')) + '</div>'
        + fld('scIss', 'ประเภทปัญหา', chipsHtml('scIss', list(s.issueTypes), c.issueType), true, true)
        + fld('scDet', 'รายละเอียดปัญหา', '<textarea id="scDet" rows="3" placeholder="ลูกค้าแจ้งว่าอะไร เกิดอะไรขึ้น">' + esc(c.detail || '') + '</textarea>', true, true)
        + '<div class="scf full"><span>รูป / วิดีโอปัญหา (ไม่บังคับ)</span><div id="scGal">' + gal('') + '</div></div>')
      + sec(3, 'การดำเนินการ', '<div class="scf full"><span>สถานะ</span><div class="scseg" id="scSt">' + STK.map(function (k) { return '<button type="button" class="scsg' + (c.status === k ? ' on' : '') + '" data-st="' + k + '" style="--s:' + STC[k] + '" aria-pressed="' + (c.status === k) + '">' + STI[k] + ' ' + ST[k] + '</button>'; }).join('') + '</div></div>'
        + '<div class="scgrid">' + fld('scOwn', 'ผู้รับผิดชอบ', inp('scOwn', c.owner, 'ใครดูแลเรื่องนี้', 'text', ' list="scPeople"'))
        + fld('scRep', 'วันที่ตอบลูกค้าครั้งแรก', inp('scRep', c.replyDate, '', 'date', ' max="' + t + '"')) + '</div>'
        + '<div class="scqa"><h6>💬 QA ตอบกลับลูกค้าอย่างไร</h6><div class="scgrid">' + fld('scQaD', 'วันที่ QA ตอบกลับ', inp('scQaD', c.qaReplyDate, '', 'date', ' max="' + t + '"'))
        + fld('scQaBy', 'QA ผู้ตอบ', inp('scQaBy', c.qaBy, 'ชื่อเจ้าหน้าที่ QA', 'text', ' list="scPeople"')) + '</div>'
        + fld('scQa', 'คำตอบ / คำชี้แจงจาก QA ถึงลูกค้า', '<textarea id="scQa" rows="3" placeholder="เช่น ตรวจแล้วพบว่า… · สาเหตุ… · บริษัทแก้ไขโดย…">' + esc(c.qaReply || '') + '</textarea>', false, true)
        + '<div class="scf full"><span>รูป / วิดีโอที่ QA ส่งให้ลูกค้า (ไม่บังคับ)</span><div id="scGalQ">' + gal('qa') + '</div></div></div>'
        + fld('scRem', 'การชดเชยลูกค้า', chipsHtml('scRem', list(s.remedies), c.remedy), false, true)
        + '<div class="scgrid">' + fld('scCost', 'มูลค่าชดเชย (บาท)', inp('scCost', c.remedyCost, '0', 'number', ' min="0" step="0.01" inputmode="decimal"'))
        + fld('scRemN', 'รายละเอียดการชดเชย', inp('scRemN', c.remedyNote, 'เช่น ส่งใหม่ 2 กระปุก ทาง Kerry')) + '</div>')
      + sec(4, 'ปิดเรื่อง', '<div id="scCloseBox"><div class="scgrid">' + fld('scClose', 'วันที่ปิดเรื่อง', inp('scClose', c.closeDate, '', 'date', ' max="' + t + '"')) + '</div>'
        + fld('scRes', '<span id="scResL">สรุปผล</span>', '<textarea id="scRes" rows="2" placeholder="ลูกค้าพอใจ / แก้ไขอย่างไร / เหตุผลที่ยกเลิก">' + esc(c.result || '') + '</textarea>', false, true) + '</div>'
        + '<div id="scCloseHint" class="muted">เลือกสถานะ "✓ ปิดเรื่องแล้ว" เมื่อจัดการเรื่องนี้เสร็จ แล้วใส่สรุปผล</div>', 'scclose')
      + '<datalist id="scPeople">' + people.map(function (p) { return '<option value="' + esc(p) + '">'; }).join('') + '</datalist>'
      + '<datalist id="scProds">' + prods.map(function (p) { return '<option value="' + esc(p) + '">' + (skuOf[p] ? esc(skuOf[p]) : '') + '</option>'; }).join('') + '</datalist>';
    var stNow = function () { var b = $('scSt').querySelector('.scsg.on'); return b ? b.getAttribute('data-st') : 'new'; };
    var closeVis = function () {
      var st = stNow(), shut = st === 'done' || st === 'cancel';
      $('scCloseBox').classList.toggle('hidden', !shut); $('scCloseHint').classList.toggle('hidden', shut);
      $('scResL').innerHTML = st === 'cancel' ? 'เหตุผลที่ยกเลิก' : 'สรุปผล <b class="screq">*</b>';
    };
    var redrawGal = function () { ['', 'qa'].forEach(function (sl) { var g = $(GID(sl)); if (g) g.innerHTML = gal(sl); }); bindGal(); };
    var pick = function (cam, slot) {
      var el = document.createElement('input'); el.type = 'file'; el.accept = 'image/*,video/*'; el.style.display = 'none';
      if (cam) el.setAttribute('capture', 'environment'); else el.multiple = true;
      document.body.appendChild(el);
      el.addEventListener('change', function () {
        var bad = [], over = 0, big = [];
        Array.prototype.forEach.call(el.files || [], function (f) {
          var v = isVid(f);
          if (!v && !/^image\//.test(f.type) && !/\.(heic|heif)$/i.test(f.name)) return bad.push(f.name);
          if (v && f.size > VMAX_MB * 1048576) return big.push(f.name);
          var all = (c[FK(slot)] || []).concat(pend.filter(function (p) { return p.slot === slot; })), nv = all.filter(isVid).length;
          if (v ? nv >= MAXV : all.length - nv >= MAXP) return over++;
          pend.push({ k: ++pk, slot: slot, file: f, name: f.name, vid: v, type: f.type, url: URL.createObjectURL(f) });
        });
        el.remove();
        if (bad.length) toast('ข้ามไฟล์ที่ไม่ใช่รูปหรือวิดีโอ: ' + bad.join(', '));
        if (big.length) toast('วิดีโอใหญ่เกิน ' + VMAX_MB + ' MB: ' + big.join(', ') + ' — ตัดให้สั้นลงก่อน');
        if (over) toast('ใส่ได้สูงสุด ' + MAXP + ' รูป และ ' + MAXV + ' วิดีโอต่อช่อง — ไม่ได้เพิ่ม ' + over + ' ไฟล์');
        redrawGal();
      });
      el.click();
    };
    var bindGal = function () {
      ['', 'qa'].forEach(function (slot) {
        var g = $(GID(slot)); if (!g) return;
        var key = FK(slot), fof = function (id) { return (c[key] || []).filter(function (x) { return x.id === id; })[0]; };
        on('[data-gpick]', 'click', function (b) { var a = b.getAttribute('data-gpick').split('|'); pick(a[1] === 'cam', a[0]); }, g);
        on('[data-view]', 'click', function (b) { var id = b.getAttribute('data-view'), f = fof(id); if (f && isVid(f)) viewVideo(f); else viewPhoto(id); }, g);
        on('[data-unpend]', 'click', function (b) { var k = +b.getAttribute('data-unpend'); pend = pend.filter(function (p) { if (p.k === k) URL.revokeObjectURL(p.url); return p.k !== k; }); redrawGal(); }, g);
        on('[data-rm]', 'click', function (b) {
          var fid = b.getAttribute('data-rm');
          var fv = isVid(fof(fid)), w = fv ? 'วิดีโอ' : 'รูป';
          ask({ title: 'ลบ' + w + 'นี้?', text: w + 'จะถูกลบออกจากเรื่องนี้ (ไฟล์ไปอยู่ในถังขยะของ Drive)', ok: 'ลบ' + w, tone: 'danger' }).then(function (yes) {
            if (!yes) return;
            call('scRemovePhoto', state.token, c.id, fid).then(function (r) {
              if (!r.ok) return toast(r.error);
              c[key] = r.files; var o = itemOf(c.id); if (o) o[key] = r.files; redrawGal(); toast('ลบ' + w + 'แล้ว');
            }).catch(onServerError);
          });
        }, g);
        fillPhotos(g);
      });
    };
    var bad = function (id, on1) { var w = $('w_' + id); if (w) w.classList.toggle('scbadf', !!on1); };
    openModal({
      wide: true, color: GOLD, icon: 'warn',
      title: old ? old.code + ' · เรื่องร้องเรียนสินค้า' : 'รับเรื่องร้องเรียนใหม่',
      sub: old ? 'รับเรื่อง ' + dd(old.recvDate) + ' · แก้ไขล่าสุด ' + (window.thDay ? window.thDay(old.updatedAt, true) : old.updatedAt) : 'ช่องที่มี * ต้องกรอก',
      ok: 'บันทึก', body: body, sticky: true,
      foot: old ? '<button type="button" class="btn btn-line btn-sm scdel" id="scDel" style="width:auto">' + icon('trash', 15) + ' ลบเรื่องนี้</button>' : '',
      onOpen: function () {
        on('.scchips .scc', 'click', function (b) {
          var was = b.classList.contains('on');
          Array.prototype.forEach.call(b.parentNode.querySelectorAll('.scc'), function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
          if (!was) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); }
          if (b.parentNode.id === 'scIss') bad('scIss', false);
          var ow = $(b.parentNode.id + '_ow');
          if (ow) { var sh = b.classList.contains('on') && isOth(b.getAttribute('data-v')); ow.classList.toggle('hide', !sh); if (sh) $(b.parentNode.id + '_o').focus(); }
          if (b.parentNode.id === 'scRem' && !was && /ไม่มีการชดเชย/.test(b.getAttribute('data-v'))) $('scCost').value = '';
        }, $('mBody'));
        on('#scSt .scsg', 'click', function (b) {
          Array.prototype.forEach.call($('scSt').querySelectorAll('.scsg'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
          if (b.getAttribute('data-st') === 'done' && !$('scClose').value) $('scClose').value = t;
          if (b.getAttribute('data-st') !== 'new' && !$('scOwn').value) $('scOwn').value = $('scRcv').value;
          closeVis();
        }, $('mBody'));
        on('#scIss_o', 'input', function () { bad('scIss', false); }, $('mBody'));
        on('#scRecv,#scProd,#scDet,#scRes', 'input', function (el) { bad(el.id, false); }, $('mBody'));
        closeVis(); bindGal();
        if ($('scDel')) $('scDel').addEventListener('click', function () {
          ask({ title: 'ลบเรื่อง ' + old.code + '?', text: '"' + old.product + ' · ' + old.issueType + '" และรูปทั้งหมดของเรื่องนี้จะถูกลบ (รูปไปอยู่ในถังขยะของ Drive)', ok: 'ลบเรื่องนี้', tone: 'danger' }).then(function (yes) {
            if (!yes) return;
            call('scDelete', state.token, old.id).then(function (r) {
              if (!r.ok) return toast(r.error);
              H.data.items = H.data.items.filter(function (x) { return x.id !== old.id; }); closeModal(); H.cur = null; renderNav(); H.render(state.page); toast('ลบเรื่องแล้ว');
            }).catch(onServerError);
          });
        });
      },
      onCancel: function () { H.cur = null; pend.forEach(function (p) { URL.revokeObjectURL(p.url); }); },
      check: function () {
        var miss = [], st = stNow();
        if (!$('scRecv').value) miss.push(['scRecv', 'วันที่รับเรื่อง']);
        if (!$('scProd').value.trim()) miss.push(['scProd', 'สินค้า']);
        if (!chipVal('scIss')) miss.push(['scIss', 'ประเภทปัญหา']);
        else if (isOth(chipVal('scIss')) && chipVal('scIss').indexOf(':') < 0) miss.push(['scIss', 'เหตุผลของ "อื่น ๆ"']);
        if (!$('scDet').value.trim()) miss.push(['scDet', 'รายละเอียดปัญหา']);
        if (st === 'done' && !$('scRes').value.trim()) miss.push(['scRes', 'สรุปผล (ก่อนปิดเรื่อง)']);
        miss.forEach(function (m) { bad(m[0], true); });
        if (miss.length) { var w = $('w_' + miss[0][0]); if (w) w.scrollIntoView({ block: 'center', behavior: 'smooth' }); var f = $(miss[0][0]); if (f && f.focus && f.tagName !== 'DIV') f.focus(); return 'กรอกให้ครบก่อนบันทึก: ' + miss.map(function (m) { return m[1]; }).join(', '); }
        var r = $('scRecv').value;
        if (r > t) return 'วันที่รับเรื่องต้องไม่เกินวันนี้';
        if ($('scRep').value && $('scRep').value < r) return 'วันที่ตอบลูกค้าต้องไม่ก่อนวันที่รับเรื่อง';
        if ((st === 'done' || st === 'cancel') && $('scClose').value && $('scClose').value < r) return 'วันที่ปิดเรื่องต้องไม่ก่อนวันที่รับเรื่อง';
        if ($('scCost').value !== '' && Number($('scCost').value) < 0) return 'มูลค่าชดเชยต้องไม่ติดลบ';
        return '';
      },
      submit: function () {
        var st = stNow();
        var rec = { id: c.id || '', recvDate: $('scRecv').value, receiver: $('scRcv').value, channel: chipVal('scChan'), orderNo: $('scOrd').value, custName: $('scCust').value, custPhone: $('scTel').value,
          product: $('scProd').value, qty: $('scQty').value, lot: $('scLot').value, issueType: chipVal('scIss'), detail: $('scDet').value,
          status: st, owner: $('scOwn').value, replyDate: $('scRep').value, remedy: chipVal('scRem'), remedyCost: $('scCost').value, remedyNote: $('scRemN').value,
          qaReplyDate: $('scQaD').value, qaBy: $('scQaBy').value, qaReply: $('scQa').value,
          closeDate: st === 'done' || st === 'cancel' ? $('scClose').value : '', result: $('scRes').value };
        if (rec.receiver) try { localStorage.setItem('sc_me', rec.receiver); } catch (e) {}
        return call('scSave', state.token, rec).then(function (r) {
          if (!r.ok) return r.error;
          var it = r.item; upsert(it); c.id = it.id; c.code = it.code;
          var fails = 0, i = 0, queue = pend.slice();
          var next = function () {
            if (i >= queue.length) return Promise.resolve();
            var p = queue[i++], lab = (p.vid ? 'กำลังอัปโหลดวิดีโอ ' : 'กำลังอัปโหลดรูป ') + i + ' / ' + queue.length;
            $('mOk').innerHTML = '<span class="spinner"></span>' + lab;
            var send = p.vid ? sendVideo(it.id, p.file, function (pc) { $('mOk').innerHTML = '<span class="spinner"></span>' + lab + ' · ' + pc + '%'; }, p.slot)
              : shrink(p.file).then(function (x) { return call('scUpload', state.token, it.id, p.name.replace(/\.\w+$/, '') + '.jpg', x.mime, x.b64, p.slot); });
            return send
              .then(function (u) { if (u && u.ok) { it[FK(p.slot)] = u.files; pend = pend.filter(function (y) { return y !== p; }); URL.revokeObjectURL(p.url); } else fails++; }, function () { fails++; })
              .then(next);
          };
          return next().then(function () {
            upsert(it);
            if (fails) { c.files = it.files; c.qaFiles = it.qaFiles; redrawGal(); $('mTitle').textContent = it.code + ' · เรื่องร้องเรียนสินค้า'; $('mSub').textContent = 'บันทึกข้อมูลแล้ว · ' + it.code; return 'บันทึกข้อมูลแล้ว แต่อัปโหลดไฟล์ไม่สำเร็จ ' + fails + ' ไฟล์ — กดบันทึกอีกครั้งเพื่อลองใหม่'; }
            closeModal(); H.cur = null; renderNav(); H.render(state.page);
            toast(old ? 'บันทึกแล้ว' : 'รับเรื่องแล้ว เลขที่ ' + it.code);
          });
        });
      }
    });
  }

  // ==================== ตั้งค่า ====================
  function setPage() {
    var s = S_(), root = R(); if (!root) return;
    var box = function (id, title, hint, val) { return '<label class="scf full"><span>' + title + (hint ? ' <small class="muted">' + hint + '</small>' : '') + '</span><textarea id="' + id + '" rows="5">' + esc(list(val).join('\n')) + '</textarea></label>'; };
    root.innerHTML = '<h3>ตั้งค่าเรื่องร้องเรียน</h3><div class="panel" style="max-width:780px">'
      + '<p class="muted" style="margin-top:0">พิมพ์บรรทัดละ 1 รายการ · ใช้เป็นตัวเลือกในฟอร์มรับเรื่อง · ลบรายการออก เรื่องเดิมที่ใช้คำนั้นยังอยู่เหมือนเดิม</p>'
      + '<div class="scgrid">' + box('ssCh', 'ช่องทางที่ลูกค้าแจ้ง', '', s.channels) + box('ssIss', 'ประเภทปัญหา', '', s.issueTypes) + '</div>'
      + '<div class="scgrid">' + box('ssRem', 'การชดเชยลูกค้า', '', s.remedies) + box('ssPeo', 'รายชื่อผู้รับเรื่อง / ผู้รับผิดชอบ', 'ไม่บังคับ', s.people) + '</div>'
      + box('ssProd', 'รายชื่อสินค้า', 'ไม่บังคับ · ชื่อสินค้าที่เคยกรอกจะขึ้นให้เลือกเองอยู่แล้ว', s.products)
      + '<label class="scf"><span>ควรปิดเรื่องภายใน (วัน)</span><input id="ssDays" type="number" min="0" max="365" inputmode="numeric" value="' + esc(s.closeDays) + '" style="max-width:160px"><small class="muted">เรื่องที่เปิดนานกว่านี้ขึ้นเป็น "เกินกำหนด" สีแดง · 0 = ไม่ตรวจ</small></label>'
      + '<div class="sctool" style="margin-top:12px"><button class="btn btn-primary" id="ssSave" style="width:auto">บันทึกตั้งค่า</button>'
      + (H.data.sheetUrl ? '<a class="btn btn-line" href="' + esc(H.data.sheetUrl) + '" target="_blank" rel="noopener" style="width:auto">เปิด Google Sheet ที่เก็บข้อมูล ↗</a>' : '') + '</div></div>';
    $('ssSave').addEventListener('click', function () {
      var b = $('ssSave'); b.disabled = true; b.innerHTML = '<span class="spinner"></span>กำลังบันทึก';
      call('scSaveSettings', state.token, { channels: $('ssCh').value, issueTypes: $('ssIss').value, remedies: $('ssRem').value, people: $('ssPeo').value, products: $('ssProd').value, closeDays: $('ssDays').value }).then(function (r) {
        if (!r.ok) { b.disabled = false; b.textContent = 'บันทึกตั้งค่า'; return toast(r.error); }
        H.data = null; toast('บันทึกตั้งค่าแล้ว'); H.render('sc_set');
      }).catch(function (e) { b.disabled = false; b.textContent = 'บันทึกตั้งค่า'; onServerError(e); });
    });
  }

  // ==================== ประวัติ ====================
  function logPage() {
    var root = R(); if (!root) return;
    root.innerHTML = '<h3>ประวัติการแก้ไข (เรื่องร้องเรียน)</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด…</div>';
    call('scLog', state.token, 300).then(function (r) {
      if (state.page !== 'sc_log' || !R()) return;
      var rows = (r && r.rows) || [];
      R().innerHTML = '<h3>ประวัติการแก้ไข (เรื่องร้องเรียน)</h3>' + (rows.length ? '<div class="panel" style="overflow:auto"><table class="sctbl"><thead><tr><th>เวลา</th><th>การทำงาน</th><th>รายละเอียด</th></tr></thead><tbody>'
        + rows.map(function (x) { return '<tr><td>' + esc(window.thDay ? window.thDay(x.time, true) : x.time) + '</td><td>' + esc(x.action) + '</td><td>' + esc(x.detail) + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="panel empty">ยังไม่มีประวัติ</div>');
    }).catch(onServerError);
  }

  var css = document.createElement('style');
  css.textContent = ''
    + '.scst{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:12.5px;font-weight:600;color:var(--s);background:color-mix(in srgb,var(--s) 12%,#fff);border:1px solid color-mix(in srgb,var(--s) 35%,#fff);white-space:nowrap}'
    + '.scbad{color:#b91c1c}.scred{border-color:#fca5a5!important;color:#b91c1c!important}'
    + '.sctool{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.sctool select,.scsearch{min-height:44px;border:1px solid #cbd5e1;border-radius:10px;padding:0 12px;font:inherit;font-size:15px;background:#fff}.scsearch{flex:1;min-width:200px}'
    + '.scchipbar{margin:4px 0 12px}'
    + '.sccards{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}'
    + '.sccard{display:flex;gap:12px;text-align:left;background:#fff;border:1px solid #e2e8f0;border-left:5px solid var(--s);border-radius:14px;padding:12px;font:inherit;color:inherit;cursor:pointer;box-shadow:0 1px 2px rgba(15,23,42,.05);min-height:44px}'
    + '.sccard:hover{box-shadow:0 4px 14px rgba(15,23,42,.1)}.sccard.over{background:#fff7f7;border-color:#fecaca;border-left-color:#dc2626}'
    + '.sccimgw{position:relative;flex:0 0 92px;height:92px;align-self:flex-start}.sccimgw em{position:absolute;right:4px;bottom:4px;background:rgba(15,23,42,.75);color:#fff;font-style:normal;font-size:12px;padding:1px 6px;border-radius:8px}'
    + '.sccimg,.scph{background:#f1f5f9}.sccimg{width:92px;height:92px;border-radius:10px;object-fit:cover;display:block}'
    + '.scnoph{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#94a3b8;flex:0 0 92px;align-self:flex-start}.scnoph small{font-size:12px}'
    + '.scphx{opacity:.4}.scg.vid{background:#1e293b}.scg video{width:100%;height:100%;object-fit:cover;display:block}.scplay{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:36px;height:36px;border-radius:50%;background:rgba(15,23,42,.7);color:#fff;font-style:normal;font-size:15px;display:flex;align-items:center;justify-content:center;pointer-events:none;padding-left:3px}'
    + '.scvv{width:min(960px,100%);display:flex;flex-direction:column;gap:8px}.scvv iframe{width:100%;aspect-ratio:16/9;max-height:calc(100vh - 120px);border:0;border-radius:8px;background:#000}.scvv small{color:#e2e8f0;font-size:13px}.scvv a{color:#fde68a}'
    + '.sccb{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.scch{display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap}.scch small{color:#64748b;font-size:12.5px}'
    + '.sccp{font-size:16px;line-height:1.35}.sccp small{font-weight:400;color:#475569;font-size:13px}'
    + '.scct{display:flex;flex-wrap:wrap;gap:4px}.sctag{font-size:12.5px;padding:2px 8px;border-radius:6px;background:#fef3c7;color:#92400e}.sctag.ch{background:#e0f2fe;color:#075985}'
    + '.sccx{color:#334155;font-size:13px}.scca{color:#64748b;font-size:13px;margin-top:auto}'
    + '.scrange{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.scrin input{min-height:40px;border:1px solid #cbd5e1;border-radius:8px;padding:0 8px;font:inherit}'
    + '.scrnote{font-size:13px;color:#334155;margin:0 0 10px}'
    + '.scbr{display:grid;grid-template-columns:minmax(90px,38%) 1fr auto;gap:8px;align-items:center;margin:7px 0;font-size:14px}.scbr span{overflow:hidden;text-overflow:ellipsis}.scbr i{height:10px;background:#f1f5f9;border-radius:6px;overflow:hidden}.scbr em{display:block;height:100%;border-radius:6px}.scbr b{white-space:nowrap;text-align:right}.scbr b small{display:block;font-weight:400;color:#64748b;font-size:12px}'
    + '.li.scli{display:grid;grid-template-columns:56px minmax(0,1fr) auto;column-gap:10px;align-items:center;cursor:pointer}.scth{width:56px;height:56px;border-radius:10px;object-fit:cover;display:block}.scth.scnoph{display:grid;place-items:center;background:#f8fafc;border:1px solid #e2e8f0}.scli>span{min-width:0;display:flex;flex-direction:column;gap:2px;align-items:flex-start}.scli small{color:#64748b;font-size:12.5px}.scd{font-size:13px;text-align:right}.scd small{display:block;font-weight:400}'
    + '.scmore summary{cursor:pointer;color:#B8860B;font-weight:600;padding:8px 0;min-height:44px;display:flex;align-items:center}'
    + '.scokbox{padding:14px;border-radius:12px;background:#f0fdf4;color:#15803d;font-weight:600}'
    + '.scsec{border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;margin:0 0 12px;background:#fff}.scsec h5{margin:0 0 10px;font-size:16px;display:flex;align-items:center;gap:8px;color:#78350f}'
    + '.scsec h5 i{font-style:normal;width:26px;height:26px;border-radius:50%;background:#B8860B;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:14px}'
    + '.scgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}'
    + '.scf{display:flex;flex-direction:column;gap:4px;margin:0 0 10px;font-size:14px}.scf>span{font-weight:600;color:#334155}.scf input,.scf textarea{min-height:44px;border:1px solid #cbd5e1;border-radius:10px;padding:8px 12px;font:inherit;font-size:16px;background:#fff;width:100%;box-sizing:border-box}'
    + '.screq{color:#dc2626}.scbadf input,.scbadf textarea,.scbadf .scchips{outline:2px solid #ef4444;outline-offset:1px;border-radius:10px}'
    + '.scchips{display:flex;flex-wrap:wrap;gap:6px}.scc{min-height:40px;padding:6px 12px;border:1px solid #cbd5e1;border-radius:999px;background:#fff;font:inherit;font-size:14px;cursor:pointer;color:#334155}'
    + '.scoth{margin-top:8px}.scoth.hide{display:none}.scoth input{width:100%;min-height:44px;font-size:16px}.scc.on{background:#B8860B;border-color:#B8860B;color:#fff;font-weight:600}.scc.on::before{content:"✓ "}'
    + '.scseg{display:flex;flex-wrap:wrap;gap:6px}.scsg{min-height:44px;padding:6px 12px;border:1.5px solid color-mix(in srgb,var(--s) 40%,#fff);border-radius:10px;background:#fff;color:var(--s);font:inherit;font-size:14px;font-weight:600;cursor:pointer}.scsg.on{background:var(--s);color:#fff;border-color:var(--s)}'
    + '.scgal{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 8px}.scg{position:relative;width:96px;height:96px;border-radius:10px;overflow:hidden;background:#f1f5f9}.scg img{width:100%;height:100%;object-fit:cover;display:block}'
    + '.scgv{position:absolute;inset:0;background:transparent;border:0;cursor:zoom-in}.scgx{position:absolute;top:4px;right:4px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(15,23,42,.75);color:#fff;cursor:pointer;font-size:14px}'
    + '.scqa{margin:6px 0 12px;padding:12px;border:1px solid #bfdbfe;border-left:5px solid #2563eb;border-radius:12px;background:#f5f9ff}.scqa h6{margin:0 0 8px;font-size:15px;color:#1d4ed8}'
    + '.scqat{color:#1d4ed8!important}'
    + '.scg.pend em{position:absolute;left:4px;bottom:4px;font-style:normal;font-size:11.5px;background:#f59e0b;color:#fff;padding:1px 6px;border-radius:6px}'
    + '.scgbtn{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.scgbtn .btn{width:auto;min-height:44px}'
    + '.scclose{background:#f8fafc}.scdel{color:#b91c1c;border-color:#fecaca}'
    + '.scview{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.88);display:flex;align-items:center;justify-content:center;padding:56px 12px 12px}.scvin img{max-width:100%;max-height:calc(100vh - 80px);border-radius:8px;display:block}.scvin .spinner{border-color:#fff;border-right-color:transparent}'
    + '.scvx{position:absolute;top:10px;right:10px;min-height:44px;padding:0 16px;border-radius:999px;border:0;background:#fff;color:#0f172a;font:inherit;font-weight:600;cursor:pointer}.scvbad{color:#fff}'
    + '.sctbl{width:100%;border-collapse:collapse;font-size:14px}.sctbl th,.sctbl td{border-bottom:1px solid #e2e8f0;padding:8px;text-align:left;vertical-align:top}.sctbl th{background:#fef9e7}'
    + '@media (max-width:640px){.li.scli{grid-template-columns:48px minmax(0,1fr)}.scth{width:48px;height:48px}.scli .scd{grid-column:2;text-align:left}.sctool #scNew,.scsearch,.sctool select{flex:1 1 100%;width:100%!important}.sccards{grid-template-columns:1fr}.sccimgw,.scnoph{flex-basis:76px}.sccimg{width:76px;height:76px}.scbr{grid-template-columns:minmax(80px,40%) 1fr auto}}';
  document.head.appendChild(css);
})();
