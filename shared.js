// shared.js — utilitaires communs, stockage (spots + journal), sauvegarde, GBIF, eBird, météo

const SHARED = {
  URLS: {
    hub: "https://paretisebastien-cmd.github.io/Nature-photo/",
    naturalist: "https://paretisebastien-cmd.github.io/Nature-photo/naturalist.html",
    spots: "https://paretisebastien-cmd.github.io/Nature-photo/spots.html",
    journal: "https://paretisebastien-cmd.github.io/Nature-photo/journal.html",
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

  // --- Stockage spots ---
  SPOTS_KEY: "nature_spots_v1",

  getSpots() {
    try {
      const raw = localStorage.getItem(this.SPOTS_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  },

  saveSpots(spots) { localStorage.setItem(this.SPOTS_KEY, JSON.stringify(spots)); },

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

  // --- Stockage journal de sortie ---
  JOURNAL_KEY: "nature_journal_v1",

  getJournal() {
    try {
      const raw = localStorage.getItem(this.JOURNAL_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  },

  saveJournal(entries) { localStorage.setItem(this.JOURNAL_KEY, JSON.stringify(entries)); },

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

  // --- Réglages ---
  SETTINGS_KEY: "nature_settings_v1",

  getSettings() {
    try {
      const raw = localStorage.getItem(this.SETTINGS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  },

  saveSettings(settings) { localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings)); },

  getSetting(key, defaultValue) {
    const s = this.getSettings();
    return s[key] !== undefined ? s[key] : defaultValue;
  },

  setSetting(key, value) {
    const s = this.getSettings();
    s[key] = value;
    this.saveSettings(s);
  },

  // --- Sauvegarde globale (spots + journal + réglages) ---
  buildBackupObject() {
    return {
      app: "Nature & Photo",
      version: 2,
      exportedAt: new Date().toISOString(),
      spots: this.getSpots(),
      journal: this.getJournal(),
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
            this.saveSpots(merged);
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
            this.saveJournal(merged);
          }

          if (data.settings && typeof data.settings === "object") {
            const existing = this.getSettings();
            this.saveSettings({ ...data.settings, ...existing });
          }

          resolve({
            spotsAdded,
            totalSpots: this.getSpots().length,
            journalAdded,
            totalJournal: this.getJournal().length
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
    const body = [
      "Bonjour,",
      "",
      "Veuillez trouver ci-dessous (ou en pièce jointe) la sauvegarde de mon carnet Nature & Photo.",
      "",
      `Date : ${new Date().toLocaleString("fr-FR")}`,
      `Spots : ${spots.length}`,
      `Sorties : ${journal.length}`,
      "",
      "Pensez à joindre le fichier JSON qui vient d'être téléchargé par l'application.",
      "",
      "— Envoyé depuis Nature & Photo"
    ].join("\n");
    return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  },

  // --- Météo Open-Meteo (pour le journal) ---
  async fetchWeatherSummary(lat, lng) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
      `&current=temperature_2m,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation` +
      `&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Météo ${res.status}`);
    const data = await res.json();
    const c = data.current || {};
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
      lat: lat.toFixed(4),
      lng: lng.toFixed(4),
      dist: dist,
      back: days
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
  }
};
