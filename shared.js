// shared.js — utilitaires communs, stockage, sauvegarde, GBIF, eBird

const SHARED = {
  URLS: {
    hub: "https://paretisebastien-cmd.github.io/Nature-photo/",
    naturalist: "https://paretisebastien-cmd.github.io/Nature-photo/naturalist.html",
    spots: "https://paretisebastien-cmd.github.io/Nature-photo/spots.html",
    parametres: "https://paretisebastien-cmd.github.io/Nature-photo/parametres.html",
    photometeo: "https://paretisebastien-cmd.github.io/meteo-photographe-v2/",
    lobelia: "https://lobelia-cbn.fr/"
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

  // --- Sauvegarde globale ---
  buildBackupObject() {
    return {
      app: "Nature & Photo",
      version: 1,
      exportedAt: new Date().toISOString(),
      spots: this.getSpots(),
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

          if (data.settings && typeof data.settings === "object") {
            const existing = this.getSettings();
            this.saveSettings({ ...data.settings, ...existing });
          }

          resolve({ spotsAdded, totalSpots: this.getSpots().length });
        } catch (err) { reject(err); }
      };
      reader.onerror = () => reject(new Error("Erreur de lecture"));
      reader.readAsText(file);
    });
  },

  clearAllData() {
    localStorage.removeItem(this.SPOTS_KEY);
    localStorage.removeItem(this.SETTINGS_KEY);
  },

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
    const body = [
      "Bonjour,",
      "",
      "Veuillez trouver ci-dessous (ou en pièce jointe si votre messagerie l'a conservée) la sauvegarde de mon carnet Nature & Photo.",
      "",
      `Date : ${new Date().toLocaleString("fr-FR")}`,
      `Nombre de spots : ${spots.length}`,
      "",
      "Pensez à joindre le fichier JSON qui vient d'être téléchargé par l'application.",
      "",
      "— Envoyé depuis Nature & Photo"
    ].join("\n");
    return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  },

  // --- eBird ---
  async fetchEBirdNearby(lat, lng, radiusKm, days = 10) {
    const apiKey = this.getSetting("ebirdApiKey", "");
    if (!apiKey) throw new Error("Clé API eBird manquante (à renseigner dans Paramètres)");

    const params = new URLSearchParams({
      lat: lat.toFixed(4),
      lng: lng.toFixed(4),
      dist: radiusKm,
      back: days,
      maxResults: 200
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
