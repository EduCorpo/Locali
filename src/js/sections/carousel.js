// Карусель акций и событий. Данные пока демо, позже заменим на ответ API.
const DEMO_ITEMS = Array.from({ length: 10 }, (_, i) => ({
  title: `Карточка ${i + 1}`,
}));

const AUTOPLAY_MS = 5000;
// Смещение центров карточек (px) по расстоянию от активной; дальше 2 не показываем
const OFFSET_X = [0, 240, 430];
// Ширина, при которой карусель выглядит как в макете; меньше — масштабируем
const REFERENCE_WIDTH = 1200;
const SWIPE_THRESHOLD = 40;

const carouselRoot = document.querySelector(".carousel");
if (carouselRoot) {
  initCarousel(carouselRoot, DEMO_ITEMS);
}

function initCarousel(root, items) {
  const track = root.querySelector(".carousel__track");
  const dotsBox = root.querySelector(".carousel__dots");
  const prevBtn = root.querySelector(".carousel__arrow--prev");
  const nextBtn = root.querySelector(".carousel__arrow--next");
  const n = items.length;

  if (n === 0) {
    track.textContent = "Пока нет акций и событий";
    prevBtn.hidden = true;
    nextBtn.hidden = true;
    dotsBox.hidden = true;
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let active = 0;
  let timerId = null;
  let dragStartX = null;

  const slides = items.map((item, i) => {
    const el = document.createElement("div");
    el.className = "carousel__slide placeholder";
    el.textContent = item.title;
    el.setAttribute("role", "group");
    el.setAttribute("aria-roledescription", "slide");
    el.setAttribute("aria-label", `${i + 1} из ${n}`);
    track.append(el);
    return el;
  });

  const dots = items.map((_, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "carousel__dot";
    btn.setAttribute("aria-label", `Слайд ${i + 1}`);
    btn.addEventListener("click", () => goTo(i));
    dotsBox.append(btn);
    return btn;
  });

  if (n === 1) {
    prevBtn.hidden = true;
    nextBtn.hidden = true;
    dotsBox.hidden = true;
  }

  // Расстояние карточки от активной с учётом зацикливания: от -n/2 до n/2
  function distance(i) {
    let d = (i - active + n) % n;
    if (d > n / 2) d -= n;
    return d;
  }

  function render() {
    // Масштаб применяется к каждому слайду, а не к треку: иначе обрезка краёв становится неравномерной
    const scale = Math.min(1, track.clientWidth / REFERENCE_WIDTH);
    // На корне блока, чтобы масштаб был доступен и треку, и стрелкам
    root.style.setProperty("--scale", scale);

    slides.forEach((el, i) => {
      const d = distance(i);
      const abs = Math.abs(d);
      if (abs < OFFSET_X.length) {
        el.dataset.distance = abs;
        // Смещение тоже масштабируем, чтобы слайды сохраняли расстояния между собой
        el.style.setProperty("--x", `${Math.sign(d) * OFFSET_X[abs] * scale}px`);
      } else {
        // Скрытые слайды уводим за край, иначе при переходе через конец они проезжают через всю карусель
        el.dataset.distance = "hidden";
        const side = d < 0 ? -1 : 1;
        el.style.setProperty("--x", `${side * (OFFSET_X[OFFSET_X.length - 1] + 200) * scale}px`);
      }
    });

    dots.forEach((dot, i) => {
      dot.classList.toggle("carousel__dot--active", i === active);
      dot.setAttribute("aria-current", i === active ? "true" : "false");
    });
  }

  function goTo(index) {
    active = (index + n) % n;
    render();
  }

  function step(dir) {
    goTo(active + dir);
  }

  function startAutoplay() {
    if (reducedMotion || n < 2 || timerId) return;
    timerId = setInterval(() => step(1), AUTOPLAY_MS);
  }

  function stopAutoplay() {
    clearInterval(timerId);
    timerId = null;
  }

  // Ручное переключение сбрасывает таймер, чтобы слайд не сменился сразу
  function manualStep(dir) {
    step(dir);
    stopAutoplay();
    startAutoplay();
  }

  prevBtn.addEventListener("click", () => manualStep(-1));
  nextBtn.addEventListener("click", () => manualStep(1));

  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") manualStep(-1);
    if (event.key === "ArrowRight") manualStep(1);
  });

  // Пауза при наведении и фокусе
  root.addEventListener("mouseenter", stopAutoplay);
  root.addEventListener("mouseleave", startAutoplay);
  root.addEventListener("focusin", stopAutoplay);
  root.addEventListener("focusout", startAutoplay);

  // Не крутим карусель в фоновой вкладке
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAutoplay();
    else startAutoplay();
  });

  // Свайп мышью и пальцем
  track.addEventListener("pointerdown", (event) => {
    dragStartX = event.clientX;
  });

  track.addEventListener("pointerup", (event) => {
    if (dragStartX === null) return;
    const dx = event.clientX - dragStartX;
    dragStartX = null;
    if (Math.abs(dx) > SWIPE_THRESHOLD) {
      manualStep(dx < 0 ? 1 : -1);
    }
  });

  track.addEventListener("pointerleave", () => {
    dragStartX = null;
  });

  window.addEventListener("resize", render);

  render();
  startAutoplay();
}
