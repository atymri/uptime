import {en} from './locales/en.js';
import {fa} from './locales/fa.js';
import {ICONS} from './icons.js';
const LOCALES={en,fa};

















// locale.js: keyed i18n. t('key', a, b) -> LOCALES[lang][key], falling back to
// English, then to the key itself. {0}, {1} placeholders. fa digits in fa mode.
let lang = 'fa';
try { lang = localStorage.getItem('uptime-lang') || 'fa'; } catch {}
if (!LOCALES || !LOCALES[lang]) lang = 'en';

const _FA = '۰۱۲۳۴۵۶۷۸۹';
function _d(s) { return s.replace(/\d/g, c => _FA[c]); }

function t(key, ...args) {
  const T = LOCALES;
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
  if (!LOCALES || !LOCALES[l]) l = 'en';
  lang = l;
  try { localStorage.setItem('uptime-lang', l); } catch {}
  const fa = l === 'fa';
  document.documentElement.classList.toggle('fa', fa);
  document.documentElement.lang = l;
  document.documentElement.dir = fa ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-lang]').forEach(b => { b.innerHTML = ICONS.globe + ' ' + t('ui.lang'); });
  if (typeof onLangChanged === 'function') onLangChanged();
}

function toggleLang() { setLang(lang === 'fa' ? 'en' : 'fa'); }

let onLangChanged = null;

export {_FA,_d,digits,lang,onLangChanged,pairText,setLang,t,tLang,toggleLang};

// cross-module writes go through setters (imported bindings are read-only)
export function setOnLangChanged(v){return onLangChanged=v}
