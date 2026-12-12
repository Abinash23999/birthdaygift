BIRTHDAY WEBSITE — GOOGLE SHEETS ANALYTICS EDITION

This edition sends the website's anonymous interaction events to your Google Apps Script Web App:
https://script.google.com/macros/s/AKfycbx-q-fS0B03pldlQY5ywMfi5OWzFJMiJqSF1iRqTpTXu3iO0OKx78lx37MoKplMNHU/exec

FILES
- index.html — birthday website and its page/video/feedback event tracking
- birthday-surprise.mp4 and my-queen.mp4 — original videos
- google-sheets-analytics.js — sends queued events to Google Sheets

YOUR GOOGLE SHEET TABS
- Visitors: anonymous browser ID, first/last seen, opening attempts, total elapsed/active time, last page and feedback, campaign source
- Activity: timestamped page views, clicks, video actions, durations, visit ends and other event history
- Feedback: selected reaction or 20-second timeout

WHAT IS RECORDED
- Each successful page load and repeat-open attempt (anonymous browser ID and visit number)
- Page views, page changes, page duration and active/visible duration
- Next-button clicks and memory interactions
- Video start, pause, completion, playback summary and approximate watched duration
- Feedback screen display, feedback choice, or 20-second timeout
- Session elapsed and active time when the page can send its ending event
- UTM campaign parameters when included in the shared link

IMPORTANT SETUP NOTES
1. Your Apps Script must have run setupAnalytics() and created Visitors, Activity and Feedback tabs.
2. Deploy Apps Script as a Web App, Execute as: Me, Who has access: Anyone.
3. The website connector already contains the Web App URL you supplied.
4. If you edit the Apps Script code after deploying, use Deploy > Manage deployments > Edit > New version > Deploy.
5. Upload the entire extracted folder to your HTTPS website, keeping both video files alongside index.html and google-sheets-analytics.js.
6. Test with ?preview=1, then check the Activity and Feedback tabs.

DELIVERY / PRIVACY LIMITS
- The spreadsheet should remain private. The public Apps Script endpoint accepts writes; it does not expose spreadsheet-reading functions.
- Do not collect names, phone numbers, passwords, precise location or other sensitive details in event fields.
- The browser sends anonymous interaction data. The same browser's first-party storage can group repeat visits; another browser/device or cleared storage creates a new anonymous ID.
- The opening event is recorded when the page loads. A click that never loads the website cannot be counted by this page script.
- Active time means the page was visible, not proof that a person was looking at it.
- Sudden browser closure, offline state or blocked storage can prevent a final event from arriving. Use the last heartbeat/activity as an estimate.
- Apps Script Web App requests are sent in no-cors mode; the browser cannot read the server response. Check the Google Sheet itself to confirm successful writes.
- Your Apps Script receiver currently accepts public anonymous POST requests. Anyone who obtains the endpoint could submit junk events. Do not put private data in this sheet; if abuse occurs, rotate the deployment URL and add server-side validation/rate limiting.

30-DAY RETENTION
The Apps Script code you installed creates a daily cleanup trigger for Activity, Feedback and Visitors. Verify the trigger in Apps Script > Triggers. Note: deleting old visitor summary rows based on Last Seen means a visitor who has not returned within 30 days is removed.
