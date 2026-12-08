(function () {
  'use strict';

  /* Header turns solid after the cover; the lane line tracks reading progress */
  var header = document.getElementById('siteHeader');
  var progress = document.getElementById('progress');
  var cover = document.getElementById('top');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-header nav a'));
  var ticking = false;

  function onScroll() {
    ticking = false;
    var y = window.scrollY || document.documentElement.scrollTop;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + '%';
    header.classList.toggle('solid', y > cover.offsetHeight - 70);

    var current = null;
    navLinks.forEach(function (a) {
      var section = document.querySelector(a.getAttribute('href'));
      if (section && section.getBoundingClientRect().top < window.innerHeight * 0.4) current = a;
    });
    navLinks.forEach(function (a) {
      if (a === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* The charts are drawn at a fixed size, so scale each one to fit the column.
     Below 62% the text gets too small, so from there the chart scrolls sideways. */
  var MIN_SCALE = 0.62;
  var isTouch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  document.querySelectorAll('figure.chart').forEach(function (figure) {
    var w = Number(figure.dataset.w);
    var h = Number(figure.dataset.h);
    var scroller = figure.querySelector('.chart-scroll');
    var stage = figure.querySelector('.chart-stage');
    var frame = figure.querySelector('iframe');
    frame.style.width = w + 'px';
    frame.style.height = h + 'px';

    function fit() {
      var room = scroller.clientWidth;
      if (!room) return;
      var scale = Math.max(MIN_SCALE, Math.min(1, room / w));
      stage.style.width = Math.floor(w * scale) + 'px';
      stage.style.height = Math.ceil(h * scale) + 'px';
      frame.style.transform = 'scale(' + scale + ')';
      figure.classList.toggle('is-scrollable', w * scale > room + 1);
    }
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(scroller);
    else window.addEventListener('resize', fit);
    fit();

    /* On touch screens, drag-to-zoom would swallow the swipe that scrolls the page.
       Menus and tap-for-details keep working. Mouse users keep zoom. */
    if (isTouch) {
      var letSwipesThrough = function () {
        try {
          var win = frame.contentWindow;
          var plot = win.document.querySelector('.js-plotly-plot');
          if (!plot || !win.Plotly) return;
          win.Plotly.relayout(plot, { dragmode: false, 'xaxis.fixedrange': true, 'yaxis.fixedrange': true });
          var style = win.document.createElement('style');
          style.textContent = '.modebar-container { display: none !important; }';
          win.document.head.appendChild(style);
        } catch (e) { /* opened straight from disk: the browser blocks this, so the chart is left as is */ }
      };
      frame.addEventListener('load', letSwipesThrough);
      letSwipesThrough();
    }
  });

  /* Select any image to enlarge it; select again for actual pixels */
  var box = document.getElementById('lightbox');
  var boxImg = document.getElementById('lightboxImg');
  var boxBody = box.querySelector('.lightbox-body');
  var boxFile = document.getElementById('lightboxFile');

  document.querySelectorAll('button.zoom').forEach(function (button) {
    var img = button.querySelector('img');
    button.setAttribute('aria-label', 'Enlarge image: ' + img.alt);
    button.addEventListener('click', function () {
      if (typeof box.showModal !== 'function') { window.open(img.src, '_blank'); return; }
      boxImg.src = img.src;
      boxImg.alt = img.alt;
      boxFile.href = img.src;
      boxBody.classList.remove('actual');
      box.showModal();
      boxBody.scrollTop = 0;
      boxBody.scrollLeft = 0;
    });
  });
  boxImg.addEventListener('click', function () { boxBody.classList.toggle('actual'); });
  document.getElementById('lightboxClose').addEventListener('click', function () { box.close(); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });

  /* If a photo can't load, drop it and keep the colored panel underneath */
  document.querySelectorAll('img.photo').forEach(function (img) {
    function drop() { img.style.display = 'none'; }
    if (img.complete && img.naturalWidth === 0 && img.loading !== 'lazy') drop();
    img.addEventListener('error', drop);
  });
})();
