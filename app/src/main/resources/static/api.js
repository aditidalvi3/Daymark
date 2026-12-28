// The only file that talks to the server. It compares the habits with what the
// server last confirmed, and sends just the differences.
(() => {
  let saved = new Map(), queue = Promise.resolve();
  const CACHE = 'daymark-cache-v2';
  const copy = list => new Map(list.map(h => [h.id, JSON.parse(JSON.stringify(h))]));
  const remember = list => { saved = copy(list); localStorage.setItem(CACHE, JSON.stringify(list)); };
  const definition = ({ id, days, restDays, counts, ...rest }) => rest;
  const entry = (h, d) => ({ done: !!h?.days.includes(d), value: h?.counts[d] || 0, rest: !!h?.restDays.includes(d) });
  const dates = h => [...(h?.days || []), ...(h?.restDays || []), ...Object.keys(h?.counts || {})];
  const path = id => `/api/habits/${encodeURIComponent(id)}`;

  async function request(url, method = 'GET', body) {
    const headers = {};
    if (method !== 'GET') {
      const csrf = await request('/api/csrf');
      headers[csrf.header] = csrf.token;
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
    if (res.status === 401) location.assign('/login');
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return res.status === 204 ? null : res.json();
  }

  async function push(list) {
    for (const id of saved.keys()) {
      if (!list.some(h => h.id === id)) await request(path(id), 'DELETE');
    }
    for (const h of list) {
      const old = saved.get(h.id);
      if (!old || JSON.stringify(definition(old)) !== JSON.stringify(definition(h))) {
        await request(path(h.id), 'PUT', definition(h));
      }
      for (const d of new Set([...dates(old), ...dates(h)])) {
        const now = entry(h, d);
        if (JSON.stringify(now) !== JSON.stringify(entry(old, d))) {
          await request(`${path(h.id)}/logs/${d}`, 'PUT', now);
        }
      }
    }
    remember(list);
  }

  window.api = {
    cached() {
      let list;
      try { list = JSON.parse(localStorage.getItem(CACHE)); } catch {}
      list = Array.isArray(list) ? list : [];
      saved = copy(list);
      return list;
    },
    async load() {
      const list = await request('/api/habits');
      remember(list);
      return list;
    },
    async importHabits(list) {
      const habits = list.map(h => ({
        id: h.id,
        habit: definition(h),
        logs: Object.fromEntries(dates(h).map(d => [d, entry(h, d)]))
      }));
      const result = await request('/api/habits/import', 'POST', { habits });
      remember(result);
      return result;
    },
    // Saves run one at a time, in the order the changes were made.
    save(list, onError) {
      const snapshot = [...copy(list).values()];
      queue = queue.then(() => push(snapshot)).catch(onError);
      return queue;
    }
  };
})();
