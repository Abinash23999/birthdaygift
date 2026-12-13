/***************************************************************
 * BIRTHDAY WEBSITE - ADVANCED GOOGLE SHEETS ANALYTICS RECEIVER
 * Run setupAnalytics() once, then deploy as a Web App.
 * Set NOTIFICATION_EMAIL before deployment to enable email alerts.
 ***************************************************************/
const CFG = {
  RETENTION_DAYS: 30,
  NOTIFICATION_EMAIL: "Abinashasoc123@gmail.com",
  MAX_BODY_CHARS: 50000,
  MAX_EVENTS: 40,
  NOTIFY_EVENTS: ["website_opened", "locked-open-attempt", "final-surprise-opened", "feedback_selected", "feedback_timeout"]
};
const COLS = {
  Dashboard: ["Metric", "Value", "Updated"],
  Visitors: ["Visitor ID", "First Seen", "Last Seen", "Open Attempts", "Total Elapsed (ms)", "Total Active (ms)", "Last Page", "Last Feedback", "Browser", "OS", "Device", "Screen", "Language", "Last Event"],
  Activity: ["Received At", "Event Time", "Visitor ID", "Visit ID", "Attempt", "Event", "Page ID", "Page Title", "From Page", "To Page", "Element / Source", "Duration (ms)", "Elapsed (ms)", "Active (ms)", "Since Previous Event (ms)", "Feedback", "Outcome", "Page Path", "Referrer Host", "UTM Source", "UTM Medium", "UTM Campaign", "Browser", "OS", "Device", "Screen Category", "Language", "Video ID", "Video Action", "Video Position (sec)", "Video Duration (sec)", "Watched (ms)", "Completion (%)", "State", "Location Permission", "Approx. Latitude", "Approx. Longitude"],
  PageTracking: ["Received At", "Event Time", "Visitor ID", "Visit ID", "Attempt", "Event", "Page ID", "Page Title", "From Page", "To Page", "Elapsed On Page (ms)", "Active On Page (ms)", "Total Visit Elapsed (ms)", "Device", "Browser", "OS"],
  VideoTracking: ["Received At", "Event Time", "Visitor ID", "Visit ID", "Attempt", "Event", "Video ID", "Action", "Watched (ms)", "Playback Position (sec)", "Video Duration (sec)", "Completion (%)", "Page ID", "Device"],
  Feedback: ["Received At", "Event Time", "Visitor ID", "Visit ID", "Attempt", "Choice", "Outcome", "Page ID", "Time Before Choice (ms)", "Total Visit Elapsed (ms)", "Device"],
  Notifications: ["Time", "Visitor ID", "Visit ID", "Event", "Delivery", "Details"]
};

function setupAnalytics() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Open Apps Script from your Google Sheet: Extensions > Apps Script.");
  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", ss.getId());
  Object.keys(COLS).forEach(name => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(COLS[name]);
    else sh.getRange(1, 1, 1, COLS[name].length).setValues([COLS[name]]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLS[name].length).setFontWeight("bold");
  });
  const allSheets = {};
  Object.keys(COLS).forEach(name => allSheets[name] = ss.getSheetByName(name));
  formatDateTimeColumns_(allSheets);
  refreshDashboard_();
  const hasTrigger = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === "cleanupOldData");
  if (!hasTrigger) ScriptApp.newTrigger("cleanupOldData").timeBased().everyDays(1).create();
  return "Advanced analytics tabs and 30-day cleanup are ready.";
}

function doGet() {
  return json_({ ok: true, message: "Birthday advanced analytics endpoint is online." });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    if (!e || !e.postData || !e.postData.contents) throw new Error("Empty request");
    const raw = e.postData.contents;
    if (raw.length > CFG.MAX_BODY_CHARS) throw new Error("Request too large");
    const parsed = JSON.parse(raw);
    const events = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.events) ? parsed.events : [parsed]);
    if (!events.length || events.length > CFG.MAX_EVENTS) throw new Error("Invalid event batch size");
    const id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
    if (!id) throw new Error("Run setupAnalytics() first");
    const ss = SpreadsheetApp.openById(id);
    const sh = {};
    Object.keys(COLS).forEach(k => sh[k] = ss.getSheetByName(k) || ss.insertSheet(k));
    const now = new Date();
    const rows = { Activity: [], PageTracking: [], VideoTracking: [], Feedback: [], Notifications: [] };
    const visitorMap = loadVisitors_(sh.Visitors);
    const cache = CacheService.getScriptCache();
    let accepted = 0;

    events.forEach(ev => {
      if (!ev || typeof ev !== "object") return;
      const visitorId = clean_(ev.visitorId, 120);
      if (!visitorId) return;
      const eventName = clean_(ev.eventName || ev.event || "unknown", 80).toLowerCase();
      const original = clean_(ev.originalEventName || eventName, 80);
      const eventId = clean_(ev.eventId || "", 120);
      if (eventId && cache.get("evt_" + eventId)) return;
      if (eventId) cache.put("evt_" + eventId, "1", 21600);
      const eventTime = date_(ev.timestamp) || now;
      const visitId = clean_(ev.visitId, 120);
      const attempt = Math.max(1, number_(ev.attempt));
      const pageId = clean_(ev.pageId, 80);
      const pageTitle = clean_(ev.pageTitle, 150);
      const feedback = clean_(ev.feedback, 100);
      const duration = number_(ev.durationMs);
      const elapsed = number_(ev.elapsedMs);
      const active = number_(ev.activeMs);
      const device = clean_(ev.deviceType, 40);
      const browser = clean_(ev.browser, 40);
      const os = clean_(ev.os, 40);
      const screen = clean_(ev.screenCategory, 40);
      const language = clean_(ev.language, 20);

      rows.Activity.push([
        now,eventTime,visitorId,visitId,attempt,eventName,pageId,pageTitle,clean_(ev.fromPage,80),clean_(ev.toPage,80),clean_(ev.element,150),duration,elapsed,active,number_(ev.sincePreviousEventMs),feedback,clean_(ev.outcome,100),clean_(ev.pagePath,200),clean_(ev.referrerHost,120),clean_(ev.source,100),clean_(ev.medium,100),clean_(ev.campaign,100),browser,os,device,screen,language,clean_(ev.videoId,100),clean_(ev.videoAction,80),number_(ev.playbackPositionSeconds),number_(ev.videoDurationSeconds),number_(ev.watchedMs),number_(ev.completionPercent),clean_(ev.state,40),clean_(ev.locationPermission,30),ev.approximateLatitude === "" ? "" : number_(ev.approximateLatitude),ev.approximateLongitude === "" ? "" : number_(ev.approximateLongitude)
      ]);
      accepted++;

      if (eventName === "page-view" || eventName === "page_duration" || eventName === "page-visibility") {
        rows.PageTracking.push([now,eventTime,visitorId,visitId,attempt,eventName,pageId,pageTitle,clean_(ev.fromPage,80),clean_(ev.toPage,80),duration,active,elapsed,device,browser,os]);
      }
      if (/video/.test(eventName) || ev.videoAction || ev.videoId) {
        rows.VideoTracking.push([now,eventTime,visitorId,visitId,attempt,eventName,clean_(ev.videoId,100),clean_(ev.videoAction,80),number_(ev.watchedMs),number_(ev.playbackPositionSeconds),number_(ev.videoDurationSeconds),number_(ev.completionPercent),pageId,device]);
      }
      if (/feedback/.test(eventName) || feedback) {
        const outcome = /timeout|expired/.test(eventName) ? "No selection - timeout" : (feedback ? "Feedback selected" : clean_(ev.outcome,100));
        rows.Feedback.push([now,eventTime,visitorId,visitId,attempt,feedback || (outcome.indexOf("timeout") >= 0 ? "No selection" : ""),outcome,pageId,duration,elapsed,device]);
      }

      let v = visitorMap.get(visitorId);
      if (!v) {
        v = { row: null, data: [visitorId,now,now,0,0,0,"","",browser,os,device,screen,language,eventName] };
        visitorMap.set(visitorId,v);
      }
      const d = v.data;
      if (["website_opened","site-open","locked-open-attempt"].includes(eventName)) d[3] = Math.max(number_(d[3]), attempt);
      d[2] = now; d[13] = eventName;
      if (!d[1] || eventTime < d[1]) d[1] = eventTime;
      if (pageTitle || pageId) d[6] = pageTitle || pageId;
      if (feedback) d[7] = feedback;
      if (browser) d[8] = browser; if (os) d[9] = os; if (device) d[10] = device; if (screen) d[11] = screen; if (language) d[12] = language;
      if (["visit_end","session-ended"].includes(eventName)) { d[4] = number_(d[4]) + elapsed; d[5] = number_(d[5]) + active; }

      if (CFG.NOTIFY_EVENTS.includes(eventName)) {
        const delivery = sendNotification_(visitorId, visitId, eventName, eventTime, pageTitle, feedback, attempt, device, browser);
        rows.Notifications.push([now,visitorId,visitId,eventName,delivery,clean_(pageTitle + " " + feedback,180)]);
      }
    });

    appendRows_(sh.Activity, rows.Activity);
    appendRows_(sh.PageTracking, rows.PageTracking);
    appendRows_(sh.VideoTracking, rows.VideoTracking);
    appendRows_(sh.Feedback, rows.Feedback);
    appendRows_(sh.Notifications, rows.Notifications);
    saveVisitors_(sh.Visitors, visitorMap);
    formatDateTimeColumns_(sh);
    refreshDashboard_();
    SpreadsheetApp.flush();
    return json_({ ok:true, savedEvents:accepted });
  } catch (err) {
    return json_({ ok:false, message:String(err) });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}


/**
 * Keep date and time readable in separate columns.
 * Dates: dd/MM/yyyy; times: hh:mm:ss AM/PM.
 */
function formatDateTimeColumns_(sheets) {
  const specs = {
    Activity: { date: [1], time: [2] },
    PageTracking: { date: [1], time: [2] },
    VideoTracking: { date: [1], time: [2] },
    Feedback: { date: [1], time: [2] },
    Notifications: { date: [1], time: [] },
    Visitors: { date: [2, 3], time: [] },
    Dashboard: { date: [], time: [3] }
  };
  Object.keys(specs).forEach(function(name) {
    const sheet = sheets[name];
    if (!sheet) return;
    const last = sheet.getLastRow();
    if (last < 2) return;
    specs[name].date.forEach(function(col) {
      sheet.getRange(2, col, last - 1, 1).setNumberFormat("dd/MM/yyyy");
    });
    specs[name].time.forEach(function(col) {
      sheet.getRange(2, col, last - 1, 1).setNumberFormat("hh:mm:ss AM/PM");
    });
  });
}

function sendNotification_(visitorId, visitId, eventName, eventTime, pageTitle, feedback, attempt, device, browser) {
  const email = CFG.NOTIFICATION_EMAIL;
  if (!email || email === "ADD_YOUR_EMAIL_ADDRESS_HERE" || email.indexOf("@") < 1) return "Email not configured";
  try {
    const subject = "Birthday website: " + eventName;
    const body = [
      "A birthday website event was recorded.",
      "Event: " + eventName,
      "Time: " + eventTime,
      "Anonymous visitor: " + visitorId,
      "Visit ID: " + visitId,
      "Attempt: " + attempt,
      "Page: " + (pageTitle || "Not specified"),
      "Feedback: " + (feedback || "Not applicable"),
      "Device: " + (device || "Unknown"),
      "Browser: " + (browser || "Unknown"),
      "\nOpen your private Google Sheet to view the full event history."
    ].join("\n");
    MailApp.sendEmail(email, subject, body);
    return "Email sent";
  } catch (err) { return "Email error: " + String(err).slice(0,120); }
}

function loadVisitors_(sheet) {
  const map = new Map();
  if (sheet.getLastRow() < 2) return map;
  const data = sheet.getRange(2,1,sheet.getLastRow()-1,COLS.Visitors.length).getValues();
  data.forEach((row,i) => map.set(String(row[0]),{row:i+2,data:row}));
  return map;
}
function saveVisitors_(sheet,map) {
  const updates = [], inserts = [];
  map.forEach(v => v.row ? updates.push(v) : inserts.push(v.data));
  updates.forEach(v => sheet.getRange(v.row,1,1,COLS.Visitors.length).setValues([v.data]));
  appendRows_(sheet,inserts);
}
function appendRows_(sheet,rows) {
  if (!rows.length) return;
  sheet.getRange(sheet.getLastRow()+1,1,rows.length,rows[0].length).setValues(rows);
}
function refreshDashboard_() {
  const id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!id) return;
  const ss = SpreadsheetApp.openById(id);
  const dash = ss.getSheetByName("Dashboard");
  if (!dash) return;
  const metrics = [
    ["Unique anonymous browsers", "=COUNTA(Visitors!A2:A)"],
    ["Recorded activity events", "=COUNTA(Activity!A2:A)"],
    ["Page events", "=COUNTA(PageTracking!A2:A)"],
    ["Video events", "=COUNTA(VideoTracking!A2:A)"],
    ["Feedback records", "=COUNTA(Feedback!A2:A)"],
    ["Loved It selections", '=COUNTIF(Feedback!F:F,"*Loved it*")'],
    ["Nice selections", '=COUNTIF(Feedback!F:F,"*nice*")'],
    ["Not good selections", '=COUNTIF(Feedback!F:F,"*Not good*")'],
    ["Feedback timeouts", '=COUNTIF(Feedback!G:G,"*timeout*")']
  ];
  dash.clearContents(); dash.getRange(1,1,1,3).setValues([COLS.Dashboard]);
  const vals = metrics.map(x => [x[0],x[1],new Date()]);
  dash.getRange(2,1,vals.length,3).setValues(vals);
  metrics.forEach((x,i) => { if (String(x[1]).startsWith("=")) dash.getRange(i+2,2).setFormula(x[1]); });
  dash.setFrozenRows(1);
}
function clean_(v,max) {
  if (v === null || v === undefined) return "";
  let s = String(v).replace(/[\u0000-\u001f\u007f]/g," ").slice(0,max || 150);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function number_(v) { const n=Number(v); return Number.isFinite(n)?Math.max(0,Math.min(n,2592000000)):0; }
function date_(v) { if (!v) return null; const n=Number(v); const d=new Date(Number.isFinite(n)?(n<1000000000000?n*1000:n):v); return isNaN(d.getTime())?null:d; }
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function cleanupOldData() {
  const id=PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!id) throw new Error("Run setupAnalytics() first");
  const ss=SpreadsheetApp.openById(id), cutoff=Date.now()-CFG.RETENTION_DAYS*86400000;
  const specs={Activity:1,PageTracking:1,VideoTracking:1,Feedback:1,Notifications:1,Visitors:3};
  Object.keys(specs).forEach(name=>{
    const sh=ss.getSheetByName(name); if(!sh||sh.getLastRow()<2)return;
    const col=specs[name], vals=sh.getRange(2,col,sh.getLastRow()-1,1).getValues();
    for(let i=vals.length-1;i>=0;i--){const d=vals[i][0];if(d instanceof Date&&d.getTime()<cutoff)sh.deleteRow(i+2);}
  });
  refreshDashboard_();
}

// Run once from the Apps Script editor after setting the notification email.
function authorizeNotifications() {
  return "Remaining email quota today: " + MailApp.getRemainingDailyQuota();
}
