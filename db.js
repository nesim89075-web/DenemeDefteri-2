'use strict';
/* IndexedDB katmanı. Sürüm yükseltmelerinde mevcut veri ASLA silinmez:
   yalnızca eksik depolar oluşturulur. İleride şema değişirse VER artırılıp
   onupgradeneeded içinde "oldVersion" kontrolüyle ek adımlar yazılır. */
const DB = (() => {
  const NAME = 'denemeTakipDB', VER = 1;
  let db;
  function open() {
    return new Promise((res, rej) => {
      if (db) return res(db);
      const r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('categories')) d.createObjectStore('categories', { keyPath: 'id', autoIncrement: true });
        if (!d.objectStoreNames.contains('books')) d.createObjectStore('books', { keyPath: 'id', autoIncrement: true });
        if (!d.objectStoreNames.contains('trials')) d.createObjectStore('trials', { keyPath: 'id', autoIncrement: true }).createIndex('bookId', 'bookId');
        if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', { keyPath: 'key' });
      };
      r.onsuccess = () => { db = r.result; db.onversionchange = () => { db.close(); db = null; }; res(db); };
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('Veritabanı başka bir sekme tarafından engelleniyor.'));
    });
  }
  async function tx(stores, mode, fn) {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(stores, mode);
      const out = fn(t);
      t.oncomplete = () => res(out && 'result' in out ? out.result : out);
      t.onerror = t.onabort = () => rej(t.error || new Error('İşlem iptal edildi.'));
    });
  }
  const getAll = s => tx(s, 'readonly', t => t.objectStore(s).getAll());
  const get = (s, k) => tx(s, 'readonly', t => t.objectStore(s).get(k));
  const put = (s, v) => tx(s, 'readwrite', t => t.objectStore(s).put(v));
  const del = (s, k) => tx(s, 'readwrite', t => t.objectStore(s).delete(k));
  const delBook = id => tx(['books', 'trials'], 'readwrite', t => {
    t.objectStore('books').delete(id);
    const st = t.objectStore('trials');
    st.index('bookId').openKeyCursor(IDBKeyRange.only(id)).onsuccess = e => {
      const c = e.target.result; if (c) { st.delete(c.primaryKey); c.continue(); }
    };
  });
  // Tek işlemde tüm veriyi değiştirir: hata olursa hiçbir şey değişmez.
  const replaceAll = d => tx(['categories', 'books', 'trials'], 'readwrite', t => {
    for (const s of ['categories', 'books', 'trials']) {
      const st = t.objectStore(s); st.clear();
      d[s].forEach(v => st.put(v));
    }
  });
  async function init() {
    await open();
    if (!(await get('settings', 'seeded'))) {
      if (!(await getAll('categories')).length)
        for (const n of ['TYT', 'AYT', 'Diğer']) await put('categories', { name: n });
      await put('settings', { key: 'seeded', value: true });
    }
  }
  return { init, getAll, get, put, del, delBook, replaceAll };
})();
