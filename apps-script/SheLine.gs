// ==================== ฝ่ายความปลอดภัย: ส่งรายงานสิ่งผิดปกติให้เซ็นรับทราบใน LINE (ผู้ใช้ขอ 2/12/69) ====================
// LINE OA ของฝ่ายความปลอดภัยเอง (ผู้ใช้เลือก): Script Property SHE_LINE_TOKEN (วางในหน้า "LINE เซ็นรับทราบ")
// คนที่เกี่ยวข้อง 7 ช่อง: จป.วิชาชีพ (she) · เจ้าของพื้นที่ G1–G5 · ผู้จัดการ (mgr) — Script Property SHE_AB_PEOPLE
//   { slot: { name, uid, lineName, sig (ไฟล์ลายเซ็น PNG ใน Drive ไม่เปิดสาธารณะ) } } · ผูก LINE = คนนั้นพิมพ์ "ลงทะเบียน <รหัส>" ในแชทกับบอท
// ลำดับ: จป. กดส่ง (ลายเซ็น จป. ใส่ให้ทันที) → เจ้าของพื้นที่ของอาคารในรายงาน กด "รับทราบ" ในการ์ด LINE (ใส่ลายเซ็นที่อัปโหลดไว้)
//   → แจ้ง จป. (LINE + หน้าเว็บ) → จป. กดส่งให้ผู้จัดการ → ผู้จัดการกดรับทราบ → ครบ 3 ลายเซ็น
// สถานะเก็บในคอลัมน์ "ลงนามรับทราบ (LINE)" ของแท็บรายงานสิ่งผิดปกติ = JSON { she, owner, mgr, back }
var SHE_AB_VIEW_ = 'https://em-o-cha.github.io/Department/sheab.html';
var SHE_AB_SITE_ = 'https://em-o-cha.github.io/Department/';
var SHE_AB_SLOTS_ = ['she', 'G1', 'G2', 'G3', 'G4', 'G5', 'mgr'];
var SHE_AB_ROLE_ = { she: 'จป.วิชาชีพ', mgr: 'ผู้จัดการ', G1: 'เจ้าของพื้นที่ G1', G2: 'เจ้าของพื้นที่ G2', G3: 'เจ้าของพื้นที่ G3', G4: 'เจ้าของพื้นที่ G4', G5: 'เจ้าของพื้นที่ G5' };
var SHE_GREEN_ = '#4d7c0f';

function sheTok_() { return props_().getProperty('SHE_LINE_TOKEN') || ''; }
function sheDeptObj_() { return DEPARTMENTS.filter(function (x) { return DEPT_MODULES_[x.key] === 'safety'; })[0]; }
function sheLineJson_(k, def) { try { var o = JSON.parse(props_().getProperty(k) || ''); return o == null ? def : o; } catch (e) { return def; } }
function shePeople_() {
  var p = sheLineJson_('SHE_AB_PEOPLE', {}), out = {};
  SHE_AB_SLOTS_.forEach(function (s) { var x = p[s] || {}; out[s] = { name: String(x.name || ''), uid: String(x.uid || ''), lineName: String(x.lineName || ''), sig: String(x.sig || ''), at: x.at || '' }; });
  return out;
}
function shePeopleSave_(p) { props_().setProperty('SHE_AB_PEOPLE', JSON.stringify(p)); }
function sheAbSign_(text) {
  var secret = hrProp_('SHE_SIGN_SECRET', function () { return hrRand_(32); });
  return Utilities.computeHmacSha256Signature(String(text), secret).slice(0, 8).map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}
function sheAbViewUrl_(id) { return SHE_AB_VIEW_ + '?id=' + encodeURIComponent(id) + '&s=' + sheAbSign_('ab|' + id); }
function sheAbDay_(iso) { var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); return m ? m[3] + '/' + m[2] + '/' + String(Number(m[1]) + 543).slice(-2) + (m[4] ? ' ' + m[4] + ':' + m[5] + ' น.' : '') : '-'; }
function sheAbPlace_(r) { return [r.building === 'other' ? (r.buildingOther || 'อื่น ๆ') : r.building, r.spot].filter(Boolean).join(' · '); }
function sheAbSignOf_(row) { var s = sheJson_(row && row.sign, {}); return s && typeof s === 'object' ? s : {}; }
// ลายเซ็นทุกไฟล์ที่เคยอัปโหลด (เอกสารเก่ายังอ้างถึงได้แม้เปลี่ยนลายเซ็นแล้ว)
function sheSigIds_() { var a = sheLineJson_('SHE_AB_SIGIDS', []); return Array.isArray(a) ? a : []; }

// ---------- LINE พื้นฐาน ----------
function sheBot_(token) {
  if (!token) return null;
  var c = CacheService.getScriptCache(), k = 'she_bot_' + lineTokKey_(token), v = c.get(k);
  if (v) return JSON.parse(v);
  var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/info', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  var j = JSON.parse(r.getContentText()), o = { userId: j.userId || '', name: j.displayName || '', basicId: j.basicId || '' };
  c.put(k, JSON.stringify(o), 21600);
  return o;
}
function sheIsMyBot_(destination) {
  try { var t = sheTok_(), b = destination && t && sheBot_(t); return !!(b && b.userId === destination); } catch (e) { return false; }
}
function sheLineText_(t) { return { type: 'text', text: String(t).slice(0, 4900) }; }
function sheReply_(replyToken, messages) {
  var token = sheTok_(); if (!token || !replyToken) return;
  UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token }, payload: JSON.stringify({ replyToken: replyToken, messages: messages.slice(0, 5) }) });
}
function shePush_(to, messages) {
  var token = sheTok_();
  if (!token) return { ok: false, error: 'ยังไม่ได้ใส่ Token ของ LINE OA ฝ่ายความปลอดภัย (หน้า "LINE เซ็นรับทราบ")' };
  if (!to) return { ok: false, error: 'ผู้รับยังไม่ได้ผูก LINE' };
  var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token }, payload: JSON.stringify({ to: to, messages: messages.slice(0, 5) }) });
  if (r.getResponseCode() !== 200) {
    var msg = ''; try { msg = JSON.parse(r.getContentText()).message || ''; } catch (e) {}
    return { ok: false, error: 'ส่ง LINE ไม่สำเร็จ (' + r.getResponseCode() + ')' + (msg ? ': ' + msg : '') + (r.getResponseCode() === 400 ? ' — ผู้รับอาจบล็อกหรือยังไม่ได้เพิ่มบอทเป็นเพื่อน' : '') };
  }
  return { ok: true };
}
function sheProfileName_(uid) {
  var token = sheTok_(); if (!token || !uid) return '';
  try {
    var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/profile/' + encodeURIComponent(uid), { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()).displayName || '' : '';
  } catch (e) { return ''; }
}

// ---------- การ์ด ----------
function sheAbRow_(k, v, color, bold) {
  return { type: 'box', layout: 'baseline', spacing: 'sm', contents: [
    { type: 'text', text: k, size: 'sm', color: '#64748B', flex: 3 },
    { type: 'text', text: String(v || '-').slice(0, 300), size: 'sm', color: color || '#0F172A', flex: 7, wrap: true, weight: bold ? 'bold' : 'regular' }] };
}
// แถบลำดับลายเซ็น ✓ จป. · ✓ เจ้าของพื้นที่ · ○ ผู้จัดการ
function sheAbSteps_(sign) {
  var it = function (label, done, wait) {
    return { type: 'box', layout: 'vertical', flex: 1, spacing: 'xs', contents: [
      { type: 'text', text: done ? '✓' : wait ? '⏳' : '○', size: 'lg', weight: 'bold', align: 'center', color: done ? '#16A34A' : wait ? '#D97706' : '#94A3B8' },
      { type: 'text', text: label, size: 'xxs', align: 'center', wrap: true, color: done ? '#166534' : '#64748B' }] };
  };
  var o = sign.owner || {}, m = sign.mgr || {};
  return { type: 'box', layout: 'horizontal', backgroundColor: '#F8FAFC', cornerRadius: '10px', paddingAll: '8px', contents: [
    it('จป.วิชาชีพ', !!(sign.she && sign.she.at), false), it('เจ้าของพื้นที่', !!o.at, !!(o.sentAt && !o.at)), it('ผู้จัดการ', !!m.at, !!(m.sentAt && !m.at))] };
}
function sheAbHead_(color, small, title, sub) {
  return { type: 'box', layout: 'vertical', backgroundColor: color, paddingAll: '16px', spacing: 'xs', contents: [
    { type: 'text', text: small, size: 'xs', color: '#FFFFFFCC', weight: 'bold' },
    { type: 'text', text: title, size: 'lg', color: '#FFFFFF', weight: 'bold', wrap: true },
    { type: 'text', text: sub, size: 'xs', color: '#FFFFFFDD', wrap: true }] };
}
// การ์ดขอเซ็นรับทราบ (ส่งถึงเจ้าของพื้นที่ / ผู้จัดการ)
function sheAbReqFlex_(r, stage) {
  var sign = sheAbSignOf_(r), me = sign[stage] || {}, files = purParseFiles_(r.files);
  var topics = String(r.topics || '').split(',').filter(String).map(function (k) { return k === 'other' ? 'อื่น ๆ' + (r.topicOther ? ': ' + r.topicOther : '') : SHE_AB_TOPICS_[k]; }).filter(String).join(', ');
  var body = [
    sheAbRow_('เลขที่', r.code, null, true), sheAbRow_('วันที่แจ้ง', sheAbDay_(r.reportDate)), sheAbRow_('สถานที่', sheAbPlace_(r)),
    sheAbRow_('หัวข้อ', topics || '-'), sheAbRow_('สิ่งที่พบ', String(r.detail || '').slice(0, 220)),
    sheAbRow_('ผู้แจ้ง', [r.reporter, r.reporterDept].filter(Boolean).join(' · '))];
  if (r.responsible || r.fixPlan) body.push(sheAbRow_('แนวทางแก้ไข', [r.responsible, r.fixPlan].filter(Boolean).join(' · ').slice(0, 200)));
  if (r.dueDate) body.push(sheAbRow_('กำหนดเสร็จ', sheAbDay_(r.dueDate), '#B45309', true));
  body.push({ type: 'separator', margin: 'md' });
  body.push({ type: 'text', margin: 'md', size: 'xs', color: '#166534', wrap: true, text: '✍️ ' + (sign.she && sign.she.name ? sign.she.name + ' ' : '') + '(จป.วิชาชีพ) เซ็นแล้ว' + (stage === 'mgr' && sign.owner && sign.owner.at ? ' · ' + (sign.owner.name || 'เจ้าของพื้นที่') + ' (เจ้าของพื้นที่) เซ็นแล้ว' : '') });
  body.push(sheAbSteps_(sign));
  body.push({ type: 'text', size: 'xs', color: '#64748B', wrap: true, text: 'กด "ดูเอกสาร" เพื่ออ่านแบบรายงานฉบับเต็ม แล้วกด "รับทราบ & เซ็นชื่อ" — ระบบใส่ลายเซ็นของคุณในเอกสารให้ทันที' });
  var bubble = { type: 'bubble', size: 'mega',
    header: sheAbHead_(stage === 'mgr' ? '#1E3A8A' : SHE_GREEN_, 'ฝ่ายความปลอดภัยฯ · ขอเซ็นรับทราบ', '📋 แบบรายงานสิ่งผิดปกติ ' + (r.code || ''), 'ถึง ' + (me.name || SHE_AB_ROLE_[me.slot || stage] || '') + ' (' + (stage === 'mgr' ? 'ผู้จัดการ' : 'เจ้าของพื้นที่ ' + (me.slot || r.building)) + ')'),
    body: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '16px', contents: body },
    footer: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '12px', contents: [
      { type: 'button', style: 'primary', color: '#16A34A', height: 'md', action: { type: 'postback', label: '✍️ รับทราบ & เซ็นชื่อ', data: 'sab|' + r.id + '|' + stage, displayText: 'รับทราบรายงาน ' + (r.code || '') } },
      { type: 'button', style: 'secondary', height: 'sm', action: { type: 'uri', label: '📄 ดูเอกสาร', uri: sheAbViewUrl_(r.id) } }] } };
  if (files[0] && files[0].id) bubble.hero = { type: 'image', url: 'https://lh3.googleusercontent.com/d/' + files[0].id + '=w1024', size: 'full', aspectRatio: '20:13', aspectMode: 'cover', action: { type: 'uri', uri: sheAbViewUrl_(r.id) } };
  return { type: 'flex', altText: '📋 ขอเซ็นรับทราบรายงานสิ่งผิดปกติ ' + (r.code || '') + ' · ' + sheAbPlace_(r), contents: bubble };
}
// การ์ดยืนยัน "เซ็นรับทราบเรียบร้อยแล้ว" (ตอบคนที่กด)
function sheAbAckFlex_(r, stage, already) {
  var sign = sheAbSignOf_(r), me = sign[stage] || {}, all = !!(sign.mgr && sign.mgr.at);
  return { type: 'flex', altText: '✅ เซ็นรับทราบเรียบร้อยแล้ว · ' + (r.code || ''), contents: { type: 'bubble', size: 'mega',
    header: { type: 'box', layout: 'vertical', paddingAll: '18px', spacing: 'xs', background: { type: 'linearGradient', angle: '135deg', startColor: '#15803D', endColor: '#22C55E' }, contents: [
      { type: 'text', text: '✅', size: '3xl', align: 'center' },
      { type: 'text', text: already ? 'เซ็นรับทราบไปแล้ว' : 'เซ็นรับทราบเรียบร้อยแล้ว', size: 'xl', weight: 'bold', color: '#FFFFFF', align: 'center', wrap: true },
      { type: 'text', text: 'แบบรายงานสิ่งผิดปกติ ' + (r.code || ''), size: 'sm', color: '#FFFFFFE6', align: 'center' }] },
    body: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '16px', contents: [
      sheAbRow_('ผู้เซ็น', (me.name || me.lineName || '-') + ' (' + (stage === 'mgr' ? 'ผู้จัดการ' : 'เจ้าของพื้นที่ ' + (me.slot || r.building)) + ')', null, true),
      sheAbRow_('เวลา', sheAbDay_(me.at)), sheAbRow_('สถานที่', sheAbPlace_(r)), sheAbRow_('สิ่งที่พบ', String(r.detail || '').slice(0, 120)),
      sheAbSteps_(sign),
      { type: 'text', size: 'xs', wrap: true, color: '#166534', text: all ? 'เอกสารครบ 3 ลายเซ็นแล้ว ✓' : 'ระบบส่งเอกสารที่เซ็นแล้วกลับไปให้ฝ่ายความปลอดภัย (จป.) เรียบร้อย' }] },
    footer: { type: 'box', layout: 'vertical', paddingAll: '12px', contents: [
      { type: 'button', style: 'primary', color: '#15803D', height: 'sm', action: { type: 'uri', label: '📄 ดูเอกสารที่เซ็นแล้ว', uri: sheAbViewUrl_(r.id) } }] } } };
}
// แจ้ง จป.: เอกสารกลับมาแล้ว
function sheAbBackFlex_(r, stage) {
  var sign = sheAbSignOf_(r), me = sign[stage] || {};
  var next = stage === 'owner' ? 'เข้าระบบ → รายงานสิ่งผิดปกติ → กด "ส่งให้ผู้จัดการเซ็นรับทราบ"' : 'เอกสารครบ 3 ลายเซ็นแล้ว ✓';
  return { type: 'flex', altText: '📨 ' + (me.name || '') + ' เซ็นรับทราบ ' + (r.code || '') + ' แล้ว', contents: { type: 'bubble', size: 'kilo',
    header: sheAbHead_(stage === 'mgr' ? '#1E3A8A' : SHE_GREEN_, '📨 เอกสารกลับมาแล้ว', (me.name || '-') + ' เซ็นรับทราบแล้ว', (stage === 'mgr' ? 'ผู้จัดการ' : 'เจ้าของพื้นที่ ' + (me.slot || r.building)) + ' · ' + sheAbDay_(me.at)),
    body: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '14px', contents: [
      sheAbRow_('เลขที่', r.code, null, true), sheAbRow_('สถานที่', sheAbPlace_(r)), sheAbSteps_(sign),
      { type: 'text', size: 'xs', wrap: true, color: '#334155', text: next }] },
    footer: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '10px', contents: [
      { type: 'button', style: 'primary', color: SHE_GREEN_, height: 'sm', action: { type: 'uri', label: '📄 ดูเอกสาร', uri: sheAbViewUrl_(r.id) } }].concat(stage === 'owner' ? [
      { type: 'button', style: 'secondary', height: 'sm', action: { type: 'uri', label: 'เปิดระบบงานองค์กร', uri: SHE_AB_SITE_ } }] : []) } } };
}

// ---------- Webhook ----------
function sheLineWebhook_(events) {
  (events || []).forEach(function (ev) {
    try {
      var src = ev.source || {};
      if (ev.type === 'follow') return sheReply_(ev.replyToken, [sheLineText_('สวัสดีครับ 🙏 บอทนี้ส่งแบบรายงานสิ่งผิดปกติจากฝ่ายความปลอดภัยให้เซ็นรับทราบ\n\nถ้าได้รับรหัสจากฝ่ายความปลอดภัย พิมพ์\nลงทะเบียน <รหัส>\nเช่น ลงทะเบียน AB12CD')]);
      if (ev.type === 'postback') {
        var p = String((ev.postback || {}).data || '').split('|');
        if (p[0] === 'sab' && p[1] && (p[2] === 'owner' || p[2] === 'mgr')) return sheAbAck_(ev, p[1], p[2]);
        return;
      }
      if (ev.type !== 'message' || !ev.message || ev.message.type !== 'text') return;
      var text = String(ev.message.text).trim(), m;
      if ((m = text.match(/^ลงทะเบียน\s*([A-Z0-9]{6})$/i))) {
        if (src.type !== 'user' || !src.userId) return sheReply_(ev.replyToken, [sheLineText_('พิมพ์คำสั่งนี้ในแชทส่วนตัวกับบอท (ไม่ใช่ในกลุ่ม)')]);
        hrRate_('shereg', 30, 3600);
        var c = sheLineJson_('SHE_LINE_REG', null);
        if (!c || c.exp < Date.now() || m[1].toUpperCase() !== c.code) return sheReply_(ev.replyToken, [sheLineText_('รหัสหมดอายุหรือไม่ถูกต้อง — ขอรหัสใหม่จากฝ่ายความปลอดภัย (ใช้ได้ 10 นาที)')]);
        props_().deleteProperty('SHE_LINE_REG');
        var people = shePeople_(), nm = sheProfileName_(src.userId);
        var me = people[c.slot]; if (!me) return;
        me.uid = src.userId; me.lineName = nm; me.at = purNow_();
        shePeopleSave_(people);
        try { purLogWrite_(sheBook_(sheDeptObj_()), 'ผูก LINE เซ็นรับทราบ', 'she_settings', c.slot, SHE_AB_ROLE_[c.slot] + ' · ' + (me.name || nm)); } catch (e) {}
        return sheReply_(ev.replyToken, [sheLineText_('✅ ผูก LINE เรียบร้อย\n' + (me.name || nm || '') + ' = ' + SHE_AB_ROLE_[c.slot] + '\nเมื่อมีแบบรายงานสิ่งผิดปกติที่ต้องเซ็นรับทราบ จะได้รับการ์ดทางแชทนี้')]);
      }
    } catch (err) { Logger.log('sheLineWebhook_ ' + err); }
  });
}
function sheAbAck_(ev, id, stage) {
  var uid = (ev.source || {}).userId || '', dept = sheDeptObj_();
  var out = purLocked_(function () {
    var ss = sheBook_(dept), row = purRead_(ss, 'she_abnormal').filter(function (x) { return x.id === id; })[0];
    if (!row) return { text: 'รายงานนี้ถูกลบออกจากระบบแล้ว' };
    var sign = sheAbSignOf_(row), st = sign[stage];
    if (!st || !st.sentAt) return { text: 'รายงาน ' + row.code + ' ยังไม่ได้ส่งให้เซ็นในขั้นนี้' };
    if (!uid || st.uid !== uid) return { text: '⛔ ปุ่มนี้สำหรับ ' + (st.name || SHE_AB_ROLE_[st.slot || stage]) + ' เท่านั้น' };
    if (st.at) return { flex: sheAbAckFlex_(row, stage, true) };
    st.at = purNow_(); st.lineName = sheProfileName_(uid) || st.lineName || '';
    sign.back = stage;
    row.sign = JSON.stringify(sign); row.updatedAt = purNow_();
    purWrite_(ss, 'she_abnormal', row);
    purLogWrite_(ss, 'เซ็นรับทราบทาง LINE', 'she_abnormal', row.id, row.code + ' · ' + (stage === 'mgr' ? 'ผู้จัดการ' : 'เจ้าของพื้นที่ ' + (st.slot || '')) + ' ' + (st.name || st.lineName));
    return { flex: sheAbAckFlex_(row, stage, false), row: row };
  });
  try { rcTouchDept_(dept.key); } catch (e) {}
  sheReply_(ev.replyToken, [out.flex || sheLineText_(out.text)]);
  if (out.row) {   // แจ้ง จป. ทาง LINE ด้วย (ผู้ใช้เลือก: คนที่กด + จป.)
    var she = shePeople_().she;
    if (she.uid && she.uid !== uid) shePush_(she.uid, [sheAbBackFlex_(out.row, stage)]);
  }
}

// ---------- API หน้าเว็บ (ฝ่ายความปลอดภัย) ----------
function sheLineInfo(token) {
  requireShe_(token);
  var tok = sheTok_(), bot = null; try { bot = sheBot_(tok); } catch (e) {}
  var people = shePeople_(), reg = sheLineJson_('SHE_LINE_REG', null), out = {};
  SHE_AB_SLOTS_.forEach(function (s) { var p = people[s]; out[s] = { role: SHE_AB_ROLE_[s], name: p.name, linked: !!p.uid, lineName: p.lineName, sig: p.sig, at: p.at }; });
  return { ok: true, hasToken: !!tok, tokenOk: !!bot, botName: bot ? bot.name : '', basicId: bot ? bot.basicId : '',
    addUrl: bot && bot.basicId ? 'https://line.me/R/ti/p/' + encodeURIComponent(bot.basicId) : '', webhookUrl: ScriptApp.getService().getUrl(),
    people: out, reg: reg && reg.exp > Date.now() ? { cmd: 'ลงทะเบียน ' + reg.code, slot: reg.slot, left: Math.round((reg.exp - Date.now()) / 1000) } : null };
}
function sheSetLineToken(token, newTok) {
  var dept = requireShe_(token);
  newTok = String(newTok || '').trim();
  if (!newTok) { props_().deleteProperty('SHE_LINE_TOKEN'); return { ok: true, removed: true }; }
  var bot = sheBot_(newTok);
  if (!bot) return { ok: false, error: 'Token ใช้ไม่ได้ — คัดลอก Channel access token (long-lived) จาก LINE Developers ใหม่อีกครั้ง' };
  // OA ที่เคยใช้กับฝ่ายจัดซื้อ (ขออนุมัติ PO ทาง LINE ปิดใช้แล้ว) → ย้ายมาใช้กับฝ่ายความปลอดภัย: ลบการตั้งค่า LINE ของฝ่ายจัดซื้อออก (ผู้ใช้ขอ 2/12/69)
  var purT = props_().getProperty('PUR_LINE_TOKEN'), purB = null;
  try { purB = purT ? sheBot_(purT) : null; } catch (e) {}
  if (purT && (purT === newTok || (purB && purB.userId === bot.userId))) {
    ['PUR_LINE_TOKEN', 'PUR_LINE_GROUP', 'PUR_SEEN_GROUPS', 'PUR_LINE_SETUP', 'PUR_LINE_APPR_CODE'].forEach(function (k) { props_().deleteProperty(k); });
    try { purLogWrite_(purBook_(DEPARTMENTS.filter(function (x) { return x.key === 'PUR'; })[0]), 'ย้าย LINE OA ไปใช้กับฝ่ายความปลอดภัย', 'po_approvals', '', bot.name); } catch (e) {}
  }
  var others = [['ACC_LINE_TOKEN', 'ฝ่ายบัญชี'], ['PROD_LINE_TOKEN', 'ฝ่ายผลิต'], ['HR_LINE_TOKEN', 'ฝ่ายบุคคล'], ['MNT_LINE_TOKEN', 'ฝ่ายช่าง']];
  for (var i = 0; i < others.length; i++) {
    var t = props_().getProperty(others[i][0]), b = null;
    try { b = t ? sheBot_(t) : null; } catch (e) {}
    if (b && b.userId === bot.userId) return { ok: false, error: 'บอทนี้ใช้กับ' + others[i][1] + 'อยู่แล้ว — ใช้ LINE OA ใหม่ของฝ่ายความปลอดภัย' };
  }
  var old = null; try { old = sheBot_(sheTok_()); } catch (e) {}
  props_().setProperty('SHE_LINE_TOKEN', newTok);
  if (old && old.userId !== bot.userId) {   // เปลี่ยน OA → User ID เดิมใช้กับบอทใหม่ไม่ได้ ต้องผูกใหม่
    var people = shePeople_(); SHE_AB_SLOTS_.forEach(function (s) { people[s].uid = ''; people[s].lineName = ''; }); shePeopleSave_(people);
  }
  purLogWrite_(sheBook_(dept), 'ตั้ง LINE OA ฝ่ายความปลอดภัย', 'she_settings', '', bot.name);
  return { ok: true, botName: bot.name };
}
function sheAbSavePerson(token, slot, name) {
  var dept = requireShe_(token);
  if (SHE_AB_SLOTS_.indexOf(slot) < 0) return { ok: false, error: 'ไม่รู้จักตำแหน่งนี้' };
  var people = shePeople_(); people[slot].name = purClean_(name, 80);
  shePeopleSave_(people);
  purLogWrite_(sheBook_(dept), 'ตั้งชื่อผู้เซ็นรับทราบ', 'she_settings', slot, SHE_AB_ROLE_[slot] + ' · ' + people[slot].name);
  return sheLineInfo(token);
}
function sheAbRegCode(token, slot) {
  requireShe_(token);
  if (SHE_AB_SLOTS_.indexOf(slot) < 0) return { ok: false, error: 'ไม่รู้จักตำแหน่งนี้' };
  if (!sheTok_()) return { ok: false, error: 'ใส่ Token ของ LINE OA ฝ่ายความปลอดภัยก่อน (ข้อ 1)' };
  var c = ''; for (var i = 0; i < 6; i++) c += 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.charAt(Math.floor(Math.random() * 32));
  props_().setProperty('SHE_LINE_REG', JSON.stringify({ code: c, slot: slot, exp: Date.now() + 10 * 60000 }));
  return { ok: true, cmd: 'ลงทะเบียน ' + c, left: 600 };
}
function sheAbUnlink(token, slot) {
  var dept = requireShe_(token), people = shePeople_();
  if (!people[slot]) return { ok: false, error: 'ไม่รู้จักตำแหน่งนี้' };
  people[slot].uid = ''; people[slot].lineName = ''; people[slot].at = '';
  shePeopleSave_(people);
  purLogWrite_(sheBook_(dept), 'ยกเลิกผูก LINE เซ็นรับทราบ', 'she_settings', slot, SHE_AB_ROLE_[slot]);
  return sheLineInfo(token);
}
// เปลี่ยนเป็นคนใหม่ในตำแหน่งนี้ (ผู้ใช้ขอ 2/12/69): ชื่อใหม่ + ล้าง LINE และลายเซ็นของคนเดิม (ไฟล์ลายเซ็นเดิมเก็บไว้ เอกสารที่เซ็นแล้วยังแสดงได้)
// คืน pending = จำนวนรายงานที่ส่งให้คนเดิมแล้วแต่ยังไม่เซ็น (ต้องกดส่งซ้ำให้คนใหม่)
function sheAbChangePerson(token, slot, name) {
  var dept = requireShe_(token), people = shePeople_();
  if (!people[slot]) return { ok: false, error: 'ไม่รู้จักตำแหน่งนี้' };
  name = purClean_(name, 80);
  if (!name) return { ok: false, error: 'ใส่ชื่อคนใหม่ก่อน' };
  var old = people[slot].name;
  people[slot] = { name: name, uid: '', lineName: '', sig: '', at: '' };
  shePeopleSave_(people);
  var reg = sheLineJson_('SHE_LINE_REG', null); if (reg && reg.slot === slot) props_().deleteProperty('SHE_LINE_REG');
  var ss = sheBook_(dept), pending = 0;
  try {
    sheRegister_();
    purRead_(ss, 'she_abnormal').forEach(function (r) {
      var sg = sheAbSignOf_(r), k = slot === 'mgr' ? 'mgr' : slot === 'she' ? '' : 'owner';
      if (k && sg[k] && sg[k].sentAt && !sg[k].at && (k === 'mgr' || sg[k].slot === slot)) pending++;
    });
  } catch (e) {}
  purLogWrite_(ss, 'เปลี่ยนผู้เซ็นรับทราบ', 'she_settings', slot, SHE_AB_ROLE_[slot] + ' · ' + (old || '-') + ' → ' + name);
  var out = sheLineInfo(token); out.pending = pending;
  return out;
}
function sheSigFolder_(dept) {
  var name = 'ลายเซ็น (รายงานสิ่งผิดปกติ)';
  try {
    var root = DriveApp.getFolderById(deptConfig_(dept.key).folderId), it = root.getFoldersByName(name);
    return it.hasNext() ? it.next() : root.createFolder(name);
  } catch (e) {
    var it2 = DriveApp.getFoldersByName(name + ' ฝ่ายความปลอดภัย');
    return it2.hasNext() ? it2.next() : DriveApp.createFolder(name + ' ฝ่ายความปลอดภัย');
  }
}
// b64 = PNG (พื้นขาวทำให้โปร่งใส + ตัดขอบแล้วในหน้าเว็บ) · '' = ลบลายเซ็นออกจากตำแหน่ง (ไฟล์เดิมเก็บไว้ เอกสารที่เซ็นแล้วยังแสดงได้)
function sheAbSaveSig(token, slot, b64) {
  var dept = requireShe_(token), people = shePeople_();
  if (!people[slot]) return { ok: false, error: 'ไม่รู้จักตำแหน่งนี้' };
  if (!b64) { people[slot].sig = ''; shePeopleSave_(people); return sheLineInfo(token); }
  var bytes = Utilities.base64Decode(String(b64).replace(/^data:image\/png;base64,/, ''));
  if (!bytes.length || bytes.length > 2 * 1024 * 1024) return { ok: false, error: 'รูปลายเซ็นว่างหรือใหญ่เกิน 2 MB' };
  var f = sheSigFolder_(dept).createFile(Utilities.newBlob(bytes, 'image/png', 'ลายเซ็น_' + SHE_AB_ROLE_[slot] + '_' + (people[slot].name || '') + '.png'));
  people[slot].sig = f.getId();
  shePeopleSave_(people);
  var ids = sheSigIds_(); ids.push(f.getId()); props_().setProperty('SHE_AB_SIGIDS', JSON.stringify(ids.slice(-200)));
  purLogWrite_(sheBook_(dept), 'อัปโหลดลายเซ็น', 'she_settings', slot, SHE_AB_ROLE_[slot] + ' · ' + people[slot].name);
  var out = sheLineInfo(token);
  if (slot === 'she') { try { out.sheOld = sheAbSheOld_(sheBook_(dept), f.getId()).length; } catch (e) {} }
  return out;
}
function sheSigData_(id) {
  if (!id || sheSigIds_().indexOf(id) < 0) return '';
  try { return 'data:image/png;base64,' + Utilities.base64Encode(DriveApp.getFileById(id).getBlob().getBytes()); } catch (e) { return ''; }
}
// รูปลายเซ็น (data URL) สำหรับหน้าตั้งค่า / พิมพ์แบบรายงาน — เฉพาะไฟล์ลายเซ็นที่อัปโหลดผ่านระบบ
function sheAbSigImgs(token, ids) {
  requireShe_(token);
  var out = {};
  (Array.isArray(ids) ? ids : []).slice(0, 12).forEach(function (id) { var d = sheSigData_(String(id)); if (d) out[id] = d; });
  return { ok: true, sigs: out };
}
// ส่งขอเซ็นรับทราบ: stage = owner (เจ้าของพื้นที่ของอาคารในรายงาน) | mgr (ผู้จัดการ — หลังเจ้าของพื้นที่เซ็นแล้ว)
function sheAbSend(token, id, stage) {
  var dept = requireShe_(token);
  if (stage !== 'owner' && stage !== 'mgr') return { ok: false, error: 'ไม่รู้ว่าจะส่งให้ใคร' };
  if (!sheTok_()) return { ok: false, error: 'ยังไม่ได้ตั้ง LINE OA ฝ่ายความปลอดภัย — ไปที่เมนู "LINE เซ็นรับทราบ" ข้อ 1' };
  var people = shePeople_(), she = people.she;
  if (!she.sig) return { ok: false, error: 'ยังไม่มีลายเซ็น จป.วิชาชีพ — อัปโหลดในเมนู "LINE เซ็นรับทราบ" ก่อน' };
  return purLocked_(function () {
    var ss = sheBook_(dept), row = purRead_(ss, 'she_abnormal').filter(function (x) { return x.id === id; })[0];
    if (!row) return { ok: false, error: 'ไม่พบรายงาน' };
    var sign = sheAbSignOf_(row), now = purNow_(), slot = stage === 'mgr' ? 'mgr' : row.building;
    if (stage === 'owner' && ['G1', 'G2', 'G3', 'G4', 'G5'].indexOf(slot) < 0) return { ok: false, error: 'รายงานนี้ไม่ได้เลือกอาคาร G1–G5 — เลือกอาคารในข้อ 2 แล้วบันทึกก่อน' };
    if (stage === 'mgr' && !(sign.owner && sign.owner.at)) return { ok: false, error: 'ต้องรอเจ้าของพื้นที่เซ็นรับทราบก่อน' };
    if (sign[stage] && sign[stage].at) return { ok: false, error: (stage === 'mgr' ? 'ผู้จัดการ' : 'เจ้าของพื้นที่') + 'เซ็นรับทราบไปแล้ว' };
    var p = people[slot];
    if (!p.uid) return { ok: false, error: SHE_AB_ROLE_[slot] + (p.name ? ' (' + p.name + ')' : '') + ' ยังไม่ได้ผูก LINE — ตั้งในเมนู "LINE เซ็นรับทราบ"' };
    if (!p.sig) return { ok: false, error: SHE_AB_ROLE_[slot] + (p.name ? ' (' + p.name + ')' : '') + ' ยังไม่มีลายเซ็น — อัปโหลดในเมนู "LINE เซ็นรับทราบ"' };
    if (!sign.she || !sign.she.at) sign.she = { name: she.name, sig: she.sig, at: now };
    sign[stage] = { slot: slot, name: p.name, uid: p.uid, sig: p.sig, sentAt: now, at: '' };
    if (sign.back === 'owner' && stage === 'mgr') sign.back = '';
    row.sign = JSON.stringify(sign);
    var res = shePush_(p.uid, [sheAbReqFlex_(row, stage)]);
    if (!res.ok) return res;
    row.updatedAt = now;
    purWrite_(ss, 'she_abnormal', row);
    purLogWrite_(ss, 'ส่งขอเซ็นรับทราบทาง LINE', 'she_abnormal', row.id, row.code + ' → ' + SHE_AB_ROLE_[slot] + ' ' + p.name);
    return { ok: true, abnormal: sheAbOut_(row), to: p.name || SHE_AB_ROLE_[slot] };
  });
}
// ขอเซ็นใหม่ (ผู้ใช้ขอ 2/12/69): แก้รายงานหลังเซ็นแล้ว / เปลี่ยนเจ้าของพื้นที่ → ล้างลายเซ็นแล้วส่งใหม่
// stage = owner → ล้าง จป. + เจ้าของพื้นที่ + ผู้จัดการ (จป. ใส่ลายเซ็นใหม่ตอนส่ง) · mgr → ล้างเฉพาะผู้จัดการ
// ลายเซ็นเดิมเก็บไว้ใน sign.hist (ประวัติ ไม่แสดงในแบบฟอร์ม)
function sheAbReset(token, id, stage, reason) {
  var dept = requireShe_(token);
  if (stage !== 'owner' && stage !== 'mgr') return { ok: false, error: 'ไม่รู้ว่าจะเริ่มใหม่จากขั้นไหน' };
  reason = sheText_(reason, 500);
  if (!reason) return { ok: false, error: 'ใส่เหตุผลที่ขอเซ็นใหม่' };
  return purLocked_(function () {
    var ss = sheBook_(dept), row = purRead_(ss, 'she_abnormal').filter(function (x) { return x.id === id; })[0];
    if (!row) return { ok: false, error: 'ไม่พบรายงาน' };
    var sign = sheAbSignOf_(row), now = purNow_(), keys = stage === 'owner' ? ['she', 'owner', 'mgr'] : ['mgr'];
    var hist = Array.isArray(sign.hist) ? sign.hist : [], moved = [];
    keys.forEach(function (k) {
      var g = sign[k]; if (!g) return;
      if (g.sentAt || g.at) { hist.push({ stage: k, slot: g.slot || '', name: g.name || '', lineName: g.lineName || '', sig: g.sig || '', sentAt: g.sentAt || '', at: g.at || '', resetAt: now, reason: reason }); moved.push(k); }
      delete sign[k];
    });
    if (!moved.length) return { ok: false, error: 'ยังไม่มีการส่งหรือเซ็นในขั้นนี้' };
    sign.hist = hist.slice(-30);
    if (keys.indexOf(sign.back) >= 0) sign.back = '';
    row.sign = JSON.stringify(sign); row.updatedAt = now;
    purWrite_(ss, 'she_abnormal', row);
    purLogWrite_(ss, 'ขอเซ็นรับทราบใหม่', 'she_abnormal', row.id, row.code + ' · ' + (stage === 'owner' ? 'เริ่มใหม่ทั้งหมด' : 'เฉพาะผู้จัดการ') + ' · ' + reason);
    return { ok: true, abnormal: sheAbOut_(row) };
  });
}
// รายงานที่ลายเซ็น จป. ในเอกสาร ไม่ใช่ลายเซ็น จป. ปัจจุบัน
function sheAbSheOld_(ss, cur) {
  sheRegister_();
  return purRead_(ss, 'she_abnormal').filter(function (r) { var g = sheAbSignOf_(r).she; return g && g.at && g.sig && g.sig !== cur; });
}
// เปลี่ยนลายเซ็น จป. ในรายงาน (ผู้ใช้ขอ 2/12/69) — ใช้ลายเซ็น จป. ปัจจุบันจากเมนู "LINE เซ็นรับทราบ"
// id = รหัสรายงาน หรือ '*' = ทุกฉบับที่ใช้ลายเซ็นเดิม · ไม่ล้างลายเซ็นเจ้าของพื้นที่ / ผู้จัดการ · ลายเซ็นเดิมเก็บใน sign.hist
function sheAbSheSig(token, id) {
  var dept = requireShe_(token), she = shePeople_().she;
  if (!she.sig) return { ok: false, error: 'ยังไม่มีลายเซ็น จป.วิชาชีพ — อัปโหลดในเมนู "LINE เซ็นรับทราบ" ก่อน' };
  return purLocked_(function () {
    var ss = sheBook_(dept), now = purNow_(), n = 0, last = null;
    var rows = id === '*' ? sheAbSheOld_(ss, she.sig) : purRead_(ss, 'she_abnormal').filter(function (x) { return x.id === id; });
    if (id !== '*' && !rows.length) return { ok: false, error: 'ไม่พบรายงาน' };
    rows.forEach(function (row) {
      var sign = sheAbSignOf_(row), g = sign.she;
      if (!g || !g.at) return;
      if (g.sig === she.sig && g.name === she.name) return;
      var hist = Array.isArray(sign.hist) ? sign.hist : [];
      hist.push({ stage: 'she', slot: 'she', name: g.name || '', sig: g.sig || '', at: g.at, resetAt: now, reason: 'เปลี่ยนลายเซ็น จป.' });
      sign.hist = hist.slice(-30);
      sign.she = { name: she.name, sig: she.sig, at: g.name === she.name ? g.at : now };
      row.sign = JSON.stringify(sign); row.updatedAt = now;
      purWrite_(ss, 'she_abnormal', row); n++; last = row;
    });
    if (n) purLogWrite_(ss, 'เปลี่ยนลายเซ็น จป. ในรายงาน', 'she_abnormal', id === '*' ? '' : id, n + ' ฉบับ · ' + she.name);
    return { ok: true, count: n, abnormal: id !== '*' && last ? sheAbOut_(last) : (id !== '*' ? sheAbOut_(rows[0]) : null) };
  });
}
// จป. เปิดดูเอกสารที่กลับมาแล้ว → ล้างป้ายแจ้งเตือนในหน้าเว็บ
function sheAbSeen(token, id) {
  var dept = requireShe_(token);
  return purLocked_(function () {
    var ss = sheBook_(dept), row = purRead_(ss, 'she_abnormal').filter(function (x) { return x.id === id; })[0];
    if (!row) return { ok: false, error: 'ไม่พบรายงาน' };
    var sign = sheAbSignOf_(row);
    if (!sign.back) return { ok: true, abnormal: sheAbOut_(row) };
    sign.back = ''; row.sign = JSON.stringify(sign);
    purWrite_(ss, 'she_abnormal', row);
    return { ok: true, abnormal: sheAbOut_(row) };
  });
}

// ---------- หน้าเอกสาร (สาธารณะ ด้วยลิงก์ที่มีลายเซ็นดิจิทัล — ส่งในการ์ด LINE เท่านั้น) ----------
function sheAbView(id, s) {
  if (!id || String(s || '') !== sheAbSign_('ab|' + id)) return { ok: false, error: 'ลิงก์ไม่ถูกต้อง — เปิดจากการ์ดใน LINE' };
  var dept = sheDeptObj_(); if (!dept) return { ok: false, error: 'ระบบยังไม่พร้อม' };
  sheRegister_();
  var ss = sheReadBook_(dept), row = purRead_(ss, 'she_abnormal').filter(function (x) { return x.id === id; })[0];
  if (!row) return { ok: false, error: 'รายงานนี้ถูกลบออกจากระบบแล้ว' };
  var sign = sheAbSignOf_(row), people = shePeople_(), r = sheAbOut_(row);
  var slotOf = { she: 'she', owner: ['G1', 'G2', 'G3', 'G4', 'G5'].indexOf(r.building) >= 0 ? r.building : '', mgr: 'mgr' };
  var signs = {};
  ['she', 'owner', 'mgr'].forEach(function (k) {
    var st = sign[k] || {}, p = slotOf[k] ? people[slotOf[k]] : null;
    signs[k] = { name: st.name || (p && p.name) || '', at: st.at || '', sentAt: st.sentAt || '', img: st.at ? sheSigData_(st.sig) : '' };
  });
  delete r.sign;
  return { ok: true, report: r, signs: signs };
}
