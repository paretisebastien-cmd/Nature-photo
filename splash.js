/* Affiche splash.html (votre fichier d'origine) en plein écran par-dessus l'Accueil. */
(function () {
  var FREQUENCE = 'session'; // 'session' | 'jour' | 'toujours'
  var KEY = 'splashVu';
  var DUREE = 4600; // durée avant fermeture auto (ms)

  function dejaVu() {
    try {
      if (FREQUENCE === 'session') return sessionStorage.getItem(KEY) === '1';
      if (FREQUENCE === 'jour') return localStorage.getItem(KEY) === new Date().toDateString();
      if (FREQUENCE === 'toujours') return localStorage.getItem(KEY) === '1';
    } catch (e) { return false; }
    return false;
  }

  function memoriser() {
    try {
      if (FREQUENCE === 'session') sessionStorage.setItem(KEY, '1');
      if (FREQUENCE === 'jour') localStorage.setItem(KEY, new Date().toDateString());
      if (FREQUENCE === 'toujours') localStorage.setItem(KEY, '1');
    } catch (e) {}
  }

  function lancer(forcer) {
    if (document.getElementById('splash-frame')) return;
    if (!forcer && dejaVu()) return;
    memoriser();

    var iframe = document.createElement('iframe');
    iframe.id = 'splash-frame';
    iframe.src = 'splash.html';
    iframe.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:9999;background:#f1f6fa;';
    iframe.setAttribute('title', "Écran d'ouverture");
    document.body.appendChild(iframe);

    var ferme = false;
    function fermer() {
      if (ferme) return;
      ferme = true;
      iframe.style.transition = 'opacity 0.5s';
      iframe.style.opacity = '0';
      setTimeout(function () {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 500);
    }

    var timer = setTimeout(fermer, DUREE);

    // Clic dans l'iframe = fermeture (le splash d'origine a aussi son bouton « Passer »)
    iframe.addEventListener('load', function () {
      try {
        iframe.addEventListener('load', function () {
  try {
    var doc = iframe.contentDocument;
    doc.body.addEventListener('click', function (e) {
      // Ignore les clics sur les boutons à l'intérieur du splash
      if (e.target && (e.target.tagName === 'BUTTON' || e.target.closest('button'))) {
        return;
      }
      clearTimeout(timer);
      fermer();
    });
  } catch (e) { /* ignore si cross-origin */ }
});
      } catch (e) { /* ignore si le navigateur bloque l'accès cross-origin */ }
    });
  }

  window.lancerSplash = lancer;
  lancer(false);
})();
