/* Synchronisation Supabase pour Nature & Photo.
   Charge supabase-js depuis un CDN, gère Auth + upsert/pull. */
(function () {
  var loaded = false;
  var client = null;
  var currentUser = null;
  var syncTimer = null;
  var SYNC_DEBOUNCE = 1500;

  function loadSupabase(cb) {
    if (window.supabase && window.supabase.createClient) { cb(); return; }
    if (loaded) { setTimeout(function () { loadSupabase(cb); }, 200); return; }
    loaded = true;
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
    s.onload = function () { cb(); };
    s.onerror = function () { console.error('Impossible de charger supabase-js'); };
    document.head.appendChild(s);
  }

  function initClient() {
    if (client) return client;
    if (!window.SUPABASE_CONFIG || !window.SUPABASE_CONFIG.URL || window.SUPABASE_CONFIG.URL.indexOf('VOTRE_PROJET') !== -1) {
      return null;
    }
    client = window.supabase.createClient(
      window.SUPABASE_CONFIG.URL,
      window.SUPABASE_CONFIG.ANON_KEY
    );
    return client;
  }

  function restoreSession(cb) {
    loadSupabase(function () {
      var c = initClient();
      if (!c) { cb(null); return; }
      c.auth.getSession().then(function (res) {
        currentUser = res.data && res.data.session ? res.data.session.user : null;
        cb(currentUser);
      }).catch(function () { cb(null); });
    });
  }

  function buildData() {
    return {
      spots: SHARED.getSpots(),
      journal: SHARED.getJournal(),
      pieges: SHARED.getPieges(),
      settings: SHARED.getSettings(),
      syncedAt: new Date().toISOString()
    };
  }

  function read(key, def) {
    try { return JSON.parse(localStorage.getItem(key)) || def; } catch (e) { return def; }
  }

  // Réunit les données en ligne et celles de l'appareil : rien n'est écrasé
  function merge(remote) {
    var deleted = Object.assign({}, remote.deleted, read(SHARED.DELETED_KEY, {}));
    [['spots', SHARED.SPOTS_KEY], ['journal', SHARED.JOURNAL_KEY], ['pieges', SHARED.PIEGES_KEY]].forEach(function (p) {
      var items = new Map();
      (remote[p[0]] || []).concat(read(p[1], [])).forEach(function (x) {
        var other = items.get(x.id);
        if (!other || (x.updatedAt || '') >= (other.updatedAt || '')) items.set(x.id, x);
      });
      var list = Array.from(items.values()).filter(function (x) { return !deleted[x.id]; });
      list.sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
      localStorage.setItem(p[1], JSON.stringify(list));
    });
    localStorage.setItem(SHARED.DELETED_KEY, JSON.stringify(deleted));
    var settings = Object.assign({}, remote.settings, read(SHARED.SETTINGS_KEY, {}));
    var online = remote.settings && remote.settings.navConfig;
    if (online && (!settings.navConfig || online.at > settings.navConfig.at)) settings.navConfig = online;
    localStorage.setItem(SHARED.SETTINGS_KEY, JSON.stringify(settings));
  }

  var queue = Promise.resolve();

  function syncNow() {
    if (!currentUser || !client) return Promise.resolve(false);
    return client.from('nature_photo_sync').select('data')
      .eq('user_id', currentUser.id).maybeSingle()
      .then(function (res) {
        if (res.error) throw res.error;
        merge((res.data && res.data.data) || {});
        var data = buildData();
        data.deleted = read(SHARED.DELETED_KEY, {});
        return client.from('nature_photo_sync').upsert(
          { user_id: currentUser.id, data: data, updated_at: new Date().toISOString() },
          { onConflict: 'user_id' });
      })
      .then(function (res) {
        if (res.error) throw res.error;
        return true;
      });
  }

  // Une synchronisation à la fois
  function fullSync() {
    var run = queue.then(syncNow);
    queue = run.catch(function (e) { console.warn('Synchronisation échouée :', e.message); });
    return run;
  }

  function schedulePush() {
    if (!currentUser) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      syncTimer = null;
      fullSync().catch(function () {});
    }, SYNC_DEBOUNCE);
  }

  window.SUPABASE_SYNC = {
    restoreSession: restoreSession,
    initClient: initClient,

    signUp: function (email, password) {
      return initClient().auth.signUp({ email: email, password: password });
    },

    signIn: function (email, password) {
      return initClient().auth.signInWithPassword({ email: email, password: password })
        .then(function (res) {
          if (res.data && res.data.user) currentUser = res.data.user;
          return res;
        });
    },

    signOut: function () {
      if (!client) return Promise.resolve();
      currentUser = null;
      return client.auth.signOut();
    },

    getUser: function () { return currentUser; },
    isSignedIn: function () { return !!currentUser; },

    fullSync: fullSync,
    pushData: fullSync,
    pullData: fullSync,
    schedulePush: schedulePush
  };

  restoreSession(function (user) {
    if (user) {
      fullSync().catch(function () {});
    }
  });
})();
