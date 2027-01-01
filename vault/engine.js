// The queue and directory handle live in our own DB. OneTab is opened read-only.
globalThis.PagerVault = (() => {
  const alarm = 'pager-vault-retry';
  const lock = task => navigator.locks.request('pager-vault-writer', task);
  function result(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  let connection;
  async function local() {
    if (!connection) {
      const req = indexedDB.open('pager-vault', 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('config');
        req.result.createObjectStore('pending', { keyPath: 'seq', autoIncrement: true });
      };
      connection = result(req).catch(error => { connection = null; throw error; });
    }
    return connection;
  }
  function completed(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('事务中断'));
    });
  }
  async function config() {
    const db = await local();
    return result(db.transaction('config').objectStore('config').get('current'));
  }
  async function save(state, through) {
    const tx = (await local()).transaction(['config', 'pending'], 'readwrite');
    tx.objectStore('config').put(state, 'current');
    if (through !== undefined) tx.objectStore('pending').delete(IDBKeyRange.upperBound(through));
    await completed(tx);
  }
  async function status(state, error = '') {
    await chrome.storage.local.set({ pagerVaultStatus: {
      enabled: !!state?.enabled, time: state?.last?.time, error
    } });
  }
  async function readSource(full, keys) {
    const open = indexedDB.open('onetab');
    open.onupgradeneeded = () => open.transaction.abort();
    const db = await result(open);
    try {
      if (!db.objectStoreNames.contains('item')) throw new Error('请先打开 OneTab 列表');
      const names = PagerFiles.names.filter(n => db.objectStoreNames.contains(n));
      const tx = db.transaction(names, 'readonly');
      const changes = Object.fromEntries(PagerFiles.names.map(n => [n, { put: [], remove: [] }]));
      const reads = [completed(tx)];
      if (full) {
        for (const n of names) {
          reads.push(result(tx.objectStore(n).getAll()).then(rows => { changes[n].put = rows; }));
        }
      } else {
        for (const [name, key] of keys.values()) {
          reads.push(result(tx.objectStore(name).get(key)).then(row => {
            if (row === undefined) changes[name].remove.push(key);
            else changes[name].put.push(row);
          }));
        }
      }
      await Promise.all(reads);
      if (full && !changes.item.put.some(row => row.id === 'root')) throw new Error('请先打开 OneTab 列表');
      return changes;
    } finally { db.close(); }
  }

  let timer;
  function schedule() {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      flush().catch(() => {});
    }, 900);
  }
  async function enqueue(change) {
    const db = await local();
    const tx = db.transaction(['config', 'pending'], 'readwrite');
    const done = completed(tx);
    const get = tx.objectStore('config').get('current');
    get.onsuccess = () => {
      if (!get.result?.enabled) return;
      const pending = tx.objectStore('pending');
      // An import or clear supersedes older hints; bound the queue during long offline periods.
      const count = pending.count();
      count.onsuccess = () => {
        if (change.full || count.result >= 512) {
          pending.clear();
          pending.add({ full: true, keys: [] });
        } else pending.add(change);
      };
    };
    await done;
    if (get.result?.enabled) schedule();
  }
  async function flush(force = false) {
    return lock(async () => {
      const state = await config();
      if (!state?.enabled) return;
      const db = await local();
      const queue = await result(db.transaction('pending').objectStore('pending').getAll());
      if (!force && !queue.length && state.last) return;
      try {
        if (await state.dir.queryPermission({ mode: 'readwrite' }) !== 'granted') {
          throw new Error('文件夹授权已失效，点击重新授权。');
        }
        const keys = new Map();
        for (const entry of queue) {
          for (const pair of entry.keys) keys.set(pair[0] + ':' + pair[1], pair);
        }
        let full = force || !state.last || state.last.depth >= 256 || queue.some(e => e.full) || keys.size > 4096;
        if (!full) {
          try {
            if (state.last.depth) await state.dir.getFileHandle(state.last.base);
            const previous = await state.dir.getFileHandle(state.last.name);
            if ((await previous.getFile()).size !== state.last.bytes) full = true;
          } catch (error) {
            if (error.name !== 'NotFoundError') throw error;
            full = true;
          }
        }
        const changes = await readSource(full, keys);
        const last = await PagerFiles.write(state.dir, full, state.last, changes);
        // Acknowledge exactly the hints read above. Writes during file I/O stay queued.
        state.last = last;
        await save(state, queue.at(-1)?.seq);
        await status(state);
        return last;
      } catch (error) {
        const reason = error.name === 'Error' ? error.message : '本地写入失败，请检查文件夹、空间及授权。';
        await status(state, reason);
        throw error;
      }
    });
  }
  async function ensureRetry() {
    if (!await chrome.alarms.get(alarm)) await chrome.alarms.create(alarm, { periodInMinutes: 5 });
  }
  async function enable(dir) {
    await lock(async () => {
      await ensureRetry();
      const state = { enabled: true, dir };
      await save(state);
      await status(state);
    });
    await flush(true);
  }
  async function pause() {
    await lock(async () => {
      const state = { enabled: false };
      await save(state, Number.MAX_SAFE_INTEGER);
      await chrome.alarms.clear(alarm);
      await status(state);
    });
  }
  if (typeof document === 'undefined') {
    chrome.runtime.onMessage.addListener((msg, sender, reply) => {
      if (sender.id !== chrome.runtime.id || !sender.url?.startsWith(chrome.runtime.getURL(''))) return;
      if (msg?.type !== 'pager:committed') return;
      enqueue(msg.change).then(() => reply(true), () => reply(false));
      return true;
    });
    chrome.alarms.onAlarm.addListener(event => {
      if (event.name === alarm) flush().catch(() => {});
    });
    chrome.runtime.onStartup.addListener(() => enqueue({ full: true, keys: [] }).catch(() => {}));
    chrome.runtime.onInstalled.addListener(() => enqueue({ full: true, keys: [] }).catch(() => {}));
    lock(async () => {
      if ((await config())?.enabled) {
        await ensureRetry();
        schedule();
      }
    }).catch(() => console.warn('本地备份初始化失败。'));
  }
  return { config, flush, enable, pause, enqueue };
})();
