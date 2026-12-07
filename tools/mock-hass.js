/*
 * Fake `hass` object reproducing what the CUPS Print Server integration
 * (cups_print_server, with translation keys, the Problem binary sensor and the
 * supply level sensors) creates: one device per CUPS queue, plus one SP 211
 * printer published over MQTT by sp211-printer-app (roles in `printer_role`).
 * Used by tools/preview.html (and handy for quick tests in node).
 */
(function (root) {
  function createMockHass({ language = 'fr', now = Date.now() } = {}) {
    const states = {};
    const entities = {};
    const devices = {};
    const iso = (minAgo) => new Date(now - minAgo * 60000).toISOString();
    const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

    function addPrinter(o) {
      const s = o.slug;
      const dev = `dev_${s}`;
      devices[dev] = {
        id: dev, name: o.name, name_by_user: null, model: o.model, manufacturer: 'CUPS',
        configuration_url: `http://${o.host}:631/printers/${o.queue}`,
      };
      const add = (entity_id, tk, state, name, attributes = {}) => {
        states[entity_id] = { entity_id, state: String(state), attributes: { friendly_name: `${o.name} ${name}`, ...attributes } };
        entities[entity_id] = { entity_id, device_id: dev, platform: 'cups_print_server', translation_key: tk };
      };
      const reasons = o.reasons || [];
      const problems = reasons.filter((r) => !r.endsWith('-report') && r !== 'connecting-to-device');
      const plug = o.power || 'unavailable';

      add(`sensor.${s}_status`, 'printer_state', o.state, 'Status', {
        device_class: 'enum', queue: o.queue, printer_state: { idle: 3, processing: 4, stopped: 5 }[o.state],
        active_jobs: o.queued, state_reasons: reasons, state_message: o.message || null, accepting_jobs: o.accepting ?? true,
      });
      add(`binary_sensor.${s}_problem`, 'printer_problem', problems.length ? 'on' : 'off', 'Problem', {
        device_class: 'problem', reasons: problems, state_message: o.message || null,
      });
      add(`binary_sensor.${s}_printer_reachable`, 'printer_online', o.online ?? 'unavailable', 'Printer reachable', { device_class: 'connectivity' });
      add(`sensor.${s}_queued_jobs`, 'queued_jobs', o.queued, 'Queued jobs');
      add(`sensor.${s}_current_print_job`, 'current_job', o.job ? o.job.name : 'no_job', 'Current print job');
      add(`sensor.${s}_current_job_id`, 'current_job_id', o.job ? o.job.id : 0, 'Current job ID');
      add(`sensor.${s}_current_job_status`, 'current_job_state', o.job ? o.job.state : 'idle', 'Current job status', { device_class: 'enum' });
      add(`sensor.${s}_printed_pages`, 'pages_completed', o.job ? o.job.pages : 0, 'Printed pages');
      add(`sensor.${s}_last_print_job`, 'last_job', o.last ? o.last.name : 'unknown', 'Last print job');
      add(`sensor.${s}_last_print_time`, 'last_job_time', o.last ? iso(o.last.minAgo) : 'unknown', 'Last print time', { device_class: 'timestamp' });
      add(`sensor.${s}_power_countdown`, 'power_countdown', o.countdown ?? 'unknown', 'Remaining shutdown time', { unit_of_measurement: 's' });
      add(`switch.${s}_power_control`, 'power_control', plug, 'Printer power');
      add(`switch.${s}_auto_power_on`, 'auto_power_on', o.autoOn ?? 'off', 'Automatic power on');
      add(`switch.${s}_auto_power_off`, 'auto_power_off', o.autoOff ?? 'off', 'Automatic power off');
      add(`number.${s}_power_off_delay`, 'power_off_delay', o.delay ?? 15, 'Power-off delay', { unit_of_measurement: 'min' });

      // Supply sensors: named after the CUPS supply, no translation key.
      for (const sup of o.supplies || []) {
        const level = sup.level >= 0 ? sup.level : 'unknown';
        const levelState = sup.level >= 0 ? 'ok' : { '-1': 'unavailable', '-2': 'unknown', '-3': 'some_remaining' }[sup.level];
        const id = `sensor.${s}_${slug(sup.name)}`;
        add(id, undefined, level, sup.name, {
          unit_of_measurement: '%', state_class: 'measurement', type: sup.type, color: sup.color ?? null,
          level_state: levelState, low_level: sup.low ?? 10, high_level: sup.high ?? 100,
        });
        entities[id].translation_key = undefined;
      }
    }

    // CUPS server "cups.local": four queues, ONE smart plug (the integration
    // copies the same plug switches onto every queue of a config entry).
    const shared = { host: 'cups.local', power: 'on', autoOn: 'on', autoOff: 'on', delay: 15 };
    addPrinter({
      ...shared, slug: 'brother_hl_l2350dw', queue: 'Brother_HL_L2350DW', name: 'Brother HL-L2350DW', model: 'Brother HL-L2350DW series',
      state: 'stopped', queued: 1, online: 'on', reasons: ['media-jam-error'], message: 'Paper jam in tray 1',
      job: { id: 131, name: 'Billets-train.pdf', state: 'pending', pages: 0 },
      last: { name: 'Liste-courses.txt', minAgo: 60 * 3 },
      supplies: [
        { name: 'Black Toner', type: 'toner', color: '#000000', level: 54 },
        { name: 'Drum Unit', type: 'opc', color: 'none', level: 80 },
      ],
    });
    addPrinter({
      ...shared, slug: 'ricoh_sp_200', queue: 'Ricoh_SP_200', name: 'Ricoh SP 200', model: 'Ricoh SP 200 DDST',
      state: 'processing', queued: 2, online: undefined /* USB: not checkable */,
      job: { id: 128, name: 'Facture-octobre.pdf', state: 'processing', pages: 2 },
      last: { name: 'Attestation.pdf', minAgo: 95 },
      // DDST driver: no supply level reported, no supply sensor
    });
    addPrinter({
      ...shared, slug: 'epson_et_2850', queue: 'Epson_ET_2850', name: 'Epson ET-2850', model: 'EPSON ET-2850 Series',
      state: 'idle', queued: 0, online: 'on', reasons: ['marker-supply-low-warning'],
      last: { name: 'Coloriage-licorne.png', minAgo: 3 },
      supplies: [
        { name: 'Black ink', type: 'ink', color: '#000000', level: 72, low: 15 },
        { name: 'Cyan ink', type: 'ink', color: '#00FFFF', level: 45, low: 15 },
        { name: 'Magenta ink', type: 'ink', color: '#FF00FF', level: 12, low: 15 },
        { name: 'Yellow ink', type: 'ink', color: '#FFFF00', level: 63, low: 15 },
        { name: 'Maintenance box', type: 'waste-ink', color: 'none', level: 40 },
      ],
    });
    addPrinter({
      ...shared, slug: 'hp_deskjet_2720', queue: 'HP_DeskJet_2720', name: 'HP DeskJet 2720', model: 'HP DeskJet 2700 series',
      state: 'stopped', queued: 0, online: 'on', reasons: ['paused'], accepting: false,
      last: { name: 'Recette-crepes.pdf', minAgo: 60 * 50 },
      supplies: [
        { name: 'Black Cartridge', type: 'ink-cartridge', color: '#000000', level: 40 },
        { name: 'Tri-color Cartridge', type: 'ink-cartridge', color: '#00FFFF#FF00FF#FFFF00', level: -3 },
      ],
    });
    // CUPS server "nas.local": a single queue with its own plug, currently off.
    addPrinter({
      host: 'nas.local', slug: 'dell_c2660dn', queue: 'Dell_C2660dn', name: 'Dell C2660dn', model: 'Dell C2660dn Color Laser',
      state: 'idle', queued: 0, online: 'off', power: 'off', autoOn: 'on', autoOff: 'on', delay: 30, reasons: ['offline-report'],
      last: { name: 'Rapport-annuel.pdf', minAgo: 60 * 26 },
    });

    // sp211-printer-app over MQTT: no translation key, the role is the
    // `printer_role` attribute; the plug is linked through the blueprint and
    // its auto-off countdown is a timestamp.
    function addMqttPrinter(o) {
      const s = o.slug;
      const dev = `dev_${s}`;
      devices[dev] = {
        id: dev, name: o.name, name_by_user: null, model: 'SP 211', manufacturer: 'Ricoh',
        sw_version: o.firmware, configuration_url: `http://${o.host}:631/`,
      };
      const add = (entity_id, role, state, name, attributes = {}, category) => {
        states[entity_id] = { entity_id, state: String(state), attributes: { friendly_name: `${o.name} ${name}`, printer_role: role, ...attributes } };
        entities[entity_id] = { entity_id, device_id: dev, platform: 'mqtt', entity_category: category };
      };
      const reasons = o.reasons || [];
      const problems = reasons.filter((r) => /-(error|warning)$/.test(r));
      add(`sensor.${s}_state`, 'printer_state', o.state, 'State', {
        device_class: 'enum', state_reasons: reasons, state_message: '', accepting_jobs: true, active_jobs: o.queued,
      });
      add(`binary_sensor.${s}_problem`, 'printer_problem', problems.length ? 'on' : 'off', 'Problem', { device_class: 'problem', reasons: problems, state_message: '' });
      add(`binary_sensor.${s}_online`, 'printer_online', o.online, 'Online', { device_class: 'connectivity' });
      add(`sensor.${s}_black_toner`, 'supply_level', o.toner, 'Black Toner', {
        unit_of_measurement: '%', state_class: 'measurement', type: 'toner', color: '#000000',
        level_state: o.toner <= 0 ? 'empty' : o.toner <= 10 ? 'low' : 'ok', low_level: 10, high_level: 100,
      });
      add(`sensor.${s}_queued_jobs`, 'queued_jobs', o.queued, 'Queued jobs');
      add(`sensor.${s}_current_job`, 'current_job', o.job ? o.job.name : 'unknown', 'Current job');
      add(`sensor.${s}_current_job_id`, 'current_job_id', o.job ? o.job.id : 0, 'Current job ID', {}, 'diagnostic');
      add(`sensor.${s}_current_job_state`, 'current_job_state', o.job ? o.job.state : 'idle', 'Current job state', { device_class: 'enum' });
      add(`sensor.${s}_job_pages`, 'pages_completed', o.job ? o.job.pages : 0, 'Job pages');
      add(`sensor.${s}_last_job`, 'last_job', o.last ? o.last.name : 'unknown', 'Last job', o.last ? { job_state: o.last.result, pages: o.last.pages } : {});
      add(`sensor.${s}_last_job_time`, 'last_job_time', o.last ? iso(o.last.minAgo) : 'unknown', 'Last job time', { device_class: 'timestamp' });
      add(`switch.${s}_power`, 'power_control', o.power, 'Power', { linked: o.linked });
      add(`switch.${s}_auto_power_on`, 'auto_power_on', o.autoOn, 'Turn on when a job arrives');
      add(`switch.${s}_auto_power_off`, 'auto_power_off', o.autoOff, 'Turn off when idle');
      add(`number.${s}_power_off_delay`, 'power_off_delay', o.delay, 'Power-off delay', { unit_of_measurement: 'min', min: 1, max: 240, step: 1 });
      add(`sensor.${s}_power_off_at`, 'power_countdown', o.offInMin ? new Date(now + o.offInMin * 60000).toISOString() : 'unknown', 'Power off at', { device_class: 'timestamp' });
      add(`sensor.${s}_page_counter`, 'page_counter', o.pages, 'Page counter', { state_class: 'total_increasing' }, 'diagnostic');
      add(`sensor.${s}_misfeeds`, 'misfeeds', o.misfeeds, 'Paper misfeeds', { state_class: 'total_increasing' }, 'diagnostic');
      add(`button.${s}_test_page`, 'print_test_page', 'unknown', 'Print test page');
      add(`button.${s}_maintenance_page`, 'print_maintenance_page', 'unknown', 'Print maintenance page');
    }
    addMqttPrinter({
      host: '192.168.1.14', slug: 'sp211', name: 'SP211', firmware: 'V1.06, 0.1, 1.3.1, 2.4.10, 8.0, 1.6.48',
      state: 'idle', online: 'on', queued: 0, toner: 50, pages: 205, misfeeds: 6,
      last: { name: 'Bulletin-scolaire.pdf', minAgo: 4, result: 'aborted', pages: 0 },
      power: 'on', linked: true, autoOn: 'on', autoOff: 'on', delay: 15, offInMin: 11,
    });
    // An MQTT entity that is not a printer (a Zigbee plug): must be ignored.
    devices.dev_zigbee_plug = { id: 'dev_zigbee_plug', name: 'Prise imprimante', model: 'TS011F', manufacturer: 'Tuya' };
    states['switch.prise_imprimante'] = { entity_id: 'switch.prise_imprimante', state: 'on', attributes: { friendly_name: 'Prise imprimante' } };
    entities['switch.prise_imprimante'] = { entity_id: 'switch.prise_imprimante', device_id: 'dev_zigbee_plug', platform: 'mqtt' };

    const calls = [];
    return {
      states,
      entities,
      devices,
      language,
      locale: { language },
      calls,
      callService: async (domain, service, data) => {
        calls.push([domain, service, data]);
      },
    };
  }
  root.createMockHass = createMockHass;
})(typeof window !== 'undefined' ? window : globalThis);
