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
    L.Map.addInitHook(function () {
      var map = this, ctl = L.control.layers({ "Carte IGN": ign("GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2", "png"),
        "Satellite": ign("ORTHOIMAGERY.ORTHOPHOTOS", "jpeg") }).addTo(map);
      map.once("layeradd", function add(e) {
        if (e.layer instanceof L.TileLayer && /openstreetmap/.test(e.layer._url)) ctl.addBaseLayer(e.layer, "Plan OSM");
        else map.once("layeradd", add);
      });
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
    var card = el('<div class="card"><label>Mes spots <select id="windSpot"><option value="">Choisir un spot</option></select></label><div id="windMap" style="height:320px;margin-top:8px;display:none"></div><p>La zone orange montre où part votre odeur depuis ce point.</p></div>');
    $("windCard").before(card);
    var spots = SHARED.getSpots(), map, layer;
    spots.forEach(function (s, i) { $("windSpot").add(new Option(s.name || "Sans nom", i)); });
    var draw = function () {
      var m = /\((\d+)°\)/.exec($("windCard").textContent);
      if (!m || !lastCoords || !window.L) return;
      var at = [lastCoords.latitude, lastCoords.longitude];
      $("windMap").style.display = "block";
      if (!map) {
        map = L.map("windMap");
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
        layer = L.layerGroup().addTo(map);
      }
      map.invalidateSize(); map.setView(at, 16); layer.clearLayers();
      var point = function (deg) {
        var r = deg * Math.PI / 180;
        return [at[0] + 200 * Math.cos(r) / 111320, at[1] + 200 * Math.sin(r) / (111320 * Math.cos(at[0] * Math.PI / 180))];
      };
      var to = +m[1] + 180;
      L.polygon([at, point(to - 25), point(to), point(to + 25)], { color: "#d9730d" }).addTo(layer);
      L.circleMarker(at, { radius: 7 }).addTo(layer);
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
