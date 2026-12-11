/* The few words the scripts write themselves, in the page's language. A translated page sets
   window.FL = { base: '../', t: { 'English text': 'translation', ... } } before the scripts run;
   the English page sets nothing and gets the English text. */
const FL = window.FL || {};
export const base = FL.base || '';
export const lang = document.documentElement.lang || 'en';
export const t = (en, vars) => {
  let s = (FL.t && FL.t[en]) || en;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
};
// dates sit inside the app's own screen, and the app is in English
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const date = (iso) => day.format(new Date(`${iso}T12:00:00`));
export const num = (v, digits = 1) => v.toLocaleString(lang === 'en' ? 'en-GB' : lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
