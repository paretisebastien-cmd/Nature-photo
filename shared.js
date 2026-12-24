// shared.js — utilitaires communs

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

  URLS: {
    hub: "https://paretisebastien-cmd.github.io/",
    naturalist: "https://paretisebastien-cmd.github.io/naturalist.html",
    photometeo: "https://paretisebastien-cmd.github.io/meteo-photographe-v2/"
  }
};
