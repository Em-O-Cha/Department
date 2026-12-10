// ==================== ฝ่ายบุคคล — แจ้งเตือน LINE ส่วนตัว (ผู้ใช้ขอ 8/12/69) ====================
// อยู่ในหน้า ตั้งค่า (h_set) — hr.js เรียก HRNOTIFY.mount(box) · API ใน HrNotify.gs
// ผู้รับไม่เกิน 3 คน · แต่ละคนเลือกประเภทที่รับได้ (ลงเวลาเข้า / ออก · วันเกิด · คำขอลาใหม่ · ประเภทใหม่เพิ่มที่ HRN_KINDS_ ฝั่งเซิร์ฟเวอร์)
// เปลี่ยนติ๊ก / เวลา = บันทึกทันที (ไม่ต้องกดบันทึก)
(function () {
  var N = window.HRNOTIFY = { d: null, box: null };
  var IC = { clockIn: '🟢', clockOut: '🔵', clockFail: '⚠️', birthday: '🎂', year1: '🏅', prob: '✅', leave: '📝' };
  function th(iso) { return window.thDay ? window.thDay(iso) : iso; }
  function css() {
    if (document.getElementById('hrnCss')) return;
    var s = document.createElement('style'); s.id = 'hrnCss';
    s.textContent = [
      '.hrn{padding:0!important;overflow:hidden}',
      '.hrn-hd{background:linear-gradient(120deg,#0EA5E9,#06B6D4 45%,#22C55E);color:#fff;padding:16px 18px}',
      '.hrn-hd h4{margin:0;font-size:18px;color:#fff}.hrn-hd p{margin:4px 0 0;font-size:13.5px;opacity:.95}',
      '.hrn-bd{padding:16px 18px;display:flex;flex-direction:column;gap:14px}',
      '.hrn-meta{display:flex;flex-wrap:wrap;gap:8px;font-size:13px}',
      '.hrn-meta span{background:#f0f9ff;border:1px solid #bae6fd;color:#075985;border-radius:999px;padding:4px 12px}',
      '.hrn-meta span.warn{background:#fff7ed;border-color:#fdba74;color:#9a3412}.hrn-meta span.bad{background:#fef2f2;border-color:#fca5a5;color:#b91c1c}',
      '.hrn-users{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}',
      '.hrn-u{border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#fff;display:flex;flex-direction:column}',
      '.hrn-u .t{display:flex;align-items:center;gap:10px;padding:12px;border-top:5px solid #0EA5E9;background:#f8fafc}',
      '.hrn-av{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#0EA5E9,#22C55E);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:17px;flex:0 0 auto}',
      '.hrn-u .nm{font-weight:700;font-size:15px;line-height:1.3}.hrn-u .at{font-size:12px;color:#64748b}',
      '.hrn-ks{display:flex;flex-direction:column;gap:2px;padding:8px 10px}',
      '.hrn-k{display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 6px;border-radius:10px;cursor:pointer;font-size:14px}',
      '.hrn-k:hover{background:#f0fdf4}.hrn-k input{width:20px;height:20px;accent-color:#16a34a;flex:0 0 auto}',
      '.hrn-k small{display:block;color:#64748b;font-size:12px;line-height:1.3}',
      '.hrn-u .f{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #f1f5f9;margin-top:auto}',
      '.hrn-add{border:2px dashed #7dd3fc;border-radius:14px;background:#f0f9ff;color:#0369a1;font-weight:700;font-size:15px;min-height:120px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}',
      '.hrn-add:hover{background:#e0f2fe}.hrn-add small{font-weight:400;color:#0c4a6e}',
      '.hrn-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:14px}',
      '.hrn-row select{min-height:44px;border-radius:10px;border:1px solid #cbd5e1;padding:0 10px;font-size:15px}',
      '.hrn-note{font-size:13px;color:#475569;background:#f8fafc;border-radius:10px;padding:10px 12px;line-height:1.6}',
      '.hrn-pv{display:flex;flex-wrap:wrap;gap:12px}',
      '.hrn-card{width:240px;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(15,23,42,.12);background:#fff;font-size:13px}',
      '.hrn-card .h{background:linear-gradient(120deg,#0EA5E9,#06B6D4 45%,#22C55E);color:#fff;padding:12px}',
      '.hrn-card .pill{display:inline-block;background:#fff;color:#0369a1;font-weight:700;font-size:11px;border-radius:20px;padding:2px 10px}',
      '.hrn-card .h b{display:block;font-size:16px;margin-top:6px}.hrn-card .h i{font-style:normal;font-size:11.5px;opacity:.95}',
      '.hrn-card .b{padding:12px}.hrn-card .tm{font-size:28px;font-weight:700;color:#0284c7}.hrn-card .tm small{font-size:13px;color:#64748b;font-weight:400}',
      '.hrn-card .r{display:flex;gap:8px;align-items:center;margin-top:8px}.hrn-card .r em{width:28px;height:28px;border-radius:8px;background:#e0f7fa;display:flex;align-items:center;justify-content:center;font-style:normal}',
      '.hrn-card .r span{color:#64748b;font-size:11px;display:block}.hrn-card .r b{font-size:13px}',
      // รูปในการ์ด (8/12/69): รูปตอนลงเวลาเต็มกว้าง · รูปทะเบียนวงกลมในรายชื่อ / มุมขวาของหัวการ์ดลา
      '.hrn-card .ph{position:relative;background:#0f172a;height:200px;display:flex;align-items:center;justify-content:center}.hrn-card .ph img{height:100%;width:auto}',
      '.hrn-card .ph span{position:absolute;left:8px;bottom:8px;background:rgba(15,23,42,.8);color:#fff;font-size:10.5px;border-radius:10px;padding:2px 8px}',
      '.hrn-card .av{position:relative;width:44px;height:44px;flex:none}.hrn-card .av img{width:44px;height:44px;border-radius:50%;border:2px solid #7dd3fc;box-sizing:border-box;background:#e2e8f0}',
      '.hrn-card .av i{position:absolute;right:-3px;bottom:-3px;width:20px;height:20px;border-radius:50%;background:#fff;border:1px solid #e2e8f0;font-style:normal;font-size:11px;display:flex;align-items:center;justify-content:center}',
      '.hrn-code{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#f0fdf4;border:1px solid #86efac;border-radius:12px;padding:10px 12px;margin:6px 0}',
      '.hrn-code code{font-size:20px;font-weight:700;color:#15803d;letter-spacing:.5px}',
      '.hrn-oa{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;border:1px solid #bae6fd;background:#f0f9ff;border-radius:12px;padding:10px 12px;font-size:14px}',
      '.hrn-oa .tg{display:inline-block;font-size:12px;border-radius:999px;padding:2px 10px;margin-left:6px;background:#fff;border:1px solid #7dd3fc;color:#075985}',
      '.hrn-oa .hk:empty{display:none}.hrn-tr{border-radius:10px;padding:8px 12px;font-size:13.5px;line-height:1.6}.hrn-tr.ok{background:#f0fdf4;border:1px solid #86efac;color:#166534}.hrn-tr.bad{background:#fef2f2;border:1px solid #fca5a5;color:#b91c1c}',
      '.hrn-oa .hk{flex-basis:100%;font-size:13px;line-height:1.5}.hrn-oa .hk.ok{color:#15803d}.hrn-oa .hk.w{color:#9a3412}',
      '.hrn-in{width:100%;min-height:48px;border:1px solid #cbd5e1;border-radius:10px;padding:0 12px;font-size:16px;box-sizing:border-box}',
      '.hrn-steps{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:12px;font-size:14.5px;line-height:1.6}'
    ].join('');
    document.head.appendChild(s);
  }
  N.mount = function (box) {
    css(); N.box = box;
    box.classList.add('hrn');
    box.innerHTML = '<div class="hrn-hd"><h4>🔔 แจ้งเตือน LINE ส่วนตัว</h4><p>ส่งทาง LINE OA ตรงถึงผู้รับไม่เกิน 3 คน</p></div><div class="hrn-bd"><div><span class="spinner dark"></span> กำลังโหลด…</div></div>';
    load();
  };
  function load(after) {
    return call('hrNotifyInfo', state.token).then(function (r) { if (!r.ok) throw new Error(r.error); N.d = r; draw(); if (after) after(r); })
      .catch(function (e) { var b = N.box && N.box.querySelector('.hrn-bd'); if (b) b.innerHTML = '<div class="hrn-note" style="color:#b91c1c">โหลดการตั้งค่าแจ้งเตือนไม่ได้: ' + esc(e.message || e) + '</div>'; });
  }
  function quotaTag(q) {
    if (!q) return '';
    if (q.limit == null) return '<span>โควตาข้อความ LINE: ไม่จำกัด · ใช้ไป ' + q.used.toLocaleString() + '</span>';
    var pct = q.limit ? q.used / q.limit : 1;
    return '<span class="' + (pct >= 1 ? 'bad' : pct >= 0.8 ? 'warn' : '') + '">ข้อความ LINE เดือนนี้ ใช้ไป ' + q.used.toLocaleString() + ' / ' + q.limit.toLocaleString() + (pct >= 1 ? ' · หมดแล้ว' : '') + '</span>';
  }
  // รูปคนตัวอย่าง (ภาพวาดเงาคน ไม่ใช่รูปจริง)
  var SIL = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150"><rect width="120" height="150" fill="#cbd5e1"/><circle cx="60" cy="58" r="28" fill="#94a3b8"/><path d="M14 150c4-34 24-50 46-50s42 16 46 50z" fill="#94a3b8"/></svg>');
  function av(ic) { return '<div class="av"><img src="' + SIL + '" alt=""><i>' + ic + '</i></div>'; }
  function preview() {
    var now = new Date(), hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    return '<div class="hrn-pv">'
      + '<div class="hrn-card"><div class="h"><span class="pill">🟢 ลงเวลาเข้างาน</span><b>สมใจ ใจดี (ส้ม)</b><i>พนักงานบัญชี · ออฟฟิศ</i></div><div class="ph"><img src="' + SIL + '" alt=""><span>📷 รูปตอนลงเวลา ' + hm + ' น.</span></div><div class="b"><div class="tm">' + hm + ' <small>น.</small></div>'
      + '<div class="r"><em>📅</em><div><span>วันที่</span><b>' + esc(th(new Date().toISOString().slice(0, 10))) + '</b></div></div><div class="r"><em>📍</em><div><span>ห่างจากจุดลงเวลา</span><b style="color:#0369a1">35 ม.</b></div></div></div></div>'
      + '<div class="hrn-card"><div class="h"><span class="pill">🎂 วันเกิดพนักงาน</span><b>สุขสันต์วันเกิด 1 คน</b><i>วันนี้</i></div><div class="b"><div class="r">' + av('🎂') + '<div><b>สมใจ ใจดี (ส้ม)</b><span>พนักงานบัญชี · ออฟฟิศ</span></div></div>'
      + '<div style="margin-top:10px;background:#f0fdf4;color:#15803d;font-weight:700;text-align:center;border-radius:10px;padding:8px">🎉 อย่าลืมอวยพรวันเกิดกันนะคะ</div></div></div>'
      + '<div class="hrn-card"><div class="h"><span class="pill">🏅 ครบรอบอายุงาน</span><b>ครบรอบการทำงาน 1 คน</b><i>วันนี้</i></div><div class="b"><div class="r">' + av('🏅') + '<div style="flex:1"><b>มานะ ขยัน (มา)</b><span>ผลิต · เริ่มงาน 8 ธ.ค. 66</span></div><b style="background:#dcfce7;color:#15803d;border-radius:12px;padding:2px 8px;font-size:11px">ครบ 3 ปี</b></div>'
      + '<div style="margin-top:10px;background:#f0fdf4;color:#15803d;font-weight:700;text-align:center;border-radius:10px;padding:8px">🎉 ร่วมแสดงความยินดีครบรอบการทำงาน</div></div></div>'
      + '<div class="hrn-card"><div class="h"><span class="pill">✅ ครบโปรเบชั่น 3 เดือน</span><b>ครบทดลองงาน 1 คน</b><i>วันนี้</i></div><div class="b"><div class="r">' + av('✅') + '<div><b>วิไล สวย (ไล)</b><span>QC · เริ่มงาน 8 ก.ย. 69</span></div></div>'
      + '<div style="margin-top:10px;background:#f0f9ff;color:#0369a1;font-weight:700;text-align:center;border-radius:10px;padding:8px">📋 อย่าลืมประเมินผลการทดลองงาน</div></div></div></div>';
  }
  function draw() {
    var d = N.d, b = N.box && N.box.querySelector('.hrn-bd'); if (!b) return;
    if (!d.token) { b.innerHTML = oaRow(d) + preview(); bind(); return; }
    var users = d.users.map(function (u) {
      var ks = d.kinds.map(function (k) {
        return '<label class="hrn-k"><input type="checkbox" data-hk="' + esc(k.k) + '" data-hu="' + esc(u.id) + '"' + (u.kinds[k.k] ? ' checked' : '') + '><span>' + (IC[k.k] || '🔔') + ' ' + esc(k.label) + '<small>' + esc(k.sub) + '</small></span></label>';
      }).join('');
      return '<div class="hrn-u"><div class="t"><div class="hrn-av">' + esc(String(u.name || '?').charAt(0)) + '</div><div><div class="nm">' + esc(u.name) + '</div><div class="at">เพิ่มเมื่อ ' + esc(th(u.at)) + '</div></div></div>'
        + '<div class="hrn-ks">' + ks + '</div><div class="f"><button type="button" class="btn btn-sm btn-line" data-htest="' + esc(u.id) + '">ส่งทดสอบ</button><button type="button" class="btn btn-sm btn-line" style="color:#dc2626" data-hdel="' + esc(u.id) + '">ลบ</button></div></div>';
    }).join('');
    if (d.users.length < d.max) users += '<button type="button" class="hrn-add" id="hrnAdd">＋ เพิ่มผู้รับ<small>เพิ่มได้อีก ' + (d.max - d.users.length) + ' คน (สูงสุด ' + d.max + ' คน)</small></button>';
    var hrs = ''; for (var h = 5; h <= 20; h++) { var hh = ('0' + h).slice(-2); hrs += '<option value="' + hh + '"' + (hh === d.bdayHour ? ' selected' : '') + '>' + hh + ':00 น.</option>'; }
    b.innerHTML = oaRow(d) + '<div class="hrn-meta">' + quotaTag(d.quota) + '<span>ผู้รับ ' + d.users.length + ' / ' + d.max + ' คน</span></div>'
      + '<div class="hrn-users">' + users + '</div>'
      + '<div class="hrn-row"><label for="hrnHour"><b>☀️ ส่งการ์ดตอนเช้า (วันเกิด · ครบรอบอายุงาน · ครบโปรเบชั่น) เวลา</b></label><select id="hrnHour">' + hrs + '</select>'
      + '<span class="muted" style="font-size:13px">ส่งวันละครั้ง หลังเวลานี้' + (d.bdayLast ? ' · ส่งล่าสุด ' + esc(th(d.bdayLast)) : '') + '</span></div>'
      + '<div class="hrn-note">💡 ติ๊ก / เปลี่ยนเวลา = บันทึกทันที · พนักงานลงเวลา 1 ครั้ง = 1 ข้อความต่อผู้รับ 1 คน (ผู้รับ 3 คน = 3 ข้อความ) นับรวมในโควตาข้อความของ LINE OA ที่ใช้ส่ง — ถ้าโควตาใกล้หมด ให้ปิดการรับ "ลงเวลา" บางคน</div>'
      + '<div><b style="font-size:14px">ตัวอย่างการ์ดที่ผู้รับจะเห็น</b><div class="muted" style="font-size:13px;margin:2px 0 8px">📷 การ์ดลงเวลาแสดงรูปที่ถ่ายตอนลงเวลา · การ์ดอื่นแสดงรูปพนักงานจากทะเบียน (ไม่มีรูป = แสดงไอคอนแทน)</div>' + preview() + '</div>';
    bind();
  }
  function oaRow(d) {
    var h = '';
    if (!d.token) h = '<div class="hk w">⚠️ ยังไม่ได้เลือก LINE OA — กด "เปลี่ยน LINE OA" แล้วใส่ Token ก่อนเพิ่มผู้รับ</div>';
    else if (d.own && d.hook) {
      if (d.hook.ours) h = '<div class="hk ok">✓ บอทนี้ส่งข้อความเข้าระบบนี้โดยตรง — เพิ่มผู้รับได้เลย</div>';
      else if (d.hook.set && d.hook.active) h = '<div class="hk">ℹ️ บอทนี้เชื่อมกับระบบอื่นอยู่ (เช่น ระบบสรุปยอดทุกเช้า ซึ่งส่งต่อคำสั่งเพิ่มผู้รับมาให้แล้ว) — ถ้าผู้รับพิมพ์รหัสแล้วบอทไม่ตอบ แจ้งผู้ดูแลระบบ</div>';
      else h = '<div class="hk w">⚠️ บอทนี้ยังไม่ได้เปิดรับข้อความ (Webhook) — ผู้รับพิมพ์รหัสแล้วระบบจะไม่เห็น: ใน LINE Developers ของ OA นี้ ใส่ Webhook URL ด้านล่าง แล้วเปิด "Use webhook"'
        + (d.hook.url ? '<div class="hrn-code" style="margin-top:6px"><code style="font-size:12px;word-break:break-all">' + esc(d.hook.url) + '</code></div>' : '') + '</div>';
    }
    return '<div class="hrn-oa"><div>📣 <b>LINE OA ที่ใช้ส่ง:</b> ' + (d.token ? esc(d.botName || 'LINE OA') + '<span class="tg">' + (d.own ? 'ใส่ Token เอง' : 'บอทฝ่ายบุคคล') + '</span>' : '<span style="color:#9a3412">ยังไม่ได้เลือก</span>') + '</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (d.token ? '<button type="button" class="btn btn-sm btn-primary" id="hrnTest">🧪 ทดสอบส่ง</button>' : '') + '<button type="button" class="btn btn-sm btn-line" id="hrnOa">เปลี่ยน LINE OA</button></div>' + h
      + '<div class="hk" id="hrnTr" role="status" aria-live="polite"></div></div>';
  }
  function hookTxt(k) {
    if (!k) return '';
    if (k.ours) return '✓ บอทส่งข้อความเข้าระบบนี้โดยตรง';
    if (!k.set || !k.active) return '⚠️ บอทยังไม่ได้เปิด Webhook — ผู้รับพิมพ์รหัสแล้วระบบจะไม่เห็น';
    return k.via ? '✓ บอทเชื่อมกับ' + k.via + ' ซึ่งส่งต่อคำสั่งเพิ่มผู้รับมาให้แล้ว'
      : '⚠️ บอทเชื่อมกับระบบอื่นที่ยังไม่ส่งต่อคำสั่ง — ผู้รับพิมพ์รหัสแล้วระบบจะไม่เห็น (แจ้งผู้ดูแลระบบ)';
  }
  function quotaTxt(q) { return !q ? '' : q.limit == null ? 'โควตาข้อความ: ไม่จำกัด' : 'ข้อความเดือนนี้ใช้ไป ' + q.used.toLocaleString() + ' / ' + q.limit.toLocaleString() + (q.used >= q.limit ? ' (หมดแล้ว)' : ''); }
  function trBox(ok, lines) { return '<div class="hrn-tr ' + (ok ? 'ok' : 'bad') + '">' + lines.filter(Boolean).map(esc).join('<br>') + '</div>'; }
  // ทดสอบ: ตรวจการเชื่อมต่อ OA + ส่งการ์ดตัวอย่างถึงผู้รับทุกคน
  function testAll(btn) {
    var out = N.box.querySelector('#hrnTr'), t = btn.textContent;
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> กำลังทดสอบ…'; out.innerHTML = '';
    call('hrNotifyTest', state.token, '*').then(function (r) {
      btn.disabled = false; btn.textContent = t;
      var b = r.bot || {};
      if (!r.ok) { out.innerHTML = trBox(false, ['✕ ทดสอบไม่ผ่าน: ' + (r.error || 'ส่งไม่สำเร็จ'), b.botName ? 'LINE OA: ' + b.botName : '', quotaTxt(b.quota)]); return; }
      out.innerHTML = trBox(true, ['✓ เชื่อมต่อ LINE OA "' + (b.botName || 'LINE OA') + '" ได้',
        r.sent ? '✓ ส่งการ์ดตัวอย่าง 5 ใบ (ลงเวลา · วันเกิด · ครบรอบอายุงาน · ครบโปรเบชั่น · มีปัญหาตอนลงเวลา) ถึงผู้รับ ' + r.sent + ' คนแล้ว — ดูในแชท LINE ของผู้รับ' : 'ยังไม่มีผู้รับ — กด "＋ เพิ่มผู้รับ" ก่อน แล้วกดทดสอบอีกครั้งเพื่อส่งการ์ดตัวอย่าง',
        quotaTxt(b.quota), hookTxt(b.hook)]);
    }).catch(function (e) { btn.disabled = false; btn.textContent = t; onServerError(e); });
  }
  // เปลี่ยน OA ที่ใช้ส่ง (Token เก็บที่เซิร์ฟเวอร์ ไม่ส่งกลับมาหน้าเว็บ)
  function oaDlg() {
    var d = N.d;
    openModal({ color: state.dept.color, icon: 'send', wide: true, title: 'เปลี่ยน LINE OA ที่ใช้ส่งแจ้งเตือน', ok: 'ตรวจสอบ & ใช้ OA นี้', cancel: 'ยกเลิก',
      body: '<div style="display:flex;flex-direction:column;gap:12px;font-size:14.5px;line-height:1.6">'
        + '<div>ตอนนี้ใช้: <b>' + esc(d.token ? (d.botName || 'LINE OA') : 'ยังไม่ได้เลือก') + '</b>' + (d.token ? ' (' + (d.own ? 'ใส่ Token เอง' : 'บอทฝ่ายบุคคล') + ')' : '') + '</div>'
        + '<label for="hrnTok"><b>Channel access token ของ OA ที่ต้องการใช้ส่ง *</b></label>'
        + '<input id="hrnTok" class="hrn-in" type="password" autocomplete="off" placeholder="วาง Token (long-lived) จาก LINE Developers → Messaging API">'
        + '<div><button type="button" class="btn btn-sm btn-line" id="hrnTokTest">🧪 ทดสอบ Token (ยังไม่บันทึก)</button><div id="hrnTokR" style="margin-top:8px" role="status" aria-live="polite"></div></div>'
        + '<div class="hrn-note">ใช้ OA ที่มีเครดิตข้อความเหลือได้ (เช่น OA Spunkyfood ที่ส่งสรุปทุกเช้า) · ระบบจะตรวจกับ LINE ก่อนบันทึก และไม่แสดง Token กลับมาอีก'
        + (d.users.length ? '<br><b style="color:#b91c1c">ถ้าเป็น OA อื่น ผู้รับเดิม ' + d.users.length + ' คนจะถูกล้าง</b> — LINE แยกบัญชีผู้ใช้ตาม OA ต้องให้ผู้รับเพิ่มเพื่อน OA ใหม่และพิมพ์รหัสอีกครั้ง' : '') + '</div>'
        + (d.own ? '<div><button type="button" class="btn btn-sm btn-line" id="hrnOaBack">กลับไปใช้บอทฝ่ายบุคคล</button></div>' : '') + '</div>',
      onOpen: function () {
        var bk = document.getElementById('hrnOaBack');
        if (bk) bk.addEventListener('click', function () { Promise.resolve(setTok('', bk)).then(function (err) { var m = document.getElementById('mErr'); if (err && m) m.textContent = err; }); });
        var i = document.getElementById('hrnTok'); if (i) i.focus();
        var tb = document.getElementById('hrnTokTest'), tr = document.getElementById('hrnTokR');
        if (tb) tb.addEventListener('click', function () {
          var v = (i.value || '').replace(/\s+/g, '');
          if (!v) { i.focus(); tr.innerHTML = trBox(false, ['วาง Token ก่อนกดทดสอบ']); return; }
          var t = tb.textContent; tb.disabled = true; tb.innerHTML = '<span class="spinner dark"></span> กำลังตรวจ…'; tr.innerHTML = '';
          call('hrNotifyCheckToken', state.token, v).then(function (r) {
            tb.disabled = false; tb.textContent = t;
            tr.innerHTML = r.ok ? trBox(true, ['✓ Token ใช้ได้ · LINE OA "' + r.botName + '"' + (r.same ? ' (ตัวเดียวกับที่ใช้อยู่ — ผู้รับเดิมยังอยู่)' : ''), quotaTxt(r.quota), hookTxt(r.hook), 'กด "ตรวจสอบ & ใช้ OA นี้" เพื่อบันทึก'])
              : trBox(false, ['✕ ' + (r.error || 'Token ใช้ไม่ได้')]);
          }).catch(function (e) { tb.disabled = false; tb.textContent = t; onServerError(e); });
        });
      },
      submit: function () {
        var v = (document.getElementById('hrnTok').value || '').replace(/\s+/g, '');
        if (!v) { document.getElementById('hrnTok').focus(); return 'วาง Token ก่อน'; }
        return setTok(v);
      } });
  }
  function setTok(v, btn) {
    var go = function () {
      if (btn) btn.disabled = true;
      return call('hrNotifySetToken', state.token, v).then(function (r) {
        if (btn) btn.disabled = false;
        if (!r.ok) return r.error || 'บันทึกไม่สำเร็จ';
        closeModal(); N.d = r; draw();
        toast((v ? 'ใช้ ' + (r.botName || 'OA ใหม่') + ' ส่งแจ้งเตือนแล้ว' : 'กลับไปใช้บอทฝ่ายบุคคลแล้ว') + (r.cleared ? ' · ล้างผู้รับเดิม ' + r.cleared + ' คน — เพิ่มผู้รับใหม่ได้เลย' : ''));
      }).catch(function (e) { if (btn) btn.disabled = false; onServerError(e); });
    };
    if (!N.d.users.length) return go();
    return ask({ title: 'เปลี่ยน LINE OA?', text: 'ถ้าเป็น OA คนละตัวกับตอนนี้ ผู้รับเดิม ' + N.d.users.length + ' คนจะถูกล้าง และต้องเพิ่มใหม่ (ถ้าเป็น OA เดิม ผู้รับยังอยู่)', ok: 'เปลี่ยน', cancel: 'ยกเลิก', tone: 'danger' })
      .then(function (yes) { return yes ? go() : undefined; });
  }
  function bind() {
    var b = N.box;
    var oa = b.querySelector('#hrnOa'); if (oa) oa.addEventListener('click', oaDlg);
    var ts = b.querySelector('#hrnTest'); if (ts) ts.addEventListener('click', function () { testAll(ts); });
    var add = b.querySelector('#hrnAdd'); if (add) add.addEventListener('click', addDlg);
    Array.prototype.forEach.call(b.querySelectorAll('[data-hk]'), function (el) { el.addEventListener('change', saveNow); });
    var hr = b.querySelector('#hrnHour'); if (hr) hr.addEventListener('change', saveNow);
    Array.prototype.forEach.call(b.querySelectorAll('[data-htest]'), function (el) {
      el.addEventListener('click', function () {
        el.disabled = true; var t = el.textContent; el.textContent = 'กำลังส่ง…';
        call('hrNotifyTest', state.token, el.getAttribute('data-htest')).then(function (r) { el.disabled = false; el.textContent = t; toast(r.ok ? 'ส่งการ์ดตัวอย่างแล้ว — ดูในแชท LINE ของผู้รับ' : (r.error || 'ส่งไม่สำเร็จ')); })
          .catch(function (e) { el.disabled = false; el.textContent = t; onServerError(e); });
      });
    });
    Array.prototype.forEach.call(b.querySelectorAll('[data-hdel]'), function (el) {
      el.addEventListener('click', function () {
        var id = el.getAttribute('data-hdel'), u = N.d.users.filter(function (x) { return x.id === id; })[0];
        ask({ title: 'ลบผู้รับแจ้งเตือน?', text: (u ? u.name : '') + ' จะไม่ได้รับแจ้งเตือนทาง LINE อีก (เพิ่มกลับได้ภายหลัง)', ok: 'ลบ', cancel: 'ยกเลิก', tone: 'danger' }).then(function (yes) {
          if (!yes) return; el.disabled = true;
          call('hrNotifyRemove', state.token, id).then(function (r) { if (!r.ok) { el.disabled = false; return toast(r.error); } N.d = r; draw(); toast('ลบผู้รับแล้ว'); }).catch(function (e) { el.disabled = false; onServerError(e); });
        });
      });
    });
  }
  function saveNow() { clearTimeout(N.sv); N.sv = setTimeout(saveGo, 500); }   // ติ๊กหลายช่องติดกัน = บันทึกครั้งเดียว (กันผลตอบกลับสลับลำดับ)
  function saveGo() {
    var users = N.d.users.map(function (u) {
      var k = {}; Array.prototype.forEach.call(N.box.querySelectorAll('[data-hu="' + u.id + '"]'), function (el) { k[el.getAttribute('data-hk')] = el.checked; });
      return { id: u.id, kinds: k };
    });
    var hr = N.box.querySelector('#hrnHour');
    call('hrNotifySave', state.token, { users: users, bdayHour: hr ? hr.value : N.d.bdayHour }).then(function (r) {
      if (!r.ok) { toast(r.error || 'บันทึกไม่สำเร็จ'); return load(); }
      N.d = r; toast('บันทึกการแจ้งเตือนแล้ว');
    }).catch(function (e) { onServerError(e); load(); });
  }
  // เพิ่มผู้รับ: รหัส 5 นาที · ผู้รับพิมพ์ในแชทส่วนตัวกับบอท · หน้านี้ตรวจให้เองทุก 4 วินาที
  function addDlg() {
    var n0 = N.d.users.length;
    openModal({ color: state.dept.color, icon: 'send', wide: true, title: 'เพิ่มผู้รับแจ้งเตือน LINE', noCancel: true, ok: 'ปิด',
      body: '<div id="hrnAb"><span class="spinner dark"></span> กำลังสร้างรหัส…</div>',
      onOpen: function () { code(n0); },
      onCancel: stop, submit: function () { stop(); closeModal(); load(); return Promise.resolve(); } });
  }
  function stop() { clearInterval(N.t); clearInterval(N.p); N.hint = 0; }
  function code(n0) {
    stop();
    call('hrNotifyCode', state.token).then(function (r) {
      var g = document.getElementById('hrnAb'); if (!g) return;
      if (!r.ok) { g.innerHTML = '<div class="hrn-note" style="color:#b91c1c">' + esc(r.error) + '</div>'; return; }
      var cmd = r.cmd, end = Date.now() + r.left * 1000, bot = N.d.botName || 'LINE OA';
      g.innerHTML = '<ol class="hrn-steps">'
        + '<li>ผู้รับเพิ่มเพื่อนบอท <b>' + esc(bot) + '</b> (ถ้ายังไม่เคยเพิ่ม)' + (N.d.addFriend ? '<div style="margin-top:6px"><a class="btn btn-sm btn-line" href="' + esc(N.d.addFriend) + '" target="_blank" rel="noopener">เปิดลิงก์เพิ่มเพื่อน ↗</a></div>' : '') + '</li>'
        + '<li>พิมพ์ข้อความนี้ใน<b>แชทส่วนตัว</b>กับบอท (ไม่ใช่ในกลุ่ม)<div class="hrn-code"><code>' + esc(cmd) + '</code><button type="button" class="btn btn-sm btn-line" id="hrnCopy">คัดลอก</button></div><small id="hrnLeft" class="muted"></small></li>'
        + '<li>บอทตอบ "✅ … จะได้รับแจ้งเตือน" = เสร็จ · หน้านี้จะขึ้นชื่อให้เอง</li></ol>'
        + '<div id="hrnNow" style="margin-top:12px;font-size:14px" class="muted">⏳ รอผู้รับพิมพ์รหัส…</div><div class="pfoot"><button type="button" class="btn btn-sm btn-line" id="hrnNew">ขอรหัสใหม่</button></div>';
      var tick = function () {
        var el = document.getElementById('hrnLeft'); if (!el) { stop(); return; }
        var left = Math.max(0, Math.round((end - Date.now()) / 1000));
        el.innerHTML = left ? 'รหัสใช้ได้ 1 คน ครั้งเดียว · หมดอายุใน <b>' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2) + '</b> นาที' : '<b style="color:#dc2626">รหัสหมดอายุแล้ว</b> — กด "ขอรหัสใหม่"';
        if (!left) clearInterval(N.t);
      };
      tick(); N.t = setInterval(tick, 1000);
      document.getElementById('hrnCopy').addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(cmd) : Promise.reject()).then(function () { toast('คัดลอกแล้ว'); }, function () { toast(cmd); }); });
      document.getElementById('hrnNew').addEventListener('click', function () { this.disabled = true; code(n0); });
      // บอกสถานะสด: ระบบได้รับข้อความจาก LINE หรือยัง (ดูจากบันทึก HRN_LOG ฝั่งเซิร์ฟเวอร์)
      var seen = {}, t0 = Date.now(), key = function (g) { return g.at + '|' + g.ev + '|' + (g.note || ''); };
      (N.d.log || []).forEach(function (g) { seen[key(g)] = 1; });
      var say = function (html, warn) { var el = document.getElementById('hrnNow'); if (el) { el.className = ''; el.innerHTML = '<div class="hrn-tr ' + (warn ? 'bad' : 'ok') + '">' + html + '</div>'; } };
      N.p = setInterval(function () {
        if (!document.getElementById('hrnAb')) { stop(); return; }
        call.quiet = true; var pr = call('hrNotifyInfo', state.token); call.quiet = false;
        pr.then(function (x) {
          if (!x.ok) return;
          if (x.users.length <= n0) {
            var fresh = (x.log || []).filter(function (g) { return !seen[key(g)]; });
            fresh.forEach(function (g) { seen[key(g)] = 1; });
            var g = fresh.filter(function (g) { return g.ev === 'webhook' || g.ev === 'line' || g.ev === 'reply'; })[0];
            if (g) {
              if (g.ev === 'webhook' && g.toNotifyBot === false) say('⚠️ ระบบได้รับคำสั่งจาก<b>บอทตัวอื่น</b> — ต้องพิมพ์ในแชทกับ <b>' + esc(bot) + '</b>', true);
              else if (g.ev === 'reply' && !g.ok) say('⚠️ ได้รับข้อความแล้ว แต่บอทตอบกลับไม่ได้: ' + esc(g.note || ''), true);
              else if (g.ev === 'line' && !g.handled) say('⚠️ ได้รับข้อความแล้ว แต่ใช้ไม่ได้: ' + esc(g.note || 'รูปแบบคำสั่งไม่ตรง') + ' — คัดลอกคำสั่งจากกล่องสีเขียวไปวาง', true);
              else say('📩 บอทได้รับข้อความแล้ว — ดูคำตอบของบอทในแชท (ถ้าบอทบอกว่ารหัสไม่ถูกต้อง กด "ขอรหัสใหม่")', false);
            } else if (Date.now() - t0 > 40000 && !N.hint) {
              N.hint = 1;
              say('⏳ ยังไม่ได้รับข้อความจาก LINE เลย — ตรวจว่า ① พิมพ์ใน<b>แชทส่วนตัว</b>กับบอท <b>' + esc(bot) + '</b> (ดูชื่อบนสุดของห้องแชท) ไม่ใช่ OA อื่นหรือในกลุ่ม ② กดเพิ่มเพื่อนบอทแล้ว และไม่ได้บล็อก', true);
            }
            return;
          }
          stop(); N.d = x; draw();
          var u = x.users[x.users.length - 1], el = document.getElementById('hrnNow');
          if (el) { el.className = ''; el.innerHTML = '<div class="hrn-code">✅ เพิ่ม <b>' + esc(u.name) + '</b> เป็นผู้รับแจ้งเตือนแล้ว</div>'; }
        }).catch(function () {});
      }, 4000);
    }).catch(onServerError);
  }
})();
