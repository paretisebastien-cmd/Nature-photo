/* Stockage des photos en IndexedDB. */
(function () {
  var DB_NAME = "nature_photo_store";
  var STORE = "photos";
  var dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }

  function tx(mode) {
    return openDB().then(function (db) {
      return db.transaction(STORE, mode).objectStore(STORE);
    });
  }

  window.PHOTO_STORE = {
    save: function (id, dataUrl) {
      return tx("readwrite").then(function (store) {
        return new Promise(function (resolve, reject) {
          var req = store.put({ id: id, dataUrl: dataUrl, savedAt: Date.now() });
          req.onsuccess = function () { resolve(true); };
          req.onerror = function () { reject(req.error); };
        });
      });
    },
    get: function (id) {
      return tx("readonly").then(function (store) {
        return new Promise(function (resolve) {
          var req = store.get(id);
          req.onsuccess = function () { resolve(req.result ? req.result.dataUrl : null); };
          req.onerror = function () { resolve(null); };
        });
      });
    },
    delete: function (id) {
      return tx("readwrite").then(function (store) {
        return new Promise(function (resolve) {
          var req = store.delete(id);
          req.onsuccess = function () { resolve(true); };
          req.onerror = function () { resolve(false); };
        });
      });
    },
    listAll: function () {
      return tx("readonly").then(function (store) {
        return new Promise(function (resolve) {
          var req = store.getAll();
          req.onsuccess = function () { resolve(req.result || []); };
          req.onerror = function () { resolve([]); };
        });
      });
    }
  };
})();
