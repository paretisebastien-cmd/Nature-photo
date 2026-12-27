/* Affiche splash.html en plein écran par-dessus l'Accueil.
   - Se lance automatiquement selon FREQUENCE
   - Le bouton « Passer » du splash.html ferme l'écran
   - Le bouton « Rejouer l'animation » du splash.html rejoue sans fermer
   - Fermeture automatique après DUREE ms */
(function () {
  var FREQUENCE = 'toujours'; // 'session' | 'jour' | 'toujours'
  var KEY = 'splashVu';
  var DUREE = 2600; // durée d'affichage avant fermeture auto (ms)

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
    iframe.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:9999;background:#f1f6fa;';
    iframe.setAttribute('title', "Écran d'ouverture");
    document.body.appendChild(iframe);

    var ferme = false;
    var timer = null;

    function fermer() {
      if (ferme) return;
      ferme = true;
      if (timer) clearTimeout(timer);
      iframe.style.transition = 'opacity 0.5s';
      iframe.style.opacity = '0';
      setTimeout(function () {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 500);
    }

    // Le splash.html gère lui-même son bouton « Passer ».
    // On n'attache plus de clic sur le body pour éviter que « Rejouer » ferme l'iframe.
    timer = setTimeout(fermer, DUREE);

    // On écoute uniquement le bouton « Passer » du splash.html s'il existe.
    iframe.addEventListener('load', function () {
      try {
        var doc = iframe.contentDocument;
        if (!doc) return;

        // Le bouton « Passer » du splash.html a le texte « Passer »
        var skipBtn = doc.getElementById('btn-skip-splash') ||
                      Array.from(doc.querySelectorAll('button')).find(
                        function (b) { return /passer/i.test(b.textContent || ''); }
                      );
        if (skipBtn) {
          skipBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            fermer();
          });
        }
      } catch (e) {
        // Cross-origin bloqué : on laisse le timer fermer normalement.
      }
    });
  }

  window.lancerSplash = lancer;
  lancer(false);
})();