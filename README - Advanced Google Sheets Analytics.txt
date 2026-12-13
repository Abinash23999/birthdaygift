BIRTHDAY WEBSITE — ADVANCED GOOGLE SHEETS ANALYTICS
===================================================

PACKAGE CONTENTS
- index.html: original birthday website with anonymous device/browser category fields.
- google-sheets-analytics.js: sends events to the Apps Script endpoint supplied by you.
- Code.gs: complete Apps Script receiver for Google Sheets, email notifications and 30-day cleanup.
- birthday-surprise.mp4 and my-queen.mp4: original videos.

TRACKING INCLUDED
1. Website loaded and locked repeat-open attempts.
2. Anonymous visitor ID, visit ID and attempt number (same browser storage only).
3. Page-view, page-duration, page-visibility, page transition and time between events.
4. Session elapsed time, visible-tab active time, heartbeat and last activity estimates.
5. Video started, paused, completed, playback position, duration and approximate watched time.
6. Feedback choice, choice time and 20-second timeout outcome.
7. Device category (mobile/tablet/desktop), browser family, OS category, screen-size category and language.
8. UTM campaign tags and referrer hostname when available.

GOOGLE SHEET TABS CREATED BY setupAnalytics()
Dashboard, Visitors, Activity, PageTracking, VideoTracking, Feedback, Notifications.

IMPORTANT: EMAIL NOTIFICATIONS NEED YOUR EMAIL ADDRESS
In Code.gs, replace:
  ADD_YOUR_EMAIL_ADDRESS_HERE
with the email address where you want alerts. This is intentionally a placeholder; no email address was supplied.
Notifications are sent for website opens, locked repeat opens, final-surprise opening, and feedback selection/timeout. Email quota and Google authorization apply.

SETUP / DEPLOYMENT
1. Open the Google Sheet that already has the Visitors, Activity and Feedback tabs.
2. Extensions > Apps Script.
3. Replace the existing Code.gs contents with the included Code.gs file.
4. Set CFG.NOTIFICATION_EMAIL to your own email address.
5. Save. Select setupAnalytics and click Run; approve spreadsheet and trigger permissions.
6. Select authorizeNotifications and click Run; approve email permission.
7. Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy.
   If there is no existing deployment, use Deploy > New deployment > Web app.
   Execute as: Me. Access: Anyone (required for anonymous visitor event submission).
8. Keep the existing /exec URL if editing the deployment. If a new deployment creates a new URL, update ENDPOINT in google-sheets-analytics.js and re-upload the website.
9. Upload/replace index.html, google-sheets-analytics.js and both MP4 files together to your HTTPS website host.
10. Test with ?preview=1, open every page, play/pause both videos, submit feedback and inspect the Sheet tabs.

30-DAY RETENTION
The setup creates a daily cleanup trigger. Rows older than 30 days are removed from the analytics tabs. This is a scheduled cleanup, not an exact-to-the-second deletion deadline.

IMPORTANT LIMITATIONS / PRIVACY
- This is anonymous first-party browser tracking. A cleared browser, private session, or different device may receive a different visitor ID; it does not identify a real person.
- A link tap that never loads the page cannot be counted by page JavaScript. Use a tracked redirect/server logs for that.
- Browser exit timing is approximate; pagehide/heartbeat cannot guarantee an exact close time.
- Active time means the page was visible, not proof someone was looking at it.
- Browser/device values are broad categories, not a fingerprint. No precise location, contacts, or identity data are collected.
- The public Apps Script endpoint accepts event submissions. Keep the Google Sheet private and do not add public read endpoints.
- Google Apps Script email quotas apply. A high-volume page may send many alerts; the configured alerts are limited to open/repeat-open, final surprise and feedback events.
- Apps Script uses a deployed version. After changing Code.gs, create and deploy a new version for the existing /exec endpoint.


FEEDBACK + DATE/TIME PATCH
- The website now has a document-level capture handler for the three final feedback buttons.
- A selected choice is visibly highlighted, disabled against repeat taps, recorded as feedback_selected, then the page attempts to close and falls back to a blank page.
- Feedback timeout remains 20 seconds.
- Google Sheets timestamp columns are formatted separately:
  Date: dd/MM/yyyy
  Time: hh:mm:ss AM/PM
- If replacing your existing Apps Script Code.gs with the included Code.gs, re-enter your notification email in CFG.NOTIFICATION_EMAIL, then Save and deploy a new version.
- After replacing Code.gs, run setupAnalytics() once to refresh the sheet headers/tabs. Existing data rows are retained.


UPDATE: FEEDBACK + BUTTON TRACKING + OPTIONAL LOCATION
- Feedback choices are handled by one document-level capture listener. Selection highlights immediately, records the choice, then navigates away after a short delay.
- All button clicks are recorded in Activity with button label, page title, and time on page.
- Optional location-sharing notice asks the visitor first. No location is requested unless they click Share approximate location. If granted, coordinates are rounded to 2 decimal places. Declined/unavailable status is recorded without coordinates.
- Replace Code.gs in Apps Script, save, run setupAnalytics(), then Deploy > Manage deployments > Edit > New version > Deploy. Replace the website files together, including index.html and google-sheets-analytics.js. Keep both MP4 files beside index.html.
- Test using ?preview=1.
