// shared.js — utilitaires communs + gestion des spots

const SHARED = {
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

  // --- Gestion des spots (localStorage) ---
  SPOTS_KEY: "nature_spots_v1",

  getSpots() {
    try {
      const raw = localStorage.getItem(this.SPOTS_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  },

  saveSpots(spots) {
    localStorage.setItem(this.SPOTS_KEY, JSON.stringify(spots));
  },

  addSpot(spot) {
    const spots = this.getSpots();
    // Évite les doublons exacts (même lat/lng à 4 décimales)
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

  exportSpots() {
    const spots = this.getSpots();
    const blob = new Blob([JSON.stringify(spots, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mes-spots-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  importSpots(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (!Array.isArray(data)) throw new Error("Format invalide");
          const existing = this.getSpots();
          const merged = [...existing];
          let added = 0;
          data.forEach(s => {
            if (s && typeof s.lat === "number" && typeof s.lng === "number") {
              const dup = merged.some(m =>
                Math.abs(m.lat - s.lat) < 0.0001 && Math.abs(m.lng - s.lng) < 0.0001
              );
              if (!dup) {
                if (!s.id) s.id = "spot_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
                merged.push(s);
                added++;
              }
            }
          });
          this.saveSpots(merged);
          resolve({ added, total: merged.length });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("Erreur de lecture"));
      reader.readAsText(file);
    });
  },

  URLS: {
    hub: "https://paretisebastien-cmd.github.io/Naturalist/",
    naturalist: "https://paretisebastien-cmd.github.io/Naturalist/naturalist.html",
    spots: "https://paretisebastien-cmd.github.io/Naturalist/spots.html",
    photometeo: "https://paretisebastien-cmd.github.io/meteo-photographe-v2/"
  }
};
