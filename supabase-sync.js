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

  function applyRemoteData(data) {
    if (!data) return;
    try {
      if (Array.isArray(data.spots)) SHARED.saveSpots(data.spots);
      if (Array.isArray(data.journal)) SHARED.saveJournal(data.journal);
      if (Array.isArray(data.pieges)) SHARED.savePieges(data.pieges);
      if (data.settings && typeof data.settings === 'object') {
        SHARED.saveSettings(data.settings);
      }
    } catch (e) { console.warn('Application des données distantes échouée', e); }
  }

  function pushData() {
    if (!currentUser || !client) return Promise.resolve(false);
    var data = buildData();
    return client
      .from('nature_photo_sync')
      .upsert({
        user_id: currentUser.id,
        data: data,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' })
      .then(function (res) {
        if (res.error) { console.warn('Push échoué :', res.error.message); return false; }
        return true;
      });
  }

  function pullData() {
    if (!currentUser || !client) return Promise.resolve(false);
    return client
      .from('nature_photo_sync')
      .select('data')
      .eq('user_id', currentUser.id)
      .maybeSingle()
      .then(function (res) {
        if (res.error) { console.warn('Pull échoué :', res.error.message); return false; }
        if (res.data && res.data.data) {
          applyRemoteData(res.data.data);
          return true;
        }
        return false;
      });
  }

  function fullSync() {
    return pullData().then(function () { return pushData(); });
  }

  function schedulePush() {
    if (!currentUser) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      syncTimer = null;
      pushData();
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
    pushData: pushData,
    pullData: pullData,
    schedulePush: schedulePush
  };

  restoreSession(function (user) {
    if (user) {
      setTimeout(function () { pullData(); }, 800);
    }
  });
})();
