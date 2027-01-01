// Only observe mutations. Keep OneTab's transactions, handlers and return values intact.
(() => {
  const changes = new WeakMap();
  const stores = new Set(['item', 'attr', 'shareUpdate']);
  const worker = typeof document === 'undefined';
  function observe(store, key, full) {
    const tx = store.transaction;
    if (tx.db.name !== 'onetab' || !stores.has(store.name) || tx.mode !== 'readwrite') return;
    let batch = changes.get(tx);
    if (!batch) {
      batch = { full: false, keys: new Map() };
      changes.set(tx, batch);
      tx.addEventListener('complete', () => {
        const change = { full: batch.full, keys: [...batch.keys.values()] };
        const pending = worker ? PagerVault.enqueue(change) :
          chrome.runtime.sendMessage({ type: 'pager:committed', change });
        pending.catch(() => console.warn('本地备份通知中断，下次启动将重新核对。'));
      }, { once: true });
    }
    if (batch.full) return;
    if (full || typeof key !== 'string' || batch.keys.size >= 4096) {
      batch.full = true;
      batch.keys.clear();
    } else {
      batch.keys.set(store.name + ':' + key, [store.name, key]);
    }
  }

  for (const method of ['put', 'add', 'delete', 'clear']) {
    const original = IDBObjectStore.prototype[method];
    IDBObjectStore.prototype[method] = function (...args) {
      const request = original.apply(this, args);
      try {
        const key = method === 'delete' ? args[0] : args[0]?.id;
        observe(this, key, method === 'clear');
      } catch (error) { console.warn('本地备份观察失败', error.name); }
      return request;
    };
  }
  for (const method of ['update', 'delete']) {
    const original = IDBCursor.prototype[method];
    IDBCursor.prototype[method] = function (...args) {
      const request = original.apply(this, args);
      try { observe(this.source.objectStore || this.source, this.primaryKey, false); }
      catch (error) { console.warn('本地备份观察失败', error.name); }
      return request;
    };
  }

  if (worker || !['/onetab.html', '/options.html'].includes(location.pathname)) return;
  document.addEventListener('DOMContentLoaded', () => {
    const link = document.createElement('a');
    link.id = 'pager-vault-link';
    link.href = chrome.runtime.getURL('vault/index.html');
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = '本地备份';
    link.style.cssText = 'position:fixed;bottom:16px;right:20px;z-index:2147483600;padding:7px 13px;' +
      'border-radius:18px;background:#145892;color:white;box-shadow:0 2px 9px #0002;' +
      'font:14px/20px system-ui;text-decoration:none;';
    document.body.append(link);
    function refresh() {
      chrome.storage.local.get('pagerVaultStatus').then(({ pagerVaultStatus: s }) => {
        link.textContent = s?.error ? '备份待处理' : '本地备份';
        link.style.background = s?.error ? '#a03919' : '#145892';
        link.title = s?.error || (s?.time ? '上次备份 ' + new Date(s.time).toLocaleString() : '设置自动备份');
      });
    }
    refresh();
    chrome.storage.onChanged.addListener(changes => { if (changes.pagerVaultStatus) refresh(); });
  }, { once: true });
})();
