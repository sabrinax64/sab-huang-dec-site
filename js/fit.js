/*
 * The homepage is laid out on a 1440px-wide stage. Below that width the
 * stage scales down to fit the window, so the composition stays exactly as
 * designed. Wider windows center it.
 */
(function () {
  'use strict';
  var STAGE_W = 1440;
  var wrap = document.getElementById('stage-wrap');
  var stage = document.getElementById('stage');
  if (!stage || !wrap) return;

  function fit() {
    var w = document.documentElement.clientWidth;
    // phones get the one-column layout from css/site.css instead
    var s = w <= 760 ? 1 : Math.min(1, w / STAGE_W);
    var app = document.getElementById('app');
    var page = app && app.firstElementChild;
    var h = page ? page.offsetHeight : 0;
    stage.style.transform = s < 1 ? 'scale(' + s + ')' : '';
    wrap.style.height = s < 1 ? Math.ceil(h * s) + 'px' : '';
  }

  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  requestAnimationFrame(fit);
})();
