/* Écran d'ouverture — photographe et renard.
   Utilise l'image "splash-bg.webp" placée à côté de ce fichier. */
(function () {
  var FREQUENCE = 'session'; // 'session' | 'jour' | 'toujours'
  var KEY = 'splashVu';

  var CSS = `
#splash{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;justify-content:flex-end;background:#f1f6fa;overflow:hidden;transition:opacity .5s;cursor:pointer;font-family:system-ui,sans-serif}
#splash.fin{opacity:0;pointer-events:none}
#splash .scene{position:relative;width:min(100%,88vh);margin:0 auto;aspect-ratio:1024/762;flex:none;overflow:hidden;-webkit-mask-image:linear-gradient(transparent,#000 9%);mask-image:linear-gradient(transparent,#000 9%)}
#splash .vue{position:absolute;inset:0;transform-origin:50% 100%;animation:zoom 3.6s ease-out both}
#splash img{display:block;width:100%;height:100%;object-fit:cover}
#splash .flash{position:absolute;left:67.8%;top:63.6%;width:22%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;background:radial-gradient(#fff 8%,#fff8 22%,#fff0 65%);opacity:0;animation:flash .6s 2.3s}
#splash .bas{position:relative;min-height:32%;background:#eff4f8;text-align:center;padding:1.6rem 1rem calc(2.5rem + env(safe-area-inset-bottom,0px))}
#splash .bas::before{content:"";position:absolute;left:-10%;width:120%;top:-12px;height:60px;background:#eff4f8;border-radius:50% 50% 0 0}
#splash button{position:relative;margin-top:-1.6rem;border:0;border-radius:2rem;padding:.75rem 2.6rem;background:#fffd;color:#4a5866;font:500 1rem system-ui,sans-serif;box-shadow:0 4px 14px #2f45581f;cursor:pointer}
#splash .barre{position:relative;width:min(16rem,60%);height:4px;margin:1.1rem auto;border-radius:4px;background:#d3dce4;overflow:hidden}
#splash .barre i{display:block;height:100%;background:#4a6076;transform-origin:left;animation:charge 3.6s linear both}
#splash p{position:relative;margin:0;color:#66737f;font-size:.95rem;line-height:1.8;letter-spacing:.1em;animation:monte 1s .3s both}
@keyframes zoom{from{transform:scale(1.07)}to{transform:none}}
@keyframes flash{30%{opacity:1}100%{opacity:0}}
@keyframes charge{from{transform:scaleX(0)}to{transform:none}}
@keyframes monte{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){#splash *{animation:none!important}}
`;

  var HTML = `
<div id="splash">
  <div class="scene">
    <div class="vue">
      <img alt="Photographe et renard au crépuscule" src="splash-bg.webp">
      <div class="flash"></div>
    </div>
  </div>
  <div class="bas">
    <button id="btn-skip-splash" type="button">Passer</button>
    <div class="barre"><i></i></div>
    <p>Des instants sauvages,<br>des souvenirs pour longtemps.</p>
  </div>
</div>`;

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
    if (document.getElementById('splash')) return;
    if (!forcer && dejaVu()) return;
    memoriser();

    var style = document.createElement('style');
    style.id = 'splash-style';
    style.textContent = CSS;
    document.head.appendChild(style);

    document.body.insertAdjacentHTML('afterbegin', HTML);
    var el = document.getElementById('splash');
    if (!el) return;

    var ferme = false;
    var timer = null;

    function fermer() {
      if (ferme) return;
      ferme = true;
      if (timer) clearTimeout(timer);
      el.classList.add('fin');
      setTimeout(function () {
        if (el && el.parentNode) el.parentNode.removeChild(el);
        var s = document.getElementById('splash-style');
        if (s && s.parentNode) s.parentNode.removeChild(s);
      }, 500);
    }

    var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer = setTimeout(fermer, reduit ? 1200 : 3600);

    el.addEventListener('click', fermer);
    var skip = document.getElementById('btn-skip-splash');
    if (skip) skip.addEventListener('click', function (e) { e.stopPropagation(); fermer(); });
  }

  window.lancerSplash = lancer;
  lancer(false);
})();