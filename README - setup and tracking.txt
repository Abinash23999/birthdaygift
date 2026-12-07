BIRTHDAY WEBSITE – FINAL RATING + AUTO-CLOSE VERSION

Files in this folder:
- index.html
- birthday-surprise.mp4 (portrait birthday clip)
- my-queen.mp4 (final landscape MY QUEEN clip)

WHAT THIS VERSION DOES
- The original page design and existing entrance animations are preserved.
- The first birthday video has no visible “playing” status caption. Its Continue button remains visible and disabled until the video ends.
- The final MY QUEEN video has no visible “playing” status caption. If Chrome blocks autoplay, a visible Tap to play MY QUEEN fallback remains available.
- When MY QUEEN finishes, its video page is replaced by the final feedback question.
- The feedback has three ordered ratings from lowest to highest: 1 — Not good, 2 — It was nice, 3 — Loved it.
- Selecting a rating saves the response in this browser's local event log, then attempts to close the tab. If Chrome blocks tab closing, the page redirects to a blank tab so the birthday website is no longer displayed.

HOW TO TEST
1. Keep index.html and both MP4 files together in the same folder.
2. Open index.html?preview=1 to test repeatedly without triggering the one-view lock.
3. For best mobile playback, host the folder on an HTTPS website. If autoplay is blocked, tap the on-video Tap to play MY QUEEN control.

IMPORTANT NOTES
- Browsers usually block sound autoplay. The site tries playback with sound first and falls back to muted playback when needed.
- The one-time lock and response log are stored in the visitor's browser. They are not sent to your computer automatically. Remote analytics require connecting a server or form endpoint.
- A page loaded normally from a file or link may not be allowed to close its own tab. In that case, this version replaces the website with a blank page instead.
