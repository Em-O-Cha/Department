// ==================== ฝ่ายบุคคล — เช็คพนักงานรายวัน ====================
// เมนู "เช็คพนักงานรายวัน" (h_day) ในโมดูล HR — hr.js เรียก HRDAILY.page()
// แตะชื่อ = บันทึกลา (ประเภท + เหตุผล) → ชื่อย้ายจากช่อง "ชื่อ" ไปช่อง "การลา" · ฝ่ายที่ไม่มีรายชื่อ = กรอกจำนวน + เพิ่มคนลาเอง
// จำนวนพนักงานนับทั้งหมด (รวมคนลา) · ภาพตาราง (html2canvas) แสดงให้ดูก่อนส่ง LINE · API ใน HrDaily.gs
(function () {
  var D = window.HRDAILY = { data: null, date: '', day: null, dirty: false };
  var H2C_URL = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  var C_HEAD = '#D9E1F2', C_ROLE = '#E2EFDA', C_FOOT = '#FBE5D6';
  var COMPANY_TH = 'บริษัท สปังกี้ ฟู้ด จำกัด', COMPANY_EN = 'Spunky Food Co., Ltd.';

  function th(iso) { return window.thDay(iso); }
  function hhmm(t) { var d = new Date(t || Date.now()); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function n0(v) { return Number(v || 0).toLocaleString('th-TH'); }
  function on(sel, ev, fn, root) { Array.prototype.forEach.call((root || $('main')).querySelectorAll(sel), function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }
  function splitNames(s) { return String(s || '').split(/[,\n]+/).map(function (x) { return x.trim(); }).filter(String); }
  D.reset = function () { D.data = null; D.day = null; D.dirty = false; };

  function load(date) {
    $('main').innerHTML = '<h3>เช็คพนักงานรายวัน</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด…</div>';
    return call('hrDailyLoad', state.token, date || '').then(apply).catch(onServerError);
  }
  function apply(r) {
      D.lastSig = JSON.stringify(r); D.at = Date.now();   // เวลาของข้อมูลล่าสุด → ช่องไม่ลงเวลา "(ถึง HH:mm น.)" (ผู้ใช้ขอ 4/12/69)
      D.data = r; D.date = r.date; D.dirty = false;
      // แถวที่มีแค่เหตุผลมาสาย (ใส่จากหน้าลงเวลาเข้า-ออก) = ยังไม่ได้บันทึกเช็คพนักงานวันนั้น
      var has = !!(r.day && Array.isArray(r.day.roles) && r.day.roles.length), why0 = r.day && r.day.why;
      D.day = has ? r.day : {
        resign: 0, resignNames: [],
        roles: r.roles.map(function (x) {
          var names = splitNames(x.names);
          return { role: x.role, names: names, count: names.length ? names.length : (r.lastCounts[x.role] != null ? r.lastCounts[x.role] : x.count), leaves: [], resigns: [], note: '' };
        })
      };
      if (!Array.isArray(D.day.resignNames)) D.day.resignNames = [];
      D.day.roles.forEach(function (r) { if (!Array.isArray(r.resigns)) r.resigns = []; });
      if (!Array.isArray(D.day.skipSrc)) D.day.skipSrc = [];
      if (!Array.isArray(D.day.finger)) D.day.finger = [];
      if (!has && why0) D.day.why = why0;
      if (!D.day.why || typeof D.day.why !== 'object' || Array.isArray(D.day.why)) D.day.why = {};
      D.day.whySrv = 1;   // เหตุผลบันทึกทีละคน (hrDailySetWhy) — ปุ่มบันทึกไม่ทับเหตุผลที่ใส่จากหน้าลงเวลาเข้า-ออก   // เหตุผลมาสาย / ไม่ลงเวลา {key: {l, n}} (ผู้ใช้ขอ 10/12/69)   // คนที่ HR ติ๊กว่าสแกนนิ้วแล้ว (empId) — ไม่ขึ้นในช่องไม่ลงเวลา (ผู้ใช้ขอ 8/12/69)
      D.unmatched = [];
      // วันนี้ / วันต่อไป (หรือวันที่ยังไม่บันทึก): ตามรายชื่อล่าสุด + ใส่ขาด/ลา/มาสายจากระบบการลาให้เอง (รวมคำขอรออนุมัติ)
      if (r.date >= r.today || !has) {
        var before = JSON.stringify(D.day.roles);
        if (has) D.day.roles = syncRoles(D.day.roles, r.roles);
        applyRecords(D.day, r.records || []);
        if (JSON.stringify(D.day.roles) !== before) {
          D.dirty = true;
          if (has) { D.snap = JSON.stringify(D.day); render(); return save().then(function (ok) { if (ok) render(); }); }
        }
      }
      D.snap = JSON.stringify(D.day);   // สภาพหลังระบบใส่ข้อมูลให้ — ถ้า HR แก้อะไรต่อ จะไม่ตรงกับอันนี้ (รีเฟรชอัตโนมัติจะไม่ทับ)
      render();
  }
  // รีเฟรชอัตโนมัติทุก 5 วินาที (hr.js hrTick, ผู้ใช้ขอ 30/11/69): เงียบ ๆ · ไม่ทับสิ่งที่ HR กำลังแก้ / ยังไม่ได้บันทึก
  D.refresh = function () {
    if (!D.data || D.busy || D.wBusy || (D.wQ && Object.keys(D.wQ).length) || state.page !== 'h_day') return;
    var mine = function () { return !D.dirty || JSON.stringify(D.day) === D.snap; };
    if (!mine()) return;
    D.busy = true; call.quiet = true;
    var pr = call('hrDailyLoad', state.token, D.date); call.quiet = false;
    pr.then(function (r) {
      D.busy = false;
      if (r && r.date && state.page === 'h_day' && window.HRM && HRM.synced) HRM.synced();
      if (r && r.date === D.date) { D.at = Date.now(); Array.prototype.forEach.call(document.querySelectorAll('.hdncat'), function (el) { el.textContent = '(ถึง ' + hhmm(D.at) + ' น.)'; }); }
      if (!r || !r.date || r.date !== D.date || state.page !== 'h_day' || !mine() || JSON.stringify(r) === D.lastSig) return;
      if (window.HRM && HRM.synced) HRM.synced();
      if (window.HRM && HRM.busy && HRM.busy()) return;
      var y = window.scrollY; apply(r); if (HRM.synced) HRM.synced(); window.scrollTo(0, y);
    }, function () { D.busy = false; });
  };
  function autoSave() { save().then(function (ok) { if (ok) render(); }); }
  D.page = function () { if (!D.data) return load(''); render(); };

  // ---------- ตาราง (หน้าจอ + ภาพ LINE ใช้ตัวเดียวกัน) ----------
  // หัวภาพ: โลโก้ (ตัวเดียวกับหัวเว็บ) + ชื่อบริษัท — อยู่ในภาพที่ส่ง LINE ด้วย
  function brandHtml() {
    var l = document.querySelector('.brand-logo');
    return '<div class="hdbrand">' + (l ? '<img class="hdlogo" src="' + l.src + '" alt="Spunky Food">' : '') + '<div><b>' + COMPANY_TH + '</b><span>' + COMPANY_EN + '</span></div></div>';
  }
  // ---------- ขาด / ลา / มาสาย จากระบบการลา ----------
  function isLate(l) { return l.type === 'มาสาย'; }
  function lvCount(r) { return r.leaves.filter(function (l) { return !isLate(l); }).length; }   // มาสายไม่นับเป็นลา
  function first(n) { return String(n || '').trim().split(/[\s(]/)[0]; }
  function bare(n) { return String(n || '').replace(/^(นาย|นางสาว|นาง|คุณ|MISS\.?|MR\.?|MRS\.?)\s*/i, '').trim(); }
  function recReason(x) { return [x.late && x.minutes ? x.minutes + ' นาที' : '', x.reason].filter(String).join(' · '); }   // ไม่แสดง "รออนุมัติ" (ผู้ใช้ขอ 19/11/69)
  // ใส่บันทึกของวันนั้นลงชื่อในตาราง (จับคู่ชื่อเล่น / ชื่อจริง) · ที่จับคู่ไม่ได้ไปอยู่ใน D.unmatched ให้เลือกฝ่ายเอง
  // บันทึกที่ถูกยกเลิก / ไม่อนุมัติ → เอาออก · ที่ผู้ใช้กดเอาออกเอง (skipSrc) ไม่ใส่กลับ
  // หาฝ่ายงาน + ชื่อในตารางของคนหนึ่งคน (x = {empId, nick, full, job}): ชื่อเล่น / ชื่อจริง → ฝ่ายที่ HR เคยเลือกให้ → แถว job
  // เทียบชื่อแบบไม่สนช่องว่าง / วรรณยุกต์ / ตัวการันต์ (ผู้ใช้เจอ 4/12/69: "พี่นะ" ในทะเบียน = "พี่นะห์" ในตาราง, "เมย์ G3" = "เมย์G3", "โน้ต" = "โน๊ต")
  function nm(s) { return String(s || '').toLowerCase().replace(/[\s.]/g, '').replace(/[\u0e01-\u0e2e]\u0e4c/g, '').replace(/[\u0e47-\u0e4e]/g, ''); }
  function matchRole(day, x) {
    var keys = [x.nick, bare(x.full), x.full].filter(String).map(nm), hit = null;
    day.roles.some(function (r) {
      var n = r.names.filter(function (n) { return keys.indexOf(nm(n)) >= 0 || keys.indexOf(nm(first(n))) >= 0; })[0];
      if (n) hit = { r: r, n: n };
      return !!n;
    });
    if (!hit && x.empId && D.data && D.data.roleMap && D.data.roleMap[x.empId]) {   // ฝ่ายงานที่ HR เคยเลือกให้คนนี้ (ระบบจำไว้)
      var mr = day.roles.filter(function (r) { return r.role === D.data.roleMap[x.empId]; })[0];
      if (mr) hit = { r: mr, n: x.nick || bare(x.full) };
    }
    if (!hit && x.job) {   // พนักงาน Job → แถว "job" (ฝ่ายงานที่กรอกเป็นจำนวน)
      var jr = day.roles.filter(function (r) { return !r.names.length && /^job$/i.test(String(r.role).trim()); })[0];
      if (jr) hit = { r: jr, n: x.nick || bare(x.full) };
    }
    return hit;
  }
  // ช่อง มาสาย / ไม่ลงเวลา (ผู้ใช้ขอ 4/12/69): มาสาย = บันทึกมาสายจากการสแกน (หน้า / นิ้ว) ของวันนั้น · ไม่ลงเวลา = คนที่ใช้ลงเวลาด้วยใบหน้า
  // ที่ยังไม่มีเวลาเข้า-ออก และไม่ได้ลา (จาก hrDailyLoad noClock) · จับคู่ฝ่ายงานแบบเดียวกับการลา ที่จับคู่ไม่ได้ไปอยู่ใต้ตาราง
  function whyKey(x) { return x.empId ? String(x.empId) : 'n:' + (x.nick || bare(x.full) || ''); }
  function scanCols(day, date) {
    var d = D.data || {}, out = { late: {}, nc: {}, lateX: [], ncX: [], nLate: 0, nNc: 0, nc0: d.noClock || {}, lateL: [], ncL: [] };
    var whyOf = function (k, f) { var o = (day.why || {})[k]; return o && o[f] ? String(o[f]) : ''; };
    if (d.date !== date) return out;
    var put = function (key, extra, x, txt) {
      var hit = matchRole(day, x), i = hit ? day.roles.indexOf(hit.r) : -1;
      if (i < 0) { out[extra].push(txt(x.nick || bare(x.full))); return; }
      (out[key][i] = out[key][i] || []).push(txt(hit.n));
    };
    var seen = {};
    // มาสาย = เวลาสแกนของวันนั้น (noClock.late จาก hr_time) + รายการมาสายในระบบการลา · คนเดียวกันนับครั้งเดียว
    (out.nc0.late || []).concat((d.records || []).filter(function (x) { return x.late; })).forEach(function (x) {
      if (seen[x.empId]) return; seen[x.empId] = 1; out.nLate++;
      var k = whyKey(x), w = whyOf(k, 'l');
      put('late', 'lateX', x, function (n) { out.lateL.push({ k: k, name: n, min: x.minutes || 0, why: w, role: (matchRole(day, x) || { r: { role: '' } }).r.role }); return { k: k, t: n + ' (' + [x.minutes ? x.minutes + ' นาที' : '', w].filter(String).join(' · ') + ')', why: w, f: 'l' }; });
    });
    // คนที่ HR ใส่ลา / ลาออกเองในหน้านี้ (ไม่มีใบลาในระบบ) ก็ไม่ขึ้นในช่องไม่ลงเวลา
    var away = function (x) { var h = matchRole(day, x); return h && (h.r.leaves.some(function (l) { return !isLate(l) && l.name === h.n; }) || (h.r.resigns || []).some(function (l) { return l.name === h.n; })); };
    // คนที่ HR ติ๊กว่า "สแกนนิ้วแล้ว" (day.finger, ผู้ใช้ขอ 8/12/69) ไม่ขึ้นในช่องไม่ลงเวลา / ยอดรวม / ภาพ LINE · cand = รายชื่อให้ติ๊กบนหน้าจอ
    var fg = day.finger || [];
    out.cand = [];
    (out.nc0.list || []).forEach(function (x) {
      if (away(x)) return;
      var hit = matchRole(day, x), on = !!x.empId && fg.indexOf(x.empId) >= 0;
      out.cand.push({ id: x.empId, name: hit ? hit.n : (x.nick || bare(x.full)), role: hit ? hit.r.role : '', fg: on });
      if (on) return;
      var k = whyKey(x), w = whyOf(k, 'n');
      out.nNc++; put('nc', 'ncX', x, function (n) { out.ncL.push({ k: k, name: n, why: w, role: hit ? hit.r.role : '' }); return { k: k, t: w ? n + ' (' + w + ')' : n, why: w, f: 'n' }; });
    });
    return out;
  }
  function applyRecords(day, recs) {
    recs = recs.filter(function (x) { return !x.late; });   // คนมาสายไม่ขึ้นในช่องการลา (ผู้ใช้ขอ 30/11/69) — รายการมาสายที่ใส่ไว้เดิมจะหลุดออกเอง
    var ids = recs.map(function (x) { return x.id; });
    day.roles.forEach(function (r) { r.leaves = r.leaves.filter(function (l) { return !l.src || ids.indexOf(l.src) >= 0; }); });
    D.unmatched = [];
    recs.forEach(function (x) {
      if (day.skipSrc.indexOf(x.id) >= 0) return;
      var have = null;
      day.roles.forEach(function (r) { r.leaves.forEach(function (l) { if (l.src === x.id) have = l; }); });
      if (have) { have.type = x.type; have.reason = recReason(x); return; }
      var hit = matchRole(day, x);
      if (!hit) { D.unmatched.push(x); return; }
      if (hit.r.leaves.some(function (l) { return l.name === hit.n; })) return;   // HR ใส่เองไว้แล้ว
      hit.r.leaves.push({ name: hit.n, type: x.type, reason: recReason(x), src: x.id });
    });
  }
  function unmatchedHtml() {
    if (!D.unmatched || !D.unmatched.length) return '';
    var ro = D.day.roles.map(function (r, i) { return '<option value="' + i + '">' + esc(r.role) + '</option>'; }).join('');
    return '<div class="panel hdun"><h4>📋 มีบันทึกขาด/ลา/มาสายในระบบ แต่ไม่พบชื่อในตาราง — เลือกฝ่ายงานให้ (เลือกครั้งเดียว ระบบจำไว้ใช้ครั้งต่อไป)</h4>' + D.unmatched.map(function (x, k) {
      return '<div class="hdunr"><span><b>' + esc(x.nick || bare(x.full)) + '</b> ' + esc(x.type) + (recReason(x) ? ' · ' + esc(recReason(x)) : '') + '</span>'
        + '<select data-unsel="' + k + '">' + ro + '</select><button class="btn btn-sm btn-line" data-unadd="' + k + '">ใส่ในฝ่ายนี้</button><button class="link-btn" data-unskip="' + k + '">ไม่ใส่</button></div>';
    }).join('') + '</div>';
  }
  function leaveText(l) { return l.name + ' (' + l.type + (l.reason ? ' · ' + l.reason : '') + ')'; }
  // ลาออก: แตะชื่อในฝ่ายงาน → เลือก "ลาออก" ชื่อไปอยู่ช่องหมายเหตุของฝ่ายนั้น (เหมือนการลา) · จำนวน = จำนวนชื่อ
  // (ข้อมูลเก่า: resignNames รวมทั้งวัน / ตัวเลขอย่างเดียว ยังนับให้)
  function resignText(x) { return x.name + ' (ลาออก' + (x.reason ? ' · ' + x.reason : '') + ')'; }
  // จำนวนพนักงานของฝ่าย = จำนวนตั้งต้น − คนลาออก (หักออก ผู้ใช้เลือก 19/11/69) · คนลายังนับรวม
  function net(r) { return Math.max(0, (Number(r.count) || 0) - (r.resigns || []).length); }
  function resignCount(day) {
    var n = day.roles.reduce(function (s, r) { return s + (r.resigns || []).length; }, 0) + (day.resignNames || []).length;
    return n || (Number(day.resign) || 0);
  }
  // จับกลุ่มฝ่ายงาน (ผู้ใช้ขอ 23/11/69): ออฟฟิศ / QC / พนักงานฝ่ายผลิต / แม่บ้าน (เพิ่ม 14/12/69 ผู้ใช้ขอ) / Job — ฝ่ายงานที่ไม่เข้ากลุ่ม (ผู้บริหาร) ไม่แสดงและไม่นับในรวมทุกกลุ่ม
  var GRPS = [['office', 'กลุ่มออฟฟิศ'], ['qc', 'กลุ่ม QC'], ['prod', 'กลุ่มพนักงานฝ่ายผลิต'], ['maid', 'กลุ่มแม่บ้าน'], ['job', 'กลุ่ม Job'], ['other', 'อื่น ๆ (ไม่ได้จัดกลุ่ม)']];
  function grpOf(role) {
    var n = String(role || '').toLowerCase().replace(/\s+/g, '');
    if (/^job$/.test(n)) return 'job';
    if (n === 'qc') return 'qc';
    if (/แม่บ้าน/.test(n)) return 'maid';
    if (/หัวหน้า/.test(n)) return 'office';
    if (/ทดลองงาน|ผลิตประจำ/.test(n)) return 'prod';
    if (/ออฟฟิศ|อ๊อฟฟิศ|อ็อฟฟิศ|office|เช็คเกอร์|คลังสินค้า|ผู้ช่วย|^qa$|ช่าง/.test(n)) return 'office';
    return 'other';
  }
  function groupHtml(day) {
    var g = {}; GRPS.forEach(function (x) { g[x[0]] = { roles: [], n: 0, lv: 0 }; });
    day.roles.forEach(function (r) { var o = g[grpOf(r.role)]; if (o.roles.indexOf(r.role) < 0) o.roles.push(r.role); o.n += net(r); o.lv += lvCount(r); });
    var pct = function (lv, n) { return n ? (Math.round(lv / n * 1000) / 10).toLocaleString('th-TH', { maximumFractionDigits: 1 }) + '%' : '-'; };
    var tn = 0, tl = 0;
    // ข้อความธรรมดาใต้ตาราง (ผู้ใช้ขอ 23/11/69 — ไม่ต้องทำเป็นตาราง)
    // ไฮไลท์กลุ่มที่ % ลาหยุดสูงสุด (ผู้ใช้ขอ 23/11/69) — เท่ากันไฮไลท์ทุกกลุ่ม · ไม่มีใครลา = ไม่ไฮไลท์
    var rate = function (o) { return o.n ? o.lv / o.n : 0; }, top = Math.max.apply(null, GRPS.filter(function (x) { return x[0] !== 'other'; }).map(function (x) { return rate(g[x[0]]); }));
    var lines = GRPS.filter(function (x) { return x[0] !== 'other'; }).map(function (x) {
      var o = g[x[0]]; tn += o.n; tl += o.lv;
      var hi = top > 0 && rate(o) === top;
      return '<div' + (hi ? ' class="hdghi"' : '') + '>' + (hi ? '▲ ' : '') + esc(x[1]) + ' ' + n0(o.n) + ' คน · ลาหยุด ' + n0(o.lv) + ' คน (' + pct(o.lv, o.n) + ')</div>';
    }).join('');
    return '<div class="hdgsum"><b>สรุปตามกลุ่ม</b>' + lines + '<div><b>รวมทุกกลุ่ม ' + n0(tn) + ' คน · ลาหยุด ' + n0(tl) + ' คน (' + pct(tl, tn) + ')</b></div></div>';
  }
  function tableHtml(day, date, edit) {
    var total = 0, lv = 0, sc = scanCols(day, date), nc0 = sc.nc0;
    // edit = ตัวอย่างบนหน้าจอ: ใต้ชื่อมีช่องใส่เหตุผล (เหมือนกล่องมาสาย / ไม่ลงเวลา, ผู้ใช้ขอ 10/12/69) · ภาพ LINE = ข้อความล้วน
    var list = function (a) { return (a || []).map(function (o, i) {
      return '<div>' + (i + 1) + '.' + esc(edit ? o.t.replace(/ \(([^)]*)\)$/, function (m, g) { return o.why ? (g === o.why ? '' : ' (' + g.replace(' · ' + o.why, '') + ')') : m; }) : o.t) + (edit ? '<input class="hdwin" data-why="' + esc(o.k) + '" data-wf="' + o.f + '" value="' + esc(o.why) + '" placeholder="+ ใส่เหตุผล" aria-label="เหตุผล">' : '') + '</div>';
    }).join(''); };
    var rows = day.roles.map(function (r, ri) {
      // คนลายังอยู่ในช่องชื่อ (ผู้ใช้ขอ 23/11/69) · เฉพาะคนลาออกที่ไม่แสดงในช่องชื่อ
      var off = (r.resigns || []).map(function (l) { return l.name; });
      var working = r.names.filter(function (n) { return off.indexOf(n) < 0; });
      total += net(r); lv += lvCount(r);
      return '<tr><td class="hdr">' + esc(r.role) + '</td><td class="hdn">' + esc(working.join(', ')) + '</td><td class="hdc">' + n0(net(r)) + '</td>'
        + '<td class="hdl">' + r.leaves.filter(function (l) { return !isLate(l); }).map(function (l, i) { return '<div>' + (i + 1) + '.' + esc(leaveText(l)) + '</div>'; }).join('') + '</td>'
        + '<td class="hdlt">' + list(sc.late[ri]) + '</td><td class="hdnc">' + list(sc.nc[ri]) + '</td>'
        // ช่องหมายเหตุอยู่หลังสุด (ผู้ใช้ขอ 4/12/69)
        + '<td class="hdn hdnt">' + (r.note ? '<div>' + esc(r.note) + '</div>' : '') + (r.resigns || []).map(function (x, k) { return '<div class="hdrn">' + (k + 1) + '.' + esc(resignText(x)) + '</div>'; }).join('') + '</td></tr>';
    }).join('');
    var ncNote = !nc0.on ? 'ยังไม่ได้ตั้งคนลงเวลาด้วยใบหน้า' : nc0.future ? 'ยังไม่ถึงวัน' : nc0.holiday ? 'วันหยุด' : nc0.today ? 'ถึง ' + hhmm(D.at) + ' น.' : '';
    var tx = function (a) { return a.map(function (o) { return typeof o === 'string' ? o : o.t; }).join(', '); };
    var extra = (sc.lateX.length ? '<div class="hdx"><b>มาสาย (ไม่พบชื่อในตาราง):</b> ' + esc(tx(sc.lateX)) + '</div>' : '')
      + (sc.ncX.length ? '<div class="hdx"><b>ไม่ลงเวลา (ไม่พบชื่อในตาราง):</b> ' + esc(tx(sc.ncX)) + '</div>' : '');
    return '<div class="hdimg">' + brandHtml() + '<div class="hdt">จำนวนพนักงาน วันที่ ' + th(date) + '</div><table class="hdtab"><thead><tr><th>ฝ่ายงาน</th><th>ชื่อ</th><th>จำนวนพนักงาน</th><th>การลา</th><th class="hdlth">มาสาย</th><th class="hdnch">ไม่ลงเวลา' + (ncNote ? '<small' + (nc0.today ? ' class="hdncat"' : '') + '>(' + ncNote + ')</small>' : '') + '</th><th>หมายเหตุ</th></tr></thead><tbody>' + rows + '</tbody>'
      + '<tfoot><tr><td class="hdr hdf1" colspan="2">รวมพนักงานทั้งหมด</td><td class="hdf hdc"><b>' + n0(total) + '</b></td><td class="hdf">ลางานทั้งหมด <b>' + n0(lv) + '</b> คน</td>'
      + '<td class="hdf">มาสายทั้งหมด <b>' + n0(sc.nLate) + '</b> คน</td><td class="hdf">ไม่ลงเวลาทั้งหมด <b>' + n0(sc.nNc) + '</b> คน</td>'
      + '<td class="hdf">ลาออกทั้งหมด <b>' + n0(resignCount(day)) + '</b> คน' + (day.resignNames || []).map(function (n, i) { return '<div class="hdrn">' + (i + 1) + '.' + esc(n) + '</div>'; }).join('') + '</td></tr></tfoot></table>' + extra + groupHtml(day) + '</div>';
  }

  // กล่องมาสาย / ไม่ลงเวลา (ไม่สแกนหน้า) พร้อมช่องเหตุผล (ผู้ใช้ขอ 10/12/69 — เลิกใช้สแกนนิ้ว กล่องติ๊ก "สแกนนิ้วแล้ว" เอาออก)
  // เหตุผลเก็บใน day.why ช่องเดียวกับในตาราง: กรอกที่ไหนก็ขึ้นทั้งสองที่ + ภาพ LINE
  // รายการเหตุผลมาจากระบบ (hrDailyLoad.why) แก้ / เพิ่มเองได้ (ผู้ใช้ขอ 10/12/69) · มาสายที่เลือกเหตุผลจากรายการ = ไม่นับสายในตารางพนักงานลาหยุด
  var WHY_DEF = { l: ['ฝนตกหนักทำให้รถติด', 'เกิดอุบัติเหตุบนท้องถนนทำให้รถติด', 'รถติดไม่ทราบสาเหตุ', 'เกิดอุบัติเหตุระหว่างมาทำงาน', 'รถเสีย-รถพัง ระหว่างมาทำงาน'], n: ['ลืมสแกน', 'มือถือมีปัญหา', 'ทำงานนอกสถานที่', 'สแกนไม่ผ่าน'] };
  function whyList(f) { var w = (D.data && D.data.why) || WHY_DEF; return (w[f] || WHY_DEF[f]).slice(); }
  function lateOk(why) { return !!why && whyList('l').indexOf(why) >= 0; }
  function whyHtml(day) {
    var sc = scanCols(day, D.date), L = sc.lateL, N = sc.ncL;
    if (!L.length && !N.length) return '';
    var box = function (cls, title, arr, f, chips, sub) {
      var left = arr.filter(function (x) { return !x.why; }).length;
      return '<div class="panel hdwb ' + cls + '"><div class="hdwh"><b>' + title + ' <span>' + arr.length + ' คน</span></b>' + (arr.length ? '<small>' + (left ? 'ยังไม่ใส่เหตุผล ' + left + ' คน' : '✓ ใส่เหตุผลครบแล้ว') + '</small>' : '') + '</div>'
        + (f === 'l' && arr.length ? '<p class="hdwnote">✓ เลือกเหตุผลจากรายการ = มาสายมีเหตุจำเป็น <b>ไม่นับสายในตารางพนักงานลาหยุด</b> · พิมพ์เหตุผลอื่นเอง = ยังนับสาย</p>' : '')
        + (arr.length ? arr.map(function (x) {
          var tag = f === 'l' && x.why ? (lateOk(x.why) ? '<span class="hdwok">✓ ไม่นับสาย</span>' : '<span class="hdwno">ยังนับสาย</span>') : '';
          return '<div class="hdwr"><div class="hdwn"><b>' + esc(x.name) + tag + '</b><small>' + esc([x.role, sub(x)].filter(String).join(' · ')) + '</small></div>'
            + '<input class="hdwi" data-why="' + esc(x.k) + '" data-wf="' + f + '" value="' + esc(x.why) + '" placeholder="ใส่เหตุผล" aria-label="เหตุผล ' + esc(x.name) + '" maxlength="120">'
            + '<div class="hdwc">' + chips.map(function (c) { return '<button type="button" class="' + (c === x.why ? 'on' : '') + '" aria-pressed="' + (c === x.why) + '" data-wk="' + esc(x.k) + '" data-wf="' + f + '" data-wv="' + esc(c) + '">' + (c === x.why ? '✓ ' : '') + esc(c) + '</button>'; }).join('') + '</div></div>';
        }).join('') : '<div class="hdwe">ไม่มี</div>')
        + '<div class="hdwtools"><button type="button" class="link-btn" data-wadd="' + f + '">＋ เพิ่มเหตุผลในรายการ</button><button type="button" class="link-btn" data-wedit="' + f + '">✎ แก้ / ลบรายการเหตุผล</button></div></div>';
    };
    return '<div class="hdwg">' + box('lt', '⏰ มาสาย', L, 'l', whyList('l'), function (x) { return x.min ? 'สาย ' + x.min + ' นาที' : ''; })
      + box('nc', '📵 ไม่ลงเวลา (ไม่สแกนหน้า)', N, 'n', whyList('n'), function () { return ''; }) + '</div>';
  }
  // ใส่เหตุผล → อัปเดตทุกช่องของคนนั้น (กล่อง + ตาราง) แล้วบันทึกเงียบ ๆ
  function setWhy(k, f, v) {
    var day = D.day; v = String(v || '').trim().slice(0, 120);
    var o = day.why[k] || {}; if ((o[f] || '') === v) return;
    if (!D.wQ || !Object.keys(D.wQ).length) D.wClean = !D.dirty || JSON.stringify(D.day) === D.snap;   // ก่อนแก้: ไม่มีอย่างอื่นค้างบันทึก
    if (v) o[f] = v; else delete o[f];
    if (o.l || o.n) day.why[k] = o; else delete day.why[k];
    Array.prototype.forEach.call(document.querySelectorAll('[data-why][data-wf="' + f + '"]'), function (el) { if (el.getAttribute('data-why') === k && el !== document.activeElement) el.value = v; });
    // บันทึกเฉพาะเหตุผลของคนนี้ (ที่เดียวกับหน้าลงเวลาเข้า-ออก, 10/12/69) — ไม่ต้องบันทึกทั้งวัน
    D.wQ = D.wQ || {}; D.wQ[k + '|' + f] = { k: k, f: f, v: v };
    clearTimeout(D.wT); D.wT = setTimeout(function () {
      var q = D.wQ; D.wQ = {}; var wasClean = D.wClean; D.wBusy = (D.wBusy || 0) + 1;
      Object.keys(q).reduce(function (p, key) {
        var x = q[key];
        return p.then(function (ok) { return call('hrDailySetWhy', state.token, D.date, x.k, x.f, x.v).then(function (r) { if (!r.ok) { toast(r.error || 'บันทึกเหตุผลไม่ได้'); return false; } return ok; }); });
      }, Promise.resolve(true)).catch(function (e) { onServerError(e); return false; }).then(function (ok) {
        D.wBusy--;
        if (!ok) return;
        if (wasClean) D.snap = JSON.stringify(D.day);
        var a = document.activeElement; if (a && a.matches && a.matches('input[data-why]')) return;   // กำลังพิมพ์ช่องอื่น — ไม่วาดใหม่
        var y = window.scrollY; render(); window.scrollTo(0, y); toast('บันทึกเหตุผลแล้ว');
      });
    }, 400);
  }

  // ---------- หน้า ----------
  function render() {
    var d = D.data, day = D.day, L = d.line;
    var total = day.roles.reduce(function (s, r) { return s + net(r); }, 0), lv = day.roles.reduce(function (s, r) { return s + lvCount(r); }, 0);
    var sent = d.date === D.date && d.sentAt;
    $('main').innerHTML = '<h3>เช็คพนักงานรายวัน</h3><p class="lead">แตะชื่อคนที่ลา → เลือกประเภทและเหตุผล ชื่อจะย้ายไปช่อง "การลา" · ดูภาพตารางก่อนส่งเข้า LINE</p>'
      + '<div class="panel hdhead"><div class="hdrow"><label class="hdlb"><span>วันที่</span><input type="date" id="hdDate" value="' + D.date + '"></label>'
      + '<div class="hdstat"><div><small>ทั้งหมด</small><b>' + n0(total) + '</b><small>คน</small></div><div class="lv"><small>ลา</small><b>' + lv + '</b><small>คน</small></div></div></div>'
      + '<div class="hdtags">'
      + (sent ? '<span class="hdtag ok">ส่ง LINE แล้ว ' + esc(String(d.sentAt).slice(11, 16)) + '</span>' : d.day && d.day.roles && d.day.roles.length ? '<span class="hdtag">บันทึกแล้ว · ยังไม่ส่ง LINE</span>' : '<span class="hdtag">ยังไม่บันทึก</span>')
      + (L.token && L.group ? '<span class="hdtag">' + (L.own ? 'ส่งเข้ากลุ่ม LINE ของฝ่ายบุคคล' : 'ส่งเข้ากลุ่มเดียวกับฝ่ายบัญชี / ฝ่ายผลิต') + '</span>' : '') + '</div>'
      + '<div class="hdbtns"><button class="btn btn-sm btn-line" id="hdRoles">' + icon('gear', 15) + ' แก้ฝ่ายงาน / รายชื่อ</button>'
      + (L.token ? '<button class="btn btn-sm btn-line" id="hdGroup">' + icon('send', 15) + ' ' + (L.group ? 'เปลี่ยนกลุ่ม LINE' : 'ผูกกลุ่ม LINE') + '</button>' : '') + '</div></div>'
      + (L.token && L.group ? '' : lineSetup(L))
      + unmatchedHtml()
      + '<div class="hdgrid">' + day.roles.map(function (r, i) {
        var off = r.leaves.filter(function (l) { return !isLate(l); }).map(function (l) { return l.name; }), late = r.leaves.filter(isLate).map(function (l) { return l.name; }), gone = r.resigns.map(function (x) { return x.name; });
        return '<div class="panel hdcard"><div class="hdch"><b>' + esc(r.role) + '</b><span>' + n0(net(r)) + ' คน' + (lvCount(r) ? ' · <em>ลา ' + lvCount(r) + '</em>' : '') + (r.leaves.length - lvCount(r) ? ' · <em class="lt">สาย ' + (r.leaves.length - lvCount(r)) + '</em>' : '') + (r.resigns.length ? ' · <em>ลาออก ' + r.resigns.length + '</em>' : '') + '</span></div>'
          + (r.names.length
            ? '<div class="hdchips">' + r.names.map(function (n) { var isOff = off.indexOf(n) >= 0, isGone = gone.indexOf(n) >= 0, isLt = late.indexOf(n) >= 0; return '<button class="hdchip' + (isGone ? ' gone' : isOff ? ' off' : isLt ? ' lt' : '') + '" data-ri="' + i + '" data-nm="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div>'
            : '<label class="hdcnt">จำนวน <input type="number" min="0" inputmode="numeric" data-cnt="' + i + '" value="' + (Number(r.count) || 0) + '"> คน' + (r.resigns.length ? ' <small class="muted">(หักลาออก ' + r.resigns.length + ' เหลือ ' + n0(net(r)) + ')</small>' : '') + '</label>')
          + (r.leaves.length ? '<div class="hdlv">' + r.leaves.map(function (l, j) { return '<div' + (isLate(l) ? ' class="lt"' : '') + '><span>' + esc(leaveText(l)) + (l.src ? ' <small class="hdauto">จากระบบการลา</small>' : '') + '</span><button class="link-btn danger" data-unlv="' + i + ':' + j + '" aria-label="ยกเลิกการลา">ยกเลิก</button></div>'; }).join('') + '</div>' : '')
          + (r.resigns.length ? '<div class="hdlv hdrs">' + r.resigns.map(function (x, j) { return '<div><span>' + esc(resignText(x)) + '</span><button class="link-btn danger" data-unrs="' + i + ':' + j + '" aria-label="ยกเลิกลาออก">ยกเลิก</button></div>'; }).join('') + '</div>' : '')
          + '<div class="hdfoot"><input class="hdnote" data-note="' + i + '" placeholder="หมายเหตุ" value="' + esc(r.note || '') + '">'
          + (r.names.length ? '' : '<button class="btn btn-sm btn-line hdadd" data-addlv="' + i + '">+ เพิ่มคนลา / ลาออก</button>') + '</div></div>';
      }).join('') + '</div>'
      + whyHtml(day)
      + '<div class="panel pbox"><h4>' + icon('table', 18) + ' ตัวอย่างตาราง (ภาพที่จะส่ง LINE)</h4><p class="hdwhint">ใส่เหตุผลมาสาย / ไม่ลงเวลาในตารางได้เลย — ขึ้นในกล่องด้านบนและในภาพ LINE ด้วย</p><div class="hdprev" id="hdPrev">' + tableHtml(day, D.date, true) + '</div></div>'
      + '<div class="a7bar"><button class="btn btn-line" id="hdSave">' + icon('check', 16) + ' บันทึก</button><button class="btn btn-primary" id="hdSend"' + (L.token && L.group ? '' : ' disabled') + '>' + icon('send', 16) + ' ดูภาพ & ส่ง LINE</button></div>';
    $('hdDate').addEventListener('change', function () {
      var v = this.value; if (!v) return;
      var go2 = function () { load(v); };
      if (D.dirty) ask({ title: 'ยังไม่ได้บันทึก เปลี่ยนวันเลยไหม?', text: 'ข้อมูลที่แก้ในวันนี้จะหายไป', ok: 'เปลี่ยนวัน', tone: 'warn' }).then(function (y) { if (y) go2(); else $('hdDate').value = D.date; });
      else go2();
    });
    on('[data-nm]', 'click', function (el) { chip(+el.getAttribute('data-ri'), el.getAttribute('data-nm')); });
    on('[data-addlv]', 'click', function (el) { leaveDialog(+el.getAttribute('data-addlv'), ''); });
    // ยกเลิก = เอาออกจากหน้านี้ทันทีและบันทึกเลย (ผู้ใช้ขอ 20/11/69 — เดิมต้องกดบันทึกเอง ไม่งั้นเปิดใหม่แล้วกลับมา) · ที่มาจากระบบการลาจำไว้ใน skipSrc ไม่ใส่กลับ
    on('[data-unlv]', 'click', function (el) { var p = el.getAttribute('data-unlv').split(':'), x = day.roles[+p[0]].leaves.splice(+p[1], 1)[0]; if (x && x.src) day.skipSrc.push(x.src); D.dirty = true; render(); autoSave(); });
    on('[data-unadd]', 'click', function (el) {
      var k = +el.getAttribute('data-unadd'), x = D.unmatched[k], r = day.roles[+$('main').querySelector('[data-unsel="' + k + '"]').value];
      r.leaves.push({ name: x.nick || bare(x.full), type: x.type, reason: recReason(x), src: x.id }); D.unmatched.splice(k, 1); D.dirty = true; render();
      if (x.empId) call('hrDailyRoleMap', state.token, x.empId, r.role).then(function (y) { if (y.ok) { D.data.roleMap = y.roleMap; toast('จำไว้แล้ว: ครั้งต่อไป ' + (x.nick || bare(x.full)) + ' จะอยู่ในฝ่าย ' + r.role + ' เอง'); } }).catch(function () {});
    });
    bindWhy();
    on('[data-unskip]', 'click', function (el) { var k = +el.getAttribute('data-unskip'); day.skipSrc.push(D.unmatched[k].id); D.unmatched.splice(k, 1); D.dirty = true; render(); });
    on('[data-cnt]', 'change', function (el) { day.roles[+el.getAttribute('data-cnt')].count = Math.max(0, Math.round(Number(el.value) || 0)); D.dirty = true; render(); });
    on('[data-note]', 'change', function (el) { day.roles[+el.getAttribute('data-note')].note = el.value.trim(); D.dirty = true; $('hdPrev').innerHTML = tableHtml(day, D.date, true); bindWhy(); });
    on('[data-unrs]', 'click', function (el) { var p = el.getAttribute('data-unrs').split(':'); day.roles[+p[0]].resigns.splice(+p[1], 1); D.dirty = true; render(); });
    $('hdRoles').addEventListener('click', rolesDialog);
    if ($('hdGroup')) $('hdGroup').addEventListener('click', groupDialog);
    $('hdSave').addEventListener('click', function () { save().then(function (ok) { if (ok) { toast('บันทึกแล้ว'); render(); } }); });
    $('hdSend').addEventListener('click', sendFlow);
  }
  function bindWhy() {
    Array.prototype.forEach.call($('main').querySelectorAll('input[data-why]:not([data-wb])'), function (el) {
      el.setAttribute('data-wb', '1');
      el.addEventListener('change', function () { setWhy(el.getAttribute('data-why'), el.getAttribute('data-wf'), el.value); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
    });
    Array.prototype.forEach.call($('main').querySelectorAll('[data-wv]:not([data-wb])'), function (el) {
      el.setAttribute('data-wb', '1');
      el.addEventListener('click', function () { setWhy(el.getAttribute('data-wk'), el.getAttribute('data-wf'), el.getAttribute('data-wv')); var y = window.scrollY; render(); window.scrollTo(0, y); });
    });
    Array.prototype.forEach.call($('main').querySelectorAll('[data-wadd]:not([data-wb]),[data-wedit]:not([data-wb])'), function (el) {
      el.setAttribute('data-wb', '1');
      el.addEventListener('click', function () { whyDialog(el.getAttribute('data-wadd') || el.getAttribute('data-wedit'), !!el.getAttribute('data-wedit')); });
    });
  }
  // เพิ่ม / แก้รายการเหตุผล (บันทึกในระบบ ใช้ได้ทุกวัน ทุกเครื่อง)
  function whyDialog(f, edit) {
    var name = f === 'l' ? 'มาสาย' : 'ไม่ลงเวลา', cur = whyList(f);
    openModal({ color: state.dept.color, icon: 'gear', title: (edit ? 'แก้รายการเหตุผล' : 'เพิ่มเหตุผล') + name,
      body: edit ? '<label class="fld"><span>เหตุผล 1 บรรทัดต่อ 1 ข้อ (ลบบรรทัด = ลบออกจากรายการ)</span><textarea id="hwList" rows="8" style="width:100%;font:inherit;font-size:16px">' + esc(cur.join('\n')) + '</textarea></label>'
          + (f === 'l' ? '<p class="muted" style="font-size:13.5px">เหตุผลในรายการนี้ = ไม่นับสายในตารางพนักงานลาหยุด</p>' : '')
        : '<label class="fld"><span>เหตุผลใหม่</span><input id="hwNew" maxlength="80" placeholder="' + (f === 'l' ? 'เช่น น้ำท่วมทางมาทำงาน' : 'เช่น ไฟดับ') + '" style="font-size:16px"></label>'
          + (f === 'l' ? '<p class="muted" style="font-size:13.5px">เพิ่มแล้วเลือกใช้ได้ทุกคน · เลือกเหตุผลนี้ = ไม่นับสายในตารางพนักงานลาหยุด</p>' : ''),
      ok: 'บันทึก',
      check: function () {
        if (edit) return $('hwList').value.split('\n').map(function (x) { return x.trim(); }).filter(String).length ? '' : 'ต้องมีอย่างน้อย 1 เหตุผล';
        var v = $('hwNew').value.trim(); if (!v) return 'พิมพ์เหตุผลก่อน';
        return cur.indexOf(v) >= 0 ? 'มีเหตุผลนี้ในรายการแล้ว' : '';
      },
      submit: function () {
        var list = edit ? $('hwList').value.split('\n').map(function (x) { return x.trim(); }).filter(String) : cur.concat([$('hwNew').value.trim()]);
        var w = { l: whyList('l'), n: whyList('n') }; w[f] = list;
        return call('hrDailySaveWhy', state.token, w).then(function (r) {
          if (!r.ok) return r.error || 'บันทึกไม่ได้';
          D.data.why = r.why; closeModal(); toast('บันทึกรายการเหตุผลแล้ว'); var y = window.scrollY; render(); window.scrollTo(0, y);
        });
      } });
  }
  function lineSetup(L) {
    if (!L.token) return '<div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>ยังไม่มีบอท LINE</b><span>ตารางนี้ส่งด้วยบอทของฝ่ายบัญชี — ให้ฝ่ายบัญชีตั้งค่า LINE ก่อน แล้วกดรีเฟรชหน้านี้</span></div></div>';
    return '<div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>ยังไม่ได้ผูกกลุ่ม LINE ที่รับตารางนี้</b><span>กดปุ่ม "ผูกกลุ่ม LINE" ด้านบน แล้วทำตามขั้นตอน</span></div></div>';
  }
  // ผูก / เปลี่ยนกลุ่ม LINE ที่รับตาราง (ใช้บอทฝ่ายบัญชี) — ดึงรหัสล่าสุดก่อน (รหัสใช้ได้ครั้งเดียว)
  function groupDialog() {
    openModal({ color: state.dept.color, icon: 'send', wide: true, title: 'กลุ่ม LINE ที่รับตารางเช็คพนักงาน', noCancel: true, ok: 'ปิด',
      body: '<div id="hgBody"><span class="spinner dark"></span> กำลังโหลด…</div>',
      onOpen: function () { groupBody(); }, submit: function () { closeModal(); render(); return Promise.resolve(); } });
  }
  function groupBody(msg) {
    return call('hrDailyLineInfo', state.token).then(function (r) {
      var L = D.data.line = r.line, g = $('hgBody'); if (!g) return;
      var cmd = 'ตั้งค่ากลุ่ม บุคคล ' + L.setupCode, bot = L.botName ? '"' + L.botName + '"' : 'ของฝ่ายบัญชี';
      g.innerHTML = '<div class="hgnow ' + (L.group ? 'ok' : 'bad') + '">' + (L.own ? '✓ ตอนนี้ส่งเข้ากลุ่ม LINE ของฝ่ายบุคคลที่ผูกไว้' : L.group ? '✓ ตอนนี้ส่งเข้ากลุ่มเดียวกับฝ่ายบัญชี / ฝ่ายผลิต (ยังไม่ได้ผูกกลุ่มของฝ่ายบุคคลเอง)' : '✕ ยังไม่ได้ผูกกลุ่ม') + '</div>'
        + (msg ? '<p class="hgmsg">' + esc(msg) + '</p>' : '')
        + '<b>' + (L.group ? 'เปลี่ยนไปส่งเข้ากลุ่มอื่น' : 'ผูกกลุ่ม') + '</b><ol class="hgol"><li>เชิญบอท ' + esc(bot) + ' เข้ากลุ่ม LINE ที่ต้องการ (ถ้ายังไม่อยู่ในกลุ่ม)</li>'
        + '<li>พิมพ์ข้อความนี้ในกลุ่มนั้น<div class="hdcode"><code>' + esc(cmd) + '</code><button type="button" class="btn btn-sm btn-line" data-copycmd="' + esc(cmd) + '">คัดลอก</button></div><small class="muted">รหัสใช้ได้ครั้งเดียว</small></li>'
        + '<li>รอบอทตอบ "✅ ตั้งกลุ่มนี้…" แล้วกด "ตรวจสอบ" ด้านล่าง</li></ol>'
        + '<div class="hgacts"><button type="button" class="btn btn-sm btn-line" id="hgCheck">↻ ตรวจสอบ</button>'
        + (L.group ? '<button type="button" class="btn btn-sm btn-line" id="hgTest">' + icon('send', 15) + ' ส่งข้อความทดสอบเข้ากลุ่ม</button>' : '') + '</div>';
      on('[data-copycmd]', 'click', function (el) {
        var t = el.getAttribute('data-copycmd');
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('คัดลอกแล้ว'); }, function () { toast(t); });
      }, g);
      $('hgCheck').addEventListener('click', function () { this.disabled = true; groupBody('ตรวจสอบแล้ว ' + new Date().toTimeString().slice(0, 5) + ' น.'); });
      if ($('hgTest')) $('hgTest').addEventListener('click', function () {
        var b = this; b.disabled = true;
        call('hrDailyLineTest', state.token).then(function (x) { b.disabled = false; toast(x.ok ? 'ส่งข้อความทดสอบแล้ว ดูในกลุ่ม LINE' : (x.error || 'ส่งไม่สำเร็จ')); }).catch(function (e) { b.disabled = false; onServerError(e); });
      });
    }).catch(onServerError);
  }
  function chip(i, name) {
    var r = D.day.roles[i], j = r.leaves.map(function (l) { return l.name; }).indexOf(name);
    if (j >= 0) { var x = r.leaves.splice(j, 1)[0]; if (x.src) D.day.skipSrc.push(x.src); D.dirty = true; render(); autoSave(); return; }   // แตะคนที่ลาอยู่ = ยกเลิกการลา (ที่มาจากระบบ: จำไว้ไม่ใส่กลับ)
    var g = r.resigns.map(function (x) { return x.name; }).indexOf(name);
    if (g >= 0) { r.resigns.splice(g, 1); D.dirty = true; render(); return; }   // แตะคนที่ลาออก = ยกเลิก
    leaveDialog(i, name);
  }
  function leaveDialog(i, name) {
    var r = D.day.roles[i], types = D.data.leaveTypes;
    openModal({ color: state.dept.color, icon: 'cal', title: name ? 'บันทึกลา / ลาออก · ' + name : 'เพิ่มคนลา / ลาออก · ' + r.role, sub: r.role,
      body: (name ? '' : '<label class="cpnl">ชื่อคนลา<input id="hdLvName" maxlength="60" placeholder="ชื่อเล่น เช่น จอ ตี ห้า"></label>')
        + '<div class="hdtypes">' + types.map(function (t, k) { return '<label><input type="radio" name="hdT" value="' + esc(t) + '"' + (k ? '' : ' checked') + '><span>' + esc(t) + '</span></label>'; }).join('') + '<label class="hdtrs"><input type="radio" name="hdT" value="__resign"><span>ลาออก</span></label></div>'
        + '<label class="cpnl">เหตุผล (ไม่บังคับ)<input id="hdLvWhy" maxlength="120" placeholder="เช่น ขาหัก / ไปหาหมอ"></label>',
      ok: 'บันทึก',
      check: function () { return !name && !$('hdLvName').value.trim() ? 'ใส่ชื่อคนลา' : ''; },
      submit: function () {
        var t = ($('mBody').querySelector('input[name=hdT]:checked') || {}).value || 'ลา';
        var who = (name || $('hdLvName').value.trim()).slice(0, 60), why = $('hdLvWhy').value.trim();
        if (t === '__resign') r.resigns.push({ name: who, reason: why }); else r.leaves.push({ name: who, type: t, reason: why });
        D.dirty = true; closeModal(); render(); return Promise.resolve();
      } });
  }
  // แก้ฝ่ายงาน / รายชื่อ: 1 บรรทัด = 1 ฝ่ายงาน · "ฝ่ายงาน: ชื่อ, ชื่อ" หรือ "ฝ่ายงาน = จำนวน" (ไม่มีรายชื่อ)
  function rolesDialog() {
    var txt = D.data.roles.map(function (x) { return x.names ? x.role + ': ' + x.names : x.role + ' = ' + x.count; }).join('\n');
    openModal({ color: state.dept.color, icon: 'gear', wide: true, title: 'แก้ฝ่ายงาน / รายชื่อตั้งต้น', sub: 'ใช้กับวันที่เปิดอยู่และวันต่อไป (วันที่ผ่านมาแล้วไม่เปลี่ยน)',
      body: '<p class="muted" style="margin-top:0">1 บรรทัด = 1 ฝ่ายงาน · มีรายชื่อ: <code>QC: แป้ง, ลูกศร, จอย</code> · ไม่มีรายชื่อ (กรอกจำนวนเอง): <code>job = 23</code></p>'
        + '<textarea id="hdRolesTxt" rows="16" style="width:100%;font:inherit;padding:10px;border:1.5px solid var(--line);border-radius:10px">' + esc(txt) + '</textarea>',
      ok: 'บันทึก',
      submit: function () {
        var list = $('hdRolesTxt').value.split('\n').map(function (l) { return l.trim(); }).filter(String).map(function (l) {
          var m = l.match(/^(.+?)\s*=\s*(\d+)\s*$/); if (m) return { role: m[1].trim(), names: '', count: +m[2] };
          var k = l.indexOf(':'); return k > 0 ? { role: l.slice(0, k).trim(), names: l.slice(k + 1).trim() } : { role: l, names: '', count: 0 };
        });
        return call('hrDailySaveRoles', state.token, list).then(function (r) {
          if (!r.ok) return r.error;
          closeModal(); D.data.roles = r.roles;
          // หน้าจอวันที่เปิดอยู่ตามรายชื่อใหม่ (ลบชื่อ = หายจากการ์ดและตาราง) · วันที่ผ่านมาแล้วคงตามที่บันทึกไว้
          if (D.date < D.data.today) { toast('บันทึกรายชื่อแล้ว (มีผลกับวันนี้และวันต่อไป)'); render(); return; }
          D.day.roles = syncRoles(D.day.roles, r.roles); D.dirty = true;
          if (!D.data.day) { toast('บันทึกรายชื่อแล้ว'); render(); return; }
          return save().then(function (ok) { toast(ok ? 'บันทึกรายชื่อแล้ว' : 'บันทึกรายชื่อแล้ว — กดบันทึกวันนี้อีกครั้ง'); render(); });
        });
      } });
  }
  // รวมรายชื่อใหม่เข้ากับวันที่เปิดอยู่: คงการลา / ลาออก / หมายเหตุ ของคนที่ยังอยู่ · ฝ่ายที่กรอกจำนวนคงจำนวนที่กรอกไว้
  // จับคู่ด้วยชื่อฝ่ายงาน + ลำดับ (ชื่อฝ่ายซ้ำได้ เช่น ผู้บริหาร 2 แถว)
  function syncRoles(oldRoles, roles) {
    var seen = {}, key = function (role) { seen[role] = (seen[role] || 0) + 1; return role + '#' + seen[role]; }, prev = {};
    oldRoles.forEach(function (r) { prev[key(r.role)] = r; });
    seen = {};
    return roles.map(function (x) {
      var o = prev[key(x.role)], names = splitNames(x.names);
      var keep = function (l) { return names.indexOf(l.name) >= 0; };
      if (names.length) return { role: x.role, names: names, count: names.length, leaves: o ? o.leaves.filter(keep) : [], resigns: o ? (o.resigns || []).filter(keep) : [], note: o ? o.note || '' : '' };
      var wasCount = o && !o.names.length;
      return { role: x.role, names: [], count: wasCount ? o.count : x.count, leaves: wasCount ? o.leaves : [], resigns: wasCount ? (o.resigns || []) : [], note: o ? o.note || '' : '' };
    });
  }
  function save() {
    var b = $('hdSave'); if (b) { b.disabled = true; b.innerHTML = '<span class="spinner dark"></span> กำลังบันทึก'; }
    return call('hrDailySave', state.token, D.date, D.day).then(function (r) {
      if (!r.ok) { toast(r.error); if (b) { b.disabled = false; b.textContent = 'บันทึก'; } return false; }
      D.dirty = false; D.data.day = D.day; return true;
    }).catch(function (e) { onServerError(e); return false; });
  }
  function makeImage() {
    var ready = window.html2canvas ? Promise.resolve() : new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = H2C_URL; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
    return ready.then(function () { return document.fonts ? document.fonts.ready : null; }).then(function () {
      var box = document.createElement('div'); box.className = 'hdimgbox'; box.innerHTML = tableHtml(D.day, D.date); document.body.appendChild(box);
      return window.html2canvas(box.firstChild, { scale: 2, backgroundColor: '#ffffff', logging: false }).then(function (cv) {
        document.body.removeChild(box);
        var w = cv.width, h = Math.min(cv.height, w * 3), url = cv.toDataURL('image/png');
        return { url: url, png: url.split(',')[1], ratio: w + ':' + h };
      }, function (e) { document.body.removeChild(box); throw e; });
    });
  }
  // บันทึก → สร้างภาพ → แสดงภาพให้ดูก่อน → กดส่ง
  function sendFlow() {
    var b = $('hdSend'); b.disabled = true; b.innerHTML = '<span class="spinner"></span> กำลังสร้างภาพ';
    save().then(function (ok) {
      if (!ok) return null;
      return makeImage();
    }).then(function (img) {
      b.disabled = false; b.innerHTML = icon('send', 16) + ' ดูภาพ & ส่ง LINE';
      if (!img) return;
      openModal({ color: state.dept.color, icon: 'send', wide: true, title: 'ภาพที่จะส่งเข้า LINE', sub: 'จำนวนพนักงาน วันที่ ' + th(D.date),
        body: '<img src="' + img.url + '" alt="ภาพตาราง" style="width:100%;border:1px solid var(--line);border-radius:10px">', ok: 'ส่งเข้ากลุ่ม LINE',
        submit: function () {
          return call('hrDailySendLine', state.token, D.date, img.png, img.ratio).then(function (r) {
            if (!r.ok) return r.error;
            D.data.sentAt = r.sentAt; closeModal(); toast('ส่ง LINE แล้ว'); render();
          }).catch(function (e) {   // แสดงสาเหตุจริง (เดิมขึ้นแค่ "เชื่อมต่อไม่ได้")
            var m = String(e && e.message || e);
            if (m.indexOf('SESSION_EXPIRED') >= 0) throw e;
            return /fetch|load failed|network/i.test(m) ? 'เชื่อมต่อไม่ได้ (' + m + ') — ลองใหม่อีกครั้ง' : 'ส่งไม่สำเร็จ: ' + m;
          });
        } });
    }).catch(function (e) { b.disabled = false; b.innerHTML = icon('send', 16) + ' ดูภาพ & ส่ง LINE'; toast('สร้างภาพไม่สำเร็จ ลองใหม่อีกครั้ง'); });
  }

  var css = document.createElement('style');
  css.textContent = [
    // หัวหน้าเช็คพนักงานรายวัน จัดเป็นกล่องเดียว (ผู้ใช้ขอ 22/11/69): วันที่ + ตัวเลขสรุป · ป้ายสถานะ · ปุ่ม 2 ปุ่มกว้างเท่ากัน
    '.hdhead{display:flex;flex-direction:column;gap:12px;padding:14px 16px;margin-bottom:12px}.hdrow{display:flex;gap:12px;align-items:flex-end;justify-content:space-between;flex-wrap:wrap}',
    '.hdhead .hdlb{display:flex;flex-direction:column;align-items:stretch;gap:4px;font-size:13px;font-weight:600;color:var(--muted);flex:1 1 170px;min-width:0;max-width:240px}.hdhead .hdlb input{width:100%;padding:9px 12px;border:1.5px solid var(--line);border-radius:10px;font:inherit;font-size:15px;color:var(--ink);background:#fff}',
    '.hdstat{display:flex;gap:8px}.hdstat>div{display:flex;flex-direction:column;align-items:center;min-width:78px;padding:6px 12px;border-radius:12px;background:#f1f5f9}.hdstat small{font-size:11.5px;color:var(--muted);line-height:1.2}.hdstat b{font-size:22px;line-height:1.15;color:var(--ink)}.hdstat .lv{background:#fef2f2}.hdstat .lv b{color:#dc2626}',
    '.hdtags{display:flex;flex-wrap:wrap;gap:6px}.hdtags:empty{display:none}.hdbtns{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;max-width:520px}.hdbtns .btn{width:100%;justify-content:center;margin:0;white-space:nowrap;font-size:13.5px;padding-left:8px;padding-right:8px;gap:6px}',
    '.hdfoot{flex-wrap:wrap}.hdadd{flex:0 0 auto}@media (max-width:560px){.hdadd{flex:1 1 100%;justify-content:center}.hdstat>div{min-width:64px;padding:6px 10px}}',
    '.hdbar{flex-wrap:wrap;gap:10px;align-items:center}.hdlb{display:flex;gap:6px;align-items:center;font-weight:600}.hdlb input{padding:7px 10px;border:1.5px solid var(--line);border-radius:10px;font:inherit}',
    '.hdsum{color:var(--muted)}.hdsum b{color:var(--ink)}.hdsum .neg{color:#dc2626}.hdtag{font-size:12.5px;font-weight:700;padding:3px 10px;border-radius:99px;background:#e2e8f0;color:#334155}.hdtag.ok{background:#dcfce7;color:#166534}',
    '.hdgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin-bottom:12px}.hdcard{padding:12px 14px}.hdch{display:flex;justify-content:space-between;gap:8px;margin-bottom:8px}.hdch span{color:var(--muted);white-space:nowrap}.hdch em{color:#dc2626;font-style:normal;font-weight:700}',
    '.hdchips{display:flex;flex-wrap:wrap;gap:6px}.hdchip{border:1.5px solid var(--line);background:#fff;border-radius:99px;padding:6px 12px;font:inherit;font-size:14px;cursor:pointer}.hdchip:hover{border-color:var(--c)}.hdchip.off{background:#fee2e2;border-color:#fca5a5;color:#991b1b;text-decoration:line-through}',
    '.hgnow{padding:10px 12px;border-radius:10px;font-weight:600;margin-bottom:12px}.hgnow.ok{background:#dcfce7;color:#15803d}.hgnow.bad{background:#fee2e2;color:#991b1b}.hgmsg{margin:0 0 10px;color:var(--muted);font-size:13px}',
    '.hgol{margin:6px 0 12px;padding-left:22px;line-height:1.6}.hgol li{margin-bottom:6px}.hgacts{display:flex;gap:8px;flex-wrap:wrap}',
    '.hdcode{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0 2px}.hdcode code{background:#f1f5f9;border:1px solid var(--line);border-radius:8px;padding:7px 10px;font-size:15px;font-weight:700;user-select:all}',
    '.hdcnt{display:flex;gap:8px;align-items:center}.hdcnt input{width:90px;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;font:inherit}',
    '.hdchip.lt{border-color:#f59e0b;background:#fffbeb;color:#92400e}.hdlv div.lt{color:#b45309}.hdcard em.lt{color:#b45309}.hdauto{font-size:11px;color:#64748b;background:#f1f5f9;border-radius:6px;padding:1px 6px;margin-left:4px}',
    '.hdun{border:2px dashed #f59e0b;margin-bottom:12px}.hdun h4{margin:0 0 8px}.hdunr{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}.hdunr span{flex:1;min-width:180px}.hdunr select{padding:6px 8px;border:1.5px solid var(--line);border-radius:8px;font:inherit}',
    '.hdlv{margin-top:8px;border-top:1px dashed var(--line);padding-top:6px}.hdlv div{display:flex;justify-content:space-between;gap:8px;font-size:14px;color:#991b1b;padding:2px 0}',
    '.hdfoot{display:flex;gap:8px;align-items:center;margin-top:8px}.hdnote{flex:1;min-width:0;padding:6px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;font-size:13.5px}',
    '.hdchip.gone{background:#e2e8f0;border-color:#94a3b8;color:#334155;text-decoration:line-through}.hdtypes .hdtrs span{border-style:dashed}.hdtypes .hdtrs input:checked+span{border-color:#334155;background:#e2e8f0;color:#0f172a}',
    '.hdtypes{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}.hdtypes input{position:absolute;opacity:0}.hdtypes span{display:block;padding:8px 12px;border:1.5px solid var(--line);border-radius:99px;cursor:pointer;font-weight:600}.hdtypes input:checked+span{border-color:var(--c);background:color-mix(in srgb,var(--c) 12%,white);color:var(--c)}.hdtypes input:focus-visible+span{outline:2px solid var(--c)}',
    '.hdprev{overflow-x:auto}.hdimgbox{position:fixed;left:-4000px;top:0}',
    '.hdimg{display:inline-block;min-width:1000px;padding:18px;background:#fff;color:#000}.hdt{text-align:center;font-size:24px;font-weight:700;margin-bottom:12px}',
    '.hdbrand{display:flex;align-items:center;gap:12px;padding-bottom:10px;margin-bottom:12px;border-bottom:2px solid #e2e8f0}.hdlogo{height:56px;width:auto}.hdbrand b{display:block;font-size:20px}.hdbrand span{display:block;font-size:14px;color:#475569}',
    '.hdgsum{margin-top:10px;font-size:15px;line-height:1.7}.hdgsum>b{display:block}.hdgsum .hdghi{display:inline-block;background:#fee2e2;color:#b91c1c;font-weight:700;border-radius:6px;padding:0 8px;margin:2px 0}',
    '.hdtab{border-collapse:collapse;width:100%;font-size:15px}.hdtab th{background:' + C_HEAD + ';border:1px solid #000;padding:8px;font-size:16px;white-space:nowrap}.hdtab td{border:1px solid #000;padding:6px 8px;vertical-align:top}',
    '.hdtab .hdr{background:' + C_ROLE + ';font-weight:700;white-space:nowrap}.hdtab .hdc{text-align:center;font-weight:700}.hdtab .hdn{min-width:190px;max-width:300px}.hdtab .hdnt{min-width:150px}.hdtab .hdl{color:#b91c1c;min-width:170px}.hdtab .hdl div{white-space:nowrap}.hdtab .hdrn{color:#b91c1c;white-space:nowrap}',
    '.hdtab tfoot td{background:' + C_FOOT + ';font-size:15px}.hdtab tfoot .hdf1{background:' + C_ROLE + ';font-size:17px}',
    '.hdtab th.hdlth{background:#FFE0B2}.hdtab th.hdnch{background:#E5E7EB}.hdtab th small{display:block;font-size:12px;font-weight:400}',
    '.hdtab .hdlt{color:#C2410C;min-width:120px}.hdtab .hdlt div,.hdtab .hdnc div{white-space:normal;max-width:260px}.hdtab .hdnc{color:#374151;min-width:110px}',
    '.hdx{margin-top:8px;font-size:14px}.hdx b{font-weight:700}',
    '.hdwg{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px;margin-bottom:12px}.hdwb{padding:12px 14px;border-top:5px solid #F97316}.hdwb.nc{border-top-color:#7C3AED}',
    '.hdwh{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 8px;margin-bottom:8px}.hdwh b{font-size:16px}.hdwh b span{color:#C2410C}.hdwb.nc .hdwh b span{color:#6D28D9}.hdwh small{font-size:13px;color:#b45309}',
    '.hdwr{display:grid;grid-template-columns:minmax(110px,1fr) 2fr;gap:6px 10px;align-items:center;padding:8px 0;border-top:1px solid #f1f5f9}.hdwn b{display:block;font-size:15px}.hdwn small{display:block;font-size:12.5px;color:#64748b}',
    '.hdwi{box-sizing:border-box;width:100%;min-height:44px;font-size:16px;padding:8px 10px;border:1.5px solid #cbd5e1;border-radius:8px;font:inherit}.hdwi:focus{outline:2px solid var(--c);outline-offset:1px}',
    '.hdwc{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px}.hdwc button{min-height:36px;padding:4px 12px;border:1px solid #e2e8f0;border-radius:999px;background:#f8fafc;font:inherit;font-size:13.5px;color:#334155;cursor:pointer}.hdwc button:active{background:#e2e8f0}',
    '.hdwc button.on{background:#ffedd5;border-color:#fb923c;color:#9a3412;font-weight:700}.hdwb.nc .hdwc button.on{background:#ede9fe;border-color:#a78bfa;color:#5b21b6}',
    '.hdwnote{margin:0 0 6px;font-size:13px;color:#475569;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:6px 10px}.hdwnote b{color:#15803d}',
    '.hdwok,.hdwno{margin-left:6px;font-size:12px;font-weight:700;border-radius:999px;padding:1px 8px;vertical-align:middle}.hdwok{background:#dcfce7;color:#166534}.hdwno{background:#f1f5f9;color:#475569}',
    '.hdwtools{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:8px;padding-top:8px;border-top:1px dashed #e2e8f0}.hdwtools .link-btn{min-height:36px;font-size:14px}',
    '.hdwe{color:#94a3b8;font-size:14px;padding:6px 0}.hdwhint{margin:-4px 0 8px;font-size:13.5px;color:#475569}',
    '.hdtab .hdwin{box-sizing:border-box;display:block;width:100%;min-width:140px;margin:2px 0 4px;padding:4px 6px;font:inherit;font-size:13px;border:1px dashed #cbd5e1;border-radius:6px;background:#fffbeb}.hdtab .hdwin:placeholder-shown{background:#fff}',
    '@media(max-width:560px){.hdwr{grid-template-columns:1fr}}@media(pointer:coarse){.hdtab .hdwin{font-size:16px;min-height:40px}}'

  ].join('\n');
  document.head.appendChild(css);
})();
