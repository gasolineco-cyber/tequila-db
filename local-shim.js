/* Tequila DB — standalone runtime.
   The page was first built on claude.ai, where `claude.use("db")` etc. are provided by the platform.
   This shim provides the same small surface backed by a static data file + this device's localStorage,
   so the original page code runs unchanged outside claude.ai. */
(function () {
  const LS_PREFIX = "tqdb:";
  const read = (k, d) => { try { const v = localStorage.getItem(LS_PREFIX + k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(LS_PREFIX + k, JSON.stringify(v)); return true; } catch (_) { return false; } };

  let baseBrands = null;               // from data/brands.json
  const baseReady = fetch("data/brands.json", { cache: "no-cache" })
    .then(r => { if (!r.ok) throw new Error("data"); return r.json(); })
    .then(j => { baseBrands = Array.isArray(j) ? j : (j.brands || []); })
    .catch(() => { baseBrands = []; });

  const listeners = {};                // path -> [cb]
  function docsFor(path) {
    if (path === "brands") {
      const local = read("brands", {});                      // brands this person added or edited on this device
      const map = new Map((baseBrands || []).map(b => [b.id, b]));
      for (const [id, b] of Object.entries(local)) map.set(id, b);
      return [...map.values()].map(b => ({ id: b.id, data: () => { const c = Object.assign({}, b); delete c.id; return c; } }));
    }
    const store = read("col:" + path, {});
    return Object.entries(store).map(([id, v]) => ({ id, data: () => v }));
  }
  function emit(path) {
    const docs = docsFor(path);
    for (const cb of listeners[path] || []) { try { cb({ empty: docs.length === 0, docs }); } catch (_) {} }
  }
  function collection(path) {
    return {
      onSnapshot(cb) {
        (listeners[path] = listeners[path] || []).push(cb);
        (path === "brands" ? baseReady : Promise.resolve()).then(() => emit(path));
        return () => { listeners[path] = (listeners[path] || []).filter(x => x !== cb); };
      },
      doc(id) {
        return {
          async set(data) {
            const key = path === "brands" ? "brands" : "col:" + path;
            const store = read(key, {});
            store[id] = path === "brands" ? Object.assign({ id }, data) : data;
            if (!write(key, store)) { const e = new Error("storage"); e.code = "storage"; throw e; }
            emit(path);
          },
          async delete() {
            const key = path === "brands" ? "brands" : "col:" + path;
            const store = read(key, {}); delete store[id]; write(key, store); emit(path);
          }
        };
      }
    };
  }
  const db = { collection };
  const user = { id: async () => "local", can: async () => true };
  const caps = { db, user };
  window.claude = { use: name => Promise.resolve(caps[name] || null) };
})();
