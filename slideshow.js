/* ==========================================================================
   Slideshow + full-screen viewer
   ========================================================================== */

(() => {

  const box = document.createElement('div');
  box.className = 'lightbox';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Screenshot viewer');
  box.innerHTML = `
    <button class="lb-close" type="button" aria-label="Close full screen">✕</button>
    <button class="lb-btn lb-prev" type="button" aria-label="Previous screenshot">‹</button>
    <figure class="lb-figure">
      <img class="lb-img" alt="">
      <figcaption class="lb-caption"></figcaption>
    </figure>
    <button class="lb-btn lb-next" type="button" aria-label="Next screenshot">›</button>
  `;
  document.body.appendChild(box);

  const lbImg = box.querySelector('.lb-img');
  const lbCaption = box.querySelector('.lb-caption');
  const lbClose = box.querySelector('.lb-close');
  let viewer = null;
  let lastFocus = null;

  function renderViewer() {
    const slide = viewer.slides[viewer.index];
    lbImg.src = slide.currentSrc || slide.src;
    lbImg.alt = slide.alt;
    lbCaption.textContent = `${slide.alt}  ·  ${viewer.index + 1} / ${viewer.slides.length}`;
  }

  function openViewer(ctrl) {
    viewer = ctrl;
    lastFocus = document.activeElement;
    renderViewer();
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }

  function closeViewer() {
    if (!viewer) return;
    box.hidden = true;
    document.body.style.overflow = '';
    viewer.onClose();
    viewer = null;
    if (lastFocus) lastFocus.focus();
  }

  function stepViewer(dir) {
    const n = viewer.slides.length;
    viewer.index = (viewer.index + dir + n) % n;
    viewer.onChange(viewer.index);
    renderViewer();
  }

  lbClose.addEventListener('click', closeViewer);
  box.querySelector('.lb-prev').addEventListener('click', () => stepViewer(-1));
  box.querySelector('.lb-next').addEventListener('click', () => stepViewer(1));
  box.addEventListener('click', (e) => { if (e.target === box) closeViewer(); });

  document.addEventListener('keydown', (e) => {
    if (!viewer) return;
    if (e.key === 'Escape') closeViewer();
    if (e.key === 'ArrowLeft') stepViewer(-1);
    if (e.key === 'ArrowRight') stepViewer(1);
  });

  let lbStartX = 0;
  box.addEventListener('touchstart', (e) => { lbStartX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    if (!viewer) return;
    const dx = e.changedTouches[0].clientX - lbStartX;
    if (Math.abs(dx) > 40) stepViewer(dx < 0 ? 1 : -1);
  });

  /* ---------- Slideshows ---------- */

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-slideshow]').forEach((show) => {
    if (show.dataset.ready) return;
    show.dataset.ready = 'true';

    const slides = [...show.querySelectorAll('.slide')];
    if (!slides.length) return;

    const interval = Number(show.dataset.interval) || 4000;
    let current = 0;
    let timer = null;

    const make = (cls, label, text) => {
      let el = show.querySelector('.' + cls.split(' ').join('.'));
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = cls;
        el.setAttribute('aria-label', label);
        el.textContent = text;
        show.appendChild(el);
      }
      return el;
    };

    const prevBtn = make('slide-btn prev', 'Previous screenshot', '‹');
    const nextBtn = make('slide-btn next', 'Next screenshot', '›');
    const expandBtn = make('slide-expand', 'View screenshots full screen', '⤢ Full screen');
    let dotsWrap = show.querySelector('.slide-dots');
    if (!dotsWrap) {
      dotsWrap = document.createElement('div');
      dotsWrap.className = 'slide-dots';
      show.appendChild(dotsWrap);
    }
    let dots = [];

    function buildDots() {
      dotsWrap.innerHTML = '';
      dots = slides.map((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Show screenshot ${i + 1}`);
        dot.addEventListener('click', () => { goTo(i); restart(); });
        dotsWrap.appendChild(dot);
        return dot;
      });

      const single = slides.length < 2;
      prevBtn.hidden = single;
      nextBtn.hidden = single;
      dotsWrap.hidden = single;
    }

    function dropSlide(slide) {
      const i = slides.indexOf(slide);
      if (i === -1 || slides.length === 1) return;
      slides.splice(i, 1);
      slide.remove();
      if (current >= slides.length || i < current) current = Math.max(0, current - 1);
      buildDots();
      goTo(current);
      if (slides.length < 2) stop();
    }
    slides.slice().forEach((s) => {
      if (s.complete && s.naturalWidth === 0 && s.getAttribute('src')) dropSlide(s);
      else s.addEventListener('error', () => dropSlide(s), { once: true });
      s.loading = 'eager';
    });

    function goTo(i) {
      if (!slides.length) return;
      current = (i + slides.length) % slides.length;
      slides.forEach((s, n) => s.classList.toggle('is-active', n === current));
      dots.forEach((d, n) => {
        d.classList.toggle('is-active', n === current);
        d.setAttribute('aria-current', n === current);
      });
    }

    function stop() { clearInterval(timer); timer = null; }
    function start() {
      stop();
      if (!reduceMotion && slides.length > 1 && !viewer) {
        timer = setInterval(() => goTo(current + 1), interval);
      }
    }
    function restart() { start(); }

    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); goTo(current - 1); restart(); });
    nextBtn.addEventListener('click', (e) => { e.stopPropagation(); goTo(current + 1); restart(); });

    const openFull = () => {
      stop();
      openViewer({
        slides,
        index: current,
        onChange: goTo,
        onClose: start,
      });
    };
    expandBtn.addEventListener('click', (e) => { e.stopPropagation(); openFull(); });
    slides.forEach((s) => s.addEventListener('click', openFull));

    show.addEventListener('mouseenter', stop);
    show.addEventListener('mouseleave', start);
    show.addEventListener('focusin', stop);
    show.addEventListener('focusout', start);

    let startX = 0;
    show.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    show.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) { goTo(current + (dx < 0 ? 1 : -1)); restart(); }
    });

    buildDots();
    goTo(0);
    start();
  });
})();