/* ===================================================================
   STRINGS: the tables live in CONFIG.strings (first <script>).  {0} {1} = arguments.  | = line break.
   STR = { it: {key: text}, en: {...} } is built from them once at start-up.
   =================================================================== */
const STR = { it: {}, en: {} };
for (const k in RC.strings) { STR.it[k] = RC.strings[k].it; STR.en[k] = RC.strings[k].en; }
function T(key) {
  let s = (STR[CFG.lang] && STR[CFG.lang][key]);
  if (s === undefined) s = STR.en[key];
  if (s === undefined) return '??' + key;
  for (let i = 1; i < arguments.length; i++) s = s.replace('{' + (i - 1) + '}', arguments[i]);
  return s;
}
/* name of a button colour in the current language */
const btnName = (b) => (BNAME[b] && (BNAME[b][CFG.lang] || BNAME[b].en)) || '';
/* text for the START keys, e.g. "B / SPAZIO / INVIO" */
function startKeysText() { return RC.startKeys.map(k => k === 'Space' ? T('key_space') : k === 'Enter' ? T('key_enter') : codeLabel(k)).join(' / '); }
