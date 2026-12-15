// Penghubung lokal: meniru window.claude (db, user, assets) dengan memanggil backend
// di server/server.js. File ini HANYA dipakai saat dijalankan lokal.
// Di claude.ai, window.claude sudah disediakan platform, sehingga file ini dilewati.
(function () {
  if (window.claude) return;

  const POLL_MS = 2000;
  let cache = {};
  let cacheStr = "";
  const listeners = new Set();

  // Identitas pengguna sederhana per browser
  let userId = localStorage.getItem("local-user-id");
  if (!userId) {
    userId = "u_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem("local-user-id", userId);
  }

  function notify() {
    listeners.forEach((fn) => {
      try { fn(); } catch (e) { console.error(e); }
    });
  }

  async function fetchStore() {
    try {
      const r = await fetch("/api/store", { cache: "no-store" });
      if (!r.ok) return;
      const text = await r.text();
      if (text !== cacheStr) {
        cacheStr = text;
        cache = JSON.parse(text);
        notify();
      }
    } catch (e) {
      /* server belum siap atau sedang mati: coba lagi nanti */
    }
  }

  const ready = fetchStore();
  setInterval(fetchStore, POLL_MS);

  function docSnap(path) {
    const has = Object.prototype.hasOwnProperty.call(cache, path);
    return {
      id: path.split("/").pop(),
      exists: has,
      data: () => (has ? JSON.parse(JSON.stringify(cache[path])) : undefined),
      metadata: { fromCache: false, hasPendingWrites: false },
    };
  }

  function docsIn(collPath) {
    const prefix = collPath + "/";
    return Object.keys(cache)
      .filter((k) => k.indexOf(prefix) === 0 && k.slice(prefix.length).indexOf("/") === -1)
      .map((k) => docSnap(k));
  }

  function makeDoc(path) {
    return {
      id: path.split("/").pop(),
      path,
      get: async () => { await fetchStore(); return docSnap(path); },
      set: async (data) => {
        const r = await fetch("/api/doc", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path, data }),
        });
        if (!r.ok) {
          const err = await r.json().catch(() => ({}));
          throw { code: err.error === "invalid_path" ? "invalid_argument" : "unavailable", message: err.error || "save failed" };
        }
        cache[path] = JSON.parse(JSON.stringify(data));
        cacheStr = "";
        notify();
      },
      update: async (data) => {
        const cur = cache[path];
        if (!cur) throw { code: "invalid_argument", message: "document not found" };
        return makeDoc(path).set(Object.assign({}, cur, data));
      },
      delete: async () => {
        throw { code: "invalid_argument", message: "delete tidak didukung di mode lokal" };
      },
      onSnapshot: (next) => {
        const fn = () => next(docSnap(path));
        let active = true;
        ready.then(() => { if (active) { listeners.add(fn); fn(); } });
        return () => { active = false; listeners.delete(fn); };
      },
      collection: (sub) => makeColl(path + "/" + sub),
    };
  }

  function makeColl(path) {
    return {
      path,
      doc: (id) => makeDoc(path + "/" + (id || "d_" + Math.random().toString(36).slice(2, 10))),
      add: async (data) => {
        const d = makeDoc(path + "/d_" + Math.random().toString(36).slice(2, 10));
        await d.set(data);
        return d;
      },
      onSnapshot: (next) => {
        const fn = () => {
          const docs = docsIn(path);
          next({ docs, size: docs.length, empty: docs.length === 0, docChanges: () => [] });
        };
        let active = true;
        ready.then(() => { if (active) { listeners.add(fn); fn(); } });
        return () => { active = false; listeners.delete(fn); };
      },
    };
  }

  const dbApi = {
    doc: (path) => makeDoc(path),
    collection: (path) => makeColl(path),
  };

  const userApi = {
    id: async () => userId,
    can: async () => true,
    isOwner: async () => true,
  };

  const assetsApi = {
    upload: async (blob) => {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      const r = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: blob.type, data }),
      });
      if (!r.ok) throw { code: "unsupported_type", message: "upload failed" };
      return r.json();
    },
  };

  const apis = { db: dbApi, user: userApi, assets: assetsApi };
  window.claude = {
    use: async (name) => apis[name] || null,
  };
})();
