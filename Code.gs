/* ===== Shared review logic (used by the Apps Script backend AND the site, so changes show instantly) ===== */
var Core = (function () {
  var STATUSES = ['pending', 'changes', 'approved', 'posted'];
  var VIDEO_COLS = ['id', 'date', 'title', 'series', 'source', 'fileId', 'url', 'preview', 'fileName', 'fileSize', 'fileUpdated', 'version', 'status', 'caption', 'notes', 'createdBy', 'createdAt', 'updatedAt', 'approvedBy', 'approvedAt', 'postedBy', 'postedAt', 'platforms', 'postLink'];
  var COMMENT_COLS = ['id', 'videoId', 'version', 'author', 'role', 'type', 'text', 'tStart', 'tEnd', 'resolved', 'resolvedBy', 'createdAt'];
  var ACTIVITY_COLS = ['id', 'time', 'actor', 'role', 'action', 'videoId', 'title', 'detail'];
  var USER_COLS = ['name', 'role', 'pin', 'telegram', 'notify'];

  function now() { return new Date().toISOString(); }
  function uid(p) { return p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); }
  function str(x) { return x == null ? '' : String(x).trim(); }
  function bnDigits(s) { return String(s).replace(/[০-৯]/g, function (d) { return String('০১২৩৪৫৬৭৮৯'.indexOf(d)); }); }
  function fmt(s) {
    if (s === '' || s == null) return '';
    s = Number(s); if (!isFinite(s) || s < 0) return '';
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function stripExt(n) { return String(n || '').replace(/\.[a-z0-9]{2,4}$/i, '').trim(); }
  function guessTitle(url) {
    try {
      var last = decodeURIComponent(String(url).split('?')[0].split('#')[0].split('/').pop() || '');
      return stripExt(last).replace(/[_]+/g, ' ').trim();
    } catch (e) { return ''; }
  }
  function parseSource(url) {
    url = str(url); if (!url) return null;
    var tg = url.match(/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/(?:s\/)?(c\/\d+|[A-Za-z0-9_]{4,})\/(\d+)/i);
    if (tg) return { source: 'telegram', fileId: '', url: 'https://t.me/' + tg[1] + '/' + tg[2] };
    var m = url.match(/\/d\/([a-zA-Z0-9_-]{20,})/) || url.match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
    if (m) return { source: 'drive', fileId: m[1], url: 'https://drive.google.com/file/d/' + m[1] + '/view' };
    if (/^[a-zA-Z0-9_-]{25,}$/.test(url)) return { source: 'drive', fileId: url, url: 'https://drive.google.com/file/d/' + url + '/view' };
    return { source: 'direct', fileId: '', url: url };
  }
  function blankVideo() { var v = {}; VIDEO_COLS.forEach(function (c) { v[c] = ''; }); return v; }
  function need(me, roles) {
    if (roles.indexOf(me.role) < 0) throw new Error('This action is not allowed for the ' + me.role + ' role.');
  }
  function findV(db, id) {
    for (var i = 0; i < db.videos.length; i++) if (db.videos[i].id === String(id)) return db.videos[i];
    throw new Error('Video not found (it may have been deleted).');
  }
  function log(db, me, action, v, detail) {
    db.activity.push({ id: uid('a'), time: now(), actor: me.name, role: me.role, action: action, videoId: v ? v.id : '', title: v ? v.title : '', detail: detail || '' });
    if (db._trim && db.activity.length > db._trim) db.activity.splice(0, db.activity.length - db._trim);
  }
  function okId(db, list, id, prefix) {
    id = str(id);
    if (!new RegExp('^' + prefix + '[a-z0-9]{6,20}$').test(id)) return uid(prefix);
    for (var i = 0; i < db[list].length; i++) if (db[list][i].id === id) return uid(prefix);
    return id;
  }
  function addComment(db, me, v, type, text, a, b, q) {
    var num = function (x) { return (x === '' || x == null || !isFinite(Number(x))) ? '' : String(Math.max(0, Math.round(Number(x)))); };
    var c = { id: okId(db, 'comments', q && q.cid, 'c'), videoId: v.id, version: String(v.version || 1), author: me.name, role: me.role, type: type, text: text, tStart: num(a), tEnd: num(b), resolved: '', resolvedBy: '', createdAt: now() };
    db.comments.push(c); return c;
  }
  function range(a, b) { var s = fmt(a), e = fmt(b); return s ? (e ? s + '–' + e : s) : ''; }
  function clearReview(v) { v.approvedBy = ''; v.approvedAt = ''; v.postedBy = ''; v.postedAt = ''; v.platforms = ''; v.postLink = ''; }
  function others(role) { return ['creator', 'supervisor', 'poster'].filter(function (r) { return r !== role; }); }

  function mutate(db, me, action, q, env) {
    var v, src, text, info, n, c;
    env = env || {};
    var notify = env.notify || function () {};
    switch (action) {
      case 'addVideo':
        need(me, ['creator']);
        src = parseSource(q.url);
        if (!src) throw new Error('Paste a Google Drive link or a video URL/path.');
        db.videos.forEach(function (x) {
          if ((src.fileId && x.fileId === src.fileId) || (!src.fileId && x.url === src.url)) throw new Error('This video is already in the list ("' + x.title + '").');
        });
        info = src.fileId && env.driveInfo ? env.driveInfo(src.fileId) : null;
        v = blankVideo();
        v.id = okId(db, 'videos', q.vid, 'v'); v.date = str(q.date) || now().slice(0, 10);
        v.title = str(q.title) || (info ? stripExt(info.name) : guessTitle(src.url)) || 'Untitled reel';
        v.series = str(q.series); v.source = src.source; v.fileId = src.fileId; v.url = src.url; v.preview = str(q.preview);
        if (info) { v.fileName = info.name; v.fileSize = String(info.size); v.fileUpdated = info.updated; }
        v.version = '1'; v.status = 'pending'; v.caption = str(q.caption); v.notes = str(q.notes);
        v.createdBy = me.name; v.createdAt = now(); v.updatedAt = now();
        db.videos.push(v);
        log(db, me, 'submitted', v, '');
        notify(['supervisor'], '🆕 নতুন রিল রিভিউর জন্য', '🎬 ' + v.title + '\n📅 ' + v.date + '\n👤 ' + me.name + (v.notes ? '\n📝 ' + v.notes : ''), v);
        return { msg: 'Reel submitted for review.' };

      case 'updateVideo':
        need(me, ['creator', 'supervisor']);
        v = findV(db, q.id);
        ['title', 'series', 'caption', 'notes', 'date', 'preview'].forEach(function (k) { if (q[k] != null) v[k] = str(q[k]); });
        if (!v.title) v.title = 'Untitled reel';
        v.updatedAt = now();
        log(db, me, 'edited', v, 'details updated');
        return { msg: 'Details saved.' };

      case 'replaceVideo':
        need(me, ['creator']);
        v = findV(db, q.id);
        src = parseSource(q.url);
        if (!src) throw new Error('Paste the link of the corrected video.');
        info = src.fileId && env.driveInfo ? env.driveInfo(src.fileId) : null;
        v.source = src.source; v.fileId = src.fileId; v.url = src.url; v.preview = str(q.preview);
        v.fileName = info ? info.name : ''; v.fileSize = info ? String(info.size) : ''; v.fileUpdated = info ? info.updated : '';
        v.version = String(Number(v.version || 1) + 1); v.status = 'pending'; clearReview(v); v.updatedAt = now();
        if (str(q.note)) addComment(db, me, v, 'note', 'What changed in v' + v.version + ': ' + str(q.note), '', '', q);
        log(db, me, 'replaced', v, 'uploaded v' + v.version);
        notify(['supervisor'], '🔁 সংশোধিত রিল (v' + v.version + ') রিভিউর জন্য', '🎬 ' + v.title + '\n👤 ' + me.name + (str(q.note) ? '\n📝 কী বদলেছে: ' + str(q.note) : ''), v);
        return { msg: 'New version v' + v.version + ' sent for review.' };

      case 'approve':
        need(me, ['supervisor']);
        v = findV(db, q.id);
        v.status = 'approved'; v.approvedBy = me.name; v.approvedAt = now(); v.updatedAt = now();
        db.comments.forEach(function (x) { if (x.videoId === v.id && x.type === 'correction' && !x.resolved) { x.resolved = 'yes'; x.resolvedBy = me.name; } });
        if (str(q.text)) addComment(db, me, v, 'approval', str(q.text), '', '', q);
        log(db, me, 'approved', v, 'v' + v.version);
        notify(['poster', 'creator'], '✅ অ্যাপ্রুভ হয়েছে — পোস্ট করার জন্য রেডি', '🎬 ' + v.title + ' (v' + v.version + ')\n👤 ' + me.name + (str(q.text) ? '\n📝 ' + str(q.text) : ''), v);
        return { msg: 'Approved — the social media manager can post it now.' };

      case 'requestChanges':
        need(me, ['supervisor']);
        v = findV(db, q.id); text = str(q.text);
        if (!text) throw new Error('Write what needs to be corrected.');
        c = addComment(db, me, v, 'correction', text, q.tStart, q.tEnd, q);
        v.status = 'changes'; v.approvedBy = ''; v.approvedAt = ''; v.updatedAt = now();
        log(db, me, 'requested correction', v, (range(c.tStart, c.tEnd) ? '[' + range(c.tStart, c.tEnd) + '] ' : '') + text.slice(0, 90));
        notify(['creator'], '✏️ কারেকশন লাগবে', '🎬 ' + v.title + ' (v' + v.version + ')' + (range(c.tStart, c.tEnd) ? '\n⏱ ' + range(c.tStart, c.tEnd) : '') + '\n📝 ' + text + '\n👤 ' + me.name, v);
        return { msg: 'Correction sent to the creator.' };

      case 'comment':
        v = findV(db, q.id); text = str(q.text);
        if (!text) throw new Error('Comment is empty.');
        c = addComment(db, me, v, 'note', text, q.tStart, q.tEnd, q);
        log(db, me, 'commented', v, text.slice(0, 90));
        notify(others(me.role), '💬 নতুন কমেন্ট', '🎬 ' + v.title + (range(c.tStart, c.tEnd) ? '\n⏱ ' + range(c.tStart, c.tEnd) : '') + '\n📝 ' + text + '\n👤 ' + me.name, v);
        return { msg: 'Comment added.' };

      case 'resolveComment':
        need(me, ['creator', 'supervisor']);
        c = null;
        db.comments.forEach(function (x) { if (x.id === String(q.commentId)) c = x; });
        if (!c) throw new Error('Comment not found.');
        v = findV(db, c.videoId);
        if (c.resolved) { c.resolved = ''; c.resolvedBy = ''; log(db, me, 'reopened a correction', v, c.text.slice(0, 60)); }
        else { c.resolved = 'yes'; c.resolvedBy = me.name; log(db, me, 'marked fixed', v, c.text.slice(0, 60)); }
        return { msg: c.resolved ? 'Marked as fixed.' : 'Marked as not fixed.' };

      case 'markPosted':
        need(me, ['poster', 'supervisor']);
        v = findV(db, q.id);
        if (v.status !== 'approved' && v.status !== 'posted') throw new Error('Only approved reels can be marked as posted.');
        v.status = 'posted'; v.postedBy = me.name; v.postedAt = now(); v.platforms = str(q.platforms); v.postLink = str(q.postLink); v.updatedAt = now();
        log(db, me, 'posted', v, v.platforms || '');
        notify(['creator', 'supervisor'], '📢 পাবলিশ হয়েছে', '🎬 ' + v.title + (v.platforms ? '\n📍 ' + v.platforms : '') + (v.postLink ? '\n🔗 ' + v.postLink : '') + '\n👤 ' + me.name, v);
        return { msg: 'Marked as posted. Nice!' };

      case 'undoPosted':
        need(me, ['poster', 'supervisor']);
        v = findV(db, q.id);
        v.status = 'approved'; v.postedBy = ''; v.postedAt = ''; v.platforms = ''; v.postLink = ''; v.updatedAt = now();
        log(db, me, 'undid posted', v, '');
        return { msg: 'Back to "Approved".' };

      case 'setStatus':
        need(me, ['supervisor']);
        v = findV(db, q.id);
        if (STATUSES.indexOf(q.status) < 0) throw new Error('Unknown status.');
        v.status = q.status; v.updatedAt = now();
        if (q.status === 'pending' || q.status === 'changes') clearReview(v);
        log(db, me, 'set status', v, q.status);
        return { msg: 'Status updated.' };

      case 'deleteVideo':
        need(me, ['creator', 'supervisor']);
        v = findV(db, q.id);
        db.videos = db.videos.filter(function (x) { return x.id !== v.id; });
        db.comments = db.comments.filter(function (x) { return x.videoId !== v.id; });
        log(db, me, 'deleted', v, '');
        return { msg: 'Reel removed from the list (the file itself was not touched).' };

      case 'syncDrive':
        need(me, ['creator', 'supervisor']);
        if (!env.syncDrive) throw new Error('Auto-import is not set up yet (see Guide → Setup).');
        n = env.syncDrive(db);
        return { msg: 'Sync: ' + n.added + ' new, ' + n.updated + ' updated.' };
    }
    throw new Error('Unknown action: ' + action);
  }

  function roleKey(r) {
    r = str(r).toLowerCase().replace(/[^a-z]/g, '');
    if (r === 'creator') return 'creator';
    if (r === 'supervisor') return 'supervisor';
    if (r === 'poster' || r === 'socialmediamanager' || r === 'smm' || r === 'manager') return 'poster';
    return '';
  }
  function authUser(users, pin, wantRole) {
    pin = str(pin);
    if (!pin) return null;
    var want = wantRole ? roleKey(wantRole) : '';
    for (var i = 0; i < users.length; i++) {
      var u = users[i], role = roleKey(u.role);
      if (role && str(u.pin) === pin && (!want || want === role)) return { name: str(u.name) || role, role: role };
    }
    return null;
  }
  function findDriveLink(text) {
    var m = String(text || '').match(/https?:\/\/(?:drive|docs)\.google\.com\/[^\s)\]>"']+/i);
    return m ? m[0] : '';
  }

  return {
    STATUSES: STATUSES, VIDEO_COLS: VIDEO_COLS, COMMENT_COLS: COMMENT_COLS, ACTIVITY_COLS: ACTIVITY_COLS, USER_COLS: USER_COLS,
    mutate: mutate, authUser: authUser, roleKey: roleKey, findDriveLink: findDriveLink, parseSource: parseSource, fmt: fmt, uid: uid, now: now, log: log,
    stripExt: stripExt, range: range, guessTitle: guessTitle, bnDigits: bnDigits, blankVideo: blankVideo
  };
})();

/**
 * Learn with TRSP Reels — backend (Google Apps Script + Google Sheet)   v2: Telegram + Sheet
 * ------------------------------------------------------------------------------------------
 * 1) New Google Sheet → Extensions → Apps Script → paste this whole file → Save.
 * 2) Project Settings → Time zone: (GMT+06:00) Dhaka.  Then run  setup  once (allow permissions).
 * 3) Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone → copy the URL.
 * 4) Paste that URL into CONFIG.API_URL at the top of index.html.
 *
 * Daily work: in the "Videos" sheet type  Date | Title | Video link (Telegram post link).
 * The site picks new rows up by itself; status, corrections and "posted" are written back to the row.
 *
 * Optional Script properties (Project Settings → Script properties):
 *   TELEGRAM_BOT_TOKEN   – bot that sends all notifications (+ optional channel auto-import)
 *   TELEGRAM_GROUP_ID    – optional: a Telegram group where the whole team gets every update
 *   SITE_URL             – your GitHub Pages link (adds an "Open in site" button to notifications)
 */

var SHEETS = {
  videos: { name: 'Videos', cols: [
    ['date', 'Date'], ['title', 'Title'], ['url', 'Video link'], ['preview', 'Preview link'], ['series', 'Series'], ['caption', 'Caption'],
    ['status', 'Status'], ['version', 'Version'], ['feedback', 'Open corrections'], ['approvedBy', 'Approved by'],
    ['postedBy', 'Posted by'], ['platforms', 'Posted on'], ['postLink', 'Post link'], ['notes', 'Note for supervisor'],
    ['updatedAt', 'Last update'], ['createdBy', 'Added by'],
    ['id', 'id'], ['source', 'source'], ['fileId', 'fileId'], ['fileName', 'fileName'], ['fileSize', 'fileSize'],
    ['fileUpdated', 'fileUpdated'], ['createdAt', 'createdAt'], ['approvedAt', 'approvedAt'], ['postedAt', 'postedAt']] },
  comments: { name: 'Comments', cols: [
    ['createdAt', 'Time'], ['reel', 'Reel'], ['author', 'By'], ['role', 'Role'], ['type', 'Type'], ['at', 'Time in video'],
    ['text', 'Comment'], ['resolved', 'Fixed'], ['resolvedBy', 'Fixed by'], ['version', 'Version'],
    ['id', 'id'], ['videoId', 'videoId'], ['tStart', 'tStart'], ['tEnd', 'tEnd']] },
  activity: { name: 'Activity', cols: [
    ['time', 'Time'], ['actor', 'Who'], ['role', 'Role'], ['action', 'Action'], ['title', 'Reel'], ['detail', 'Detail'],
    ['id', 'id'], ['videoId', 'videoId']] },
  users: { name: 'Users', cols: [
    ['name', 'Name'], ['role', 'Role'], ['pin', 'PIN'], ['telegram', 'Telegram chat ID'], ['notify', 'Notify']] }
};
var STATUS_LABEL = { pending: 'In review', changes: 'Needs correction', approved: 'Approved', posted: 'Posted' };
var FIRST_SYSTEM_COL = 'id';

/* ======================= one-time setup ======================= */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (key) {
    var def = SHEETS[key], sh = ss.getSheetByName(def.name) || ss.insertSheet(def.name);
    var idx = ensureHeaders_(sh, def);
    sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold').setBackground('#fde2e2');
    sh.setFrozenRows(1);
    Object.keys(idx).forEach(function (k) { if (!(key === 'videos' && k === 'date')) sh.getRange(1, idx[k], sh.getMaxRows(), 1).setNumberFormat('@'); });
    if (key !== 'users') {   // hide only the system columns (from "id" on in the list), wherever they sit
      var keys = def.cols.map(function (c) { return c[0]; }), from = keys.indexOf(FIRST_SYSTEM_COL);
      keys.slice(from).forEach(function (k) { sh.hideColumns(idx[k]); });
      keys.slice(0, from).forEach(function (k) { sh.showColumns(idx[k]); });
    }
  });
  var v = ss.getSheetByName('Videos'), vi = headerIndex_(v, SHEETS.videos);
  v.setColumnWidth(vi.date, 100); v.setColumnWidth(vi.title, 280); v.setColumnWidth(vi.url, 250); v.setColumnWidth(vi.caption, 220); v.setColumnWidth(vi.feedback, 280);
  var stCol = v.getRange(2, vi.status, v.getMaxRows() - 1, 1);
  stCol.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['In review', 'Needs correction', 'Approved', 'Posted'], true).setAllowInvalid(true).build());
  var colors = { 'In review': '#fef3c7', 'Needs correction': '#ffe4e6', 'Approved': '#d1fae5', 'Posted': '#dbeafe' };
  v.setConditionalFormatRules(Object.keys(colors).map(function (t) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(t).setBackground(colors[t]).setRanges([stCol]).build();
  }));
  v.getRange(2, vi.date, v.getMaxRows() - 1, 1).setNumberFormat('yyyy-mm-dd');
  var u = ss.getSheetByName('Users');
  if (u.getLastRow() < 2) u.getRange(2, 1, 3, 5).setValues([
    ['Creator', 'creator', '482915', '', 'yes'], ['Supervisor', 'supervisor', '736104', '', 'yes'], ['Social Media Manager', 'poster', '259637', '', 'yes']]);
  var first = ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0) { try { ss.deleteSheet(first); } catch (e) {} }
  ss.setActiveSheet(v);
  ScriptApp.getProjectTriggers().forEach(function (t) { if (/^(syncDrive|autoSync)$/.test(t.getHandlerFunction())) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('autoSync').timeBased().everyMinutes(5).create();
  bump_();
  Logger.log('Setup done. Change the PINs in the Users sheet, then Deploy → Web app.');
}

/* Optional: post videos in your Telegram channel → rows appear in the sheet automatically.
   Add the bot as an ADMIN of the channel, set TELEGRAM_BOT_TOKEN, then run this once. */
function setupTelegramAutoImport() {
  var token = prop_('TELEGRAM_BOT_TOKEN');
  if (!token) throw new Error('Set the Script property TELEGRAM_BOT_TOKEN first.');
  UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/deleteWebhook', { muteHttpExceptions: true });
  PropertiesService.getScriptProperties().setProperty('TG_IMPORT', 'yes');
  Logger.log('Telegram auto-import is ON. New videos posted in the channel will appear within 5 minutes.');
}

/* ======================= web endpoints ======================= */
function doGet() { return out_({ ok: true, app: 'Learn with TRSP Reels API', rev: rev_() }); }
function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'Bad request' }); }
  try { return out_(handle_(req)); } catch (err) { return out_({ ok: false, error: String(err && err.message || err) }); }
}
function out_(o) { return ContentService.createTextOutput(typeof o === 'string' ? o : JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }

/* Any hand edit in the sheet → the site reloads its data (simple trigger, no setup needed). */
function onEdit(e) { bump_(); }

/* ======================= speed: revision + cache ======================= */
function rev_() { return prop_('REV') || '0'; }
function bump_() { PropertiesService.getScriptProperties().setProperty('REV', String(Date.now())); }
function cacheGet_(key) {
  var c = CacheService.getScriptCache(), n = Number(c.get(key + ':n') || 0);
  if (!n) return null;
  var keys = []; for (var i = 0; i < n; i++) keys.push(key + ':' + i);
  var got = c.getAll(keys), s = '';
  for (var j = 0; j < keys.length; j++) { if (got[keys[j]] == null) return null; s += got[keys[j]]; }
  return s;
}
function cachePut_(key, s) {
  try {
    var c = CacheService.getScriptCache(), parts = {}, n = 0, size = 25000;
    for (var i = 0; i < s.length; i += size) parts[key + ':' + (n++)] = s.slice(i, i + size);
    if (n > 30) return;
    parts[key + ':n'] = String(n);
    c.putAll(parts, 21600);
  } catch (e) {}
}

/* ======================= request handling ======================= */
function handle_(req) {
  if (req.action === 'ping') return { ok: true, rev: rev_() };          // super fast: no sheet read
  var cache = CacheService.getScriptCache(), fails = Number(cache.get('pinFails') || 0);
  if (fails >= 25) throw new Error('Too many wrong PIN attempts. Please wait 10 minutes.');
  var me = Core.authUser(users_(), req.pin, req.action === 'login' ? req.role : '');
  if (!me) { cache.put('pinFails', String(fails + 1), 600); throw new Error('Wrong PIN'); }

  var days = Math.min(Math.max(Number(req.days) || 45, 7), 3650);
  if (req.action === 'login' || req.action === 'list') {
    var key = 'st:' + rev_() + ':' + days, s = cacheGet_(key);
    if (!s) {
      var db = loadDb_(false);
      s = JSON.stringify(view_(db, days));
      cachePut_('st:' + rev_() + ':' + days, s);
    }
    return '{"ok":true,"user":' + JSON.stringify(me) + ',' + s.slice(1);
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var db2 = loadDb_(true);
    var res = Core.mutate(db2, me, req.action, req, ENV_) || {};
    saveDb_(db2); bump_();
    var st = view_(db2, days); st.ok = true; st.user = me; st.msg = res.msg || '';
    cachePut_('st:' + rev_() + ':' + days, JSON.stringify(view_(db2, days)));
    return st;
  } finally { lock.releaseLock(); }
}

function users_() {
  var key = 'u:' + rev_(), c = CacheService.getScriptCache(), s = c.get(key);
  if (s) return JSON.parse(s);
  var list = readTable_('users').rows;
  try { c.put(key, JSON.stringify(list), 21600); } catch (e) {}
  return list;
}

function view_(db, days) {
  var cutoff = Utilities.formatDate(new Date(Date.now() - days * 864e5), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var keep = {}, hidden = 0;
  var videos = db.videos.filter(function (v) {
    var ok = !v.date || v.date >= cutoff || v.status !== 'posted';
    if (ok) keep[v.id] = 1; else hidden++;
    return ok;
  }).map(function (v) { var o = clean_(v); o.row = v._row || 0; return o; });
  return {
    videos: videos,
    comments: db.comments.filter(function (c) { return keep[c.videoId]; }).map(clean_),
    activity: db.activity.slice(-200).map(clean_),
    hidden: hidden, days: days, rev: rev_(),
    driveSync: !!(prop_('TG_IMPORT') && prop_('TELEGRAM_BOT_TOKEN')),
    serverTime: new Date().toISOString()
  };
}
function clean_(o) { var c = {}; for (var k in o) if (k.charAt(0) !== '_') c[k] = o[k]; return c; }

/* ======================= sheet storage (reads by column name, writes only changed cells) ======================= */
function sheetOf_(key) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS[key].name); }
function headerIndex_(sh, def) {
  var lc = sh.getLastColumn(), idx = {};
  if (!lc) return idx;
  var head = sh.getRange(1, 1, 1, lc).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  def.cols.forEach(function (c) {
    var j = head.indexOf(c[1].toLowerCase()); if (j < 0) j = head.indexOf(c[0].toLowerCase());
    if (j >= 0) idx[c[0]] = j + 1;
  });
  return idx;
}
function ensureHeaders_(sh, def) {
  var idx = headerIndex_(sh, def), lc = sh.getLastColumn();
  def.cols.forEach(function (c) { if (!idx[c[0]]) { lc++; sh.getRange(1, lc).setValue(c[1]); idx[c[0]] = lc; } });
  return idx;
}
function fromCell_(table, key, raw) {
  var tz = Session.getScriptTimeZone();
  if (Object.prototype.toString.call(raw) === '[object Date]') return key === 'date' ? Utilities.formatDate(raw, tz, 'yyyy-MM-dd') : raw.toISOString();
  var s = raw == null ? '' : String(raw).trim();
  if (table === 'videos' && key === 'status') {
    var l = s.toLowerCase();
    for (var k in STATUS_LABEL) if (l === k || l === STATUS_LABEL[k].toLowerCase()) return k;
    return s ? 'pending' : '';
  }
  if (key === 'date' && s && !/^\d{4}-\d{2}-\d{2}$/.test(s)) return dateFrom_(s) || s;
  if (table === 'comments' && key === 'resolved') return /^(yes|y|true|✔|✓|1|fixed)$/i.test(s) ? 'yes' : '';
  return s;
}
function toCell_(table, key, val) {
  var s = val == null ? '' : String(val);
  if (table === 'videos' && key === 'status') return STATUS_LABEL[s] || s;
  return s;
}
function readTable_(key) {
  var def = SHEETS[key], sh = sheetOf_(key), idx = ensureHeaders_(sh, def);
  var lr = sh.getLastRow(), lc = sh.getLastColumn(), rows = [];
  if (lr >= 2) {
    var vals = sh.getRange(2, 1, lr - 1, lc).getValues();
    for (var r = 0; r < vals.length; r++) {
      var o = { _row: r + 2 }, any = false;
      def.cols.forEach(function (c) {
        var v = fromCell_(key, c[0], vals[r][idx[c[0]] - 1]);
        o[c[0]] = v; if (v !== '') any = true;
      });
      if (!any) continue;
      if (key === 'videos' && !o.url && !o.id) continue;       // a row needs at least a link
      if (key !== 'videos' && key !== 'users' && !o.id) continue;
      var orig = {}; def.cols.forEach(function (c) { orig[c[0]] = o[c[0]]; }); o._orig = orig;
      rows.push(o);
    }
  }
  return { rows: rows, idx: idx, sh: sh, loaded: rows.map(function (o) { return o._row; }) };
}

var META_ = {};
function loadDb_(locked) {
  var t = { videos: readTable_('videos'), comments: readTable_('comments'), activity: readTable_('activity') };
  META_ = t;
  var db = { videos: t.videos.rows, comments: t.comments.rows, activity: t.activity.rows };
  var fresh = db.videos.filter(function (v) { return !v.id; });
  if (fresh.length) {                       // new rows typed in the sheet → give them an id + status
    var lock = null;
    if (!locked) { lock = LockService.getScriptLock(); if (!lock.tryLock(15000)) return db; }
    try {
      if (!locked) { return (function () { var d = loadDb_(true); prepNew_(d); saveDb_(d); bump_(); return d; })(); }
      prepNew_(db);
    } finally { if (lock) lock.releaseLock(); }
  }
  return db;
}
function prepNew_(db) {
  var sys = { name: 'Sheet', role: 'system' }, tz = Session.getScriptTimeZone(), titles = [];
  db.videos.forEach(function (v) {
    if (v.id) return;
    var src = Core.parseSource(v.url) || { source: 'direct', fileId: '', url: v.url };
    v.id = Core.uid('v'); v.source = src.source; v.fileId = src.fileId; v.url = src.url;
    v.date = v.date || Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    v.status = v.status || 'pending'; v.version = v.version || '1';
    if (!v.preview && Core.findDriveLink(v.caption)) { v.preview = Core.findDriveLink(v.caption); v.caption = stripLink_(v.caption, v.preview); }
    v.createdBy = v.createdBy || 'Sheet'; v.createdAt = Core.now(); v.updatedAt = Core.now();
    Core.log(db, sys, 'submitted', v, 'added in Google Sheet');
    titles.push(v.title || v.url);
  });
  if (titles.length) notify_(['supervisor'], '🆕 ' + titles.length + 'টি নতুন রিল রিভিউর জন্য', '🎬 ' + titles.join('\n🎬 '));
}
function decorate_(db) {
  var byV = {}, open = {};
  db.videos.forEach(function (v) { byV[v.id] = v; });
  db.comments.forEach(function (c) {
    c.at = Core.range(c.tStart, c.tEnd);
    if (byV[c.videoId]) c.reel = byV[c.videoId].title;
    if (c.type === 'correction' && !c.resolved) (open[c.videoId] = open[c.videoId] || []).push((c.at ? '[' + c.at + '] ' : '') + c.text);
  });
  db.videos.forEach(function (v) { v.feedback = (open[v.id] || []).map(function (t, i) { return (i + 1) + ') ' + t; }).join('\n'); });
}
function saveTable_(key, list) {
  var m = META_[key], def = SHEETS[key], sh = m.sh, idx = m.idx, present = {}, appends = [];
  list.forEach(function (o) {
    if (!o._row) { appends.push(o); return; }
    present[o._row] = 1;
    def.cols.forEach(function (c) {
      var k = c[0], now = toCell_(key, k, o[k]), was = toCell_(key, k, o._orig[k]);
      if (now !== was) sh.getRange(o._row, idx[k]).setValue(now);
    });
  });
  m.loaded.filter(function (r) { return !present[r]; })
    .sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
  if (appends.length) {
    var width = sh.getLastColumn(), start = sh.getLastRow() + 1;
    var data = appends.map(function (o) {
      var row = []; for (var i = 0; i < width; i++) row.push('');
      def.cols.forEach(function (c) { row[idx[c[0]] - 1] = toCell_(key, c[0], o[c[0]]); });
      return row;
    });
    sh.getRange(start, 1, data.length, width).setValues(data);
    appends.forEach(function (o, i) { o._row = start + i; });
  }
}
function saveDb_(db) { decorate_(db); saveTable_('videos', db.videos); saveTable_('comments', db.comments); saveTable_('activity', db.activity); SpreadsheetApp.flush(); }

/* ======================= environment for the shared logic ======================= */
var ENV_ = {
  notify: function (roles, subject, body, v) { notify_(roles, subject, body, v); },
  syncDrive: function (db) { return syncAll_(db); }
};

/* ======================= notifications: Telegram only =======================
   Each person: Users sheet → "Telegram chat ID".  Optional: TELEGRAM_GROUP_ID = a group where the whole team gets every update. */
function notify_(roles, subject, body, v) {
  var token = prop_('TELEGRAM_BOT_TOKEN');
  if (!token) return;
  var site = prop_('SITE_URL'), group = prop_('TELEGRAM_GROUP_ID'), sent = {}, chats = [];
  users_().forEach(function (u) {
    var id = String(u.telegram || '').trim();
    if (id && roles.indexOf(String(u.role).trim().toLowerCase()) >= 0 && !/^no/i.test(u.notify)) chats.push(id);
  });
  if (group) chats.push(String(group).trim());
  var buttons = [];
  var watch = v && (v.preview || v.url);
  if (watch && /^https?:/.test(watch)) buttons.push({ text: '▶️ ভিডিও দেখুন', url: watch });
  if (site && /^https:/.test(site)) buttons.push({ text: '🔎 সাইটে খুলুন', url: site.replace(/#.*$/, '') + (v && v.id ? '#v=' + v.id : '') });
  var html = '<b>' + tgEsc_(subject) + '</b>\n\n' + tgEsc_(body);
  chats.forEach(function (chat) {
    if (sent[chat]) return; sent[chat] = 1;
    var payload = { chat_id: chat, text: html, parse_mode: 'HTML', disable_web_page_preview: true };
    if (buttons.length) payload.reply_markup = { inline_keyboard: [buttons] };
    try {
      UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(payload)
      });
    } catch (e) {}
  });
}
function tgEsc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/* Run once to check: sends a test message to everyone in the Users sheet who has a Telegram chat ID (and the group). */
function testTelegram() {
  if (!prop_('TELEGRAM_BOT_TOKEN')) throw new Error('Set the Script property TELEGRAM_BOT_TOKEN first.');
  notify_(['creator', 'supervisor', 'poster'], '🔔 টেস্ট নোটিফিকেশন', 'Learn with TRSP Reels থেকে নোটিফিকেশন ঠিকমতো আসছে ✅');
  Logger.log('Sent. Check Telegram.');
}

/* ======================= auto-import (every 5 min + "Sync" button) ======================= */
function autoSync() {
  if (!(prop_('TG_IMPORT') && prop_('TELEGRAM_BOT_TOKEN'))) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    var db = loadDb_(true), r = syncAll_(db);
    if (r.added || r.updated || r.touched) { saveDb_(db); bump_(); }
  } finally { lock.releaseLock(); }
}
function syncAll_(db) {
  var r = { added: 0, updated: 0, touched: 0 }, a;
  if (prop_('TG_IMPORT') && prop_('TELEGRAM_BOT_TOKEN')) { a = syncTelegram_(db); r.added += a.added; r.touched += a.touched; }
  return r;
}
function dateFrom_(name) {
  name = Core.bnDigits(name);
  var m = name.match(/(\d{4})[-_. \/](\d{1,2})[-_. \/](\d{1,2})/), y, mo, d;
  if (m) { y = m[1]; mo = m[2]; d = m[3]; }
  else if ((m = name.match(/(\d{1,2})[-_. \/](\d{1,2})[-_. \/](\d{4})/))) { d = m[1]; mo = m[2]; y = m[3]; }
  else return '';
  var p = function (x) { return ('0' + x).slice(-2); };
  return y + '-' + p(mo) + '-' + p(d);
}

/* Telegram channel → sheet (bot must be an admin of the channel) */
function syncTelegram_(db) {
  var token = prop_('TELEGRAM_BOT_TOKEN'), props = PropertiesService.getScriptProperties();
  var offset = Number(prop_('TG_OFFSET') || 0), tz = Session.getScriptTimeZone(), added = [];
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates?timeout=0&offset=' + offset +
    '&allowed_updates=' + encodeURIComponent('["channel_post","edited_channel_post"]'), { muteHttpExceptions: true });
  var data = JSON.parse(res.getContentText() || '{}');
  if (!data.ok) return { added: 0 };
  var have = {}; db.videos.forEach(function (v) { have[v.url] = v; });
  data.result.forEach(function (u) {
    offset = Math.max(offset, u.update_id + 1);
    var edited = !!u.edited_channel_post, p = u.channel_post || u.edited_channel_post; if (!p) return;
    var media = p.video || (p.document && /^video\//.test(p.document.mime_type || '') ? p.document : null);
    if (!media) return;
    var link = p.chat.username ? 'https://t.me/' + p.chat.username + '/' + p.message_id
      : 'https://t.me/c/' + String(p.chat.id).replace(/^-100/, '') + '/' + p.message_id;
    var drive = driveFromPost_(p), cap = stripLink_(p.caption || '', drive);
    if (have[link]) {                       // a caption edited later (e.g. the Drive link added) fills the Preview link
      var old = have[link];
      if (edited && drive && !old.preview) { old.preview = drive; old.updatedAt = Core.now(); Core.log(db, { name: 'Telegram', role: 'system' }, 'edited', old, 'preview link added'); added.touched = 1; }
      return;
    }
    var lines = cap.split('\n');
    var v = Core.blankVideo();
    v.id = Core.uid('v'); v.date = Utilities.formatDate(new Date(p.date * 1000), tz, 'yyyy-MM-dd');
    v.title = lines[0].trim() || Core.stripExt(media.file_name || '') || 'Untitled reel';
    v.caption = lines.slice(1).join('\n').trim(); v.source = 'telegram'; v.url = link; v.preview = drive;
    v.version = '1'; v.status = 'pending'; v.createdBy = 'Telegram'; v.createdAt = Core.now(); v.updatedAt = Core.now();
    db.videos.push(v); have[link] = 1;
    Core.log(db, { name: 'Telegram', role: 'system' }, 'submitted', v, 'imported from the Telegram channel');
    added.push(v.title);
  });
  props.setProperty('TG_OFFSET', String(offset));
  if (added.length) notify_(['supervisor'], '🆕 ' + added.length + 'টি নতুন রিল রিভিউর জন্য', '🎬 ' + added.join('\n🎬 '));
  return { added: added.length, touched: added.touched ? 1 : 0 };
}
/* The Google Drive link in a Telegram post: typed in the caption, or put behind words as a link */
function driveFromPost_(p) {
  var inText = Core.findDriveLink(p.caption);
  if (inText) return inText;
  var ents = p.caption_entities || [];
  for (var i = 0; i < ents.length; i++) if (ents[i].type === 'text_link' && /(?:drive|docs)\.google\.com/i.test(ents[i].url || '')) return ents[i].url;
  return '';
}
/* Remove the Drive link (and a short label such as "ভিডিও দেখুন:" on its line) from the caption */
function stripLink_(text, link) {
  text = String(text || '');
  if (!link) return text.trim();
  return text.split('\n').map(function (line) {
    if (line.indexOf(link) < 0) return line;
    var rest = line.replace(link, '').replace(/[\s:：\-–—|▶️👉🔗]+$/, '').trim();
    return rest.length <= 20 ? null : line.replace(link, '').trim();     // a line that was only "label + link" goes away
  }).filter(function (l) { return l !== null; }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
