// --- Recherche de lieu via Base Adresse Nationale (France) ---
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

// Stockage du dernier lieu choisi (pour info / partage)
saveLastPlace(place) {
  this.setSetting("lastPlace", place || null);
},

getLastPlace() {
  return this.getSetting("lastPlace", null);
}