// ===== ดึงใบสั่งซื้อ (PO) จาก PEAK → หน้า "เอกสาร PO" ฝ่ายจัดซื้อ (window.PURPEAK) =====
// ผู้ใช้ขอ 7/12/69: เขียนรอไว้ก่อน ใส่รหัสเชื่อมต่อทีหลัง · backend = departments PurPeak.gs
// รหัส (ConnectId / ConnectKey / User Token) ใส่ในหน้าต่าง "ตั้งค่าเชื่อมต่อ PEAK" · ระบบเก็บไว้หลังบ้าน ไม่ส่งกลับมาที่หน้าเว็บ
(function () {
  if (window.ICONS) Object.assign(ICONS, {
    peakdl: '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 7.9"/><path d="M12 12v8m-3-3 3 3 3-3"/>'
  });
  var K = window.PURPEAK = {}, S = { page: 1, sel: {}, ven: {}, list: [], from: '', to: '' };
  function pad(n) { return ('0' + n).slice(-2); }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function P() { return window.PUR; }
  function I() { return window.PURPO.imp; }
  function money(v) { return Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function th(iso) { return iso ? window.thDay(iso) : '-'; }
  function css() {
    if (document.getElementById('pkCss')) return;
    var st = document.createElement('style'); st.id = 'pkCss';
    st.textContent = '.pk-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:10px}'
      + '.pk-bar .pk-sum{font-size:14px;color:#475569}'
      + '.pk-list{display:flex;flex-direction:column;gap:8px}'
      + '.pk-c{display:grid;grid-template-columns:28px 1fr auto;gap:10px;align-items:start;border:1px solid #e2e8f0;border-radius:14px;padding:12px;background:#fff}'
      + '.pk-c.on{border-color:var(--c);box-shadow:0 0 0 2px color-mix(in srgb,var(--c) 25%,transparent);background:color-mix(in srgb,var(--c) 5%,#fff)}'
      + '.pk-c.off{opacity:.6}'
      + '.pk-c input[type=checkbox]{width:22px;height:22px;margin:2px 0 0;accent-color:var(--c)}'
      + '.pk-c b{font-size:15px}.pk-c small{display:block;color:#475569;font-size:13px;line-height:1.5}'
      + '.pk-c .pk-r{text-align:right;white-space:nowrap}.pk-c .pk-r b{display:block}'
      + '.pk-tag{display:inline-block;font-size:12px;font-weight:600;border-radius:99px;padding:2px 9px;margin:4px 4px 0 0}'
      + '.pk-tag.ok{background:#dcfce7;color:#166534}.pk-tag.wait{background:#fef3c7;color:#92400e}.pk-tag.bad{background:#fee2e2;color:#991b1b}.pk-tag.info{background:#e0e7ff;color:#3730a3}'
      + '.pk-ven{margin-top:6px}.pk-ven label{font-size:13px;font-weight:600;color:#b45309}.pk-ven input{width:100%;min-height:40px;font-size:16px;border:2px solid #f59e0b;border-radius:8px;padding:6px 10px}'
      + '.pk-pg{display:flex;gap:8px;align-items:center;justify-content:center;margin-top:12px}'
      + '.pk-prog{margin-top:10px;font-size:14px;font-weight:600;color:var(--c)}'
      + '.pk-f{display:grid;gap:12px}.pk-f label{font-weight:600;font-size:14px;display:flex;justify-content:space-between;gap:8px}'
      + '.pk-f input{width:100%;min-height:44px;font-size:16px;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px}'
      + '.pk-st{font-size:12px;font-weight:600;border-radius:99px;padding:1px 8px}.pk-st.y{background:#dcfce7;color:#166534}.pk-st.n{background:#f1f5f9;color:#64748b}'
      + '.pk-steps{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px 14px;font-size:14px;line-height:1.7}.pk-steps ol{margin:4px 0 0 18px;padding:0}'
      + '.pk-btns{display:flex;gap:8px;flex-wrap:wrap}'
      + '@media(max-width:560px){.pk-c{grid-template-columns:26px 1fr}.pk-c .pk-r{grid-column:2;text-align:left}}';
    document.head.appendChild(st);
  }
  function stTag(p) {
    if (p.isVoid) return '<span class="pk-tag bad">✕ ยกเลิกใน PEAK</span>';
    var s = String(p.status || ''), low = s.toLowerCase();
    var tag = /approv|อนุมัติ/.test(low) ? '<span class="pk-tag ok">✓ อนุมัติแล้ว</span>' : /draft|ร่าง/.test(low) ? '<span class="pk-tag wait">⏳ ร่าง</span>' : /wait|pending|รอ/.test(low) ? '<span class="pk-tag wait">⏳ รออนุมัติ</span>' : s ? '<span class="pk-tag info">' + esc(s) + '</span>' : '';
    return tag + (p.inSystem ? '<span class="pk-tag info">มีในระบบแล้ว · นำเข้าซ้ำ = อัปเดตใบเดิม</span>' : '');
  }
  function okDefault(p) { return !p.isVoid && !p.inSystem && !/draft|ร่าง/i.test(p.status || ''); }
  function kf(p) { return p.id || p.code; }   // รายการแบบย่อจาก PEAK อาจไม่มี id → ใช้เลขที่แทน
  function venOf(p) { return S.ven[kf(p)] != null ? S.ven[kf(p)] : (p.vendorKnown || p.vendorName || ''); }

  // ---------- เปิดหน้าต่าง: ยังไม่ตั้งรหัส → หน้าตั้งค่า ----------
  K.open = function () {
    css();
    openModal({ wide: true, sticky: true, color: state.dept.color, icon: 'doc', title: 'ดึง PO จาก PEAK', noOk: true, cancel: 'ปิด',
      body: '<div class="panel"><span class="spinner dark"></span> กำลังตรวจการเชื่อมต่อ PEAK…</div>' });
    call('purPeakInfo', state.token).then(function (i) {
      if (!i.ok) throw new Error(i.error);
      if (!i.ready) return settings(i, true);
      S.sel = {}; S.ven = {}; S.page = 1; list();
    }).catch(fail);
  };
  function fail(e) {
    if (String(e && e.message || e).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
    if ($('mBody')) $('mBody').innerHTML = '<div class="pas-hint warn">' + esc(e && e.message || e) + '</div>';
  }

  // ---------- รายการ PO ใน PEAK ----------
  function list(page) {
    if (page != null) S.page = page;
    if (!S.from || !S.to) { var d = new Date(); S.to = isoOf(d); d.setDate(d.getDate() - 90); S.from = isoOf(d); }   // ค่าเริ่มต้น: 3 เดือนล่าสุด
    $('mTitle').textContent = 'ดึง PO จาก PEAK';
    $('mBody').innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังดึงรายการใบสั่งซื้อจาก PEAK…<br><small class="muted">ครั้งแรกอาจใช้เวลาสักครู่</small></div>';
    $('mOk').classList.add('hidden');
    call('purPeakList', state.token, { from: S.from, to: S.to, page: S.page }).then(function (r) {
      if (!r.ok) return listErr(r.error);
      S.list = r.list; S.page = r.page; S.pages = r.pages; S.total = r.total; S.from = r.from || S.from; S.to = r.to || S.to;
      r.list.forEach(function (p) { if (S.sel[kf(p)] == null) S.sel[kf(p)] = okDefault(p); });
      draw(r);
    }).catch(fail);
  }
  function listErr(msg) {
    $('mBody').innerHTML = '<div class="pas-hint warn">' + esc(msg) + '</div><div class="pk-btns" style="margin-top:12px"><button type="button" class="btn btn-primary" id="pkRetry">ลองใหม่</button><button type="button" class="btn btn-line" id="pkSet">ตั้งค่าเชื่อมต่อ PEAK</button></div>';
    $('pkRetry').addEventListener('click', function () { list(); });
    $('pkSet').addEventListener('click', function () { openSettings(); });
  }
  function picked() { return S.list.filter(function (p) { return S.sel[kf(p)] && !p.isVoid; }); }
  function draw(r) {
    var vl = (P().data.vendors || []).map(function (v) { return '<option value="' + esc(v.name) + '">'; }).join('');
    var card = function (p) {
      var on = !!S.sel[kf(p)] && !p.isVoid, names = p.items.slice(0, 3).map(function (x) { return esc(x.name); }).join(', ') + (p.items.length > 3 ? ' และอีก ' + (p.items.length - 3) + ' รายการ' : '');
      var vn = venOf(p), needVen = on && !p.vendorKnown && !p.vendorName;
      return '<div class="pk-c' + (on ? ' on' : '') + (p.isVoid ? ' off' : '') + '"><input type="checkbox" data-pk="' + esc(kf(p)) + '"' + (on ? ' checked' : '') + (p.isVoid ? ' disabled' : '') + ' aria-label="เลือก ' + esc(p.code) + '">'
        + '<div><b>' + esc(p.code) + ' · ' + esc(vn || ('ผู้ติดต่อ ' + (p.contactCode || '-'))) + '</b>'
        + '<small>วันที่ออก ' + th(p.issuedDate) + (p.dueDate && p.dueDate !== p.issuedDate ? ' · ครบกำหนด ' + th(p.dueDate) : '') + (p.items.length ? '<br>' + p.items.length + ' รายการ: ' + names : '') + (p.reference ? '<br>อ้างอิง ' + esc(p.reference) : '') + '</small>'
        + '<div>' + stTag(p) + (p.hasPdf ? '' : '<span class="pk-tag wait">ไม่มีไฟล์ PDF</span>') + '</div>'
        + (needVen || (on && S.ven[kf(p)] != null) ? '<div class="pk-ven"><label for="pkV_' + esc(kf(p)) + '">ชื่อผู้ขาย * (PEAK ไม่ได้ส่งชื่อมา — พิมพ์ หรือเลือกจากรายชื่อ)</label><input id="pkV_' + esc(kf(p)) + '" data-pv="' + esc(kf(p)) + '" list="pkVL" value="' + esc(S.ven[kf(p)] || '') + '" placeholder="ชื่อผู้ขาย"></div>' : '')
        + '</div><div class="pk-r"><b>' + money(p.net) + ' บาท</b><small>รวม VAT' + (p.preTax ? ' · ก่อน VAT ' + money(p.preTax) : '') + '</small></div></div>';
    };
    var n = picked().length;
    $('mBody').innerHTML = '<datalist id="pkVL">' + vl + '</datalist>'
      + '<div class="pform" style="margin-bottom:8px"><div class="pf"><label for="pkFrom">ใบสั่งซื้อตั้งแต่วันที่</label><input id="pkFrom" type="date" value="' + esc(S.from) + '"></div><div class="pf"><label for="pkTo">ถึงวันที่</label><input id="pkTo" type="date" value="' + esc(S.to) + '"></div></div>'
      + '<div class="pk-bar"><span class="pk-sum">พบ ' + (r.total || S.list.length).toLocaleString('th-TH') + ' ใบ' + (S.pages > 1 ? ' · หน้านี้ ' + S.list.length + ' ใบ' : '') + ' · เลือกไว้ <b id="pkN">' + n + '</b> ใบ</span>'
      + '<span class="pk-btns"><button type="button" class="btn btn-sm btn-line" id="pkAll">เลือกใบที่ยังไม่มีในระบบ</button><button type="button" class="btn btn-sm btn-line" id="pkNone">ล้างที่เลือก</button><button type="button" class="link-btn" id="pkSet">ตั้งค่าเชื่อมต่อ PEAK</button></span></div>'
      + (r.contactErr ? '<div class="pas-hint warn">ดึงชื่อผู้ขายบางรายจาก PEAK ไม่ได้ (' + esc(r.contactErr) + ') — พิมพ์ชื่อผู้ขายในใบที่เลือก</div>' : '')
      + '<div class="pk-list">' + (S.list.map(card).join('') || '<div class="panel muted">ไม่มีใบสั่งซื้อใน PEAK ช่วง ' + th(S.from) + ' – ' + th(S.to) + ' — ลองเปลี่ยนช่วงวันที่ด้านบน</div>') + '</div>'
      + (S.pages > 1 ? '<div class="pk-pg"><button type="button" class="btn btn-sm btn-line" id="pkPrev"' + (S.page <= 1 ? ' disabled' : '') + '>‹ หน้าก่อน</button><span>หน้า ' + S.page + ' / ' + S.pages + '</span><button type="button" class="btn btn-sm btn-line" id="pkNext"' + (S.page >= S.pages ? ' disabled' : '') + '>หน้าถัดไป ›</button></div>' : '')
      + '<div class="pk-prog" id="pkProg" aria-live="polite"></div>';
    var ok = $('mOk'); ok.classList.toggle('hidden', false); ok.textContent = n ? 'นำเข้า ' + n + ' ใบ' : 'เลือกใบที่ต้องการนำเข้า';
    modalCfg.check = function () {
      var p = picked();
      if (!p.length) return 'เลือกใบสั่งซื้ออย่างน้อย 1 ใบ';
      var miss = p.filter(function (x) { return !String(venOf(x)).trim(); });
      if (miss.length) { var el = $('pkV_' + kf(miss[0])); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } return 'ใส่ชื่อผู้ขายของ ' + miss.map(function (x) { return x.code; }).join(', '); }
      return '';
    };
    modalCfg.submit = importAll;
    var box = $('mBody');
    box.addEventListener('change', function (e) {
      var c = e.target.closest('[data-pk]'); if (!c) return;
      S.sel[c.getAttribute('data-pk')] = c.checked; draw(r);
    });
    box.addEventListener('input', function (e) { var v = e.target.closest('[data-pv]'); if (v) S.ven[v.getAttribute('data-pv')] = v.value; });
    $('pkAll').addEventListener('click', function () { S.list.forEach(function (p) { S.sel[kf(p)] = okDefault(p); }); draw(r); });
    $('pkNone').addEventListener('click', function () { S.list.forEach(function (p) { S.sel[kf(p)] = false; }); draw(r); });
    $('pkSet').addEventListener('click', function () { openSettings(); });
    var re = function () { var f = $('pkFrom').value, t = $('pkTo').value; if (!f || !t) return; if (f > t) return toast('วันที่เริ่มต้องไม่หลังวันที่สิ้นสุด'); S.from = f; S.to = t; S.sel = {}; list(1); };
    $('pkFrom').addEventListener('change', re); $('pkTo').addEventListener('change', re);
    if ($('pkPrev')) $('pkPrev').addEventListener('click', function () { list(S.page - 1); });
    if ($('pkNext')) $('pkNext').addEventListener('click', function () { list(S.page + 1); });
  }
  // นำเข้าทีละใบ: ไฟล์ PDF จาก PEAK → บันทึกใบ PO + ผู้ขาย + แนบไฟล์ (วิธีเดียวกับอัปโหลดไฟล์เอง)
  function importAll() {
    var list = picked(), done = [], noPdf = [], errs = [];
    var prog = function (t) { if ($('pkProg')) $('pkProg').textContent = t; };
    return list.reduce(function (pr, p, k) {
      return pr.then(function () {
        prog('กำลังนำเข้า ' + p.code + ' (' + (k + 1) + ' / ' + list.length + ')…');
        return detail(p, prog, k, list.length).then(function (full) {
          if (!full.ok) { errs.push(p.code + ': ' + full.error); return; }
          var src = p; p = Object.assign({}, p, full.po, { vendorName: p.vendorName || full.po.vendorName, vendorTax: p.vendorTax || full.po.vendorTax, vendorAddr: p.vendorAddr || full.po.vendorAddr, id: src.id || full.po.id });
          if (!p.items.length) { errs.push(p.code + ': ใบนี้ไม่มีรายการสินค้าใน PEAK'); return; }
          return (p.hasPdf || src.hasPdf ? call('purPeakPdf', state.token, src.id || full.po.id || p.code) : Promise.resolve({ ok: false })).then(function (f) {
          var bytes = f && f.ok ? I().b64ToBytes(f.b64) : null;
          if (!bytes) noPdf.push(p.code);
          var name = String(venOf(src)).trim() || String(p.vendorName || '').trim();
          var po = { docNo: p.code, date: p.issuedDate, vendor: name, vendorTax: p.vendorTax || '', vendorAddr: p.vendorAddr || '',
            payDue: p.dueDate && p.dueDate > p.issuedDate ? p.dueDate : '', items: p.items.map(function (x) { return { name: x.name, code: x.code, qty: x.qty, price: x.price }; }),
            note: 'ดึงจาก PEAK' + (p.reference ? ' · อ้างอิง ' + p.reference : '') + (bytes || !f || !f.link ? '' : ' · ไฟล์ใน PEAK: ' + f.link) };
          var vn = p.vendorKnown ? (P().data.vendors || []).filter(function (v) { return v.id === p.vendorId; })[0] : null;
          vn = vn || I().findVendor(po);
          var old = (P().data.docs || []).filter(function (d) { return d.docNo === p.code; })[0] || null;
          var pd = I().payDueOf(po, vn, old);
          return I().saveImport({ name: p.code.replace(/[\\\/:*?"<>|]/g, '_') + '.pdf' }, bytes, po, vn, old, false, pd.date, pd.credit != null ? pd.credit : '', true).then(function (err) {
            if (err) { errs.push(p.code + ': ' + err); return; }
            done.push(p.code); S.sel[kf(src)] = false;
            if (po._vendorId && (p.contactCode || p.contactId)) return call('purPeakSetVendor', state.token, p.contactCode || p.contactId, po._vendorId).catch(function () {});
          });
          });
        });
      });
    }, Promise.resolve()).then(function () {
      prog('');
      var msg = done.length ? 'นำเข้าแล้ว ' + done.length + ' ใบ' : '';
      if (errs.length) return (msg ? msg + ' · ' : '') + 'ไม่สำเร็จ ' + errs.length + ' ใบ: ' + errs.join(' · ');
      closeModal(); toast(msg + (noPdf.length ? ' · ไม่มีไฟล์ PDF: ' + noPdf.join(', ') : ''));
      if (state.page === 'p_poa' || state.page === 'p_doc') window.PURPO.page();
      return null;
    });
  }

  // รายละเอียดใบ (รายการสินค้า) · PEAK ให้เรียกได้ 10 ครั้ง/นาที → ถ้าเต็ม รอ 65 วินาทีแล้วลองใหม่ (สูงสุด 3 ครั้ง)
  function detail(p, prog, k, n, round) {
    round = round || 0;
    return call('purPeakGet', state.token, p.code, p.id || '').then(function (r) {
      if (r.ok || !r.busy || round >= 3) return r;
      var left = 65, tick = function () {
        prog('PEAK ให้ดึงข้อมูลได้ 10 ครั้งต่อนาที — รออีก ' + left + ' วินาที แล้วจะทำต่อเอง (' + (k + 1) + ' / ' + n + ') · ไม่ต้องกดซ้ำ');
        if (left-- > 0) return wait(1000).then(tick);
        return detail(p, prog, k, n, round + 1);
      };
      return tick();
    });
  }

  // ---------- ตั้งค่าเชื่อมต่อ ----------
  function openSettings() {
    $('mBody').innerHTML = '<div class="panel"><span class="spinner dark"></span> กำลังโหลด…</div>';
    call('purPeakInfo', state.token).then(function (i) { if (!i.ok) throw new Error(i.error); settings(i, false); }).catch(fail);
  }
  function settings(i, first) {
    $('mTitle').textContent = 'ตั้งค่าเชื่อมต่อ PEAK';
    var st = function (b) { return '<span class="pk-st ' + (b ? 'y">✓ ใส่แล้ว' : 'n">ยังไม่ใส่') + '</span>'; };
    var fld = function (id, label, has, need) {
      return '<div><label for="' + id + '"><span>' + label + (need ? ' *' : '') + '</span>' + st(has) + '</label><input id="' + id + '" type="password" autocomplete="off" spellcheck="false" placeholder="' + (has ? 'เว้นว่าง = ใช้ค่าเดิม' : 'วางรหัสที่ได้จาก PEAK') + '"></div>';
    };
    $('mBody').innerHTML = (first ? '<div class="pas-hint">ยังไม่ได้เชื่อมต่อ PEAK — ใส่รหัส 3 ช่องด้านล่างก่อน แล้วระบบจะดึงใบสั่งซื้อให้</div>' : '')
      + '<div class="pk-steps"><b>หารหัสได้ที่ไหน</b><ol><li><b>ConnectId</b> และ <b>ConnectKey</b> — ได้จาก PEAK ตอนสมัครเชื่อมต่อ API</li><li><b>User Token</b> — ผู้ดูแลบัญชี PEAK เข้า PEAK → ตั้งค่า → เชื่อมต่อแอปพลิเคชันภายนอก → ใส่ ApplicationCode แล้วกดยินยอม จะได้ User Token</li></ol></div>'
      + '<div class="pk-f" style="margin-top:12px">' + fld('pkCid', 'ConnectId', i.set.connectId, 1) + fld('pkKey', 'ConnectKey', i.set.connectKey, 1) + fld('pkUt', 'User Token', i.set.userToken, 1) + fld('pkApp', 'ApplicationCode (ไม่บังคับ — เก็บไว้กันลืม)', i.set.appCode) + '</div>'
      + '<small class="muted" style="display:block;margin-top:8px">🔒 รหัสเก็บไว้ในระบบหลังบ้าน หน้าเว็บจะไม่แสดงรหัสกลับมาอีก' + (i.savedAt ? ' · บันทึกล่าสุด ' + window.thDay(i.savedAt, true) : '') + '</small>'
      + '<div class="pk-btns" style="margin-top:14px"><button type="button" class="btn btn-line" id="pkTest"' + (i.ready ? '' : ' disabled') + '>ทดสอบการเชื่อมต่อ</button>' + (i.ready ? '<button type="button" class="btn btn-line" id="pkGo">ไปหน้ารายการ PO</button>' : '')
      + (i.set.connectId || i.set.connectKey || i.set.userToken ? '<button type="button" class="link-btn danger" id="pkClr">ลบรหัสทั้งหมด</button>' : '') + '</div>'
      + '<div id="pkRes" aria-live="polite" style="margin-top:10px"></div>';
    var ok = $('mOk'); ok.classList.remove('hidden'); ok.textContent = 'บันทึกรหัส';
    modalCfg.check = function () {
      var any = ['pkCid', 'pkKey', 'pkUt', 'pkApp'].some(function (k) { return $(k).value.trim(); });
      return any ? '' : 'วางรหัสอย่างน้อย 1 ช่องก่อนบันทึก';
    };
    modalCfg.submit = function () {
      return call('purPeakSave', state.token, { connectId: $('pkCid').value, connectKey: $('pkKey').value, userToken: $('pkUt').value, appCode: $('pkApp').value }).then(function (r) {
        if (!r.ok) return r.error;
        toast('บันทึกรหัส ' + r.changed.join(', ') + ' แล้ว');
        return call('purPeakInfo', state.token).then(function (i2) { settings(i2, false); if (i2.ready) test(); return null; });
      });
    };
    if ($('pkTest')) $('pkTest').addEventListener('click', test);
    if ($('pkGo')) $('pkGo').addEventListener('click', function () { list(); });
    if ($('pkClr')) $('pkClr').addEventListener('click', function () {
      ask({ title: 'ลบรหัสเชื่อมต่อ PEAK ทั้งหมด?', text: 'ระบบจะดึง PO จาก PEAK ไม่ได้จนกว่าจะใส่รหัสใหม่ · ใบ PO ที่นำเข้าแล้วไม่หาย', ok: 'ลบรหัส', tone: 'danger' }).then(function (y) {
        if (!y) return;
        call('purPeakSave', state.token, { clear: true }).then(function (r) { if (!r.ok) return toast(r.error); toast('ลบรหัสแล้ว'); openSettings(); }).catch(fail);
      });
    });
  }
  function test() {
    var b = $('pkTest'), res = $('pkRes'); if (!res) return;
    if (b) { b.disabled = true; b.innerHTML = '<span class="spinner dark"></span>กำลังทดสอบ'; }
    res.innerHTML = '';
    call('purPeakTest', state.token).then(function (r) {
      res.innerHTML = r.ok ? '<div class="pas-hint">✓ เชื่อมต่อ PEAK ได้แล้ว' + (r.total !== '' ? ' · มีใบสั่งซื้อปีนี้ ' + Number(r.total).toLocaleString('th-TH') + ' ใบ' : '') + (r.sample ? ' (เช่น ' + esc(r.sample) + ')' : '') + '</div>'
        : '<div class="pas-hint warn">✕ ' + esc(r.error) + '</div>';
    }).catch(fail).then(function () { if (b) { b.disabled = false; b.textContent = 'ทดสอบการเชื่อมต่อ'; } });
  }
})();
