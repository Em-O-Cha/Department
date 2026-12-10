// ==================== ฝ่ายบุคคล — ลงเวลา (ไฟล์จากเครื่องสแกน) ====================
// เมนู "ลงเวลา (เครื่องสแกน)" (h_time) — hr.js เรียก HRTIME.page() · API ใน HrTime.gs
// อ่านไฟล์รายงานจากโปรแกรมเครื่องสแกน (PDF ด้วย pdf.js / Excel ด้วย SheetJS) ในเบราว์เซอร์ → ตรวจ + จับคู่รหัสที่เครื่องกับพนักงาน → บันทึก
// มาสาย เซิร์ฟเวอร์ลงในแท็บการลาให้เป็นข้อมูล (ไม่ต้องอนุมัติ) · ขาดงานตามไฟล์ไม่ลงอัตโนมัติ (24/11/69) HR เลือกเองในตาราง · ลืมสแกน / ออกก่อน ดูได้ในหน้านี้
(function () {
  var T = window.HRTIME = { init: null, ym: '', rows: null, day: '', f: 'all', tab: 'day' };
  var PDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  var PDF_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  var MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function th(iso) { return window.thDay(iso); }
  function on(sel, ev, fn, root) { Array.prototype.forEach.call((root || $('main')).querySelectorAll(sel), function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }
  function load(src) { return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { fail(new Error('โหลดตัวอ่านไฟล์ไม่ได้ — ตรวจอินเทอร์เน็ตแล้วลองใหม่')); }; document.head.appendChild(s); }); }
  function mm(n) { n = Number(n) || 0; return n >= 60 ? Math.floor(n / 60) + ' ชม. ' + (n % 60) + ' น.' : n + ' นาที'; }
  T.reset = function () { T.init = null; T.rows = null; T.ym = ''; T.day = ''; };

  // ---------- อ่านไฟล์ ----------
  var ATT_COLS = [['machineId', /รหัส/], ['name', /ชื่อ/], ['dept', /แผนก/], ['date', /วัน\s*\/\s*เวลา|วันที่/], ['dayStatus', /สถานะ/], ['workTime', /เวลาทำงาน/],
    ['brk', /พัก/], ['otBefore', /OT\s*ก่อน/i], ['otAfter', /OT\s*หลัง/i], ['shift', /เข้า\s*-\s*ออก/], ['early', /ออกก่อน/], ['timeIn', /^เข้า(\s|\[|$)/], ['timeOut', /^ออก(\s|\[|$)/],
    ['late', /^สาย/], ['remark', /remark|หมายเหตุ/i]];
  var RX_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
  function attHeaderCols(line) {   // line = items เรียงตาม x · รวมคำที่ติดกันเป็นวลี แล้วหาว่าแต่ละคอลัมน์อยู่ตรงไหน
    var ph = [];
    line.forEach(function (it) { var p = ph[ph.length - 1]; if (p && it.x - p.x2 < 3.5) { p.s += ' ' + it.s; p.x2 = it.x + it.w; } else ph.push({ s: it.s, x: it.x, x2: it.x + it.w }); });
    var cols = {};
    ph.forEach(function (p) { var s = p.s.trim(); for (var i = 0; i < ATT_COLS.length; i++) { var k = ATT_COLS[i][0]; if (!cols[k] && ATT_COLS[i][1].test(s)) { cols[k] = (p.x + p.x2) / 2; break; } } });
    return cols.machineId != null && cols.date != null && cols.name != null ? cols : null;
  }
  function attLines(items) {   // จัดกลุ่มตามบรรทัด (y ใกล้กัน) บนลงล่าง
    var ls = [];
    items.filter(function (it) { return String(it.s).trim(); }).sort(function (a, b) { return b.y - a.y || a.x - b.x; }).forEach(function (it) {
      var l = ls[ls.length - 1];
      if (l && Math.abs(l.y - it.y) <= 2.5) l.items.push(it); else ls.push({ y: it.y, items: [it] });
    });
    ls.forEach(function (l) { l.items.sort(function (a, b) { return a.x - b.x; }); });
    return ls;
  }
  function attDate(s) {
    var m = String(s).trim().match(RX_DATE); if (!m) return '';
    var a = +m[1], b = +m[2], y = +m[3]; if (y > 2400) y -= 543;
    var mo = a, d = b; if (a > 12) { d = a; mo = b; }   // รายงานเครื่องสแกนเป็น เดือน/วัน/ปี · ถ้าตัวแรกเกิน 12 = วัน/เดือน
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
  }
  function attMin(s) { var m = String(s || '').match(/(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : 0; }
  function attHHMM(s) { var m = String(s || '').match(/(\d{1,2}):(\d{2})/); return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : ''; }
  // cols = ตำแหน่งคอลัมน์ (จากหัวตาราง หน้าแรก ใช้ต่อกับหน้าถัดไปที่ไม่มีหัว) · คืน { cols, rows }
  function attParsePage(items, cols) {
    var out = [];
    attLines(items).forEach(function (l) {
      var hc = attHeaderCols(l.items); if (hc) { cols = hc; return; }
      if (!cols || !l.items.some(function (it) { return RX_DATE.test(String(it.s).trim()); })) return;
      var keys = Object.keys(cols), v = {};
      l.items.forEach(function (it) {
        var c = it.x + it.w / 2, best = null, bd = 1e9;
        keys.forEach(function (k) { var dd = Math.abs(cols[k] - c); if (dd < bd) { bd = dd; best = k; } });
        v[best] = (v[best] ? v[best] + ' ' : '') + String(it.s).trim();
      });
      var row = attRow(v); if (row) out.push(row);
    });
    return { cols: cols, rows: out };
  }
  function attRow(v) {   // ค่าดิบตามคอลัมน์ → แถวลงเวลา (ข้ามแถวรหัสว่างในเครื่อง)
    var mid = String(v.machineId || '').replace(/\D/g, ''), date = attDate(v.date || ''), name = String(v.name || '').replace(/\s+/g, ' ').trim();
    if (!mid || !date) return null;
    if (!name || name === mid || /start department/i.test(String(v.dept || ''))) return null;
    return { machineId: mid, name: name, dept: String(v.dept || '').trim(), date: date, dayStatus: String(v.dayStatus || '').trim(), shift: String(v.shift || '').replace(/\s+/g, ' ').trim(),
      timeIn: attHHMM(v.timeIn), timeOut: attHHMM(v.timeOut), workTime: attHHMM(v.workTime), lateMin: attMin(v.late), earlyMin: attMin(v.early),
      otBefore: attHHMM(v.otBefore), otAfter: attHHMM(v.otAfter), remark: String(v.remark || '').trim() };
  }
  function readPdf(file) {
    var ready = window.pdfjsLib ? Promise.resolve() : load(PDF_URL).then(function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER; });
    return ready.then(function () { return file.arrayBuffer(); }).then(function (buf) { return window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise; }).then(function (doc) {
      var rows = [], cols = null, chain = Promise.resolve();
      for (var i = 1; i <= doc.numPages; i++) (function (n) {
        chain = chain.then(function () { return doc.getPage(n); }).then(function (pg) {
          var vp = pg.getViewport({ scale: 1 });   // หน้ากระดาษแนวนอน (หมุน) → แปลงเป็นพิกัดที่เห็นจริง
          return pg.getTextContent().then(function (tc) {
            var items = tc.items.map(function (t) { var m = window.pdfjsLib.Util.transform(vp.transform, t.transform); return { x: m[4], y: -m[5], w: t.width, s: t.str }; });
            var r = attParsePage(items, cols); cols = r.cols; rows = rows.concat(r.rows);
          });
        });
      })(i);
      return chain.then(function () { if (!cols) throw new Error('ไม่พบหัวตาราง "รหัสที่เครื่อง / ชื่อพนักงาน / วัน/เวลา" ในไฟล์'); return rows; });
    });
  }
  // Excel: หาแถวหัวตารางจากชื่อคอลัมน์แบบเดียวกับ PDF (ยังไม่เคยเห็นไฟล์ Excel จริง — ถ้าอ่านไม่ได้ให้ส่งไฟล์มาปรับ)
  function cellStr(v, key) {
    if (v instanceof Date) {
      if (key === 'date') return (v.getMonth() + 1) + '/' + v.getDate() + '/' + v.getFullYear();
      return ('0' + v.getHours()).slice(-2) + ':' + ('0' + v.getMinutes()).slice(-2);
    }
    if (typeof v === 'number' && key !== 'machineId' && v > 0 && v < 1) { var t = Math.round(v * 1440); return ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + t % 60).slice(-2); }
    return v == null ? '' : String(v);
  }
  function readXlsx(file) {
    var ready = window.XLSX ? Promise.resolve() : load(XLSX_URL);
    return ready.then(function () { return file.arrayBuffer(); }).then(function (buf) {
      var wb = window.XLSX.read(buf, { type: 'array', cellDates: true }), rows = [];
      wb.SheetNames.forEach(function (sn) {
        var aoa = window.XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' }), map = null;
        aoa.forEach(function (r) {
          if (!map) {
            var m = {};
            r.forEach(function (c, i) { var s = String(c).trim(); for (var j = 0; j < ATT_COLS.length; j++) { var k = ATT_COLS[j][0]; if (m[k] == null && ATT_COLS[j][1].test(s)) { m[k] = i; break; } } });
            if (m.machineId != null && m.date != null && m.name != null) map = m;
            return;
          }
          var v = {}; Object.keys(map).forEach(function (k) { v[k] = cellStr(r[map[k]], k); });
          var row = attRow(v); if (row) rows.push(row);
        });
      });
      if (!rows.length) throw new Error('ไม่พบข้อมูลลงเวลาในไฟล์ Excel (หาหัวคอลัมน์ "รหัสที่เครื่อง / ชื่อพนักงาน / วัน/เวลา" ไม่เจอ)');
      return rows;
    });
  }

  // ---------- จับคู่รหัสที่เครื่อง → พนักงาน ----------
  function norm(s) { return String(s || '').toLowerCase().replace(/^(นาย|นางสาว|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|miss\.?|mrs\.?|mr\.?|ms\.?)\s*/i, '').replace(/[\s.()\-_,]/g, ''); }
  function guess(r) {
    var main = r.name.replace(/\(.*$/, ''), nick = (r.name.match(/\(([^)]*)/) || [])[1] || '', P = T.init.people.filter(function (p) { return !p.out; });
    var a = P.filter(function (p) { return norm(p.name) && norm(p.name) === norm(main); });
    if (a.length === 1) return a[0].id;
    if (nick) { a = P.filter(function (p) { return p.nick && norm(p.nick) === norm(nick); }); if (a.length === 1) return a[0].id; }
    a = P.filter(function (p) { var n = norm(p.name); return n.length > 3 && (n.indexOf(norm(main)) >= 0 || norm(main).indexOf(n) >= 0); });
    return a.length === 1 ? a[0].id : '';
  }
  function person(id) { return T.init.people.filter(function (p) { return p.id === id; })[0]; }
  function pLabel(p) { return p.name + (p.nick ? ' (' + p.nick + ')' : '') + (p.job ? ' · Job' : ''); }

  // ---------- โหลด ----------
  function ymNow() { return (T.init ? T.init.today : new Date().toISOString()).slice(0, 7); }
  function endOf(ym) { var p = ym.split('-'); return ym + '-' + ('0' + new Date(+p[0], +p[1], 0).getDate()).slice(-2); }
  // เปิดหน้าเร็ว (ผู้ใช้ถาม 1/12/69 ว่าทำไมโหลดช้า): เก็บผลล่าสุดของเดือนที่ดูไว้ในเครื่อง → โชว์ทันที แล้วดึงของใหม่เงียบ ๆ
  // (หลังมีคนสแกนหน้า ตารางลงเวลาเปลี่ยน → ครั้งแรกเซิร์ฟเวอร์ต้องอ่านชีตใหม่ + อัปเดตสำเนา Supabase ราว 5–8 วินาที) · ล้างเมื่อออกจากระบบ
  var LSK = 'hrt_c_v1';
  function lsGet() { try { return JSON.parse(localStorage.getItem(LSK) || 'null'); } catch (e) { return null; } }
  function lsPut() { try { localStorage.setItem(LSK, JSON.stringify({ ym: T.ym, rows: T.rows, facePh: T.facePh || {}, noScan: T.noScan || {}, why: T.why || {}, whyList: T.whyList || null, init: T.init, at: Date.now() })); } catch (e) { try { localStorage.removeItem(LSK); } catch (e2) {} } }
  function applyList(r, ym) {
    T.rows = r.rows; if (T.init) T.init.map = r.map; T.facePh = r.facePh || {}; T.noScan = r.noScan || {}; T.why = r.why || {}; if (r.whyList) T.whyList = r.whyList;
    var days = uniqDays(); if (days.indexOf(T.day) < 0) T.day = days[days.length - 1] || '';
    lsPut();
  }
  function loadMonth(ym, pre) {
    var c = lsGet(), quick = c && c.ym === ym && c.rows && T.init;
    T.ym = ym;
    if (quick) { T.rows = c.rows; T.facePh = c.facePh || {}; T.noScan = c.noScan || {}; T.why = c.why || {}; if (c.whyList) T.whyList = c.whyList; var dd = uniqDays(); if (dd.indexOf(T.day) < 0) T.day = dd[dd.length - 1] || ''; T.stale = true; render(); }
    else { T.rows = null; render(); }
    if (quick) call.quiet = true;
    var pr = pre || call('hrTimeList', state.token, ym + '-01', endOf(ym)); call.quiet = false;
    return pr.then(function (r) {
      T.stale = false;
      if (!r.ok) { if (!quick) toast(r.error); return; }
      if (T.ym !== ym) return;
      var same = quick && JSON.stringify(r.rows) === JSON.stringify(T.rows) && JSON.stringify(r.noScan || {}) === JSON.stringify(T.noScan || {}) && JSON.stringify(r.why || {}) === JSON.stringify(T.why || {});
      applyList(r, ym);
      if (window.HRM && HRM.synced) HRM.synced();
      if (same) return;
      if (quick && window.HRM && HRM.busy && HRM.busy()) return;
      render();
    }).catch(function (e) { T.stale = false; if (!quick) onServerError(e); });
  }
  // รีเฟรชอัตโนมัติทุก 5 วินาที (hr.js hrTick, ผู้ใช้ขอ 30/11/69): ดึงเดือนที่เปิดอยู่เงียบ ๆ · วาดใหม่เมื่อข้อมูลเปลี่ยน (เช่น มีคนสแกนหน้าเข้างาน)
  T.refresh = function () {
    if (T.rows && T.day && state.page === 'h_time') loadFails(T.day, true);
    if (!T.rows || !T.ym || T.busy || state.page !== 'h_time') return;
    var ym = T.ym; T.busy = true; call.quiet = true;
    var pr = call('hrTimeList', state.token, ym + '-01', endOf(ym)); call.quiet = false;
    pr.then(function (r) {
      T.busy = false;
      if (r && r.ok && state.page === 'h_time' && window.HRM && HRM.synced) HRM.synced();
      if (!r || !r.ok || T.ym !== ym || state.page !== 'h_time' || JSON.stringify(r.rows) === JSON.stringify(T.rows) && JSON.stringify(r.noScan || {}) === JSON.stringify(T.noScan || {}) && JSON.stringify(r.why || {}) === JSON.stringify(T.why || {})) return;
      if (window.HRM && HRM.synced) HRM.synced();
      if (window.HRM && HRM.busy && HRM.busy()) return;
      var follow = T.day === (uniqDays().slice(-1)[0] || '');   // ดูวันล่าสุดอยู่ → ตามไปวันใหม่ถ้ามี
      T.rows = r.rows; T.init.map = r.map; T.facePh = r.facePh || {}; T.noScan = r.noScan || {}; T.why = r.why || {}; if (r.whyList) T.whyList = r.whyList; lsPut();
      var days = uniqDays(); if (days.indexOf(T.day) < 0 || follow) T.day = days[days.length - 1] || '';
      var y = window.scrollY; render(); if (HRM.synced) HRM.synced(); window.scrollTo(0, y);
    }, function () { T.busy = false; });
  };
  var MONL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  function ymLabel(ym) { var p = ym.split('-'); return MONL[+p[1] - 1] + ' ' + (+p[0] + 543); }
  function monthOpts() {   // 24 เดือนย้อนหลังถึงเดือนนี้ (พ.ศ.) · UX 28/11/69: เดิม input type=month โชว์ภาษาอังกฤษ / ค.ศ. ตามเครื่อง
    var now = ymNow().split('-'), y = +now[0], m = +now[1], out = [];
    for (var i = 0; i < 24; i++) { out.push(y + '-' + ('0' + m).slice(-2)); if (--m < 1) { m = 12; y--; } }
    if (T.ym && out.indexOf(T.ym) < 0) out.unshift(T.ym);
    return out.map(function (k) { return '<option value="' + k + '"' + (k === T.ym ? ' selected' : '') + '>' + ymLabel(k) + '</option>'; }).join('');
  }
  function uniqDays() { return (T.rows || []).map(function (r) { return r.date; }).concat(Object.keys(T.noScan || {})).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(); }
  T.page = function () {
    if (!T.init) {
      // โหลดรายชื่อ (hrTimeInit) กับข้อมูลเดือน (hrTimeList) พร้อมกัน · มีของเก่าในเครื่อง = โชว์ทันที
      var ym0 = T.ym || ymNow(), c = lsGet(), pl = call('hrTimeList', state.token, ym0 + '-01', endOf(ym0));
      if (c && c.init && c.ym === ym0) { T.init = c.init; loadMonth(ym0, pl); call.quiet = true; var pi = call('hrTimeInit', state.token); call.quiet = false; pi.then(function (r) { if (r && r.ok !== false) { var m = T.init.map; T.init = r; if (!r.map) T.init.map = m; } }).catch(function () {}); return; }
      $('main').innerHTML = '<h3>ลงเวลาเข้า-ออก</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด…</div>';
      return call('hrTimeInit', state.token).then(function (r) { T.init = r; loadMonth(ym0, pl); }).catch(onServerError);
    }
    render();
  };

  // ---------- หน้า ----------
  var FILTERS = [['all', 'ทั้งหมด'], ['late', 'มาสาย'], ['absent', 'ขาดงาน'], ['miss', 'ไม่ลงเวลา'], ['early', 'ออกก่อน'], ['nomap', 'ยังไม่จับคู่']];
  var KINDS = [['', 'ตามไฟล์เครื่องสแกน'], ['ok', 'มาทำงาน'], ['absent', 'ขาดงาน'], ['sick', 'ลาป่วย'], ['personal', 'ลากิจ'], ['vacation', 'ลาพักร้อน'], ['other', 'ลาอื่นๆ']];
  function kindLabel(k) { var x = KINDS.filter(function (a) { return a[0] === k; })[0]; return x ? x[1] : ''; }
  function isAbsent(r) { return r.kind ? r.kind === 'absent' : /ขาดงาน/.test(r.remark); }
  function isLeave(r) { return ['sick', 'personal', 'vacation', 'other'].indexOf(r.kind) >= 0; }
  function isMiss(r) { return /ไม่สแกน/.test(r.remark) || noT(r).bad; }
  // ไม่มีเวลาเข้า / ออก ในวันทำงาน (ผู้ใช้ขอ 8/12/69: ทำสัญลักษณ์ที่แถวให้เห็นชัด) · วันนี้ยังไม่ลงออก = รอ (สีเทา) ไม่ใช่ผิด
  function noT(r) {
    var x = { i: false, o: false, bad: false, wait: false };
    if (!r || (r.dayStatus === 'วันหยุด' && r.kind !== 'ok') || isAbsent(r) || isLeave(r) || undecided(r)) return x;
    x.i = !r.timeIn; x.o = !r.timeOut;
    var today = T.init && T.init.today ? String(T.init.today).slice(0, 10) : '';
    x.wait = x.o && !x.i && r.date === today && nowHM() < OUT_CUT;   // วันนี้ก่อน 20:15 น. ยังไม่ลงออก = ไม่แสดงอะไร · เลย 20:15 แล้ว = แดง (ผู้ใช้ขอ 9/12/69)
    x.bad = x.i || (x.o && !x.wait);
    return x;
  }
  var OUT_CUT = '20:15';   // เวลาที่เริ่มถือว่า "ไม่ลงเวลาออก" ของวันนี้
  function nowHM() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function shiftEnd(r) {   // เวลาเลิกงานของแถว เช่น shift "07:00-18:00" → 18:00 · ไม่มีกะ = 18:00
    var m = String(r.shift || '').match(/(\d{1,2})[:.](\d{2})\s*$/);
    return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '18:00';
  }
  function tcell(r, k) {
    var v = k === 'i' ? r.timeIn : r.timeOut, n = noT(r);
    if (v) return esc(v);
    if (n[k]) return k === 'o' && n.wait ? '–' : '<span class="htnt" title="ไม่มีเวลา' + (k === 'i' ? 'เข้า' : 'ออก') + '">⚠ ไม่มี</span>';
    return '–';
  }
  // ใบหน้าผ่านแบบเฉียดเส้น (ผู้ใช้ขอ 1/12/69): ผ่าน ≥ 70% แต่ต่ำกว่า 76% (หรือรายการเก่าที่ผ่านด้วยเกณฑ์เดิม) → ธงแดงให้ HR เทียบรูปด้วยตา
  var FLAG_SC = 66;   // ผู้ใช้ขอ 7/12/69: ธงแดงเมื่อหน้าตรงไม่เกิน 65% (ผ่านได้ตั้งแต่ 55%)
  function faceParts(r) { return (r.parts || [r]).filter(function (p) { return p.machineId === 'ใบหน้า'; }); }
  function faceLow(r) {
    var a = [];
    faceParts(r).forEach(function (p) {
      [['in', 'เข้า', p.timeIn, p.inScore, p.inPhoto], ['out', 'ออก', p.timeOut, p.outScore, p.outPhoto]].forEach(function (k) {
        var sc = Number(k[3]); if (k[2] && sc > 0 && sc < FLAG_SC) a.push({ k: k[0], lab: k[1], sc: sc, ph: k[4], row: p });
      });
    });
    return a;
  }
  function pass(r, f) {
    if (f === 'flag') return faceLow(r).length > 0;
    return f === 'all' || (f === 'late' && r.lateMin > 0) || (f === 'absent' && isAbsent(r)) || (f === 'miss' && isMiss(r)) || (f === 'early' && r.earlyMin > 0) || (f === 'nomap' && !r.empId);
  }
  // ป้ายสถานะ (สี + ไอคอน + คำ · ไม่ใช้สีอย่างเดียว) · UX 28/11/69
  // เหตุผลมาสาย (ผู้ใช้ขอ 10/12/69: ใส่ในหน้าแก้ลงเวลาได้เหมือนหน้าเช็คพนักงานรายวัน) — เก็บที่เดียวกับหน้าเช็คพนักงานรายวัน (hr_daily day.why)
  var WHY_L = ['ฝนตกหนักทำให้รถติด', 'เกิดอุบัติเหตุบนท้องถนนทำให้รถติด', 'รถติดไม่ทราบสาเหตุ', 'เกิดอุบัติเหตุระหว่างมาทำงาน', 'รถเสีย-รถพัง ระหว่างมาทำงาน'];
  function whyListL() { return (T.whyList && T.whyList.l || WHY_L).slice(); }
  function whyOk(v) { return !!v && whyListL().indexOf(v) >= 0; }
  function lateWhy(r) { var w = T.why && T.why[r.date], o = w && r.empId && w[r.empId]; return (o && o.l) || ''; }
  function pill(cls, t) { return '<span class="htp ' + cls + '">' + t + '</span>'; }
  function undecided(r) { return !r.kind && /ขาดงาน/.test(r.remark); }
  function pills(r) {
    var a = [];
    faceLow(r).forEach(function (x) { a.push(pill('flag', '🚩 หน้าตรง' + x.lab + ' ' + x.sc + '% · ตรวจรูป')); });
    if (r.kind) a.push(r.kind === 'ok' ? pill('ok', '✓ มาทำงาน') : r.kind === 'absent' ? pill('bad', '✕ ขาดงาน') : pill('lv', '🗓 ' + esc(kindLabel(r.kind))));
    else if (r.dayStatus === 'วันหยุด') a.push(pill('off', 'วันหยุด'));
    else if (undecided(r)) a.push(pill('wait', '⏳ ไม่มีสแกน · รอ HR เลือก ขาด / ลา'));
    if (Number(r.lateMin) > 0 && !isLeave(r) && r.kind !== 'absent') { var lw = lateWhy(r); a.push(pill('late', '⏰ สาย ' + mm(r.lateMin) + (lw ? ' · ' + esc(lw) : ''))); if (lw && whyOk(lw)) a.push(pill('ok', '✓ ไม่นับสาย')); }
    if (Number(r.earlyMin) > 0 && !isLeave(r) && r.kind !== 'absent') a.push(pill('warn', '↩ ออกก่อน ' + mm(r.earlyMin)));
    var nt = noT(r);
    if (nt.bad) a.push(pill('bad', '⚠ ไม่ลงเวลา' + (nt.i && nt.o ? 'เข้า-ออก' : nt.i ? 'เข้า' : 'ออก')));
    else if (isMiss(r) && !r.kind) a.push(pill('warn', '⚠ ' + esc((r.remark.match(/ไม่สแกน\S*/) || ['ลืมสแกน'])[0])));
    var rest = String(r.remark || '').replace(/มาสาย|ขาดงาน|ไม่สแกน\S*|ออกก่อน/g, '').replace(/^[\s,·/]+|[\s,·/]+$/g, '');
    if (rest) a.push('<span class="htrm">' + esc(rest) + '</span>');
    if (r.editedAt) a.push(pill('edit', '✎ HR แก้แล้ว'));
    return a.join(' ');
  }
  function who(r) { var p = r.empId && person(r.empId); return p ? '<b>' + esc(p.name) + '</b>' + (p.nick ? ' <small>(' + esc(p.nick) + ')</small>' : '') + (p.job ? ' <small class="htjob">Job</small>' : '') : '<b>' + esc(r.name) + '</b> <small class="htnomap">ยังไม่จับคู่</small>'; }
  function mid(r) { if (r.parts) return r.parts.map(function (p) { return '<span class="htsrc">' + esc(srcTag(p)) + '</span>'; }).join(' '); return r.machineId === 'ใบหน้า' ? '<span class="htface" title="ลงเวลาด้วยใบหน้าผ่าน LINE">📷 ใบหน้า</span>' : esc(r.machineId); }
  function rowCls(r) { return (r.dayStatus === 'วันหยุด' && !r.kind ? 'off' : isAbsent(r) ? 'abs' : isLeave(r) ? 'lv' : r.lateMin > 0 ? 'late' : isMiss(r) || r.earlyMin > 0 ? 'mis' : '') + (noT(r).bad ? ' nt' : ''); }
  // กล่องสิ่งที่ HR ต้องทำ (เด่นด้านบนตาราง) · UX 28/11/69: เดิมเป็นตัวเทาเล็กท้ายตาราง
  // คนที่ลงทะเบียนแล้วแต่ไม่มีชื่อลงเวลาวันนั้นเลย (ผู้ใช้ขอ 9/12/69) · วันนี้ = ซ่อนคนที่ยังไม่ถึงเวลาเข้างานของตัวเอง
  function noScanOf(d) { var hm = nowHM(); return ((T.noScan || {})[d] || []).filter(function (p) { return !p.inT || p.inT <= hm; }); }
  function noScanHtml(d) {
    var l = noScanOf(d); if (!l.length) return '';
    return '<div class="htnote ns"><div class="htnsh">👤 <b>' + l.length + ' คน</b> ลงทะเบียนลงเวลาแล้ว แต่ <b>ไม่มีชื่อลงเวลา</b>' + ' ' + (d === String(T.init && T.init.today || '').slice(0, 10) ? 'วันนี้' : 'วันที่ ' + th(d)) + ' และไม่มีใบลา</div>'
      + '<div class="htnsl">' + l.map(function (p) {
        return '<span class="htnsp">' + esc(p.nick || p.name) + (p.nick && p.name ? ' <small>' + esc(p.name) + '</small>' : '') + (p.job ? ' <i>Job</i>' : '') + (!p.face && !p.finger ? ' <em>ยังไม่ลงทะเบียนใบหน้า</em>' : '') + '</span>';
      }).join('') + '</div><div class="htnsn">ถ้าลาหรือขาดงาน ให้ลงในหน้าการลา · ถ้ามาทำงานแต่ลืมลงเวลา ให้คนนั้นสแกนหน้า หรือแจ้ง HR</div></div>';
  }
  // ใครสแกนหน้าไม่ผ่าน เพราะอะไร (ผู้ใช้ขอ 10/12/69) — จากประวัติการใช้งานหน้าลงเวลา (hrClockFailList) · โหลดเงียบ ๆ ทุก 5 วินาที
  T.fails = {}; T.failAt = {};
  function failKind(k) { return k === 'in' ? 'เข้างาน' : k === 'out' ? 'ออกงาน' : 'เปิดหน้า'; }
  // หมวดสาเหตุ (ผู้ใช้ขอ 10/12/69: ไม่ใช่แค่สแกนหน้าไม่ผ่าน รวมระบบที่ทำให้สแกนไม่ได้ด้วย)
  function failCat(f) {
    var w = f.why + ' ' + f.more;
    if (/^กดยกเลิกเอง/.test(f.why)) return ['✋', 'กดยกเลิกเอง', 'c'];
    if (/LINE|เน็ต|ส่งข้อมูล|เปิดกล้อง|ระบบตรวจใบหน้า|โหลด/.test(f.why)) return ['⚙️', 'ระบบ / มือถือมีปัญหา', 's'];
    if (/GPS|ตำแหน่ง|พื้นที่/.test(w)) return ['📍', 'ตำแหน่ง', 'g'];
    if (/หน้า/.test(w)) return ['📷', 'สแกนหน้าไม่ผ่าน', 'f'];
    return ['⚙️', 'ระบบไม่รับ', 's'];
  }
  function maxT(a) { return a.filter(String).sort().pop() || ''; }
  function failHtml(d) {
    var r = T.fails[d]; if (!r || !r.people) return '';
    var today = d === String(T.init && T.init.today || '').slice(0, 10), rows = view().filter(function (x) { return x.date === d; });
    var ps = [];
    // แยกเข้า / ออก (10/12/69: เปิดหน้าลงเวลาซ้ำหลังเข้างานแล้ว เช่น ดูประวัติ ไม่ใช่ "ยังไม่ได้ลงเวลา")
    var pm = {}, plist = [];   // คนเดียวกันมาจากหลายบัญชี (HR เลือกชื่อให้บัญชี LINE) → รวมเป็นกล่องเดียว
    r.people.forEach(function (p0) {
      var ln = !p0.empId && (T.hfLink || {})[d + '|' + p0.lineName];
      if (ln) { p0 = JSON.parse(JSON.stringify(p0)); p0.empId = ln.emp; p0.hr = [ln.k]; }
      var k = p0.empId || 'L' + plist.length, o = pm[k];
      if (!o) { o = pm[k] = JSON.parse(JSON.stringify(p0)); plist.push(o); return; }
      o.fails = o.fails.concat(p0.fails).sort(function (a, b) { return a.t < b.t ? -1 : a.t > b.t ? 1 : 0; }); o.visits = o.visits.concat(p0.visits).sort();
      o.okIn = [o.okIn, p0.okIn].filter(String).sort()[0] || ''; o.okOut = maxT([o.okOut, p0.okOut]); o.hr = (o.hr || []).concat(p0.hr || []);
    });
    plist.forEach(function (p) {
      var my = p.empId ? rows.filter(function (x) { return x.empId === p.empId; }) : [];
      var inT = [p.okIn].concat(my.map(function (x) { return x.timeIn || ''; })).filter(String).sort()[0] || '';
      var outT = maxT([p.okOut].concat(my.map(function (x) { return x.timeOut || ''; })));
      var fIn = p.fails.filter(function (f) { return f.kind !== 'out'; }), fOut = p.fails.filter(function (f) { return f.kind === 'out'; });
      var lastOut = fOut.length ? fOut[fOut.length - 1].t : '';
      var opens = !inT && !outT ? (p.visits || []) : [];
      var needIn = (fIn.length || opens.length) && !inT && !outT;
      var needOut = !!lastOut && !(outT && outT >= lastOut);
      var byHr = !!(p.hr && p.hr.length) || my.some(function (x) { return /HR บันทึกเวลา/.test(x.remark || ''); });
      if (!p.fails.length && !opens.length && !byHr) return;   // เปิดหน้าแล้วลงเวลาได้ = ปกติ · HR ลงให้แล้วยังแสดงพร้อมเวลา
      ps.push({ p: p, done: !needIn && !needOut, needIn: needIn, needOut: needOut, inT: inT, outT: outT, opens: opens, byHr: byHr,
        defT: needIn ? ((fIn[fIn.length - 1] || {}).t || opens[opens.length - 1] || '') : lastOut });
    });
    ps.sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0); });
    T.hfm = ps; T.hfDay = d;
    var since = d < '2026-12-10' ? ' · สาเหตุจากมือถือเริ่มบันทึกวันที่ 10 ธ.ค. 69' : '';
    if (!ps.length) return '<div class="htnote hf none">✓ ' + (today ? 'วันนี้' : 'วันที่ ' + th(d)) + 'ไม่มีใครลงเวลาไม่สำเร็จ<small> (สแกนหน้าไม่ผ่าน / ระบบหรือมือถือมีปัญหา / GPS)' + since + '</small></div>';
    var wait = ps.filter(function (x) { return !x.done; }).length, cnt = {};
    ps.forEach(function (x) { if (!x.done) x.p.fails.forEach(function (f) { var c = failCat(f); cnt[c[1]] = (cnt[c[1]] || 0) + 1; }); });
    return '<div class="htnote hf' + (wait ? '' : ' ok') + '"><div class="hfh">⚠️ <b>ลงเวลาไม่สำเร็จ' + (today ? 'วันนี้' : ' วันที่ ' + th(d)) + ' ' + ps.length + ' คน</b>'
      + (wait ? ' · <span class="hfw">ยังลงเวลาไม่ได้ ' + wait + ' คน</span>' : ' · ลงเวลาได้แล้วทุกคน') + '<div class="hfsub">รวมทุกสาเหตุ: สแกนหน้าไม่ผ่าน · ระบบ / มือถือมีปัญหา (ยืนยัน LINE ไม่ได้ เน็ตหลุด เปิดกล้องไม่ได้) · GPS · เปิดหน้าแล้วลงเวลาไม่ได้' + since + '</div></div>'
      + ps.map(function (x) {
        var p = x.p, pe = p.empId && person(p.empId), nm = pe ? pe.name : (p.name || (p.lineName ? 'LINE: ' + p.lineName : 'ไม่ทราบชื่อ')), nick = pe ? pe.nick : '';
        var fl = p.fails.slice(-3).reverse();
        return '<div class="hfp' + (x.done ? ' done' : '') + '"><div class="hfn"><b>' + esc(nick || nm) + '</b>' + (nick ? ' <small>' + esc(nm) + '</small>' : '') + (!p.empId ? ' <small>(ยังไม่ได้ลงทะเบียนใบหน้า)</small>' : '')
          + ' <span class="hft ' + (x.done ? 'g' : 'r') + '">' + (x.done ? '✓ ลงเวลาได้แล้ว' : x.needIn ? '✕ ยังไม่ได้ลงเวลาเข้า' : '✕ ยังไม่ได้ลงเวลาออก') + '</span>'
          + (x.inT || x.outT ? ' <span class="hfc g">' + [x.inT ? 'เข้า ' + esc(x.inT) : '', x.outT ? 'ออก ' + esc(x.outT) : ''].filter(String).join(' · ') + ' น.' + (x.byHr ? ' · HR บันทึกให้' : '') + '</span>' : '')
          + (p.fails.length > 1 ? ' <span class="hfc">ไม่สำเร็จ ' + p.fails.length + ' ครั้ง</span>' : '') + '</div>'
          + (x.opens.length ? '<div class="hfl"><span class="hfk o">🕐 เปิดหน้าลงเวลา</span> <b>เปิดหน้าลงเวลาแล้ว ' + x.opens.slice(-4).map(esc).join(', ') + ' น. แต่ยังไม่ได้ลงเวลา</b> <small>ยังไม่ได้กดสแกน หรือหน้าค้างก่อนกด</small></div>' : '')
          + fl.map(function (f) { var c = failCat(f); return '<div class="hfl"><span class="hfk ' + c[2] + '">' + c[0] + ' ' + c[1] + '</span> <span class="hftm">' + esc(f.t) + ' น.' + (f.kind === 'open' ? '' : ' · ' + failKind(f.kind)) + '</span> <b>' + esc(f.why) + '</b>' + (f.more ? ' <small>' + esc(f.more) + '</small>' : '') + '</div>'; }).join('')
          + (p.fails.length > 3 ? '<div class="hfl"><small>และอีก ' + (p.fails.length - 3) + ' ครั้งก่อนหน้า</small></div>' : '')
          + (x.done ? '' : '<div class="hfact"><button type="button" class="btn btn-sm btn-primary hfbtn" data-hfm="' + ps.indexOf(x) + '">🕐 HR ลงเวลา' + (x.needIn ? 'เข้า' : 'ออก') + 'ให้</button></div>') + '</div>';
      }).join('')
      + '<div class="htnsn">' + (wait ? 'คนที่ยังลงเวลาไม่ได้: ให้ลองใหม่ตามสาเหตุ หรือกดปุ่ม "HR ลงเวลาให้" · ' : '') + 'ประวัติทั้งหมดอยู่ที่ ตั้งค่า → ลงเวลาด้วยใบหน้า ข้อ 5</div></div>';
  }
  function loadFails(d, force) {
    if (!d || T.tab !== 'day' || state.page !== 'h_time' || T.failBusy) return;
    if (!force && T.failAt[d] && Date.now() - T.failAt[d] < 4000) return;
    T.failBusy = true; T.failAt[d] = Date.now(); call.quiet = true;
    var pr = call('hrClockFailList', state.token, d); call.quiet = false;
    pr.then(function (r) {
      T.failBusy = false;
      if (!r || !r.ok) return;
      var same = JSON.stringify(r.people) === JSON.stringify((T.fails[d] || {}).people);
      T.fails[d] = r;
      if (!same && T.day === d && $('htFail')) $('htFail').innerHTML = failHtml(d);
    }, function () { T.failBusy = false; });
  }
  // HR ลงเวลาให้คนที่ลงเวลาไม่สำเร็จ (ผู้ใช้ขอ 10/12/69) → hrTimeManual · บันทึกแล้วกล่องขึ้นเวลาเข้า / ออก
  function manualDialog(x) {
    if (!x) return;
    var p = x.p, d = T.hfDay, pe = p.empId && person(p.empId), nm = pe ? (pe.nick ? pe.nick + ' · ' : '') + pe.name : (p.name || (p.lineName ? 'LINE: ' + p.lineName : 'ไม่ทราบชื่อ'));
    var kind = x.needIn ? 'in' : 'out', defT = x.defT || (d === String(T.init && T.init.today || '').slice(0, 10) ? nowHM() : '');
    var pick = p.empId ? '' : '<div class="pf full"><label for="hmEmp">พนักงานคนนี้คือ *</label><select id="hmEmp"><option value="">— เลือกชื่อพนักงาน —</option>'
      + mapOpts().map(function (o) { return '<option value="' + esc(o.id) + '">' + esc((o.nick ? o.nick + ' · ' : '') + o.name) + (o.job ? ' (Job)' : '') + '</option>'; }).join('') + '</select></div>';
    openModal({ color: state.dept.color, icon: 'cal', title: 'HR ลงเวลาให้ · ' + nm, sub: th(d),
      body: (p.empId ? '' : '<p class="htmg" style="margin-top:0">บัญชี LINE นี้ยังไม่ได้ลงทะเบียนใบหน้า — เลือกชื่อพนักงานก่อน</p>')
        + (x.inT || x.outT ? '<p class="muted" style="margin-top:0">ตอนนี้มีเวลา: ' + [x.inT ? 'เข้า ' + esc(x.inT) : '', x.outT ? 'ออก ' + esc(x.outT) : ''].filter(String).join(' · ') + ' น.</p>' : '')
        + '<div class="pform">' + pick
        + '<div class="pf full"><label>ลงเวลาอะไร *</label><div class="hmk" role="radiogroup">'
        + '<label><input type="radio" name="hmKind" value="in"' + (kind === 'in' ? ' checked' : '') + '> → เข้างาน</label>'
        + '<label><input type="radio" name="hmKind" value="out"' + (kind === 'out' ? ' checked' : '') + '> ↦ ออกงาน</label></div></div>'
        + '<div class="pf"><label for="hmTime">เวลา *</label><input id="hmTime" type="time" value="' + esc(defT) + '"></div>'
        + '<div class="pf full"><label for="hmNote">หมายเหตุ (ไม่บังคับ)</label><input id="hmNote" maxlength="100" placeholder="เช่น มือถือมีปัญหา ยืนยันกับหัวหน้าแล้ว"></div></div>'
        + '<p class="muted" style="margin:6px 0 0;font-size:13px">เวลาเริ่มต้น = เวลาที่สแกนไม่สำเร็จครั้งล่าสุด · ระบบคิดมาสาย / ออกก่อนจากเวลานี้ และบันทึกในประวัติว่า HR ลงให้</p>',
      ok: 'บันทึกเวลา',
      check: function () {
        if (!p.empId && !$('hmEmp').value) return 'เลือกชื่อพนักงานก่อน';
        if (!/^\d{1,2}:\d{2}$/.test($('hmTime').value)) return 'ใส่เวลาก่อน';
        return '';
      },
      submit: function () {
        var k = (document.querySelector('input[name="hmKind"]:checked') || {}).value || kind, emp = p.empId || $('hmEmp').value, tm = $('hmTime').value;
        return call('hrTimeManual', state.token, emp, d, k, tm, $('hmNote').value.trim(), p.empId ? '' : (p.lineName || '')).then(function (res) {
          if (!res.ok) return res.error;
          var i = -1; (T.rows || []).forEach(function (r, j) { if (r.id === res.row.id) i = j; });
          if (T.rows) { if (i >= 0) T.rows[i] = res.row; else T.rows.push(res.row); }
          closeModal(); toast('บันทึกเวลา' + (k === 'in' ? 'เข้างาน' : 'ออกงาน') + ' ' + tm + ' น. แล้ว' + (res.late > 0 ? ' · สาย ' + res.late + ' นาที' : '') + (res.early > 0 ? ' · ออกก่อน ' + res.early + ' นาที' : ''));
          if (!p.empId) (T.hfLink = T.hfLink || {})[d + '|' + p.lineName] = { emp: emp, k: k };   // บัญชี LINE ที่ยังไม่ลงทะเบียน → ผูกกับชื่อที่ HR เลือก (เซิร์ฟเวอร์จำจากประวัติด้วย)
          T.failAt[d] = 0; render();
          if (window.HRM && window.HRM.dirtyLeaves) window.HRM.dirtyLeaves();
        });
      } });
  }
  function notices(all) {
    var nm = all.filter(function (r) { return !r.empId; }).map(function (r) { return r.machineId; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).length, ud = all.filter(undecided).length, h = '';
    if (nm) h += '<div class="htnote warn"><span>🔗 มี <b>' + nm + ' คน</b> ยังไม่จับคู่กับทะเบียน — มาสายของคนกลุ่มนี้ยังไม่ลงหน้าการลา</span><button class="btn btn-sm" id="htRemap">จับคู่รายชื่อ</button></div>';
    if (ud) h += '<div class="htnote wait"><span>⏳ <b>' + ud + ' คน</b> ไม่มีเวลาสแกนวันนี้ (ไฟล์เขียนว่าขาดงาน) — ระบบยังไม่ลงให้ แตะแถวเพื่อเลือก ขาดงาน / ลา / มาทำงาน</span>' + (T.f !== 'absent' ? '<button class="btn btn-sm" data-f="absent">ดูเฉพาะรายการนี้</button>' : '') + '</div>';
    var nt = all.filter(function (r) { return noT(r).bad; }).length;
    if (nt) h += '<div class="htnote nt"><span>⚠ <b>' + nt + ' คน</b> ไม่ลงเวลาเข้า หรือ ไม่ลงเวลาออก (แถวที่มีแถบแดงด้านซ้าย) — แตะแถวเพื่อแก้เวลา หรือเลือก ขาดงาน / ลา</span>' + (T.f !== 'miss' ? '<button class="btn btn-sm" data-f="miss">ดูเฉพาะรายการนี้</button>' : '<button class="btn btn-sm" data-f="all">ดูทั้งหมด</button>') + '</div>';
    var fl = all.filter(function (r) { return faceLow(r).length; }).length;
    if (fl) h += '<div class="htnote flag"><span>🚩 <b>' + fl + ' รายการ</b> สแกนหน้าผ่านแบบคะแนนเฉียดเส้น (ไม่เกิน ' + (FLAG_SC - 1) + '%) — แตะแถวเพื่อเทียบรูปตอนสแกนกับรูปตอนลงทะเบียน</span>' + (T.f !== 'flag' ? '<button class="btn btn-sm" data-f="flag">ดูเฉพาะรายการนี้</button>' : '<button class="btn btn-sm" data-f="all">ดูทั้งหมด</button>') + '</div>';
    return h;
  }
  // สแกนหน้า + สแกนนิ้ว คนเดียวกันวันเดียวกัน = 1 รายการ (ผู้ใช้เลือก 30/11/69): เข้าเร็วสุด / ออกช้าสุด · สาย จากแถวที่เข้าเร็วสุด · สถานะที่ HR เลือกใช้ก่อน (เหมือน hrtMergeDay_ ฝั่งระบบ)
  function srcTag(r) { return r.machineId === 'ใบหน้า' ? '📷 ใบหน้า' : '👆 นิ้ว ' + r.machineId; }
  function mergeOne(list) {
    if (list.length === 1) return list[0];
    var byIn = list.filter(function (r) { return r.timeIn; }).sort(function (a, b) { return a.timeIn < b.timeIn ? -1 : 1; });
    var byOut = list.filter(function (r) { return r.timeOut; }).sort(function (a, b) { return a.timeOut > b.timeOut ? -1 : 1; });
    var ed = list.filter(function (r) { return r.kind; }).sort(function (a, b) { return String(b.editedAt).localeCompare(String(a.editedAt)); })[0];
    var base = ed || byIn[0] || list[0], m = Object.assign({}, base);
    m.timeIn = byIn[0] ? byIn[0].timeIn : ''; m.timeOut = byOut[0] ? byOut[0].timeOut : '';
    m.lateMin = ed ? Number(ed.lateMin) || 0 : (byIn[0] ? Number(byIn[0].lateMin) || 0 : 0);
    m.earlyMin = byOut[0] ? Number(byOut[0].earlyMin) || 0 : 0;
    m.dayStatus = list.some(function (r) { return r.dayStatus !== 'วันหยุด'; }) ? 'วันทำงาน' : 'วันหยุด';
    m.remark = list.map(function (r) { return r.remark; }).filter(function (x, i, a) { return x && a.indexOf(x) === i && !(byIn[0] && /ขาดงาน|ไม่สแกน/.test(x)); }).join(' · ');
    m.dept = list.map(function (r) { return r.dept; }).filter(String)[0] || '';
    m.workTime = '';
    m.parts = list;
    return m;
  }
  function view(rows) {
    var g = {}, out = [];
    (rows || T.rows || []).forEach(function (r) {
      if (!r.empId) { out.push(r); return; }
      var k = r.empId + '|' + r.date;
      if (!g[k]) { g[k] = []; out.push(k); }
      g[k].push(r);
    });
    return out.map(function (x) { return typeof x === 'string' ? mergeOne(g[x]) : x; });
  }
  function render() {
    var days = uniqDays(), all = view().filter(function (r) { return r.date === T.day; });
    var cnt = function (f) { return all.filter(function (r) { return pass(r, f); }).length; };
    var shown = all.filter(function (r) { return pass(r, T.f); });
    var head = '<h3>ลงเวลาเข้า-ออก</h3><p class="lead">นำเข้าไฟล์รายงานจากโปรแกรมเครื่องสแกน (PDF / Excel) · มาสาย และ ขาดงาน ระบบลงในหน้าการลาให้เป็นข้อมูล (ไม่ต้องอนุมัติ)</p>'
      + '<div class="pbar htbar"><button class="btn btn-sm btn-primary" id="htImport">' + icon('sheet', 16) + ' นำเข้าไฟล์ลงเวลา (PDF / Excel)</button>'
      + '<label class="htlb">เดือน <select id="htYm" aria-label="เลือกเดือน">' + monthOpts() + '</select></label>'
      + '<button class="btn btn-sm btn-line" id="htRep">' + icon('dl', 16) + ' รายงานรายเดือน (Excel / PDF)</button>'
      + '<div class="htab"><button class="chip' + (T.tab === 'day' ? ' on' : '') + '" data-tab="day">รายวัน</button><button class="chip' + (T.tab === 'sum' ? ' on' : '') + '" data-tab="sum">สรุปทั้งเดือน</button></div></div>';
    if (!T.rows) { $('main').innerHTML = head + '<div class="panel"><span class="spinner dark"></span> กำลังโหลด…</div>'; bindTop(); return; }
    if (!days.length) { $('main').innerHTML = head + '<div class="panel muted">ยังไม่มีข้อมูลลงเวลาในเดือนนี้ — กด "นำเข้าไฟล์ลงเวลา"</div>'; bindTop(); return; }
    var body = T.tab === 'sum' ? sumHtml() : '<div class="pbar htbar"><label class="htlb">วันที่ <select id="htDay">' + days.map(function (d) { return '<option value="' + d + '"' + (d === T.day ? ' selected' : '') + '>' + th(d) + '</option>'; }).join('') + '</select></label>'
      + '<div class="pchips">' + FILTERS.map(function (f) { var n = cnt(f[0]); return '<button class="chip' + (T.f === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + ' ' + n + '</button>'; }).join('') + '</div></div>'
      + '<div id="htFail">' + failHtml(T.day) + '</div>' + noScanHtml(T.day) + notices(all)
      + '<p class="hthint">แตะแถวเพื่อแก้ไข หรือเลือก ขาดงาน / ลา / มาทำงาน</p>'
      + '<div class="panel httab htdesk"><table><thead><tr><th>รหัส</th><th>ชื่อ</th><th>แผนก</th><th>เข้า</th><th>ออก</th><th>เวลาทำงาน</th><th>OT</th><th>สถานะ / หมายเหตุ</th><th class="htec"><span class="sr">แก้ไข</span></th></tr></thead><tbody>'
      + (shown.map(function (r) {
        return '<tr class="' + rowCls(r) + ' click" data-tid="' + esc(r.id) + '" title="แตะเพื่อแก้ไข"><td>' + mid(r) + '</td><td>' + who(r) + '</td><td>' + esc(r.dept) + '</td><td>' + tcell(r, 'i') + '</td><td>' + tcell(r, 'o') + '</td><td>' + esc(r.workTime || '') + '</td>'
          + '<td>' + esc([r.otBefore, r.otAfter].filter(String).join(' / ')) + '</td><td>' + pills(r) + '</td><td class="htec">' + (r.empId ? '✎' : '🔗') + '</td></tr>';
      }).join('') || '<tr><td colspan="9" class="muted">ไม่มีรายการในตัวกรองนี้</td></tr>') + '</tbody></table></div>'
      + '<div class="htcards">' + (shown.map(function (r) {
        return '<button class="htc ' + rowCls(r) + '" data-tid="' + esc(r.id) + '"><div class="htch"><span>' + who(r) + '</span><span class="htce" aria-hidden="true">' + (r.empId ? '✎' : '🔗') + '</span></div>'
          + '<div class="htcm">' + (r.machineId === 'ใบหน้า' || r.parts ? mid(r) : 'รหัส ' + esc(r.machineId)) + (r.dept ? ' · ' + esc(r.dept) : '') + '</div>'
          + '<div class="htct"><span>เข้า <b>' + tcell(r, 'i') + '</b></span><span>ออก <b>' + tcell(r, 'o') + '</b></span>' + (r.workTime ? '<span>ทำงาน <b>' + esc(r.workTime) + '</b></span>' : '') + ([r.otBefore, r.otAfter].filter(String).length ? '<span>OT <b>' + esc([r.otBefore, r.otAfter].filter(String).join(' / ')) + '</b></span>' : '') + '</div>'
          + (pills(r) ? '<div class="htcp">' + pills(r) + '</div>' : '') + '</button>';
      }).join('') || '<div class="panel muted">ไม่มีรายการในตัวกรองนี้</div>') + '</div>';
    $('main').innerHTML = head + body;
    bindTop();
    if (T.tab === 'day') loadFails(T.day);
    if ($('htFail')) $('htFail').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-hfm]'); if (b) manualDialog((T.hfm || [])[+b.getAttribute('data-hfm')]); });
    if ($('htDay')) $('htDay').addEventListener('change', function () { T.day = this.value; render(); });
    on('[data-f]', 'click', function (el) { T.f = el.getAttribute('data-f'); render(); });
    on('[data-tid]', 'click', function (el) {
      var id = el.getAttribute('data-tid'), r = T.rows.filter(function (x) { return x.id === id; })[0], v = view().filter(function (x) { return x.id === id; })[0];
      if (r && !r.empId) mapDialog(T.rows.filter(function (x) { return x.machineId === r.machineId; })); else editDialog(r, v && v.parts ? v : null);
    });
    if ($('htRemap')) $('htRemap').addEventListener('click', function () { mapDialog(T.rows.filter(function (r) { return !r.empId; }), true); });
    // ตัวกรองที่ใช้อยู่ไม่มีรายการ → แสดงทั้งหมด (กันหน้าว่างแบบงง ๆ)
  }
  function bindTop() {
    $('htImport').addEventListener('click', pickFile);
    $('htRep').addEventListener('click', reportDialog);
    $('htYm').addEventListener('change', function () { if (this.value) { T.f = 'all'; loadMonth(this.value); } });
    on('[data-tab]', 'click', function (el) { T.tab = el.getAttribute('data-tab'); render(); });
  }
  // สรุปทั้งเดือนต่อคน
  // รหัส / ช่องทางลงเวลาของคนนั้นในเดือน (นิ้ว + หน้า)
  function codeOf(s) { var t = {}, k0 = s.r.empId || 'M' + s.r.machineId; (T.rows || []).forEach(function (r) { if ((r.empId || 'M' + r.machineId) === k0) t[srcTag(r)] = 1; }); return Object.keys(t).map(function (x) { return '<span class="htsrc">' + esc(x) + '</span>'; }).join(' '); }
  // สรุปต่อคน (ใช้ทั้งหน้าสรุปทั้งเดือนและรายงานรายเดือน)
  function summarize(vrows) {
    var by = {};
    vrows.forEach(function (r) {
      var k = r.empId || 'M' + r.machineId, s = by[k] = by[k] || { r: r, work: 0, late: 0, lateMin: 0, absent: 0, miss: 0, early: 0, earlyMin: 0, wait: 0, leave: 0, src: {} };
      (r.parts || [r]).forEach(function (p) { s.src[srcTag(p).replace(/ \d+$/, '')] = 1; });
      if (r.dayStatus === 'วันหยุด') return;
      if (r.timeIn || r.timeOut) s.work++;
      if (r.lateMin > 0) { s.late++; s.lateMin += Number(r.lateMin) || 0; }
      if (undecided(r)) s.wait++; else if (isAbsent(r)) s.absent++;
      if (isLeave(r)) s.leave++;
      if (isMiss(r)) s.miss++;
      if (r.earlyMin > 0) { s.early++; s.earlyMin += Number(r.earlyMin) || 0; }
    });
    return Object.keys(by).map(function (k) { return by[k]; });
  }
  function sumHtml() {
    var list = summarize(view()).sort(function (a, b) { return (b.absent * 3 + (b.wait || 0) * 3 + b.late) - (a.absent * 3 + (a.wait || 0) * 3 + a.late) || (b.absent * 3 + b.late) - (a.absent * 3 + a.late) || (Number(a.r.machineId) - Number(b.r.machineId)); });
    var cards = '<div class="htcards">' + list.map(function (s) {
      var a = [pill('ok', 'มาทำงาน ' + s.work + ' วัน')];
      if (s.late) a.push(pill('late', '⏰ สาย ' + s.late + ' ครั้ง · ' + mm(s.lateMin)));
      if (s.absent) a.push(pill('bad', '✕ ขาด ' + s.absent + ' วัน'));
      if (s.wait) a.push(pill('wait', '⏳ ไม่มีสแกน ' + s.wait + ' วัน · รอ HR เลือก'));
      if (s.leave) a.push(pill('lv', '🗓 ลา ' + s.leave + ' วัน'));
      if (s.miss) a.push(pill('warn', '⚠ ลืมสแกน ' + s.miss + ' ครั้ง'));
      if (s.early) a.push(pill('warn', '↩ ออกก่อน ' + s.early + ' ครั้ง'));
      return '<div class="htc ' + (s.absent || s.wait ? 'abs' : s.late ? 'late' : '') + '"><div class="htch"><span>' + who(s.r) + '</span></div><div class="htcm">' + codeOf(s) + '</div><div class="htcp">' + a.join(' ') + '</div></div>';
    }).join('') + '</div>';
    return '<p class="hthint">' + ymLabel(T.ym) + ' · เรียงคนที่ขาด / สายมากที่สุดขึ้นก่อน</p>' + cards + '<div class="panel httab htdesk"><table><thead><tr><th>รหัส</th><th>ชื่อ</th><th>มาทำงาน (วัน)</th><th>มาสาย</th><th>ขาดงาน</th><th>ลา</th><th>ลืมสแกน</th><th>ออกก่อน</th></tr></thead><tbody>'
      + list.map(function (s) {
        return '<tr class="' + (s.absent ? 'abs' : s.late ? 'late' : '') + '"><td>' + codeOf(s) + '</td><td>' + who(s.r) + '</td><td>' + s.work + '</td><td>' + (s.late ? '<b class="neg">' + s.late + ' ครั้ง</b> · ' + mm(s.lateMin) : '') + '</td>'
          + '<td>' + (s.absent ? '<b class="neg">' + s.absent + ' วัน</b> ' : '') + (s.wait ? pill('wait', '⏳ รอเลือก ' + s.wait + ' วัน') : '') + '</td><td>' + (s.leave ? s.leave + ' วัน' : '') + '</td><td>' + (s.miss ? s.miss + ' ครั้ง' : '') + '</td><td>' + (s.early ? s.early + ' ครั้ง' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  // ---------- รายงานการเข้า-ออกงานรายเดือน (ผู้ใช้ขอ 30/11/69): สรุปรายคน · Excel 1 แผ่นงาน = 1 เดือน · PDF 1 เดือนเริ่มหน้าใหม่ ----------
  // ตารางรายคน × วันที่ 1–31: ช่องละ เวลาเข้า / เวลาออก ของวันนั้น (ผู้ใช้ขอ 30/11/69: ต้องการเวลาเข้า-ออกแต่ละวัน ไม่ใช่จำนวนวัน)
  var REP_TOT = ['สาย (ครั้ง)', 'สายรวม (นาที)', 'ออกก่อน (ครั้ง)', 'ขาดงาน (วัน)', 'ลา (ชม.)'];
  var REP_NOTE = 'ช่องวันที่ = เวลาเข้า / เวลาออก · สีส้ม = มาสาย · สีเหลือง = ออกก่อน หรือ ลืมสแกน · สีแดง = ขาดงาน · สีฟ้า = ลา (ใบลาที่อนุมัติแล้ว) · สีชมพู = วันหยุด · คนที่ลงเวลาทั้งสแกนหน้าและสแกนนิ้ว ใช้เวลาเข้าเร็วสุด / ออกช้าสุด';
  var LVN = { sick: 'ลาป่วย', personal: 'ลากิจ', unpaid: 'กิจไม่รับค่าจ้าง', vacation: 'พักร้อน', birthday: 'วันเกิด', maternity: 'ลาคลอด', paternity: 'ดูแลบุตร', ordain: 'ลาบวช', military: 'ลาทหาร', training: 'อบรม', other: 'ลาอื่น ๆ' };
  var TONE = { late: 'FFFFE0B2', early: 'FFFFF6C2', abs: 'FFF8CBAD', lv: 'FFDDEBF7', wait: 'FFFFF6C2', we: 'FFFFF0FF' };
  function repSheets(rows, months) {
    var hrm = window.HRM || {}, idx = hrm.idx || {}, hd = hrm.data || {}, dh = (hd.settings && Array.isArray(hd.settings.dayHours) && hd.settings.dayHours.length === 7) ? hd.settings.dayHours : [0, 10, 10, 10, 10, 8, 0];
    var WDS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'], lvAll = (hd.leaves || []).filter(function (l) { return l.status === 'อนุมัติ' && l.type !== 'late' && l.type !== 'absent'; });
    return months.map(function (ym) {
      var y = +ym.slice(0, 4), m = +ym.slice(5, 7), nd = new Date(y, m, 0).getDate(), days = [];
      for (var d = 1; d <= nd; d++) { var w = new Date(y, m - 1, d).getDay(); days.push({ d: d, wd: WDS[w], we: !(Number(dh[w]) > 0), iso: ym + '-' + ('0' + d).slice(-2) }); }
      var vrows = view(rows.filter(function (r) { return String(r.date).slice(0, 7) === ym; }));
      var sums = summarize(vrows), lv = window.HRXLS && HRXLS.monthSums ? HRXLS.monthSums(ym) : {};
      sums.forEach(function (x) { var e = x.r.empId && idx[x.r.empId]; x.seq = e ? (e.isJob || /Job/.test(e.group || '') ? 5000 : 0) + (Number(e.seq) || 999) : 9999; x.p = x.r.empId && person(x.r.empId); x.e = e; });
      sums.sort(function (a, b) { return a.seq - b.seq || String(a.p ? a.p.name : a.r.name).localeCompare(String(b.p ? b.p.name : b.r.name), 'th'); });
      var people = sums.map(function (x, i) {
        var key = x.r.empId || 'M' + x.r.machineId, byDay = {};
        vrows.forEach(function (r) { if ((r.empId || 'M' + r.machineId) === key) byDay[r.date] = r; });
        var cells = days.map(function (dy) {
          var r = byDay[dy.iso];
          if (r && (r.timeIn || r.timeOut) && !(r.kind && r.kind !== 'ok')) {
            var t = (r.timeIn || '–') + '\n' + (r.timeOut || '–');
            return { t: t, tone: r.lateMin > 0 ? 'late' : (r.earlyMin > 0 || !r.timeIn || !r.timeOut) ? 'early' : '' };
          }
          if (r && isLeave(r)) return { t: kindLabel(r.kind) || 'ลา', tone: 'lv' };
          if (r && undecided(r)) return { t: 'ไม่มีสแกน', tone: 'wait' };
          if (r && isAbsent(r)) return { t: 'ขาด', tone: 'abs' };
          var l = x.r.empId && !dy.we && lvAll.filter(function (q) { return q.empId === x.r.empId && q.dateFrom <= dy.iso && (q.dateTo || q.dateFrom) >= dy.iso; })[0];
          if (l) return { t: LVN[l.type] || 'ลา', tone: 'lv' };
          return { t: '', tone: dy.we ? 'we' : '' };
        });
        var lh = x.r.empId && lv[x.r.empId] ? Math.round((Number(lv[x.r.empId].total) || 0) * 100) / 100 : 0;
        return { no: i + 1, name: x.p ? x.p.name : x.r.name + ' (ยังไม่จับคู่)', nick: x.p ? x.p.nick || '' : '', dept: (x.e && x.e.group) || x.r.dept || '', cells: cells, tot: [x.late, x.lateMin, x.early, x.absent, lh] };
      });
      return { ym: ym, name: ymLabel(ym), title: 'รายงานเวลาเข้า-ออกงาน ประจำเดือน' + ymLabel(ym), sub: 'พนักงาน ' + people.length + ' คน · พิมพ์เมื่อ ' + window.thDay(new Date(), true),
        days: days, people: people, totHead: REP_TOT, tone: TONE, note: REP_NOTE };
    });
  }
  function monthsBetween(a, b) { var out = [], y = +a.slice(0, 4), m = +a.slice(5, 7); while (out.length < 24) { var k = y + '-' + ('0' + m).slice(-2); out.push(k); if (k >= b) break; m++; if (m > 12) { m = 1; y++; } } return out; }
  function reportDialog() {
    var cur = T.ym || ymNow();
    openModal({ color: state.dept.color, icon: 'cal', title: 'รายงานเวลาเข้า-ออกงานรายเดือน', sub: '1 เดือน = 1 แผ่นงาน (Excel) / เริ่มหน้าใหม่ (PDF)',
      body: '<div class="pform"><div class="pf"><label for="rpFrom">ตั้งแต่เดือน</label><select id="rpFrom">' + monthOpts().replace(' selected', '').replace('value="' + cur + '"', 'value="' + cur + '" selected') + '</select></div>'
        + '<div class="pf"><label for="rpTo">ถึงเดือน</label><select id="rpTo">' + monthOpts().replace(' selected', '').replace('value="' + cur + '"', 'value="' + cur + '" selected') + '</select></div></div>'
        + '<p class="muted" style="font-size:13.5px;margin:8px 0 0">ตารางรายคน × วันที่ 1–31 ช่องละเวลาเข้า / ออก · มีสีบอก สาย / ขาด / ลา / วันหยุด</p><div id="rpErr" class="msg err hidden" style="margin-top:8px"></div>'
        + '<div class="htrepb"><button type="button" class="btn btn-line" id="rpPdf">' + icon('dl', 16) + ' ดาวน์โหลด PDF</button></div>',
      ok: 'ดาวน์โหลด Excel',
      onOpen: function () {
        $('rpPdf').addEventListener('click', function () {
          var b = this; run('pdf', b).then(function (ok) { if (ok) closeModal(); });
        });
      },
      submit: function () { return run('xlsx').then(function (ok) { if (ok) closeModal(); else return ''; }); } });
    function run(kind, btn) {
      var a = $('rpFrom').value, z = $('rpTo').value, err = $('rpErr');
      if (a > z) { var t = a; a = z; z = t; }
      var months = monthsBetween(a, z);
      if (months.length > 12) { err.textContent = 'เลือกได้ไม่เกิน 12 เดือนต่อครั้ง'; err.classList.remove('hidden'); return Promise.resolve(false); }
      err.classList.add('hidden');
      if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner dark"></span> กำลังสร้าง PDF…'; }
      return call('hrTimeList', state.token, months[0] + '-01', endOf(months[months.length - 1])).then(function (r) {
        if (!r.ok) throw new Error(r.error);
        var sheets = repSheets(r.rows || [], months), fn = 'รายงานเวลาเข้า-ออกงาน ' + (months.length > 1 ? ymLabel(months[0]) + ' – ' + ymLabel(months[months.length - 1]) : ymLabel(months[0]));
        if (!sheets.some(function (x) { return x.people.length; })) throw new Error('ไม่มีข้อมูลลงเวลาในช่วงเดือนที่เลือก');
        return (kind === 'pdf' ? repPdf(sheets, fn + '.pdf') : HRXLS.attGrid(sheets, fn + '.xlsx')).then(function () { return true; });
      }).catch(function (e) { err.textContent = (e && e.message) || 'สร้างไฟล์ไม่ได้ ลองใหม่อีกครั้ง'; err.classList.remove('hidden'); return false; })
        .then(function (ok) { if (btn) { btn.disabled = false; btn.innerHTML = icon('dl', 16) + ' ดาวน์โหลด PDF'; } return ok; });
    }
  }
  // PDF: A4 แนวนอน · 1 เดือนแบ่ง 2 หน้า (วันที่ 1–16 / 17–สิ้นเดือน) ให้ตัวอักษรอ่านได้ · หน้าละไม่เกิน 14 คน · หัวตารางทุกหน้า · เดือนใหม่ = หน้าใหม่
  function repPdf(sheets, fileName) {
    var LIB_H = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', LIB_P = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    var col = function (t) { return t ? '#' + String(t).slice(2) : '#fff'; };
    return Promise.all([window.html2canvas ? 0 : load(LIB_H), window.jspdf ? 0 : load(LIB_P)]).then(function () {
      var pdf = new window.jspdf.jsPDF({ orientation: 'l', unit: 'mm', format: 'a4' }), pages = [], PER = 14;
      sheets.forEach(function (sh) {
        var halves = [[0, Math.min(16, sh.days.length)], [16, sh.days.length]], n = Math.max(1, Math.ceil(sh.people.length / PER));
        halves.forEach(function (hv, hi) {
          for (var i = 0; i < n; i++) pages.push({ sh: sh, ppl: sh.people.slice(i * PER, (i + 1) * PER), d0: hv[0], d1: hv[1], tot: hi === 1, last: hi === 1 && i === n - 1,
            part: ' · วันที่ ' + (hv[0] + 1) + '–' + hv[1] + (n > 1 ? ' (หน้า ' + (i + 1) + '/' + n + ')' : '') });
        });
      });
      var box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-99999px;top:0;width:1120px;background:#fff;font-family:Sarabun,sans-serif;color:#111';
      document.body.appendChild(box);
      var B = 'border:1px solid #9ca3af;';
      var chain = Promise.resolve();
      pages.forEach(function (pg, k) {
        chain = chain.then(function () {
          var ds = pg.sh.days.slice(pg.d0, pg.d1), tone = pg.sh.tone;
          box.innerHTML = '<div style="padding:16px 20px"><div style="font-size:21px;font-weight:800">' + esc(pg.sh.title) + esc(pg.part) + '</div><div style="font-size:12.5px;color:#555;margin:2px 0 8px">' + esc(pg.sh.sub) + '</div>'
            + '<table style="border-collapse:collapse;width:100%;table-layout:fixed"><colgroup><col style="width:30px"><col style="width:170px">' + ds.map(function () { return '<col>'; }).join('') + (pg.tot ? pg.sh.totHead.map(function () { return '<col style="width:54px">'; }).join('') : '') + '</colgroup>'
            + '<thead><tr><th rowspan="2" style="' + B + 'background:#ccff66;font-size:12px">#</th><th rowspan="2" style="' + B + 'background:#ccff66;font-size:13px">ชื่อ</th>'
            + ds.map(function (dy) { return '<th style="' + B + 'background:' + (dy.we ? '#ffccff' : '#ccff66') + ';font-size:11px;font-weight:600">' + dy.wd + '</th>'; }).join('')
            + (pg.tot ? pg.sh.totHead.map(function (h) { return '<th rowspan="2" style="' + B + 'background:#fbe5d6;font-size:11px;line-height:1.2">' + esc(h) + '</th>'; }).join('') : '') + '</tr><tr>'
            + ds.map(function (dy) { return '<th style="' + B + 'background:' + (dy.we ? '#ffccff' : '#ccff66') + ';font-size:13px">' + dy.d + '</th>'; }).join('') + '</tr></thead><tbody>'
            + (pg.ppl.length ? pg.ppl.map(function (o) {
              return '<tr><td style="' + B + 'text-align:center;font-size:12px">' + o.no + '</td><td style="' + B + 'padding:3px 6px;font-size:13px;line-height:1.25"><b>' + esc(o.nick || o.name) + '</b>' + (o.nick ? '<br><span style="font-size:11px;color:#555">' + esc(o.name) + '</span>' : '') + '</td>'
                + o.cells.slice(pg.d0, pg.d1).map(function (c) { return '<td style="' + B + 'background:' + col(tone[c.tone]) + ';text-align:center;font-size:12px;line-height:1.3;height:36px;padding:1px">' + esc(c.t).replace(/\n/g, '<br>') + '</td>'; }).join('')
                + (pg.tot ? o.tot.map(function (v) { return '<td style="' + B + 'text-align:center;font-size:13px;font-weight:700;background:#fff7ed">' + (v || '') + '</td>'; }).join('') : '') + '</tr>';
            }).join('') : '<tr><td colspan="40" style="padding:12px;text-align:center;color:#777">ไม่มีข้อมูลลงเวลาในเดือนนี้</td></tr>') + '</tbody></table>'
            + '<div style="font-size:11.5px;color:#555;margin-top:6px">หมายเหตุ: ' + esc(pg.sh.note) + '</div></div>';
          return window.html2canvas(box, { scale: 2, backgroundColor: '#ffffff', logging: false });
        }).then(function (cv) {
          if (k) pdf.addPage();
          var w = 281, h = cv.height * w / cv.width; if (h > 194) { w = w * 194 / h; h = 194; }
          pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 8, 8, w, h);
          pdf.setFontSize(8); pdf.setTextColor(120); pdf.text((k + 1) + ' / ' + pages.length, 289, 205, { align: 'right' });
        });
      });
      return chain.then(function () { pdf.save(fileName); toast('ดาวน์โหลดไฟล์ PDF แล้ว'); box.remove(); }, function (e) { box.remove(); throw e; });
    });
  }

  // ---------- HR แก้ข้อมูลลงเวลา 1 แถว ----------
  // แถวลงเวลาด้วยใบหน้า (LINE): รูปที่ถ่าย + ตำแหน่ง + ความตรงของหน้า — รูปไม่เปิดสาธารณะ โหลดผ่าน hrClockPhoto เมื่อกด
  function faceInfo(r) {
    var one = function (lab, t, ph, geo, sc) {
      if (!t) return '<div class="htfi"><b>' + lab + '</b><span class="muted">ยังไม่ได้ลงเวลา</span></div>';
      return '<div class="htfi"><b>' + lab + ' ' + esc(t) + ' น.</b>' + (sc ? '<span>🙂 หน้าตรง ' + esc(sc) + '%</span>' : '') + (geo ? '<span>📍 ' + esc(String(geo).split(' · ').pop()) + '</span>' : '')
        + (ph ? '<div class="htfimg" data-fimg="' + esc(ph) + '" data-fauto="1"><span class="spinner dark"></span> <span class="muted">กำลังโหลดรูป…</span></div>' : '<span class="muted">ไม่มีรูป</span>') + '</div>';
    };
    var low = faceLow(r), reg = (T.facePh || {})[r.empId], cmp = '';
    if (low.length) {
      var ph = function (id, cap) { return '<figure class="htcmpf">' + (id ? '<div class="htfimg" data-fimg="' + esc(id) + '" data-fauto="1"><span class="spinner dark"></span></div>' : '<div class="htfimg htnoimg">ไม่มีรูป</div>') + '<figcaption>' + cap + '</figcaption></figure>'; };
      cmp = '<div class="htcmp"><b>🚩 คะแนนใบหน้าเฉียดเส้น (' + low.map(function (x) { return x.lab + 'งาน ' + x.sc + '%'; }).join(' · ') + ') — เทียบรูปด้วยตาว่าเป็นคนเดียวกันไหม</b>'
        + '<div class="htcmpg">' + ph(reg, 'รูปตอนลงทะเบียนใบหน้า') + low.map(function (x) { return ph(x.ph, 'รูปตอนสแกน' + x.lab + 'งาน ' + esc(x.row.timeIn && x.k === 'in' ? x.row.timeIn : x.row.timeOut || '') + ' น. · ' + x.sc + '%'); }).join('') + '</div>'
        + '<p class="muted" style="margin:6px 0 0;font-size:13px">ถ้าไม่ใช่คนเดียวกัน: ลบรายการนี้ หรือเลือกสถานะ "ขาดงาน" แล้วคุยกับพนักงาน · ถ้าใช่ แต่คะแนนต่ำบ่อย ให้ล้างข้อมูลใบหน้าในตั้งค่า HR แล้วให้พนักงานลงทะเบียนใหม่ในที่สว่าง</p></div>';
    }
    return cmp + '<div class="htfbox"><div class="muted" style="font-size:13px;margin-bottom:6px">📷 ลงเวลาด้วยใบหน้าผ่าน LINE</div><div class="htfg">' + one('เข้างาน', r.timeIn, r.inPhoto, r.inGeo, r.inScore) + one('ออกงาน', r.timeOut, r.outPhoto, r.outGeo, r.outScore) + '</div>'
      + (reg && !low.length ? '<button type="button" class="btn btn-sm btn-line" data-fph="' + esc(reg) + '" style="margin-top:8px">ดูรูปตอนลงทะเบียน</button><div class="htfimg" data-fimg="' + esc(reg) + '"></div>' : '') + '</div>';
  }
  // รูปที่โหลดแล้วจำไว้ 50 นาที (ลิงก์ชั่วคราวจากระบบใช้ได้ 1 ชม.) — เปิดรายการเดิมซ้ำไม่ต้องรอ (ผู้ใช้ขอให้ดูรูปเร็วขึ้น 3/12/69)
  var PHC = {};
  function photoOf(id) {
    var c = PHC[id];
    if (c && Date.now() - c.t < 3000000) return Promise.resolve({ ok: true, url: c.url });
    call.quiet = true; var pr = call('hrClockPhoto', state.token, id); call.quiet = false;
    return pr.then(function (x) { if (x && x.ok) PHC[id] = { url: x.url, t: Date.now() }; return x; });
  }
  function bindFacePhotos() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-fauto]'), function (box) {
      var id = box.getAttribute('data-fimg');
      var pr = photoOf(id);
      var cap = box.parentNode && box.parentNode.querySelector('figcaption');
      pr.then(function (x) { box.innerHTML = x && x.ok ? '<img src="' + x.url + '" alt="' + esc(cap ? cap.textContent : 'รูปใบหน้า') + '">' : '<span class="muted">' + esc((x && x.error) || 'เปิดรูปไม่ได้') + '</span>'; })
        .catch(function () { box.innerHTML = '<span class="muted">เปิดรูปไม่ได้</span>'; });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-fph]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-fph'), box = document.querySelector('[data-fimg="' + id + '"]');
        b.disabled = true; b.textContent = 'กำลังโหลดรูป…';
        photoOf(id).then(function (x) {
          if (!x.ok) { b.disabled = false; b.textContent = 'ดูรูปที่ถ่าย'; return toast(x.error); }
          b.remove(); box.innerHTML = '<img src="' + x.url + '" alt="รูปที่ถ่ายตอนลงเวลา">';
        }).catch(function (e) { b.disabled = false; b.textContent = 'ดูรูปที่ถ่าย'; onServerError(e); });
      });
    });
  }
  function editDialog(r, mg) {
    if (!r) return;
    var mergeNote = mg ? '<div class="htmg"><b>วันนี้ลงเวลา ' + mg.parts.length + ' ทาง — ระบบใช้เข้าเร็วสุด ' + esc(mg.timeIn || '–') + ' / ออกช้าสุด ' + esc(mg.timeOut || '–') + (mg.lateMin > 0 ? ' · สาย ' + mg.lateMin + ' นาที' : '') + '</b>'
      + mg.parts.map(function (p) { return '<div>' + esc(srcTag(p)) + ': เข้า ' + esc(p.timeIn || '–') + ' · ออก ' + esc(p.timeOut || '–') + (p.id === r.id ? ' <small>(กำลังแก้รายการนี้)</small>' : '') + '</div>'; }).join('') + '</div>' : '';
    if (!r.empId) { toast('ยังไม่ได้จับคู่รายชื่อนี้กับทะเบียน — กด "จับคู่รายชื่อ" ก่อน'); return; }
    var p = person(r.empId) || { name: r.name };
    var fld = function (id, label, val, type, extra) { return '<div class="pf"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '"' + (extra || '') + '></div>'; };
    openModal({ color: state.dept.color, icon: 'cal', wide: true, title: 'แก้ข้อมูลลงเวลา · ' + p.name, sub: th(r.date) + ' · รหัสที่เครื่อง ' + r.machineId + (r.shift ? ' · กะ ' + r.shift : ''),
      body: mergeNote + (r.machineId === 'ใบหน้า' ? faceInfo(r) : (mg && faceParts(mg)[0] ? faceInfo(faceParts(mg)[0]) : '') + '<p class="muted" style="margin-top:0">ในไฟล์: เข้า ' + esc(r.timeIn || '–') + ' · ออก ' + esc(r.timeOut || '–') + (r.remark ? ' · ' + esc(r.remark) : '') + '</p>')
        + '<div class="pform">' + '<div class="pf"><label for="teKind">สถานะวันนี้</label><select id="teKind">' + KINDS.map(function (k) { return '<option value="' + k[0] + '"' + ((r.kind || '') === k[0] ? ' selected' : '') + '>' + k[1] + '</option>'; }).join('') + '</select></div>'
        + fld('teIn', 'เวลาเข้า', r.timeIn, 'time') + fld('teOut', 'เวลาออก', r.timeOut, 'time')
        + fld('teLate', 'สาย (นาที)', r.lateMin || 0, 'number', ' min="0" inputmode="numeric"') + fld('teEarly', 'ออกก่อน (นาที)', r.earlyMin || 0, 'number', ' min="0" inputmode="numeric"')
        + '<div class="pf full"><label for="teNote">หมายเหตุ</label><input id="teNote" maxlength="120" value="' + esc(r.remark || '') + '"></div>'
        + '<div class="pf full htwy" id="teWhyBox"><label for="teWhy">⏰ เหตุผลที่มาสาย</label><input id="teWhy" maxlength="120" value="' + esc(lateWhy(r)) + '" placeholder="เลือกจากรายการ หรือพิมพ์เอง">'
        + '<div class="htwc" id="teWhyC"></div><div class="htwn" id="teWhyN"></div>'
        + '<div class="htwa"><button type="button" class="btn btn-sm" id="teWhyAdd">＋ เพิ่มเหตุผลในรายการ</button><button type="button" class="btn btn-sm" id="teWhyEd">✎ แก้ / ลบรายการเหตุผล</button></div><div id="teWhyF"></div></div></div>'
        + '<p class="muted" style="margin:6px 0 0;font-size:13px">บันทึกแล้วระบบปรับหน้าการลา / ขาด / มาสายของวันนี้ให้ตาม (เลือกขาดงาน / ลา = ลงหน้าการลาเลย · มาทำงาน = ไม่ลง) · นำเข้าไฟล์วันนี้ซ้ำจะไม่ทับที่ HR แก้</p>',
      ok: 'บันทึก',
      onOpen: function () {
        bindFacePhotos();
        // ลบรายการลงเวลา (ผู้ใช้ขอ 30/11/69: ช่วงทดสอบต้องลบได้)
        var mb = document.querySelector('#mBody .pform'); if (mb) mb.insertAdjacentHTML('afterend', '<button type="button" class="btn btn-sm" id="teDel" style="margin-top:12px;color:#b91c1c;border-color:#fca5a5">' + icon('trash', 15) + ' ลบรายการลงเวลานี้</button>');
        var db = $('teDel'); if (db && mg) db.innerHTML = icon('trash', 15) + ' ลบเฉพาะรายการ ' + esc(srcTag(r)); if (db) db.addEventListener('click', function () {
          ask({ title: 'ลบรายการลงเวลานี้?', text: p.name + ' · ' + th(r.date) + '\nเข้า ' + (r.timeIn || '–') + ' · ออก ' + (r.timeOut || '–') + (r.machineId === 'ใบหน้า' ? '\nรูปที่ถ่ายตอนลงเวลาจะถูกลบด้วย' : '') + '\n"มาสาย / ขาดงาน" ที่ระบบลงให้จากรายการนี้จะหายด้วย', ok: 'ลบรายการ', tone: 'danger' }).then(function (ok) {
            if (!ok) return;
            db.disabled = true; db.innerHTML = '<span class="spinner dark"></span> กำลังลบ…';
            call('hrTimeDelete', state.token, r.id).then(function (res) {
              if (!res.ok) { db.disabled = false; db.innerHTML = icon('trash', 15) + ' ลบรายการลงเวลานี้'; return toast(res.error); }
              var i = T.rows.indexOf(r); if (i >= 0) T.rows.splice(i, 1);
              closeModal(); toast('ลบรายการแล้ว'); render();
              if (window.HRM && window.HRM.dirtyLeaves) window.HRM.dirtyLeaves();
            }).catch(function (e) { db.disabled = false; db.innerHTML = icon('trash', 15) + ' ลบรายการลงเวลานี้'; onServerError(e); });
          });
        });
        $('teKind').addEventListener('change', function () { if (['absent', 'sick', 'personal', 'vacation', 'other'].indexOf(this.value) >= 0) { $('teLate').value = 0; $('teEarly').value = 0; } whyShow(); });
        // เหตุผลมาสาย: แสดงเมื่อสาย > 0 นาที · แตะชิป = ใส่เหตุผล · เหตุผลจากรายการ = ไม่นับสายในตารางพนักงานลาหยุด
        var wi = $('teWhy');
        function whyShow() { $('teWhyBox').style.display = Number($('teLate').value) > 0 ? '' : 'none'; }
        function whyDraw() {
          var v = wi.value.trim();
          $('teWhyC').innerHTML = whyListL().map(function (c) { var on = c === v; return '<button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" data-wv="' + esc(c) + '">' + (on ? '✓ ' : '') + esc(c) + '</button>'; }).join('');
          $('teWhyN').innerHTML = !v ? 'เลือกเหตุผลจากรายการ = มาสายมีเหตุจำเป็น <b>ไม่นับสาย</b>ในตารางพนักงานลาหยุด · พิมพ์เหตุผลอื่นเอง = ยังนับสาย'
            : whyOk(v) ? '<span class="htwok">✓ ไม่นับสาย</span> เหตุผลจากรายการ — ไม่นับสายในตารางพนักงานลาหยุด' : '<span class="htwno">ยังนับสาย</span> เหตุผลที่พิมพ์เอง (ไม่อยู่ในรายการ)';
        }
        $('teWhyC').addEventListener('click', function (e) { var b = e.target.closest('button[data-wv]'); if (!b) return; var c = b.getAttribute('data-wv'); wi.value = wi.value.trim() === c ? '' : c; whyDraw(); });
        wi.addEventListener('input', whyDraw);
        $('teLate').addEventListener('input', whyShow);
        function saveList(list, done) {
          var w = { l: list, n: (T.whyList && T.whyList.n) || ['ลืมสแกน', 'มือถือมีปัญหา', 'ทำงานนอกสถานที่', 'สแกนไม่ผ่าน'] };
          return call('hrDailySaveWhy', state.token, w).then(function (res) {
            if (!res.ok) return toast(res.error || 'บันทึกรายการไม่ได้');
            T.whyList = res.why; lsPut(); $('teWhyF').innerHTML = ''; if (done) done(); whyDraw(); toast('บันทึกรายการเหตุผลแล้ว');
          }).catch(onServerError);
        }
        function inlineForm(edit) {
          var f = $('teWhyF');
          f.innerHTML = '<div class="htwf">' + (edit
            ? '<label for="teWhyL">เหตุผล 1 บรรทัดต่อ 1 ข้อ (ลบบรรทัด = ลบออกจากรายการ)</label><textarea id="teWhyL" rows="6">' + esc(whyListL().join('\n')) + '</textarea>'
            : '<label for="teWhyNew">เหตุผลใหม่ (เพิ่มแล้วเลือกใช้ได้ทุกคน)</label><input id="teWhyNew" maxlength="80" placeholder="เช่น น้ำท่วมทางมาทำงาน">')
            + '<div class="htwe" id="teWhyErr"></div><div class="htwa"><button type="button" class="btn btn-sm btn-primary" id="teWhyOk">บันทึกรายการ</button><button type="button" class="btn btn-sm" id="teWhyX">ยกเลิก</button></div></div>';
          var inp = $(edit ? 'teWhyL' : 'teWhyNew'); inp.focus();
          $('teWhyX').onclick = function () { f.innerHTML = ''; };
          $('teWhyOk').onclick = function () {
            var cur = whyListL(), err = '', list, nv = '';
            if (edit) { list = inp.value.split('\n').map(function (x) { return x.trim(); }).filter(String); if (!list.length) err = 'ต้องมีอย่างน้อย 1 เหตุผล'; }
            else { nv = inp.value.trim(); if (!nv) err = 'พิมพ์เหตุผลก่อน'; else if (cur.indexOf(nv) >= 0) err = 'มีเหตุผลนี้ในรายการแล้ว'; list = cur.concat([nv]); }
            if (err) { $('teWhyErr').textContent = err; inp.focus(); return; }
            var b = this; b.disabled = true; b.innerHTML = '<span class="spinner"></span> กำลังบันทึก…';
            saveList(list, nv ? function () { wi.value = nv; } : null).then(function () { if (document.body.contains(b)) { b.disabled = false; b.textContent = 'บันทึกรายการ'; } });
          };
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !edit) { e.preventDefault(); $('teWhyOk').click(); } });
        }
        $('teWhyAdd').onclick = function () { inlineForm(false); };
        $('teWhyEd').onclick = function () { inlineForm(true); };
        whyShow(); whyDraw();
      },
      submit: function () {
        var x = { kind: $('teKind').value, timeIn: $('teIn').value, timeOut: $('teOut').value, lateMin: $('teLate').value, earlyMin: $('teEarly').value, remark: $('teNote').value.trim() };
        var same = x.kind === (r.kind || '') && x.timeIn === (r.timeIn || '') && x.timeOut === (r.timeOut || '') && Number(x.lateMin || 0) === Number(r.lateMin || 0) && Number(x.earlyMin || 0) === Number(r.earlyMin || 0) && x.remark === String(r.remark || '').trim();
        var wv = Number(x.lateMin) > 0 ? $('teWhy').value.trim() : lateWhy(r), wChg = wv !== lateWhy(r);
        // แก้แค่เหตุผล → ไม่ต้องแก้รายการลงเวลา (ไม่ขึ้น "HR แก้แล้ว")
        var p1 = same ? Promise.resolve({ ok: true, row: r }) : call('hrTimeEdit', state.token, r.id, x);
        return p1.then(function (res) {
          if (!res.ok) return res.error;
          var i = T.rows.indexOf(r); if (i >= 0) T.rows[i] = res.row;
          var p2 = wChg ? call('hrDailySetWhy', state.token, r.date, r.empId, 'l', wv) : Promise.resolve(null);
          return p2.then(function (w) {
            if (w && !w.ok) return w.error || 'บันทึกเหตุผลไม่ได้';
            if (w) { T.why = T.why || {}; T.why[r.date] = w.why; }
            lsPut(); closeModal(); toast(same && !wChg ? 'ไม่มีอะไรเปลี่ยน' : 'บันทึกแล้ว'); render();
            if (!same && window.HRM && window.HRM.dirtyLeaves) window.HRM.dirtyLeaves();
          });
        });
      } });
  }

  // ---------- นำเข้า ----------
  function pickFile() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.pdf,.xlsx,.xls,application/pdf'; inp.multiple = true; inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.addEventListener('change', function () {
      var fs = Array.prototype.slice.call(inp.files || []); document.body.removeChild(inp); if (!fs.length) return;
      var b = $('htImport'); b.disabled = true; b.innerHTML = '<span class="spinner"></span> กำลังอ่านไฟล์' + (fs.length > 1 ? ' (' + fs.length + ' ไฟล์)' : '');
      // เลือกได้หลายไฟล์ (ผู้ใช้ขอ 29/11/69) — อ่านทีละไฟล์แล้วรวมเป็นชุดเดียว · วันเดียวกันซ้ำหลายไฟล์ ใช้แถวจากไฟล์หลังสุด
      fs.reduce(function (p, f) {
        return p.then(function (all) { return (/\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? readPdf(f) : readXlsx(f)).then(function (rows) { return all.concat(rows); }); });
      }, Promise.resolve([])).then(function (rows) {
        var seen = {}; rows = rows.reverse().filter(function (r) { var k = r.date + '|' + r.machineId; if (seen[k]) return false; seen[k] = 1; return true; }).reverse();
        b.disabled = false; b.innerHTML = icon('sheet', 16) + ' นำเข้าไฟล์ลงเวลา (PDF / Excel)';
        if (!rows.length) { toast('ไม่พบข้อมูลลงเวลาในไฟล์'); return; }
        previewDialog(rows, fs.map(function (f) { return f.name; }).join(', '));
      }).catch(function (e) { b.disabled = false; b.innerHTML = icon('sheet', 16) + ' นำเข้าไฟล์ลงเวลา (PDF / Excel)'; toast(e.message || 'อ่านไฟล์ไม่ได้'); });
    });
    inp.click();
  }
  // จับคู่: แสดงเฉพาะรหัสที่ยังไม่เคยจับคู่ (เดาจากชื่อ / ชื่อเล่นในวงเล็บให้ก่อน) · remap = เปิดจากหน้าหลักเพื่อจับคู่ที่ค้าง
  function mapRows(rows) {
    var seen = {}, out = [];
    // รวมวันหยุดด้วย (เดิมข้ามแถววันหยุดที่ไม่มีเวลา → หน้าหลักบอก "ยังไม่จับคู่ n คน" แต่กดแล้วขึ้นว่าไม่มีรายชื่อ — ผู้ใช้แจ้ง 28/11/69)
    // ต้องจับคู่ = ยังไม่มีในตารางจับคู่ หรือแถวที่บันทึกแล้วแต่ยังไม่มีพนักงาน (เช่นคนในทะเบียนลาออก / ถูกลบ)
    rows.forEach(function (r) {
      if (seen[r.machineId]) return;
      var m = T.init.map[r.machineId], ok = m && !(r.id && !r.empId) && person(m);
      if (ok) return;
      seen[r.machineId] = 1; out.push({ machineId: r.machineId, name: r.name, dept: r.dept, guess: (m && person(m) ? m : '') || guess(r) });
    });
    return out;
  }
  // จับคู่: ช่องค้นหาชื่อ / ชื่อเล่น ต่อแถว (ผู้ใช้ขอ 28/11/69 — รายชื่อยาว เลื่อนหาใน select ไม่ไหว) · ค่าที่เลือกอยู่ใน input hidden data-mi
  function mapOpts() { return T.init.people.filter(function (p) { return !p.out; }).sort(function (a, b) { return (a.job - b.job) || a.name.localeCompare(b.name, 'th'); }); }
  function mapHtml(list) {
    if (!list.length) return '';
    var byId = {}; mapOpts().forEach(function (p) { byId[p.id] = p; });
    return '<h4 style="margin:14px 0 6px">จับคู่รายชื่อในเครื่องสแกนกับทะเบียน (' + list.length + ' คน · ทำครั้งเดียว ระบบจำไว้)</h4><p class="muted" style="margin:0 0 8px">ระบบเดาจากชื่อให้แล้ว — แถวสีเหลือง = ยังไม่ได้เลือก · พิมพ์ชื่อหรือชื่อเล่นในช่องเพื่อค้นหา · ถ้าไม่ใช่พนักงานในทะเบียนให้เลือก "ไม่จับคู่"</p>'
      + '<div class="htmap">' + list.map(function (m, i) {
        var p = m.guess && byId[m.guess];
        return '<div class="htmr' + (p ? '' : ' need') + '"><span><b>' + esc(m.machineId) + '</b> ' + esc(m.name) + ' <small class="muted">' + esc(m.dept) + '</small></span>'
          + '<div class="htpk"><input type="hidden" data-mi="' + i + '" value="' + esc(p ? p.id : '') + '">'
          + '<input type="search" class="htq" data-qi="' + i + '" autocomplete="off" aria-label="ค้นหาชื่อในทะเบียนสำหรับ ' + esc(m.name) + '" placeholder="🔍 พิมพ์ชื่อ / ชื่อเล่น เพื่อค้นหา" value="' + esc(p ? pLabel(p) : '') + '">'
          + '<div class="htdd" data-di="' + i + '" hidden></div></div></div>';
      }).join('') + '</div>';
  }
  function mapBind() {
    var box = $('mBody'); if (!box || !box.querySelector('.htq')) return;
    var opts = mapOpts(), byId = {}; opts.forEach(function (p) { byId[p.id] = p; });
    var norm = function (x) { return String(x || '').toLowerCase().replace(/[\s.()\-·]/g, '').replace(/[\u0E48-\u0E4C]/g, ''); };
    opts.forEach(function (p) { p._k = norm(p.name + ' ' + (p.nick || '') + ' ' + (p.dept || '') + (p.job ? ' job' : '')); p._n = norm(p.nick); });
    function find(q) {
      var n = norm(q); if (!n) return opts.slice(0, 40);
      var hit = opts.filter(function (p) { return p._k.indexOf(n) >= 0; });
      hit.sort(function (a, b) { var sa = (a._n === n ? 0 : a._n.indexOf(n) === 0 ? 1 : 2), sb = (b._n === n ? 0 : b._n.indexOf(n) === 0 ? 1 : 2); return sa - sb; });
      return hit.slice(0, 40);
    }
    function draw(i, q) {
      var dd = box.querySelector('[data-di="' + i + '"]'), cur = box.querySelector('[data-mi="' + i + '"]').value, l = find(q);
      dd.innerHTML = '<button type="button" class="htop none" data-pi="' + i + '" data-pv="">— ไม่จับคู่ (ไม่ใช่พนักงานในทะเบียน) —</button>'
        + (l.length ? l.map(function (p) { return '<button type="button" class="htop' + (p.id === cur ? ' on' : '') + '" data-pi="' + i + '" data-pv="' + esc(p.id) + '">' + (p.id === cur ? '✓ ' : '') + esc(pLabel(p)) + '</button>'; }).join('')
          : '<div class="htnone">ไม่พบชื่อ "' + esc(q) + '" — ลองพิมพ์ชื่อเล่น หรือบางส่วนของชื่อ</div>');
      dd.hidden = false;
    }
    function pick(i, v) {
      var h = box.querySelector('[data-mi="' + i + '"]'), q = box.querySelector('[data-qi="' + i + '"]'), p = byId[v];
      h.value = v || ''; q.value = p ? pLabel(p) : '';
      box.querySelector('[data-di="' + i + '"]').hidden = true;
      q.closest('.htmr').classList.toggle('need', !p);
    }
    function closeAll(except) { box.querySelectorAll('.htdd').forEach(function (d) { if (d.dataset.di !== except) { d.hidden = true; var i = d.dataset.di, h = box.querySelector('[data-mi="' + i + '"]'), q = box.querySelector('[data-qi="' + i + '"]'); q.value = byId[h.value] ? pLabel(byId[h.value]) : ''; } }); }
    box.querySelectorAll('.htq').forEach(function (q) {
      var i = q.dataset.qi;
      q.addEventListener('focus', function () { closeAll(i); q.select(); draw(i, ''); });
      q.addEventListener('input', function () { draw(i, q.value); });
      q.addEventListener('keydown', function (e) {
        var dd = box.querySelector('[data-di="' + i + '"]'), bs = [].slice.call(dd.querySelectorAll('.htop')), k = bs.indexOf(dd.querySelector('.htop.kb'));
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (dd.hidden) draw(i, q.value); bs = [].slice.call(dd.querySelectorAll('.htop')); k = Math.max(0, Math.min(bs.length - 1, k + (e.key === 'ArrowDown' ? 1 : -1))); bs.forEach(function (b, j) { b.classList.toggle('kb', j === k); }); if (bs[k]) bs[k].scrollIntoView({ block: 'nearest' }); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); var b = bs[k >= 0 ? k : (bs.length > 1 ? 1 : 0)]; if (b) pick(i, b.dataset.pv); }
        else if (e.key === 'Escape' && !dd.hidden) { e.preventDefault(); e.stopPropagation(); closeAll(); q.blur(); }
      });
    });
    box.addEventListener('mousedown', function (e) { if (e.target.closest('.htop')) e.preventDefault(); });   // ไม่ให้ช่องค้นหาเสียโฟกัสก่อนกดเลือก
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.htop'); if (b) { pick(b.dataset.pi, b.dataset.pv); return; }
      if (!e.target.closest('.htpk')) closeAll();
    });
  }
  function readMap(list) { var out = {}; list.forEach(function (m, i) { var el = $('mBody').querySelector('[data-mi="' + i + '"]'); out[m.machineId] = el ? el.value : ''; }); return out; }
  function previewDialog(rows, fname) {
    var days = rows.map(function (r) { return r.date; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort();
    var work = rows.filter(function (r) { return r.dayStatus !== 'วันหยุด'; });
    var n = function (fn) { return work.filter(fn).length; }, list = mapRows(rows);
    openModal({ color: state.dept.color, icon: 'cal', wide: true, title: 'นำเข้าไฟล์ลงเวลา', sub: fname,
      body: '<div class="htsum"><div><b>' + (days.length === 1 ? th(days[0]) : th(days[0]) + ' – ' + th(days[days.length - 1])) + '</b><span>' + days.length + ' วัน · ' + rows.length + ' รายการ</span></div>'
        + '<div class="late"><b>' + n(function (r) { return r.lateMin > 0; }) + '</b><span>มาสาย</span></div><div class="abs"><b>' + n(isAbsent) + '</b><span>ขาดงาน</span></div>'
        + '<div><b>' + n(isMiss) + '</b><span>ลืมสแกน</span></div><div><b>' + n(function (r) { return r.earlyMin > 0; }) + '</b><span>ออกก่อน</span></div></div>'
        + '<p class="muted" style="margin:8px 0 0">บันทึกแล้ว: มาสาย ลงในหน้าการลาให้เอง · ขาดงานตามไฟล์ไม่ลงให้ — HR แตะแถวในตารางเพื่อเลือก ขาดงาน / ลา / มาทำงาน เอง · นำเข้าวันเดิมซ้ำ = แทนข้อมูลเดิมของวันนั้น</p>'
        + mapHtml(list),
      ok: 'บันทึก ' + rows.length + ' รายการ',
      submit: function () {
        return call('hrTimeSave', state.token, rows, readMap(list)).then(function (r) {
          if (!r.ok) return r.error;
          closeModal(); T.init.map = r.map;
          toast('บันทึกแล้ว ' + r.saved + ' รายการ · มาสาย ' + r.late + (r.unmatched ? ' · ยังไม่จับคู่ ' + r.unmatched + ' คน' : '') + ' · ขาดงานตามไฟล์ให้ HR แตะแถวเลือกเอง');
          if (window.HRM && window.HRM.dirtyLeaves) window.HRM.dirtyLeaves();
          T.day = r.days[r.days.length - 1]; loadMonth(T.day.slice(0, 7));
        });
      } });
    mapBind();
  }
  // จับคู่ที่ค้างจากหน้าหลัก → บันทึกการจับคู่ แล้วส่งแถวของเดือนนี้ไปบันทึกซ้ำ (ให้มาสาย / ขาดงานลงหน้าการลา)
  function mapDialog(rows) {
    var list = mapRows(rows);
    if (!list.length) { toast('ไม่มีรายชื่อที่ต้องจับคู่'); return; }
    openModal({ color: state.dept.color, icon: 'users', wide: true, title: 'จับคู่รายชื่อเครื่องสแกน', body: mapHtml(list), ok: 'บันทึกการจับคู่',
      submit: function () {
        return call('hrTimeSave', state.token, T.rows, readMap(list)).then(function (r) {
          if (!r.ok) return r.error;
          closeModal(); T.init.map = r.map; toast('จับคู่แล้ว · มาสาย ' + r.late); loadMonth(T.ym);
        });
      } });
    mapBind();
  }

  var css = document.createElement('style');
  css.textContent = [
    '.htbar{flex-wrap:wrap;gap:10px;align-items:center}.htlb{display:flex;gap:6px;align-items:center;font-weight:600}.htlb input,.htlb select{padding:7px 10px;border:1.5px solid var(--line);border-radius:10px;font:inherit}.htab{display:flex;gap:6px;margin-left:auto}',
    '.httab{overflow-x:auto;padding:0}.httab table{width:100%;border-collapse:collapse;font-size:14px}.httab th{background:#f1f5f9;text-align:left;padding:8px;white-space:nowrap;position:sticky;top:0}.httab td{padding:7px 8px;border-top:1px solid var(--line);vertical-align:top}',
    '.httab tr.click{cursor:pointer}.httab tr.click:hover td{background:#eef2ff}.httab tr.click:hover .htec{color:var(--c,#0891b2)}.httab tr.lv td{background:#f5f3ff}.htedit{color:#4338ca;background:#e0e7ff;border-radius:6px;padding:1px 6px}.httab tr.off td{color:#94a3b8}.httab tr.abs td{background:#fef2f2}.httab tr.late td{background:#fff7ed}.httab tr.mis td{background:#fffbeb}.htnomap{color:#b45309;background:#fef3c7;border-radius:6px;padding:1px 6px}.htjob{color:#c2410c}',
    '.htsum{display:grid;grid-template-columns:2fr repeat(4,1fr);gap:8px}.htsum div{background:#f8fafc;border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center}.htsum b{display:block;font-size:20px}.htsum span{font-size:13px;color:#475569}.htsum .late b{color:#c2410c}.htsum .abs b{color:#dc2626}',
    '.htmap{max-height:46vh;overflow:auto;border:1px solid var(--line);border-radius:10px}.htmr{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:7px 10px;border-top:1px solid var(--line)}.htmr:first-child{border-top:0}.htmr.need{background:#fffbeb}.htpk{flex:1 1 300px;max-width:380px;min-width:220px}.htq{width:100%;min-height:42px;padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;font:inherit;background:#fff}.htq:focus{outline:none;border-color:var(--c);box-shadow:0 0 0 3px color-mix(in srgb,var(--c) 18%,transparent)}.htmr.need .htq{border-color:#f59e0b}.htdd{margin-top:4px;max-height:260px;overflow:auto;border:1.5px solid var(--line);border-radius:10px;background:#fff;box-shadow:0 6px 18px rgba(0,0,0,.08)}.htop{display:block;width:100%;text-align:left;border:0;border-top:1px solid #f1f5f9;background:#fff;padding:10px 12px;min-height:42px;font:inherit;cursor:pointer;color:inherit}.htop:first-child{border-top:0}.htop:hover,.htop.kb{background:#eff6ff}.htop.on{font-weight:700;color:var(--c)}.htop.none{color:#64748b;font-size:14px}.htnone{padding:10px 12px;color:#64748b;font-size:14px}@media(max-width:560px){.htpk{max-width:none;min-width:0;flex-basis:100%}}',
    '.htrepb{margin-top:12px;display:flex;justify-content:flex-start}.htrepb .btn{min-height:44px}',
    '.htwy{background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:10px 12px}.htwy>label{color:#9a3412;font-weight:700}',
    '.htwc{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.htwc button{min-height:40px;padding:4px 12px;border:1px solid #e2e8f0;border-radius:999px;background:#fff;font:inherit;font-size:14px;color:#334155;cursor:pointer}.htwc button.on{background:#ffedd5;border-color:#fb923c;color:#9a3412;font-weight:700}',
    '.htwn{margin-top:8px;font-size:13.5px;color:#475569;line-height:1.5}.htwok{display:inline-block;background:#dcfce7;color:#166534;border-radius:999px;padding:1px 9px;font-weight:700}.htwno{display:inline-block;background:#f1f5f9;color:#334155;border-radius:999px;padding:1px 9px;font-weight:700}',
    '.htwa{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.htwa .btn{min-height:40px}.htwf{margin-top:8px;background:#fff;border:1px dashed #fdba74;border-radius:10px;padding:10px}.htwf label{display:block;font-size:13.5px;margin-bottom:4px}',
    '.htwf input,.htwf textarea{box-sizing:border-box;width:100%;font:inherit;font-size:16px;padding:8px 10px;border:1.5px solid #cbd5e1;border-radius:8px}.htwe{color:#b91c1c;font-size:13.5px;margin-top:4px}.htwe:empty{display:none}',
    '.htsrc{display:inline-block;background:#f1f5f9;color:#334155;border-radius:6px;padding:1px 7px;font-size:12.5px;font-weight:700;white-space:nowrap;margin:1px 0}.htmg{background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:14px;line-height:1.6}.htmg b{display:block;margin-bottom:2px}',
    '.httab tr.nt td:first-child{box-shadow:inset 5px 0 0 #dc2626}.httab tr.nt td{background:#fef2f2}.htcards .htc.nt{border-left-width:6px;border-left-color:#dc2626;background:#fff5f5}.htnt{display:inline-block;padding:1px 7px;border-radius:6px;background:#dc2626;color:#fff;font-size:12.5px;font-weight:700;white-space:nowrap}.htnt.wait{background:#e2e8f0;color:#475569;font-weight:600}.htnote.nt{background:#fef2f2;border:1px solid #fca5a5;color:#991b1b}',
    '.htp.flag{background:#fee2e2;color:#991b1b;border:1px solid #fca5a5}.htnote.flag{background:#fef2f2;border:1px solid #fca5a5;color:#991b1b}',
    '.htnote.hf{display:block;background:#fff1f2;border:1px solid #fda4af;color:#881337}.htnote.hf.ok{background:#f8fafc;border-color:#cbd5e1;color:#334155}.hfh{font-size:14.5px;margin-bottom:8px}.hfw{color:#be123c;font-weight:700}.hfp{background:#fff;border:1px solid #fecdd3;border-left:5px solid #e11d48;border-radius:10px;padding:8px 10px;margin:0 0 6px}.hfp.done{border-color:#e2e8f0;border-left-color:#16a34a;opacity:.85}.hfn{font-size:14.5px;color:#1f2937}.hfn small{color:#64748b;font-weight:400}.hft{display:inline-block;font-size:12.5px;font-weight:700;border-radius:999px;padding:1px 8px;margin-left:2px}.hft.r{background:#ffe4e6;color:#be123c}.hft.g{background:#dcfce7;color:#166534}.hfc{font-size:12.5px;color:#9f1239;background:#fff1f2;border-radius:6px;padding:0 6px}.hfc.g{color:#166534;background:#dcfce7}.hfl{font-size:13.5px;color:#374151;margin-top:3px;line-height:1.45}.hfl b{color:#9f1239}.hfp.done .hfl b{color:#475569}.hfl small{color:#64748b;font-size:12.5px}.hftm{color:#64748b;font-size:12.5px;white-space:nowrap}.hfsub{font-size:12.5px;color:#9f1239;font-weight:400;margin-top:3px}.hfact{margin-top:6px}.hfbtn{min-height:40px}.hmk{display:flex;gap:8px;flex-wrap:wrap}.hmk label{display:flex;align-items:center;gap:6px;border:1px solid #cbd5e1;border-radius:10px;padding:8px 14px;min-height:44px;cursor:pointer;font-weight:600}.hmk label:has(input:checked){border-color:var(--c);background:#f0f9ff}.htnote.hf.none{display:block;background:#f0fdf4;border-color:#bbf7d0;color:#166534;font-weight:600;padding:8px 12px}.htnote.hf.none small{font-weight:400;color:#4b7c5d}.hfk{display:inline-block;font-size:12px;font-weight:700;border-radius:6px;padding:0 6px;margin-right:2px;white-space:nowrap}.hfk.s{background:#ede9fe;color:#5b21b6}.hfk.f{background:#ffe4e6;color:#be123c}.hfk.g{background:#ffedd5;color:#9a3412}.hfk.c{background:#f1f5f9;color:#475569}.hfk.o{background:#e0f2fe;color:#075985}',
    '.htnote.ns{display:block;background:#f5f3ff;border:1px solid #c4b5fd;color:#4c1d95}.htnsh{font-size:14.5px;margin-bottom:8px}.htnsl{display:flex;flex-wrap:wrap;gap:6px}.htnsp{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;background:#fff;border:1px solid #ddd6fe;font-size:14px;font-weight:600;color:#3b0764}.htnsp small{font-weight:400;color:#6b5b95;font-size:12.5px}.htnsp i{font-style:normal;font-size:11.5px;background:#ffedd5;color:#9a3412;border-radius:6px;padding:0 5px}.htnsp em{font-style:normal;font-size:11.5px;background:#fee2e2;color:#991b1b;border-radius:6px;padding:0 5px}.htnsn{margin-top:8px;font-size:12.5px;color:#5b4b8a}'
    + '.htcmp{background:#fef2f2;border:2px solid #f87171;border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:14px;color:#7f1d1d}.htcmpg{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-top:8px}'
    + '.htcmpf{margin:0;background:#fff;border-radius:10px;padding:6px;text-align:center}.htcmpf .htfimg{min-height:120px;display:grid;place-items:center}.htcmpf img{width:100%;max-height:260px;object-fit:contain;border-radius:8px}.htcmpf figcaption{font-size:12.5px;color:#475569;margin-top:4px}.htnoimg{color:#94a3b8;font-size:13px}'
    + '.htface{display:inline-block;background:#dbeafe;color:#1e40af;border-radius:6px;padding:1px 7px;font-size:12.5px;font-weight:700;white-space:nowrap}.htfbox{background:#f8fafc;border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px}.htfg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.htfi{display:flex;flex-direction:column;gap:3px;font-size:14px}.htfi .btn{align-self:flex-start;margin-top:4px}.htfimg img{width:100%;max-width:240px;border-radius:10px;margin-top:4px;display:block}@media (max-width:560px){.htfg{grid-template-columns:1fr}}',
    '.htp{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:13px;font-weight:600;white-space:nowrap;margin:1px 0}.htp.ok{background:#dcfce7;color:#166534}.htp.bad{background:#fee2e2;color:#b91c1c}.htp.lv{background:#ede9fe;color:#5b21b6}.htp.late{background:#ffedd5;color:#c2410c}.htp.warn{background:#fef3c7;color:#92400e}.htp.wait{background:#fff7ed;color:#c2410c;border:1px dashed #fb923c}.htp.off{background:#f1f5f9;color:#475569}.htp.edit{background:#e0e7ff;color:#3730a3}.htrm{color:#475569;font-size:13px}',
    '.htec{width:28px;text-align:center;color:#64748b}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.hthint{margin:2px 2px 8px;color:#475569;font-size:13px}',
    '.htnote{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:12px;margin:0 0 10px;font-size:14px}.htnote.warn{background:#fffbeb;border:1px solid #fcd34d;color:#78350f}.htnote.wait{background:#fff7ed;border:1px solid #fdba74;color:#7c2d12}.htnote .btn{min-height:36px}',
    '.htcards{display:none}.htc{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:#fff;border:1px solid var(--line);border-left:4px solid #cbd5e1;border-radius:12px;padding:10px 12px;margin:0 0 8px;cursor:pointer}.htc.abs{border-left-color:#dc2626}.htc.late{border-left-color:#ea580c}.htc.mis{border-left-color:#d97706}.htc.lv{border-left-color:#7c3aed}.htc.off{border-left-color:#94a3b8;color:#64748b}',
    '.htch{display:flex;justify-content:space-between;gap:8px;font-size:15px}.htce{color:#64748b;font-size:16px}.htcm{font-size:13px;color:#64748b;margin-top:2px}.htct{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;margin-top:6px}.htcp{margin-top:6px;display:flex;flex-wrap:wrap;gap:4px}',
    '@media (max-width:700px){.htsum{grid-template-columns:repeat(2,1fr)}.htsum div:first-child{grid-column:1/-1}.htab{margin-left:0}.htdesk{display:none}.htcards{display:block}.htlb select{min-height:44px}.htbar .chip{min-height:40px}}'
  ].join('\n');
  document.head.appendChild(css);
})();
