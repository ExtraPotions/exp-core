// exp-core 5.0.0: what Dropper, WARD and Thread share, as it stands in each of them.
// MIT License
//
// Copyright (c) 2026 expDARE
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

/* What a product keeps. Everything is in the script manager: all tabs share it, and no site can read it there.

   A Reset begins anew under other names: from then on every name has the number of that Reset in front. What stands under
   an older one is read by nobody again, whoever saved it and whenever, and it is deleted: at once, and each time a page
   loads. A page saves nothing more once it sees that there was a Reset. Where that can't be read nothing is saved
   either. And a value that could not be read is not saved over: the new one was made without knowing it. All this holds
   only as long as every name goes through here. */
const ExpKeep = (() => {
  // Made anew by the script itself: in some browsers structuredClone returns an object of the page, out of the script's reach.
  const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  // older: the name an earlier version had for its count of Resets. Tabs that still run that version look there, so it goes
  // along. stays(key): what outlives a Reset.
  function open(id, { older, stays = () => false } = {}) {
    const COUNT = `exp:resets:${id}`, SINCE = `exp:since:${id}`, counts = older ? [COUNT, older] : [COUNT], number = key => Number(GM_getValue(key, 0)) || 0, state = () => [...counts, SINCE].map(number);
    let misses = 0, loaded = null, since = 0, resets = 0, heard = false, refused = null, listed = null, sign = ''; const unknown = new Set(), missed = () => { misses++; };
    try { const now = state(); since = now.at(-1); resets = since || now.reduce((sum, value) => sum + value); loaded = now.join(); } catch {}
    const front = since ? `exp:${since}:` : '', name = key => stays(key) ? key : front + key, before = key => (Number(/^exp:(\d+):/.exec(key)?.[1]) || 0) < number(SINCE);
    // sign: a name that had a value when it was last read or saved. As long as it has one, a list without it is no list.
    const list = () => { const all = GM_listValues(); if (sign && !all.includes(sign) && GM_getValue(sign) !== undefined) throw Error('Not all names'); return all; };
    const names = start => { try { return list().filter(key => key.startsWith(front + start)).map(key => key.slice(front.length)); } catch { missed(); return []; } };
    // A manager that failed may say nothing: then the name is on its list, but has no value. One list does for all that is read in a row.
    const inList = key => { if (typeof GM_listValues !== 'function') return false; if (!listed) { listed = new Set(list()); queueMicrotask(() => { listed = null; }); } return listed.has(key); };
    function read(key, fallback) {
      let value; unknown.add(key);
      try { value = GM_getValue(name(key)); if (value !== undefined) sign = name(key); if (value !== undefined || !inList(name(key))) unknown.delete(key); } catch {}
      if (unknown.has(key)) missed();
      return value ?? fallback;
    }
    // What run() gives, or null when something could not be read on the way: that is not the same as nothing being there.
    function sure(run) { const had = misses, value = run(); return misses === had ? value : null; }
    const outdated = () => { try { return state().join() !== loaded; } catch { return false; } };
    // What is left from before the last Reset. A list without the count is no list.
    function left() { const all = GM_listValues(); if (!all.includes(COUNT)) throw Error('Not all names'); return all.filter(key => before(key) && ![...counts, SINCE].includes(key) && !stays(key)); }
    const sweep = () => { try { left().forEach(key => GM_deleteValue(key)); } catch {} };
    if (since) sweep();
    // Since a Reset this page did not know of, what it saved after it goes as well.
    function refuse() { if (!heard) { heard = true; sweep(); } refused?.(); return false; }
    // True once the value has arrived. Not before a value that could not be read has been read.
    function set(key, value) {
      if (outdated()) return refuse();
      if (unknown.has(key)) return false;
      try { state(); listed = null; GM_setValue(name(key), copy(value)); if (JSON.stringify(GM_getValue(name(key))) !== JSON.stringify(value)) return false; sign = name(key); return true; } catch { return false; }
    }
    // True once it is gone.
    function remove(key) {
      if (outdated()) return refuse();
      try { state(); listed = null; GM_deleteValue(name(key)); if (GM_getValue(name(key)) !== undefined || inList(name(key))) return false; unknown.delete(key); return true; } catch { return false; }
    }
    // Throws when the Reset can't be noted, or the manager doesn't name what it has: then nothing has changed. And when
    // something could not be deleted: it is out of use, but still there.
    function reset() {
      const was = state(), put = values => [...counts, SINCE].forEach((key, index) => { GM_setValue(key, values[index]); if (number(key) !== values[index]) throw Error('Reset not counted'); });
      try { put([...was.slice(0, -1).map(value => value + 1), Math.max(Date.now(), was.at(-1) + 1)]); left(); } catch (error) { try { put(was); } catch {} throw error; }
      sweep(); if (left().length) throw Error('Something is left');
    }
    // name: what a value is called in the manager. resets: the number of the last Reset before the page loaded, 0 when there
    // was none. unread: that could not be read. missed: for a product that reads on its own and could not. onRefused: told of
    // every value that was not saved because of a Reset.
    return Object.freeze({ name, read, set, remove, names, sure, missed, reset, outdated, resets, unread: loaded === null, onRefused(run) { refused = run; } });
  }
  return Object.freeze({ open, copy });
})();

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

/* Sync: the same records on every device that has the same address entered, the address of the person's own sync service
   (service/). Without one it does nothing: nothing is compared, kept or sent.

   A change gets the time it was noticed at, and the later one wins everywhere (merge.js). A device that joins takes what the
   others have agreed on; what only it has is added. Every account has a state of its own: what this device last knew of it.
   Only the records of the account that is signed in are sent and taken; what else the service holds is nobody's removal here.

   ExpSync.create({ id, keep,
     route,                    where the service keeps this product's records, such as '/ward'
     part,                     the name of a second set of the same product: Dropper on Kick
     account(), waiting,       whose records they are, '' while nobody is known, and what is said meanwhile
     kinds,                    { name: { time(value), blank(value, id), fixed } }: the time a record brings along, if it has one;
                               whether it is only a default; and fixed: all ids there are, where the product alone knows them, so
                               that none is ever removed
     read(account),            what the product holds, { name: { id: value } }: without a kind it has nothing saved of, also when
                               it has a default for it, and null instead of it all while that can't be read or saved. What
                               keep could not read is noticed here
     write(account, values, differs)  saves what the devices agreed on, each kind from the oldest change to the newest; differs
                               names the kinds that are not as they were. False when something was not saved
     rows(), leads(), looked() rows of the product's own; whether this tab's report counts more than another's; called with every
                               look, and once when the address is gone }) */
const ExpSync = (() => {
  const { DELETED, plain, merge } = ExpMerge, FIRST_MS = 3000, LOOK_MS = 5000, SOON_MS = 2000, ANSWER_MS = 15000, LATE_MS = 5000, QUICK_MS = 2000, SLACK_MS = 100, REPORT_MS = 5 * 60 * 1000, QUIET_MS = 12 * 60 * 1000, AHEAD_MS = 24 * 60 * 60 * 1000, CLOCK_MS = 60 * 1000, REFUSED = 'The script manager refused to read or save.';
  const ADDRESS = /^https:\/\/[a-z0-9.-]+(:\d+)?(\/[\w.~-]+)*$/i, stamp = record => Number(record?.at) || 0;
  const sorted = value => Array.isArray(value) ? value.map(sorted) : plain(value) ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b) || JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('');
  // For a product that has lost what it had: that was not removed. The device joins anew, and everything comes back from the others.
  // False when something of it may still be there. The address and the device's number are read first: a list without one that is there
  // is no list (keep.js).
  const forget = (keep, id, part) => Boolean(keep.sure(() => { for (const what of ['address', 'device']) keep.read(`exp:v1:${id}-sync:${what}`); return keep.names(`exp:v1:${id}-sync:state${part ? '-' + part : ''}:`); })?.every(key => keep.remove(key)));

  function create(options) {
    const { id, keep, route, part, kinds, account } = options, name = what => `exp:v1:${id}-sync:${what}`, own = what => name(part ? `${what}-${part}` : what), product = part ? `${id}-${part}` : id;
    const address = () => String(keep.read(name('address'), '') || ''), place = user => `${own('state')}:${user}`;
    // ahead: by how much this device's clock is before the service's, as far as that is known. Every time given here is the service's.
    // timed: once that is known. due: when the next look is to be; woke: when one came long after that, because the page had been asleep.
    let stopped = true, busy = false, again = false, timer = 0, soon = 0, due = 0, woke = 0, seen = null, told = null, facts = null, ahead = 0, timed = false, fastest = QUICK_MS, self = '', reported = 0, changed = () => {};
    const clock = () => Date.now() - ahead;
    const say = (value, tone, sub) => { told = { value, tone, sub }; changed(); };

    // What the product holds, or null when something of it can't be read: what is missing then was not removed.
    const holds = user => keep.sure(() => options.read(user));
    // Compares what the product holds with what was last known. What is known already is newer than the copy it was made from, even
    // when this device's clock is slow. So is what was removed and is there again: somebody put it back, by an undo or an import.
    // Something new has the time it brings along; else the time of now, or next to none on a device that joins: there it must
    // not beat what the others have agreed on. Nothing comes from the future: a time that is more than most ahead was given while
    // a clock was wrong. That is looked at only when this one has just been compared; else it may be the one that is slow.
    function notice(user, most = Infinity) {
      const [held, saved] = keep.sure(() => [options.read(user), keep.read(place(user), null)]) || []; if (!held) return null;
      const joins = !plain(saved), state = joins ? {} : ExpKeep.copy(saved), now = clock(), after = record => Math.max(now, stamp(record) + 1);
      // The state is there, so a list of names without it is no list.
      if (!joins && !keep.names(place(user)).includes(place(user))) return null;
      let found = false;
      for (const [what, { time, blank, fixed }] of Object.entries(kinds)) {
        const kind = `${user}/${what}`, known = state[kind] ||= {}, have = held[what];
        // Nothing is saved where something was known. That is no removal, which leaves an empty record behind, but for example a Reset
        // of an older version that knows of no Sync. It is forgotten here, and comes back from the others.
        if (!have) { if (Object.keys(known).length) { state[kind] = {}; found = true; } continue; }
        for (const [key, value] of Object.entries(have)) {
          if (known[key] && same(known[key].value, value)) continue;
          const gone = state[DELETED]?.[`${kind} ${key}`];
          known[key] = { value, at: known[key] ? after(known[key]) : gone ? after(gone) : time ? Number(time(value)) || 0 : blank?.(value, key) ? 0 : joins ? 1 : now }; found = true;
        }
        if (!fixed) for (const key of Object.keys(known)) if (!Object.hasOwn(have, key)) { (state[DELETED] ||= {})[`${kind} ${key}`] = { id: `${kind} ${key}`, at: after(known[key]) }; delete known[key]; found = true; }
      }
      for (const group of Object.values(state)) for (const record of Object.values(group)) if (stamp(record) > now + most) { record.at = now; found = true; }
      found ||= joins; return !found || keep.set(place(user), state) ? { state, found } : null;
    }
    // Gives the product what was agreed on; of what is fixed only what this version knows, the rest belongs to a newer one. What
    // the product made of it is what is known from now on, so that it does not look like a change made here. When something was
    // not saved or not removed nothing is remembered, and the next time tries again.
    function take(user, records) {
      const before = holds(user), names = Object.keys(kinds); if (!before) return false;
      const agreed = what => Object.entries(records[`${user}/${what}`] || {}).filter(([key]) => !kinds[what].fixed || kinds[what].fixed.includes(key)).sort(([a, one], [b, other]) => stamp(one) - stamp(other) || (a < b ? -1 : 1));
      const values = Object.fromEntries(names.map(what => [what, Object.fromEntries(agreed(what).map(([key, record]) => [key, record.value]))])), differs = names.filter(what => !same(before[what] || {}, values[what]));
      if (differs.length && !options.write(user, values, differs)) return false;
      const held = differs.length ? holds(user) : before; if (!held) return false;
      if (differs.some(what => Object.keys(held[what] || {}).some(key => !Object.hasOwn(values[what], key)))) return false;
      for (const what of differs) for (const [key, record] of agreed(what)) if (Object.hasOwn(held[what] || {}, key)) record.value = held[what][key];
      return keep.set(place(user), records);
    }
    // From outside: of this account only. A time more than a day ahead would win for good, and what is fixed can't be removed.
    function sane(records, user) {
      const latest = clock() + AHEAD_MS, mine = name => name.startsWith(user + '/'), stays = key => Object.entries(kinds).some(([what, { fixed }]) => fixed && key.slice(0, key.indexOf(' ')).endsWith('/' + what));
      return Object.fromEntries(Object.entries(plain(records) ? records : {}).filter(([kind, group]) => plain(group) && (kind === DELETED || mine(kind))).map(([kind, group]) =>
        [kind, Object.fromEntries(Object.entries(group).filter(([key, record]) => Number.isFinite(record?.at) && record.at >= 0 && record.at <= latest && (kind === DELETED ? mine(key) && !stays(key) : record.value !== undefined)))]));
    }

    // For a file there is no other clock to compare with. A time more than a day ahead would not be taken by anybody.
    function known(user) { const now = user && notice(user, AHEAD_MS); if (!now) throw Error(user ? REFUSED : options.waiting); return now; }
    // A page that was asleep gets an old answer, or its next timer, before it has heard of what other tabs have saved since. It would
    // save what it knew before over that. So it does nothing with it, and looks and asks again a moment later.
    const late = time => Date.now() - time > LATE_MS, wakes = () => { const slept = Boolean(due) && late(due); if (slept) woke = Date.now(); due = 0; return slept; };
    const ask = (method, where, data) => { let limit = 0; return new Promise((resolve, reject) => {
      const since = Date.now(), ends = run => value => late(since + ANSWER_MS) && (since < woke || due && late(due)) ? reject(Object.assign(Error('Asleep'), { asleep: true })) : run(value);
      // A script manager that was started again meanwhile says nothing any more, not even that the time is up.
      limit = setTimeout(ends(() => reject(Error('Timed out'))), ANSWER_MS + LATE_MS);
      GM_xmlhttpRequest({ method, url: address() + where, data, headers: { 'Content-Type': 'application/json' }, anonymous: true, timeout: ANSWER_MS,
        onload: ends(({ status, responseText }) => { fastest = Math.min(fastest, Date.now() - since); try { if (status !== 200) throw Error('Status ' + status); resolve(JSON.parse(responseText)); } catch (error) { reject(error); } }), onerror: ends(() => reject(Error('Not reached'))), ontimeout: ends(() => reject(Error('Timed out'))) });
    }).finally(() => clearTimeout(limit)); }, post = (what, body) => ask('POST', route + what, JSON.stringify(body));
    // The service's time, before anything is noticed or saved. A page hears of what other tabs have saved before it gets the answer to
    // what it asked later, as long as it is awake. An answer that took longer than the fastest on this page may have waited for a page
    // that slept or stood still, however shortly; so it asks again.
    // shortcut: the fifth answer counts, however long it took, and the fastest is measured anew: the connection has become a slower one.
    async function time() { for (let tries = 1; ; tries++) { const since = Date.now(), answer = await ask('GET', '/'); if (Date.now() - since < fastest + SLACK_MS) return answer; if (tries === 5) { fastest = Infinity; return answer; } } }
    const refused = () => say('Not Saved', 'bad', REFUSED);
    async function sync() {
      const user = account(), home = address(); if (stopped || !home) return;
      if (!user) return say('Waiting', 'warn', options.waiting);
      if (busy) { again = true; return; }
      busy = true;
      // After an answer: what time the service has, and whether it is still about the same account and address.
      function current({ now }) {
        const off = Date.now() - now; ahead = Math.abs(off) > CLOCK_MS ? off : 0; timed = true;
        if (stopped || !address()) return false;
        if (account() === user && address() === home) return true;
        again = true; return false;
      }
      try {
        // Its time first: what has changed here gets one now, and nobody knows how long this clock has been wrong.
        if (!current(await time())) return;
        const before = notice(user, CLOCK_MS); if (!before) return refused();
        const answer = await post('/sync', { records: before.state }); if (!plain(answer?.records)) throw Error('Not a sync service');
        if (!current(await time())) return;
        // The product may have saved something meanwhile. The service has everything that was sent, so of two with the same time
        // its record counts: all devices end up with the same one.
        const now = notice(user, CLOCK_MS); if (!now || !take(user, merge(sane(answer.records, user), now.state, clock()).records)) return refused();
        if (now.found) again = true;
        say('Synced ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
      } catch ({ asleep }) {
        if (asleep) { again = true; return; }
        if (account() === user) notice(user); say('Not Reached', 'bad', 'This device keeps working on its own.');
      }
      finally { busy = false; if (again) { again = false; later(); } }
    }
    function later() { clearTimeout(soon); soon = setTimeout(sync, SOON_MS); }

    // The report Diagnostics shows, for the service to keep: at most every five minutes for the device, whichever tab it is from.
    // Where one tab counts more than the others, these send theirs only once that one has gone quiet.
    async function report(now = false) {
      const age = Date.now() - (reported || Number(keep.read(own('reported'), 0)) || 0), every = options.leads?.() === false ? QUIET_MS : REPORT_MS;
      if (stopped || !address() || !now && age >= 0 && age < every) return;
      reported = keep.set(own('reported'), Date.now()) ? 0 : Date.now();
      try { await post('/diagnostics', { device: device(), label: label(), account: account(), report: facts() }); } catch { /* the next one is not far */ }
    }
    // The same one for as long as the page is open, also where it can't be saved: else this device would take itself for another.
    function device() {
      if (!self) { self = String(keep.read(name('device'), '')); if (!/^[a-z0-9]{16,32}$/.test(self)) keep.set(name('device'), self = random()); }
      return self;
    }
    const chosen = () => String(keep.read(name('device-name'), '') || '');
    function kindOfDevice() { const agent = navigator.userAgent || ''; return /iPad/.test(agent) || /Macintosh/.test(agent) && navigator.maxTouchPoints > 1 ? 'iPad' : (agent.match(/iPhone|Android|Windows|Macintosh|CrOS|Linux/) || ['Unknown'])[0]; }
    const label = () => chosen() || kindOfDevice();

    // Changes are looked for while the page is on screen; the first time, and when somebody else has signed in, in any case. Not while the
    // service is being asked for its time for the first time: a change would get the time of a clock that may be wrong.
    function look() {
      clearTimeout(timer); timer = 0; options.looked?.(); if (stopped) return;
      if (!address()) { if (told) { told = null; changed(); } return; }
      const slept = wakes(), next = slept ? FIRST_MS : LOOK_MS; due = Date.now() + next; timer = setTimeout(look, next); const user = account();
      if (user !== seen) { seen = user; sync(); } else if (!slept && !document.hidden && user && (timed || !busy) && notice(user)?.found) later();
      if (!document.hidden || options.leads?.()) report();
    }
    // Shown again, or given an address: at once.
    const afresh = () => { wakes(); seen = null; look(); }, shown = () => { if (!document.hidden) afresh(); };

    return Object.freeze({
      get address() { return stopped ? '' : address(); }, get status() { return told || { value: address() ? 'On' : 'Off' }; }, get chosen() { return chosen(); }, get kindOfDevice() { return kindOfDevice(); },
      rows: () => address() && options.rows?.() || [], post, report, device, label,
      // Only a person changes where the records go: a page can send events of its own to the field.
      use(text, event) {
        if (!event?.isTrusted) return;
        const typed = String(text).trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), next = typed && 'https://' + typed;
        if (next && !ADDRESS.test(next)) return say('Not an Address', 'bad');
        if (!(next ? keep.set(name('address'), next) : keep.remove(name('address')))) return refused();
        told = null; afresh();
      },
      call(text) { const next = String(text).replace(/\s+/g, ' ').trim().slice(0, 30); if (next) keep.set(name('device-name'), next); else keep.remove(name('device-name')); },
      // The same records as a file, for devices without a service. True when it brought something new.
      write() { return { product, records: known(account()).state }; },
      read(file) {
        const user = account(), now = known(user);
        if (!plain(file?.records)) throw Error('This is not a sync file.');
        if (file.product !== product) throw Error('This sync file is from another product or site.');
        const next = merge(now.state, sane(file.records, user), clock()); if (!take(user, next.records)) throw Error(REFUSED);
        if (address()) later(); return next.changed;
      },
      start(wired) { ({ report: facts, changed } = wired); stopped = false; document.addEventListener('visibilitychange', shown); timer = setTimeout(look, FIRST_MS); },
      stop() { stopped = true; clearTimeout(timer); clearTimeout(soon); document.removeEventListener('visibilitychange', shown); },
    });
  }
  return Object.freeze({ create, forget });
})();

/* What happens on a page after it has loaded. onAddress tells about every change of the address, whoever made it: sites
   change it without loading a page. onChange tells which elements got or lost children. */
const ExpPage = (() => {
  function onAddress(callback) {
    const undo = []; let last = location.href;
    const look = () => { if (location.href === last) return; last = location.href; callback(last); };
    const on = (target, type) => { target.addEventListener(type, look); undo.push(() => target.removeEventListener(type, look)); };
    on(globalThis, 'popstate'); on(globalThis, 'hashchange');
    // The page's own calls are only seen here: a script manager may keep the script apart from the page.
    if (globalThis.navigation) on(navigation, 'currententrychange');
    else for (const name of ['pushState', 'replaceState']) {
      const original = history[name], wrapped = function (...args) { const result = Reflect.apply(original, this, args); look(); return result; };
      history[name] = wrapped; undo.push(() => { if (history[name] === wrapped) history[name] = original; });
    }
    return () => { for (const step of undo.splice(0)) step(); };
  }
  // In batches of at most 32, and after 8 ms of work the page gets a turn: one task with a whole page's changes froze
  // Reddit for seconds. Changes inside our own elements, or of nothing but them, are not told.
  function onChange(callback) {
    const WAIT = 60, BATCH = 32, WORK = 8, changed = new Set(), own = node => node.nodeType === 1 && node.dataset?.expOwned === '1'; let timer = 0;
    function tell() {
      const from = performance.now(); timer = 0;
      while (changed.size) {
        const roots = []; for (const node of changed) { changed.delete(node); if (node.isConnected) roots.push(node); if (roots.length === BATCH) break; }
        if (roots.length) callback(roots);
        if (changed.size && performance.now() - from >= WORK) { timer = setTimeout(tell, 0); return; }
      }
    }
    const observer = new MutationObserver(records => {
      for (const { target, addedNodes, removedNodes } of records) if (target.nodeType === 1 && !target.closest('[data-exp-owned="1"]') && ![...addedNodes, ...removedNodes].every(own)) changed.add(target);
      if (changed.size && !timer) timer = setTimeout(tell, WAIT);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    return () => { observer.disconnect(); clearTimeout(timer); changed.clear(); };
  }
  return Object.freeze({ onAddress, onChange });
})();

/* Puts a stylesheet on a page in whichever way the site and the browser allow: through the script manager, as a constructed
   sheet, or as a plain element. A site's rules can drop a sheet without an error, so each way first has to colour a probe. */
const ExpStyle = (() => {
  // Where a script runs apart from the page (Firefox), only the page's own window takes a constructed sheet.
  const view = () => { try { if (typeof unsafeWindow !== 'undefined' && unsafeWindow?.document) return unsafeWindow; } catch {} return window; };
  function shows(token) {
    const probe = document.createElement('span'); probe.setAttribute('data-' + token, ''); (document.body || document.documentElement).append(probe);
    const seen = getComputedStyle(probe).color === 'rgb(1, 2, 3)'; probe.remove(); return seen;
  }
  function element(make, text) {
    let node = make(text); if (!node) return null;
    const own = () => { node.dataset.expOwned = '1'; }; own();
    return { set(next) { try { node.textContent = next; } catch { const old = node; node = make(next); own(); old.remove(); } }, on: () => node.isConnected, remove() { node.remove(); } };
  }
  function constructed(text) {
    const page = view(), sheet = new page.CSSStyleSheet(), list = () => [...document.adoptedStyleSheets];
    const put = sheets => { try { document.adoptedStyleSheets = sheets; } catch { Object.getOwnPropertyDescriptor(page.Document.prototype, 'adoptedStyleSheets').set.call(document, sheets); } };
    const set = next => { try { sheet.replaceSync(next); } catch { page.Function('sheet', 'text', 'sheet.replaceSync(text)')(sheet, next); } };
    set(text); put([...list(), sheet]);
    return { set, on: () => list().includes(sheet), remove() { put(list().filter(one => one !== sheet)); } };
  }
  const plain = text => { const node = document.createElement('style'); node.textContent = text; document.documentElement.append(node); return node; };
  const WAYS = [
    text => typeof GM_addElement === 'function' && element(next => GM_addElement(document.documentElement, 'style', { textContent: next }), text),
    text => typeof GM_addStyle === 'function' && element(next => GM_addStyle(next), text),
    constructed, text => element(plain, text),
  ];
  // Returns { text, active(), remove() }; text can be set.
  function add(css) {
    let text = String(css || ''), live = null;
    const token = 'exp' + Math.random().toString(36).slice(2, 10), probed = `${text}\n[data-${token}]{color:rgb(1, 2, 3)!important}`;
    for (const way of WAYS) { live = null; try { live = way(probed) || null; if (live && shows(token)) break; } catch {} try { live?.remove(); } catch {} live = null; }
    if (live) live.set(text); else live = element(plain, text);
    return Object.freeze({ get text() { return text; }, set text(next) { text = String(next || ''); live.set(text); }, active: () => live.on(), remove: () => live.remove() });
  }
  return Object.freeze({ add });
})();

/* The colours a product gives its site: the menu's charcoal, with the product's own colour shaded so that it can be read (4.5:1)
   on the page, on panels and on raised parts. System follows the device while it is chosen. */
const ExpSiteColors = (() => {
  const CHARCOAL = Object.freeze({
    light: Object.freeze({ bg: '#dcdad7', panel: '#ebe9e6', raised: '#d2cfcb', inset: '#d8d5d1', line: '#86807a', text: '#1c1a19', muted: '#57524d', onAccent: '#ffffff' }),
    dark: Object.freeze({ bg: '#141416', panel: '#1d1d20', raised: '#29292d', inset: '#0f0f11', line: '#6c6c74', text: '#ececee', muted: '#a8a8ae', onAccent: '#141416' }),
  });
  const ACCENT = Object.freeze({ dropper: Object.freeze({ light: '#7529d2', dark: '#ae74f6' }), ward: Object.freeze({ light: '#0c653e', dark: '#1fbf7a' }), thread: Object.freeze({ light: '#a62d00', dark: '#ff5414' }) });
  const device = () => matchMedia('(prefers-color-scheme: dark)');
  // choice: light or dark; anything else is the device's.
  function sitePalette(choice, product) {
    const id = choice === 'light' || choice === 'dark' ? choice : 'system', mode = id !== 'system' ? id : device().matches ? 'dark' : 'light';
    return { ...CHARCOAL[mode], accent: ACCENT[product][mode], id, mode };
  }
  // css(palette, scope) returns the styles; scope is a selector that only matches while they are wanted.
  function createSiteColors({ product, css }) {
    const root = document.documentElement, scope = `html[data-exp-site-colors="${product}"]`; let choice = 'system', watching = null, style = null;
    function paint() {
      const palette = sitePalette(choice, product), text = css(palette, scope);
      if (!style?.isConnected) { style = document.createElement('style'); style.id = 'exp-site-colors-' + product; style.dataset.expOwned = '1'; (document.head || root).append(style); }
      if (style.textContent !== text) style.textContent = text;
      root.dataset.expSiteColors = product; root.dataset.expSitePalette = 'charcoal-' + palette.mode;
    }
    const follow = () => { if (choice === 'system') paint(); };
    return Object.freeze({
      apply(next) { choice = next; if (!watching) { watching = device(); watching.addEventListener('change', follow); } paint(); },
      clear() { watching?.removeEventListener('change', follow); watching = null; style?.remove(); style = null; if (root.dataset.expSiteColors === product) { delete root.dataset.expSiteColors; delete root.dataset.expSitePalette; } },
    });
  }
  return Object.freeze({ sitePalette, createSiteColors });
})();

/* Where a closed menu may sit: clear of what a site keeps in place, such as a chat button or the buttons in its header.
   What scrolls under it is not avoided, or it would jump around while the page scrolls. */
const ExpPlace = (() => {
  const CONTROL = 'a[href],button,input,select,textarea,summary,iframe,[role=button],[role=link],[role=menuitem],[role=tab]';
  const CLEAR = 8, STEP = 16;
  const up = node => node.parentElement || (node.parentNode instanceof ShadowRoot ? node.parentNode.host : null);

  // The control at a point, if it stays there while the page scrolls.
  function pinnedAt(x, y, own) {
    let hit = document.elementsFromPoint(x, y).find(node => node !== document.documentElement && node !== document.body && node !== own);
    // A widget in an open shadow root (Allbirds' "Shop Deals") hit-tests as its host: look inside.
    for (let depth = 0, inner; hit?.shadowRoot && depth < 4 && (inner = hit.shadowRoot.elementsFromPoint(x, y).find(node => node.getRootNode() === hit.shadowRoot)); depth++) hit = inner;
    let control = hit; while (control && !control.matches(CONTROL)) control = up(control);
    if (!control) return null;
    let scrolls = false;
    for (let node = control; node && node !== document.body && node !== document.documentElement; node = up(node)) {
      if (node.matches('[role=banner]') || node.matches('header') && !node.parentElement?.closest('article,aside,main,nav,section')) return control;
      const style = getComputedStyle(node), scroller = node !== control && /auto|scroll/.test(style.overflowY) && node.scrollHeight > node.clientHeight;
      // An app that scrolls inside a container covering the whole window: its content is the page.
      if (scroller && node.clientWidth >= innerWidth * .9 && node.clientHeight >= innerHeight * .9) return null;
      scrolls ||= scroller;
      if (style.position === 'fixed') return control;
      // A sticky bar stays put; a tall sticky column (Reddit's sidebar) is page content.
      if (style.position === 'sticky') return node.getBoundingClientRect().height <= innerHeight * .25 ? control : null;
    }
    // A window that never scrolls (Twitch signed out) keeps everything outside its scrolling containers in place.
    const page = document.scrollingElement || document.documentElement;
    return !scrolls && page.scrollHeight <= page.clientHeight + 1 ? control : null;
  }
  // Each sample is a full hit test, so the grid is as coarse as the smallest control worth avoiding allows.
  function controlsUnder(box, own) {
    const found = new Set();
    for (let y = box.top; y <= box.bottom; y += STEP) for (let x = box.left; x <= box.right; x += STEP) if (x >= 0 && y >= 0 && x < innerWidth && y < innerHeight) { const control = pinnedAt(x, y, own); if (control) found.add(control); }
    return [...found].map(node => node.getBoundingClientRect()).filter(rect => rect.width && rect.height);
  }
  // How far a box in the window has to move up (negative) or down to be clear of them: as little as possible, and 0 when it
  // is clear already or there is no such place. own: the element whose place this is; known: boxes a product knows of itself.
  function shift({ left, top, right, bottom }, own, known = []) {
    const wide = { left: left - CLEAR, right: right + CLEAR }, at = by => ({ ...wide, top: top - CLEAR + by, bottom: bottom + CLEAR + by });
    const hits = (by, all) => all.some(box => box.left < wide.right && box.right > wide.left && box.top < at(by).bottom && box.bottom > at(by).top);
    const free = (by, all) => top + by >= CLEAR && bottom + by <= innerHeight - CLEAR && !hits(by, all);
    let blockers = [...known], by = 0;
    for (let round = 0; round < 4; round++) {
      const more = controlsUnder(at(by), own); if (!more.length && !hits(by, known)) return by;
      blockers = blockers.concat(more);
      const places = blockers.flatMap(box => [Math.floor(box.top - bottom - CLEAR), Math.ceil(box.bottom - top + CLEAR)]).filter(next => free(next, blockers));
      if (!places.length) return 0;
      by = places.reduce((best, next) => Math.abs(next) < Math.abs(best) ? next : best);
    }
    return by;
  }
  // Such buttons come and go after a page has loaded. check() runs once changes and scrolling pause, and at most every two
  // seconds while they go on (an endless feed never pauses). It returns whether it found something new: a page that keeps
  // changing but gives the same answer is asked less and less often, down to every four seconds.
  function watch(check) {
    const PAUSE = 300, LIMIT = 2000, REST = 4000;
    let timer = 0, changed = 0, since = 0, last = -REST, gap = 0;
    const poke = () => { changed = performance.now(); if (!timer) { since = changed; timer = setTimeout(look, Math.max(PAUSE, last + gap - changed)); } };
    const look = () => {
      const now = performance.now(), wait = Math.min(changed + PAUSE, since + LIMIT) - now;
      if (wait > 1) { timer = setTimeout(look, wait); return; }
      // A hidden page is not measured at all; its next change after it is shown again is.
      timer = 0; if (document.hidden) return;
      last = now; gap = check() ? 0 : Math.min(REST, Math.max(1000, gap * 2));
    };
    const observer = new MutationObserver(poke); observer.observe(document.documentElement, { childList: true, subtree: true });
    addEventListener('scroll', poke, { passive: true, capture: true }); addEventListener('resize', poke);
    poke();
    return () => { clearTimeout(timer); observer.disconnect(); removeEventListener('scroll', poke, { capture: true }); removeEventListener('resize', poke); };
  }
  return Object.freeze({ shift, watch });
})();

/* The menu: one object per product. Its closed form (Dropper's card, an edge tab) is the top of the open menu, and
   messages are drawers of the same object. A product describes what is in it; only this file touches its DOM.

   describe(state) returns { title, sub, percent, quick, card, drawers }. The state is one of open, tab, card (the top with the
   card's details), line (the top alone) and none; closed() chooses among the last four.
   quick    { icon, label, press }                a button in the top itself, while the menu is closed
   card     { big, small, state, tone, buttons }
   drawer   { id, name, icon, live, rows }        rows may be a function: it is only asked while the drawer is open
   row      { kind, id, label, … }, one of
     switch  on, set(on)                           pick   value, options [value | [value, label]], set(value)
     field   value, placeholder, number, set(text, event)  find   value, placeholder, set(text) with every key
     line    sub, value, tone, bar (0 to 1), buttons; with options (they may be a function) and set(value) the value is a choice
     more    a line with rows and open: its details unfold
     wide    buttons                               text   value, to read and select
     gap
   button   { id, label, tone, press(), disabled, pressed } */
const ExpMenu = (() => {
  const ICONS = Object.freeze({
    gift: '<path d="M4 9h16v3H4zM5.5 12v8h13v-8M12 9v11M12 9C9 9 7.5 7.8 7.5 6.200S9.700 4 12 9c2.300-5 4.500-4.400 4.500-2.800S15 9 12 9Z"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h9M17 17h3M13 5v4M7 10v4M13 15v4"/>',
    pen: '<path d="M5 19l1-4L16.500 4.500l3 3L9 18l-4 1ZM14.500 6.500l3 3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v3M12 17.500v3M3.500 12h3M17.500 12h3M6 6l2.100 2.100M15.900 15.900 18 18M18 6l-2.100 2.100M8.100 15.900 6 18"/>',
    shield: '<path d="M12 3.500 19 6v5.500c0 4.300-2.900 7.400-7 9-4.100-1.600-7-4.700-7-9V6l7-2.500Z"/>',
    bag: '<path d="M5.500 8.500h13l-.800 11.500H6.300L5.500 8.500ZM9 8.500V7a3 3 0 0 1 6 0v1.500"/>',
    feed: '<path d="M4.500 5h15v14h-15zM8 9h8M8 12h8M8 15h5"/>',
    book: '<path d="M12 6.500C10 5 7.500 4.500 4 4.500v13c3.500 0 6 .500 8 2 2-1.500 4.500-2 8-2v-13c-3.500 0-6 .500-8 2Zm0 0v13"/>',
    funnel: '<path d="M4 5h16l-6.200 7.500V19l-3.600-2v-4.500L4 5Z"/>',
    notes: '<path d="M6 3.500h12v17H6zM9 8h6M9 12h6M9 16h4"/>',
    chat: '<path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-6.500L8.500 19.500V16H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5Z"/>',
    unchat: '<path d="M7.500 5H19a1.500 1.500 0 0 1 1.500 1.500v8c0 .8-.6 1.400-1.300 1.500M15 16h-2.500L8.500 19.500V16H5a1.500 1.500 0 0 1-1.500-1.500v-8c0-.4.200-.8.400-1M4 3l16 17"/>',
    heart: '<path d="M12 20C5 15.500 3.500 12 3.500 9A4.500 4.500 0 0 1 12 6.700 4.500 4.500 0 0 1 20.500 9c0 3-1.500 6.500-8.500 11Z" fill="currentColor" stroke="none"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
  });
  const MESSAGE_MS = 30000;
  let pulls = 0;

  // One of our own drawings, element by element: some pages allow scripts no markup.
  function drawn(markup) {
    const all = document.createDocumentFragment(), into = [all];
    for (const [, end, tag, attributes, single, words] of markup.matchAll(/<(\/?)([\w-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g)) {
      if (end) into.pop();
      else if (!tag) { if (words.trim()) into.at(-1).append(words); }
      else {
        const node = document.createElementNS('http://www.w3.org/2000/svg', tag); into.at(-1).append(node); if (!single) into.push(node);
        for (const [, name, value] of attributes.matchAll(/([\w:-]+)="([^"]*)"/g)) if (name !== 'xmlns') node.setAttribute(name, value);
      }
    }
    return all.firstElementChild;
  }
  const icon = name => drawn(`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`);
  // A cup pull like on an apothecary's chest: back plate, cup, and the shadow under its lip.
  const pull = () => { const id = 'pull' + ++pulls; return drawn(`<svg class="pull" viewBox="0 0 32 14" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--r1)"/><stop offset=".22" stop-color="var(--r2)"/><stop offset=".48" stop-color="var(--r4)"/><stop offset=".6" stop-color="var(--r2)"/><stop offset="1" stop-color="var(--r5)"/></linearGradient></defs><path class="lip" d="M3.500 6.500h25c0 4.200-4.800 6.700-12.500 6.700S3.500 10.700 3.500 6.500Z"/><path class="cup" fill="url(#${id})" d="M2.500.8h27c.7 0 1.200.5 1.200 1.200v1.200c0 5-5.400 7.900-14.700 7.900S1.300 8.200 1.300 3.200V2C1.300 1.300 1.800.8 2.500.8Z"/><path class="glint" d="M4 2.300h24"/></svg>`); };
  const el = (tag, className = '', ...children) => { const node = document.createElement(tag); if (className) node.className = className; if (tag === 'button') node.type = 'button'; node.append(...children); return node; };
  // Every write is compared first: the menu is described again on each change, and most of it stays the same.
  const text = (node, value) => { const next = String(value ?? ''); if (node.textContent !== next) node.textContent = next; };
  const attribute = (node, name, value) => { if (value == null || value === false) { if (node.hasAttribute(name)) node.removeAttribute(name); } else if (node.getAttribute(name) !== String(value)) node.setAttribute(name, value); };
  const hide = (node, hidden) => { if (node.hidden !== Boolean(hidden)) node.hidden = Boolean(hidden); };
  const named = (node, id) => attribute(node, 'id', id || null);

  // Keeps the children of a parent in step with a list of descriptions, reusing what is there.
  function sync(parent, items, keyOf, build, update) {
    const have = new Map([...parent.children].map(node => [node.expKey, node])), used = new Map();
    let at = parent.firstElementChild;
    for (const item of items) {
      let key = keyOf(item); const count = used.get(key) || 0; used.set(key, count + 1); if (count) key += ' ' + count;
      let node = have.get(key);
      if (node) have.delete(key); else { node = build(item); node.expKey = key; }
      node.expItem = item;
      if (node === at) at = at.nextElementSibling; else parent.insertBefore(node, at);
      update(node, item);
    }
    for (const node of have.values()) node.remove();
  }

  const syncButtons = (parent, buttons = []) => sync(parent, buttons.filter(Boolean), button => button.id || button.label, () => el('button', 'btn'), (node, button) => {
    text(node, button.label); named(node, button.id); attribute(node, 'data-tone', button.tone); attribute(node, 'aria-pressed', button.pressed == null ? null : String(Boolean(button.pressed)));
    attribute(node, 'aria-label', button.name); if (node.disabled !== Boolean(button.disabled)) node.disabled = Boolean(button.disabled);
  });

  // The words, value and progress a line and the summary of its details share.
  const LINE = row => [el('span', 'words', el('span'), el('small')), row.options ? CHOICE() : el('em'), el('span', 'btns'), el('i', 'bar', el('i'))];
  const CHOICE = () => el('label', 'pick', el('b'), el('select'));
  function fill(select, list) {
    const options = list.map(option => Array.isArray(option) ? option : [option, option]), listed = JSON.stringify(options);
    if (select.expOptions !== listed) { select.replaceChildren(...options.map(([value, name]) => new Option(name, value))); select.expOptions = listed; }
    return options;
  }
  function updateChoice(node, row, name) {
    const [shown, select] = node.children, later = typeof row.options === 'function';
    // A list given as a function is long: it is filled in when someone goes for it, and stays while they are at it.
    const options = !later ? fill(select, row.options) : select.getRootNode().activeElement === select ? [] : fill(select, [row.value]);
    if (select.value !== String(row.value)) select.value = row.value;
    text(shown, options.find(([value]) => String(value) === String(row.value))?.[1] ?? row.value); attribute(select, 'aria-label', name); named(select, row.id);
    if (select.disabled !== Boolean(row.disabled)) select.disabled = Boolean(row.disabled);
  }
  function updateLine(node, row) {
    const [words, value, buttons, bar] = node.children;
    text(words.firstChild, row.label); text(words.lastChild, row.sub); hide(words.lastChild, !row.sub);
    if (row.options) updateChoice(value, row, row.name || row.label);
    else { text(value, row.value); hide(value, row.value == null || row.value === ''); attribute(value, 'data-tone', row.tone); }
    syncButtons(buttons, row.buttons); hide(buttons, !row.buttons?.length);
    hide(bar, row.bar == null); if (row.bar != null) { const width = Math.round(Math.max(0, Math.min(1, row.bar)) * 1000) / 10 + '%'; if (bar.firstChild.style.width !== width) bar.firstChild.style.width = width; }
  }

  // What is being typed stays until it is done, or belongs to nobody any more: forget, or a row with another owner. Then the field shows
  // what was saved.
  const typed = (input, row) => { if (input.expOwner !== row.owner) { input.expOwner = row.owner; input.expTyping = false; } if (!input.expTyping && input.value !== String(row.value ?? '')) input.value = row.value ?? ''; };

  const KINDS = {
    gap: { build: () => el('div', 'gap'), update() {} },
    switch: {
      build: () => { const button = el('button', 'sw', el('i')); button.setAttribute('role', 'switch'); return el('div', 'row', el('span'), button); },
      update(node, row) {
        const [label, button] = node.children;
        text(label, row.label); attribute(button, 'aria-label', row.label); attribute(button, 'aria-checked', String(Boolean(row.on))); named(button, row.id);
        if (button.disabled !== Boolean(row.disabled)) button.disabled = Boolean(row.disabled);
      },
    },
    pick: {
      build: () => el('div', 'row', el('span'), CHOICE()),
      update(node, row) { text(node.firstChild, row.label); updateChoice(node.lastChild, row, row.label); },
    },
    field: {
      build: () => el('div', 'row', el('span'), el('input')),
      update(node, row) {
        const [label, input] = node.children;
        text(label, row.label); attribute(input, 'aria-label', row.label); attribute(input, 'placeholder', row.placeholder); attribute(input, 'inputmode', row.number ? 'numeric' : null); attribute(input, 'class', row.number ? 'num' : null); named(input, row.id);
        typed(input, row);
      },
    },
    find: {
      build: () => { const input = el('input'); input.type = 'search'; return el('div', 'row find', input); },
      update(node, row) {
        const input = node.firstChild;
        attribute(input, 'aria-label', row.label || row.placeholder); attribute(input, 'placeholder', row.placeholder); named(input, row.id);
        typed(input, row);
      },
    },
    line: { build: row => el('div', 'row line', ...LINE(row)), update(node, row) { updateLine(node, row); if (!row.options) named(node, row.id); } },
    wide: { build: () => el('div', 'row wide'), update(node, row) { syncButtons(node, row.buttons); } },
    text: { build: () => { const node = el('pre', 'row text'); node.tabIndex = 0; return node; }, update(node, row) { text(node, row.value); named(node, row.id); } },
    more: {
      build: row => {
        const summary = el('summary', 'row line', ...LINE({})), rows = el('div', 'rows'), node = el('details', 'more', summary, rows);
        node.open = Boolean(row.open);
        node.addEventListener('toggle', () => { drawMore(node); node.dispatchEvent(new CustomEvent('exp-menu-height', { bubbles: true })); });
        return node;
      },
      update(node, row) { updateLine(node.firstChild, row); named(node, row.id); drawMore(node); },
    },
  };
  const drawMore = node => { if (node.open) drawRows(node.lastChild, node.expItem.rows); };
  const drawRows = (parent, rows) => sync(parent, (typeof rows === 'function' ? rows() : rows || []).filter(Boolean), row => row.kind + (row.options ? '? ' : ' ') + (row.id || row.label || row.placeholder || ''), row => KINDS[row.kind].build(row), (node, row) => KINDS[row.kind].update(node, row));

  // options: { name, mark, describe(state), closed(), place(unit, state): true when it sits somewhere else now, onState(state), drawer, onDrawer(id), actions: [{ icon, label, press }] }
  function create(options) {
    const grip = el('button', 'grip'), mark = el('span', 'mark'), name = el('span'), sub = el('small'), ruler = el('i', 'ruler'), title = el('h2', '', name, sub, ruler), percent = el('b'), actions = el('span', 'acts');
    const quick = el('button', 'quick', el('span')), head = el('header', 'head', grip, mark, title, el('span', 'swap', el('span', 'shut', quick, percent, pull()), actions));
    const edge = el('i', 'bar edge', el('i')), minutes = el('span', 'min', el('b'), el('span')), state = el('em', 'state'), cardButtons = el('span', 'btns');
    const fold = (name, child) => el('div', 'fold ' + name, el('div', '', child));
    const card = fold('f-card', el('section', 'card', minutes, state, cardButtons)), slot = el('div', 'drawers'), drawers = el('div', 'drawers'), messages = fold('f-msg', slot), all = fold('f-menu', drawers);
    const unit = el('article', 'unit', el('div', 'in', head, edge, el('div', 'scroll', card, messages, all)));
    unit.setAttribute('aria-label', options.name); edge.setAttribute('role', 'progressbar'); edge.setAttribute('aria-label', 'Progress');
    let opened = false, shown = null, openDrawer = options.drawer || null, message = null, timer = 0, left = 0, since = 0, measured = '';

    mark.append(typeof options.mark === 'string' ? drawn(options.mark) : options.mark);
    for (const action of [...(options.actions || []), { icon: 'close', label: 'Close Menu', press: () => close(true) }]) {
      const button = el('button', '', icon(action.icon)); button.setAttribute('aria-label', action.label); button.expItem = action; actions.append(button);
    }

    const place = () => options.place?.(unit, unit.dataset.state);
    const choose = id => { openDrawer = id; options.onDrawer?.(id); };
    // How high all of it is once it has unfolded, whatever the window has room for.
    const height = () => [[card, !card.hidden && /card|open/.test(unit.dataset.state)], [messages, unit.hasAttribute('data-msg')], [all, opened]].reduce((sum, [part, out]) => sum + (out ? part.firstElementChild.scrollHeight : 0), 3 + parseFloat(getComputedStyle(unit).getPropertyValue('--head')) + edge.offsetHeight);
    const form = () => opened ? 'open' : options.closed?.() || 'tab';
    function setState() {
      const next = form(), changed = unit.dataset.state !== next;
      if (changed) unit.dataset.state = next;
      attribute(grip, 'aria-label', (opened ? 'Close ' : 'Open ') + options.name + ' Menu'); attribute(grip, 'aria-expanded', String(opened));
      return changed;
    }
    // A name too long for one line gets two, except where the top is a single line. Measured only when something of it has changed.
    function wrap() {
      const now = [unit.dataset.state, name.textContent, percent.textContent, quick.hidden, unit.dataset.size, unit.style.getPropertyValue('--w')].join('|'); if (now === measured || !name.clientWidth) return; measured = now;
      const wide = node => node.getBoundingClientRect().width, long = wide(ruler) > wide(name); if (long !== unit.hasAttribute('data-long')) { unit.toggleAttribute('data-long', long); place(); }
    }
    // The page has changed around it: another place, or another closed form.
    const settle = () => { if (form() !== unit.dataset.state || place()) update(); else wrap(); };
    function update() {
      const changed = setState(); shown = options.describe(unit.dataset.state);
      text(name, shown.title || options.name); text(ruler, name.textContent); text(sub, shown.sub); hide(sub, !shown.sub);
      const share = shown.percent == null ? null : Math.max(0, Math.min(100, shown.percent));
      text(percent, share == null ? '' : Math.floor(share) + '%'); hide(edge, share == null); if (share != null && edge.firstChild.style.width !== share + '%') edge.firstChild.style.width = share + '%';
      attribute(edge, 'aria-valuenow', share == null ? null : Math.floor(share));
      hide(quick, !shown.quick); if (shown.quick) { quick.expItem = shown.quick; if (quick.expIcon !== shown.quick.icon) { quick.expIcon = shown.quick.icon; quick.replaceChildren(icon(quick.expIcon)); } attribute(quick, 'aria-label', shown.quick.label); }
      hide(card, !shown.card);
      if (shown.card) { text(minutes.firstChild, shown.card.big); text(minutes.lastChild, shown.card.small); hide(minutes, !shown.card.big && !shown.card.small); text(state, shown.card.state); attribute(state, 'data-tone', shown.card.tone); syncButtons(cardButtons, shown.card.buttons); }
      openDrawer ??= shown.drawers[0]?.id;
      sync(drawers, shown.drawers, drawer => drawer.id, drawer => {
        const front = el('button', 'front', icon(drawer.icon), el('span'), el('em'), pull());
        const node = el('section', 'drawer', front, el('div', 'body')); node.dataset.drawer = drawer.id; return node;
      }, (node, drawer) => {
        const [front, body] = node.children, on = drawer.id === openDrawer && message?.kind !== 'changelog';
        text(front.children[1], drawer.name); text(front.children[2], drawer.live); attribute(front, 'aria-expanded', String(on)); attribute(node, 'data-open', on ? '' : null); node.style.setProperty('--i', [...drawers.children].indexOf(node));
        if (opened && on) drawRows(body, drawer.rows);
      });
      place(); wrap(); if (changed) options.onState?.(unit.dataset.state);
    }

    function open(drawer) { if (drawer) choose(drawer); if (opened && !drawer) return; opened = true; update(); }
    function close(focus = false) {
      if (!opened) return; opened = false; if (message?.kind === 'changelog') dismiss(); update();
      if (focus) grip.focus({ preventScroll: true });
    }

    // A message is a drawer that is pulled out: { kind, title, version, notes, buttons, stay }. Unless it stays it goes
    // after 30 seconds, and the time stands still while the pointer or the focus is on it.
    const run = () => { clearTimeout(timer); since = performance.now(); timer = setTimeout(dismiss, left); attribute(slot, 'data-held', null); };
    const hold = () => { if (!timer) return; clearTimeout(timer); timer = 0; left -= performance.now() - since; attribute(slot, 'data-held', ''); };
    function say(next) {
      const node = el('section', 'drawer msg'), heading = el('span'), shut = el('button', 'x', icon('close')), list = el('ul', '', ...(next.notes || []).map(note => el('li', '', note))), buttons = el('div', 'btns end');
      message = next; clearTimeout(timer); timer = 0; heading.textContent = next.title; shut.setAttribute('aria-label', 'Close Message'); syncButtons(buttons, next.buttons);
      const front = el('div', 'front', icon('notes'), heading, el('em', '', next.version || ''), shut); front.setAttribute('role', 'heading'); front.setAttribute('aria-level', '3');
      node.setAttribute('data-open', ''); node.setAttribute('role', 'status'); node.append(front, el('div', 'body', list, buttons)); if (!next.stay) node.append(el('i', 'time'));
      slot.replaceChildren(node); attribute(unit, 'data-msg', next.kind || 'note'); if (!next.stay) { left = next.ms || MESSAGE_MS; node.style.setProperty('--left', left + 'ms'); run(); } update();
    }
    // The focus was in the message: it stays in the menu.
    function dismiss() {
      if (!message) return; const old = message, focused = slot.contains(unit.getRootNode().activeElement); message = null; clearTimeout(timer); timer = 0; attribute(unit, 'data-msg', null);
      update(); if (focused) grip.focus({ preventScroll: true }); old.closed?.();
    }

    // Only a person changes something here. A page can reach the menu and press its buttons as well: that counts for nothing.
    unit.addEventListener('click', event => {
      if (!event.isTrusted) return;
      const button = event.target.closest('button'), more = event.target.closest('summary')?.parentElement;
      // What unfolds is there from its first moment on.
      if (!button && more && !more.open) drawRows(more.lastChild, more.expItem.rows);
      if (!button || button.disabled) return;
      if (button === grip) return opened ? close(true) : open();
      if (button.classList.contains('front')) { const id = button.parentElement.expItem.id; if (message?.kind === 'changelog') { choose(id); dismiss(); } else { choose(openDrawer === id ? '' : id); update(); } return; }
      if (button.classList.contains('x')) return dismiss();
      if (button.classList.contains('sw')) { const row = button.parentElement.expItem; row.set(!row.on); return update(); }
      const item = button.expItem; if (item?.press) { event.preventDefault(); item.press(event); update(); }
    });
    unit.addEventListener('change', event => {
      const control = event.target, row = control.closest('.row')?.expItem; control.expTyping = false; if (!event.isTrusted || !row?.set || row.kind === 'find') return;
      row.set(control.value, event); update();
      // A row that took another place has lost the focus on the way.
      if (control.isConnected && control.getRootNode().activeElement !== control) control.focus({ preventScroll: true });
    });
    for (const type of ['pointerdown', 'focusin']) unit.addEventListener(type, event => {
      const select = event.target.matches?.('select') ? event.target : event.target.closest?.('.pick')?.lastChild, row = select?.closest('.row')?.expItem;
      if (typeof row?.options !== 'function') return; const value = select.value; fill(select, row.options()); select.value = value;
    }, true);
    unit.addEventListener('input', event => { const row = event.target.closest('.row')?.expItem; event.target.expTyping = true; if (row?.kind === 'find') { row.set(event.target.value); update(); } });
    unit.addEventListener('focusout', event => { event.target.expTyping = false; });
    unit.addEventListener('exp-menu-height', place);
    // The icon grows and shrinks with the form, and the room beside it with the icon.
    head.addEventListener('transitionend', event => { if (event.target === head || event.target === mark) { measured = ''; wrap(); } });
    slot.addEventListener('pointerenter', hold); slot.addEventListener('focusin', hold);
    for (const type of ['pointerleave', 'focusout']) slot.addEventListener(type, event => { if (message && !message.stay && !timer && !slot.contains(event.relatedTarget)) run(); });
    // Escape takes the last thing that opened: the message, then the menu.
    unit.addEventListener('keydown', event => { if (event.key !== 'Escape' || !message && !opened) return; event.preventDefault(); event.stopPropagation(); if (message) dismiss(); else close(true); });

    // What is being typed was somebody else's.
    function forget() { for (const input of unit.querySelectorAll('input')) input.expTyping = false; update(); }
    return Object.freeze({ element: unit, update, forget, settle, open, close, toggle: () => { if (opened) return close(true); open(); grip.focus({ preventScroll: true }); }, say, dismiss, height, get hasCard() { return !card.hidden; }, get isOpen() { return opened; }, get message() { return message; }, focus: () => grip.focus({ preventScroll: true }) });
  }
  // The build puts menu.css here.
  const css = "/* The look \"Metal\": rim, pulls, switches and progress are cut from the product icon's own metal (ramp r1 to r6), the\n   rest is neutral. Everything a product draws in its menu is one of the parts below; none needs a rule of its own. */\n/* The element it hangs on, out of reach of the page's own styles. */\n:host { all: initial !important; position: fixed !important; top: 0 !important; left: 0 !important; right: auto !important; bottom: auto !important; display: block !important; width: 0 !important; height: 0 !important; min-width: 0 !important; min-height: 0 !important; max-width: none !important; max-height: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: visible !important; visibility: visible !important; opacity: 1 !important; pointer-events: auto !important; z-index: 2147483647 !important; isolation: isolate !important; transform: none !important; filter: none !important; clip: auto !important; clip-path: none !important; contain: none !important; content-visibility: visible !important; mix-blend-mode: normal !important; }\n.unit { --e: cubic-bezier(.2,.8,.2,1); --t: .24s; --head: 50px; --row: 34px; --font: 13px; --small: 12px; all: initial; position: fixed; z-index: 1; box-sizing: border-box; display: flex; flex-direction: column; width: var(--w, 340px); max-width: calc(100vw - 16px); max-height: var(--room, calc(100vh - 16px)); padding: 1.5px; border-radius: 14px; color: var(--text); color-scheme: var(--mode); background: linear-gradient(135deg, var(--r1), var(--r2) 9%, var(--r3) 24%, var(--r5) 44%, var(--r2) 58%, var(--r4) 78%, var(--r5)); box-shadow: 0 22px 48px -12px #000a, 0 4px 12px #0005; font: 400 var(--font)/1.35 \"Segoe UI\", system-ui, -apple-system, sans-serif; text-align: left; -webkit-font-smoothing: antialiased; pointer-events: auto; transition: border-radius var(--t) var(--e); }\n/* It glides when its form changes. While it follows the page or a finger it doesn't. */\n.unit[data-moves] { transition: width var(--t) var(--e), right var(--t) var(--e), top var(--t) var(--e), border-radius var(--t) var(--e); }\n.unit[data-size=standard] { --row: 38px; --font: 14px; --small: 13px; }\n.unit[data-size=mini] { --row: 30px; --font: 12px; --small: 11px; }\n.unit * { box-sizing: border-box; }\n.unit [hidden] { display: none !important; }\n.unit { --r1: #ffe3c9; --r2: #ffc285; --r3: #f89167; --r4: #f05442; --r5: #a31b45; --r6: #741236; --deep: #a31b45; }\n.unit[data-product=dropper] { --r1: #f2d9ff; --r2: #e0afff; --r3: #c97bff; --r4: #8b35d6; --r5: #60219d; --r6: #3d116e; --deep: #6420a8; }\n.unit[data-product=ward] { --r1: #f0ffd9; --r2: #caf899; --r3: #9bf04b; --r4: #2db85c; --r5: #1a8045; --r6: #0b5233; --deep: #0f6636; }\n.unit[data-product=thread] { --r1: #ffebd2; --r2: #ffcc8e; --r3: #ff9e3d; --r4: #d94826; --r5: #942d1e; --r6: #571a12; --deep: #a1321c; }\n.unit { --mode: dark; --bg: #141416; --panel: #1d1d20; --inset: #0e0e10; --text: #ececee; --muted: #a8a8ae; --hair: #ffffff12; --edge: #ffffff24; --good: #5fd38d; --bad: #ff8f8f; --warn: #f0c25a; --ink: var(--r3); --tint: var(--r6); --tint-top: 62%; --tint-low: 26%; --lit: #ffffff1c; }\n.unit[data-mode=light] { --mode: light; --bg: #dcdad7; --panel: #ebe9e6; --inset: #d3d0cc; --text: #1c1a19; --muted: #57524d; --hair: #0000001a; --edge: #00000038; --good: #0f6437; --bad: #a3202b; --warn: #7a5200; --ink: var(--deep); --tint: var(--r2); --tint-top: 60%; --tint-low: 24%; --lit: #fffc; box-shadow: 0 18px 34px -14px #0006, 0 3px 8px #0002; }\n\n.unit button, .unit input, .unit select { margin: 0; font: inherit; color: inherit; letter-spacing: inherit; }\n.unit button { cursor: pointer; }\n.unit button:disabled, .unit select:disabled { cursor: default; opacity: .5; }\n.unit svg { display: block; flex: none; width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }\n.unit em { font-style: normal; color: var(--muted); }\n.unit [data-tone=good] { color: var(--good); }\n.unit [data-tone=bad], .unit .btn[data-tone=danger] { color: var(--bad); }\n.unit [data-tone=warn] { color: var(--warn); }\n.unit[data-marks] em[data-tone=good]::before { content: \"✓ \"; }\n.unit[data-marks] em:is([data-tone=bad], [data-tone=warn])::before { content: \"! \"; }\n.unit :focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }\n.in { display: flex; flex-direction: column; min-height: 0; overflow: hidden; border-radius: 12.5px; background: linear-gradient(180deg, color-mix(in oklab, var(--tint) var(--tint-top), var(--bg)), color-mix(in oklab, var(--tint) var(--tint-low), var(--bg)) 52px, var(--bg) 150px); }\n\n/* The top: the icon, the name with the buttons beside it, and a line that runs on under both. Closed, all of it opens the menu; the pull on the right says so. */\n.head { position: relative; flex: none; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 0 10px; align-content: center; align-items: center; width: calc(var(--w, 340px) - 3px); height: var(--head); padding: 0 6px 0 12px; transition: height var(--t) var(--e), padding var(--t) var(--e); }\n.head > :not(.grip) { position: relative; pointer-events: none; }\n.grip { position: absolute; inset: 0; padding: 0; border: 0; border-radius: 12px; background: none; }\n.unit .grip:focus-visible { outline-offset: -3px; }\n.mark { grid-row: 1 / 3; margin-block: -20px; width: 34px; height: 34px; transition: width var(--t) var(--e), height var(--t) var(--e); }\n.unit .mark > * { display: block; width: 100%; height: 100%; }\n.head h2 { display: contents; font-size: calc(var(--font) + 1.5px); font-weight: 650; line-height: 1.25; }\n.head h2 > * { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.head h2 > .ruler { position: absolute; visibility: hidden; font-style: normal; }\n/* A name too long for one line gets two, except where the top is a single line. */\n.unit[data-long]:not([data-state=line], [data-state=tab]) { --head: 69px; }\n.unit[data-long]:not([data-state=line], [data-state=tab]) h2 > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; white-space: normal; overflow-wrap: anywhere; }\n.head h2 > small { grid-area: 2 / 2 / auto / 4; margin-top: 1px; font-size: calc(var(--small) + .5px); font-weight: 400; color: var(--muted); }\n.swap { grid-area: 1 / 3; display: grid; justify-items: end; align-items: center; margin-block: -22px; }\n.swap > * { grid-area: 1/1; transition: opacity .16s, visibility 0s; }\n.shut { display: flex; align-items: center; gap: 10px; padding-right: 8px; }\n.shut b { font-size: calc(var(--font) + 3px); font-weight: 650; font-variant-numeric: tabular-nums; }\n.acts { display: flex; justify-content: end; }\n.unit .quick { position: relative; display: grid; place-items: center; width: 32px; height: 34px; margin: 0 -4px; padding: 0; border: 0; border-radius: 6px; background: none; opacity: .75; pointer-events: auto; }\n.quick:hover { opacity: 1; background: color-mix(in srgb, var(--text) 10%, transparent); }\n.acts button { position: relative; display: grid; place-items: center; width: 32px; height: 36px; padding: 0; border: 0; border-radius: 6px; background: none; opacity: .75; pointer-events: auto; }\n.acts button:hover { opacity: 1; background: color-mix(in srgb, var(--text) 10%, transparent); }\n.unit:not([data-state=open]) .acts, .unit[data-state=open] .shut { opacity: 0; visibility: hidden; }\n.pull { width: 32px !important; height: 14px !important; stroke: none !important; }\n.pull .lip { fill: #000; opacity: .55; }\n.pull .glint { stroke: #fff; stroke-opacity: .75; stroke-width: 1; }\n.unit[data-mode=light] .pull .lip { opacity: .28; }\n\n.bar { display: block; height: 5px; border-radius: 2.5px; overflow: hidden; background: var(--inset); box-shadow: inset 0 1px 2px #0007; }\n.bar > i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(180deg, #fff6, #fff0 50%, #0003), linear-gradient(90deg, var(--r5), var(--r4) 35%, var(--r3) 85%, var(--r1)); }\n.edge { flex: none; border-radius: 0; }\n.edge > i { border-radius: 0 2.5px 2.5px 0; }\n\n/* What unfolds: the card's details, a message, the drawers. */\n.fold { display: grid; grid-template-rows: 0fr; visibility: hidden; transition: grid-template-rows var(--t) var(--e), visibility 0s var(--t); }\n.fold > div { min-height: 0; overflow: hidden; }\n.unit:is([data-state=card], [data-state=open]) .f-card, .unit[data-msg] .f-msg, .unit[data-state=open] .f-menu { grid-template-rows: 1fr; visibility: visible; transition: grid-template-rows var(--t) var(--e), visibility 0s; }\n/* Everything below the top scrolls together, so a low window still reaches all of it. It has its full width at once:\n   while the menu widens nothing wraps anew, and its height is known from the start. */\n.scroll { width: calc(var(--w, 340px) - 3px); min-height: 0; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; }\n.card { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 12px; padding: 10px 12px 11px; }\n.min { font-variant-numeric: tabular-nums; color: var(--muted); }\n.min b { margin-right: 4px; font-size: calc(var(--font) + 6px); font-weight: 650; color: var(--text); }\n.state { margin-right: auto; font-weight: 600; }\n.unit .state:not([data-tone]) { color: var(--ink); }\n\n.drawers { display: flex; flex-direction: column; gap: 6px; padding: 8px; }\n.unit[data-msg] .f-menu .drawers { padding-top: 0; }\n.f-menu .drawer { opacity: 0; transform: translateY(-10px); transition: opacity .14s, transform .14s; }\n.unit[data-state=open] .f-menu .drawer { opacity: 1; transform: none; transition: opacity .12s calc(var(--i) * 24ms), transform var(--t) calc(var(--i) * 24ms) var(--e); }\n.front { position: relative; display: flex; align-items: center; gap: 10px; width: 100%; height: calc(var(--row) + 8px); padding: 0 12px; border: 0; border-radius: 8px; background: linear-gradient(180deg, color-mix(in srgb, var(--text) 5%, var(--panel)), var(--panel) 60%, color-mix(in srgb, #000 12%, var(--panel))); box-shadow: inset 0 1px 0 var(--lit), inset 0 0 0 1px var(--hair), 0 1px 2px #0006; text-align: left; font-size: calc(var(--font) + .5px) !important; font-weight: 600 !important; }\n.unit[data-mode=light] .front { box-shadow: inset 0 1px 0 var(--lit), inset 0 0 0 1px #0000001f, 0 1px 2px #0002; }\nbutton.front:hover { background: color-mix(in srgb, var(--text) 8%, var(--panel)); }\n.front > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.front em { font-size: var(--font); font-weight: 400; }\n.front > svg:first-child { color: var(--ink); }\n[data-open] > .front, [data-open] > button.front:hover { border-radius: 8px 8px 0 0; background: linear-gradient(180deg, color-mix(in oklab, var(--r4) 46%, var(--panel)), color-mix(in oklab, var(--r5) 46%, var(--panel))); }\n.unit[data-mode=light] [data-open] > .front { background: linear-gradient(180deg, color-mix(in oklab, var(--r3) 42%, var(--panel)), color-mix(in oklab, var(--r4) 30%, var(--panel))); }\n[data-open] > .front > svg:first-child { color: var(--r2); }\n.unit[data-mode=light] [data-open] > .front > svg:first-child { color: var(--deep); }\n[data-open] > .front em { color: inherit; opacity: .85; }\n[data-open] > .front .cup { fill: var(--r1); }\n[data-open] > .front .pull { transform: translateY(1px); }\n.body { padding: 6px 12px 8px; border-radius: 0 0 8px 8px; background: var(--inset); box-shadow: inset 0 7px 9px -7px #000a, inset 0 0 0 1px var(--hair); }\n.unit[data-mode=light] .body { box-shadow: inset 0 7px 9px -7px #0004, inset 0 0 0 1px #00000014; }\n.drawer:not([data-open]) > .body { display: none; }\n\n/* Rows. */\n.row { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: var(--row); padding: 3px 0; border-bottom: 1px solid var(--hair); }\n.row > span:first-child { min-width: 0; overflow-wrap: anywhere; }\n.row:last-child, .row:has(+ .gap), .more:last-child:not([open]) > .row { border-bottom: 0; }\n.gap { height: 10px; }\n.btns { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }\n.btn { min-height: calc(var(--row) - 8px); padding: 0 11px; border: 1px solid var(--edge); border-radius: 6px; background: color-mix(in srgb, var(--text) 6%, transparent); white-space: nowrap; }\n.btn:hover:not(:disabled) { background: color-mix(in srgb, var(--text) 13%, transparent); }\n.btn[aria-pressed=true] { border-color: var(--ink); background: color-mix(in srgb, var(--ink) 22%, transparent); }\n.btn[data-tone=danger] { border-color: color-mix(in srgb, var(--bad) 45%, transparent); }\n.btn[data-tone=main] { border-color: transparent; font-weight: 600; color: var(--r6); background: linear-gradient(180deg, var(--r2), var(--r3)); }\n.unit[data-mode=light] .btn[data-tone=main] { color: #fff; background: var(--deep); }\n.text { display: block; max-height: 240px; margin: 4px 0; padding: 8px; border: 1px solid var(--hair); border-radius: 6px; overflow: auto; font: var(--small)/1.45 ui-monospace, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; }\n.wide { flex-wrap: wrap; gap: 6px; border: 0; }\n.wide .btn { flex: 1; min-height: calc(var(--row) - 5px); }\n.line { flex-wrap: wrap; gap: 5px 10px; }\n/* Where a name would get less than this, the buttons go below it. */\n.line .words { flex: 1 1 8em; }\n.line .btns { margin-left: auto; }\n.line small { display: block; font-size: var(--small); color: var(--muted); }\n.line em { text-align: right; font-variant-numeric: tabular-nums; }\n.line .bar { order: 1; flex: 0 0 100%; margin-bottom: 4px; }\n.pick { position: relative; display: flex; align-items: center; gap: 7px; min-width: 0; cursor: pointer; }\n.pick b { font-weight: 400; text-align: right; }\n.pick::after, summary::after { content: \"\"; flex: none; width: 6px; height: 6px; margin: -3px 2px 0 0; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); opacity: .8; }\n.pick select { position: absolute; inset: -6px 0; width: 100%; opacity: 0; cursor: pointer; }\n.pick:has(select:focus-visible) { outline: 2px solid var(--ink); outline-offset: 4px; border-radius: 4px; }\n.pick:has(select:disabled) { opacity: .5; }\n.unit input { width: 55%; min-width: 0; height: calc(var(--row) - 8px); padding: 0 8px; border: 1px solid var(--edge); border-radius: 6px; background: var(--inset); }\n.unit input:placeholder-shown { text-overflow: ellipsis; }\n.unit input.num { width: 64px; text-align: right; }\n.unit input::placeholder { color: var(--muted); opacity: 1; }\n.find { border: 0; }\n.find input { width: 100%; height: calc(var(--row) - 4px); }\n.sw { flex: none; position: relative; width: 38px; height: 22px; padding: 0; border: 0; border-radius: 6px; background: color-mix(in srgb, var(--text) 20%, transparent); }\n.sw i { position: absolute; top: 4px; left: 4px; width: 14px; height: 14px; border-radius: 3.5px; background: var(--text); transition: transform .16s var(--e); }\n.sw[aria-checked=true] { background: linear-gradient(180deg, #fff4, #fff0 50%, #0002), linear-gradient(90deg, var(--r4), var(--r3)); }\n.sw[aria-checked=true] i { transform: translateX(16px); background: linear-gradient(90deg, #fff 0 50%, var(--r1) 50%); box-shadow: 0 0 0 1px var(--r5), 0 1px 2px #0006; }\n.unit[data-mode=light] .sw[aria-checked=true] { background: linear-gradient(180deg, #fff3, #fff0 50%, #0002), linear-gradient(90deg, var(--r5), var(--r4)); }\n/* A finger gets more than is drawn, but never what belongs to the neighbour. */\n.sw::before { content: \"\"; position: absolute; inset: -6px; }\n.acts button::before, .quick::before { content: \"\"; position: absolute; inset: -6px 0; }\nsummary { position: relative; list-style: none; cursor: pointer; }\nsummary::-webkit-details-marker { display: none; }\nsummary::after { margin: 0 3px; transform: rotate(-45deg); transition: transform .16s; }\ndetails[open] > summary::after { transform: rotate(45deg); }\n/* A row with buttons has no room for the arrow at its end: it stands before the name. */\nsummary:has(> .btns:not([hidden]))::after { position: absolute; left: -17px; top: calc(50% - 4px); }\n.rows { padding-left: 14px; }\n\n/* A message is a drawer that is pulled out; the line at its foot is the time it has left. */\n.msg { position: relative; }\n.msg .front { cursor: default; }\n.x { position: relative; display: grid; place-items: center; width: 30px; height: 30px; margin-right: -6px; padding: 0; border: 0; border-radius: 6px; background: none; opacity: .8; }\n.x:hover { opacity: 1; background: #8883; }\n.msg ul { margin: 4px 0 10px; padding: 0; list-style: none; line-height: 1.45; }\n.msg li { position: relative; padding: 3px 0 3px 15px; }\n.msg li::before { content: \"\"; position: absolute; left: 1px; top: 10px; width: 6px; height: 6px; border-radius: 2px; background: var(--ink); }\n.end { padding-bottom: 4px; }\n/* In a low window the notes scroll, and the buttons under them stay in view. */\n@media (max-height: 420px) { .msg ul { max-height: max(3em, calc(var(--room, 100vh) - 160px)); overflow: hidden auto; } }\n.time { position: absolute; left: 8px; right: 8px; bottom: 0; height: 2px; border-radius: 1px; background: var(--ink); transform-origin: left; animation: time var(--left) linear forwards; }\n[data-held] .time { animation-play-state: paused; }\n@keyframes time { to { transform: scaleX(0); } }\n\n/* A low, wide window: the top stays where it is and the drawers unfold beside it, over the window's whole height. */\n.unit[data-low][data-state=open] { width: calc(var(--w, 340px) * 2); height: var(--room); }\n.unit[data-low][data-state=open] .in { flex: 1; display: grid; grid-template: \"menu head\" auto \"menu edge\" auto \"menu card\" auto \"menu msg\" minmax(0, 1fr) / minmax(0, 1fr) var(--w, 340px); }\n.unit[data-low][data-state=open] .scroll { display: contents; }\n.unit[data-low][data-state=open] .head { grid-area: head; justify-self: end; }\n.unit[data-low][data-state=open] .edge { grid-area: edge; }\n.unit[data-low][data-state=open] .f-card { grid-area: card; }\n.unit[data-low][data-state=open] .f-msg { grid-area: msg; overflow: hidden auto; }\n.unit[data-low][data-state=open] .f-menu { grid-area: menu; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; border-right: 1px solid var(--hair); }\n.unit[data-low][data-state=open] .f-menu > div { overflow: visible; }\n\n/* The left edge of the open menu can be pulled. */\n.side { position: absolute; inset: 0 auto 0 0; width: 7px; cursor: ew-resize; touch-action: none; }\n.side::after { content: \"\"; position: absolute; inset: 14px auto 14px 2px; width: 3px; border-radius: 1.5px; }\n.side:hover::after, .side:focus-visible::after { background: var(--ink); }\n.unit .side:focus-visible { outline: none; }\n\n/* For fingers everything is larger. A field with smaller letters than 16px makes an iPad zoom into the page. */\n@media (pointer: coarse) {\n  .unit { --row: 42px; }\n  .unit[data-size=standard] { --row: 46px; }\n  .unit[data-size=mini] { --row: 38px; }\n  .unit :is(input, select) { font-size: 16px; }\n  .unit input.num { width: 76px; }\n  .unit .quick, .acts button { width: 38px; }\n  .acts button::before, .quick::before { inset: 0 0 -12px; }\n  .x { width: 40px; height: 40px; }\n  .sw { width: 46px; height: 28px; }\n  .sw i { width: 20px; height: 20px; }\n  .sw[aria-checked=true] i { transform: translateX(18px); }\n  .side { width: 12px; }\n}\n\n/* A tab on the window's edge that widens into the top of the menu. */\n.unit[data-state=tab]:not([data-msg]) { width: 34px; padding-right: 0; border-radius: 12px 0 0 12px; }\n.unit[data-state=tab]:not([data-msg]) .in { border-radius: 10.5px 0 0 10.5px; }\n.unit[data-state=tab]:not([data-msg]) { --head: 41px; }\n.unit[data-state=tab]:not([data-msg]) .head { padding-left: 3px; }\n.unit[data-state=tab]:not([data-msg]) .mark { width: 27px; height: 27px; }\n.unit[data-state=tab]:not([data-msg]) :is(h2, .swap, .edge) { visibility: hidden; }\n/* A finger moves the closed menu, not the page under it. */\n.unit:not([data-state=open]) .grip { touch-action: none; }\n.unit[data-state=none]:not([data-msg]) { display: none; }\n/* The top alone, as high with progress as without. */\n.unit[data-state=line] { --head: 36px; }\n.unit[data-state=line]:has(> .in > .edge[hidden]) { --head: 41px; }\n.unit[data-state=line] .mark { width: 28px; height: 28px; }\n.unit[data-state=line] .shut b { font-size: calc(var(--font) + 2px); }\n.unit[data-state=line] .acts { width: 0; }\n.unit[data-state=line] .shut .pull { translate: 0 2px; }\n.unit[data-state=line] .quick { height: 20px; }\n.unit[data-state=line] .quick::before { inset: 0 0 -16px; }\n/* One of the site's own menus is open over it. */\n.unit[inert] { opacity: 0; }\n\n/* Nothing moves: what would unfold is there at once, and a message goes without showing the time it has left. */\n.unit[data-still], .unit[data-still] * { transition: none !important; }\n.unit[data-still] .time { display: none; }\n@media (prefers-reduced-motion: reduce) { .unit, .unit * { transition: none !important; } .time { display: none; } }\n@media (forced-colors: active) { .unit, .front, .body, .sw, .btn { border: 1px solid; } .sw[aria-checked=true] { background: Highlight; } .bar > i { background: Highlight; } }";
  return Object.freeze({ create, drawn, icon, ICONS, css });
})();

/* New versions: asks GitHub for the newest release, remembers which news were shown and which version ran last.
   Everything is in the script manager. The request goes without cookies and says nothing about the person. */
const ExpUpdates = (() => {
  const EVERY = 12 * 60 * 60 * 1000, LEASE = 30 * 1000, SHOWN = 20, VERSION = /^\d+\.\d+\.\d+$/;
  // Whether version a came after version b.
  function later(a, b) {
    const [one, other] = [a, b].map(version => String(version).split('.').map(Number)), at = one.findIndex((part, index) => part !== other[index]);
    return at >= 0 && one[at] > other[at];
  }
  // The first section of a release's text: its bullets, and whether the heading says "(quiet)".
  function details(body, version) {
    const [heading = '', ...lines] = (String(body || '').split(/^## +/m)[1] || '').split(/\r?\n/);
    const notes = lines.map(line => line.match(/^\s*[-*]\s+(.+)/)?.[1].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_]/g, '').trim().slice(0, 220)).filter(Boolean).slice(0, 4);
    return { details: notes, quiet: heading.replace(/^v/, '').startsWith(version) && /\(quiet\)\s*$/.test(heading) };
  }
  function create({ id, version, repository, enabled, keep }) {
    const { read, set: write } = keep;
    const cache = `exp:v3:${id}:update-cache`, shown = `exp:v3:${id}:notices-shown`, ran = `exp:v3:${id}:installed-version`;
    const page = `https://github.com/${repository}/releases`, result = (state, name) => ({ state: name, latest: state.latest || '', details: state.details || [], quiet: Boolean(state.quiet), available: Boolean(state.latest && later(state.latest, version)), installUrl: `${page}/latest/download/${id}.user.js` });
    const request = () => new Promise((resolve, reject) => GM_xmlhttpRequest({ method: 'GET', url: `https://api.github.com/repos/${repository}/releases/latest`, anonymous: true, timeout: 10000, headers: { Accept: 'application/vnd.github+json', 'Cache-Control': 'no-cache' },
      onload: answer => answer.status === 200 ? resolve(answer.responseText) : reject(Error('HTTP ' + answer.status)), onerror: () => reject(Error('Network')), ontimeout: () => reject(Error('Timeout')) }));
    async function check(force = false) {
      if (!enabled() && !force) return result({}, 'disabled');
      // The first check of a version starts afresh: what the last one knew was about an older script.
      let state = read(cache, {}); if (state.for !== version) state = { for: version };
      const now = Date.now();
      if (!force && state.busy > now) return result(state, 'checking');
      if (!force && now - (state.at || 0) < EVERY) return result(state, 'known');
      write(cache, { ...state, at: now, busy: now + LEASE });
      try {
        const answer = JSON.parse(await request()), latest = String(answer.tag_name || '').replace(/^v/, ''); if (!VERSION.test(latest)) throw Error('Version');
        state = { for: version, at: Date.now(), latest, ...details(answer.body, latest) }; write(cache, state); return result(state, 'checked');
      } catch { write(cache, { ...state, at: now, busy: 0 }); return result(state, 'failed'); }
    }
    // True the first time a piece of news is claimed, in whichever tab.
    function claim(news) { const list = read(shown, []), had = Array.isArray(list) ? list : []; if (had.includes(news)) return false; write(shown, [...had, news].slice(-SHOWN)); return true; }
    // The version that ran here before this one, once; '' when nothing changed or another tab has said it.
    function installed() { const before = String(read(ran, '') || ''); if (before === version) return ''; write(ran, version); return before && claim('updated:' + version) ? before : ''; }
    return Object.freeze({ check, claim, installed });
  }
  return Object.freeze({ create, details, later });
})();

/* What a person can hand over when something is wrong: a long report for Diagnostics and a short one for GitHub. Both
   stay on this device until they are pasted somewhere. Page text, forms and addresses are left out. */
const ExpReport = (() => {
  const LIMIT = 100, entries = [], hooks = [], startedAt = new Date().toISOString();
  let omitted = 0, recording = false, active = true;
  // The names pages give to sign-in data: inside a text, as the key of a value, or beside a value they log.
  const HEADERS = 'authorization|cookie', SIGN_IN = 'token|passw|passphrase|secret|credential|csrf|session[-_]?id(?!ent)|api[-_]?key';
  const HEADER_TEXT = new RegExp(`((?:${HEADERS})[\\w-]{0,40})[\\\\"'\`]*\\s*[:=]\\s*[^\\n]*`, 'gi');
  const SIGN_IN_TEXT = new RegExp(`((?:${SIGN_IN})[\\w-]{0,40})[\\\\"'\`]*\\s*[:=]\\s*(?!\\[redacted\\])(?:"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|[^\\n]*)`, 'gi');
  const SIGN_IN_NAME = new RegExp(`${HEADERS}|${SIGN_IN}`, 'i');
  // Cut before matching: a page can log any amount of text, and every pattern below runs on it.
  const MATCHED = 4000;
  const namesSignIn = value => typeof value === 'string' && SIGN_IN_NAME.test(value.slice(0, MATCHED));
  const redact = value => String(value).slice(0, MATCHED)
    .replace(/\b(?:https?|wss?|file):\/\/[^\s"<>]+/gi, '[url]')
    .replace(/[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){0,8}\.[a-z]{2,24}/gi, '[email]')
    // What names itself sign-in data goes: a header, which can hold several values, with all that follows on its line,
    // anything else up to the closing quote, or without quotes the same way. A stored text is cleaned again in a report.
    .replace(HEADER_TEXT, '$1=[redacted]')
    .replace(SIGN_IN_TEXT, '$1=[redacted]')
    .replace(/\b(Bearer|Basic|OAuth)\s+\S+/gi, '$1 [redacted]')
    .replace(/\b\d{3}-\d{7}-\d{7}\b/g, '[order-id]')
    .replace(/\b(?:eyJ[\w-]+(?:\.[\w-]+)+|[A-Za-z0-9_-]{40,})\b/g, '[opaque-id]')
    // Twitch's sign-in token (30 lowercase letters and digits) and 32-digit hex device IDs.
    .replace(/\b(?:[a-z0-9]{30}|[a-f0-9]{32})\b/g, '[opaque-id]')
    .slice(0, 2000);
  // Addresses without their https: another host's, a path of the page's own, and a query or fragment by itself.
  const withoutPaths = text => text
    .replace(/(?<![\w:/])\/\/[^\s"'`<>]+/g, '[url]')
    .replace(/(?<![\w/)\]])\.{0,2}\/(?!\/)[^\s"'`<>]+/g, '[path]')
    // A relative one: two slashes or more, or a folder and a file.
    .replace(/(?<![\w./%~+-])[\w.%~+-]+(?:(?:\/[\w.%~+-]+){2}|\/[\w.%~+-]*\.[a-z][a-z0-9]{1,4}\b)[^\s"'`<>]*/gi, '[path]')
    .replace(/[?&#][^\s"'`<>=]{1,60}=[^\s"'`<>]*/g, '[query]');
  // Error messages quote the selectors, JSON and paths they failed on. For messages only (not every report string,
  // and not stacks below their first line): quoted text goes unless it is one identifier such as a property name,
  // page paths and runs of three or more digits go, and the message is capped at 200 characters.
  const cleanErrorMessage = value => withoutPaths(redact(value)
    .replace(/(?<![\w])(["'`])((?:\\.|(?!\1)[^\\])*)\1(?![\w])/g, (match, quote, inner) => /^[A-Za-z_$][\w$]{0,40}$/.test(inner) ? match : quote + '…' + quote))
    .replace(/\d{3,}/g, '#')
    .replace(/\s*\n\s*/g, ' ')
    .slice(0, 200);
  // A stack repeats the message before its frames ("Name: message" in V8). That known header is removed whole,
  // then only lines that look like frames are kept (redacted) under the cleaned message, so the stack cannot carry
  // what the message drops, even when message text resembles a frame.
  const STACK_FRAME = /^\s*at\s|@.*:\d+:\d+\)?\s*$/;
  const cleanErrorStack = (stack, message, name) => {
    if (!stack) return '';
    const label = String(name || 'Error'), text = String(message ?? '');
    const raw = String(stack);
    const first = raw.split('\n')[0];
    // The exact header first: "Name: message", "message", or "Name" alone for an error without a message (V8).
    const head = [`${label}: ${text}`, text, text ? '' : label].find(value => value && raw.startsWith(value + '\n'));
    let frames = [];
    if (head) frames = raw.slice(head.length + 1).split('\n').filter(line => STACK_FRAME.test(line));
    // Frames only (Firefox, Safari): kept, unless the first line is a header in disguise ("Name: …@file:1:2").
    else if (STACK_FRAME.test(first) && first !== label && !first.startsWith(label + ':')) frames = raw.split('\n').filter(line => STACK_FRAME.test(line));
    // Any other header (a stack captured before the message changed) is not trusted: no frames.
    // The script's own lines lie at the address of the extension that runs it, and say where the fault is.
    const cleaned = redact(frames.join('\n')).split('\n').map(line => /-extension:\/\//.test(line) ? line : withoutPaths(line)).join('\n');
    return `${redact(label)}: ${cleanErrorMessage(text)}` + (frames.length ? '\n' + cleaned : '');
  };
  const RESOURCE_INITIATOR_TYPES = new Set(['audio','beacon','css','embed','fetch','font','iframe','img','link','navigation','object','ping','script','track','video','xmlhttprequest','other']);
  const resourceInitiatorType = value => {
    const type = String(value || '').trim().toLowerCase();
    return RESOURCE_INITIATOR_TYPES.has(type) ? type : 'other';
  };
  function clean(value, depth = 0, seen = new WeakSet(), text = redact, logged = false) {
    if (depth > 8) return '[depth limit]';
    if (typeof value === 'string') return text(value);
    if (typeof value === 'bigint') return String(value);
    if (typeof value === 'function' || typeof value === 'symbol') return undefined;
    if (!value || typeof value !== 'object') return value;
    if (value instanceof Node || value === window) return undefined;
    if (seen.has(value)) return '[circular]';
    seen.add(value);
    // In what a page logs or rejects, a value can also stand beside its name: console.log('token', value), { name: 'password', value }.
    const cleanAll = items => {
      const named = logged && items.some(namesSignIn);
      return items.map(item => named && !namesSignIn(item) ? '[redacted]' : clean(item, depth + 1, seen, text, logged));
    };
    try {
      if (value instanceof Error) return { name: redact(value.name), message: cleanErrorMessage(value.message), stack: cleanErrorStack(value.stack || '', value.message, value.name) };
      if (Array.isArray(value)) return cleanAll(value.slice(0, 100));
      const fields = Object.entries(Object.getOwnPropertyDescriptors(value)).slice(0, 150).filter(([key, field]) => 'value' in field
        && !namesSignIn(key) && !/pageText|innerHTML|outerHTML|formValue|matchText|__proto__|constructor|prototype/i.test(key));
      const items = cleanAll(fields.map(([, field]) => field.value)), result = {};
      fields.forEach(([key], index) => {
        const safeKey = text(key);
        if (items[index] !== undefined && safeKey) result[safeKey] = items[index];
      });
      return result;
    } catch { return '[unavailable]'; } finally { seen.delete(value); }
  }
  function record(level, kind, values) {
    if (recording || !active) return;
    recording = true;
    try {
      entries.push({ at: new Date().toISOString(), level, kind, values: clean(values.slice(0, 10), 0, new WeakSet(), value => withoutPaths(redact(value)), /console|rejection/.test(kind)) });
      if (entries.length > LIMIT) { entries.shift(); omitted += 1; }
    } catch {} finally { recording = false; }
  }
  // Something in the product itself went wrong and was caught.
  const failed = (error, where) => record('error', 'product-error', [error instanceof Error ? error : Error(String(error)), { where, code: error?.code }]);
  for (const level of ['debug', 'log', 'info', 'warn', 'error']) {
    try {
      const original = console[level];
      if (typeof original !== 'function') continue;
      const wrapped = function(...args) { record(level, 'console', args); return Reflect.apply(original, this, args); };
      console[level] = wrapped;
      if (console[level] === wrapped) hooks.push({ level, original, wrapped });
    } catch {}
  }
  function resourceErrorDetails(target) {
    const element = target?.tagName || 'unknown';
    const root = target?.getRootNode?.();
    const host = root?.host || null;
    const owned = host?.dataset?.expOwned === '1' || target?.dataset?.expOwned === '1';
    let assetHost = null;
    try {
      const raw = target?.currentSrc || target?.src || target?.href || '';
      assetHost = raw ? new URL(raw, location.href).hostname : null;
    } catch {}
    return {
      element,
      owner: owned ? 'extrapotions' : 'page',
      assetHost,
    };
  }
  const onError = event => record('error', event.target === window ? 'runtime-error' : 'resource-error',
    event.target === window
      ? [event.error || cleanErrorMessage(event.message || ''), { line: event.lineno, column: event.colno }]
      : [resourceErrorDetails(event.target)]);
  const onRejection = event => record('error', 'unhandled-rejection', [event.reason]);
  addEventListener('error', onError, true);
  addEventListener('unhandledrejection', onRejection);

  // Diagnostics: the hardest-to-read text on screen and what covers the page, so a washed-out site can be
  // diagnosed from a copied report. Records colors and element names only, never page text.
  function readabilityScan({limit=25,budget=6000}={}){
    const RGB_RE=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/;
    const colorCache=new Map();
    let context=null;
    const rgba=color=>{
      const key=String(color||'');
      const cached=colorCache.get(key);
      if(cached)return cached;
      const m=RGB_RE.exec(key);
      let out;
      if(m){
        out=[Number(m[1])/255,Number(m[2])/255,Number(m[3])/255,m[4]===undefined?1:Math.max(0,Math.min(1,Number(m[4])))];
      }else{
        if(!context){const canvas=document.createElement('canvas');canvas.width=canvas.height=1;context=canvas.getContext('2d',{willReadFrequently:true});}
        context.clearRect(0,0,1,1);context.fillStyle='#000';context.fillStyle=key;context.fillRect(0,0,1,1);
        out=[...context.getImageData(0,0,1,1).data].map(n=>n/255);
      }
      colorCache.set(key,out);
      return out;
    };
    const channel=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,luminance=c=>.2126*channel(c[0])+.7152*channel(c[1])+.0722*channel(c[2]);
    const up=node=>node.parentElement||node.getRootNode?.().host||null;
    const css=color=>'rgb('+color.slice(0,3).map(v=>Math.round(v*255)).join(', ')+')';
    const name=node=>({tag:node.tagName.toLowerCase(),id:node.id?String(node.id).slice(0,40):'',cls:String(node.className?.baseVal??node.className??'').slice(0,80),host:node.getRootNode?.().host?.tagName.toLowerCase()||''});
    const WHITE=[1,1,1],styleCache=new WeakMap(),backdropCache=new WeakMap();
    const styleOf=node=>{let s=styleCache.get(node);if(!s){s=getComputedStyle(node);styleCache.set(node,s);}return s;};
    const backdrop=node=>{
      const trail=[];
      let base=WHITE,n=node;
      while(n){
        if(backdropCache.has(n)){base=backdropCache.get(n);break;}
        const c=rgba(styleOf(n).backgroundColor);
        trail.push([n,c]);
        if(c[3]>=.99)break;
        n=up(n);
      }
      for(let i=trail.length-1;i>=0;i--){
        const [el,c]=trail[i];
        if(c[3]>0)base=[c[0]*c[3]+base[0]*(1-c[3]),c[1]*c[3]+base[1]*(1-c[3]),c[2]*c[3]+base[2]*(1-c[3])];
        backdropCache.set(el,base);
      }
      return base;
    };
    const isOwned=node=>node.dataset?.expOwned==='1';
    const nodes=[];
    const walk=root=>{
      const stack=[],initial=root.children||[];
      for(let i=initial.length-1;i>=0;i--)stack.push(initial[i]);
      while(stack.length&&nodes.length<budget){
        const node=stack.pop();
        if(isOwned(node))continue;
        nodes.push(node);
        const kids=node.children||[];
        for(let i=kids.length-1;i>=0;i--)stack.push(kids[i]);
        if(node.shadowRoot){
          const shadowKids=node.shadowRoot.children||[];
          for(let i=shadowKids.length-1;i>=0;i--)stack.push(shadowKids[i]);
        }
      }
    };
    walk(document);
    const rows=[];
    for(const node of nodes){
      const text=[...node.childNodes].reduce((sum,child)=>sum+(child.nodeType===3?child.textContent.trim().length:0),0);
      if(!text)continue;
      const box=node.getBoundingClientRect();
      if(!box.width||!box.height||box.bottom<0||box.top>innerHeight*2)continue;
      const style=styleOf(node),fg=rgba(style.color),bg=backdrop(node),mixed=fg.slice(0,3).map((v,i)=>v*fg[3]+bg[i]*(1-fg[3]));
      const a=luminance(mixed),b=luminance(bg);
      rows.push({ratio:Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*100)/100,...name(node),textLength:text,color:style.color,background:css(bg),opacity:style.opacity,
        ...(style.filter!=='none'?{filter:style.filter}:{})});
    }
    rows.sort((x,y)=>x.ratio-y.ratio);
    const layer=node=>{const style=styleOf(node);return {...name(node),background:style.backgroundColor,opacity:style.opacity,position:style.position,...(style.filter!=='none'?{filter:style.filter}:{}),...(style.backdropFilter&&style.backdropFilter!=='none'?{backdropFilter:style.backdropFilter}:{}),...(style.mixBlendMode!=='normal'?{blend:style.mixBlendMode}:{})};};
    const points=[[.5,.4],[.1,.4],[.5,.85]].map(([x,y])=>{
      const px=Math.round(innerWidth*x),py=Math.round(innerHeight*y);
      const stack=document.elementsFromPoint(px,py).filter(node=>!node.closest('[data-exp-owned="1"]')).slice(0,6).map(layer);
      let root=document,deepest=null;for(let i=0;i<20;i++){const hit=root.elementFromPoint(px,py);if(!hit||hit===deepest)break;deepest=hit;if(!hit.shadowRoot)break;root=hit.shadowRoot;}
      const chain=[];for(let n=deepest;n&&chain.length<10;n=up(n))chain.push(layer(n));
      return {x:px,y:py,stack,chain};
    });
    // Click-through layers (pointer-events:none) never show up at a point, so list large painted layers too.
    const overlays=[];
    for(const node of nodes){
      if(overlays.length>=8)break;
      const style=styleOf(node);if(style.position!=='fixed'&&style.position!=='absolute'&&style.position!=='sticky')continue;
      const box=node.getBoundingClientRect(),area=Math.max(0,Math.min(box.right,innerWidth)-Math.max(box.left,0))*Math.max(0,Math.min(box.bottom,innerHeight)-Math.max(box.top,0));
      if(area<innerWidth*innerHeight*.5)continue;
      const painted=rgba(style.backgroundColor)[3]>0||style.filter!=='none'||(style.backdropFilter&&style.backdropFilter!=='none')||style.mixBlendMode!=='normal';
      if(painted)overlays.push({...layer(node),coverage:Math.round(area/(innerWidth*innerHeight)*100)/100,pointerEvents:style.pointerEvents,zIndex:style.zIndex});
    }
    return {scanned:nodes.length,truncated:nodes.length>=budget,viewport:{width:innerWidth,height:innerHeight},colorScheme:styleOf(document.documentElement).colorScheme,worst:rows.slice(0,limit),overlays,points};
  }
  // options: { id, name, version, own, unit, scan }. scan adds the hardest-to-read text and what covers the page, for the
  // products that change a site's colours.
  function long({ id, name, version, own = {}, unit = null, scan = false }) {
    const count = selector => document.querySelectorAll(selector).length;
    const navigation = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const byType = {};
    for (const entry of resources) {
      const summary = byType[resourceInitiatorType(entry.initiatorType)] ||= { count: 0, durationMs: 0, transferBytes: 0 };
      summary.count++; summary.durationMs += Math.round(entry.duration); summary.transferBytes += entry.transferSize || 0;
    }
    const page = { origin: location.origin, protocol: location.protocol, readyState: document.readyState, contentType: document.contentType, characterSet: document.characterSet, compatibilityMode: document.compatMode, language: document.documentElement?.lang || null, direction: document.documentElement?.dir || 'auto',
      structure: { elements: count('*'), headings: count('h1,h2,h3,h4,h5,h6'), links: count('a[href]'), forms: count('form'), inputs: count('input,select,textarea'), buttons: count('button,[role="button"]'), images: count('img'), videos: count('video'), audio: count('audio'), frames: count('iframe'), scripts: count('script'), stylesheets: document.styleSheets.length },
      layout: { documentWidth: document.documentElement?.scrollWidth || 0, documentHeight: document.documentElement?.scrollHeight || 0, scrollX, scrollY, horizontalOverflow: (document.documentElement?.scrollWidth || 0) > innerWidth },
      preferences: { reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, darkColorScheme: matchMedia('(prefers-color-scheme: dark)').matches, forcedColors: matchMedia('(forced-colors: active)').matches },
      performance: { navigation: navigation ? { type: navigation.type, durationMs: Math.round(navigation.duration), responseMs: Math.round(navigation.responseEnd), domInteractiveMs: Math.round(navigation.domInteractive), domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd), loadMs: Math.round(navigation.loadEventEnd), redirectCount: navigation.redirectCount } : null, resources: { count: resources.length, byType }, paint: performance.getEntriesByType('paint').map(e => ({ name: e.name, startMs: Math.round(e.startTime) })) },
      privacy: { pageText: 'excluded', formValues: 'excluded', urlPathsAndQueries: 'excluded', resourceUrls: 'excluded', cookiesAndStorage: 'excluded' } };
    const environment = { hostname: location.hostname, topLevelContext: window.top === window.self, visibility: document.visibilityState, online: navigator.onLine, language: navigator.language, userAgent: navigator.userAgent, viewport: { width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio } };
    const rect = node => { const box = node.getBoundingClientRect(); return { left: Math.round(box.left), top: Math.round(box.top), width: Math.round(box.width), height: Math.round(box.height) }; };
    let manager = null;
    try { if (typeof GM_info === 'object') manager = { name: GM_info.scriptHandler || null, version: GM_info.version || null, injectInto: GM_info.injectInto || null }; } catch {}
    return { ...clean(own), report: name + ' Diagnostics', product: { id, version }, generatedAt: new Date().toISOString(), manager, page, environment,
      menu: unit ? { state: unit.dataset.state, size: unit.dataset.size, theme: unit.dataset.mode, box: rect(unit) } : null,
      console: { startedAt, limit: LIMIT, omitted, hooks: hooks.map(h => ({ level: h.level, installed: console[h.level] === h.wrapped })), entries: clean(entries) },
      ...(scan ? { readability: (() => { try { return readabilityScan(); } catch (error) { return { error: String(error?.message || error) }; } })() } : {}) };
  }
  const plain=(value,limit=200)=>String(value||'').replace(/https?:\/\/\S+/gi,'[link]').replace(/\S+@\S+/g,'[address]').replace(/\s+/g,' ').trim().slice(0,limit);
  function browserName(agent=''){
    const version=pattern=>(agent.match(pattern)||[])[1];
    const name=version(/Edg\/(\d+)/)?'Edge '+version(/Edg\/(\d+)/):version(/OPR\/(\d+)/)?'Opera '+version(/OPR\/(\d+)/):version(/Firefox\/(\d+)/)?'Firefox '+version(/Firefox\/(\d+)/):version(/Chrome\/(\d+)/)?'Chrome '+version(/Chrome\/(\d+)/):version(/Version\/(\d+)[^ ]* Safari/)?'Safari '+version(/Version\/(\d+)[^ ]* Safari/):'Unknown browser';
    const os=/Windows/.test(agent)?'Windows':/Android/.test(agent)?'Android':/iPhone|iPad/.test(agent)?'iOS':/Mac OS X/.test(agent)?'macOS':/CrOS/.test(agent)?'ChromeOS':/Linux/.test(agent)?'Linux':'Unknown OS';
    return name+' · '+os;
  }
  // The minimum to look into a problem, short enough to be read before it is pasted. changed: the settings that differ
  // from the defaults.
  function short(report, { name, status, changed } = {}) {
    const lines = [], add = (label, value) => { if (value) lines.push('- ' + label + ': ' + value); }, env = report.environment || {};
    add('Product', name + ' ' + report.product.version); add('Status', [plain(status?.value), plain(status?.reason)].filter(Boolean).join(' - '));
    add('Userscript manager', report.manager?.name ? plain(report.manager.name + ' ' + (report.manager.version || ''), 60) : '');
    add('Browser', env.userAgent ? browserName(env.userAgent) : ''); add('Site', plain(env.hostname, 100));
    if (env.viewport) add('Window', env.viewport.width + '×' + env.viewport.height + ' @' + env.viewport.pixelRatio + 'x');
    if (changed) add('Changed settings', Object.entries(changed).slice(0, 25).map(([key, value]) => key + ': ' + plain(JSON.stringify(value), 60)).join(', ') || 'none');
    // A recorded message is a list of values: texts, and errors with a name and a message.
    const said = entry => (entry.values || []).map(value => typeof value === 'string' ? value : value?.message ? [value.name, value.message].filter(Boolean).join(': ') : '').filter(Boolean).join(' ');
    const errors = (report.console?.entries || []).filter(entry => /error|warn/.test(entry.level)).map(said).filter(Boolean).slice(-5);
    if (errors.length) lines.push('- Recent errors:', ...errors.map(error => '  - ' + plain(error, 200)));
    const recent = (Array.isArray(report.activity) ? report.activity : []).filter(entry => entry?.message).slice(-5);
    if (recent.length) lines.push('- Recent activity:', ...recent.map(entry => '  - ' + new Date(entry.at).toLocaleTimeString() + ' · ' + plain(entry.message, 120)));
    return lines.join('\n');
  }
  // The address of GitHub's form says only the product and its version.
  function issueUrl({ name, version, repository, copied }) {
    const body = 'Product: ' + name + ' v' + version + '\n\nWhat happened?\n\nSteps to reproduce\n1. \n\nExpected behavior\n\nActual behavior\n\n' + (copied ? 'Report\n(It is on your clipboard. Paste it here and remove what you do not want to share.)\n' : 'Browser and userscript manager\n\n');
    return 'https://github.com/' + repository + '/issues/new?title=' + encodeURIComponent('[' + name + ' ' + version + '] Issue') + '&body=' + encodeURIComponent(body);
  }
  function dispose() {
    active = false;
    for (const { level, original, wrapped } of hooks) if (console[level] === wrapped) console[level] = original;
    removeEventListener('error', onError, true); removeEventListener('unhandledrejection', onRejection);
  }
  return Object.freeze({ long, short, issueUrl, failed, dispose, cleanErrorMessage, cleanErrorStack });
})();

/* Puts a product's menu on a page: its host on top of it, its place and look, the rows every product has (Look and
   System) and its messages. What the menu remembers about itself is in the script manager, where a site can't read it.

   ExpProduct.mount({ id, name, version, mark, repository, support, notes, keep, shortcut,
     loud,                           the newest version that was not marked quiet: only news of that kind is told after an update
     settings(), change(patch),      the product's settings: uiTheme, siteColors, reduceMotion, updateNotifications, marks, …
     describe(),                     { title, sub, percent, card, status: { value, tone, buttons }, drawers, look(), system() }
     closed(),                       which closed form: tab, card, line or none
     spot(state, width),             a place of the product's own for a menu that is this wide while it is closed, or null for the one
                                     on the window's edge: { top, right or left, width or room, at }: exactly this wide, or at
                                     most; at names what it sits on, and it glides when that changes
     placed(state, height),          told how high it is there
     keepClear(),                    boxes of the site's own controls that the closed menu on the window's edge stays off
     siteTheme,                      false where the product does not colour the site
     idle(),                         how long an open menu nobody touches stays, in milliseconds (0: until it is closed)
     report(), changed(), scan,      facts for Diagnostics; settings that differ from the defaults; see ExpReport.long
     ready(),                        whether the settings are the person's own yet; until then no update check
     transfer: { name, write(), read(value) },
     sync,                           see ExpSync.create
     resetting()                     what else to clear at a Reset, before the page loads again }) */
const ExpProduct = (() => {
  const WIDTH = Object.freeze({ compact: 304, standard: 324, mini: 252 }), EDGE = 8, TAB = { width: 34, height: 44 }, ARM_MS = 4000, TOLD_MS = 2000, IDLE_MS = 15000, READ_MS = 30000, LARGEST = 200e6, WIDEST = 720, PAGE_ROOM = 160, LOW = 420, STAYS = 400, GLIDE_MS = 300, HOLD_MS = 2000;
  const MODES = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']], SIZES = [['compact', 'Compact'], ['standard', 'Standard'], ['mini', 'Mini']];

  // Size, width, the tab's place on the edge and the last drawer. Up to 4.x they were in every site's own storage: they
  // move here once, and what is left there is deleted as soon as they are saved. What can't be read there is tried again
  // on the next page: until then only what the person has chosen is saved. After a Reset nothing older is taken any more.
  function memory(id, keep) {
    const key = `exp:v3:${id}:menu`, old = name => { try { return keep.resets ? null : localStorage.getItem(name); } catch { closed = true; return null; } };
    let value = keep.read(key, null), closed = false, moved = true, chosen = value?.later ? value : { later: true };
    const save = () => keep.set(key, closed ? chosen : value);
    if (!value || typeof value !== 'object' || value.later) {
      const size = old('exp:suite:menu-size'); value = { size: Object.hasOwn(WIDTH, size) ? size : 'compact', width: Number(old('exp:suite:menu-width')) || 0, drawer: '' };
      const delta = Number(old('exp:v3:launcher-grid-delta')); if (delta) value.top = Math.max(0, Math.min(1, (innerHeight - 60 + delta) / innerHeight)); value = { ...value, ...chosen }; delete value.later; moved = !closed && save();
    }
    if (moved) for (const name of ['exp:suite:menu-size', 'exp:suite:menu-width', 'exp:suite:menu-tab:' + id, 'exp:v3:launcher-order', 'exp:v3:launcher-grid-delta', `exp:v3:${id}:update-cache`]) try { localStorage.removeItem(name); } catch {}
    return Object.freeze({ get: name => value[name], set(name, next) { if (value[name] === next) return; value = { ...value, [name]: next }; chosen = { ...chosen, [name]: next }; save(); } });
  }

  // Sites take foreign elements out, hide them or build their page anew. The menu's comes back each time, in the top layer.
  function hold(host) {
    const root = document.documentElement, attributes = ['hidden', 'inert', 'aria-hidden', 'popover']; host.dataset.expOwned = '1';
    function ensure() {
      if (host.parentNode !== root) root.append(host);
      for (const name of attributes.slice(0, 3)) host.removeAttribute(name);
      if (host.getAttribute('popover') !== 'manual') host.setAttribute('popover', 'manual');
      try { if (!host.matches(':popover-open')) host.showPopover(); } catch {}
    }
    const soon = () => queueMicrotask(ensure), own = new MutationObserver(soon), page = new MutationObserver(() => { if (host.parentNode !== root) soon(); }), timer = setInterval(ensure, HOLD_MS);
    ensure(); own.observe(host, { attributes: true, attributeFilter: attributes }); page.observe(root, { childList: true }); host.addEventListener('toggle', soon);
    return () => { own.disconnect(); page.disconnect(); clearInterval(timer); host.removeEventListener('toggle', soon); };
  }

  function mount(options) {
    const { id, name, version, sync, keep = ExpKeep.open(options.id) } = options, kept = memory(id, keep), host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });
    const dark = matchMedia('(prefers-color-scheme: dark)'), told = new Map(), cleanups = [];
    let shows = false, armed = 0, resetting = false, frame = 0, gone = false, update = null, refused = false, shift = 0, drag = null, idle = 0, pull = null, spot = null, was = '', glide = 0;
    const on = (node, type, run, how) => { node.addEventListener(type, run, how); cleanups.push(() => node.removeEventListener(type, run, how)); };
    host.id = `exp-${id}-root`;
    // A button, known by its label or an id of its own, says for two seconds what came of it; then it has its name again.
    const tell = (button, text) => { told.set(button, text); menu.update(); setTimeout(() => { if (told.get(button) === text) { told.delete(button); if (!gone) menu.update(); } }, TOLD_MS); };
    const button = (label, press, rest = {}) => ({ id: `${id}-${label.toLowerCase().replace(/\W+/g, '-')}`, press, ...rest, label: told.get(rest.id || label) || label });
    const releaseUrl = `https://github.com/${options.repository}/releases`;

    // Look and System: the same rows in the same order everywhere, the product's own after them.
    const look = own => { const now = options.settings(); return [
      { kind: 'pick', id: 'ui-theme', label: 'Menu Theme', options: MODES, value: now.uiTheme, set: uiTheme => options.change({ uiTheme }) },
      options.siteTheme !== false && { kind: 'pick', id: 'site-colors', label: 'Site Theme', options: MODES, value: now.siteColors, set: siteColors => options.change({ siteColors }) },
      { kind: 'pick', id: 'menu-size', label: 'Menu Size', options: kept.get('width') ? [['custom', 'Custom'], ...SIZES] : SIZES, value: kept.get('width') ? 'custom' : kept.get('size'), set: size => { if (size !== 'custom') { kept.set('size', size); kept.set('width', 0); } } },
      { kind: 'switch', id: 'reduce-motion', label: 'Reduce Motion', on: now.reduceMotion, set: reduceMotion => options.change({ reduceMotion }) },
      { kind: 'gap' }, ...(own.look?.() || [])]; };
    const system = own => { const now = options.settings(), status = own.status || {}; return [
      keep.outdated() ? { kind: 'line', id: 'status', label: 'Status', sub: wasReset, value: 'Needs Attention', tone: 'bad', buttons: [reload] }
        : { kind: 'line', id: 'status', label: 'Status', sub: status.reason, value: status.value, tone: status.tone, buttons: status.buttons },
      ...(sync ? [shared()] : []), ...(own.system?.() || []),
      { kind: 'switch', id: 'update-notifications', label: 'Update Notifications', on: now.updateNotifications, set: updateNotifications => { options.change({ updateNotifications }); if (updateNotifications) check(true); } },
      { kind: 'gap' },
      ...(options.transfer ? [{ kind: 'line', label: 'Settings Transfer', buttons: [button('Export', () => save('Export', options.transfer.name, options.transfer.write)), button('Import', () => load('settings', async value => await options.transfer.read(value) !== false && tell('Import', 'Imported')))] }] : []),
      { kind: 'line', label: 'Diagnostics', buttons: [button(shows ? 'Hide' : 'Show', () => { shows = !shows; }), button('Copy', () => { copy('Copy', () => JSON.stringify(report(), null, 2)); sync?.report(true); })] },
      ...(shows ? [{ kind: 'text', id: 'diagnostics', value: JSON.stringify(report(), null, 2) }] : []),
      { kind: 'wide', id: 'report', buttons: [button('Report a Problem', complain)] },
      { kind: 'wide', id: 'reset', buttons: [button(resetting ? 'Resetting…' : armed ? 'Tap Again to Reset' : 'Reset All Settings', reset, { id: `${id}-reset`, tone: 'danger', disabled: resetting })] }]; };
    // Closed until somebody wants it. A file does the same for devices without a service.
    const shared = () => { const { value, tone, sub } = sync.status, saved = `${id}-sync-export`, merged = `${id}-sync-merge`; return { kind: 'more', id: 'sync', label: 'Sync', sub, value, tone, rows: () => [
      { kind: 'field', id: 'sync-address', label: 'Address', placeholder: 'https://', value: sync.address, set: sync.use },
      { kind: 'field', id: 'sync-device', label: 'Device', placeholder: sync.kindOfDevice, value: sync.chosen, set: sync.call }, ...sync.rows(),
      { kind: 'line', id: 'sync-file', label: 'Sync File', buttons: [button('Export', () => save(saved, `${id}-sync.json`, sync.write), { id: saved }), button('Merge', () => load('sync', value => tell(merged, sync.read(value) ? 'Merged' : 'Nothing New')), { id: merged })] }] }; };
    const describe = state => { const own = options.describe(state); return { ...own, drawers: [...own.drawers, { id: 'look', name: 'Look', icon: 'pen', rows: () => look(own) }, { id: 'system', name: 'System', icon: 'gear', rows: () => system(own) }] }; };

    const report = () => ExpReport.long({ id, name, version, unit, own: options.report?.(), scan: options.scan });
    async function copy(label, text) { try { await navigator.clipboard.writeText(text()); tell(label, 'Copied'); return true; } catch { tell(label, 'Copy Failed'); return false; } }
    // GitHub's form gets the product and its version; the short report goes to the clipboard, to be read and pasted.
    async function complain() {
      let copied = false; try { await navigator.clipboard.writeText(ExpReport.short(report(), { name, status: options.describe().status, changed: options.changed?.() })); copied = true; } catch {}
      visit(ExpReport.issueUrl({ name, version, repository: options.repository, copied }));
    }
    function visit(href) { const link = document.createElement('a'); Object.assign(link, { href, target: '_blank', rel: 'noopener noreferrer' }); link.click(); }
    const failed = (title, reason) => menu.say({ kind: 'note', title, notes: [reason] });
    function save(key, file, write) {
      let data; try { data = JSON.stringify(write(), null, 2); } catch (error) { return failed('Not Exported', String(error.message)); }
      const link = document.createElement('a'), url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      Object.assign(link, { href: url, download: file }); link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); tell(key, 'Saved');
    }
    function load(kind, read) {
      const input = document.createElement('input'); Object.assign(input, { type: 'file', accept: '.json,application/json' });
      input.addEventListener('change', async () => {
        try { const file = input.files[0]; if (!file) return; if (file.size > LARGEST) throw Error(`The file is larger than ${LARGEST / 1e6} MB.`); await read(JSON.parse(await file.text())); }
        catch (error) { failed(kind === 'sync' ? 'Not Merged' : 'Not Imported', error instanceof SyntaxError ? `This is not a ${kind} file.` : String(error.message)); }
      });
      input.click();
    }
    // The first tap arms it, the second within four seconds resets.
    async function reset() {
      if (!armed) { armed = setTimeout(() => { armed = 0; if (!gone) menu.update(); }, ARM_MS); return; }
      clearTimeout(armed); armed = 0; resetting = true;
      try { refused = true; keep.reset(); await options.resetting?.(); location.reload(); }
      catch { resetting = refused = false; menu.say({ kind: 'note', title: 'Reset Did Not Complete', notes: ['The script manager kept something. Try again.'] }); }
    }

    // Another tab has reset the product: said once, when this page first wants to save something.
    const wasReset = keep.unread ? 'Saved settings could not be read. Reload this page to save again.' : `${name} was reset. Reload this page to save again.`, reload = { id: `${id}-reload`, label: 'Reload', tone: 'main', press: () => location.reload() };
    keep.onRefused(() => { if (refused || gone) return; refused = true; menu.say({ kind: 'note', title: keep.unread ? 'Not Saved' : `${name} Was Reset`, notes: ['Reload this page to save again.'], stay: true, buttons: [reload] }); });

    // Messages: after an update, for a new version, and the changelog on request.
    const versionNote = (kind, title, of, notes, buttons = []) => menu.say({ kind, title, version: 'v' + of, notes, stay: kind === 'changelog', buttons: [button('GitHub Release', () => visit(`${releaseUrl}/tag/v${of}`)), ...buttons] });
    const changelog = () => { if (menu.message?.kind === 'changelog') return menu.dismiss(); menu.open(); versionNote('changelog', 'Changelog', version, options.notes); };
    const updates = ExpUpdates.create({ id, version, repository: options.repository, keep, enabled: () => (options.ready?.() ?? true) && options.settings().updateNotifications });
    async function check(force = false) {
      const found = await updates.check(force); if (gone) return found;
      update = found.available ? found : null; if (update) host.dataset.expUpdate = '1'; else delete host.dataset.expUpdate; menu.update();
      if (update && !found.quiet && (force || updates.claim('available:' + found.latest))) versionNote('available', `${name} ${found.latest} Is Ready`, found.latest, found.details, [button('Install Update', () => { visit(found.installUrl); options.installing?.(found.latest); }, { tone: 'main' })]);
      if (force && found.state === 'failed') menu.say({ kind: 'note', title: 'Update Check Failed', notes: ['GitHub did not answer. The next check comes by itself.'], ms: 8000 });
      return found;
    }

    const menu = ExpMenu.create({ name, mark: options.mark, describe, closed: options.closed, place, drawer: kept.get('drawer'), onDrawer: drawer => kept.set('drawer', drawer), onState: state => { used(); if (state === 'open') raise(); options.onState?.(state); },
      actions: [...(options.support ? [{ icon: 'heart', label: 'Support ' + name, press: () => visit(options.support) }] : []), { icon: 'notes', label: 'Changelog', press: changelog }] });
    const unit = menu.element; unit.dataset.product = id;

    // The open menu can be made wider at its left edge, by hand or with the arrow keys, Home and End. A double click or a
    // Menu Size sets it back.
    const side = document.createElement('div'), preset = () => WIDTH[kept.get('size')] || WIDTH.compact, widest = () => Math.min(WIDEST, innerWidth - PAGE_ROOM);
    const fit = width => Math.round(Math.max(WIDTH.mini, Math.min(Math.max(preset(), widest()), width))), wide = () => { const chosen = pull?.to || kept.get('width'); return chosen && fit(chosen); }, widen = width => { kept.set('width', width && fit(width)); menu.update(); };
    side.className = 'side'; side.tabIndex = 0; for (const [key, value] of [['role', 'separator'], ['aria-orientation', 'vertical'], ['aria-label', 'Menu Width'], ['aria-valuemin', WIDTH.mini], ['aria-valuemax', WIDEST]]) side.setAttribute(key, value);
    unit.append(side);
    on(side, 'pointerdown', event => { if (event.button !== 0) return; event.preventDefault(); try { side.setPointerCapture(event.pointerId); } catch {} pull = { from: event.clientX, width: wide() || preset(), to: 0 }; });
    on(side, 'pointermove', event => { if (pull) { pull.to = pull.width + pull.from - event.clientX; layout(); } });
    for (const type of ['pointerup', 'pointercancel']) on(side, type, () => { if (!pull) return; const { to } = pull; pull = null; if (to) widen(to); else layout(); });
    on(side, 'dblclick', () => widen(0));
    on(side, 'keydown', event => { const now = wide() || preset(), next = { ArrowLeft: now + 16, ArrowRight: now - 16, Home: WIDTH.mini, End: WIDEST }[event.key]; if (next) { event.preventDefault(); widen(next); } });
    // Whatever layer the site has opened since, the menu comes on top when it opens.
    function raise() { try { if (host.matches(':popover-open')) host.hidePopover(); host.showPopover(); } catch {} }

    // On the window's edge the closed menu keeps its height, clear of the site's own buttons, and can be moved. The open one
    // starts there and moves up only as far as it must to fit. In a place of the product's own it stays as long as it has
    // STAYS below it.
    const isTab = () => unit.dataset.state === 'tab' && !unit.hasAttribute('data-msg'), closedHeight = () => isTab() ? TAB.height : menu.height();
    const savedTop = () => Math.max(EDGE, Math.min(innerHeight - closedHeight() - EDGE, Math.round(drag?.to ?? (kept.get('top') ?? .2) * innerHeight))), edgeTop = () => savedTop() + shift;
    const move = to => { kept.set('top', Math.max(0, Math.min(1, to / innerHeight))); shift = 0; clear(); layout(); };
    function clear() {
      if (drag || menu.isOpen || spot) return false;
      const tab = unit.dataset.state === 'tab', right = document.documentElement.clientWidth - (tab ? 0 : EDGE), left = right - (tab ? TAB.width : parseFloat(unit.style.getPropertyValue('--w'))), top = savedTop();
      const next = ExpPlace.shift({ left, right, top, bottom: top + (tab ? TAB.height : menu.height()) }, host, options.keepClear?.());
      if (next === shift) return false; shift = next; place(unit, unit.dataset.state); return true;
    }
    function place(node, state) {
      const now = options.settings(), open = state === 'open', message = node.hasAttribute('data-msg');
      const closed = Math.min(innerWidth - 2 * EDGE, preset()); spot = options.spot?.(state, closed) || null;
      const room = spot?.room ?? innerWidth - 2 * EDGE, low = menu.hasCard && innerHeight < LOW && room >= (spot?.width || closed) * 2, whole = low && open;
      const width = spot?.width || Math.min(whole ? Math.floor(room / 2) : room, open && wide() || closed), form = state + message + (spot?.at || '');
      const set = (name, value) => { if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value); }, mark = (name, value) => { if (node.dataset[name] !== value) node.dataset[name] = value; };
      mark('mode', now.uiTheme === 'light' || now.uiTheme === 'dark' ? now.uiTheme : dark.matches ? 'dark' : 'light'); mark('size', kept.get('size')); node.toggleAttribute('data-still', now.reduceMotion === true); node.toggleAttribute('data-marks', now.marks === true);
      const moved = Boolean(was) && was !== form; was = form; if (moved) { node.dataset.moves = ''; clearTimeout(glide); glide = setTimeout(() => delete node.dataset.moves, GLIDE_MS); }
      set('--w', width + 'px'); node.toggleAttribute('data-low', low);
      side.hidden = !open || low || Boolean(spot?.width) || Math.min(widest(), room) <= preset(); if (side.getAttribute('aria-valuenow') !== String(width)) side.setAttribute('aria-valuenow', width);
      const high = isTab() ? TAB.height : menu.height(), from = spot ? spot.top : edgeTop(), needs = whole ? innerHeight : spot ? Math.min(high, STAYS) : high;
      const top = Math.max(Math.min(from, EDGE), Math.min(from, innerHeight - EDGE - needs)), wideOut = whole ? width * 2 : width;
      const right = spot ? spot.right ?? innerWidth - spot.left - wideOut : isTab() ? 0 : EDGE, exact = !spot || spot.width && !whole;
      set('--room', innerHeight - EDGE - top + 'px'); set('top', top + 'px'); set('right', (exact ? right : Math.max(EDGE, Math.min(right, innerWidth - EDGE - wideOut))) + 'px');
      if (spot && !open && !message) options.placed?.(state, high);
      return moved;
    }
    // An open menu nobody touches closes by itself, not before there was time to read a message in it.
    function used() { clearTimeout(idle); const after = options.idle?.() ?? IDLE_MS; if (menu.isOpen && after) idle = setTimeout(() => menu.close(), menu.message ? Math.max(after, READ_MS) : after); }
    const layout = () => { if (!frame && !gone) frame = requestAnimationFrame(() => { frame = 0; menu.settle(); }); };
    // A constructed sheet also works where a site's rules forbid style elements. Where the browser doesn't take one, an element.
    try { const sheet = new CSSStyleSheet(); sheet.replaceSync(ExpMenu.css); root.adoptedStyleSheets = [sheet]; } catch {}
    root.append(unit); document.documentElement.append(host);
    if (getComputedStyle(unit).position !== 'fixed') { const style = document.createElement('style'); style.textContent = ExpMenu.css; root.prepend(style); }
    cleanups.push(hold(host));
    on(window, 'resize', layout); on(dark, 'change', layout);
    // A press outside closes the menu. It reaches the page as well: nothing is taken away from the site.
    on(document, 'pointerdown', event => { if (menu.isOpen && !event.composedPath().includes(host)) menu.close(); }, true);
    if (options.shortcut) on(window, 'keydown', event => { if (event.altKey && event.shiftKey && !event.repeat && event.key.toLowerCase() === options.shortcut) { event.preventDefault(); menu.toggle(); } });
    for (const type of ['pointerdown', 'click', 'wheel', 'keydown', 'input', 'change']) on(unit, type, used, { passive: true });
    // On the window's edge the closed menu can be moved along it, by hand or with Alt and the arrow keys.
    on(unit, 'pointerdown', event => { if (!menu.isOpen && !spot && event.button === 0 && event.target.closest('.grip')) drag = { from: event.clientY, top: edgeTop(), to: 0 }; });
    on(window, 'pointermove', event => { if (!drag || !drag.to && Math.abs(event.clientY - drag.from) < 5) return; drag.to = Math.max(1, drag.top + event.clientY - drag.from); shift = 0; layout(); }, true);
    for (const type of ['pointerup', 'pointercancel']) on(window, type, () => {
      if (!drag) return; const { to } = drag; drag = null; if (!to) return;
      move(to); unit.dataset.moved = ''; setTimeout(() => delete unit.dataset.moved, 0);
    }, true);
    on(unit, 'click', event => { if (unit.hasAttribute('data-moved')) { event.stopPropagation(); event.preventDefault(); } }, true);
    on(unit, 'keydown', event => { const by = { ArrowUp: -16, ArrowDown: 16 }[event.key]; if (!by || !event.altKey || menu.isOpen || spot) return; event.preventDefault(); move(edgeTop() + by); });
    cleanups.push(ExpPlace.watch(clear));

    menu.update(); clear();
    const before = updates.installed();
    if (before && options.settings().updateNotifications && ExpUpdates.later(options.loud || version, before)) versionNote('updated', `${name} Updated`, version, options.notes);
    check(); sync?.start({ report, changed: () => { if (!gone) menu.update(); } });
    return Object.freeze({ host, root, menu, layout, button, tell, changelog, check, open: menu.open, close: () => menu.close(), update: menu.update, get newer() { return update; },
      destroy() { gone = true; sync?.stop(); cancelAnimationFrame(frame); for (const timer of [armed, idle, glide]) clearTimeout(timer); for (const undo of cleanups.splice(0)) undo(); host.remove(); } });
  }
  return Object.freeze({ mount });
})();
