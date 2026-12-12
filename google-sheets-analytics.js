/*
 * Birthday Website -> Google Sheets analytics connector.
 * Sends anonymous interaction events to the user's Apps Script Web App.
 * Uses text/plain + no-cors to avoid cross-origin preflight requests.
 * The Apps Script endpoint is write-only from this website.
 */
(function () {
  "use strict";

  const ENDPOINT = "https://script.google.com/macros/s/AKfycbx-q-fS0B03pldlQY5ywMfi5OWzFJMiJqSF1iRqTpTXu3iO0OKx78lx37MoKplMNHU/exec";
  const PENDING_KEY = "birthdayAnalyticsPending_v1";
  const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
  const MAX_PENDING = 500;
  let flushing = false;

  function readPending() {
    try {
      const value = JSON.parse(localStorage.getItem(PENDING_KEY) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (_) { return []; }
  }

  function savePending(event) {
    try {
      const cutoff = Date.now() - RETENTION_MS;
      const events = readPending().filter(item => Number(item.clientAt || Date.parse(item.at) || 0) >= cutoff);
      if (!events.some(item => item.id === event.id)) events.push(event);
      localStorage.setItem(PENDING_KEY, JSON.stringify(events.slice(-MAX_PENDING)));
    } catch (_) { /* Tracking must never interrupt the birthday website. */ }
  }

  function removePending(id) {
    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify(readPending().filter(item => item.id !== id)));
    } catch (_) {}
  }

  function cleanText(value, max = 120) {
    if (value === null || value === undefined) return "";
    return String(value).replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max);
  }

  function makeSheetEvent(event) {
    const detail = event && event.detail && typeof event.detail === "object" ? event.detail : {};
    const originalName = cleanText(event.event || event.eventName || "unknown", 80);
    let eventName = originalName;

    // These aliases match the Apps Script receiver's visit/feedback summary logic.
    if (originalName === "site-open") eventName = "website_opened";
    else if (originalName === "session-ended") eventName = "visit_end";
    else if (originalName === "visitor-reaction") eventName = "feedback_selected";
    else if (originalName === "site-close-attempted" && /20-second-timeout|timeout/i.test(String(detail.reason || ""))) eventName = "feedback_timeout";

    const videoId = /my-queen/i.test(originalName) ? "MY QUEEN" : (/birthday-video/i.test(originalName) ? "Birthday video" : "");
    const feedback = detail.reaction || detail.rating || detail.feedback || "";
    const durationMs = Number(detail.durationMs ?? detail.timeOnPageMs ?? detail.feedbackTimeOnScreenMs ?? 0) || 0;
    const activeMs = Number(detail.activeDurationMs ?? detail.activeTimeOnPageMs ?? detail.totalActiveMs ?? event.activeElapsedMs ?? 0) || 0;
    const elapsedMs = Number(detail.totalElapsedMs ?? event.elapsedMs ?? 0) || 0;

    return {
      eventId: cleanText(event.id || "", 120),
      visitorId: cleanText(event.visitorId || "", 120),
      visitId: cleanText(event.visitId || event.sessionId || "", 120),
      attempt: Number(event.visitNumber || detail.visitNumber || 1) || 1,
      eventName,
      originalEventName: originalName,
      timestamp: Number(event.clientAt || Date.parse(event.at) || Date.now()),
      pageId: detail.page ?? "",
      pageTitle: cleanText(detail.title || "", 150),
      fromPage: detail.fromPage ?? "",
      toPage: detail.toPage ?? "",
      element: cleanText(detail.source || detail.reason || originalName, 150),
      videoId,
      videoAction: originalName,
      feedback: cleanText(feedback, 100),
      durationMs: Math.max(0, durationMs),
      elapsedMs: Math.max(0, elapsedMs),
      activeMs: Math.max(0, activeMs),
      source: cleanText(detail.campaignSource || detail.source || "", 100),
      medium: cleanText(detail.campaignMedium || "", 100),
      campaign: cleanText(detail.campaignName || "", 100)
    };
  }

  async function transmit(event) {
    if (!event || !event.id) return false;
    const timestamp = Number(event.clientAt || Date.parse(event.at) || Date.now());
    if (!Number.isFinite(timestamp) || timestamp < Date.now() - RETENTION_MS) {
      removePending(event.id);
      return false;
    }

    const payload = makeSheetEvent(event);
    try {
      // Apps Script's ContentService response is cross-origin. no-cors makes
      // this a fire-and-forget POST; the browser intentionally cannot read its response.
      await fetch(ENDPOINT, {
        method: "POST",
        mode: "no-cors",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        keepalive: true
      });
      removePending(event.id);
      return true;
    } catch (error) {
      savePending(event);
      window.birthdayAnalyticsStatus = "temporarily-offline";
      return false;
    }
  }

  async function flushPending() {
    if (flushing || !navigator.onLine) return;
    flushing = true;
    try {
      const pending = readPending();
      for (const event of pending) {
        const sent = await transmit(event);
        if (!sent) break;
      }
    } finally {
      flushing = false;
    }
  }

  window.birthdayAnalyticsTrack = async function (event) {
    savePending(event);
    const sent = await transmit(event);
    window.birthdayAnalyticsStatus = sent ? "connected" : "temporarily-offline";
    return sent;
  };

  window.birthdayAnalyticsStatus = "google-sheets-connected";
  window.addEventListener("online", flushPending);
  window.addEventListener("pageshow", flushPending);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") flushPending();
  });

  // The page's inline tracker runs before this file and queues its first events.
  flushPending();
})();
