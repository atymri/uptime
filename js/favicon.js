/* Favicon: the mascot's face. Green and smiling while the player is
   online, grey with crossed eyes when they go offline. */
const link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');

function paint() {
  if (link) link.href = navigator.onLine ? 'assets/favicon-on.svg' : 'assets/favicon-off.svg';
}

export function initFavicon() {
  paint();
  window.addEventListener('online', paint);
  window.addEventListener('offline', paint);
}
