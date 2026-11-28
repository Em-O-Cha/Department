// แปลหน้าที่ฝังในการ์ดผู้บริหาร (ฝ่ายขาย / ฝ่ายการตลาด) เป็นภาษาอังกฤษ — ผู้ใช้ขอ 28/11/69
// ใช้เมื่อหน้านั้นเปิดด้วย ?lang=en (หน้าผู้บริหารใส่ให้เมื่อเลือก EN) · คำแปลจาก i18n.js (window.I18N_EN) ชุดเดียวกับระบบงานองค์กร
// ข้อความที่ไม่มีในคำแปล (ชื่อสินค้า ผล AI ฯลฯ) ขอให้หน้าผู้บริหารแปลให้ทาง postMessage (deptTranslate · Google Translate)
(function () {
  if (window.__deptI18n) return; window.__deptI18n = true;
  var TH_MS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var TH_ISO_RE = /(^|[^\w\-\/.])((?:19|20)\d\d)-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?)?(?![\w\-\/])/g;
  var TH_CHR = /[฀-๿]/, EN_MS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var EN_MF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var TH_DMY_RE = /(\d{1,2}) (ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)(?: (\d{4}|\d{2})(?!\d))?/g;
  var TH_MF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var TH_MY_RE = /(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)(?:\s?(\d{4}|\d{2})(?!\d))?/g;
  function trWord(t) {
    var D = window.I18N_EN || {}, U = window.I18N_UNITS || {}, m;
    if (D[t]) return D[t];
    if ((m = t.match(/^([^฀-๿A-Za-z0-9]+)(.+)$/))) { var w1 = trWord(m[2].trim()); if (w1 !== m[2].trim()) return m[1] + w1; }
    if ((m = t.match(/^(.+?)\s+(\d{1,2} [A-Z][a-z]{2}(?: \d{4})?(?: \d\d:\d\d)?)$/)) && D[m[1]]) return D[m[1]] + ' ' + m[2];
    if ((m = t.match(/^(.+?)\s+([^\s฀-๿A-Za-z0-9]+\s*[\d,.]+)$/)) && D[m[1]]) return D[m[1]] + ' ' + m[2];
    if ((m = t.match(/^เช่น\s*(.+)$/))) return 'e.g. ' + trEn(m[1]);
    if ((m = t.match(/^(?:และ)?อีก\s*([\d,.]+)\s*(\S+)$/)) && (U[m[2]] || D[m[2]])) return (t.indexOf('และ') === 0 ? 'and ' + m[1] + ' more ' : 'in ' + m[1] + ' ') + (U[m[2]] || D[m[2]]).toLowerCase();
    if ((m = t.match(/^([\d,.]+)\s*(\S+)$/)) && U[m[2]]) return m[1] + ' ' + U[m[2]];
    if ((m = t.match(/^([\d,.]+%)\s*(.+)$/)) && D[m[2]]) return m[1] + ' ' + D[m[2]];
    if ((m = t.match(/^(.+?)\s*([\d,.]+)$/)) && D[m[1].trim()]) return D[m[1].trim()] + ' ' + m[2];
    if ((m = t.match(/^(.+?)\s*\(([^)]*)\)$/)) && TH_CHR.test(m[1])) { var w0 = trEn(m[1]); if (w0 !== m[1]) return w0 + ' (' + trEn(m[2]) + ')'; }
    if ((m = t.match(/^(.+?)\s+([\d,.]+)\s*(\S+)$/)) && D[m[1]] && U[m[3]]) return D[m[1]] + ' ' + m[2] + ' ' + U[m[3]];
    if ((m = t.match(/^([\d,.]+)\s+(.+)$/)) && D[m[2]]) return m[1] + ' ' + D[m[2]];
    if ((m = t.match(/^(.+?)([\s:*…?!]+)$/)) && D[m[1]]) return D[m[1]] + m[2];
    return t;
  }
  function trEn(s) {
    if (!s || !TH_CHR.test(s)) return s;
    var D = window.I18N_EN || {}, lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], core = s.trim();
    if (D[core]) return lead + D[core] + tail;
    core = core.replace(TH_DMY_RE, function (a, d, mo, y) { return d + ' ' + EN_MS[TH_MS.indexOf(mo)] + (y ? ' ' + (y.length === 2 ? 2500 + +y - 543 : +y - 543) : ''); });
    core = core.replace(TH_MY_RE, function (a, mo, y) { var i = TH_MS.indexOf(mo), full = i < 0; if (full) i = TH_MF.indexOf(mo); return (full ? EN_MF : EN_MS)[i] + (y ? ' ' + (y.length === 2 ? 2500 + +y - 543 : +y > 2400 ? +y - 543 : +y) : ''); });
    core = core.replace(/พ\.ศ\.\s*(\d{4})/g, function (a, y) { return String(+y - 543); });
    if (!TH_CHR.test(core)) return lead + core + tail;
    var w = trWord(core); if (w !== core) return lead + w + tail;
    var parts = core.split(/(\s*[·|•\/,:–—()\[\]]\s*|\s+-\s+|\n)/);
    var r = parts.map(function (p, i) { if (i % 2) return p; var t = p.trim(); return t && TH_CHR.test(t) ? p.replace(t, trWord(t)) : p; }).join('');
    if (TH_CHR.test(r)) r = r.replace(/[฀-๿][฀-๿ .%]*[฀-๿.]|[฀-๿]/g, function (run) { var k = run.trim(), U = window.I18N_UNITS || {}; var v = U[k] || D[k] || (k.slice(-1) === '.' && D[k.slice(0, -1)]); if (!v && / /.test(k)) { var ws = k.split(/ +/).map(function (w) { return D[w] || U[w] || w; }); if (ws.some(function (w, i) { return w !== k.split(/ +/)[i]; })) v = run.replace(k, ws.join(' ')); else v = ''; } else if (v) v = run.replace(k, v); return v || run; });
    return lead + r + tail;
  }
  var NOI = 'script,style,textarea,code,pre,[contenteditable],[data-noi18n]';
  var TXT = new WeakMap(), MTC = {}, MTQ = {}, MTF = {}, mtT = null, mtSeq = 0, mtWait = {};
  try { MTC = JSON.parse(localStorage.getItem('emb_mt_v1') || '{}') || {}; } catch (e) { MTC = {}; }
  var PARENT = 'https://em-o-cha.github.io';
  function mtGet(src, cur) {
    var k = String(src).replace(/\s+/g, ' ').trim();
    if (!k || k.length > 1500 || !/[\u0E01-\u0E3A\u0E40-\u0E5B]/.test(k)) return cur;
    if (MTC[k]) return String(src).match(/^\s*/)[0] + MTC[k] + String(src).match(/\s*$/)[0];
    if (!MTF[k]) { MTQ[k] = 1; if (!mtT) mtT = setTimeout(mtFlush, 400); }
    return cur;
  }
  function mtFlush() {
    mtT = null;
    var keys = Object.keys(MTQ).filter(function (k) { return !MTC[k] && !MTF[k]; }).slice(0, 60);
    keys.forEach(function (k) { delete MTQ[k]; MTF[k] = 1; });
    if (!keys.length || window.top === window) return;
    var id = ++mtSeq; mtWait[id] = keys;
    try { window.top.postMessage({ deptI18n: 'mt', id: id, texts: keys }, PARENT); } catch (e) {}
    if (Object.keys(MTQ).length) mtT = setTimeout(mtFlush, 300);
  }
  window.addEventListener('message', function (e) {
    var d = e.data; if (e.origin !== PARENT || !d || d.deptI18n !== 'mtr' || !mtWait[d.id]) return;
    var tr = d.tr || {}; mtWait[d.id].forEach(function (k) { if (tr[k]) { MTC[k] = tr[k]; delete MTF[k]; } }); delete mtWait[d.id];
    try { if (Object.keys(MTC).length > 5000) MTC = {}; localStorage.setItem('emb_mt_v1', JSON.stringify(MTC)); } catch (e2) {}
    fixTree(document.body); chartsRedo();
  });
  function fixText(n) {
    var cur = n.nodeValue, rec = TXT.get(n), orig = rec && rec.v === cur ? rec.o : cur;
    if (!orig || !TH_CHR.test(orig)) { if (rec) TXT.delete(n); return; }
    var p = n.parentNode; if (!p || !p.closest || p.closest(NOI)) return; if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', orig.replace(/\s+/g, ' ').trim());
    var out = trEn(orig);
    if (TH_CHR.test(out)) out = mtGet(orig, out);
    if (out !== cur) n.nodeValue = out;
    TXT.set(n, { o: orig, v: out });
  }
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  function fixAttrs(el) {
    if (!el.getAttribute || (el.closest && el.closest('script,style,[data-noi18n]'))) return;
    var st = el.__i18n || (el.__i18n = {});
    ATTRS.forEach(function (a) {
      var cur = el.getAttribute(a); if (cur == null) return;
      var rec = st[a], orig = rec && rec.v === cur ? rec.o : cur;
      if (!TH_CHR.test(orig)) return;
      var out = trEn(orig); if (out !== cur) el.setAttribute(a, out); st[a] = { o: orig, v: out };
    });
  }
  function fixTree(el) {
    if (!el) return;
    if (el.nodeType === 3) return fixText(el);
    if (el.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(el.tagName)) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t, list = [];
    while ((t = w.nextNode())) list.push(t);
    list.forEach(fixText);
    fixAttrs(el); Array.prototype.forEach.call(el.querySelectorAll('[placeholder],[title],[aria-label]'), fixAttrs);
  }
  // กราฟ Chart.js วาดตัวหนังสือบน canvas — แปลชื่อแกน / ป้าย / คำอธิบาย ก่อนวาด (หน้าเรียก I18N_CHART(config))
  function trC(v) { var r = trEn(v); return TH_CHR.test(r) ? mtGet(v, r) : r; }   // ป้ายกราฟ: คำแปล → ถ้ายังเป็นไทย ใช้คำแปลอัตโนมัติ (ถ้ายังไม่มี ส่งไปแปล แล้ววาดกราฟใหม่เมื่อได้ผล)
  function trAny(v) { return typeof v === 'string' ? trC(v) : Array.isArray(v) ? v.map(trAny) : v; }
  function chartsRedo() {
    var C = window.Chart, list = C && C.instances ? Object.keys(C.instances).map(function (k) { return C.instances[k]; }) : [];
    list.forEach(function (c) {
      try {
        var d = c.data; if (!d || !d.__i18nL) return;
        d.labels = trAny(d.__i18nL);
        (d.datasets || []).forEach(function (x) { if (x.__i18nL) x.label = trC(x.__i18nL); });
        c.update('none');
      } catch (e) {}
    });
  }
  function wrapFn(f) { return function () { return trAny(f.apply(this, arguments)); }; }
  function trOpts(o, depth) {
    if (!o || typeof o !== 'object' || depth > 6) return;
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (typeof v === 'function' && !v.__i18n && /callback|label|title|footer|formatter|afterLabel|beforeLabel/i.test(k)) { o[k] = wrapFn(v); o[k].__i18n = 1; }
      else if (typeof v === 'string' && /^(text|label|title)$/.test(k)) o[k] = trC(v);
      else if (Array.isArray(v) && k === 'text') o[k] = trAny(v);
      else if (v && typeof v === 'object' && !Array.isArray(v) && k !== 'data') trOpts(v, depth + 1);
    });
  }
  window.I18N_CHART = function (cfg) {
    try {
      if (cfg && cfg.data) {
        if (cfg.data.labels) { cfg.data.__i18nL = cfg.data.labels.slice(); cfg.data.labels = trAny(cfg.data.labels); }
        (cfg.data.datasets || []).forEach(function (d) { if (typeof d.label === 'string') { d.__i18nL = d.label; d.label = trC(d.label); } });
      }
      if (cfg && cfg.options) trOpts(cfg.options, 0);
    } catch (e) {}
    return cfg;
  };
  window.I18N_TR = trEn;
  document.documentElement.lang = 'en';
  var titleTH = document.title; if (TH_CHR.test(titleTH)) document.title = trEn(titleTH);
  function start() {
    fixTree(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') fixText(m.target);
        else if (m.type === 'attributes') fixAttrs(m.target);
        else Array.prototype.forEach.call(m.addedNodes, fixTree);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
