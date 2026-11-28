// ฝ่ายบัญชี: PO จากฝ่ายจัดซื้อ (ผู้ใช้ขอ 28/11/69) — window.ACCPO
// ฝ่ายจัดซื้ออัปโหลด PO ที่อนุมัติแล้ว (หน้า "เอกสาร PO (อนุมัติแล้ว)") → ฝ่ายบัญชีเห็นจำนวน / รายละเอียด / ไฟล์ PO
// สถานะฝั่งบัญชี: 🔴 ใหม่ (ยังไม่เปิดดู) → รับทราบแล้ว → ลง PO ล่วงหน้าแล้ว → จ่ายแล้ว · "ลงเป็น PO ล่วงหน้า (รอบิล)" เติมฟอร์มให้ (payables.js)
(function () {
  var A = window.ACCPO = { data: null, at: 0, loading: null, q: { f: 'open', s: '' }, newN: 0, dirty: false };
  var ST = { '': ['🔴 ใหม่ · ยังไม่เปิดดู', 'new'], seen: ['✓ รับทราบแล้ว', 'seen'], plan: ['📋 ลง PO ล่วงหน้าแล้ว', 'plan'], paid: ['✓ จ่ายแล้ว', 'paid'] };
  var MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function th(iso) { if (!iso) return '-'; var p = String(iso).slice(0, 10).split('-'); return p.length < 3 ? iso : (+p[2]) + ' ' + MON[+p[1] - 1] + ' ' + String(+p[0] + 543).slice(2); }
  function m2(v) { return Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function qn(v) { var n = Number(v) || 0; return n.toLocaleString('en-US', { maximumFractionDigits: 3 }); }
  function days(a, b) { return Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 864e5); }
  function norm(x) { return String(x || '').toLowerCase().replace(/[\s.()\-·]/g, '').replace(/[่-์]/g, ''); }
  function count(d) { return (d && d.pos || []).filter(function (p) { return !p.acc.status; }).length; }

  A.reset = function () { A.data = null; A.at = 0; A.loading = null; A.newN = 0; A.q = { f: 'open', s: '' }; };
  A.age = function () { return Date.now() - A.at; };
  // quiet = ไม่มีป๊อปอัปรอ (โหลดจำนวนสำหรับเมนู / รีเฟรชทุกนาที)
  A.load = function (quiet) {
    if (A.loading) return A.loading;
    if (quiet) call.quiet = true;
    var p = call('accPurPos', state.token);
    call.quiet = false;
    A.loading = p.then(function (r) {
      A.loading = null; if (!r.ok) throw new Error(r.error);
      var ch = JSON.stringify(r.pos) !== JSON.stringify(A.data && A.data.pos);
      A.data = r; A.at = Date.now(); A.dirty = false;
      var n = count(r); if (n !== A.newN) { A.newN = n; try { renderNav(); } catch (e) {} }
      return ch;
    }, function (e) { A.loading = null; throw e; });
    return A.loading;
  };
  A.refresh = function () { return A.load(true).catch(function () { return false; }); };
  // เมนู: นับ PO ใหม่ครั้งแรกที่เข้าฝ่ายบัญชี · เช็กใหม่ทุก 5 นาทีเมื่ออยู่หน้าอื่น
  A.ensureCount = function () { if (!A.data && !A.loading && state.token) A.refresh(); };
  setInterval(function () { if (state.dept && state.dept.module === 'accounting' && !state.admin && !document.hidden && state.page !== 'a_purpo' && A.age() > 300000) A.refresh(); }, 60000);

  A.page = function () {
    if (!A.data || A.dirty) {
      $('main').innerHTML = '<h3>PO จากฝ่ายจัดซื้อ</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลดใบ PO จากฝ่ายจัดซื้อ…</div>';
      return A.load().then(function () { if (state.page === 'a_purpo') draw(); }).catch(function (e) {
        if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
        $('main').innerHTML = '<h3>PO จากฝ่ายจัดซื้อ</h3><div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>' + esc(e.message) + '</b><span>ลองกดเมนูนี้อีกครั้ง ถ้ายังไม่ได้ให้แจ้งผู้ดูแลระบบ</span></div></div>';
      });
    }
    draw();
  };

  function state_(p, today) {
    var s = p.acc.status, due = p.dueDate, late = due && s !== 'paid' && due < today, soon = due && s !== 'paid' && !late && days(due, today) <= 7;
    return { s: s, late: late, soon: soon };
  }
  function draw() {
    var d = A.data, today = d.today, pos = d.pos, q = A.q;
    var open = pos.filter(function (p) { return p.acc.status !== 'paid'; });
    var nNew = count(d), sumOpen = open.reduce(function (t, p) { return t + (Number(p.total) || 0); }, 0);
    var nSoon = open.filter(function (p) { var x = state_(p, today); return x.late || x.soon; }).length;
    var FL = [['open', 'ยังไม่จ่าย', open.length], ['new', '🔴 ใหม่', nNew], ['due', 'ครบกำหนด ≤ 7 วัน / เลยกำหนด', nSoon], ['paid', 'จ่ายแล้ว', pos.length - open.length], ['all', 'ทั้งหมด', pos.length]];
    var ns = norm(q.s), list = pos.filter(function (p) {
      var x = state_(p, today);
      var ok = q.f === 'all' || (q.f === 'open' && x.s !== 'paid') || (q.f === 'new' && !x.s) || (q.f === 'paid' && x.s === 'paid') || (q.f === 'due' && (x.late || x.soon));
      return ok && (!ns || norm(p.docNo + ' ' + p.vendorName + ' ' + p.items.map(function (i) { return i.name; }).join(' ')).indexOf(ns) >= 0);
    });
    if (q.f === 'due' || q.f === 'open') list.sort(function (a, b) { return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')) || String(b.createdAt).localeCompare(String(a.createdAt)); });
    var h = '<h3>PO จากฝ่ายจัดซื้อ</h3>'
      + '<div class="kpis"><div class="kpi"><b>' + pos.length + '</b><span>PO ที่ฝ่ายจัดซื้อแนบมา (ใบ)</span></div>'
      + '<div class="kpi"><b style="color:' + (nNew ? '#dc2626' : 'inherit') + '">' + nNew + '</b><span>🔴 ใหม่ · ยังไม่เปิดดู (ใบ)</span></div>'
      + '<div class="kpi"><b>' + open.length + '</b><span>ยังไม่จ่าย · ' + m2(sumOpen) + ' บาท (ก่อน VAT)</span></div>'
      + '<div class="kpi"><b style="color:' + (nSoon ? '#c2410c' : 'inherit') + '">' + nSoon + '</b><span>ครบกำหนดชำระภายใน 7 วัน / เลยกำหนด</span></div></div>'
      + '<div class="appbar"><div class="chips">' + FL.map(function (f) { return '<button class="chip' + (q.f === f[0] ? ' on' : '') + '" data-af="' + f[0] + '">' + f[1] + ' <b>' + f[2] + '</b></button>'; }).join('') + '</div>'
      + '<input type="search" id="apoQ" class="apoq" placeholder="🔍 ค้นหาเลขที่ PO / ผู้ขาย / สินค้า" aria-label="ค้นหา PO" value="' + esc(q.s) + '" autocomplete="off"></div>'
      + (list.length ? '<div class="apolist">' + list.map(function (p) { return card(p, today); }).join('') + '</div>'
        : '<div class="panel" style="text-align:center;color:#64748b">' + (pos.length ? (ns ? 'ไม่พบ PO ที่ตรงกับ "' + esc(q.s) + '"' : 'ไม่มี PO ในกลุ่มนี้') : 'ยังไม่มี PO — เมื่อฝ่ายจัดซื้ออัปโหลด PO ที่อนุมัติแล้ว (หน้า "เอกสาร PO (อนุมัติแล้ว)") จะขึ้นที่นี่อัตโนมัติ') + '</div>');
    $('main').innerHTML = h;
    Array.prototype.forEach.call(document.querySelectorAll('[data-af]'), function (b) { b.addEventListener('click', function () { A.q.f = b.getAttribute('data-af'); draw(); }); });
    var qi = $('apoQ'); qi.addEventListener('input', function () { A.q.s = qi.value; var pos0 = qi.selectionStart; draw(); var n = $('apoQ'); n.focus(); try { n.setSelectionRange(pos0, pos0); } catch (e) {} });
    Array.prototype.forEach.call(document.querySelectorAll('[data-ad]'), function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); detail(b.getAttribute('data-ad')); }); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-afile]'), function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var p = byId(b.getAttribute('data-afile')); openFile(p, p.files[0]); }); });
    Array.prototype.forEach.call(document.querySelectorAll('.apocard'), function (c) { c.addEventListener('click', function () { detail(c.getAttribute('data-id')); }); });
  }
  function byId(id) { return A.data.pos.filter(function (p) { return p.id === id; })[0]; }
  function tag(p) { var s = ST[p.acc.status || ''] || ST['']; return '<span class="apotag ' + s[1] + '">' + s[0] + '</span>'; }
  function dueTxt(p, today, short) {
    if (!p.dueDate) return '<span class="muted">ยังไม่ระบุวันชำระ</span>';
    var x = state_(p, today), n = days(p.dueDate, today);
    return '<span class="' + (x.late ? 'apolate' : x.soon ? 'aposoon' : '') + '">' + (short ? '' : '💰 ครบกำหนดชำระ ') + th(p.dueDate) + (p.acc.status === 'paid' ? '' : x.late ? ' · เลยมา ' + (-n) + ' วัน' : n === 0 ? ' · วันนี้' : ' · อีก ' + n + ' วัน') + '</span>';
  }
  function card(p, today) {
    var it = p.items.slice(0, 3).map(function (i) { return esc(i.name) + ' <small>' + qn(i.qty) + ' ' + esc(i.unit) + '</small>'; }).join(' · ') + (p.items.length > 3 ? ' <small>และอีก ' + (p.items.length - 3) + ' รายการ</small>' : '');
    return '<div class="apocard' + (p.acc.status ? '' : ' isnew') + '" data-id="' + esc(p.id) + '" role="button" tabindex="0">'
      + '<div class="apoh"><b>' + esc(p.docNo || '(ไม่มีเลขที่)') + '</b>' + tag(p) + '</div>'
      + '<div class="apov">' + esc(p.vendorName || '-') + '</div>'
      + '<div class="apom">📅 วันที่ออก ' + th(p.orderDate) + (p.deliveryDate ? ' · 🚚 ส่งของ ' + th(p.deliveryDate) : '') + '</div>'
      + '<div class="apom">' + dueTxt(p, today) + '</div>'
      + (it ? '<div class="apoi">' + it + '</div>' : '')
      + '<div class="apof"><span>ยอดรวม <b>' + m2(p.total) + '</b> บาท <small>(ก่อน VAT)</small></span><span class="apob">'
      + (p.files.length ? '<button class="btn btn-sm btn-line" data-afile="' + esc(p.id) + '">' + icon('pdf', 16) + ' เปิดไฟล์ PO</button>' : '')
      + '<button class="btn btn-sm btn-primary" data-ad="' + esc(p.id) + '">ดูรายละเอียด</button></span></div></div>';
  }

  // ---------- รายละเอียด ----------
  function detail(id) {
    var p = byId(id); if (!p) return;
    if (!p.acc.status) setStatus(p, 'seen', null, true);   // เปิดดู = รับทราบ
    var v = p.vendor || {}, today = A.data.today;
    var row = function (k, val) { return val ? '<div><span>' + k + '</span><b>' + val + '</b></div>' : ''; };
    var body = '<div class="apodg">'
      + row('เลขที่ PO', esc(p.docNo)) + row('ผู้ขาย', esc(p.vendorName)) + row('วันที่ออก', th(p.orderDate)) + row('วันที่อนุมัติ', p.approvedDate ? th(p.approvedDate) + (p.approvedBy ? ' · ' + esc(p.approvedBy) : '') : '')
      + row('กำหนดส่งของ', p.deliveryDate ? th(p.deliveryDate) : '') + row('💰 ครบกำหนดชำระ', p.dueDate ? dueTxt(p, today, true) : '<span class="muted">ยังไม่ระบุ</span>')
      + row('เครดิต', v.creditDays !== '' && v.creditDays != null ? esc(v.creditDays) + ' วัน' : '') + row('เลขผู้เสียภาษี', esc(v.taxId))
      + row('ธนาคาร / เลขบัญชี', esc([v.bank, v.bankAccount].filter(Boolean).join(' '))) + row('ผู้ติดต่อ / โทร', esc([v.contact, v.phone].filter(Boolean).join(' · ')))
      + '</div>'
      + '<h4 style="margin:14px 0 6px">รายการสินค้า (' + p.items.length + ')</h4>'
      + (p.items.length ? '<div class="apotw"><table class="apot"><thead><tr><th>#</th><th>รายการ</th><th>จำนวน</th><th>ราคา/หน่วย</th><th>จำนวนเงิน</th></tr></thead><tbody>'
        + p.items.map(function (i, k) { return '<tr><td>' + (k + 1) + '</td><td>' + esc(i.name) + '</td><td class="n">' + qn(i.qty) + ' ' + esc(i.unit) + '</td><td class="n">' + m2(i.price) + '</td><td class="n">' + m2(i.amount) + '</td></tr>'; }).join('')
        + '</tbody><tfoot><tr><td colspan="4">ยอดรวม (ก่อน VAT)</td><td class="n">' + m2(p.total) + '</td></tr></tfoot></table></div>' : '<p class="muted">ฝ่ายจัดซื้อยังไม่ได้ใส่รายการ — ดูจากไฟล์ PO</p>')
      + (p.note ? '<p style="margin:8px 0 0"><b>หมายเหตุฝ่ายจัดซื้อ:</b> ' + esc(p.note) + '</p>' : '')
      + '<h4 style="margin:14px 0 6px">ไฟล์ PO (' + p.files.length + ')</h4><div class="apofiles">' + (p.files.length ? p.files.map(function (f, k) { return '<button type="button" class="btn btn-sm btn-line" data-fk="' + k + '">' + icon('pdf', 16) + ' ' + esc(f.label || f.name) + '</button>'; }).join('') : '<span class="muted">ไม่มีไฟล์</span>') + '</div><div id="apoView"></div>'
      + '<h4 style="margin:16px 0 6px">สถานะฝ่ายบัญชี</h4><div class="chips" id="apoSt">' + ['seen', 'plan', 'paid'].map(function (k) { return '<button type="button" class="chip' + ((p.acc.status || 'seen') === k ? ' on' : '') + '" data-st="' + k + '">' + ST[k][0] + '</button>'; }).join('') + '</div>'
      + '<label class="apolbl" for="apoNote">หมายเหตุฝ่ายบัญชี</label><textarea id="apoNote" rows="2" placeholder="เช่น รอบิลจริง / จ่ายรอบ 10 ธ.ค." style="width:100%">' + esc(p.acc.note) + '</textarea>'
      + (p.acc.seenAt ? '<p class="muted" style="margin:4px 0 0;font-size:13px">เปิดดูครั้งแรก ' + esc(p.acc.seenAt.slice(0, 16)) + (p.acc.seenBy ? ' · ' + esc(p.acc.seenBy) : '') + '</p>' : '');
    var pick = p.acc.status || 'seen';
    openModal({ color: state.dept.color, icon: 'pdf', wide: true, title: 'PO ' + (p.docNo || ''), sub: p.vendorName, body: body, ok: 'บันทึกสถานะ',
      foot: window.ACCAP ? '<button type="button" class="btn btn-line" id="apoToAp">' + (p.acc.status === 'plan' ? 'ลงเป็น PO ล่วงหน้าอีกครั้ง' : '➕ ลงเป็น PO ล่วงหน้า (รอบิล)') + '</button>' : '',
      submit: function () {
        return setStatus(p, pick, $('apoNote').value).then(function (ok) { if (ok) { closeModal(); toast('บันทึกสถานะแล้ว: ' + ST[pick][0]); draw(); } });
      } });
    Array.prototype.forEach.call(document.querySelectorAll('#apoSt [data-st]'), function (b) { b.addEventListener('click', function () { pick = b.getAttribute('data-st'); Array.prototype.forEach.call(document.querySelectorAll('#apoSt .chip'), function (c) { c.classList.toggle('on', c === b); }); }); });
    Array.prototype.forEach.call(document.querySelectorAll('#mBody [data-fk]'), function (b) { b.addEventListener('click', function () { openFile(p, p.files[+b.getAttribute('data-fk')], true); }); });
    var toAp = $('apoToAp'); if (toAp) toAp.addEventListener('click', function () {
      var go2 = function () { closeModal(); ACCAP.newPoFrom(p); };
      if (p.acc.status !== 'plan') return go2();
      ask({ title: 'ลง PO นี้ไว้แล้ว', text: 'PO ' + (p.docNo || '') + ' ถูกลงเป็น PO ล่วงหน้าไปแล้ว — ลงซ้ำอีกใบจะทำให้ยอดรอจ่ายซ้ำ', ok: 'ลงอีกครั้ง', cancel: 'ไม่ลง', tone: 'danger' }).then(function (y) { if (y) go2(); });
    });
  }
  function setStatus(p, st, note, quiet) {
    if (quiet) call.quiet = true;
    var pr = call('accPurPoSetStatus', state.token, p.id, st, note, '');
    call.quiet = false;
    return pr.then(function (r) {
      if (!r.ok) { toast(r.error); return false; }
      p.acc = r.acc; var n = count(A.data); if (n !== A.newN) { A.newN = n; try { renderNav(); } catch (e) {} }
      if (quiet && state.page === 'a_purpo' && !$('mBody')) draw();
      return true;
    }).catch(function (e) { if (!quiet) onServerError(e); return false; });
  }

  // ---------- เปิดไฟล์ (ไฟล์อยู่ในโฟลเดอร์ฝ่ายจัดซื้อ: โหลดผ่านระบบแล้วเปิดในแท็บใหม่ · รูปแสดงในหน้าต่างเลย) ----------
  function openFile(p, f, inDialog) {
    if (!f) return toast('ใบนี้ไม่มีไฟล์');
    var isImg = /^image\//.test(f.mime) || /\.(jpe?g|png|webp)$/i.test(f.name);
    var w = isImg && inDialog ? null : window.open('', '_blank');
    if (w) { try { w.document.write('<p style="font:16px sans-serif;padding:24px">กำลังเปิดไฟล์ PO ' + esc(p.docNo || '') + '…</p>'); } catch (e) {} }
    if (!p.acc.status) setStatus(p, 'seen', null, true);
    return call('accPurPoFile', state.token, p.id, f.id).then(function (r) {
      if (!r.ok) { if (w) w.close(); return toast(r.error); }
      var bin = atob(r.b64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([u8], { type: r.mime }));
      if (isImg && inDialog && $('apoView')) { $('apoView').innerHTML = '<img src="' + url + '" alt="ไฟล์ PO" style="max-width:100%;border-radius:10px;margin-top:8px;border:1px solid var(--line)">'; return; }
      if (w) { w.location.href = url; return; }
      var a = document.createElement('a'); a.href = url; a.download = r.name || ((p.docNo || 'PO') + '.pdf'); document.body.appendChild(a); a.click(); a.remove();
      toast('เบราว์เซอร์ไม่ให้เปิดแท็บใหม่ — ดาวน์โหลดไฟล์ให้แทน');
    }).catch(function (e) { if (w) w.close(); onServerError(e); });
  }

  var css = document.createElement('style');
  css.textContent = [
    '.appbar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0 12px}.appbar .chips{display:flex;gap:6px;flex-wrap:wrap}.appbar .chip b{margin-left:2px}',
    '.apoq{flex:1 1 260px;min-height:42px;padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;font:inherit;background:#fff}.apoq:focus{outline:none;border-color:var(--c)}',
    '.apolist{display:grid;gap:10px}@media(min-width:1000px){.apolist{grid-template-columns:1fr 1fr}}',
    '.apocard{background:#fff;border:1.5px solid var(--line);border-radius:16px;padding:12px 14px;cursor:pointer;display:flex;flex-direction:column;gap:4px}.apocard:hover{border-color:var(--c)}.apocard.isnew{border-color:#fca5a5;box-shadow:0 0 0 3px #fee2e2}',
    '.apoh{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.apoh b{font-size:17px}.apov{font-weight:600}.apom{font-size:14px;color:#475569}.apoi{font-size:14px;color:#334155;background:#f8fafc;border-radius:10px;padding:6px 10px}.apoi small{color:#64748b}',
    '.apof{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:auto;padding-top:6px}.apof b{font-size:17px}.apob{display:flex;gap:6px;flex-wrap:wrap}',
    '.apotag{font-size:13px;font-weight:700;border-radius:999px;padding:3px 10px;white-space:nowrap}.apotag.new{background:#fee2e2;color:#b91c1c}.apotag.seen{background:#e0f2fe;color:#0369a1}.apotag.plan{background:#fef3c7;color:#92400e}.apotag.paid{background:#dcfce7;color:#166534}',
    '.apolate{color:#b91c1c;font-weight:700}.aposoon{color:#c2410c;font-weight:700}',
    '.apodg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.apodg>div{background:#f8fafc;border-radius:10px;padding:8px 10px}.apodg span{display:block;font-size:13px;color:#64748b}.apodg b{font-weight:600;word-break:break-word}',
    '.apotw{overflow:auto;border:1px solid var(--line);border-radius:10px}.apot{width:100%;border-collapse:collapse;font-size:14.5px}.apot th,.apot td{padding:7px 9px;border-top:1px solid var(--line);text-align:left}.apot thead th{background:#f1f5f9;border-top:0;white-space:nowrap}.apot .n{text-align:right;white-space:nowrap}.apot tfoot td{font-weight:700;background:#f8fafc}',
    '.apofiles{display:flex;gap:6px;flex-wrap:wrap}.apolbl{display:block;font-weight:600;margin:10px 0 4px}'
  ].join('');
  document.head.appendChild(css);
})();
