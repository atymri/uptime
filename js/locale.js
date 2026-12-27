
















// locale.js: keyed i18n. t('key', a, b) -> LOCALES[lang][key], falling back to
// English, then to the key itself. {0}, {1} placeholders. fa digits in fa mode.
let lang = 'fa';
try { lang = localStorage.getItem('uptime-lang') || 'fa'; } catch {}
if (!window.LOCALES || !window.LOCALES[lang]) lang = 'en';

const _FA = '۰۱۲۳۴۵۶۷۸۹';
function _d(s) { return s.replace(/\d/g, c => _FA[c]); }

function t(key, ...args) {
  const T = window.LOCALES;
  let s = T && T[lang] && T[lang][key];
  if (s == null) s = T && T.en && T.en[key];
  if (s == null) s = key;
  s = '' + s;
  args.forEach((a, i) => { s = s.split('{' + i + '}').join('' + a); });
  return lang === 'fa' ? _d(s) : s;
}

function tLang() { return lang; }

// Persian digits for numbers formatted outside t() (money, stats, canvas codes)
function digits(s) { return lang === 'fa' ? _d('' + s) : '' + s; }

// dialogue content ships as [persian, english] pairs in the level data
function pairText(pair) { return lang === 'fa' ? pair[0] : pair[1]; }

function setLang(l) {
  if (!window.LOCALES || !window.LOCALES[l]) l = 'en';
  lang = l;
  try { localStorage.setItem('uptime-lang', l); } catch {}
  const fa = l === 'fa';
  document.documentElement.classList.toggle('fa', fa);
  document.documentElement.lang = l;
  document.querySelectorAll('[data-lang]').forEach(b => { b.textContent = t('ui.lang'); });
  if (typeof onLangChanged === 'function') onLangChanged();
}

let onLangChanged = null;
