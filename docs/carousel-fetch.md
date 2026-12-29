# Замена демо-данных карусели на данные из API

Инструкция описывает, как заменить массив `DEMO_ITEMS` в [carousel.js](../src/js/sections/carousel.js) на загрузку через `fetch`.

## Предполагаемый ответ API

Эндпоинт: `GET /api/events`

```json
[
  {
    "id": 1,
    "title": "Летняя распродажа",
    "description": "Скидки до 50% на всё",
    "image_url": "/uploads/summer.jpg",
    "link": "/events/1"
  }
]
```

- `id`, `title` — обязательные.
- `description`, `image_url`, `link` — необязательные. Если поля нет или оно пустое, элемент не выводится.

Если формат отличается, поправьте функцию `createSlide` ниже.

## Шаг 1. Убрать демо-данные

Удалите из `carousel.js` блок:

```js
const DEMO_ITEMS = Array.from({ length: 10 }, (_, i) => ({
  title: `Карточка ${i + 1}`,
}));
```

Константы `AUTOPLAY_MS`, `OFFSET_X`, `REFERENCE_WIDTH`, `SWIPE_THRESHOLD` оставьте как есть.

## Шаг 2. Заменить точку входа

Замените блок в конце файла:

```js
const carouselRoot = document.querySelector(".carousel");
if (carouselRoot) {
  initCarousel(carouselRoot, DEMO_ITEMS);
}
```

на:

```js
const CAROUSEL_API_URL = "/api/events";

const carouselRoot = document.querySelector(".carousel");
if (carouselRoot) {
  loadCarousel(carouselRoot, CAROUSEL_API_URL);
}

async function loadCarousel(root, url) {
  const track = root.querySelector(".carousel__track");
  track.textContent = "Загрузка…";

  try {
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const items = await response.json();
    if (!Array.isArray(items)) {
      throw new Error("Ответ API не является массивом");
    }
    track.textContent = "";
    initCarousel(root, items);
  } catch (error) {
    console.error("Не удалось загрузить карусель:", error);
    track.textContent = "Не удалось загрузить акции и события";
  }
}
```

Что меняется:

- Загрузка асинхронная, поэтому `initCarousel` вызывается только после получения данных.
- Во время загрузки и при ошибке в треке выводится текст. Пустой список обрабатывается уже внутри `initCarousel`.

## Шаг 3. Вывод содержимого слайда

В `initCarousel` сейчас слайд создаётся так:

```js
const el = document.createElement("div");
el.className = "carousel__slide placeholder";
el.textContent = item.title;
```

Замените создание слайда на отдельную функцию. Она выводит всё через `textContent` и `src`, а не через `innerHTML`, поэтому данные из БД не могут внедрить HTML или скрипт:

```js
function createSlide(item, index, total) {
  const el = document.createElement("div");
  el.className = "carousel__slide";
  el.setAttribute("role", "group");
  el.setAttribute("aria-roledescription", "slide");
  el.setAttribute("aria-label", `${index + 1} из ${total}`);

  if (item.image_url) {
    const img = document.createElement("img");
    img.className = "carousel__image";
    img.src = item.image_url;
    img.alt = "";
    img.loading = "lazy";
    el.append(img);
  }

  const content = document.createElement("div");
  content.className = "carousel__content";

  const title = document.createElement("h3");
  title.className = "carousel__title";
  title.textContent = item.title;
  content.append(title);

  if (item.description) {
    const text = document.createElement("p");
    text.className = "carousel__text";
    text.textContent = item.description;
    content.append(text);
  }

  el.append(content);

  if (item.link) {
    el.style.cursor = "pointer";
    el.addEventListener("click", () => {
      if (!dragMoved) window.location.href = item.link;
    });
  }

  return el;
}
```

Затем в `initCarousel` замените создание слайдов на:

```js
const slides = items.map((item, i) => {
  const el = createSlide(item, i, n);
  track.append(el);
  return el;
});
```

Переменная `dragMoved` нужна, чтобы свайп не открывал ссылку. Добавьте её в начало `initCarousel` рядом с `dragStartX`:

```js
let dragMoved = false;
```

И в обработчиках указателя:

```js
track.addEventListener("pointerdown", (event) => {
  dragStartX = event.clientX;
  dragMoved = false;
});

track.addEventListener("pointerup", (event) => {
  if (dragStartX === null) return;
  const dx = event.clientX - dragStartX;
  dragStartX = null;
  if (Math.abs(dx) > SWIPE_THRESHOLD) {
    dragMoved = true;
    manualStep(dx < 0 ? 1 : -1);
  }
});
```

Если в карточке нет ссылки, `dragMoved` не используется.

## Шаг 4. Стили содержимого слайда

Добавьте в [carousel.css](../src/css/sections/carousel.css) правила для картинки и текста. Класс `placeholder` в `createSlide` не используется, поэтому белый фон и рамка у реальных слайдов не появятся.

```css
/* Фон и подпись реальной карточки */
.carousel__slide {
  overflow: hidden;                /* обрезаем картинку по скруглению */
  background: #5f6b57;             /* запасной фон, пока картинка не загрузилась */
  color: #fff;                     /* цвет текста поверх картинки */
}

/* Картинка заполняет всю карточку */
.carousel__image {
  position: absolute;              /* картинка лежит под текстом */
  inset: 0;                        /* растягиваем на всю карточку */
  width: 100%;                     /* ширина по карточке */
  height: 100%;                    /* высота по карточке */
  object-fit: cover;               /* сохраняем пропорции и обрезаем лишнее */
}

/* Затемнение снизу для читаемости текста */
.carousel__content {
  position: absolute;              /* поверх картинки */
  left: 0;                         /* от левого края */
  right: 0;                        /* до правого края */
  bottom: 0;                       /* прижимаем к низу карточки */
  padding: 16px;                   /* отступы текста */
  background: linear-gradient(to top, rgba(0, 0, 0, 0.7), transparent); /* тёмный градиент снизу */
}

/* Заголовок акции: не больше двух строк */
.carousel__title {
  margin: 0 0 6px;                 /* без верхнего отступа */
  font-size: 20px;                 /* размер шрифта */
  line-height: 1.2;                /* межстрочный интервал */
  display: -webkit-box;            /* обрезка по строкам */
  -webkit-line-clamp: 2;           /* максимум две строки */
  -webkit-box-orient: vertical;    /* вертикальная ориентация для обрезки */
  overflow: hidden;                /* прячем лишний текст */
}

/* Описание: не больше трёх строк */
.carousel__text {
  margin: 0;                       /* без отступов */
  font-size: 14px;                 /* размер шрифта */
  display: -webkit-box;            /* обрезка по строкам */
  -webkit-line-clamp: 3;           /* максимум три строки */
  -webkit-box-orient: vertical;    /* вертикальная ориентация для обрезки */
  overflow: hidden;                /* прячем лишний текст */
}
```

Слайд уже `position: absolute`, поэтому внутренние абсолютные элементы позиционируются относительно него.

## Шаг 5. Состояния

Проверьте вручную:

| Ситуация | Ожидаемый результат |
|---|---|
| Пока идёт запрос | «Загрузка…» |
| API недоступен или вернул ошибку | «Не удалось загрузить акции и события», ошибка в консоли |
| Пустой массив `[]` | «Пока нет акций и событий», стрелки и точки скрыты |
| Один элемент | Стрелки и точки скрыты, карточка без автопрокрутки |
| Два и больше элементов | Работают стрелки, точки, зацикливание, свайп |
| Картинка не загрузилась | Видна тёмная подложка и текст |
| Клик по карточке со ссылкой | Открывается `link` |
| Свайп по карточке со ссылкой | Ссылка не открывается |

## Шаг 6. Проверка

1. Запустите сервер так, чтобы `/api/events` отвечал JSON (например, локальный API на другом порту с CORS, либо прокси через тот же хост).
2. Откройте [index.html](../src/html/index.html) и проверьте таблицу из шага 5.
3. Убедитесь в консоли, что нет ошибок `CORS` и `404` на картинки.

## Частые проблемы

- **CORS.** Если фронтенд и API на разных портах, API должен разрешить запросы с origin фронтенда. Для локальной разработки проще проксировать `/api` через тот же сервер.
- **Относительные пути картинок.** `image_url` вида `/uploads/...` работает только если сервер раздаёт эту папку с того же хоста.
- **Автопрокрутка до загрузки.** Таймер запускается внутри `initCarousel`, поэтому до получения данных он не работает.
- **Повторная инициализация.** `loadCarousel` вызывается один раз. Для обновления данных без перезагрузки страницы понадобится очищать трек и снимать обработчики, это пока не сделано.
