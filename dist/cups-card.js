/*
 * CUPS Card — Home Assistant Lovelace card for printers from two sources:
 *  - the "CUPS Print Server" integration (custom component `cups_print_server`,
 *    https://github.com/xsasx/home-assistant-cups-print-server): one device per
 *    CUPS queue, entities identified by their translation key;
 *  - the SP 211 Printer Application over MQTT (sp211-printer-app,
 *    https://github.com/Pulpyyyy/ricoh-sp211-printer-app): MQTT discovery
 *    cannot set a translation key, so each entity carries the same key in its
 *    `printer_role` state attribute.
 *
 * One block per printer device: status, current job drawn as a sheet of paper
 * (queued jobs pile up behind it), last job, ink / toner bars, and on demand
 * the counters and the printer's own test pages.
 *
 * Smart-plug power: the integration has ONE plug per config entry (CUPS
 * server) but attaches a copy of the power switches to every queue. The card
 * groups printers by server and shows a single "shared plug" control when a
 * server has several queues, so a button never pretends to cut one printer
 * while it actually cuts the whole plug.
 *
 * Targets the integration with its translation keys on every entity, the
 * "Problem" binary sensor, the supply level sensors and the reachability
 * sensor attached to the printer device. Entities are found through the
 * device registry and identified by their translation key; supply sensors by
 * their attributes (they are named after the supply reported by CUPS).
 *
 * No build step, no dependency.
 */

const CARD_VERSION = '4.0.1';
const CARD_TAG = 'cups-card';
const EDITOR_TAG = 'cups-card-editor';
const PLATFORM = 'cups_print_server';
const MQTT = 'mqtt';

/* ------------------------------------------------------------------------ */
/* Translations                                                             */
/* ------------------------------------------------------------------------ */

const TRANSLATIONS = {
  en: {
    'card.name': 'Printers',
    'card.description': 'Printer status, jobs, toner and smart-plug power, from the CUPS Print Server integration or the SP 211 Printer Application (MQTT).',
    'title.default': 'Printers',
    'state.idle': 'Ready',
    'state.printing': 'Printing',
    'state.stopped': 'Stopped',
    'state.off': 'Powered off',
    'state.offline': 'Unreachable',
    'state.waiting': 'Waiting for printer',
    'state.paused': 'Paused',
    'state.unavailable': 'Unavailable',
    'state.unknown': 'Unknown',
    'state.missing': 'Not found',
    'job.pending': 'Pending',
    'job.pending_held': 'Held',
    'job.processing': 'Printing',
    'job.processing_stopped': 'Printing stopped',
    'job.canceled': 'Canceled',
    'job.aborted': 'Failed',
    'job.completed': 'Completed',
    'job.unknown': 'Unknown',
    'job.pages': { one: '{n} page printed', other: '{n} pages printed' },
    'queue.more': { one: '{n} more queued', other: '{n} more queued' },
    'last': 'Last job',
    'last.aborted': 'Failed',
    'last.canceled': 'Canceled',
    'power.single': 'Printer plug',
    'power.shared': { one: 'Plug shared by {n} printer', other: 'Plug shared by {n} printers' },
    'power.countdown': 'turns off in {t}',
    'power.auto_off_after': 'turns off after {t} idle',
    'power.auto_on_next': 'turns on with the next job',
    'power.stays_on': 'stays on',
    'power.manual_on': 'turn it on to print',
    'power.busy': 'stays on while printing',
    'power.on': 'Turn on',
    'power.off': 'Turn off',
    'power.ask': 'Jobs are in progress. Turn the plug off?',
    'power.cut': 'Turn off',
    'power.chip_auto': 'Auto',
    'power.chip_manual': 'Manual',
    'power.settings': 'Plug settings',
    'settings.auto_on': 'Automatic power on',
    'settings.auto_on_hint': 'when a job arrives',
    'settings.auto_off': 'Automatic power off',
    'settings.auto_off_hint': 'when idle',
    'settings.delay': 'Delay before turning off',
    'delay.less': 'Shorter delay',
    'delay.more': 'Longer delay',
    'cups.open': 'Open in CUPS',
    'web.open': "Open the printer's web page",
    'server.unknown': 'CUPS server',
    'hint.unavailable': 'The print server is not answering.',
    'hint.unavailable_mqtt': 'sp211-printer-app is not answering: check that the service runs and reaches the MQTT broker.',
    'details.show': 'Counters and test pages',
    'details.counter': 'Pages printed in total',
    'details.misfeeds': 'Paper feed errors',
    'details.firmware': 'Firmware',
    'details.web': "Printer's web page",
    'action.test_page': 'Print a test page',
    'action.maintenance_page': 'Print the maintenance page',
    'action.ask': '{action}?',
    'action.print': 'Print',
    'action.cancel': 'Cancel',
    'action.sent': 'Sent, the page comes out in a few seconds',
    'action.unreachable': 'The printer is not reachable',
    'suggest.printer': 'This printer',
    'suggest.server': 'All printers of {host}',
    'suggest.all': 'All printers',
    'summary.ok': 'All good',
    'summary.alerts': { one: '{n} alert', other: '{n} alerts' },
    'empty': 'No printer found. Set up the "CUPS Print Server" integration (HACS) or enable MQTT in sp211-printer-app, or list devices under "printers".',
    'missing': 'Not found: {id}',
    'marker.unknown': 'Level unknown',
    'marker.some': 'some left',
    'alert.rejecting': 'Rejects new jobs',
    'reason.media-empty': 'Out of paper',
    'reason.media-low': 'Paper low',
    'reason.media-jam': 'Paper jam',
    'reason.media-needed': 'Load paper',
    'reason.toner-low': 'Toner low',
    'reason.toner-empty': 'Toner empty',
    'reason.marker-supply-low': 'Ink or toner low',
    'reason.marker-supply-empty': 'Ink or toner empty',
    'reason.marker-waste-almost-full': 'Waste container almost full',
    'reason.marker-waste-full': 'Waste container full',
    'reason.developer-low': 'Developer low',
    'reason.opc-near-eol': 'Drum nearly worn out',
    'reason.opc-life-over': 'Replace the drum',
    'reason.door-open': 'Door open',
    'reason.cover-open': 'Cover open',
    'reason.interlock-open': 'Cover open',
    'reason.input-tray-missing': 'Paper tray missing',
    'reason.output-area-full': 'Output tray full',
    'reason.output-tray-missing': 'Output tray missing',
    'reason.offline': 'Printer offline',
    'reason.shutdown': 'Printer switched off',
    'reason.timed-out': 'Printer not responding',
    'reason.paused': 'Queue paused',
    'reason.moving-to-paused': 'Pausing',
    'reason.hold-new-jobs': 'New documents held back',
    'reason.spool-area-full': 'Print spool full',
    'reason.fuser-over-temp': 'Fuser too hot',
    'reason.fuser-under-temp': 'Fuser warming up',
    'reason.cups-missing-filter': 'Printer driver missing',
    'reason.cups-insecure-filter': 'Printer driver blocked',
    'reason.other': 'Printer problem',
    'editor.title': 'Title',
    'editor.printers': 'Printers (empty = all printers found)',
    'editor.show_header': 'Header',
    'editor.show_summary': 'Summary',
    'editor.show_details': 'Printer model',
    'editor.show_job': 'Current job',
    'editor.show_last_job': 'Last job',
    'editor.show_maintenance': 'Counters and test pages',
    'editor.show_power': 'Plug control',
    'editor.confirm_power_off': 'Confirm power off while busy',
    'editor.compact': 'Compact mode',
    'editor.sort': 'Sort',
    'editor.sort.none': 'Configuration order',
    'editor.sort.name': 'Name',
    'editor.sort.severity': 'Problems first',
  },
  fr: {
    'card.name': 'Imprimantes',
    'card.description': "État des imprimantes, impressions, toner et prise connectée, depuis l'intégration CUPS Print Server ou l'application SP 211 (MQTT).",
    'title.default': 'Imprimantes',
    'state.idle': 'Prête',
    'state.printing': 'Impression',
    'state.stopped': 'Arrêtée',
    'state.off': 'Éteinte',
    'state.offline': 'Injoignable',
    'state.waiting': "En attente de l'imprimante",
    'state.paused': 'En pause',
    'state.unavailable': 'Indisponible',
    'state.unknown': 'Inconnu',
    'state.missing': 'Introuvable',
    'job.pending': 'En attente',
    'job.pending_held': 'Retenu',
    'job.processing': 'Impression',
    'job.processing_stopped': 'Impression interrompue',
    'job.canceled': 'Annulé',
    'job.aborted': 'Échoué',
    'job.completed': 'Terminé',
    'job.unknown': 'Inconnu',
    'job.pages': { one: '{n} page imprimée', other: '{n} pages imprimées' },
    'queue.more': { one: '{n} autre en attente', other: '{n} autres en attente' },
    'last': 'Dernière impression',
    'last.aborted': 'Échouée',
    'last.canceled': 'Annulée',
    'power.single': "Prise de l'imprimante",
    'power.shared': { one: 'Prise commune à {n} imprimante', other: 'Prise commune à {n} imprimantes' },
    'power.countdown': 'extinction dans {t}',
    'power.auto_off_after': "extinction après {t} d'inactivité",
    'power.auto_on_next': 'allumage au prochain document',
    'power.stays_on': 'reste allumée',
    'power.manual_on': 'à allumer pour imprimer',
    'power.busy': "reste allumée pendant l'impression",
    'power.on': 'Allumer',
    'power.off': 'Éteindre',
    'power.ask': 'Des documents sont en cours. Couper la prise ?',
    'power.cut': 'Couper',
    'power.chip_auto': 'Auto',
    'power.chip_manual': 'Manuelle',
    'power.settings': 'Réglages de la prise',
    'settings.auto_on': 'Allumage automatique',
    'settings.auto_on_hint': "à l'arrivée d'un document",
    'settings.auto_off': 'Extinction automatique',
    'settings.auto_off_hint': 'après inactivité',
    'settings.delay': 'Délai avant extinction',
    'delay.less': 'Raccourcir le délai',
    'delay.more': 'Allonger le délai',
    'cups.open': 'Ouvrir dans CUPS',
    'web.open': "Ouvrir la page de l'imprimante",
    'server.unknown': 'Serveur CUPS',
    'hint.unavailable': "Le serveur d'impression ne répond pas.",
    'hint.unavailable_mqtt': "sp211-printer-app ne répond pas : vérifiez que le service tourne et joint le broker MQTT.",
    'details.show': 'Compteurs et pages de test',
    'details.counter': 'Pages imprimées au total',
    'details.misfeeds': "Erreurs d'entraînement papier",
    'details.firmware': 'Micrologiciel',
    'details.web': "Page web de l'imprimante",
    'action.test_page': 'Imprimer une page de test',
    'action.maintenance_page': "Imprimer la page d'entretien",
    'action.ask': '{action} ?',
    'action.print': 'Imprimer',
    'action.cancel': 'Annuler',
    'action.sent': 'Envoyé, la page sort dans quelques secondes',
    'action.unreachable': "L'imprimante est injoignable",
    'suggest.printer': 'Cette imprimante',
    'suggest.server': 'Toutes les imprimantes de {host}',
    'suggest.all': 'Toutes les imprimantes',
    'summary.ok': 'Tout va bien',
    'summary.alerts': { one: '{n} alerte', other: '{n} alertes' },
    'empty': "Aucune imprimante trouvée. Configurez l'intégration « CUPS Print Server » (HACS) ou activez MQTT dans sp211-printer-app, ou listez les appareils sous « printers ».",
    'missing': 'Introuvable : {id}',
    'marker.unknown': 'Niveau inconnu',
    'marker.some': 'reste',
    'alert.rejecting': 'Refuse les nouveaux documents',
    'reason.media-empty': 'Plus de papier',
    'reason.media-low': 'Papier bientôt épuisé',
    'reason.media-jam': 'Bourrage papier',
    'reason.media-needed': 'Charger du papier',
    'reason.toner-low': 'Toner faible',
    'reason.toner-empty': 'Toner épuisé',
    'reason.marker-supply-low': 'Encre ou toner faible',
    'reason.marker-supply-empty': 'Encre ou toner épuisé',
    'reason.marker-waste-almost-full': 'Récupérateur presque plein',
    'reason.marker-waste-full': 'Récupérateur plein',
    'reason.developer-low': 'Développeur faible',
    'reason.opc-near-eol': 'Tambour presque usé',
    'reason.opc-life-over': 'Remplacer le tambour',
    'reason.door-open': 'Porte ouverte',
    'reason.cover-open': 'Capot ouvert',
    'reason.interlock-open': 'Capot ouvert',
    'reason.input-tray-missing': 'Bac à papier absent',
    'reason.output-area-full': 'Bac de sortie plein',
    'reason.output-tray-missing': 'Bac de sortie absent',
    'reason.offline': 'Imprimante hors ligne',
    'reason.shutdown': 'Imprimante éteinte',
    'reason.timed-out': "L'imprimante ne répond pas",
    'reason.paused': 'File en pause',
    'reason.moving-to-paused': 'Mise en pause',
    'reason.hold-new-jobs': 'Nouveaux documents bloqués',
    'reason.spool-area-full': "File d'impression pleine",
    'reason.fuser-over-temp': 'Four trop chaud',
    'reason.fuser-under-temp': 'Four en chauffe',
    'reason.cups-missing-filter': "Pilote d'impression manquant",
    'reason.cups-insecure-filter': "Pilote d'impression bloqué",
    'reason.other': "Problème d'imprimante",
    'editor.title': 'Titre',
    'editor.printers': 'Imprimantes (vide = toutes celles trouvées)',
    'editor.show_header': 'En-tête',
    'editor.show_summary': 'Résumé',
    'editor.show_details': "Modèle de l'imprimante",
    'editor.show_job': 'Travail en cours',
    'editor.show_last_job': 'Dernière impression',
    'editor.show_maintenance': 'Compteurs et pages de test',
    'editor.show_power': 'Commande de la prise',
    'editor.confirm_power_off': "Confirmer l'extinction pendant une impression",
    'editor.compact': 'Mode compact',
    'editor.sort': 'Tri',
    'editor.sort.none': 'Ordre de la configuration',
    'editor.sort.name': 'Nom',
    'editor.sort.severity': "Problèmes d'abord",
  },
};

function getLang(hass) {
  const l = String(hass?.locale?.language || hass?.language || navigator.language || 'en').toLowerCase();
  if (TRANSLATIONS[l]) return l;
  const base = l.split('-')[0];
  return TRANSLATIONS[base] ? base : 'en';
}

function tr(hass, key, vars) {
  const lang = getLang(hass);
  let s = TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;
  if (typeof s === 'object') {
    // plural forms: { one, other } chosen with the language's plural rules
    const form = new Intl.PluralRules(lang).select(Number(vars?.n ?? 0));
    s = s[form] ?? s.other;
  }
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
}

/* ------------------------------------------------------------------------ */
/* Helpers                                                                  */
/* ------------------------------------------------------------------------ */

const DEFAULTS = {
  show_header: true,
  show_summary: true,
  show_details: false,
  show_job: true,
  show_last_job: true,
  show_power: true,
  show_maintenance: true,
  confirm_power_off: true,
  compact: false,
  low_level: 10,
  sort: 'none',
};

// Role key of an entity: its translation key (CUPS Print Server) or its
// `printer_role` attribute (sp211-printer-app over MQTT) → role in the card.
const ROLE_BY_KEY = {
  page_counter: 'pageCounter',
  misfeeds: 'misfeeds',
  print_test_page: 'testPage',
  print_maintenance_page: 'maintPage',
  printer_state: 'state',
  printer_problem: 'problem',
  queued_jobs: 'queued',
  current_job: 'job',
  current_job_id: 'jobId',
  current_job_state: 'jobState',
  pages_completed: 'pages',
  last_job: 'lastJob',
  last_job_time: 'lastTime',
  printer_online: 'online',
  power_control: 'power',
  auto_power_on: 'autoOn',
  auto_power_off: 'autoOff',
  power_off_delay: 'delay',
  power_countdown: 'countdown',
};
const TONE_RANK = { err: 4, warn: 3, off: 2, busy: 1, ok: 0 };
const INACTIVE = new Set(['unavailable', 'unknown', '', 'no_job']);

// printer-state-reasons meaning the device itself cannot be reached: CUPS
// keeps the queue "idle" while a USB printer is switched off.
const OFFLINE_REASONS = new Set(['offline', 'shutdown', 'timed-out', 'connecting-to-device']);
// Reasons that only repeat what the supply bars already show.
const SUPPLY_REASONS = new Set([
  'toner-low', 'toner-empty', 'marker-supply-low', 'marker-supply-empty',
  'marker-waste-almost-full', 'marker-waste-full', 'developer-low', 'opc-near-eol', 'opc-life-over',
]);
const SEVERITY_RANK = { error: 0, warning: 1, report: 2 };

// A service call is shown as "in progress" until the entity reaches the
// requested state, or this long at most.
const PENDING_TIMEOUT_MS = 8000;
// Taps on the confirmation button arriving sooner than this are ignored,
// so a double tap on the power button cannot confirm by accident.
const CONFIRM_GUARD_MS = 500;
const CONFIRM_TIMEOUT_MS = 4000;
// A page to print waits longer for its answer: the question is a whole row.
const PRINT_CONFIRM_MS = 10000;
// "Sent" stays under a test-page button this long after the press.
const SENT_MS = 10000;
// Delay changes are sent once the user stops tapping.
const DELAY_DEBOUNCE_MS = 700;
// Relative times refresh every minute; a running power-off countdown faster.
const TICK_MS = 60000;
const TICK_COUNTDOWN_MS = 15000;
// The − / + of the power-off delay move along this ladder (minutes): a few
// taps go from 5 min to 2 h, which 1-minute steps would not.
const DELAY_LADDER = [1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240];

// Ordered: first match wins (ink / toner bar colours).
const COLOR_RULES = [
  [/photo\s*black|matte\s*black|\b(pk|mk|pbk|mbk)\b/i, 'var(--cups-black)'],
  [/black|noir|schwarz|nero|negro|zwart|\b(k|bk)\b/i, 'var(--cups-black)'],
  [/light\s*cyan|cyan\s*clair|photo\s*cyan|\blc\b/i, '#7fd8f5'],
  [/cyan|\bc\b/i, '#00a3e0'],
  [/light\s*magenta|magenta\s*clair|photo\s*magenta|\blm\b/i, '#f59ad3'],
  [/magenta|\bm\b/i, '#d6007e'],
  [/yellow|jaune|gelb|giallo|amarillo|geel|\by\b/i, '#ffd200'],
  [/gr[ae]y|gris|grau/i, '#8a8a8a'],
  [/waste|r[ée]cup|usag|resttoner|abfall/i, '#8d6e63'],
];

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function safeColor(c) {
  if (typeof c !== 'string' || !c.trim()) return null;
  try {
    return window.CSS?.supports?.('color', c) ? c : null;
  } catch (_) {
    return null;
  }
}

/** A picture URL the card may show: a Home Assistant path, http(s) or an inline image. */
function safeImage(u) {
  if (typeof u !== 'string') return null;
  const v = u.trim();
  if (/^\/(?!\/)/.test(v)) return v; // /local/…, /api/image/…
  if (/^data:image\//i.test(v)) return v;
  return parseUrl(v) ? v : null;
}

function num(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function parseUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch (_) {
    return null;
  }
}

const isEntityId = (s) => typeof s === 'string' && /^[a-z_]+\.[a-z0-9_]+$/i.test(s);

function normPrinterConf(p) {
  if (typeof p === 'string') return isEntityId(p) ? { entity: p } : { device: p };
  return { ...p };
}

function normMarkerConf(m) {
  return typeof m === 'string' ? { entity: m } : { ...m };
}

/**
 * The role key of a registry entry: the translation key for the CUPS Print
 * Server integration, the `printer_role` attribute for MQTT entities (MQTT
 * discovery has no translation key). Other integrations: none.
 */
function roleKey(hass, e) {
  if (!e) return null;
  if (e.platform === PLATFORM || !e.platform) return e.translation_key || null;
  if (e.platform === MQTT) {
    const r = hass?.states?.[e.entity_id]?.attributes?.printer_role;
    return typeof r === 'string' ? r : null;
  }
  return null;
}

/** Device ids having a printer_state entity, with the source of each. */
function printerDevices(hass) {
  const out = [];
  const seen = new Set();
  for (const e of Object.values(hass?.entities || {})) {
    if (!e.device_id || seen.has(e.device_id)) continue;
    if ((e.platform === PLATFORM || e.platform === MQTT) && roleKey(hass, e) === 'printer_state') {
      seen.add(e.device_id);
      out.push({ device: e.device_id, entity: e.entity_id, source: e.platform === MQTT ? 'mqtt' : 'cups' });
    }
  }
  return out;
}

/** "Signature" of the roles of MQTT entities: they live in states, which can arrive after the registry. */
function mqttRoleSig(hass, ids) {
  let sig = '';
  for (const id of ids) sig += `${id}=${hass.states[id]?.attributes?.printer_role ?? ''};`;
  return sig;
}

/**
 * Seconds until the plug turns off: the CUPS integration gives seconds, the
 * printer application the time it will happen. null when no countdown runs.
 */
function countdownSeconds(stateObj, now = Date.now()) {
  const v = stateObj?.state;
  if (v === undefined || INACTIVE.has(v)) return null;
  const n = num(v);
  if (n !== null) return n > 0 ? n : null;
  const t = Date.parse(v);
  if (Number.isNaN(t)) return null;
  const s = (t - now) / 1000;
  return s > 0 ? s : null;
}

/** Next value on the delay ladder, kept within the number entity's range. */
function stepDelay(value, dir, min, max) {
  const lo = min ?? 1;
  const hi = max ?? 240;
  const ladder = DELAY_LADDER.filter((v) => v >= lo && v <= hi);
  if (!ladder.length) return Math.min(hi, Math.max(lo, value + dir));
  const next = dir > 0 ? ladder.find((v) => v > value) : [...ladder].reverse().find((v) => v < value);
  return next ?? (dir > 0 ? Math.min(hi, Math.max(value, ladder[ladder.length - 1])) : Math.max(lo, Math.min(value, ladder[0])));
}

/** A supply level sensor: named after the CUPS supply, recognised by its attributes. */
function isSupply(reg, stateObj) {
  if (reg?.translation_key === 'supply_level') return true;
  if (stateObj?.attributes?.printer_role === 'supply_level') return true;
  const a = stateObj?.attributes;
  return !!a && 'level_state' in a && 'low_level' in a && a.unit_of_measurement === '%';
}

/**
 * printer-state-reasons as [{ raw, base, severity }], most severe first.
 * RFC 8011: a keyword without -error/-warning/-report suffix is an error,
 * except a paused queue which is only a warning.
 */
function parseReasons(raw) {
  const list = Array.isArray(raw) ? raw : String(raw ?? '').split(/[,\s]+/);
  const byBase = new Map();
  for (const r0 of list) {
    const r = String(r0).trim().toLowerCase();
    if (!r || r === 'none') continue;
    const m = r.match(/^(.*?)-(error|warning|report)$/);
    const base = m ? m[1] : r;
    const severity = m ? m[2] : base === 'paused' || base === 'moving-to-paused' ? 'warning' : 'error';
    const prev = byBase.get(base);
    if (!prev || SEVERITY_RANK[severity] < SEVERITY_RANK[prev.severity]) byBase.set(base, { raw: r, base, severity });
  }
  return [...byBase.values()].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
}

/** CUPS marker colours: "#00FFFF", or several for a multi-colour cartridge ("#00FFFF#FF00FF#FFFF00"). */
function parseMarkerColors(value) {
  const colors = String(value ?? '').match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) || [];
  // Pure black would vanish on a dark theme, pure yellow on a light one:
  // nudge CUPS's primaries towards the text colour so every bar stays visible.
  return colors.map((c) => (/^#(000000|000)$/i.test(c) ? 'var(--cups-black)' : `color-mix(in srgb, ${c} 85%, var(--primary-text-color))`));
}

function normalizePrinterState(st) {
  if (!st) return 'missing';
  const s = String(st.state).toLowerCase();
  if (s === 'unavailable') return 'unavailable';
  if (s === 'idle') return 'idle';
  if (s === 'processing' || s === 'printing') return 'printing';
  if (s === 'stopped') return 'stopped';
  return 'unknown';
}

function guessColor(text) {
  const rule = COLOR_RULES.find(([re]) => re.test(text));
  return rule ? rule[1] : null;
}

const onOff = (s) => (s === 'on' || s === 'off' ? s : null);

/** "media-jam" → "Paper jam"; unknown keywords stay readable ("Input tray low"). */
function reasonLabel(hass, base) {
  const key = `reason.${base}`;
  if (key in TRANSLATIONS[getLang(hass)] || key in TRANSLATIONS.en) return tr(hass, key);
  const s = base.replace(/^cups-/, '').replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ------------------------------------------------------------------------ */
/* Card                                                                     */
/* ------------------------------------------------------------------------ */

class CupsCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = null;
    this._hass = null;
    this._printers = [];
    this._resolved = false;
    this._confirm = null; // power switch waiting for confirmation
    this._confirmAt = 0;
    this._pending = new Map(); // entity_id → requested state ('on' | 'off')
    this._open = new Set(); // power panels whose settings are expanded, "details:" panels
    this._sent = new Map(); // button entity_id → time it was pressed
    this._drafts = new Map(); // number entity_id → { value, timer } while the delay is being changed
    this._mqttIds = []; // MQTT entities of the registry (their role is a state attribute)
    this._ui = 0; // bumped on every local UI change, part of the render signature
    this._lastSig = null;
    this._badImages = new Set(); // picture URLs that failed to load: the icon is shown instead
    this.shadowRoot.addEventListener('click', (ev) => this._onClick(ev));
    // 'error' does not bubble: caught on the way down
    this.shadowRoot.addEventListener('error', (ev) => {
      const img = ev.target;
      if (img?.tagName !== 'IMG' || !img.classList.contains('device-img')) return;
      this._badImages.add(img.getAttribute('src'));
      const box = img.parentElement;
      img.remove();
      box?.querySelector('ha-icon')?.removeAttribute('hidden');
    }, true);
    this.shadowRoot.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && this._confirm !== null) {
        ev.preventDefault();
        this._clearConfirm();
        return;
      }
      const el = ev.target.closest?.('[data-action]');
      if ((ev.key === 'Enter' || ev.key === ' ') && el && el.tagName !== 'BUTTON' && el.tagName !== 'A') {
        ev.preventDefault();
        this._onClick(ev);
      }
    });
  }

  static getConfigElement() {
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('Invalid configuration');
    if (config.printers !== undefined && !Array.isArray(config.printers)) throw new Error('"printers" must be a list');
    for (const p of config.printers || []) {
      const c = normPrinterConf(p);
      if (!c.device && !c.entity) throw new Error('Each printer needs a "device" or an "entity"');
      if (c.markers !== undefined && !Array.isArray(c.markers)) throw new Error('"markers" must be a list');
    }
    this._config = { ...DEFAULTS, ...config };
    this._resolved = false;
    this._lastSig = null;
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._config) this._update();
  }

  connectedCallback() {
    this._scheduleTick();
  }

  disconnectedCallback() {
    clearTimeout(this._tick);
    this._tick = null;
    clearTimeout(this._confirmTimer);
    for (const d of this._drafts.values()) clearTimeout(d.timer);
    this._drafts.clear();
  }

  /** Refreshes relative times ("3 min ago") every minute, a running countdown every 15 s. */
  _scheduleTick() {
    clearTimeout(this._tick);
    if (!this.isConnected) return;
    this._tick = setTimeout(() => {
      this._refresh();
      this._scheduleTick();
    }, this._hasCountdown ? TICK_COUNTDOWN_MS : TICK_MS);
  }

  getCardSize() {
    const n = Math.max(1, this._printers.length);
    return (this._config?.show_header ? 1 : 0) + n * (this._config?.compact ? 1 : 3);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: 'auto' };
  }

  _refresh() {
    this._ui += 1;
    if (this._hass && this._config) this._update();
  }

  /* ---------------- entity resolution ---------------- */

  _deviceEntities(deviceId) {
    const reg = this._hass.entities || {};
    return Object.values(reg).filter((e) => e.device_id === deviceId && (!e.platform || e.platform === PLATFORM || e.platform === MQTT));
  }

  _resolve() {
    const hass = this._hass;
    // Re-resolve only when the registries or the config change (supply sensors
    // appear in the registry once CUPS reports them, often after a first job),
    // or when the role of an MQTT entity changes: it is a state attribute,
    // which can arrive after the registry entry.
    const registryChanged = this._entitiesRef !== hass.entities || this._devicesRef !== hass.devices;
    if (registryChanged) {
      this._mqttIds = Object.values(hass.entities || {}).filter((e) => e.platform === MQTT && e.device_id).map((e) => e.entity_id);
    }
    const roleSig = mqttRoleSig(hass, this._mqttIds);
    if (this._resolved && !registryChanged && roleSig === this._roleSig) return;
    this._resolved = true;
    this._entitiesRef = hass.entities;
    this._devicesRef = hass.devices;
    this._roleSig = roleSig;

    const reg = hass.entities || {};
    let confs;
    if (Array.isArray(this._config.printers) && this._config.printers.length) {
      confs = this._config.printers.map(normPrinterConf);
    } else {
      const exclude = new Set(this._config.exclude || []);
      confs = printerDevices(hass)
        .filter((p) => !exclude.has(p.device) && !exclude.has(p.entity))
        .map((p) => ({ device: p.device }));
    }

    this._printers = confs.map((conf) => {
      const deviceId = conf.device || reg[conf.entity]?.device_id || null;
      const ent = {};
      const supplies = [];
      let source = reg[conf.entity]?.platform === MQTT ? 'mqtt' : 'cups';
      if (deviceId) {
        for (const e of this._deviceEntities(deviceId)) {
          if (e.hidden) continue;
          const key = roleKey(hass, e);
          const role = key && Object.prototype.hasOwnProperty.call(ROLE_BY_KEY, key) ? ROLE_BY_KEY[key] : null;
          if (role) {
            if (!ent[role]) ent[role] = e.entity_id;
            if (role === 'state' && e.platform === MQTT) source = 'mqtt';
          } else if (e.entity_id.startsWith('sensor.') && isSupply(e, hass.states[e.entity_id])) {
            supplies.push(e.entity_id);
          }
        }
      }
      if (conf.entity && !ent.state) ent.state = conf.entity;
      const device = deviceId ? hass.devices?.[deviceId] : null;
      const url = parseUrl(device?.configuration_url);
      return {
        conf,
        deviceId,
        device,
        ent,
        supplies,
        source,
        key: deviceId || conf.entity,
        // The CUPS server address: printers of one server share one config
        // entry, hence one smart plug. A printer application over MQTT has
        // its own plug: it is a group of its own.
        server: source === 'mqtt' ? `mqtt:${deviceId || conf.entity}` : url ? url.host : null,
        host: url ? url.hostname : null,
        webUrl: url ? url.href : null,
      };
    });

    const name = (p) => this._printerName(p).toLowerCase();
    if (!this._config.printers?.length) this._printers.sort((a, b) => name(a).localeCompare(name(b)));
  }

  _printerName(p) {
    if (p.conf.name) return p.conf.name;
    if (p.device?.name_by_user) return p.device.name_by_user;
    // Without a CUPS description the device is named after the queue
    // ("Ricoh_SP211"): show it as words.
    if (p.device?.name) return /\s/.test(p.device.name) ? p.device.name : p.device.name.replace(/_+/g, ' ');
    const fn = this._hass.states[p.ent.state]?.attributes?.friendly_name;
    return fn || p.key || '?';
  }

  /* ---------------- view model ---------------- */

  _st(id) {
    return id ? this._hass.states[id] : undefined;
  }

  /** True while a service call on this entity has not been reflected yet. */
  _isPending(entityId) {
    const target = this._pending.get(entityId);
    if (target === undefined) return false;
    if (onOff(this._st(entityId)?.state) === target) {
      this._pending.delete(entityId);
      return false;
    }
    return true;
  }

  /**
   * One consumable bar, from a supply sensor of the integration (attributes
   * type, color, level_state, low_level, high_level) or any other % sensor.
   */
  _buildMarker(mconf, printerName) {
    const st = this._st(mconf.entity);
    const a = st?.attributes || {};
    let name = mconf.name || a.friendly_name || mconf.entity;
    // "Epson ET-2850 Black ink" → "Black ink"
    if (!mconf.name && printerName && name.toLowerCase().startsWith(`${printerName.toLowerCase()} `)) {
      name = name.slice(printerName.length + 1);
    }
    const type = String(a.type ?? a.marker_type ?? '');
    const isWaste = /^waste/i.test(type) || /waste|r[ée]cup/i.test(name);

    let level = st ? num(st.state) : null;
    if (level !== null && level < 0) level = null; // CUPS -1/-2/-3: unknown
    if (level !== null) level = Math.min(100, level);

    const pct = (v) => {
      const n = num(v);
      return n !== null && n > 0 && n < 100 ? n : null;
    };
    const low = num(mconf.low_level) ?? pct(a.low_level) ?? pct(a.marker_low_level) ?? this._config.low_level;
    const high = num(mconf.high_level) ?? pct(a.high_level) ?? pct(a.marker_high_level) ?? 100;

    let status;
    if (level === null) status = a.level_state === 'some_remaining' ? 'some' : 'unknown';
    else if (isWaste) status = level >= high ? 'full' : level >= high - 10 ? 'low' : 'ok';
    else status = level <= 0 ? 'empty' : level <= low ? 'low' : 'ok';

    let colors = [];
    const own = safeColor(mconf.color);
    if (own) colors = [own];
    if (!colors.length) colors = parseMarkerColors(a.color);
    if (!colors.length) {
      // Only ink and toner have a colour; a drum, a fuser or a waste box is a
      // part, drawn neutral so it is not mistaken for a cyan cartridge.
      const isColorant = !isWaste && (!type || /ink|toner/i.test(type));
      const guess = isColorant ? guessColor(`${name} ${type}`) : null;
      colors = [guess || (isColorant ? 'var(--primary-color)' : 'var(--cups-part)')];
    }
    // display order: black, cyan, magenta, yellow…, other parts, waste last
    const rule = COLOR_RULES.findIndex(([re]) => re.test(`${name} ${type}`));
    const order = isWaste ? 99 : rule === -1 ? (colors.length > 1 ? 50 : 60) : rule;
    return { entity: mconf.entity, name, level, status, colors, order, isWaste };
  }

  _buildPower(e) {
    const powerSt = this._st(e.power);
    const power = onOff(powerSt?.state); // null = no smart plug configured
    if (!power) return null;
    // The printer application always has its power switch; without the
    // blueprint that links it to a real plug it would switch nothing.
    if (powerSt.attributes?.linked === false) return null;
    const autoOn = onOff(this._st(e.autoOn)?.state);
    const autoOff = onOff(this._st(e.autoOff)?.state);
    const delaySt = this._st(e.delay);
    let draft = this._drafts.get(e.delay);
    if (draft?.sent && num(delaySt?.state) === draft.value) {
      this._drafts.delete(e.delay); // Home Assistant has it
      draft = undefined;
    }
    const delay = draft ? draft.value : num(delaySt?.state);
    const a = delaySt?.attributes || {};
    return {
      entity: e.power,
      on: power === 'on',
      autoOn: autoOn ? { entity: e.autoOn, on: autoOn === 'on' } : null,
      autoOff: autoOff ? { entity: e.autoOff, on: autoOff === 'on' } : null,
      delay: delay !== null ? { entity: e.delay, value: delay, min: num(a.min), max: num(a.max), draft: !!draft } : null,
      countdown: countdownSeconds(this._st(e.countdown)),
      countdownEntity: e.countdown,
    };
  }

  _buildPrinter(p) {
    const e = p.ent;
    const stateObj = this._st(e.state);
    let state = normalizePrinterState(stateObj);

    const onlineSt = this._st(e.online)?.state;
    const online = onlineSt === 'on' ? true : onlineSt === 'off' ? false : null;
    const pc = this._buildPower(e);
    const power = pc ? (pc.on ? 'on' : 'off') : null;

    const queued = num(this._st(e.queued)?.state) ?? num(stateObj?.attributes?.active_jobs) ?? 0;

    const jobStateRaw = this._st(e.jobState)?.state;
    const jobId = num(this._st(e.jobId)?.state) ?? 0;
    const hasJob = jobId > 0 || (jobStateRaw && !['idle', ...INACTIVE].includes(jobStateRaw));
    const job = hasJob
      ? {
          entity: e.job || e.jobState,
          name: this._st(e.job)?.state,
          state: jobStateRaw && !INACTIVE.has(jobStateRaw) ? jobStateRaw : 'unknown',
          pages: num(this._st(e.pages)?.state) ?? 0,
          id: jobId,
        }
      : null;

    const lastSt = this._st(e.lastJob);
    const lastName = lastSt?.state;
    const lastTime = this._st(e.lastTime)?.state;
    // A failed or canceled last job is worth saying: "it printed" is the default.
    const lastResult = String(lastSt?.attributes?.job_state ?? '');
    const last =
      lastName && !INACTIVE.has(lastName)
        ? {
            entity: e.lastJob,
            name: lastName,
            time: lastTime && !INACTIVE.has(lastTime) ? new Date(lastTime) : null,
            result: lastResult === 'aborted' || lastResult === 'canceled' ? lastResult : null,
          }
        : null;

    // --- why: printer-state-reasons from CUPS
    const attrs = stateObj?.attributes || {};
    const allReasons = parseReasons(attrs.state_reasons);
    const problemSt = this._st(e.problem);
    // The Problem sensor already leaves out informational reasons.
    const problems = problemSt && !INACTIVE.has(problemSt.state)
      ? parseReasons(problemSt.attributes?.reasons)
      : allReasons.filter((r) => r.severity !== 'report' && r.base !== 'connecting-to-device' && r.base !== 'cups-waiting-for-job-completed');
    const rejecting = attrs.accepting_jobs === false;
    const message = String(attrs.state_message ?? problemSt?.attributes?.state_message ?? '').trim();

    // --- display state: power and reachability override an "idle" CUPS queue
    const onlyPaused = problems.length > 0 && problems.every((r) => r.base === 'paused' || r.base === 'moving-to-paused');
    if (state === 'stopped' && onlyPaused) state = 'paused';
    if (state === 'idle' || state === 'printing') {
      // A USB printer cannot be probed: CUPS reasons are the only hint that it
      // is off. "connecting-to-device" is normal for a printer known reachable.
      const reasonOffline = allReasons.some((r) => OFFLINE_REASONS.has(r.base) && (r.base !== 'connecting-to-device' || online !== true));
      if (power === 'off' || online === false || reasonOffline) state = queued > 0 ? 'waiting' : power === 'off' ? 'off' : 'offline';
    }

    // --- consumables: the printer's supply sensors, or the configured list
    const manual = Array.isArray(p.conf.markers);
    const deviceName = p.device?.name_by_user || p.device?.name;
    const markers = (manual ? p.conf.markers.map(normMarkerConf).filter((m) => m.entity) : p.supplies.map((entity) => ({ entity })))
      .map((m) => this._buildMarker(m, deviceName));
    if (!manual) markers.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));

    // --- alerts, without repeating what the state or the bars already say
    const alerts = [];
    if (rejecting) alerts.push({ severity: 'error', label: tr(this._hass, 'alert.rejecting'), raw: 'printer-is-accepting-jobs: false' });
    for (const r of problems) {
      if (OFFLINE_REASONS.has(r.base) && (state === 'offline' || state === 'waiting' || state === 'off')) continue;
      if ((r.base === 'paused' || r.base === 'moving-to-paused') && state === 'paused') continue;
      if (SUPPLY_REASONS.has(r.base) && markers.length) continue;
      alerts.push({ severity: r.severity, label: reasonLabel(this._hass, r.base), raw: r.raw });
    }

    let tone;
    switch (state) {
      case 'missing':
      case 'stopped': tone = 'err'; break;
      case 'waiting':
      case 'paused': tone = 'warn'; break;
      case 'printing': tone = 'busy'; break;
      case 'idle': tone = 'ok'; break;
      default: tone = 'off';
    }
    // The state word keeps the colour of the state itself ("Ready" stays calm);
    // the LED and the summary also count low supplies and warnings.
    const stateTone = tone;
    if (tone !== 'off') {
      if (alerts.some((a) => a.severity === 'error') || markers.some((m) => m.status === 'empty' || m.status === 'full')) tone = 'err';
      else if (
        tone !== 'err' &&
        (alerts.some((a) => a.severity === 'warning') || markers.some((m) => m.status === 'low') ||
          (job && (job.state === 'processing_stopped' || job.state === 'pending_held')))
      ) tone = 'warn';
    }

    // The icon stays neutral: the coloured LED next to it carries the state.
    // A powered-off printer is dimmed as a whole: no second "off" icon.
    const icon = p.conf.icon || 'mdi:printer';
    const image = safeImage(p.conf.image);

    // --- on demand: counters, firmware, the printer's own test pages
    const count = (id) => {
      const v = num(this._st(id)?.state);
      return v !== null && v >= 0 ? { entity: id, value: v } : null;
    };
    const firmware = p.device?.sw_version ? String(p.device.sw_version).split(',')[0].trim() : '';
    const reachable = state === 'idle' || state === 'printing' || state === 'paused' || state === 'stopped';
    const action = (id, label) => {
      const st = this._st(id);
      if (!st || st.state === 'unavailable') return null;
      return { entity: id, label, disabled: !reachable || online === false };
    };
    const details = {
      counter: count(e.pageCounter),
      misfeeds: count(e.misfeeds),
      firmware: p.source === 'mqtt' ? firmware : '',
      actions: [action(e.testPage, 'action.test_page'), action(e.maintPage, 'action.maintenance_page')].filter(Boolean),
    };
    details.any = !!(details.counter || details.misfeeds || details.firmware || details.actions.length);

    return {
      ...p,
      name: this._printerName(p),
      model: p.device?.model && p.device.model !== 'CUPS Printer' ? p.device.model : '',
      state,
      tone,
      stateTone,
      icon,
      image: image && !this._badImages.has(image) ? image : null,
      online,
      queued,
      job,
      last,
      markers,
      alerts,
      // CUPS's own words, only when something needs attention
      message: (tone === 'err' || tone === 'warn') && message && !alerts.some((a) => a.label.toLowerCase() === message.toLowerCase()) ? message : '',
      problemEntity: e.problem || e.state,
      pc,
      busy: state === 'printing' || queued > 0,
      details,
    };
  }

  /** Printers grouped by CUPS server, in display order. */
  _groups(printers) {
    const groups = [];
    const byKey = new Map();
    for (const p of printers) {
      const key = p.server || `single:${p.key}`;
      let g = byKey.get(key);
      if (!g) {
        g = { key, host: p.host, printers: [] };
        byKey.set(key, g);
        groups.push(g);
      }
      g.printers.push(p);
    }
    for (const g of groups) {
      g.pc = g.printers.find((p) => p.pc)?.pc || null;
      g.shared = g.printers.length > 1 && !!g.pc;
      g.busy = g.printers.some((p) => p.busy);
    }
    return groups;
  }

  /* ---------------- render ---------------- */

  _update() {
    this._resolve();
    const ids = [];
    for (const p of this._printers) {
      ids.push(...Object.values(p.ent), ...p.supplies);
      for (const m of p.conf.markers || []) ids.push(normMarkerConf(m).entity);
    }
    const sig = ids.map((id) => this._hass.states[id]);
    sig.push(getLang(this._hass), this._ui, this._printers.length, this._hass.devices);
    if (this._lastSig && this._lastSig.length === sig.length && this._lastSig.every((v, i) => v === sig[i])) return;
    this._lastSig = sig;
    this._render();
  }

  _render() {
    const hass = this._hass;
    const c = this._config;
    const printers = this._printers.map((p) => this._buildPrinter(p));
    const hasCountdown = printers.some((p) => p.pc && p.pc.on && p.pc.countdown !== null);
    if (hasCountdown !== !!this._hasCountdown) {
      this._hasCountdown = hasCountdown;
      this._scheduleTick();
    }
    if (c.sort === 'name') printers.sort((a, b) => a.name.localeCompare(b.name));
    else if (c.sort === 'severity') printers.sort((a, b) => TONE_RANK[b.tone] - TONE_RANK[a.tone] || a.name.localeCompare(b.name));

    const groups = this._groups(printers);
    const showGroupNames = groups.length > 1;

    const header = c.show_header && c.title !== '' ? this._renderHeader(printers) : '';
    const body = printers.length
      ? groups.map((g) => this._renderGroup(g, showGroupNames)).join('')
      : `<div class="empty"><ha-icon icon="mdi:printer-search"></ha-icon><span>${esc(tr(hass, 'empty'))}</span></div>`;

    // Keep keyboard focus across re-renders (innerHTML replaces every node).
    const focused = this.shadowRoot.activeElement;
    const focusKey = this._focusNext || focused?.dataset?.focus;
    this._focusNext = null;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <ha-card class="${c.compact ? 'compact' : ''} ${printers.some((p) => p.image) ? 'with-images' : ''}">
        ${header}
        <div class="groups">${body}</div>
      </ha-card>`;

    if (focusKey) this.shadowRoot.querySelector(`[data-focus="${CSS.escape(focusKey)}"]`)?.focus();
  }

  _renderHeader(printers) {
    const hass = this._hass;
    const c = this._config;
    const title = c.title ?? tr(hass, 'title.default');
    let summary = '';
    // Only what the list does not show at a glance: how many need attention.
    // Printing and powered-off printers can be seen in the list itself.
    if (c.show_summary && printers.length) {
      const alerts = printers.filter((p) => p.tone === 'err' || p.tone === 'warn').length;
      summary = alerts
        ? `<div class="summary"><span class="alert">${esc(tr(hass, 'summary.alerts', { n: alerts }))}</span></div>`
        : `<div class="summary">${esc(tr(hass, 'summary.ok'))}</div>`;
    }
    return `<div class="header"><div class="title">${esc(title)}</div>${summary}</div>`;
  }

  _renderGroup(g, showName) {
    const hass = this._hass;
    const c = this._config;
    // A plug shared by the queues of one CUPS server sits on the server's line,
    // top right of what it powers, like a printer's own plug.
    const shared = g.shared && c.show_power;
    let head = '';
    if (showName || shared) {
      const label = tr(hass, 'power.shared', { n: g.printers.length });
      const pw = shared ? this._renderPower(g.pc, { key: g.key, label, busy: g.busy }) : null;
      head = `
        <div class="group-head">
          <div class="group-name">
            <div class="host"><ha-icon icon="mdi:server-network"></ha-icon><span>${esc(g.host || tr(hass, 'server.unknown'))}</span></div>
            ${pw ? `<div class="plug-label">${esc(label)}</div>` : ''}
          </div>
          ${pw ? pw.controls : ''}
        </div>
        ${pw && pw.panel ? `<div class="plug-panel">${pw.panel}</div>` : ''}`;
    }
    const printers = g.printers.map((p) => this._renderPrinter(p, !g.shared)).join('');
    return `<div class="group ${shared ? 'has-plug' : ''}">${head}<div class="printers">${printers}</div></div>`;
  }

  _relTime(date) {
    if (!date || Number.isNaN(date.getTime())) return '';
    const lang = getLang(this._hass);
    const diff = (date.getTime() - Date.now()) / 1000;
    const abs = Math.abs(diff);
    if (abs < 86400) {
      const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto', style: 'short' });
      if (abs < 60) return rtf.format(0, 'second');
      if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
      return rtf.format(Math.round(diff / 3600), 'hour');
    }
    // Older than a day: a day and a time are more useful than "yesterday".
    const opts = abs < 86400 * 6 ? { weekday: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
    return new Intl.DateTimeFormat(lang, opts).format(date);
  }

  _fullTime(date) {
    if (!date || Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(getLang(this._hass), { dateStyle: 'full', timeStyle: 'short' }).format(date);
  }

  _duration(sec) {
    const s = Math.max(0, Math.round(sec));
    if (s < 60) return this._unit(s, 'second');
    // a countdown reads "in 12 min" until its last minute: round up
    const m = Math.ceil(s / 60);
    if (m < 60) return this._unit(m, 'minute');
    return `${this._unit(Math.floor(m / 60), 'hour')} ${String(m % 60).padStart(2, '0')}`;
  }

  /** "15 min", "2 h": the language's own short unit. */
  _unit(n, unit) {
    try {
      return new Intl.NumberFormat(getLang(this._hass), { style: 'unit', unit, unitDisplay: 'short' }).format(n);
    } catch (_) {
      return `${n} ${{ second: 's', minute: 'min', hour: 'h' }[unit]}`;
    }
  }

  /** A delay in minutes, as "45 min" or "1 h 30". */
  _minutes(n) {
    if (n < 60) return this._unit(n, 'minute');
    const h = Math.floor(n / 60);
    return n % 60 ? `${this._unit(h, 'hour')} ${String(n % 60).padStart(2, '0')}` : this._unit(h, 'hour');
  }

  _count(n) {
    return new Intl.NumberFormat(getLang(this._hass)).format(n);
  }

  /**
   * Plug control, top right of what it powers.
   * - The round button carries the plug's state by itself: outlined when off,
   *   green when on, blue while its printers print.
   * - Its ring counts down to the automatic power-off (orange in the last
   *   minute), turns while printing, pulses orange when jobs wait for a plug
   *   that will not switch itself on: the one case asking for a tap.
   * - The chip next to it gives the figure ("11 min", "Auto") and opens the
   *   settings, which are settings, not something to watch.
   * Returns the controls (for the head line) and the panel shown under it.
   */
  _renderPower(pc, scope) {
    const hass = this._hass;
    const pending = this._isPending(pc.entity);
    const confirming = this._confirm === pc.entity;
    const busy = !!scope.busy;
    const counting = pc.on && pc.countdown !== null;
    const soon = counting && pc.countdown <= 60;
    const waiting = !pc.on && busy && !pc.autoOn?.on;

    // What the plug will do next, in one sentence: the button's and the chip's label.
    let detail = '';
    if (counting) detail = tr(hass, 'power.countdown', { t: this._duration(pc.countdown) });
    else if (pc.on && pc.autoOff?.on && busy) detail = tr(hass, 'power.busy');
    else if (pc.on && pc.autoOff?.on && pc.delay) detail = tr(hass, 'power.auto_off_after', { t: this._minutes(pc.delay.value) });
    else if (pc.on && pc.autoOff && !pc.autoOff.on) detail = tr(hass, 'power.stays_on');
    else if (!pc.on && pc.autoOn?.on) detail = tr(hass, 'power.auto_on_next');
    else if (!pc.on && pc.autoOn && !pc.autoOn.on) detail = tr(hass, 'power.manual_on');

    let chip = null;
    if (counting) chip = { icon: 'mdi:timer-outline', text: this._duration(pc.countdown), cls: soon ? 'warn' : 'strong' };
    else if (pc.on && pc.autoOff?.on && pc.delay) chip = { icon: 'mdi:timer-outline', text: this._minutes(pc.delay.value), cls: '' };
    else if (pc.on && pc.autoOff && !pc.autoOff.on) chip = { icon: 'mdi:timer-off-outline', text: tr(hass, 'power.chip_manual'), cls: '' };
    else if (!pc.on && pc.autoOn?.on) chip = { icon: 'mdi:flash-auto', text: tr(hass, 'power.chip_auto'), cls: 'strong' };
    else if (!pc.on && pc.autoOn) chip = { icon: 'mdi:flash-off', text: tr(hass, 'power.chip_manual'), cls: waiting ? 'warn' : '' };
    const hasSettings = !!(pc.autoOn || pc.autoOff || pc.delay);
    if (!chip && hasSettings) chip = { icon: 'mdi:tune-variant', text: '', cls: '' };

    const open = hasSettings && this._open.has(scope.key);
    let chipHtml = '';
    if (chip) {
      const inner = `<ha-icon icon="${chip.icon}"></ha-icon>${chip.text ? `<span>${esc(chip.text)}</span>` : ''}`;
      chipHtml = hasSettings
        ? `<button class="chip ${chip.cls}" data-action="settings" data-key="${esc(scope.key)}" data-focus="settings:${esc(scope.key)}"
             aria-expanded="${open}" title="${esc(tr(hass, 'power.settings'))}"
             aria-label="${esc([tr(hass, 'power.settings'), detail].filter(Boolean).join(' — '))}">${inner}<ha-icon class="chev" icon="mdi:chevron-${open ? 'up' : 'down'}"></ha-icon></button>`
        : `<span class="chip ${chip.cls}" title="${esc(detail)}">${inner}</span>`;
    }

    // The ring: a 20 px radius circle, its dash is the part still to come.
    const C = 125.66;
    let ring = '';
    let part = 0;
    let period = 0;
    if (pending) [ring, part, period] = [this._pending.get(pc.entity) === 'on' ? 'spin to-on' : 'spin', 0.25, 900];
    else if (pc.on && busy) [ring, part, period] = ['busy spin-slow', 0.3, 3200];
    else if (counting && pc.delay?.value) [ring, part] = [soon ? 'count soon' : 'count', Math.min(1, pc.countdown / (pc.delay.value * 60))];
    else if (waiting) [ring, part, period] = ['waiting pulse', 1, 1600];
    // The card is redrawn often: start each animation where the clock says,
    // so a turning ring does not jump back at every redraw.
    const phase = period ? ` style="animation-delay:-${(Date.now() % period) / 1000}s"` : '';
    const ringSvg = ring
      ? `<svg class="ring ${ring}" viewBox="0 0 44 44" aria-hidden="true"${phase}>
           <circle class="track" cx="22" cy="22" r="20"></circle>
           <circle class="arc" cx="22" cy="22" r="20" stroke-dasharray="${(part * C).toFixed(2)} ${C}" transform="rotate(-90 22 22)"></circle>
         </svg>`
      : '';

    const action = tr(hass, pc.on ? 'power.off' : 'power.on');
    const title = [action, detail].filter(Boolean).join(' — ');
    const controls = `
      <div class="pwr">
        ${chipHtml}
        <button class="power ${pc.on ? 'is-on' : ''} ${pc.on && busy ? 'is-busy' : ''} ${pending ? 'is-pending' : ''}"
          data-action="power" data-entity="${esc(pc.entity)}" data-on="${pc.on ? 1 : 0}" data-busy="${busy ? 1 : 0}"
          data-focus="power:${esc(pc.entity)}" aria-busy="${pending}" title="${esc(title)}" aria-label="${esc(`${scope.label} : ${title}`)}">
          ${ringSvg}<span class="disc"><ha-icon icon="mdi:power"></ha-icon></span>
        </button>
      </div>`;

    let panel = '';
    if (confirming) {
      // A whole row asks, with two plain answers under the finger.
      const q = tr(hass, 'power.ask');
      panel += `
        <div class="ask-row danger" role="group" aria-label="${esc(q)}">
          <div class="ask-text">${esc(q)}</div>
          <div class="ask-btns">
            <button class="action-btn confirm danger" data-action="power-confirm" data-entity="${esc(pc.entity)}" data-focus="power-confirm:${esc(pc.entity)}">
              <ha-icon icon="mdi:power"></ha-icon><span>${esc(tr(hass, 'power.cut'))}</span></button>
            <button class="action-btn" data-action="power-cancel" data-entity="${esc(pc.entity)}" data-focus="power-cancel:${esc(pc.entity)}">
              <span>${esc(tr(hass, 'action.cancel'))}</span></button>
          </div>
        </div>`;
    }
    if (open) {
      const label = (key) => `<span class="setting-label">${esc(tr(hass, key))}<small>${esc(tr(hass, `${key}_hint`))}</small></span>`;
      const switchEl = (t, aria, whole) => {
        const busySw = this._isPending(t.entity);
        const attrs = `role="switch" aria-checked="${t.on}" data-action="switch" data-entity="${esc(t.entity)}" data-on="${t.on ? 1 : 0}" data-focus="switch:${esc(t.entity)}"`;
        return whole
          ? `<button class="setting ${busySw ? 'is-pending' : ''}" ${attrs}>${aria}<span class="switch ${t.on ? 'is-on' : ''}"><span></span></span></button>`
          : `<button class="switch-btn ${busySw ? 'is-pending' : ''}" ${attrs} aria-label="${esc(aria)}"><span class="switch ${t.on ? 'is-on' : ''}"><span></span></span></button>`;
      };
      let rows = '';
      if (pc.autoOn) rows += switchEl(pc.autoOn, label('settings.auto_on'), true);
      if (pc.delay) {
        // The delay is changed in place: − / + along a ladder of useful values,
        // sent once the taps stop (a dialog and a slider for one number is a lot).
        const d = pc.delay;
        const less = stepDelay(d.value, -1, d.min, d.max);
        const more = stepDelay(d.value, 1, d.min, d.max);
        const id = esc(d.entity);
        const labelId = `delay-label-${id.replace(/[^a-z0-9_-]/gi, '_')}`;
        const off = pc.autoOff && !pc.autoOff.on;
        rows += `
          <div class="setting delay" role="group" aria-labelledby="${labelId}">
            <span id="${labelId}" class="setting-label">${esc(tr(hass, pc.autoOff ? 'settings.auto_off' : 'settings.delay'))}${
              pc.autoOff ? `<small>${esc(tr(hass, 'settings.auto_off_hint'))}</small>` : ''
            }</span>
            <span class="stepper ${off ? 'is-off' : ''}">
              <button class="step" data-action="delay" data-entity="${id}" data-value="${less}" data-focus="delay-less:${id}"
                ${less === d.value ? 'disabled' : ''} aria-label="${esc(tr(hass, 'delay.less'))}" title="${esc(tr(hass, 'delay.less'))}">
                <ha-icon icon="mdi:minus"></ha-icon></button>
              <span class="step-value ${d.draft ? 'is-draft' : ''}" aria-live="polite">${esc(this._minutes(d.value))}</span>
              <button class="step" data-action="delay" data-entity="${id}" data-value="${more}" data-focus="delay-more:${id}"
                ${more === d.value ? 'disabled' : ''} aria-label="${esc(tr(hass, 'delay.more'))}" title="${esc(tr(hass, 'delay.more'))}">
                <ha-icon icon="mdi:plus"></ha-icon></button>
            </span>
            ${pc.autoOff ? switchEl(pc.autoOff, tr(hass, 'settings.auto_off'), false) : ''}
          </div>`;
      } else if (pc.autoOff) {
        rows += switchEl(pc.autoOff, label('settings.auto_off'), true);
      }
      panel += `<div class="settings">${rows}</div>`;
    }
    return { controls, panel };
  }
  /** The current job drawn as a sheet of paper; queued jobs pile up behind it. */
  _renderSheet(p) {
    const behind = Math.min(2, Math.max(0, p.queued - 1));
    const lines = '<i></i><i></i><i></i><i></i><i></i>';
    return `<div class="sheet stack-${behind} job-${esc(p.job.state)}" aria-hidden="true"><div class="paper">${lines}</div></div>`;
  }

  _renderPrinter(p, ownPower) {
    const hass = this._hass;
    const c = this._config;
    const stateLabel = tr(hass, `state.${p.state}`);
    const stateEntity = esc(p.ent.state || '');

    let body = '';
    if (p.state === 'missing') {
      body += `<div class="row err"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><span class="text">${esc(tr(hass, 'missing', { id: p.key }))}</span></div>`;
    }
    // "Unavailable" alone does not say what to do: name the part that is silent.
    if (p.state === 'unavailable' && !c.compact) {
      body += `<div class="row hint"><ha-icon icon="mdi:lan-disconnect"></ha-icon><span class="text wrap">${esc(tr(hass, p.source === 'mqtt' ? 'hint.unavailable_mqtt' : 'hint.unavailable'))}</span></div>`;
    }

    // --- what is wrong, in plain words (CUPS printer-state-reasons). The
    // first problem joins the state under the name; any other gets a row.
    const lead = p.alerts.find((a) => a.severity === 'error' || a.severity === 'warning');
    for (const a of p.alerts) {
      if (a === lead) continue;
      const icon = a.severity === 'error' ? 'mdi:alert-circle' : a.severity === 'warning' ? 'mdi:alert' : 'mdi:information-outline';
      body += `<div class="row alert sev-${a.severity}" data-action="more-info" data-entity="${esc(p.problemEntity)}"
          data-focus="alert:${esc(p.key)}:${esc(a.raw)}" role="button" tabindex="0" title="${esc(a.raw)}">
          <ha-icon icon="${icon}"></ha-icon><span class="text">${esc(a.label)}</span></div>`;
    }
    // --- a stopped queue, or one holding new documents, can only be fixed
    // in CUPS (or the printer application's web page): give the way there,
    // on the line of CUPS's own words when there are some
    const heldBack = p.alerts.some((a) => String(a.raw).startsWith('hold-new-jobs'));
    const showLink = (p.state === 'stopped' || p.state === 'waiting' || heldBack) && p.webUrl && !c.compact;
    const linkText = esc(tr(hass, p.source === 'mqtt' ? 'web.open' : 'cups.open'));
    if (p.message && !c.compact) {
      body += `<div class="row message"><span class="text" title="${esc(p.message)}">« ${esc(p.message)} »</span>${
        showLink ? `<a class="inline-link" href="${esc(p.webUrl)}" target="_blank" rel="noopener noreferrer"><ha-icon icon="mdi:open-in-new"></ha-icon><span>${linkText}</span></a>` : ''
      }</div>`;
    }

    // --- current job: a sheet of paper, the stack behind it is the queue
    if (c.show_job && p.job) {
      const name = p.job.name && !INACTIVE.has(p.job.name) ? p.job.name : `#${p.job.id}`;
      const meta = [tr(hass, `job.${p.job.state}`)];
      if (p.job.pages > 0) meta.push(tr(hass, 'job.pages', { n: p.job.pages }));
      if (p.queued > 1) meta.push(tr(hass, 'queue.more', { n: p.queued - 1 }));
      body += `
        <div class="job" data-action="more-info" data-entity="${esc(p.job.entity)}" data-focus="job:${esc(p.key)}" role="button" tabindex="0">
          ${this._renderSheet(p)}
          <div class="job-text">
            <div class="job-name">${esc(name)}</div>
            <div class="job-meta">${esc(meta.join(', '))}</div>
          </div>
        </div>`;
    }

    if (showLink && !(p.message && !c.compact)) {
      body += `<a class="row link" href="${esc(p.webUrl)}" target="_blank" rel="noopener noreferrer">
          <ha-icon icon="mdi:open-in-new"></ha-icon><span class="text">${linkText}</span></a>`;
    }

    // --- last job, only when nothing is printing
    if (c.show_last_job && p.last && !p.job && !c.compact) {
      const when = this._relTime(p.last.time);
      const result = p.last.result ? tr(hass, `last.${p.last.result}`) : '';
      const label = [tr(hass, 'last'), result, this._fullTime(p.last.time)].filter(Boolean).join(', ');
      body += `
        <div class="row last ${result ? 'failed' : ''}" data-action="more-info" data-entity="${esc(p.last.entity)}" data-focus="last:${esc(p.key)}" role="button" tabindex="0"
             title="${esc(label)}" aria-label="${esc(`${label} : ${p.last.name}`)}">
          <ha-icon icon="${result ? 'mdi:file-alert-outline' : 'mdi:history'}"></ha-icon>
          <span class="text">${esc(p.last.name)}</span>
          ${result || when ? `<span class="when">${result ? `<span class="result">${esc(result)}</span>` : ''}${result && when ? ', ' : ''}${esc(when)}</span>` : ''}
        </div>`;
    }

    // --- plug of a printer that has its CUPS server to itself: top right
    const pw = ownPower && p.pc && c.show_power ? this._renderPower(p.pc, { key: p.key, label: tr(hass, 'power.single'), busy: p.busy }) : null;

    // --- optional consumables
    if (p.markers.length) {
      const pct = new Intl.NumberFormat(getLang(hass), { style: 'percent', maximumFractionDigits: 0 });
      body += `<div class="markers">${p.markers
        .map((m) => {
          const val = m.level !== null ? pct.format(m.level / 100) : m.status === 'some' ? tr(hass, 'marker.some') : '—';
          const title = `${m.name} : ${m.level === null && m.status !== 'some' ? tr(hass, 'marker.unknown') : val}`;
          const width = m.level === null ? 100 : Math.max(m.level, m.level > 0 ? 2 : 0);
          // a multi-colour cartridge is drawn with one band per colour
          const n = m.colors.length;
          const stop = (i) => `${Math.round((i * 10000) / n) / 100}%`;
          const bg = n > 1
            ? `linear-gradient(90deg, ${m.colors.map((col, i) => `${col} ${stop(i)} ${stop(i + 1)}`).join(', ')})`
            : m.colors[0];
          return `<div class="marker st-${m.status}" data-action="more-info" data-entity="${esc(m.entity)}" data-focus="marker:${esc(m.entity)}" role="button" tabindex="0" title="${esc(title)}">
              <div class="marker-head"><span class="marker-name">${esc(m.name)}</span><span class="marker-val">${esc(val)}</span></div>
              <div class="bar"><div class="fill" style="width:${width}%;--mc:${esc(bg)}"></div></div>
            </div>`;
        })
        .join('')}</div>`;
    }

    // --- on demand: counters, firmware and test pages. Needed now and then,
    // never at a glance, and the buttons print paper: kept behind a small
    // button on the printer's line, the panel opening right under it.
    const det = c.show_maintenance && p.details.any && !c.compact ? this._renderDetails(p) : null;

    // The model line is only worth showing when it says more than the name.
    const squash = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
    const redundant = squash(p.model).includes(squash(p.name)) || squash(p.name).includes(squash(p.model));
    const model = c.show_details && p.model && !redundant && !c.compact ? `<div class="model">${esc(p.model)}</div>` : '';

    // The state, and the first problem, under the name: the right side of the
    // line belongs to the plug.
    const sub = [stateLabel, lead?.label].filter(Boolean).join(' · ');
    const subTone = lead ? (lead.severity === 'error' ? 'err' : 'warn') : p.stateTone;
    return `
      <section class="printer tone-${p.tone} state-${p.state}">
        <div class="head">
          <div class="head-main" data-action="more-info" data-entity="${stateEntity}" data-focus="printer:${esc(p.key)}" role="button" tabindex="0"
               aria-label="${esc(`${p.name} : ${sub}`)}">
            <div class="device ${p.image ? 'has-img' : ''}">${
              p.image ? `<img class="device-img" src="${esc(p.image)}" alt="" draggable="false">` : ''
            }<ha-icon icon="${esc(p.icon)}" ${p.image ? 'hidden' : ''}></ha-icon><span class="led"></span></div>
            <div class="title-block">
              <div class="name">${esc(p.name)}</div>
              <div class="sub tone-${subTone}">${esc(sub)}</div>
              ${model}
            </div>
          </div>
          ${det || pw ? `<div class="head-side">${det ? det.button : ''}${pw ? pw.controls : ''}</div>` : ''}
        </div>
        ${pw && pw.panel ? `<div class="plug-panel">${pw.panel}</div>` : ''}
        ${det && det.panel ? `<div class="details-panel">${det.panel}</div>` : ''}
        ${body ? `<div class="body">${body}</div>` : ''}
      </section>`;
  }

  _renderDetails(p) {
    const hass = this._hass;
    const d = p.details;
    const key = `details:${p.key}`;
    const open = this._open.has(key);
    const panelId = `details-${String(p.key).replace(/[^a-z0-9_-]/gi, '_')}`;
    const label = tr(hass, 'details.show');
    const button = `
      <button class="icon-btn" data-action="toggle" data-key="${esc(key)}" data-focus="${esc(key)}"
        aria-expanded="${open}" ${open ? `aria-controls="${panelId}"` : ''} title="${esc(label)}" aria-label="${esc(label)}">
        <ha-icon icon="mdi:information-outline"></ha-icon></button>`;
    if (!open) return { button, panel: '' };

    const facts = [];
    const fact = (label, value, entity) =>
      facts.push(`<div class="fact" ${entity ? `data-action="more-info" data-entity="${esc(entity)}" role="button" tabindex="0" data-focus="fact:${esc(entity)}"` : ''}>
          <span class="fact-label">${esc(label)}</span><span class="fact-value">${esc(value)}</span></div>`);
    if (d.counter) fact(tr(hass, 'details.counter'), this._count(d.counter.value), d.counter.entity);
    if (d.misfeeds) fact(tr(hass, 'details.misfeeds'), this._count(d.misfeeds.value), d.misfeeds.entity);
    if (d.firmware) fact(tr(hass, 'details.firmware'), d.firmware, null);

    const actions = d.actions
      .map((a) => {
        const sentAt = this._sent.get(a.entity);
        const sent = sentAt && Date.now() - sentAt < SENT_MS;
        const confirming = this._confirm === a.entity;
        const label = tr(hass, a.label);
        if (confirming) {
          // A whole row asks, with two plain answers: a label that changes
          // for a few seconds on the button itself is easy to miss.
          const question = tr(hass, 'action.ask', { action: label });
          return `
          <div class="action asking" role="group" aria-label="${esc(question)}">
            <div class="ask-text">${esc(question)}</div>
            <div class="ask-btns">
              <button class="action-btn confirm" data-action="press-confirm" data-entity="${esc(a.entity)}"
                data-focus="press-confirm:${esc(a.entity)}"><ha-icon icon="mdi:printer-check"></ha-icon><span>${esc(tr(hass, 'action.print'))}</span></button>
              <button class="action-btn" data-action="press-cancel" data-entity="${esc(a.entity)}" data-focus="press-cancel:${esc(a.entity)}"><span>${esc(tr(hass, 'action.cancel'))}</span></button>
            </div>
          </div>`;
        }
        const note = sent ? tr(hass, 'action.sent') : a.disabled ? tr(hass, 'action.unreachable') : '';
        const noteId = `note-${panelId}-${a.entity.replace(/\W/g, '_')}`;
        return `
          <div class="action">
            <button class="action-btn" data-action="press" data-entity="${esc(a.entity)}"
              data-focus="press:${esc(a.entity)}" ${a.disabled || sent ? 'disabled' : ''} ${note ? `aria-describedby="${esc(noteId)}"` : ''}>
              <ha-icon icon="mdi:printer-outline"></ha-icon><span>${esc(label)}</span></button>
            ${note ? `<div class="action-note ${sent ? 'sent' : ''}" id="${esc(noteId)}" role="status">${esc(note)}</div>` : ''}
          </div>`;
      })
      .join('');

    const web = p.source === 'mqtt' && p.webUrl
      ? `<a class="row link" href="${esc(p.webUrl)}" target="_blank" rel="noopener noreferrer">
           <ha-icon icon="mdi:open-in-new"></ha-icon><span class="text">${esc(tr(hass, 'details.web'))}</span></a>`
      : '';

    const panel = `<div class="details" id="${panelId}" role="group" aria-label="${esc(label)}">
        <div class="details-title">${esc(label)}</div>
        ${facts.length ? `<div class="facts">${facts.join('')}</div>` : ''}
        ${actions ? `<div class="actions">${actions}</div>` : ''}
        ${web}
      </div>`;
    return { button, panel };
  }

  /* ---------------- interactions ---------------- */

  _moreInfo(entityId) {
    if (!entityId) return;
    const ev = new Event('hass-more-info', { bubbles: true, composed: true });
    ev.detail = { entityId };
    this.dispatchEvent(ev);
  }

  _callSwitch(entity, turnOn) {
    this._pending.set(entity, turnOn ? 'on' : 'off');
    setTimeout(() => {
      if (this._pending.get(entity) !== undefined) {
        this._pending.delete(entity);
        this._refresh();
      }
    }, PENDING_TIMEOUT_MS);
    this._hass.callService('switch', turnOn ? 'turn_on' : 'turn_off', { entity_id: entity });
    this._refresh();
  }

  _onClick(ev) {
    const el = ev.target.closest?.('[data-action]');
    if (!el) return;
    ev.stopPropagation();
    const entity = el.dataset.entity;
    switch (el.dataset.action) {
      case 'more-info':
        this._moreInfo(entity);
        break;
      case 'settings':
      case 'toggle': {
        const key = el.dataset.key;
        if (this._open.has(key)) this._open.delete(key);
        else this._open.add(key);
        this._refresh();
        break;
      }
      case 'delay':
        this._setDelay(entity, Number(el.dataset.value));
        break;
      case 'press':
        // A press prints paper: ask first, with the answer under the finger.
        this._focusNext = `press-confirm:${entity}`;
        this._askConfirm(entity, PRINT_CONFIRM_MS);
        break;
      case 'press-cancel':
        this._focusNext = `press:${entity || this._confirm}`;
        this._clearConfirm();
        break;
      case 'press-confirm': {
        if (this._confirm !== entity) return;
        if (Date.now() - this._confirmAt < CONFIRM_GUARD_MS) return; // double tap
        this._focusNext = `press:${entity}`;
        this._clearConfirm();
        this._sent.set(entity, Date.now());
        this._hass.callService('button', 'press', { entity_id: entity });
        setTimeout(() => {
          this._sent.delete(entity);
          this._refresh();
        }, SENT_MS);
        this._refresh();
        break;
      }
      case 'switch':
        // Explicit on/off (never "toggle"): a second tap before Home Assistant
        // answers must not silently undo the first one.
        if (this._pending.has(entity)) return;
        this._callSwitch(entity, el.dataset.on !== '1');
        break;
      case 'power': {
        if (this._pending.has(entity)) return;
        const on = el.dataset.on === '1';
        if (on && el.dataset.busy === '1' && this._config.confirm_power_off) {
          if (this._confirm !== entity) {
            // the question comes as a row under the button, its answer focused
            this._focusNext = `power-cancel:${entity}`;
            this._askConfirm(entity, PRINT_CONFIRM_MS);
            return;
          }
          if (Date.now() - this._confirmAt < CONFIRM_GUARD_MS) return; // double tap
        }
        this._clearConfirm();
        this._callSwitch(entity, !on);
        break;
      }
      case 'power-confirm':
        if (this._confirm !== entity || this._pending.has(entity)) return;
        if (Date.now() - this._confirmAt < CONFIRM_GUARD_MS) return; // double tap
        this._focusNext = `power:${entity}`;
        this._clearConfirm();
        this._callSwitch(entity, false);
        break;
      case 'power-cancel':
        this._focusNext = `power:${entity}`;
        this._clearConfirm();
        break;
      default:
    }
  }

  /** Shows the new delay at once and sends it when the taps stop. */
  _setDelay(entity, value) {
    if (!entity || !Number.isFinite(value)) return;
    const prev = this._drafts.get(entity);
    if (prev) clearTimeout(prev.timer);
    const timer = setTimeout(() => {
      const d = this._drafts.get(entity);
      if (d) d.sent = true;
      this._hass.callService('number', 'set_value', { entity_id: entity, value });
      // keep showing the draft until Home Assistant reports it, at most a few seconds
      setTimeout(() => {
        const d = this._drafts.get(entity);
        if (d && d.timer === timer) {
          this._drafts.delete(entity);
          this._refresh();
        }
      }, PENDING_TIMEOUT_MS);
    }, DELAY_DEBOUNCE_MS);
    this._drafts.set(entity, { value, timer });
    this._refresh();
  }

  _askConfirm(entity, ms = CONFIRM_TIMEOUT_MS) {
    this._confirm = entity;
    this._confirmAt = Date.now();
    clearTimeout(this._confirmTimer);
    this._confirmTimer = setTimeout(() => this._clearConfirm(), ms);
    this._refresh();
  }

  _clearConfirm() {
    if (this._confirm === null) return;
    this._confirm = null;
    clearTimeout(this._confirmTimer);
    this._refresh();
  }
}

const STYLES = `
  :host {
    --cups-ok: var(--success-color, #43a047);
    --cups-busy: var(--info-color, #039be5);
    --cups-warn: var(--warning-color, #ffa600);
    --cups-err: var(--error-color, #db4437);
    --cups-off: var(--disabled-text-color, #9e9e9e);
    --cups-paper: var(--ha-card-background, var(--card-background-color, #fff));
    --cups-edge: color-mix(in srgb, var(--primary-text-color, #212121) 32%, transparent);
    --cups-ink: color-mix(in srgb, var(--primary-text-color, #212121) 45%, transparent);
    --cups-hover: color-mix(in srgb, var(--primary-text-color, #212121) 6%, transparent);
    /* near-black in light themes, mid-grey in dark ones so the bar stays visible */
    --cups-black: color-mix(in srgb, var(--primary-text-color, #212121) 55%, #000);
    --cups-part: color-mix(in srgb, var(--secondary-text-color, #727272) 70%, transparent);
  }
  ha-card { padding: 18px 18px 14px; }
  .tone-ok { --c: var(--cups-ok); }
  .tone-busy { --c: var(--cups-busy); }
  .tone-warn { --c: var(--cups-warn); }
  .tone-err { --c: var(--cups-err); }
  .tone-off { --c: var(--cups-off); }
  /* Status colours are vivid for marks (LED, sheet) but too light for text:
     text uses them mixed with the text colour (≥ 4.5:1 on HA default themes). */
  .printer { --t: color-mix(in srgb, var(--c) 55%, var(--primary-text-color)); }

  [data-action] { cursor: pointer; }
  [role="button"], [role="switch"], button, a { outline: none; -webkit-tap-highlight-color: transparent; }
  [role="button"]:focus-visible, [role="switch"]:focus-visible, button:focus-visible, a:focus-visible {
    box-shadow: 0 0 0 2px var(--primary-color);
  }
  button { font: inherit; color: inherit; border: none; background: none; padding: 0; margin: 0; text-align: left; }
  a { color: inherit; text-decoration: none; }

  /* ---- header */
  .header { display: flex; align-items: baseline; justify-content: space-between; gap: 4px 12px; flex-wrap: wrap; margin-bottom: 4px; }
  .title {
    font-size: var(--ha-card-header-font-size, 20px); font-weight: 500; line-height: 1.25; letter-spacing: -0.01em;
    color: var(--ha-card-header-color, var(--primary-text-color));
  }
  .summary { font-size: 14px; color: var(--secondary-text-color); }
  .summary .alert { color: color-mix(in srgb, var(--cups-err) 55%, var(--primary-text-color)); font-weight: 500; }

  /* ---- groups (one per CUPS server) */
  .group + .group { margin-top: 18px; }
  .group-head { display: flex; align-items: center; gap: 8px; min-height: 32px; padding: 8px 0 0; }
  .group.has-plug > .group-head { min-height: 48px; }
  .group-name { flex: 1; min-width: 0; font-size: 13px; color: var(--secondary-text-color); }
  .group-name .host { display: flex; align-items: center; gap: 6px; }
  .group-name ha-icon { --mdc-icon-size: 16px; opacity: 0.8; }
  .group-name .plug-label { margin-left: 22px; font-size: 14px; font-weight: 500; line-height: 1.35; color: var(--primary-text-color); }
  .group > .plug-panel { margin: 0 0 6px 22px; }

  /* ---- printer */
  .printer { padding: 12px 0; }
  .printer + .printer { border-top: 1px solid var(--divider-color); }
  .group:last-child .printer:last-child { padding-bottom: 2px; }
  /* no header and no server line above: the card padding is enough */
  ha-card > .groups:first-child > .group:first-child > .printers:first-child > .printer:first-child { padding-top: 0; }

  .head { display: flex; align-items: center; gap: 8px; min-height: 44px; }
  .head-main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; min-height: 44px; margin: 0 -6px; padding: 0 6px; border-radius: 10px; }
  /* powered off: the whole printer steps back; jobs waiting for it do not */
  .state-off .head-main, .state-off .body, .state-offline .head-main, .state-offline .body { opacity: 0.55; transition: opacity 0.3s; }
  .device { position: relative; flex: none; width: 28px; height: 28px; color: var(--secondary-text-color); }
  .device ha-icon { --mdc-icon-size: 28px; }
  .state-unavailable .device { opacity: 0.55; }
  /* Pictures: 44 px, the height of the line and the size of the power button,
     so the line does not grow and both ends balance. With one picture in the
     card every printer gets the 44 px column, so names and contents stay aligned. */
  .with-images .device { width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; }
  .device-img { width: 100%; height: 100%; object-fit: contain; border-radius: 8px; display: block; }
  .device ha-icon[hidden] { display: none; }
  .with-images .device.has-img .led { right: -2px; bottom: -1px; width: 10px; height: 10px; }
  .with-images .device:not(.has-img) .led { right: 5px; bottom: 7px; }
  .state-off .device-img, .state-offline .device-img { filter: grayscale(1); }
  .with-images .body, .with-images .printer > .plug-panel, .with-images .printer > .details-panel { margin-left: 56px; }
  .compact.with-images .device { width: 36px; height: 36px; }
  .compact.with-images .body { margin-left: 48px; }
  .led {
    position: absolute; right: -3px; bottom: 1px; width: 9px; height: 9px; border-radius: 50%;
    background: var(--c); box-shadow: 0 0 0 2px var(--cups-paper);
  }
  .tone-busy .led, .tone-err .led, .tone-warn .led {
    box-shadow: 0 0 0 2px var(--cups-paper), 0 0 6px 1px color-mix(in srgb, var(--c) 70%, transparent);
  }
  .title-block { flex: 1; min-width: 0; }
  .name { font-size: 16px; font-weight: 500; line-height: 1.3; color: var(--primary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .model { font-size: 13px; line-height: 1.35; color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub {
    font-size: 13px; font-weight: 500; line-height: 1.35; color: color-mix(in srgb, var(--c) 55%, var(--primary-text-color));
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .sub.tone-ok, .sub.tone-off { color: var(--secondary-text-color); font-weight: 400; }
  .printer > .plug-panel { margin: 2px 0 4px 40px; }

  .body { margin: 6px 0 0 40px; display: flex; flex-direction: column; gap: 6px; }

  /* ---- current job: the sheet */
  .job { display: flex; align-items: center; gap: 14px; min-height: 48px; margin: 0 -6px; padding: 2px 6px; border-radius: 10px; }
  .sheet { position: relative; flex: none; width: 30px; height: 38px; margin: 4px 6px 0 0; }
  .paper {
    position: absolute; inset: 0; box-sizing: border-box; padding: 9px 5px 0;
    background: var(--cups-paper); border: 1.5px solid var(--cups-edge); border-radius: 2px;
    display: flex; flex-direction: column; gap: 3px;
  }
  .paper::after {
    content: ''; position: absolute; top: -1.5px; right: -1.5px; width: 9px; height: 9px;
    background: linear-gradient(225deg, var(--cups-paper) 50%, var(--cups-edge) 50%);
  }
  .paper i { display: block; height: 2px; border-radius: 1px; background: var(--cups-ink); transform-origin: left; }
  .paper i:nth-child(1) { width: 70%; background: var(--c); }
  .paper i:nth-child(2) { width: 100%; }
  .paper i:nth-child(3) { width: 85%; }
  .paper i:nth-child(4) { width: 100%; }
  .paper i:nth-child(5) { width: 55%; }
  /* queued jobs: sheets piled behind the current one */
  .stack-1 .paper { box-shadow: 4px -4px 0 -1.5px var(--cups-paper), 4px -4px 0 0 var(--cups-edge); }
  .stack-2 .paper {
    box-shadow: 4px -4px 0 -1.5px var(--cups-paper), 4px -4px 0 0 var(--cups-edge),
                8px -8px 0 -1.5px var(--cups-paper), 8px -8px 0 0 var(--cups-edge);
  }
  .sheet.job-pending .paper i, .sheet.job-pending_held .paper i { opacity: 0.35; }
  .tone-err .paper, .tone-warn .paper { border-color: color-mix(in srgb, var(--c) 70%, transparent); }
  /* printing: the lines are laid down one after the other — a few times, then
     the sheet rests fully printed so a long job does not blink for minutes */
  .sheet.job-processing .paper i { animation: cups-print 3.2s cubic-bezier(.4, 0, .2, 1) 4; }
  .sheet.job-processing .paper i:nth-child(2) { animation-delay: 0.25s; }
  .sheet.job-processing .paper i:nth-child(3) { animation-delay: 0.5s; }
  .sheet.job-processing .paper i:nth-child(4) { animation-delay: 0.75s; }
  .sheet.job-processing .paper i:nth-child(5) { animation-delay: 1s; }
  .job-text { flex: 1; min-width: 0; }
  .job-name { font-size: 15px; font-weight: 500; line-height: 1.35; color: var(--primary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .job-meta { font-size: 13px; line-height: 1.4; color: var(--secondary-text-color); }

  /* ---- quiet rows */
  .row {
    display: flex; align-items: center; gap: 8px; min-height: 36px; margin: 0 -6px; padding: 0 6px; border-radius: 8px;
    font-size: 14px; color: var(--secondary-text-color); min-width: 0;
  }
  .row ha-icon { --mdc-icon-size: 18px; flex: none; opacity: 0.8; }
  .row .text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .row .when { flex: none; margin-left: auto; padding-left: 10px; font-size: 13px; font-variant-numeric: tabular-nums; }
  .row.err { color: var(--t); }
  .row.alert { color: var(--primary-text-color); font-weight: 500; }
  .row.alert ha-icon { opacity: 1; }
  .row.alert.sev-error ha-icon { color: var(--cups-err); }
  .row.alert.sev-warning ha-icon { color: var(--cups-warn); }
  .row.alert.sev-report { color: var(--secondary-text-color); font-weight: 400; }
  .row.message { min-height: 28px; font-size: 13px; }
  .row.message .text { font-style: italic; }
  .inline-link {
    flex: none; display: inline-flex; align-items: center; gap: 4px; margin-left: auto; padding: 4px 6px; border-radius: 8px;
    font-style: normal; font-weight: 500; color: color-mix(in srgb, var(--primary-color) 70%, var(--primary-text-color));
  }
  .inline-link ha-icon { --mdc-icon-size: 16px; }
  /* the theme's primary colour is often too light for text (#03a9f4 on white
     is 2.6:1): mixed with the text colour like the status words */
  .row.link { color: color-mix(in srgb, var(--primary-color) 70%, var(--primary-text-color)); font-weight: 500; align-self: flex-start; }
  .row .text.wrap { white-space: normal; line-height: 1.4; padding: 6px 0; }
  .row.hint { align-items: flex-start; }
  .row.hint ha-icon { margin-top: 8px; }
  .row.last.failed ha-icon, .row.last .result { color: color-mix(in srgb, var(--cups-err) 55%, var(--primary-text-color)); }
  .row.last .result { font-weight: 500; }

  /* ---- counters and test pages, on demand */
  .head-side { flex: none; display: flex; align-items: center; gap: 4px; }
  .icon-btn {
    flex: none; width: 40px; height: 44px; border-radius: 12px;
    display: inline-flex; align-items: center; justify-content: center; color: var(--secondary-text-color);
  }
  .icon-btn ha-icon { --mdc-icon-size: 20px; }
  .icon-btn[aria-expanded="true"] { color: var(--primary-text-color); background: color-mix(in srgb, var(--primary-text-color) 12%, transparent); }
  .printer > .details-panel { margin: 2px 0 6px 40px; }
  .plug-panel + .details-panel { margin-top: 8px; }
  .details { display: flex; flex-direction: column; gap: 10px; padding: 10px 12px 12px; border-radius: 12px; background: var(--cups-hover); }
  .details-title { font-size: 13px; font-weight: 500; color: var(--secondary-text-color); }
  .facts { display: flex; flex-direction: column; }
  .fact {
    display: flex; justify-content: space-between; align-items: baseline; gap: 12px; min-height: 32px; margin: 0 -6px; padding: 6px;
    box-sizing: border-box; border-radius: 8px; font-size: 14px;
  }
  .fact + .fact { border-top: 1px solid var(--divider-color); border-radius: 0; }
  .fact-label { color: var(--secondary-text-color); }
  .fact-value { color: var(--primary-text-color); font-variant-numeric: tabular-nums; text-align: right; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px 12px; }
  .action { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .action-btn {
    display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px 0 12px; box-sizing: border-box;
    border: 1.5px solid var(--divider-color); border-radius: 22px; font-size: 14px; font-weight: 500; color: var(--primary-text-color);
    transition: background 0.2s, border-color 0.2s, color 0.2s;
  }
  .action-btn ha-icon { --mdc-icon-size: 20px; color: var(--secondary-text-color); }
  .action-btn.confirm { color: #fff; background: color-mix(in srgb, var(--primary-color) 65%, #000); border-color: transparent; }
  .action-btn.confirm ha-icon { color: inherit; }
  .action-btn:disabled { cursor: default; opacity: 0.5; }
  .action.asking {
    flex-basis: 100%; gap: 8px; padding: 10px 12px; border-radius: 12px;
    background: color-mix(in srgb, var(--primary-color) 10%, transparent);
    border: 1.5px solid color-mix(in srgb, var(--primary-color) 45%, transparent);
  }
  .ask-text { font-size: 14px; font-weight: 600; color: var(--primary-text-color); }
  .ask-btns { display: flex; flex-wrap: wrap; gap: 8px; }
  .action-note { font-size: 13px; line-height: 1.35; color: var(--secondary-text-color); padding-left: 12px; }
  .action-note.sent { color: color-mix(in srgb, var(--cups-ok) 55%, var(--primary-text-color)); font-weight: 500; }

  /* ---- plug: a chip and a round button, top right of what they power */
  .pwr { flex: none; display: flex; align-items: center; gap: 6px; }
  .chip {
    position: relative; display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 6px 0 8px; box-sizing: border-box;
    border-radius: 14px; background: var(--cups-hover); font-size: 13px; font-weight: 500; white-space: nowrap;
    color: var(--secondary-text-color); font-variant-numeric: tabular-nums;
  }
  span.chip { padding-right: 9px; }
  /* a 44 px target around a 28 px chip */
  button.chip::after { content: ''; position: absolute; inset: -8px -2px; }
  .chip ha-icon { --mdc-icon-size: 16px; }
  .chip .chev { --mdc-icon-size: 14px; opacity: 0.6; }
  .chip.strong { color: var(--primary-text-color); }
  .chip.warn { color: color-mix(in srgb, var(--cups-warn) 55%, var(--primary-text-color)); }
  .chip[aria-expanded="true"] { color: var(--primary-text-color); background: color-mix(in srgb, var(--primary-text-color) 12%, transparent); }
  .power {
    position: relative; flex: none; width: 44px; height: 44px; border-radius: 50%;
    --pw: color-mix(in srgb, var(--cups-ok) 82%, #000);
  }
  .power.is-busy { --pw: color-mix(in srgb, var(--cups-busy) 78%, #000); }
  .power .disc {
    position: absolute; inset: 6px; box-sizing: border-box; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    border: 1.5px solid color-mix(in srgb, var(--primary-text-color) 30%, transparent); color: var(--secondary-text-color);
    transition: background 0.25s, border-color 0.25s, color 0.25s;
  }
  .power .disc ha-icon { --mdc-icon-size: 18px; }
  .power.is-on .disc { background: var(--pw); border-color: var(--pw); color: #fff; }
  .is-pending { opacity: 0.55; pointer-events: none; }
  .power.is-pending { opacity: 1; }
  .ring { position: absolute; inset: 0; width: 44px; height: 44px; overflow: visible; }
  .ring circle { fill: none; stroke-width: 3; stroke: transparent; }
  .ring .arc { stroke-linecap: round; }
  .ring.spin .track, .ring.count .track { stroke: color-mix(in srgb, var(--primary-text-color) 10%, transparent); }
  .ring.spin .arc { stroke: var(--secondary-text-color); }
  .ring.spin.to-on .arc { stroke: var(--cups-ok); }
  .ring.count .arc { stroke: var(--cups-ok); }
  .ring.count.soon .arc { stroke: var(--cups-warn); }
  .ring.busy .track { stroke: color-mix(in srgb, var(--cups-busy) 25%, transparent); }
  .ring.busy .arc { stroke: var(--cups-busy); }
  .ring.waiting .arc { stroke: var(--cups-warn); }
  .ring.spin { animation: cups-spin 0.9s linear infinite; }
  .ring.spin-slow { animation: cups-spin 3.2s linear infinite; }
  .ring.pulse { animation: cups-blink 1.6s ease-in-out infinite; }
  .ask-row {
    display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: 12px;
    background: color-mix(in srgb, var(--cups-err) 8%, transparent);
    border: 1.5px solid color-mix(in srgb, var(--cups-err) 40%, transparent);
  }
  /* white on the plain error red is 4.0:1: darkened to pass 4.5:1 */
  .action-btn.confirm.danger { background: color-mix(in srgb, var(--cups-err) 82%, #000); }

  .settings { display: flex; flex-direction: column; padding: 2px 12px; border-radius: 12px; background: var(--cups-hover); }
  .ask-row + .settings { margin-top: 6px; }
  .setting {
    display: flex; align-items: center; gap: 8px; min-height: 52px; width: 100%; box-sizing: border-box;
    font-size: 14px; color: var(--primary-text-color);
  }
  .setting + .setting { border-top: 1px solid var(--divider-color); }
  .setting-label { flex: 1; min-width: 0; line-height: 1.3; }
  .setting-label small { display: block; font-size: 12px; color: var(--secondary-text-color); }
  .switch-btn { flex: none; display: inline-flex; align-items: center; justify-content: center; min-width: 44px; height: 44px; margin-right: -2px; }
  .stepper.is-off { opacity: 0.4; }
  .setting-value { display: inline-flex; align-items: center; gap: 2px; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
  .setting-value ha-icon { --mdc-icon-size: 18px; }
  .switch {
    position: relative; flex: none; width: 40px; height: 24px; border-radius: 12px;
    background: color-mix(in srgb, var(--primary-text-color) 22%, transparent); transition: background 0.2s;
  }
  .switch span {
    position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%;
    background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3); transition: transform 0.2s;
  }
  .switch.is-on { background: var(--primary-color); }
  .switch.is-on span { transform: translateX(16px); }
  .setting.delay { cursor: default; }
  .stepper { display: inline-flex; align-items: center; flex: none; }
  .step {
    width: 44px; height: 44px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
    color: var(--secondary-text-color);
  }
  .step ha-icon { --mdc-icon-size: 20px; }
  .step:disabled { opacity: 0.35; cursor: default; }
  .step-value { min-width: 56px; text-align: center; font-variant-numeric: tabular-nums; color: var(--primary-text-color); }
  .step-value.is-draft { color: color-mix(in srgb, var(--primary-color) 70%, var(--primary-text-color)); font-weight: 500; }

  /* ---- consumables */
  .markers { display: grid; grid-template-columns: repeat(auto-fit, minmax(104px, 1fr)); gap: 8px 16px; padding: 4px 0; }
  .marker { min-width: 0; padding: 2px 0; border-radius: 6px; }
  .marker-head { display: flex; justify-content: space-between; gap: 6px; font-size: 13px; color: var(--secondary-text-color); }
  .marker-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .marker-val { flex: none; font-variant-numeric: tabular-nums; color: var(--primary-text-color); }
  .marker.st-low .marker-val { color: color-mix(in srgb, var(--cups-warn) 55%, var(--primary-text-color)); font-weight: 500; }
  .marker.st-empty .marker-val, .marker.st-full .marker-val { color: color-mix(in srgb, var(--cups-err) 55%, var(--primary-text-color)); font-weight: 500; }
  .bar { height: 4px; margin-top: 4px; border-radius: 2px; overflow: hidden; background: color-mix(in srgb, var(--primary-text-color) 10%, transparent); }
  .fill { height: 100%; border-radius: inherit; background: var(--mc); transition: width 0.6s ease; }
  .marker.st-some .fill { opacity: 0.4; }
  .marker.st-some .marker-val { color: var(--secondary-text-color); }
  .marker.st-unknown .fill {
    background: repeating-linear-gradient(-45deg, transparent 0 3px, color-mix(in srgb, var(--primary-text-color) 14%, transparent) 3px 6px);
  }

  /* ---- hover, only where a pointer can hover */
  @media (hover: hover) {
    .head-main:hover, .icon-btn:hover, .job:hover, .row[data-action]:hover, .row.link:hover, .inline-link:hover, .chip:hover,
    .step:not(:disabled):hover, .fact[data-action]:hover, .action-btn:not(:disabled):not(.confirm):hover { background: var(--cups-hover); }
    .power:not(.is-on):hover .disc { background: var(--cups-hover); }
    .power.is-on:hover .disc { filter: brightness(1.1); }
    .marker:hover .marker-name { color: var(--primary-text-color); }
  }

  /* ---- compact */
  .compact .printer { padding: 8px 0; }
  .compact .body { margin-top: 2px; gap: 2px; }
  .compact .sheet { transform: scale(0.8); transform-origin: left center; margin-right: 0; }

  .empty { display: flex; gap: 12px; align-items: center; padding-top: 8px; color: var(--secondary-text-color); font-size: 14px; }
  .empty ha-icon { flex: none; color: var(--cups-off); }

  @keyframes cups-print {
    0% { transform: scaleX(0); }
    35%, 85% { transform: scaleX(1); opacity: 1; }
    100% { transform: scaleX(1); opacity: 0; }
  }
  @keyframes cups-blink { 50% { opacity: 0.25; } }
  @keyframes cups-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) {
    .sheet.job-processing .paper i, .ring { animation: none !important; }
    .fill, .power .disc, .switch, .switch span, .action-btn { transition: none; }
  }
`;

/* ------------------------------------------------------------------------ */
/* Visual editor                                                            */
/* ------------------------------------------------------------------------ */

class CupsCardEditor extends HTMLElement {
  constructor() {
    super();
    this._config = null;
    this._hass = null;
    this._form = null;
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  _schema() {
    const t = (k) => tr(this._hass, k);
    return [
      { name: 'title', selector: { text: {} } },
      {
        name: 'printers',
        selector: { device: { multiple: true, filter: [{ integration: PLATFORM }, { integration: MQTT, manufacturer: 'Ricoh' }] } },
      },
      {
        type: 'grid',
        name: '',
        schema: [
          { name: 'show_header', selector: { boolean: {} } },
          { name: 'show_summary', selector: { boolean: {} } },
          { name: 'show_details', selector: { boolean: {} } },
          { name: 'show_job', selector: { boolean: {} } },
          { name: 'show_last_job', selector: { boolean: {} } },
          { name: 'show_power', selector: { boolean: {} } },
          { name: 'show_maintenance', selector: { boolean: {} } },
          { name: 'confirm_power_off', selector: { boolean: {} } },
          { name: 'compact', selector: { boolean: {} } },
        ],
      },
      {
        name: 'sort',
        selector: {
          select: { mode: 'dropdown', options: ['none', 'name', 'severity'].map((v) => ({ value: v, label: t(`editor.sort.${v}`) })) },
        },
      },
    ];
  }

  // YAML items may be entity ids or objects; the device selector only knows device ids.
  _deviceOf(item) {
    const c = normPrinterConf(item);
    return c.device || this._hass?.entities?.[c.entity]?.device_id || null;
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => tr(this._hass, `editor.${s.name}`);
      this._form.addEventListener('value-changed', (ev) => this._changed(ev));
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = this._schema();
    this._form.data = {
      ...DEFAULTS,
      ...this._config,
      printers: (this._config.printers || []).map((p) => this._deviceOf(p)).filter(Boolean),
    };
  }

  _changed(ev) {
    ev.stopPropagation();
    const value = ev.detail.value || {};
    const config = { ...this._config };

    // Keep per-printer YAML options (name, icon, markers…) of printers still selected.
    const previous = new Map((this._config.printers || []).map((p) => [this._deviceOf(p), p]));
    const printers = (value.printers || []).filter(Boolean).map((id) => previous.get(id) ?? id);
    if (printers.length) config.printers = printers;
    else delete config.printers;

    for (const [k, v] of Object.entries(value)) {
      if (k === 'printers') continue;
      const isDefault = k in DEFAULTS && v === DEFAULTS[k];
      if (v === undefined || v === null || v === '' || (isDefault && !(k in this._config))) delete config[k];
      else config[k] = v;
    }
    this._config = config;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
  }
}

/* ------------------------------------------------------------------------ */
/* Registration                                                             */
/* ------------------------------------------------------------------------ */

if (!customElements.get(CARD_TAG)) customElements.define(CARD_TAG, CupsCard);
if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, CupsCardEditor);

/**
 * Entity-first card picker (Home Assistant 2026.6+): when the user picks any
 * entity of a printer (CUPS Print Server queue or SP 211 printer application),
 * offer this card for that printer, for its CUPS server, and for every printer.
 */
function getEntitySuggestion(hass, entityId) {
  const reg = hass?.entities?.[entityId];
  if (!reg || (reg.platform !== PLATFORM && reg.platform !== MQTT) || !reg.device_id) return null;
  const all = printerDevices(hass);
  const self = all.find((p) => p.device === reg.device_id);
  if (!self) return null; // an MQTT entity of something else than a printer
  const type = `custom:${CARD_TAG}`;
  const hostOf = (p) => (p.source === 'cups' ? parseUrl(hass.devices?.[p.device]?.configuration_url)?.host || null : null);
  const host = hostOf(self);
  const sameServer = host ? all.filter((p) => hostOf(p) === host).map((p) => p.device) : [];

  const suggestions = [{ label: tr(hass, 'suggest.printer'), config: { type, printers: [reg.device_id], show_header: false } }];
  if (sameServer.length > 1 && sameServer.length < all.length) {
    suggestions.push({ label: tr(hass, 'suggest.server', { host: host.split(':')[0] }), config: { type, printers: sameServer } });
  }
  if (all.length > 1) suggestions.push({ label: tr(hass, 'suggest.all'), config: { type } });
  return suggestions;
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === CARD_TAG)) {
  window.customCards.push({
    type: CARD_TAG,
    name: tr(null, 'card.name'),
    description: tr(null, 'card.description'),
    preview: true,
    documentationURL: 'https://github.com/Pulpyyyy/cupscard',
    getEntitySuggestion,
  });
}

console.info(
  `%c CUPS-CARD %c v${CARD_VERSION} `,
  'color:#fff;background:#3b6ea5;font-weight:700;border-radius:3px 0 0 3px',
  'color:#3b6ea5;background:#e8eef6;font-weight:700;border-radius:0 3px 3px 0',
);
