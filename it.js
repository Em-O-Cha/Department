// ==================== ฝ่าย IT (ระบบจัดการองค์กร) — ผู้ใช้ขอ 27/11/69 ====================
// ① หน้าแอดมิน Members LINE (เปิดในกรอบ) ② แก้ข้อมูล Master Data Sales ในชีตเดิม (API itMasterLoad / itMasterSave, It.gs)
// ③ ลิงก์ Stripe Dashboard (เปิดแท็บใหม่ — Stripe ไม่ยอมให้ฝังในหน้าอื่น) · ลิงก์ / ไอดีมาจาก API เท่านั้น (repo สาธารณะ)
(function () {
  var I = window.ITM = { info: null, cur: null };
  Object.assign(ICONS, {
    people2: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    tag: '<path d="M20.6 13.4L13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    gift: '<path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2z"/><path d="M12 21V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7Z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7Z"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'
  });
  var TABLES = {
    it_sku: ['sku', 'สินค้า (SKU) · คอลัมน์ H–M', 'tag'], it_bulk: ['bulk', 'ราคาส่ง (SKU Bulk)', 'tag'],
    it_pay: ['pay', 'ช่องทางชำระเงิน (Payment)', 'card'], it_staff: ['staff', 'พนักงานขาย (Sales Name)', 'people2'], it_camp: ['camp', 'แคมเปญ (Campaign)', 'list'],
    it_ad: ['ad', 'ช่องทางโฆษณา (AD)', 'list'], it_cust: ['cust', 'ประเภทลูกค้า (Customer)', 'people2'], it_target: ['target', 'เป้าหมายรายเดือน (Target)', 'target']
  };
  I.menus = function () {
    var m = [{ section: '👥 ระบบสมาชิก', tone: 'it' }, { id: 'it_mem', label: 'จัดการสมาชิก (Members LINE)', ic: 'people2' },
      { section: '🎁 สติ๊กเกอร์ LINE พนักงาน', tone: 'it' }, { id: 'it_stk', label: 'รายชื่อลงทะเบียน / ติ๊กส่งแล้ว', ic: 'gift' },
      { section: '🗂 Master Data Sales', tone: 'it' }];
    Object.keys(TABLES).forEach(function (k) { m.push({ id: k, label: TABLES[k][1], ic: TABLES[k][2] }); });
    m.push({ section: '💳 ชำระเงิน', tone: 'it' }, { link: 'https://dashboard.stripe.com/', label: 'Stripe Dashboard (บัตรเครดิต)', ic: 'card' });
    return m;
  };
  I.reset = function () { I.cur = null; };
  I.exportFile = function () { return null; };
  // Excel = ทุกแถวของตาราง (ช่องที่เป็นช่องกรอก อ่านจากหน้าจอไม่ได้) · UX 29/11/69
  I.exportData = function (page) {
    if (page === 'it_stk') return stkExport();
    var c = I.cur; if (!c || c.page !== page) return null;
    var head = c.d.cols.map(function (col) { return col.label; });
    var rows = c.rows.map(function (r) { return r.v.map(function (x, j) { x = x == null ? '' : String(x); if (/^=/.test(x)) return ''; return c.d.cols[j].type !== 'text' && c.d.cols[j].type !== 'url' && /^-?\d+(\.\d+)?$/.test(x) ? Number(x) : x; }); });
    return { sheets: [{ name: String(c.d.tab).slice(0, 31), rows: [head].concat(rows) }] };
  };
  function dlHide() { ['xlsBtn', 'pdfBtn'].forEach(function (id) { var b = $(id); if (b) b.classList.add('hidden'); }); }
  function dirtyGuard() { return I.cur && I.cur.dirty; }
  I.render = function (page) {
    if (dirtyGuard() && I.cur.page !== page) {
      var back = I.cur.page;
      ask({ title: 'ยังไม่ได้บันทึก', text: 'ตาราง "' + TABLES[back][1] + '" ยังไม่ได้บันทึก จะออกโดยไม่บันทึกหรือไม่?', ok: 'ออกโดยไม่บันทึก', cancel: 'กลับไปบันทึก', tone: 'danger' }).then(function (ok) {
        if (ok) { I.cur = null; I.render(page); } else { state.page = back; renderNav(); }
      });
      return;
    }
    if (page === 'it_mem') return members();
    I.cur = null;
    if (page === 'it_stk') return stkPage();
    if (TABLES[page]) return table(page);
    members();
  };
  // ---------- หน้าแอดมิน Members LINE ในกรอบ ----------
  function members() {
    dlHide();
    $('main').innerHTML = '<div id="itWrap" class="itbox"><div class="slwait" id="itWait"><span class="spinner dark"></span><div><b>กำลังเปิดระบบจัดการสมาชิก…</b><span>ครั้งแรกอาจใช้เวลา 5–10 วินาที</span></div></div></div>';
    var go_ = function () {
      if (!$('itWrap')) return;
      var f = document.createElement('iframe');
      f.title = 'จัดการสมาชิก'; f.src = I.info.membersUrl + (I.info.membersUrl.indexOf('?') < 0 ? '?' : '&') + 'embed=it' + (I.info.ticket ? '&t=' + encodeURIComponent(I.info.ticket) : ''); f.setAttribute('allow', 'clipboard-write; camera');
      f.onload = function () { var w = $('itWait'); if (w) w.classList.add('hidden'); };
      $('itWrap').appendChild(f);
    };
    // ใบผ่านเข้าหน้าจัดการสมาชิกใช้ได้ครั้งเดียว / 3 นาที → ขอใหม่ทุกครั้งที่เปิดเมนูนี้ (6/12/69)
    call('itInfo', state.token).then(function (r) { if (!r || !r.ok || !r.membersUrl) throw new Error('ยังไม่ได้ตั้งลิงก์ระบบสมาชิก'); I.info = r; go_(); })
      .catch(function (e) { if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e); $('main').innerHTML = '<div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>เปิดระบบสมาชิกไม่ได้</b><span>' + esc(e.message) + '</span></div></div>'; });
  }
  // ---------- ลงทะเบียนรับสติ๊กเกอร์ LINE (พนักงาน) — ผู้ใช้ขอ 9/12/69 · API StkStaff.gs ----------
  var K = { d: null, f: 'wait', q: '', sig: '', t: 0 };
  function stkUrl() { return location.origin + location.pathname.replace(/[^\/]*$/, '') + 'staff-sticker.html'; }
  function stkBy() { try { return localStorage.getItem('it_stk_by') || ''; } catch (e) { return ''; } }
  function stkNorm(s) { return String(s || '').toLowerCase().replace(/[\s.\-_()]/g, '').replace(/[่-์]/g, ''); }
  function stkExport() {
    if (!K.d) return null;
    var rows = K.d.rows.map(function (r, i) { return [i + 1, r.name, r.nick, r.dept, r.lineId, r.at, r.sent ? 'ส่งแล้ว' : 'ยังไม่ส่ง', r.sentAt, r.sentBy]; });
    return { sheets: [{ name: 'สติ๊กเกอร์ LINE พนักงาน', rows: [['ลำดับ', 'ชื่อ-นามสกุล (เดิม)', 'ชื่อเล่น', 'แผนก', 'LINE ID / เบอร์โทร', 'ลงทะเบียนเมื่อ', 'สถานะ', 'ส่งเมื่อ', 'ส่งโดย']].concat(rows) }] };
  }
  function stkPage() {
    var url = stkUrl();
    ['xlsBtn', 'pdfBtn'].forEach(function (id) { var b = $(id); if (b) b.classList.remove('hidden'); });
    $('main').innerHTML = '<h3>ลงทะเบียนรับสติ๊กเกอร์ LINE (พนักงาน)</h3>'
      + '<div class="panel stklink"><div class="stkqr" id="stkQr" aria-label="QR ลิงก์ลงทะเบียน"></div><div class="stkl"><b>ลิงก์ลงทะเบียน (ส่งให้พนักงานในกลุ่ม LINE)</b>'
      + '<input type="text" id="stkUrl" readonly value="' + esc(url) + '" aria-label="ลิงก์ลงทะเบียน">'
      + '<div class="stkbtns"><button class="btn btn-primary btn-sm" id="stkCopy" type="button">คัดลอกลิงก์</button><a class="btn btn-sm btn-line" href="' + esc(url) + '" target="_blank" rel="noopener">เปิดหน้าลงทะเบียน ↗</a>'
      + '<label class="stkopen"><input type="checkbox" id="stkOpen" checked> <span id="stkOpenT">เปิดรับลงทะเบียนอยู่</span></label></div></div></div>'
      + '<div id="stkOut"><div class="panel"><span class="spinner dark"></span> กำลังโหลดรายชื่อ…</div></div>';
    $('stkCopy').onclick = function () {
      var inp = $('stkUrl'); inp.select();
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).catch(function () { document.execCommand('copy'); }).then(function () { toast('คัดลอกลิงก์แล้ว — วางในกลุ่ม LINE พนักงานได้เลย'); });
    };
    $('stkOpen').onchange = function () {
      var on = this.checked, cb = this;
      cb.disabled = true;
      call('itStkSet', state.token, { open: on }).then(function (r) { K.d && (K.d.open = r.open); openTxt(r.open); toast(r.open ? 'เปิดรับลงทะเบียนแล้ว' : 'ปิดรับลงทะเบียนแล้ว — หน้าลงทะเบียนจะขึ้นว่าปิดรับ'); })
        .catch(function (e) { cb.checked = !on; toast('บันทึกไม่สำเร็จ: ' + e.message); }).then(function () { cb.disabled = false; });
    };
    var qr = function () { var b = $('stkQr'); if (!b || b.firstChild) return; new window.QRCode(b, { text: url, width: 132, height: 132, correctLevel: window.QRCode.CorrectLevel.M }); };
    if (window.QRCode) qr(); else { var sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; sc.onload = qr; sc.onerror = function () { var b = $('stkQr'); if (b) b.innerHTML = '<span class="muted" style="font-size:12px">โหลด QR ไม่ได้</span>'; }; document.head.appendChild(sc); }
    stkLoad(false);
    clearInterval(K.t);
    K.t = setInterval(function () {   // รีเฟรชเงียบ ๆ ทุก 10 วินาที (มีคนลงทะเบียนเพิ่ม)
      if (state.page !== 'it_stk') return clearInterval(K.t);
      if (document.hidden || document.querySelector('.modal-overlay.show, #modalOverlay.show') || (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.id !== 'stkUrl')) return;
      stkLoad(true);
    }, 10000);
  }
  function openTxt(on) { var c = $('stkOpen'), t = $('stkOpenT'); if (c) c.checked = on; if (t) t.textContent = on ? 'เปิดรับลงทะเบียนอยู่' : 'ปิดรับลงทะเบียนแล้ว'; }
  function stkLoad(quiet) {
    if (quiet) call.quiet = true;
    var p = call('itStkList', state.token); call.quiet = false;
    p.then(function (r) {
      if (state.page !== 'it_stk') return;
      var sig = JSON.stringify(r);
      if (quiet && sig === K.sig) return;
      var more = quiet && K.d && r.rows.length > K.d.rows.length;
      K.sig = sig; K.d = r; openTxt(r.open); stkDraw(true);
      if (more) toast('มีพนักงานลงทะเบียนเพิ่ม');
    }).catch(function (e) {
      if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
      if (!quiet) $('stkOut').innerHTML = '<div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>โหลดรายชื่อไม่ได้</b><span>' + esc(e.message) + '</span></div></div>';
    });
  }
  function stkDraw(keep) {
    var d = K.d, all = d.rows, sent = all.filter(function (r) { return r.sent; }).length, wait = all.length - sent;
    var y = window.scrollY;
    var q = stkNorm(K.q);
    var list = all.filter(function (r) { return K.f === 'all' || (K.f === 'sent' ? r.sent : !r.sent); })
      .filter(function (r) { return !q || stkNorm([r.name, r.nick, r.dept, r.lineId].join(' ')).indexOf(q) >= 0; })
      .sort(function (a, b) { return a.sent === b.sent ? String(a.at).localeCompare(String(b.at)) : (a.sent ? 1 : -1); });
    var chip = function (k, label, n) { return '<button class="chip' + (K.f === k ? ' on' : '') + '" data-f="' + k + '" type="button">' + label + ' (' + n + ')</button>'; };
    $('stkOut').innerHTML = '<div class="kpis"><div class="kpi" style="--k:#1A7F88"><b>' + all.length + '</b><span>ลงทะเบียนแล้ว (คน)</span></div>'
      + '<div class="kpi" style="--k:#16a34a"><b>' + sent + '</b><span>✓ ส่งสติ๊กเกอร์แล้ว</span></div>'
      + '<div class="kpi" style="--k:#ea580c"><b>' + wait + '</b><span>⏳ ยังไม่ได้ส่ง</span></div></div>'
      + '<div class="stkbar"><div class="pchips">' + chip('wait', '⏳ ยังไม่ส่ง', wait) + chip('sent', '✓ ส่งแล้ว', sent) + chip('all', 'ทั้งหมด', all.length) + '</div>'
      + '<input type="search" id="stkQ" placeholder="ค้นหาชื่อเล่น / แผนก / LINE ID / เบอร์โทร" value="' + esc(K.q) + '" aria-label="ค้นหา">'
      + '<label class="stkby">ชื่อผู้ส่ง <input type="text" id="stkBy" maxlength="40" placeholder="เช่น ต้อย" value="' + esc(stkBy()) + '"></label></div>'
      + (list.length ? '<div class="stklist">' + list.map(function (r) {
        return '<div class="stkrow' + (r.sent ? ' sent' : '') + '">'
          + '<button type="button" class="stkchk" data-id="' + esc(r.id) + '" role="checkbox" aria-checked="' + r.sent + '" aria-label="ส่งสติ๊กเกอร์ให้ ' + esc(r.nick || r.name) + ' แล้ว"><span class="bx">' + (r.sent ? '✓' : '') + '</span><span>' + (r.sent ? 'ส่งแล้ว' : 'ติ๊กเมื่อส่ง') + '</span></button>'
          + '<div class="stkinfo"><b>' + esc(r.nick || r.name) + (r.nick && r.name ? ' <em>(' + esc(r.name) + ')</em>' : '') + '</b>'
          + '<div class="stkline"><span class="lid">' + (/^0\d{8,9}$/.test(r.lineId) ? 'เบอร์โทร' : 'LINE ID') + ': <b>' + esc(r.lineId) + '</b></span><button type="button" class="btn btn-sm btn-line" data-cp="' + esc(r.lineId) + '">คัดลอก</button></div>'
          + '<small>' + (r.dept ? esc(r.dept) + ' · ' : '') + 'ลงทะเบียน ' + esc(thDay(r.at, true)) + (r.sent ? ' · <span class="ok">✓ ส่ง ' + esc(thDay(r.sentAt, true)) + (r.sentBy ? ' โดย ' + esc(r.sentBy) : '') + '</span>' : '') + '</small></div>'
          + '<button type="button" class="itbtn del" data-del="' + esc(r.id) + '" title="ลบรายชื่อ" aria-label="ลบ ' + esc(r.nick || r.name) + '">' + icon('trash', 16) + '</button></div>';
      }).join('') + '</div>'
      : '<div class="panel itempty">' + (all.length ? 'ไม่พบรายชื่อในตัวกรองนี้' + (K.f === 'wait' ? ' — ส่งครบทุกคนแล้ว 🎉' : '') : 'ยังไม่มีพนักงานลงทะเบียน — คัดลอกลิงก์ด้านบนส่งในกลุ่ม LINE พนักงาน') + '</div>')
      + (d.sheetUrl ? '<p class="muted" style="font-size:13px;margin-top:10px">ข้อมูลเก็บในชีต <a href="' + esc(d.sheetUrl) + '" target="_blank" rel="noopener">ลงทะเบียนรับสติ๊กเกอร์ LINE (พนักงาน) ↗</a></p>' : '');
    if (keep) window.scrollTo(0, y);
    Array.prototype.forEach.call(document.querySelectorAll('#stkOut [data-f]'), function (b) { b.onclick = function () { K.f = b.getAttribute('data-f'); stkDraw(); }; });
    var qi = $('stkQ'); qi.oninput = function () { K.q = qi.value; var pos = qi.selectionStart; stkDraw(true); var n = $('stkQ'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
    $('stkBy').onchange = function () { try { localStorage.setItem('it_stk_by', this.value.trim()); } catch (e) {} };
    Array.prototype.forEach.call(document.querySelectorAll('#stkOut [data-cp]'), function (b) {
      b.onclick = function () { var v = b.getAttribute('data-cp'); (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { toast('คัดลอก ' + v + ' แล้ว — ไปค้นหาเพื่อนใน LINE (ด้วยไอดี / เบอร์โทร) ได้เลย'); }, function () { toast(v); }); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('#stkOut .stkchk'), function (b) { b.onclick = function () { stkMark(b); }; });
    Array.prototype.forEach.call(document.querySelectorAll('#stkOut [data-del]'), function (b) { b.onclick = function () { stkDel(b.getAttribute('data-del')); }; });
  }
  function stkFind(id) { var r = K.d.rows.filter(function (r) { return r.id === id; })[0]; if (r) r.who = r.nick || r.name; return r; }
  function stkMark(b) {
    var id = b.getAttribute('data-id'), r = stkFind(id); if (!r) return;
    var go = function () {
      var by = ($('stkBy') && $('stkBy').value.trim()) || stkBy();
      try { localStorage.setItem('it_stk_by', by); } catch (e) {}
      b.disabled = true; b.querySelector('.bx').innerHTML = '<span class="spinner dark" style="width:14px;height:14px"></span>';
      call('itStkMark', state.token, id, !r.sent, by).then(function (x) {
        if (!x.ok) throw new Error(x.error);
        r.sent = x.sent; r.sentAt = x.sentAt; r.sentBy = x.sentBy; K.sig = '';
        stkDraw(true); toast(x.sent ? '✓ บันทึกว่าส่งให้ ' + r.who + ' แล้ว' : 'ยกเลิกสถานะส่งแล้วของ ' + r.who);
      }).catch(function (e) { b.disabled = false; toast('บันทึกไม่สำเร็จ: ' + e.message); stkLoad(true); });
    };
    if (!r.sent) return go();
    ask({ title: 'ยกเลิก "ส่งแล้ว"?', text: r.who + ' จะกลับไปอยู่ในรายการ "ยังไม่ส่ง" และวันที่ส่งจะถูกล้าง', ok: 'ยกเลิกสถานะส่งแล้ว', cancel: 'ไม่ยกเลิก' }).then(function (ok) { if (ok) go(); });
  }
  function stkDel(id) {
    var r = stkFind(id); if (!r) return;
    ask({ title: 'ลบรายชื่อนี้?', text: r.who + ' (' + r.lineId + ') จะถูกลบออกจากรายชื่อ ลบแล้วกู้คืนไม่ได้', ok: 'ลบรายชื่อ', cancel: 'ยกเลิก', tone: 'danger' }).then(function (ok) {
      if (!ok) return;
      call('itStkDelete', state.token, id).then(function (x) {
        if (!x.ok) throw new Error(x.error);
        K.d.rows = K.d.rows.filter(function (z) { return z.id !== id; }); K.sig = ''; stkDraw(true); toast('ลบรายชื่อแล้ว');
      }).catch(function (e) { toast('ลบไม่สำเร็จ: ' + e.message); });
    });
  }
  // ---------- ตารางแก้ไข Master Data ----------
  function table(page) {
    var key = TABLES[page][0];
    $('main').innerHTML = '<h3>' + esc(TABLES[page][1]) + '</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลดข้อมูลจาก Master Data Sales…</div>';
    call('itMasterLoad', state.token, key).then(function (r) {
      if (state.page !== page) return;
      if (!r.ok) throw new Error(r.error || 'โหลดไม่สำเร็จ');
      I.cur = { page: page, key: key, d: r, rows: r.rows.map(function (v, i) { return { from: i, v: v.slice() }; }), dirty: false, q: '' };
      draw();
    }).catch(function (e) {
      if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
      $('main').innerHTML = '<h3>' + esc(TABLES[page][1]) + '</h3><div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>เปิดข้อมูลไม่ได้</b><span>' + esc(e.message) + '</span></div></div>';
    });
  }
  function colLetter(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  // ตัวเลขหลักพันขึ้นไปแสดงมี , (ผู้ใช้ขอ 27/11/69) — ค่าที่เก็บ / บันทึกยังเป็นตัวเลขล้วน
  function fmtN(v) { v = String(v == null ? '' : v); var m = v.match(/^(-?)(\d+)(\.\d+)?$/); return m ? m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (m[3] || '') : v; }
  function draw() {
    var c = I.cur, d = c.d, q = c.q.trim().toLowerCase();
    var head = '<tr><th class="itn">#</th>' + d.cols.map(function (col, j) { return '<th>' + esc(col.label) + '<small>' + colLetter(d.col0 + j) + (col.type === 'ro' ? ' · อ่านอย่างเดียว' : '') + '</small></th>'; }).join('') + '<th class="itact"></th></tr>';
    var body = c.rows.map(function (r, i) {
      if (q && !r.v.join(' ').toLowerCase().includes(q)) return '';
      return '<tr data-i="' + i + '"' + (r.from < 0 ? ' class="itnew"' : '') + '><td class="itn">' + (i + 1) + '</td>' + d.cols.map(function (col, j) {
        var v = r.v[j] == null ? '' : String(r.v[j]);
        if (col.type === 'ro') return '<td class="itro" data-l="' + esc(col.label) + '" title="' + esc(v) + '">' + esc(/^=/.test(v) ? 'คำนวณอัตโนมัติ' : fmtN(v)) + '</td>';
        return '<td data-l="' + esc(col.label) + '"><input data-j="' + j + '" title="' + esc(v) + '" value="' + esc(col.type === 'num' ? fmtN(v) : v) + '"' + (col.type === 'num' ? ' inputmode="decimal" class="itnum"' : '') + ' aria-label="' + esc(col.label) + ' แถว ' + (i + 1) + '">'
          + (col.type === 'url' && /^https?:/.test(v) ? '<a class="itopen" href="' + esc(v) + '" target="_blank" rel="noopener" title="เปิดลิงก์">↗</a>' : '') + '</td>';
      }).join('') + '<td class="itact">' + (q ? '' : '<button type="button" class="itbtn" data-up="' + i + '" title="เลื่อนขึ้น" aria-label="เลื่อนขึ้น"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" class="itbtn" data-dn="' + i + '" title="เลื่อนลง" aria-label="เลื่อนลง"' + (i === c.rows.length - 1 ? ' disabled' : '') + '>↓</button>') + '<button type="button" class="itbtn del" data-del="' + i + '" title="ลบแถว" aria-label="ลบแถว">' + icon('trash', 15) + '</button></td></tr>';
    }).join('');
    var y = window.scrollY;
    $('main').innerHTML = '<h3>' + esc(TABLES[c.page][1]) + '</h3>'
      + '<div class="itbar"><input id="itQ" type="search" placeholder="ค้นหาในตาราง…" value="' + esc(c.q) + '"><button class="btn btn-sm" id="itAdd">' + icon('plus', 16) + ' เพิ่มแถว</button>'
      + '<button class="btn btn-sm" id="itReload">↻ โหลดใหม่</button><a class="btn btn-sm" href="' + esc(d.url) + '" target="_blank" rel="noopener">' + icon('sheet', 16) + ' เปิดในชีต</a>'
      + '<span class="itstat">' + c.rows.length + ' แถว · แท็บ "' + esc(d.tab) + '"</span></div>'
      + (c.key === 'sku' ? '<div class="itnote">ใช้เฉพาะคอลัมน์ H–M · คอลัมน์ A–F และตารางขนาดกล่องด้านขวาไม่ถูกแตะ · "สต๊อกคงเหลือ" ระบบ Stock Flow เขียนให้เอง</div>' : '')
      + '<div class="itscroll"><table class="ittab' + (/^(pay|staff|camp|ad|cust)$/.test(c.key) ? ' itleft' : '') + '"><thead>' + head + '</thead><tbody>' + (body || '<tr><td colspan="' + (d.cols.length + 2) + '" class="itempty">' + (q ? 'ไม่พบ "' + esc(c.q.trim()) + '" ในตารางนี้ — ลองคำอื่น หรือล้างช่องค้นหา' : 'ตารางนี้ยังไม่มีข้อมูล — กด <b>เพิ่มแถว</b> เพื่อเริ่มกรอก') + '</td></tr>') + '</tbody></table></div>'
      + '<div class="itsave' + (c.dirty ? ' on' : '') + '"><span>' + (c.dirty ? '● มีการแก้ไขที่ยังไม่บันทึก' : '✓ ข้อมูลตรงกับชีตแล้ว') + '</span><button class="btn btn-primary" id="itSave"' + (c.dirty ? '' : ' disabled') + '>บันทึกลงชีต Master Data</button></div>';
    window.scrollTo(0, y);
    var mark = function () { if (!c.dirty) { c.dirty = true; var b = document.querySelector('.itsave'); if (b) { b.classList.add('on'); b.querySelector('span').textContent = '● มีการแก้ไขที่ยังไม่บันทึก'; $('itSave').disabled = false; } } };
    Array.prototype.forEach.call(document.querySelectorAll('.ittab input[data-j]'), function (el) {
      var isN = el.classList.contains('itnum');
      el.addEventListener('input', function () { var i = +el.closest('tr').getAttribute('data-i'); c.rows[i].v[+el.getAttribute('data-j')] = isN ? el.value.replace(/,/g, '').trim() : el.value; el.classList.remove('itbad'); el.title = el.value; mark(); });
      if (isN) { el.addEventListener('blur', function () { el.value = fmtN(el.value.replace(/,/g, '').trim()); }); }
    });
    $('itQ').addEventListener('input', function () { c.q = $('itQ').value; clearTimeout(I.qt); I.qt = setTimeout(function () { draw(); var e = $('itQ'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); }, 250); });
    $('itAdd').addEventListener('click', function () { c.q = ''; c.rows.push({ from: -1, v: d.cols.map(function () { return ''; }) }); c.dirty = true; draw(); var ins = document.querySelectorAll('.ittab tbody tr:last-child input'); if (ins[0]) { ins[0].focus(); ins[0].scrollIntoView({ block: 'center' }); } });
    $('itReload').addEventListener('click', function () {
      var go = function () { I.cur = null; table(c.page); };
      if (!c.dirty) return go();
      ask({ title: 'โหลดใหม่?', text: 'การแก้ไขที่ยังไม่บันทึกจะหายไป', ok: 'โหลดใหม่', tone: 'danger' }).then(function (ok) { if (ok) go(); });
    });
    on('[data-up]', function (i) { if (i > 0) { var t = c.rows[i]; c.rows[i] = c.rows[i - 1]; c.rows[i - 1] = t; c.dirty = true; draw(); } });
    on('[data-dn]', function (i) { if (i < c.rows.length - 1) { var t = c.rows[i]; c.rows[i] = c.rows[i + 1]; c.rows[i + 1] = t; c.dirty = true; draw(); } });
    on('[data-del]', function (i) {
      var name = c.rows[i].v.filter(function (x, j) { return d.cols[j].type !== 'ro' && String(x || '').trim(); }).slice(0, 2).join(' · ') || 'แถวว่าง';
      ask({ title: 'ลบแถวนี้?', text: name + '\nจะหายจากชีตเมื่อกด "บันทึก"', ok: 'ลบแถว', tone: 'danger' }).then(function (ok) { if (ok) { c.rows.splice(i, 1); c.dirty = true; draw(); } });
    });
    $('itSave').addEventListener('click', save);
  }
  function on(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), function (b) { b.addEventListener('click', function () { fn(+b.getAttribute(sel.slice(1, -1))); }); }); }
  function save() {
    var c = I.cur, d = c.d, btn = $('itSave'), bad = [];
    c.rows.forEach(function (r, i) { d.cols.forEach(function (col, j) { var x = String(r.v[j] == null ? '' : r.v[j]).replace(/,/g, '').trim(); if (col.type === 'num' && x && !/^=/.test(x) && !isFinite(Number(x))) bad.push({ i: i, j: j, t: 'แถว ' + (i + 1) + ' · ' + col.label + ' = "' + r.v[j] + '"' }); }); });
    if (bad.length) {
      if (c.q) { c.q = ''; draw(); }
      bad.forEach(function (b) { var el = document.querySelector('.ittab tr[data-i="' + b.i + '"] input[data-j="' + b.j + '"]'); if (el) el.classList.add('itbad'); });
      var f = document.querySelector('.ittab input.itbad'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
      return ask({ title: 'ช่องตัวเลขมีตัวอักษรปนอยู่', text: bad.slice(0, 5).map(function (b) { return b.t; }).join('\n') + (bad.length > 5 ? '\nและอีก ' + (bad.length - 5) + ' ช่อง' : '') + '\nแก้ช่องที่ขอบสีแดงให้เป็นตัวเลขก่อนบันทึก', ok: 'ไปแก้', cancel: 'ปิด', tone: 'warn' });
    }
    btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    var rows = c.rows.map(function (r) { return { from: r.from, v: r.v.filter(function (x, j) { return d.cols[j].type !== 'ro'; }) }; });
    call('itMasterSave', state.token, c.key, rows, d.sig).then(function (r) {
      if (!r.ok) {
        btn.disabled = false; btn.textContent = 'บันทึกลงชีต Master Data';
        if (r.conflict) return ask({ title: 'มีคนแก้ตารางนี้ไปก่อน', text: r.error + '\nถ้าโหลดใหม่ สิ่งที่คุณแก้ในหน้านี้จะหายไป (จดไว้ก่อนได้)', ok: 'โหลดข้อมูลล่าสุด', cancel: 'ยังไม่โหลด', tone: 'warn' }).then(function (ok) { if (ok) { I.cur = null; table(c.page); } });
        return ask({ title: 'บันทึกไม่ได้', text: (r.error || 'เกิดข้อผิดพลาด') + '\nข้อมูลที่แก้ยังอยู่ในหน้านี้ ลองกดบันทึกอีกครั้ง', ok: 'ตกลง', cancel: 'ปิด', tone: 'warn' });
      }
      d.rows = r.rows; d.sig = r.sig;
      I.cur = { page: c.page, key: c.key, d: d, rows: r.rows.map(function (v, i) { return { from: i, v: v.slice() }; }), dirty: false, q: c.q };
      draw(); toast('บันทึกลงชีตแล้ว ' + r.saved + ' แถว — ระบบอื่นจะเห็นข้อมูลใหม่ภายในไม่กี่นาที');
    }).catch(function (e) { btn.disabled = false; btn.textContent = 'บันทึกลงชีต Master Data'; onServerError(e); });
  }
  window.addEventListener('beforeunload', function (e) { if (dirtyGuard()) { e.preventDefault(); e.returnValue = ''; } });
  var css = document.createElement('style');
  css.textContent = '.main:has(#itWrap){padding:12px 14px}.itbox{position:relative;background:#fff;border-radius:14px;overflow:hidden;box-shadow:var(--shadow);height:calc(100vh - 100px);min-height:560px}.itbox iframe{display:block;width:100%;height:100%;border:0}'
    + '.itbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}.itbar input[type=search]{flex:1 1 220px;min-width:0;padding:9px 12px;border:1px solid var(--line);border-radius:10px;font:inherit}.itstat{color:#64748b;font-size:13px;margin-left:auto}'
    + '.itnote{background:#e6f6f7;border-left:4px solid #1A7F88;border-radius:8px;padding:8px 12px;font-size:13px;color:#1A7F88;margin-bottom:10px}'
    + '.itscroll{overflow:auto;max-height:calc(100vh - 250px);background:#fff;border-radius:12px;box-shadow:var(--shadow)}'
    + '.ittab{border-collapse:separate;border-spacing:0;width:100%;font-size:14px}.ittab th{position:sticky;top:0;z-index:1;background:linear-gradient(180deg,#a9dfe2,#87CCD0);color:#0B4F55;box-shadow:0 2px 10px rgba(135,204,208,.8);text-align:left;padding:8px 8px;font-weight:700;white-space:nowrap}.ittab th small{display:block;font-weight:400;opacity:.75;font-size:11px}'
    + '.ittab td{border-bottom:1px solid #eef2f7;padding:4px 6px;vertical-align:middle;position:relative}.ittab tr.itnew td{background:#f0fdf4}.ittab input{width:100%;min-width:120px;padding:7px 8px;border:1px solid transparent;border-radius:8px;font:inherit;background:transparent}.ittab input:hover{border-color:#e2e8f0}.ittab input:focus{outline:none;border-color:#1A7F88;background:#fff;box-shadow:0 0 0 3px rgba(26,127,136,.18)}.ittab input.itnum{min-width:80px;text-align:right}'
    + '.itn{width:36px;color:#94a3b8;text-align:right;font-size:12px}.itro{color:#64748b;background:#f8fafc;font-size:13px;max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.itopen{position:absolute;right:10px;top:50%;transform:translateY(-50%);text-decoration:none;color:#1A7F88;font-weight:700}'
    + '.itact{white-space:nowrap;width:1%}.itbtn{border:1px solid #e2e8f0;background:#fff;border-radius:8px;width:30px;height:30px;margin-left:3px;cursor:pointer;color:#475569;display:inline-grid;place-items:center}.itbtn:hover{border-color:#1A7F88;color:#1A7F88}.itbtn.del:hover{border-color:#dc2626;color:#dc2626}.itempty{text-align:center;color:#94a3b8;padding:24px}'
    + '.itsave{position:sticky;bottom:0;display:flex;align-items:center;gap:12px;justify-content:space-between;background:#fff;border-radius:12px;padding:10px 14px;margin-top:10px;box-shadow:0 -2px 12px rgba(15,23,42,.08);color:#16a34a;font-weight:600}.itsave.on{color:#b45309;background:#fffbeb}.itsave .btn{flex:none;min-width:240px}.ittab td:nth-child(2) input{min-width:260px}.ittab td.itact,.ittab th.itact{position:sticky;right:0;background:#fff;box-shadow:-6px 0 8px -6px rgba(15,23,42,.18)}.ittab th.itact{background:linear-gradient(180deg,#a9dfe2,#87CCD0);z-index:2}.itbtn:disabled{opacity:.35;cursor:default}.ittab input.itbad{border-color:#dc2626;background:#fef2f2}.itempty{font-size:14px;color:#64748b}.ittab td:has(.itopen) input{padding-right:26px}'
    + '.ittab th,.ittab td,.ittab input,.ittab input.itnum,.itn,.itro{text-align:center}.ittab td:has(.itopen) input{padding-left:26px}'
    + '.itleft th,.itleft td,.itleft input{text-align:left}.itleft .itn{text-align:right}'   // Payment / Sales Name / Campaign / AD / Customer ชิดซ้ายเหมือนเดิม   // จัดกึ่งกลางทุกตาราง (ผู้ใช้ขอ 27/11/69)
    + '.stklink{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.stkqr{width:132px;height:132px;flex:none;display:grid;place-items:center;background:#fff}.stkqr img,.stkqr canvas{max-width:100%;height:auto}.stkl{flex:1;min-width:240px;display:flex;flex-direction:column;gap:8px}.stkl input{width:100%;min-height:44px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;background:#f8fafc}'
    + '.stkbtns{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.stkbtns .btn{width:auto;flex:none;min-height:40px}.stkopen{display:inline-flex;gap:8px;align-items:center;min-height:40px;font-size:14px;margin-left:auto;cursor:pointer}.stkopen input{width:20px;height:20px;accent-color:#1A7F88}'
    + '.stkbar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:12px 0}.stkbar .pchips{margin:0}.stkbar input[type=search]{flex:1;min-width:200px;min-height:44px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:15px}.stkby{display:inline-flex;gap:6px;align-items:center;font-size:14px;color:#475569}.stkby input{width:120px;min-height:44px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:15px}'
    + '.stklist{display:grid;gap:10px}@media (min-width:1000px){.stklist{grid-template-columns:1fr 1fr}}'
    + '.stkrow{display:flex;gap:12px;align-items:center;background:#fff;border-radius:12px;box-shadow:var(--shadow);padding:10px 12px;border-left:5px solid #ea580c}.stkrow.sent{border-left-color:#16a34a;background:#f6fef9}'
    + '.stkchk{flex:none;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:68px;min-height:56px;border:0;background:none;cursor:pointer;font-size:12px;color:#9a3412;font-weight:600}.stkchk .bx{width:30px;height:30px;border:2px solid #ea580c;border-radius:8px;display:grid;place-items:center;font-size:18px;font-weight:800;background:#fff}.stkrow.sent .stkchk{color:#166534}.stkrow.sent .stkchk .bx{background:#16a34a;border-color:#16a34a;color:#fff}'
    + '.stkinfo{flex:1;min-width:0}.stkinfo>b{display:block;font-size:16px;overflow-wrap:anywhere}.stkinfo em{font-style:normal;color:#64748b;font-weight:500}.stkline{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:2px 0}.stkline .lid{font-size:14px;color:#334155}.stkline .lid b{color:#1A7F88;font-size:15px}.stkinfo small{display:block;color:#64748b;font-size:13px}.stkinfo .ok{color:#166534;font-weight:600}.stkrow .itbtn.del{width:40px;height:40px;flex:none}'
    + '@media (max-width:700px){.stkopen{margin-left:0}.stkby{width:100%}.stkby input{flex:1}.stkqr{width:110px;height:110px}}'
    + '@media (max-width:700px){.itstat{margin-left:0;width:100%}.itsave{flex-direction:column;align-items:stretch}.itsave .btn{min-width:0;min-height:46px}'
    // มือถือ: แต่ละแถวเป็นการ์ด หัวข้ออยู่ซ้าย ช่องกรอกเต็มความกว้าง (เดิมเลื่อนตารางข้างและชื่อสินค้าถูกตัด) · UX 29/11/69
    + '.itscroll{max-height:none;overflow:visible;background:none;box-shadow:none}.ittab,.ittab tbody{display:block}.ittab thead{display:none}'
    + '.ittab tr{display:block;background:#fff;border-radius:12px;box-shadow:var(--shadow);margin-bottom:10px;padding:8px 10px;position:relative}.ittab tr.itnew{box-shadow:0 0 0 2px #16a34a}'
    + '.ittab td{display:grid;grid-template-columns:84px 1fr;align-items:center;gap:8px;border:0;padding:3px 0;text-align:left!important}.ittab td::before{content:attr(data-l);font-size:13px;color:#475569;font-weight:600;overflow-wrap:anywhere}'
    + '.ittab td.itn{display:block;width:auto;text-align:left!important;font-weight:700;color:#1A7F88;font-size:13px}.ittab td.itn::before{content:"แถว "}.ittab td.itro{max-width:none;background:none;white-space:normal}'
    + '.ittab input,.ittab td:nth-child(2) input,.ittab input.itnum{min-width:0;min-height:44px;border-color:#e2e8f0;background:#fff;text-align:left!important;font-size:15px}'
    + '.ittab td:nth-child(2){grid-template-columns:1fr;gap:4px}.ittab td.itact{display:flex;justify-content:flex-end;gap:8px;padding-top:6px;width:auto;position:static;box-shadow:none}.ittab td.itact::before{content:none}.itbtn{width:44px;height:44px;margin:0}.itempty{display:block!important;padding:20px 8px}.itempty::before{content:none!important}}';
  document.head.appendChild(css);
})();
