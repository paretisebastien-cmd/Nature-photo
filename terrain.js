/* Fonds IGN, photos, historique par spot, vent sur carte */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return SHARED.escapeHtml(s || ""); };
  function el(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; }

  if (window.L) {
    L.TileLayer.prototype.options.crossOrigin = "anonymous";
    var ign = function (layer, fmt) {
      return L.tileLayer("https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=" + layer +
        "&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/" + fmt,
        { maxZoom: 19, maxNativeZoom: 18, attribution: "© IGN" });
    };
    // Boussole commune : chaque carte Leaflet peut suivre le cap du téléphone.
    var compassState = { enabled: false, heading: 0, listening: false, maps: [] };
    function applyHeading() {
      compassState.maps.forEach(function (map) {
        if (!map || !map.getContainer || !map.getContainer().isConnected) return;
        ["tilePane", "overlayPane", "shadowPane", "markerPane"].forEach(function (name) {
          var pane = map.getPane(name);
          if (pane) {
            pane.style.transformOrigin = "50% 50%";
            pane.style.transform = compassState.enabled ? "rotate(" + (-compassState.heading) + "deg)" : "";
            pane.style.transition = "transform .12s linear";
          }
        });
        var btn = map._compassButton;
        if (btn) {
          btn.textContent = compassState.enabled ? "🧭 Boussole active" : "🧭 Activer la boussole";
          btn.setAttribute("aria-pressed", compassState.enabled ? "true" : "false");
        }
      });
    }
    function onOrientation(e) {
      var h = null;
      if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
      else if (typeof e.alpha === "number") h = (360 - e.alpha + (screen.orientation && screen.orientation.angle || 0)) % 360;
      if (h === null || !isFinite(h)) return;
      compassState.heading = h;
      applyHeading();
    }
    function enableCompass() {
      var permission = Promise.resolve("granted");
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") {
        try { permission = DeviceOrientationEvent.requestPermission(); } catch (e) { permission = Promise.resolve("denied"); }
      }
      permission.then(function (result) {
        if (result !== "granted") { alert("Autorisez l’accès aux mouvements/orientations dans votre navigateur pour utiliser la boussole."); return; }
        if (!compassState.listening) {
          window.addEventListener("deviceorientation", onOrientation, true);
          window.addEventListener("deviceorientationabsolute", onOrientation, true);
          compassState.listening = true;
        }
        compassState.enabled = true;
        applyHeading();
      }).catch(function () { alert("La boussole n’est pas accessible. Vérifiez les autorisations du navigateur et utilisez une page HTTPS."); });
    }
    L.Map.addInitHook(function () {
      var map = this, ctl = L.control.layers({ "Carte IGN": ign("GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2", "png"),
        "Satellite": ign("ORTHOIMAGERY.ORTHOPHOTOS", "jpeg") }).addTo(map);
      map.once("layeradd", function add(e) {
        if (e.layer instanceof L.TileLayer && /openstreetmap/.test(e.layer._url)) ctl.addBaseLayer(e.layer, "Plan OSM");
        else map.once("layeradd", add);
      });
      compassState.maps.push(map);
      var CompassControl = L.Control.extend({
        options: { position: "topleft" },
        onAdd: function () {
          var box = L.DomUtil.create("div", "leaflet-bar leaflet-compass-control");
          var button = L.DomUtil.create("button", "", box);
          button.type = "button"; button.textContent = "🧭 Activer la boussole";
          button.setAttribute("aria-label", "Activer ou désactiver l’orientation de la carte avec la boussole du téléphone");
          button.style.cssText = "padding:7px 9px;border:0;background:#fff;color:#245b35;font-weight:700;white-space:nowrap;font-size:12px;cursor:pointer";
          map._compassButton = button;
          L.DomEvent.disableClickPropagation(box);
          L.DomEvent.on(button, "click", function () {
            if (compassState.enabled) { compassState.enabled = false; applyHeading(); }
            else enableCompass();
          });
          return box;
        }
      });
      new CompassControl().addTo(map);
      map.on("unload", function () { compassState.maps = compassState.maps.filter(function (m) { return m !== map; }); });
    });
  }

  function shrink(file) {
    return createImageBitmap(file).then(function (b) {
      var k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement("canvas");
      c.width = b.width * k; c.height = b.height * k;
      c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.82);
    });
  }

  function photos(box, owner) {
    PHOTO_STORE.listAll().then(function (all) {
      var mine = all.filter(function (p) { return p.id.indexOf(owner + "|") === 0; });
      box.innerHTML = "<strong>Photos (" + mine.length + "/5)</strong><div></div>";
      mine.forEach(function (p) {
        var w = el('<span style="position:relative;display:inline-block;margin:4px"><img alt="Photo" style="width:88px;height:88px;object-fit:cover;border-radius:6px"><button type="button" aria-label="Supprimer la photo" style="position:absolute;top:0;right:0">✕</button></span>');
        w.firstChild.src = p.dataUrl;
        w.firstChild.onclick = function () {
          var v = el('<div style="position:fixed;inset:0;z-index:5000;background:#000d;display:flex"><img alt="Photo" style="max-width:100%;max-height:100%;margin:auto"></div>');
          v.firstChild.src = p.dataUrl; v.onclick = function () { v.remove(); }; document.body.appendChild(v);
        };
        w.lastChild.onclick = function () { if (w.dataset.sure) PHOTO_STORE.delete(p.id).then(function () { photos(box, owner); }); else { w.dataset.sure = 1; this.textContent = "Supprimer ?"; } };
        box.lastChild.appendChild(w);
      });
      if (mine.length < 5) {
        var add = el('<label style="display:block">Ajouter une photo <input type="file" accept="image/*"></label>');
        add.firstElementChild.onchange = function () {
          shrink(this.files[0]).then(function (d) { return PHOTO_STORE.save(owner + "|" + Date.now(), d); })
            .then(function () { photos(box, owner); }).catch(function () { alert("Photo non enregistrée."); });
        };
        box.appendChild(add);
      }
    });
  }

  function near(a, b) {
    var x = (a.lng - b.lng) * Math.cos(a.lat * Math.PI / 180), y = a.lat - b.lat;
    return Math.sqrt(x * x + y * y) * 111320 < 300;
  }

  var page = location.pathname.split("/").pop();
  if ((page === "spots.html" || page === "journal.html") && typeof window.openDetail === "function") {
    var body = document.querySelector("#detailOverlay .modal-body"), extra = el("<div></div>"), original = window.openDetail;
    body.appendChild(extra);
    window.openDetail = function (item) {
      original(item);
      extra.innerHTML = "";
      if (page === "spots.html") {
        var past = SHARED.getJournal().filter(function (e) {
          return (e.lat && e.lng && near(item, e)) || (e.place && e.place === item.name);
        }).sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
        extra.appendChild(el('<p><a class="btn-go" href="journal.html?spot=' + encodeURIComponent(item.id) + '">Noter ici</a></p>'));
        extra.appendChild(el("<div><strong>Sorties ici (" + past.length + ")</strong>" + (past.map(function (e) {
          return "<div>" + esc(e.date && e.date.split("-").reverse().join("/")) + " : " + esc(e.species || e.notes || "sans détail") + "</div>";
        }).join("") || "<div>Aucune pour l’instant.</div>") + "</div>"));
      }
      var box = el('<div style="margin-top:12px"></div>');
      extra.appendChild(box);
      photos(box, item.id);
    };
  }

  if (page === "journal.html") {
    var id = new URLSearchParams(location.search).get("spot");
    var spot = SHARED.getSpots().find(function (s) { return s.id === id; });
    if (spot) {
      window.openForm(null, spot.lat, spot.lng);
      $("entryPlace").value = spot.name || "";
      history.replaceState({}, "", location.pathname);
    }
  }

  if (page === "vent.html") {
    var card = el('<div class="card"><label>Mes spots <select id="windSpot"><option value="">Choisir un spot</option></select></label><div id="windMapWrap" style="display:none"><div id="windMap"></div></div><p style="margin:8px 0 0;color:#55715b;font-size:.88rem">Les zones transparentes sont superposées à la carte : rouge = côté à éviter, vert = côté affût.</p></div>');
    $("windCard").before(card);
    var compassOverlay = $("windCompass");
    $("windMapWrap").appendChild(compassOverlay);
    compassOverlay.classList.add("wind-map-overlay");
    var spots = SHARED.getSpots(), map, layer;
    spots.forEach(function (s, i) { $("windSpot").add(new Option(s.name || "Sans nom", i)); });
    var draw = function () {
      var m = /\((\d+)°\)/.exec($("windCard").textContent);
      if (!m || !lastCoords || !window.L) return;
      var at = [lastCoords.latitude, lastCoords.longitude];
      $("windMapWrap").style.display = "block";
      if (!map) {
        map = L.map("windMap");
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
        layer = L.layerGroup().addTo(map);
      }
      map.invalidateSize(); map.setView(at, 16); layer.clearLayers();
      L.circleMarker(at, { radius: 6, color: "#fff", weight: 3, fillColor: "#28743d", fillOpacity: 1 }).addTo(layer);
    };
    new MutationObserver(draw).observe($("windCard"), { subtree: true, childList: true, characterData: true, attributes: true });
    $("windSpot").onchange = function () {
      var s = spots[this.value];
      if (!s || this.value === "") return;
      lastCoords = { latitude: s.lat, longitude: s.lng };
      loadWind();
    };
  }
})();
