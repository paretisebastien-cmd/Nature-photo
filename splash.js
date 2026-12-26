/* Écran d'ouverture « Instants Sauvages » — photographe et renard.
   Usage : <script src="splash.js"></script> juste avant </body>. */
(function () {
  var FREQUENCE = 'session'; // 'session', 'jour' ou 'toujours'
  var KEY = 'splashVu';

  var CSS = `
#splash-screen, #splash-screen * { box-sizing: border-box; }
#splash-screen {
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  line-height: 1.55;
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, #1b2838 0%, #3d3e4f 38%, #8f5c4a 70%, #243b2e 100%);
  opacity: 1;
  visibility: visible;
  cursor: pointer;
  user-select: none;
  overflow: hidden;
  transition: opacity 0.8s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.8s ease;
}
#splash-screen.is-fading { opacity: 0; visibility: hidden; pointer-events: none; }
#splash-screen.is-hidden { display: none !important; }

.splash-stage {
  width: 100%;
  max-width: 960px;
  padding: 0 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.splash-svg {
  width: 100%;
  height: auto;
  max-height: 68vh;
  display: block;
  filter: drop-shadow(0 24px 48px rgba(0, 0, 0, 0.5));
  border-radius: 20px;
}
.splash-caption {
  margin-top: 18px;
  margin-bottom: 0;
  font-size: clamp(0.9rem, 2.2vw, 1.05rem);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(249, 209, 153, 0.9);
  font-weight: 500;
  opacity: 0;
  transform: translateY(6px);
  animation: captionFadeIn 0.9s ease 0.35s forwards;
}

#btn-skip-splash {
  position: absolute;
  bottom: max(24px, env(safe-area-inset-bottom, 24px));
  left: 50%;
  transform: translateX(-50%);
  padding: 9px 22px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(11, 25, 21, 0.48);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: rgba(243, 241, 233, 0.9);
  font-size: 0.875rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}
#btn-skip-splash:hover, #btn-skip-splash:focus-visible {
  background: rgba(11, 25, 21, 0.82);
  border-color: #f9d199;
  color: #fff;
  outline: none;
  transform: translateX(-50%) scale(1.04);
}

.fox-group { transform-box: fill-box; transform-origin: center bottom; transform: translateX(-320px); }
#splash-screen.is-playing .fox-group { animation: foxWalkIn 1.65s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; }

.fox-body-bounce { transform-box: fill-box; transform-origin: center bottom; }
#splash-screen.is-playing .fox-body-bounce { animation: foxTrotBounce 0.32s ease-in-out 5 forwards; }

.fox-leg-a, .fox-leg-b { transform-box: fill-box; transform-origin: top center; }
#splash-screen.is-playing .fox-leg-a { animation: legSwingA 0.32s ease-in-out 5 forwards; }
#splash-screen.is-playing .fox-leg-b { animation: legSwingB 0.32s ease-in-out 5 forwards; }

.fox-tail { transform-box: fill-box; transform-origin: right center; }
#splash-screen.is-playing .fox-tail { animation: tailWag 1.1s ease-in-out infinite alternate; }

.fox-head { transform-box: fill-box; transform-origin: 20% 80%; }
#splash-screen.is-playing .fox-head { animation: headLift 0.45s cubic-bezier(0.22, 1, 0.36, 1) 1.55s forwards; }

.fox-ear-front, .fox-ear-back { transform-box: fill-box; transform-origin: bottom center; }
#splash-screen.is-playing .fox-ear-front { animation: earTwitch 0.6s ease-in-out 1.7s 1 forwards; }
#splash-screen.is-playing .fox-ear-back { animation: earTwitch 0.6s ease-in-out 1.85s 1 forwards; }

.camera-flash-core, .camera-flash-halo { transform-box: fill-box; transform-origin: center center; opacity: 0; }
#splash-screen.is-playing .camera-flash-core { animation: flashCore 0.6s ease-out 1.8s forwards; }
#splash-screen.is-playing .camera-flash-halo { animation: flashHalo 0.8s ease-out 1.8s forwards; }

.scene-flash-wash { opacity: 0; pointer-events: none; }
#splash-screen.is-playing .scene-flash-wash { animation: sceneWash 0.7s ease-out 1.8s forwards; }

.grass-sway-1, .grass-sway-2, .grass-sway-3 { transform-box: fill-box; transform-origin: bottom center; }
#splash-screen.is-playing .grass-sway-1 { animation: grassSway 3.4s ease-in-out infinite alternate; }
#splash-screen.is-playing .grass-sway-2 { animation: grassSwayReverse 2.9s ease-in-out infinite alternate; }
#splash-screen.is-playing .grass-sway-3 { animation: grassSway 4.1s ease-in-out -1s infinite alternate; }

.horizon-glow { transform-box: fill-box; transform-origin: center center; }
#splash-screen.is-playing .horizon-glow { animation: horizonPulse 3.5s ease-in-out infinite alternate; }

@keyframes captionFadeIn { to { opacity: 1; transform: translateY(0); } }
@keyframes foxWalkIn { 0% { transform: translateX(-320px); } 100% { transform: translateX(0px); } }
@keyframes foxTrotBounce { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-7px); } }
@keyframes legSwingA { 0%, 100% { transform: rotate(-18deg); } 50% { transform: rotate(20deg); } }
@keyframes legSwingB { 0%, 100% { transform: rotate(20deg); } 50% { transform: rotate(-18deg); } }
@keyframes tailWag { 0% { transform: rotate(-6deg); } 100% { transform: rotate(8deg); } }
@keyframes headLift {
  0% { transform: rotate(0deg) translateY(0px); }
  60% { transform: rotate(-9deg) translateY(-2px); }
  100% { transform: rotate(-6deg) translateY(-1px); }
}
@keyframes earTwitch {
  0%, 100% { transform: rotate(0deg); }
  40% { transform: rotate(-10deg); }
  70% { transform: rotate(5deg); }
}
@keyframes flashCore {
  0% { opacity: 0; transform: scale(0.2); }
  18% { opacity: 1; transform: scale(1.3); }
  45% { opacity: 0.75; transform: scale(0.95); }
  100% { opacity: 0; transform: scale(1.7); }
}
@keyframes flashHalo {
  0% { opacity: 0; transform: scale(0.3); }
  22% { opacity: 0.9; transform: scale(1.2); }
  100% { opacity: 0; transform: scale(2.4); }
}
@keyframes sceneWash { 0% { opacity: 0; } 18% { opacity: 0.28; } 100% { opacity: 0; } }
@keyframes grassSway { 0% { transform: rotate(-3deg); } 100% { transform: rotate(4deg); } }
@keyframes grassSwayReverse { 0% { transform: rotate(3.5deg); } 100% { transform: rotate(-3.5deg); } }
@keyframes horizonPulse { 0% { opacity: 0.85; transform: scale(1); } 100% { opacity: 1; transform: scale(1.07); } }

@media (prefers-reduced-motion: reduce) {
  #splash-screen.is-playing .fox-group { animation: none !important; transform: translateX(0px) !important; }
  #splash-screen.is-playing .fox-body-bounce,
  #splash-screen.is-playing .fox-leg-a,
  #splash-screen.is-playing .fox-leg-b,
  #splash-screen.is-playing .fox-tail,
  #splash-screen.is-playing .fox-head,
  #splash-screen.is-playing .fox-ear-front,
  #splash-screen.is-playing .fox-ear-back,
  #splash-screen.is-playing .grass-sway-1,
  #splash-screen.is-playing .grass-sway-2,
  #splash-screen.is-playing .grass-sway-3,
  #splash-screen.is-playing .horizon-glow,
  #splash-screen.is-playing .camera-flash-core,
  #splash-screen.is-playing .camera-flash-halo,
  #splash-screen.is-playing .scene-flash-wash { animation: none !important; }
  .splash-caption { animation: none !important; opacity: 1 !important; transform: none !important; }
  #splash-screen { transition: opacity 0.6s ease, visibility 0.6s ease; }
}
`;

  var HTML = `
<div id="splash-screen" role="dialog" aria-modal="true" aria-label="Animation d'ouverture">
  <div class="splash-stage">
    <svg class="splash-svg" viewBox="0 0 800 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="svg-title">
      <title id="svg-title">Un renard s'arrête face à un photographe nature au crépuscule</title>
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#131d2b" />
          <stop offset="40%" stop-color="#3a4054" />
          <stop offset="70%" stop-color="#a26348" />
          <stop offset="100%" stop-color="#e8ae6c" />
        </linearGradient>
        <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff3d0" stop-opacity="0.95" />
          <stop offset="45%" stop-color="#f5b46e" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#f5b46e" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="groundGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1f382d" />
          <stop offset="100%" stop-color="#0a1612" />
        </linearGradient>
        <linearGradient id="hillMidGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#294739" />
          <stop offset="100%" stop-color="#182a22" />
        </linearGradient>
        <linearGradient id="foxFur" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f0793a" />
          <stop offset="65%" stop-color="#d1561f" />
          <stop offset="100%" stop-color="#ad3e13" />
        </linearGradient>
        <radialGradient id="flashHaloGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="35%" stop-color="#ffe7a8" stop-opacity="0.65" />
          <stop offset="100%" stop-color="#ffd275" stop-opacity="0" />
        </radialGradient>
        <clipPath id="sceneClip"><rect x="0" y="0" width="800" height="420" rx="18" /></clipPath>
      </defs>

      <g clip-path="url(#sceneClip)">
        <!-- CIEL -->
        <rect x="0" y="0" width="800" height="420" fill="url(#skyGrad)" />

        <!-- ÉTOILES -->
        <g fill="#fff6df" opacity="0.6">
          <circle cx="110" cy="54" r="1.4" />
          <circle cx="240" cy="36" r="1.1" />
          <circle cx="380" cy="68" r="1.2" />
          <circle cx="520" cy="42" r="1.5" />
          <circle cx="660" cy="62" r="1.1" />
          <circle cx="710" cy="34" r="1.3" />
          <circle cx="170" cy="92" r="0.9" />
          <circle cx="470" cy="80" r="1.0" />
        </g>

        <!-- SOLEIL -->
        <g class="horizon-glow">
          <circle cx="390" cy="265" r="150" fill="url(#sunGlow)" />
          <circle cx="390" cy="265" r="50" fill="#ffefc6" opacity="0.92" />
        </g>

        <!-- ARBRES LOINTAINS -->
        <g fill="#16261f" opacity="0.65">
          <path d="M 40 280 L 58 190 L 76 280 Z" />
          <path d="M 65 280 L 88 165 L 111 280 Z" />
          <path d="M 105 280 L 122 205 L 139 280 Z" />
          <path d="M 160 280 L 182 180 L 204 280 Z" />
          <path d="M 605 280 L 626 175 L 647 280 Z" />
          <path d="M 642 280 L 668 150 L 694 280 Z" />
          <path d="M 690 280 L 712 188 L 734 280 Z" />
          <path d="M 730 280 L 758 172 L 786 280 Z" />
        </g>

        <!-- COLLINES -->
        <path d="M 0 288 Q 180 242 360 278 T 800 264 L 800 420 L 0 420 Z" fill="url(#hillMidGrad)" />

        <!-- HERBES ARRIÈRE-PLAN -->
        <g stroke="#223d32" stroke-width="2.6" stroke-linecap="round" fill="none">
          <g class="grass-sway-2">
            <path d="M 140 315 Q 134 282 126 266" />
            <path d="M 150 316 Q 154 288 162 272" />
          </g>
          <g class="grass-sway-1">
            <path d="M 420 312 Q 416 280 410 264" />
            <path d="M 432 314 Q 440 286 446 272" />
          </g>
          <g class="grass-sway-3">
            <path d="M 695 316 Q 688 282 678 262" />
            <path d="M 708 316 Q 716 285 724 268" />
          </g>
        </g>

        <!-- SOL -->
        <path d="M 0 314 Q 240 296 480 312 T 800 306 L 800 420 L 0 420 Z" fill="url(#groundGrad)" />

        <!-- VOILE SOMBRE POUR DÉTACHER LES SUJETS -->
        <ellipse cx="400" cy="300" rx="360" ry="70" fill="#0a1612" opacity="0.35" />

        <!-- =============================================================
             RENARD agrandi (×1,15) et remonté
             ============================================================= -->
        <g class="fox-group">
          <g class="fox-body-bounce" transform="translate(-40,-8) scale(1.15)">
            <ellipse cx="222" cy="340" rx="46" ry="7" fill="#07120e" opacity="0.55" />

            <g class="fox-tail">
              <path d="M 186 296 C 148 280 120 298 112 318 C 134 328 168 320 188 308 Z" fill="url(#foxFur)" />
              <path d="M 112 318 C 122 308 134 301 146 300 C 140 311 132 320 120 322 Z" fill="#fbf6ec" />
            </g>

            <g class="fox-leg-a">
              <path d="M 196 304 L 188 338" stroke="#9b3210" stroke-width="6.5" stroke-linecap="round" />
              <path d="M 188 338 L 194 338" stroke="#1e1715" stroke-width="6" stroke-linecap="round" />
            </g>
            <g class="fox-leg-b">
              <path d="M 244 305 L 240 338" stroke="#9b3210" stroke-width="6" stroke-linecap="round" />
              <path d="M 240 338 L 246 338" stroke="#1e1715" stroke-width="5.5" stroke-linecap="round" />
            </g>

            <ellipse cx="222" cy="297" rx="37" ry="18" fill="url(#foxFur)" />
            <path d="M 204 308 Q 230 319 254 304 Q 246 296 226 302 Z" fill="#fbf6ec" />

            <g class="fox-leg-b">
              <path d="M 204 306 L 198 339" stroke="#e05f28" stroke-width="7" stroke-linecap="round" />
              <path d="M 198 339 L 205 339" stroke="#1e1715" stroke-width="6.2" stroke-linecap="round" />
            </g>
            <g class="fox-leg-a">
              <path d="M 250 304 L 254 339" stroke="#e05f28" stroke-width="7" stroke-linecap="round" />
              <path d="M 254 339 L 261 339" stroke="#1e1715" stroke-width="6.2" stroke-linecap="round" />
            </g>

            <g class="fox-head">
              <g class="fox-ear-back">
                <polygon points="262,262 271,238 278,261" fill="#bd4416" />
                <polygon points="265,260 271,244 275,259" fill="#2b1e1a" />
              </g>
              <path d="M 244 278 C 248 258 268 254 282 264 L 304 274 L 284 285 C 272 292 252 292 244 278 Z" fill="url(#foxFur)" />
              <path d="M 252 282 Q 272 286 298 276 L 282 286 C 270 293 255 292 252 282 Z" fill="#fbf6ec" />
              <circle cx="303" cy="274" r="3.4" fill="#181210" />
              <circle cx="274" cy="270" r="2.6" fill="#181210" />
              <circle cx="275" cy="269" r="1.0" fill="#ffffff" />
              <g class="fox-ear-front">
                <polygon points="251,264 257,236 268,261" fill="#f0793a" />
                <polygon points="255,261 258,243 265,259" fill="#fbf6ec" />
              </g>
            </g>
          </g>
        </g>

        <!-- =============================================================
             PHOTOGRAPHE agrandi (×1,1) et rapproché du renard
             ============================================================= -->
        <g class="photographer-group" transform="translate(-30,0) scale(1.1)" style="transform-origin: 520px 350px;">
          <ellipse cx="584" cy="346" rx="58" ry="8" fill="#07120e" opacity="0.55" />

          <g stroke="#1b2624" stroke-width="4.5" stroke-linecap="round">
            <line x1="538" y1="276" x2="508" y2="344" />
            <line x1="538" y1="276" x2="544" y2="346" />
            <line x1="538" y1="276" x2="570" y2="342" />
          </g>

          <rect x="525" y="256" width="28" height="20" rx="4" fill="#1d2428" />
          <rect x="502" y="260" width="25" height="12" rx="2" fill="#2b363c" />
          <rect x="498" y="258" width="6" height="16" rx="1.5" fill="#141a1e" />
          <line x1="498" y1="262" x2="498" y2="270" stroke="#8fe0d4" stroke-width="1.6" opacity="0.9" />

          <rect x="602" y="262" width="24" height="44" rx="8" transform="rotate(-12 614 284)" fill="#2e3b33" />
          <path d="M 596 310 L 566 322 L 562 344 L 580 344 L 584 328 L 606 324 Z" fill="#1e272b" />
          <path d="M 556 344 Q 564 337 576 344 Z" fill="#12171a" />
          <path d="M 588 262 C 570 256 558 268 552 292 L 588 318 C 606 310 612 282 588 262 Z" fill="#3f574a" />
          <path d="M 578 274 L 548 270 L 534 268" stroke="#3f574a" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          <circle cx="534" cy="268" r="5" fill="#dcb697" />
          <circle cx="568" cy="248" r="14" fill="#dcb697" />
          <path d="M 554 246 C 554 232 582 232 582 246 Z" fill="#2c3a32" />
          <path d="M 544 246 L 562 246" stroke="#2c3a32" stroke-width="4" stroke-linecap="round" />

          <circle class="camera-flash-halo" cx="496" cy="266" r="62" fill="url(#flashHaloGrad)" />
          <g class="camera-flash-core" fill="#ffffff">
            <circle cx="496" cy="266" r="11" />
            <path d="M 496 236 L 499 262 L 526 266 L 499 270 L 496 296 L 493 270 L 466 266 L 493 262 Z" />
          </g>
        </g>

        <!-- HERBES PREMIER PLAN (plus foncées) -->
        <g fill="none" stroke-linecap="round">
          <g class="grass-sway-1" stroke="#071310" stroke-width="4.4">
            <path d="M 48 422 Q 42 365 28 326" />
            <path d="M 62 422 Q 66 376 76 340" />
            <path d="M 78 422 Q 88 380 102 350" />
          </g>
          <g class="grass-sway-2" stroke="#0e1f18" stroke-width="3.6">
            <path d="M 326 422 Q 320 388 310 364" />
            <path d="M 342 422 Q 350 386 360 362" />
          </g>
          <g class="grass-sway-3" stroke="#071310" stroke-width="4.7">
            <path d="M 652 422 Q 642 372 628 332" />
            <path d="M 672 422 Q 680 380 692 346" />
            <path d="M 744 422 Q 736 370 722 328" />
            <path d="M 762 422 Q 770 382 784 348" />
          </g>
        </g>

        <!-- VOILE DE FLASH -->
        <rect class="scene-flash-wash" x="0" y="0" width="800" height="420" fill="#fff6df" />
      </g>
    </svg>

    <p class="splash-caption">Instants Sauvages</p>
  </div>

  <button id="btn-skip-splash" type="button" aria-label="Passer l'animation d'ouverture">Passer</button>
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
    if (document.getElementById('splash-screen')) return;
    if (!forcer && dejaVu()) return;
    memoriser();

    var style = document.createElement('style');
    style.id = 'splash-style';
    style.textContent = CSS;
    document.head.appendChild(style);

    document.body.insertAdjacentHTML('afterbegin', HTML);

    var el = document.getElementById('splash-screen');
    if (!el) return;

    var ferme = false;
    var timer = null;

    function fermer() {
      if (ferme) return;
      ferme = true;
      if (timer) clearTimeout(timer);
      el.classList.add('is-fading');
      setTimeout(function () {
        if (el && el.parentNode) el.remove();
        var s = document.getElementById('splash-style');
        if (s && s.parentNode) s.remove();
      }, 820);
    }

    void el.offsetWidth;
    el.classList.add('is-playing');

    var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer = setTimeout(fermer, reduit ? 1100 : 2450);

    el.addEventListener('click', fermer);
    var skipBtn = document.getElementById('btn-skip-splash');
    if (skipBtn) skipBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      fermer();
    });
  }

  window.splash = lancer;
  lancer(false);
})();