// The sync service of Dropper, WARD and Thread. It keeps one copy of the records your devices send and gives each of them the
// merged one back. One file; it needs Node.js 20 or newer and nothing else.
//
//   node extrapotions-sync.mjs <port> <folder> [name]
//
// It listens on this computer only (127.0.0.1) and asks for no password: whoever reaches it can read and change everything in
// it. So make it reachable for your own devices only, for example with Tailscale:
//
//   tailscale serve --bg --https=<port> http://127.0.0.1:<port>
//
// Then enter https://<this computer>.<your tailnet>.ts.net:<port> on each device under System → Sync → Address. Under a name
// of another kind it answers only when that name was given at the start.
//
// Copyright (c) 2026 expDARE. MIT License: https://github.com/ExtraPotions/exp-core/blob/main/LICENSE
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

/* The one merge rule of Sync, used by the products and by the sync service (service/), so that every copy ends up the same.

   Records are grouped as { kind: { id: { value, at } } }; at is the device's time of the last change in milliseconds. What was
   removed is noted under _deleted as { "<kind> <id>": { id, at } } and forgotten after 90 days. A record without a time counts
   as 0: it fills a gap and never replaces anything. */
const ExpMerge = (() => {
  const DELETED = '_deleted', KEPT_MS = 90 * 24 * 60 * 60 * 1000, UNSAFE = new Set(['__proto__', 'prototype', 'constructor']);
  const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const stamp = record => Number(record?.at) || 0;
  const names = group => plain(group) ? Object.keys(group).filter(name => !UNSAFE.has(name)) : [];

  // Puts incoming into local; of two with the same time local's stays. changed: whether the result differs from local. When it
  // does not, nothing has to be written, and that keeps two devices from echoing each other.
  function merge(local, incoming, now = Date.now()) {
    const records = Object.create(null), oldest = now - KEPT_MS;
    for (const kind of names(local)) { records[kind] = Object.create(null); for (const id of names(local[kind])) records[kind][id] = local[kind][id]; }
    const deleted = records[DELETED] ||= Object.create(null); let changed = false;
    for (const key of names(incoming?.[DELETED])) {
      const at = stamp(incoming[DELETED][key]); if (at <= oldest || at <= stamp(deleted[key])) continue;
      deleted[key] = { id: key, at }; changed = true;
    }
    for (const kind of names(incoming)) {
      if (kind === DELETED) continue;
      for (const id of names(incoming[kind])) {
        const record = incoming[kind][id], mine = records[kind]?.[id], gone = deleted[kind + ' ' + id], at = stamp(record);
        if (!plain(record) || gone && stamp(gone) >= at || mine && stamp(mine) >= at) continue;
        (records[kind] ||= Object.create(null))[id] = record; changed = true;
      }
    }
    // A record that is not newer than its removal goes; one saved again afterwards stays.
    for (const kind of Object.keys(records)) {
      if (kind === DELETED) continue;
      for (const id of Object.keys(records[kind])) { const gone = deleted[kind + ' ' + id]; if (gone && stamp(records[kind][id]) <= stamp(gone)) { delete records[kind][id]; changed = true; } }
      if (!Object.keys(records[kind]).length) delete records[kind];
    }
    // Forgetting an old removal is not a change worth another round.
    for (const key of Object.keys(deleted)) if (stamp(deleted[key]) <= oldest) delete deleted[key];
    if (!Object.keys(deleted).length) delete records[DELETED];
    return { records, changed };
  }
  return Object.freeze({ DELETED, plain, merge });
})();

const LARGEST = 32 * 1024 * 1024, DEVICES = 32, TURN_MS = 2 * 60 * 1000, AHEAD_MS = 24 * 60 * 60 * 1000, HELD_MS = 10 * 1000, DEVICE = /^[a-z0-9]{16,32}$/;
// A page on the web can have a name of its own lead to this computer, and its browser would then let it read here. So only
// names nobody else can have are answered: one without a dot, an IP address, one of a tailnet.
const OWN_NAME = /^(?:[\w-]+|[\d.]+|\[[\da-f:.]+\]|[\w.-]+\.ts\.net)$/i;
// Each has records and reports of its own, in a folder of that name; Dropper's for Twitch are in the given folder itself.
const SETS = { '': 'Dropper on Twitch', '/kick': 'Dropper on Kick', '/ward': 'WARD', '/thread': 'Thread' };

const pause = () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
function write(file, value) {
  const draft = `${file}.${process.pid}.tmp`, since = Date.now(); fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(draft, JSON.stringify(value));
  // Windows does not replace a file that somebody is reading at the moment.
  for (;;) try { return fs.renameSync(draft, file); } catch (error) { if (Date.now() - since > 1000) { fs.rmSync(draft, { force: true }); throw error; } pause(); }
}
// Runs while no other service writes the file: a folder can be made by only one. It is needed for some milliseconds, so one that
// has been there for long was left by a service that was ended in between.
function alone(file, run) {
  const lock = `${file}.lock`, since = Date.now();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  for (;;) try { fs.mkdirSync(lock); break; } catch (error) {
    // While the other one takes it away Windows gives another reason than that it is there.
    if (Date.now() - since > (error.code === 'EEXIST' ? 2 * HELD_MS : 500)) throw error;
    try { if (Math.abs(Date.now() - fs.statSync(lock).mtimeMs) > HELD_MS) fs.rmdirSync(lock); else pause(); } catch { pause(); }
  }
  try { return run(); } finally { try { fs.rmdirSync(lock); } catch { /* taken away in ten seconds */ } }
}
// A record with a time more than a day ahead would win for good.
function sane(records) {
  const latest = Date.now() + AHEAD_MS;
  return Object.fromEntries(Object.entries(records).filter(([, group]) => ExpMerge.plain(group)).map(([kind, group]) => [kind, Object.fromEntries(Object.entries(group).filter(([, record]) => Number.isFinite(record?.at) && record.at >= 0 && record.at <= latest))]));
}
// The records of one set, in memory and in their file. A file that can't be read stops the service: starting empty would
// overwrite it. When somebody else has written it since, such as a second service on the same folder, both are kept.
function openRecords(file) {
  let records = {}, seen = '';
  const state = () => { try { const { mtimeMs, size } = fs.statSync(file); return `${mtimeMs} ${size}`; } catch { return ''; } };
  function load() {
    const now = state(); if (now === seen) return;
    if (now) try { const saved = JSON.parse(fs.readFileSync(file, 'utf8'))?.records; if (!ExpMerge.plain(saved)) throw Error('there are no records in it'); records = ExpMerge.merge(saved, records).records; } catch (error) { throw Error(`${file} can't be read: ${error.message}`); }
    seen = now;
  }
  load();
  return {
    get records() { return records; },
    add(incoming) {
      const add = () => { load(); return ExpMerge.merge(sane(records), sane(incoming)); }, now = add();
      if (!now.changed) records = now.records;
      else alone(file, () => { const { records: all } = add(); write(file, { savedAt: new Date().toISOString(), records: all }); records = all; seen = state(); });
    },
  };
}

export function createService({ folder, turnMs = TURN_MS, name: given = '' }) {
  const turns = new Map(), sets = new Map(Object.keys(SETS).map(route => { const own = path.join(folder, route.slice(1)); return [route, { store: openRecords(path.join(own, 'records.json')), reports: path.join(own, 'diagnostics') }]; }));
  const reports = dir => { try { return fs.readdirSync(dir).filter(file => file.endsWith('.json') && DEVICE.test(file.slice(0, -5))); } catch { return []; } };

  // What each device last reported, all of them or one.
  function list() {
    const devices = [];
    for (const [route, set] of sets) for (const file of reports(set.reports)) try {
      const { device, label, account, receivedAt } = JSON.parse(fs.readFileSync(path.join(set.reports, file), 'utf8'));
      devices.push({ product: SETS[route], device, label, account, receivedAt, path: `${route}/diagnostics/${device}` });
    } catch { /* one that can't be read does not hide the others */ }
    return { devices: devices.sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt))) };
  }
  function report(set, { device, label, account, report: facts }) {
    if (!DEVICE.test(device) || !ExpMerge.plain(facts)) return [400, { error: 'A device and a report are needed' }];
    const known = reports(set.reports); if (!known.includes(`${device}.json`) && known.length >= DEVICES) return [507, { error: 'Too many devices' }];
    write(path.join(set.reports, `${device}.json`), { device, label: String(label || '').slice(0, 40), account: String(account || '').slice(0, 40), receivedAt: new Date().toISOString(), report: facts });
    return [200, { ok: true }];
  }
  // Which device earns, for each account: whoever claims the turn has it, saying so again keeps it, and after two quiet minutes
  // anyone may take it. Only in memory: after a restart the next one that asks has it.
  function turn(route, { device, label, account, claim }) {
    const user = String(account || '').toLowerCase().slice(0, 40), key = `${route} ${user}`, now = Date.now(), holder = turns.get(key);
    if (!DEVICE.test(device) || !user) return [400, { error: 'A device and an account are needed' }];
    if (claim === true || !holder || holder.device === device || now - holder.at > turnMs) turns.set(key, { device, label: String(label || '').slice(0, 30), at: now });
    const { at, ...own } = turns.get(key); return [200, { holder: { ...own, since: new Date(at).toISOString() } }];
  }
  function sync(set, { records }) {
    if (!ExpMerge.plain(records)) return [400, { error: 'Records are needed' }];
    set.store.add(records); return [200, { records: set.store.records, now: Date.now() }];
  }
  const POST = { '/sync': (route, body) => sync(sets.get(route), body), '/diagnostics': (route, body) => report(sets.get(route), body), '/earning': (route, body) => turn(route, body) };

  return http.createServer((request, response) => {
    const answer = (status, body) => { response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); response.end(typeof body === 'string' ? body : JSON.stringify(body)); };
    const name = String(request.headers.host || '').replace(/:\d+$/, '').toLowerCase();
    if (!OWN_NAME.test(name) && name !== given.toLowerCase()) return answer(403, { error: 'Not under this name. To allow it, start the service with it: node extrapotions-sync.mjs <port> <folder> <name>' });
    const full = request.url.split('?')[0], route = Object.keys(SETS).find(name => name && full.startsWith(name + '/')) || '', what = full.slice(route.length);
    if (request.method === 'GET') {
      if (full === '/') return answer(200, { service: 'extrapotions-sync', ok: true, now: Date.now() });
      if (what === '/diagnostics') return answer(200, list());
      const [, device] = /^\/diagnostics\/([a-z0-9]{16,32})$/.exec(what) || [];
      try { return answer(200, fs.readFileSync(path.join(sets.get(route).reports, `${device}.json`), 'utf8')); } catch { return answer(404, { error: 'Not found' }); }
    }
    if (request.method !== 'POST' || !POST[what]) return answer(404, { error: 'Not found' });
    // A script manager sends no web address as the origin; a page does, and none has any business here. Some versions of Firefox
    // send "null" for a script manager. A page that sends it has to ask before it may send JSON, and nothing here says yes.
    if (/^https?:/i.test(String(request.headers.origin || ''))) return answer(403, { error: 'Not for web pages' });
    if (!/^application\/json\s*(;|$)/i.test(String(request.headers['content-type'] || ''))) return answer(415, { error: 'JSON only' });
    const parts = []; let size = 0;
    request.on('error', () => {});
    request.on('data', part => { size += part.length; if (size <= LARGEST) parts.push(part); });
    request.on('end', () => {
      if (size > LARGEST) return answer(413, { error: 'Too large' });
      let body; try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { /* answered below */ }
      if (!ExpMerge.plain(body)) return answer(400, { error: 'Not JSON' });
      try { answer(...POST[what](route, body)); } catch (error) { answer(500, { error: `Not saved: ${error.code || error.message}` }); }
    });
  });
}

if (import.meta.main ?? process.argv[1]?.endsWith('extrapotions-sync.mjs')) {
  const port = Number(process.argv[2]), [folder, name] = process.argv.slice(3);
  if (!Number.isInteger(port) || port < 1 || !folder) { console.error('node extrapotions-sync.mjs <port> <folder> [name]'); process.exit(2); }
  createService({ folder: path.resolve(folder), name }).listen(port, '127.0.0.1', () => console.log(`Listening on 127.0.0.1:${port}, records in ${path.resolve(folder)}`));
}
