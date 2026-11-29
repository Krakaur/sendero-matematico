// Legacy bookmarks open the normal entry point at once. Players never update the
// app: the service worker serves the newest complete version it has stored and
// installs the next one in the background (docs/C16-ENTRADA.md).
location.replace('./' + location.hash);
