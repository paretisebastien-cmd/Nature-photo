// shared.js — utilitaires communs, stockage, sauvegarde, GBIF, eBird, météo, fichier local auto, BAN, pièges

const SHARED = {
  URLS: {
    hub: "https://paretisebastien-cmd.github.io/Nature-photo/",
    naturalist: "https://paretisebastien-cmd.github.io/Nature-photo/naturalist.html",
    spots: "https://paretisebastien-cmd.github.io/Nature-photo/spots.html",
    journal: "https://paretisebastien-cmd.github.io/Nature-photo/journal.html",
    calendrier: "https://paretisebastien-cmd.github.io/Nature-photo/calendrier.html",
    pieges: "https://paretisebastien-cmd.github.io/Nature-photo/pieges.html",
    parametres: "https://paretisebastien-cmd.github.io/Nature-photo/parametres.html",
    photometeo: "https://paretisebastien-cmd.github.io/meteo-photographe-v2/"
  },

  getUrlCoords() {
    const params = new URLSearchParams(window.location.search);
    const lat = parseFloat(params.get("lat"));
    const lng = parseFloat(params.get("lng"));
    if (!isNaN(lat) && !isNaN(lng)) return { latitude: lat, longitude: lng };
    return null;
  },

  buildUrl(base, lat, lng) {
    return `${base}?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}`;
  },

  escapeHtml(text) {
    if (!text) return "";
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  },

  // Note la date des éléments modifiés et retient les suppressions (pour la synchro)
  DELETED_KEY: "nature_deleted_v1",

  saveList(key, list) {
    let old = [], deleted = {};
    try { old = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}
    try { deleted = JSON.parse(localStorage.getItem(this.DELETED_KEY)) || {}; } catch (e) {}
    const before = new Map(old.map(x => [x.id, JSON.stringify(x)]));
    const now = new Date().toISOString();
    list.forEach(x => {
      if (before.has(x.id) && before.get(x.id) !== JSON.stringify(x)) x.updatedAt = now;
      before.delete(x.id);
    });
    before.forEach((v, id) => { deleted[id] = now; });
    localStorage.setItem(this.DELETED_KEY, JSON.stringify(deleted));
    localStorage.setItem(key, JSON.stringify(list));
    if (window.SUPABASE_SYNC) window.SUPABASE_SYNC.schedulePush();
  },

  // --- Spots ---
  SPOTS_KEY: "nature_spots_v1",

  getSpots() {
    try {
      const raw = localStorage.getItem(this.SPOTS_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  },

  saveSpots(spots) {
    this.saveList(this.SPOTS_KEY, spots);
  },

  addSpot(spot) {
    const spots = this.getSpots();
    const exists = spots.some(s =>
      Math.abs(s.lat - spot.lat) < 0.0001 && Math.abs(s.lng - spot.lng) < 0.0001
    );
    if (exists) return { added: false, spots };
    spot.id = "spot_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    spot.createdAt = new Date().toISOString();
    spots.unshift(spot);
    this.saveSpots(spots);
    return { added: true, spots };
  },

  deleteSpot(id) {
    const spots = this.getSpots().filter(s => s.id !== id);
    this.saveSpots(spots);
    return spots;
  },

  updateSpot(id, patch) {
    const spots = this.getSpots().map(s => s.id === id ? { ...s, ...patch } : s);
    this.saveSpots(spots);
    return spots;
  },

  // --- Journal ---
  JOURNAL_KEY: "nature_journal_v1",

  getJournal() {
    try {
      const raw = localStorage.getItem(this.JOURNAL_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  },

  saveJournal(entries) {
    this.saveList(this.JOURNAL_KEY, entries);
  },

  addJournalEntry(entry) {
    const entries = this.getJournal();
    entry.id = "sortie_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    entry.createdAt = new Date().toISOString();
    entries.unshift(entry);
    this.saveJournal(entries);
    return { added: true, entries };
  },

  updateJournalEntry(id, patch) {
    const entries = this.getJournal().map(e => e.id === id ? { ...e, ...patch } : e);
    this.saveJournal(entries);
    return entries;
  },

  deleteJournalEntry(id) {
    const entries = this.getJournal().filter(e => e.id !== id);
    this.saveJournal(entries);
    return entries;
  },

  // --- Pièges photo ---
  PIEGES_KEY: "nature_pieges_v1",

  getPieges() {
    try {
      const raw = localStorage.getItem(this.PIEGES_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  },

  savePieges(pieges) {
    this.saveList(this.PIEGES_KEY, pieges);
  },

  addPiege(piege) {
    const pieges = this.getPieges();
    piege.id = "piege_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    piege.createdAt = new Date().toISOString();
    piege.observations = Array.isArray(piege.observations) ? piege.observations : [];
    pieges.unshift(piege);
    this.savePieges(pieges);
    return { added: true, pieges };
  },

  updatePiege(id, patch) {
    const pieges = this.getPieges().map(p => p.id === id ? { ...p, ...patch } : p);
    this.savePieges(pieges);
    return pieges;
  },

  deletePiege(id) {
    const pieges = this.getPieges().filter(p => p.id !== id);
    this.savePieges(pieges);
    return pieges;
  },

  addObservationToPiege(piegeId, obs) {
    const pieges = this.getPieges();
    const piege = pieges.find(p => p.id === piegeId);
    if (!piege) return null;
    if (!Array.isArray(piege.observations)) piege.observations = [];
    obs.id = "obs_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    piege.observations.unshift(obs);
    this.savePieges(pieges);
    return piege;
  },

  deleteObservationFromPiege(piegeId, obsId) {
    const pieges = this.getPieges();
    const piege = pieges.find(p => p.id === piegeId);
    if (!piege || !Array.isArray(piege.observations)) return null;
    piege.observations = piege.observations.filter(o => o.id !== obsId);
    this.savePieges(pieges);
    return piege;
  },

  // --- Réglages ---
  SETTINGS_KEY: "nature_settings_v1",

  getSettings() {
    try {
      const raw = localStorage.getItem(this.SETTINGS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  },

  saveSettings(settings) {
    localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
    if (window.SUPABASE_SYNC) window.SUPABASE_SYNC.schedulePush();
  },

  getSetting(key, defaultValue) {
    const s = this.getSettings();
    return s[key] !== undefined ? s[key] : defaultValue;
  },

  setSetting(key, value) {
    const s = this.getSettings();
    s[key] = value;
    if (key === "lastFileWrite" || key === "lastBackupDate") {
      localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(s));
    } else {
      this.saveSettings(s);
    }
  },

  // --- Sauvegarde globale ---
  buildBackupObject() {
    return {
      app: "Nature & Photo",
      version: 3,
      exportedAt: new Date().toISOString(),
      spots: this.getSpots(),
      journal: this.getJournal(),
      pieges: this.getPieges(),
      settings: this.getSettings()
    };
  },

  exportBackup() {
    const data = this.buildBackupObject();
    this.downloadJson(data, `sauvegarde-nature-photo-${new Date().toISOString().split("T")[0]}.json`);
    this.setSetting("lastBackupDate", new Date().toISOString());
    return data;
  },

  downloadJson(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  importBackup(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (!data || typeof data !== "object") throw new Error("Format invalide");

          let spotsAdded = 0;
          if (Array.isArray(data.spots)) {
            const existing = this.getSpots();
            const merged = [...existing];
            data.spots.forEach(s => {
              if (s && typeof s.lat === "number" && typeof s.lng === "number") {
                const dup = merged.some(m =>
                  Math.abs(m.lat - s.lat) < 0.0001 && Math.abs(m.lng - s.lng) < 0.0001
                );
                if (!dup) {
                  if (!s.id) s.id = "spot_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
                  merged.push(s); spotsAdded++;
                }
              }
            });
            localStorage.setItem(this.SPOTS_KEY, JSON.stringify(merged));
          }

          let journalAdded = 0;
          if (Array.isArray(data.journal)) {
            const existing = this.getJournal();
            const existingIds = new Set(existing.map(j => j.id));
            const merged = [...existing];
            data.journal.forEach(j => {
              if (j && typeof j === "object") {
                const id = j.id || ("sortie_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8));
                if (!existingIds.has(id)) {
                  j.id = id;
                  merged.push(j);
                  journalAdded++;
                }
              }
            });
            localStorage.setItem(this.JOURNAL_KEY, JSON.stringify(merged));
          }

          let piegesAdded = 0;
          if (Array.isArray(data.pieges)) {
            const existing = this.getPieges();
            const existingIds = new Set(existing.map(p => p.id));
            const merged = [...existing];
            data.pieges.forEach(p => {
              if (p && typeof p === "object") {
                const id = p.id || ("piege_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8));
                if (!existingIds.has(id)) {
                  p.id = id;
                  if (!Array.isArray(p.observations)) p.observations = [];
                  merged.push(p);
                  piegesAdded++;
                }
              }
            });
            localStorage.setItem(this.PIEGES_KEY, JSON.stringify(merged));
          }

          if (data.settings && typeof data.settings === "object") {
            localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(data.settings));
          }

          resolve({
            spotsAdded,
            totalSpots: this.getSpots().length,
            journalAdded,
            totalJournal: this.getJournal().length,
            piegesAdded,
            totalPieges: this.getPieges().length
          });
        } catch (err) { reject(err); }
      };
      reader.onerror = () => reject(new Error("Erreur de lecture"));
      reader.readAsText(file);
    });
  },

  clearAllData() {
    localStorage.removeItem(this.SPOTS_KEY);
    localStorage.removeItem(this.JOURNAL_KEY);
    localStorage.removeItem(this.PIEGES_KEY);
    localStorage.removeItem(this.SETTINGS_KEY);
  },

  // --- Bandeau de sauvegarde ---
  shouldRemindBackup() {
    const last = this.getSetting("lastBackupDate", null);
    const intervalDays = parseInt(this.getSetting("backupIntervalDays", 7), 10);
    if (!last) return { remind: true, daysSince: null, intervalDays };
    const daysSince = Math.floor((Date.now() - new Date(last).getTime()) / 86400000);
    return { remind: daysSince >= intervalDays, daysSince, intervalDays };
  },

  initBackupBanner() {
    const banner = document.getElementById("backupBanner");
    if (!banner) return;

    const autoDownload = this.getSetting("autoDownloadBackup", false);
    const check = this.shouldRemindBackup();

    if (!check.remind) { banner.classList.remove("visible"); return; }

    const daysText = check.daysSince === null
      ? "Aucune sauvegarde effectuée"
      : `Dernière sauvegarde : il y a ${check.daysSince} jour(s)`;

    banner.innerHTML = `
      <span>💾 ${daysText} — sauvegarde recommandée (tous les ${check.intervalDays} jours).</span>
      <button id="bannerBackupBtn">Exporter maintenant</button>
    `;
    banner.classList.add("visible");

    document.getElementById("bannerBackupBtn").addEventListener("click", () => {
      this.exportBackup();
      banner.classList.remove("visible");
    });

    if (autoDownload) {
      this.exportBackup();
      banner.classList.remove("visible");
    }
  },

  buildMailtoBackup() {
    const email = this.getSetting("backupEmail", "");
    if (!email) return null;
    const subject = `Sauvegarde Nature & Photo — ${new Date().toLocaleDateString("fr-FR")}`;
    const spots = this.getSpots();
    const journal = this.getJournal();
    const pieges = this.getPieges();
    const body = [
      "Bonjour,",
      "",
      "Veuillez trouver ci-dessous (ou en pièce jointe) la sauvegarde de mon carnet Nature & Photo.",
      "",
      `Date : ${new Date().toLocaleString("fr-FR")}`,
      `Spots : ${spots.length}`,
      `Sorties : ${journal.length}`,
      `Pièges : ${pieges.length}`,
      "",
      "Pensez à joindre le fichier JSON qui vient d'être téléchargé par l'application.",
      "",
      "— Envoyé depuis Nature & Photo"
    ].join("\n");
    return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  },

  // --- Météo Open-Meteo ---
  async fetchWeatherSummary(lat, lng, date, time) {
    const fields = "temperature_2m,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation";
    const pad = n => String(n).padStart(2, "0");
    const now = new Date();
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    // Sortie du jour sans heure : météo du moment. Sinon : météo à la date et l'heure de la sortie.
    const useCurrent = !date || (date === today && !time);
    // Au-delà de 90 jours, il faut interroger les archives
    const old = !useCurrent && (now - new Date(date + "T12:00:00")) > 90 * 86400000;
    const base = old ? "https://archive-api.open-meteo.com/v1/archive" : "https://api.open-meteo.com/v1/forecast";
    const query = useCurrent ? `&current=${fields}` : `&hourly=${fields}&start_date=${date}&end_date=${date}`;
    const res = await fetch(`${base}?latitude=${lat}&longitude=${lng}${query}&timezone=auto`);
    if (!res.ok) throw new Error(`Météo ${res.status}`);
    const data = await res.json();
    let c = data.current || {};
    if (!useCurrent) {
      const hour = time ? Number(time.slice(0, 2)) : 12;
      c = {};
      fields.split(",").forEach(k => { c[k] = data.hourly?.[k]?.[hour] ?? undefined; });
      if (c.temperature_2m === undefined) throw new Error("Météo indisponible pour cette date");
    }
    const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                  "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"];
    const windDir = c.wind_direction_10m !== undefined
      ? dirs[Math.round(c.wind_direction_10m / 22.5) % 16]
      : null;
    return {
      temp: c.temperature_2m,
      clouds: c.cloud_cover,
      wind: c.wind_speed_10m,
      windDir,
      gusts: c.wind_gusts_10m,
      rain: c.precipitation
    };
  },

  // --- eBird ---
  async fetchEBirdNearby(lat, lng, radiusKm, days = 10) {
    const apiKey = this.getSetting("ebirdApiKey", "");
    if (!apiKey) throw new Error("Clé API eBird manquante (à renseigner dans Paramètres)");

    const dist = Math.min(radiusKm, 50);
    const params = new URLSearchParams({
      lat: lat.toFixed(4), lng: lng.toFixed(4), dist: dist, back: days
    });

    const url = `https://api.ebird.org/v2/data/obs/geo/recent?${params.toString()}`;
    const res = await fetch(url, { headers: { "X-eBirdApiToken": apiKey } });
    if (!res.ok) throw new Error(`eBird ${res.status}`);
    const data = await res.json();

    return (data || []).map(o => ({
      source: "ebird",
      id: o.subId,
      taxon: {
        name: o.sciName || "",
        preferred_common_name: o.comName || o.sciName || "",
        iconic_taxon_name: "Aves",
        taxon_names: []
      },
      observed_on: o.obsDt ? o.obsDt.split(" ")[0] : null,
      place_guess: o.locName || "",
      latitude: o.lat,
      longitude: o.lng,
      photo: null,
      photoLarge: null,
      user: { login: o.userDisplayName || "eBird" },
      quality_grade: "ebird",
      description: o.howMany ? `Nombre observé : ${o.howMany}` : ""
    }));
  },

  // --- Recherche de lieu via BAN ---
  async searchPlace(query) {
    if (!query || query.trim().length < 2) return [];
    const url = `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(query.trim())}&limit=6&type=municipality`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Erreur BAN " + res.status);
    const data = await res.json();
    return (data.features || []).map(f => ({
      label: f.properties.label,
      name: f.properties.name,
      citycode: f.properties.citycode,
      postcode: f.properties.postcode,
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0]
    }));
  },

  saveLastPlace(place) {
    this.setSetting("lastPlace", place || null);
  },

  getLastPlace() {
    return this.getSetting("lastPlace", null);
  },

  // --- Sauvegarde automatique fichier local ---
  _backupHandle: null,

  async initAutoBackupHandle() {
    if (!("showSaveFilePicker" in window)) return null;
    if (this._backupHandle) return this._backupHandle;

    try {
      const db = await this.openBackupDB();
      const handle = await this.getStoredHandle(db);
      if (handle) {
        const perm = await handle.queryPermission({ mode: "readwrite" });
        if (perm === "granted") {
          this._backupHandle = handle;
          return handle;
        }
      }
    } catch (e) {
      console.warn("Auto backup handle indisponible :", e);
    }
    return null;
  },

  openBackupDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("nature_photo_backup", 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore("handles");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  getStoredHandle(db) {
    return new Promise((resolve) => {
      const tx = db.transaction("handles", "readonly");
      const store = tx.objectStore("handles");
      const req = store.get("backupFile");
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  },

  async storeHandle(handle) {
    const db = await this.openBackupDB();
    const tx = db.transaction("handles", "readwrite");
    tx.objectStore("handles").put(handle, "backupFile");
    return new Promise((resolve) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  },


};

// --- Icônes de l'accueil et barre du bas (personnalisables dans Paramètres) ---
(function initNavigation() {
  // [identifiant, icône, nom, adresse]
  const TOOLS = [
    ["naturalist", "🐾", "Naturalist"], ["spots", "⭐", "Spots"], ["journal", "📓", "Journal"],
    ["calendrier", "📅", "Calendrier"], ["activite", "🌿", "Activité"], ["vent", "💨", "Vent"],
    ["pieges", "📷", "Pièges"], ["meteo", "🌤️", "Météo", "https://paretisebastien-cmd.github.io/meteo-photographe-v2/"],
    ["parametres", "⚙️", "Réglages"], ["tuto", "📖", "Tuto"]
  ];
  const find = id => TOOLS.find(t => t[0] === id);
  const url = t => t[3] || t[0] + ".html";
  const current = location.pathname.split("/").pop().replace(".html", "") || "index";

  function config() {
    const c = SHARED.getSetting("navConfig", {});
    const order = (c.order || []).filter(find);
    TOOLS.forEach(t => { if (!order.includes(t[0])) order.push(t[0]); });
    return { order, bar: (c.bar || ["spots", "journal", "vent"]).filter(find).slice(0, 4) };
  }

  function apply() {
    const { order, bar } = config();
    const grid = document.querySelector(".tools-grid");
    if (grid) order.forEach(id => {
      const link = grid.querySelector(`a[href="${url(find(id))}"]`);
      if (link) grid.appendChild(link);
    });
    let nav = document.querySelector(".bottom-nav");
    if (!nav) {
      nav = document.createElement("nav");
      nav.className = "bottom-nav";
      nav.setAttribute("aria-label", "Navigation principale");
      document.body.appendChild(nav);
    }
    const tabs = [["index", "🏠", "Accueil"]].concat(order.filter(id => bar.includes(id)).map(find));
    nav.innerHTML = tabs.map(t =>
      `<a href="${url(t)}"${t[0] === current ? ' class="active" aria-current="page"' : ""}><span aria-hidden="true">${t[1]}</span>${t[2]}</a>`).join("");
  }

  function save(order, bar) {
    SHARED.setSetting("navConfig", { order, bar, at: new Date().toISOString() });
    apply();
  }

  function settingsCard() {
    const card = document.createElement("div");
    card.className = "card";
    const zone = document.getElementById("clearAllBtn").closest(".card");
    zone.parentNode.insertBefore(card, zone);
    function render() {
      const { order, bar } = config();
      card.innerHTML = `<h2>🧩 Mes icônes et ma barre du bas</h2>
        <p>Les flèches changent l’ordre. Cochez jusqu’à 4 onglets pour la barre du bas (Accueil y reste toujours).</p>` +
        order.map((id, i) => {
          const t = find(id);
          return `<div style="display:flex;align-items:center;gap:8px;padding:4px 0;">
            <label style="flex:1;display:flex;align-items:center;gap:8px;margin:0;">
              <input type="checkbox" data-id="${id}" ${bar.includes(id) ? "checked" : ""} style="width:auto;" /> ${t[1]} ${t[2]}</label>
            <button data-move="-1" data-i="${i}" aria-label="Monter ${t[2]}" ${i === 0 ? "disabled" : ""} style="padding:6px 12px;">▲</button>
            <button data-move="1" data-i="${i}" aria-label="Descendre ${t[2]}" ${i === order.length - 1 ? "disabled" : ""} style="padding:6px 12px;">▼</button></div>`;
        }).join("") + `<div data-msg style="color:#a33;font-size:0.85rem;"></div>`;
    }
    card.addEventListener("click", e => {
      const b = e.target.closest("button[data-move]");
      if (!b) return;
      const { order, bar } = config();
      const i = Number(b.dataset.i), j = i + Number(b.dataset.move);
      [order[i], order[j]] = [order[j], order[i]];
      save(order, bar);
      render();
    });
    card.addEventListener("change", e => {
      const { order, bar } = config();
      const id = e.target.dataset.id;
      if (e.target.checked && bar.length >= 4) {
        e.target.checked = false;
        card.querySelector("[data-msg]").textContent = "4 onglets maximum : décochez-en un d’abord.";
        return;
      }
      save(order, e.target.checked ? bar.concat(id) : bar.filter(x => x !== id));
      render();
    });
    render();
  }

  function build() {
    if (current === "splash") return;
    const style = document.createElement("style");
    style.textContent = `
      .bottom-nav { position: fixed; left: 0; right: 0; bottom: 0; z-index: 900; display: flex;
        background: #fff; border-top: 1px solid #d8e6d8; box-shadow: 0 -2px 10px rgba(0,0,0,0.08);
        padding-bottom: env(safe-area-inset-bottom, 0px); }
      .bottom-nav a { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 2px;
        padding: 8px 0; font-size: 0.72rem; font-weight: 600; color: #5a755a; text-decoration: none; }
      .bottom-nav a span { font-size: 1.35rem; line-height: 1; }
      .bottom-nav a.active { color: #1f5c25; background: #eaf6eb; }
      body { padding-bottom: calc(76px + env(safe-area-inset-bottom, 0px)) !important; }
    `;
    document.head.appendChild(style);
    apply();
    if (document.getElementById("clearAllBtn")) settingsCard();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();

// --- Accueil : la semaine pour la photo (7 jours) ---
(function initPhotoWeek() {
  function sky(code) {
    if (code === 0) return "☀️";
    if (code <= 2) return "⛅";
    if (code === 3) return "☁️";
    if (code <= 48) return "🌫️";
    if (code >= 95) return "⛈️";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "🌨️";
    return "🌧️";
  }
  function rate(code, rain, wind) {
    if (code >= 95 || rain >= 5 || wind >= 40) return ["🔴", "difficile"];
    if (rain >= 1 || wind >= 25) return ["🟠", "moyenne"];
    return ["🟢", "bonne"];
  }
  function build() {
    const list = document.getElementById("weekList");
    // L’accueil possède désormais son propre panneau « Ma semaine » ;
    // ne pas injecter une seconde section météo dans ce panneau.
    if (!list || list.closest(".week-preview") || !navigator.geolocation) return;
    const title = list.previousElementSibling;
    const box = document.createElement("section");
    box.innerHTML = `<h2 class="section-title">📸 La semaine pour la photo</h2>
      <div style="display:flex;gap:4px;margin-bottom:6px;" id="photoDays">Chargement…</div>
      <div style="font-size:0.75rem;color:#5a755a;margin-bottom:18px;">🟢 bonne · 🟠 moyenne · 🔴 difficile (selon la pluie, le vent et les orages)</div>`;
    title.parentNode.insertBefore(box, title);
    const days = box.querySelector("#photoDays");

    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${pos.coords.latitude.toFixed(3)}&longitude=${pos.coords.longitude.toFixed(3)}` +
          `&daily=weather_code,temperature_2m_min,temperature_2m_max,precipitation_sum,wind_speed_10m_max&timezone=auto&forecast_days=7`);
        if (!res.ok) throw new Error();
        const d = (await res.json()).daily;
        days.innerHTML = d.time.map((date, i) => {
          const name = i === 0 ? "auj." : new Date(date + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short" });
          const [dot, label] = rate(d.weather_code[i], d.precipitation_sum[i], d.wind_speed_10m_max[i]);
          return `<div style="flex:1;min-width:0;text-align:center;background:#fff;border-radius:10px;padding:8px 0;font-size:0.72rem;color:#2d4a2d;">
            <div style="font-weight:700;">${name}</div>
            <div style="font-size:1.2rem;">${sky(d.weather_code[i])}</div>
            <div>${Math.round(d.temperature_2m_min[i])}°/${Math.round(d.temperature_2m_max[i])}°</div>
            <div role="img" aria-label="Journée ${label}">${dot}</div></div>`;
        }).join("");
      } catch (e) { days.textContent = "Prévisions indisponibles."; }
    }, () => { days.textContent = "Autorisez la localisation pour voir les prévisions."; }, { timeout: 8000, maximumAge: 600000 });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();

// --- Journal : statistiques ---
(function initJournalStats() {
  function top(values) {
    const count = new Map();
    values.forEach(v => {
      const name = (v || "").trim();
      if (!name) return;
      const key = name.toLowerCase();
      const item = count.get(key) || { name, n: 0 };
      item.n++;
      count.set(key, item);
    });
    return [...count.values()].sort((a, b) => b.n - a.n).slice(0, 5);
  }
  function build() {
    const list = document.getElementById("entryList");
    if (!list) return;
    const box = document.createElement("details");
    box.style.cssText = "background:#fff;border-radius:12px;padding:12px 14px;margin-bottom:14px;color:#2d4a2d;";
    list.parentNode.insertBefore(box, list);
    function render() {
      const entries = SHARED.getJournal();
      const year = String(new Date().getFullYear());
      const rows = items => items.length
        ? items.map(i => `<div style="display:flex;justify-content:space-between;gap:8px;"><span>${SHARED.escapeHtml(i.name)}</span><strong>${i.n}</strong></div>`).join("")
        : "<div>Pas encore de données.</div>";
      box.innerHTML = `<summary style="font-weight:700;cursor:pointer;">📊 Mes statistiques</summary>
        <p><strong>${entries.length}</strong> sortie(s), dont <strong>${entries.filter(e => (e.date || "").startsWith(year)).length}</strong> en ${year}</p>
        <h3>Espèces les plus notées</h3>${rows(top(entries.flatMap(e => (e.species || "").split(","))))}
        <h3>Lieux les plus visités</h3>${rows(top(entries.map(e => e.place)))}`;
    }
    render();
    new MutationObserver(() => {
      const open = box.open;
      render();
      box.open = open;
    }).observe(list, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();

// --- Accueil : heure bleue (-6° à -4°) et heure dorée (-4° à +6°) ---
(function initGoldenHour() {
  // Heures [matin, soir] où le soleil est à la hauteur voulue (calcul astronomique)
  function sunTimes(lat, lng, date, height) {
    const rad = Math.PI / 180;
    const noonUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    const d = noonUtc / 86400000 + 2440587.5 - 2451545;
    const n = Math.round(d - 0.0009 + lng / 360);
    const approx = 0.0009 - lng / 360 + n;
    const M = (357.5291 + 0.98560028 * approx) * rad;
    const L = M + (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M) + 282.9372) * rad;
    const dec = Math.asin(Math.sin(L) * Math.sin(23.4397 * rad));
    const transit = 2451545 + approx + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    const cos = (Math.sin(height * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    if (cos < -1 || cos > 1) return null;
    const half = Math.acos(cos) / (2 * Math.PI);
    const toDate = j => new Date((j - 2440587.5) * 86400000);
    return [toDate(transit - half), toDate(transit + half)];
  }
  function build() {
    const times = document.querySelector(".sun-times");
    const track = document.querySelector(".sun-bar-track");
    if (!times || !track) return;
    const note = document.createElement("div");
    note.style.cssText = "font-size:0.8rem;color:#a33;margin-top:8px;";
    track.parentNode.after(note);
    // Même position que le reste de la page
    const locate = typeof getCoords === "function" ? getCoords() : Promise.resolve(null);
    locate.then((coords) => {
      if (!coords) {
        note.textContent = "Heures bleue et dorée : position introuvable. Autorisez la localisation puis rechargez la page.";
        return;
      }
      const at = h => sunTimes(coords.latitude, coords.longitude, new Date(), h);
      const low = at(-6), mid = at(-4), horizon = at(-0.833), high = at(6);
      if (!low || !mid || !horizon || !high) return;
      const fmt = t => t.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      const item = (label, from, to, color) =>
        `<div class="sun-time-item"><span class="sun-time-value" style="font-size:1rem;color:${color};">${fmt(from)}</span>
          <span class="sun-time-label">${label}<br>jusqu’à ${fmt(to)}</span></div>`;
      const grid = document.createElement("div");
      grid.className = "sun-times";
      grid.innerHTML = item("Heure bleue", low[0], mid[0], "#1d4f91") + item("Heure dorée", mid[0], horizon[0], "#a86b00") +
        item("Heure dorée", high[1], mid[1], "#a86b00") + item("Heure bleue", mid[1], low[1], "#1d4f91");
      grid.style.gridTemplateColumns = "auto auto 1fr auto auto";
      grid.insertBefore(document.createElement("div"), grid.children[2]);
      [grid.children[3], grid.children[4]].forEach(c => { c.style.alignItems = "flex-end"; c.style.textAlign = "right"; });
      // Les éléments d'origine restent dans la page, simplement masqués
      times.style.display = "none";
      times.after(grid);

      const pct = t => ((t.getHours() * 60 + t.getMinutes()) / 14.4).toFixed(2) + "%";
      const night = "#14306b", blue = "#2f7de1", yellow = "#ffd21f", day = "#4caf50";
      track.style.display = "block";
      // Matin : bleu vers jaune, journée : vert, soir : jaune vers bleu
      track.style.background = `linear-gradient(90deg, ${[
        `${night} 0% ${pct(low[0])}`, `${blue} ${pct(low[0])}`, `${yellow} ${pct(high[0])}`,
        `${day} ${pct(high[0])} ${pct(high[1])}`, `${yellow} ${pct(high[1])}`, `${blue} ${pct(low[1])}`,
        `${night} ${pct(low[1])} 100%`].join(", ")})`;
      Array.from(track.children).forEach(c => { c.style.display = "none"; });

      const sun = document.createElement("div");
      sun.style.cssText = "font-size:0.8rem;color:#4a6a4a;margin-top:10px;";
      sun.textContent = `Lever ${fmt(horizon[0])} · Coucher ${fmt(horizon[1])}`;
      note.replaceWith(sun);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
