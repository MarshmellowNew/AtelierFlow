// Значки вместо подписей: линии 24×24. Текст остаётся в aria-label и всплывающей подсказке.
const P = {
  back: 'M19 12H5M11 6l-6 6 6 6', next: 'M5 12h14M13 6l6 6-6 6', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
  check: 'M4 12.5l5 5L20 6.5', plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6L6 18',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  file: 'M14 3H6v18h12V7zM14 3v4h4M12 11v6M9 14h6', pdf: 'M12 3v12M7 10l5 5 5-5M4 20h16', upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2', clear: 'M8 20h12M4 14l9-9 6 6-8 8H8zM9 9l6 6',
  help: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 18v.5', info: 'M12 11v7M12 6v.5', edit: 'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3',
  play: 'M7 4l13 8-13 8z', ruler: 'M3 15L15 3l6 6L9 21zM7 11l3 3M10 8l2 2M13 5l3 3',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7', scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16',
  star: 'M12 3l2.700 5.600 6 .900-4.400 4.300 1 6-5.300-2.900-5.300 2.900 1-6L3.300 9.500l6-.9z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5',
  fabric: 'M6 7l13 11M6 17L19 6M6 4a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M6 15a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5',
  yarn: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M4 9c7 0 12 4 13 11M3.500 14c5 0 8 2 9 7M9 3.500c6 2 10 7 11 12',
  needles: 'M4 4l13 13M20 4L7 17M17 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0M3 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0', blocks: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.500 13v8M12.500 17h8',
  calc: 'M6 3h12v18H6zM9 7h6M9 12h.5M14.500 12h.5M9 16h.5M14.500 16h.5', grid: 'M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16',
  hook: 'M5 20L16 7a3 3 0 0 0-1-5 3 3 0 0 0-1 4', signs: 'M5 4v7M11 7.500h8M7 14a3.500 3.500 0 1 0 .1 0M13 14l6 7M19 14l-6 7',
  expand: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  box: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',
  shirt: 'M8 4L3 8l3 3 2-1v10h8V10l2 1 3-3-5-4c-2 3-6 3-8 0z', target: 'M4 20L20 4M4 20v-5M4 20h5M20 4v5M20 4h-5',
};
export const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name]}"/></svg>`;

// label — для чтения с экрана и подсказки; text — короткая подпись рядом со значком
export function setIcon(el, name, label, text = '') {
  const input = el.querySelector('input');
  el.innerHTML = icon(name);
  if (text) el.append(Object.assign(document.createElement('span'), { textContent: text }));
  if (input) el.append(input);
  el.title = label;
  (input ?? el).setAttribute('aria-label', label);
  el.classList.toggle('only', !text);
  return el;
}

const file = id => document.querySelector(`#${id}`)?.closest('label');
const all = (selector, ...args) => document.querySelectorAll(selector).forEach(el => setIcon(el, ...args));
all('#back', 'back', 'Главная');
all('#tab-fabric', 'fabric', 'Ткань', 'Ткань'); all('#tab-yarn', 'yarn', 'Пряжа', 'Пряжа');
all('.head .button.primary', 'plus', 'Новый проект', 'Новый');
all('.stash-link', 'box', 'Мои запасы пряжи и ткани');
all('#stash-add-yarn', 'plus', 'Добавить пряжу', 'Добавить'); all('#stash-add-fabric', 'plus', 'Добавить ткань', 'Добавить');
all('a.tile[href^="#/catalog"]', 'shirt', 'Каталог моделей', 'Модели');
all('#km-big, #row-big', 'expand', 'Счётчик на весь экран');
all('#big-close', 'close', 'Закрыть');
all('#s-count', 'grid', 'Посчитать клетки по фото', 'Клетки');
all('.tile[href="#/cut"]', 'shirt', 'Своё изделие из ткани', 'Своё изделие');
all('.tile[href="#/build"]', 'blocks', 'Своя вещь из пряжи', 'Своя');

all('.tile[href="#/scan"]', 'scan', 'Скан схемы с клетчатого листа', 'Скан');
all('.tile[href="#/yarn"]', 'calc', 'Расчёты: расход, прибавки, убавки', 'Расчёт');
all('.tile[href="#/tech"]', 'needles', 'Как вязать петли', 'Петли');
all('.tile[href="#/crochet"]', 'hook', 'Крючок: круг и накидка', 'Крючок');
all('.tile[href="#/signs"]', 'signs', 'Условные обозначения', 'Знаки');
all('#filet-show', 'hook', 'Связать эту схему крючком: филейная сетка', 'Филе');
all('#new-chart', 'grid', 'Новая схема по клеткам', 'Схема');
setIcon(file('upload-fabric'), 'upload', 'Загрузить своё лекало', 'Лекало');
setIcon(file('upload-yarn'), 'upload', 'Загрузить свою схему', 'Файл');
setIcon(file('import'), 'upload', 'Импорт проектов из файла');
all('#export', 'pdf', 'Экспорт проектов в файл');
all('.p-save, #file-save', 'save', 'Сохранить'); all('.p-new', 'file', 'Новый проект'); all('.p-delete, #file-delete', 'trash', 'Удалить проект');
all('#undo', 'undo', 'Отменить'); all('#clear', 'clear', 'Очистить схему');
all('#row-down, #mark-down', 'down', 'Предыдущий ряд'); all('#row-up, #mark-up', 'up', 'Следующий ряд');
all('#km-prev', 'back', 'Предыдущий шаг'); all('#km-next', 'next', 'Шаг готов');
all('#model-help, #km-help', 'help', 'Как снимать мерки');
all('#km-edit', 'edit', 'Изменить вещь');
all('a.button[href="#/tech"]', 'needles', 'Как вязать петли');
all('#test', 'ruler', 'Проверочный лист', 'Тест'); all('#pdf, #model-pdf', 'pdf', 'Скачать выкройку PDF', 'PDF');
all('#tile', 'pdf', 'Скачать на листах A4', 'A4');
all('#b-knit', 'play', 'Вязать по шагам', 'Вязать'); all('#c-pdf', 'next', 'Раскладка и PDF', 'Раскладка');
all('#b-add, #c-add', 'plus', 'Добавить деталь');
setIcon(file('s-file'), 'camera', 'Сфотографировать или выбрать лист', 'Фото');
all('#s-run', 'scan', 'Распознать схему', 'Распознать');
all('#sheet-go', 'scan', 'Распознать всю выкройку', 'Выкройка'); all('#trace', 'scan', 'Распознать детали', 'Детали');
all('#calib', 'target', 'Отметить отрезок', 'Отрезок'); all('#calib-ok', 'check', 'Задать масштаб');
all('#trace-del-point', 'close', 'Удалить точку', 'Точка'); all('#trace-del-piece', 'trash', 'Удалить деталь', 'Деталь');
all('#trace-go', 'next', 'Раскладка на ткани и печать', 'Печать');

// постоянные пояснения прячутся под кнопку «i» в углу карточки
export function foldHints() {
  for (const panel of document.querySelectorAll('.panel:not(.section)')) {
    const hints = [...panel.querySelectorAll('p.hint:not([id], [role], [data-keep], .y-advice)')].filter(p => p.closest('.panel') === panel);
    if (!hints.length) continue;
    hints.forEach(p => p.classList.add('fold'));
    const b = setIcon(Object.assign(document.createElement('button'), { type: 'button', className: 'info' }), 'info', 'Пояснения');
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => b.setAttribute('aria-expanded', panel.classList.toggle('show-hints')));
    panel.classList.add('has-info');
    panel.prepend(b);
  }
}
