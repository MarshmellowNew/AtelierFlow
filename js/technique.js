// Движения спицами по кадрам. Схематичные рисунки: правая спица, левая спица, старая петля и рабочая нить.
const needle = (x1, y1, x2, y2, c) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="9" stroke-linecap="round"/><circle cx="${x1}" cy="${y1}" r="7" fill="${c}"/>`;
const LEFT = needle(22, 152, 168, 62, '#e9e4f5'), RIGHT = needle(218, 152, 78, 62, '#6fd6c4');
const stroke = (d, color, w = 7) => `<path d="${d}" fill="none" stroke="#17131f" stroke-width="${w + 4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
const OLD = '#a99cff', NEW = '#ff9a76';
// петля на левой спице: задняя и передняя стенки
const back = (dx = 0) => stroke(`M${128 + dx} 172C${130 + dx} 135 ${138 + dx} 90 ${120 + dx} 78`, OLD);
const front = (dx = 0) => stroke(`M${120 + dx} 78C${98 + dx} 72 ${102 + dx} 135 ${104 + dx} 172`, OLD);
const rest = stroke('M58 172C56 140 50 122 60 118C76 114 74 142 76 172', OLD);
const arrow = (d) => `<path d="${d}" fill="none" stroke="#ffd36e" stroke-width="3" stroke-dasharray="6 4" marker-end="url(#go)"/>`;
const tag = (x, y, text) => `<text x="${x}" y="${y}">${text}</text>`;
const names = tag(4, 134, 'левая') + tag(200, 134, 'правая');
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 176" role="img"><defs><marker id="go" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#ffd36e"/></marker></defs>${body}</svg>`;

// нить сзади (лицевая) и спереди (изнаночная)
const tailBack = stroke('M236 60C200 46 170 90 150 150', NEW, 5);
const tailFront = stroke('M236 160C200 150 150 148 70 112', NEW, 5);
const wrap = stroke('M236 60C190 20 100 22 82 52C70 76 96 92 116 76', NEW, 5);
const wrapFront = stroke('M236 160C190 120 130 30 96 42C76 50 72 78 92 84', NEW, 5);
const newOnRight = (x, y) => stroke(`M${x - 4} ${y + 34}C${x - 22} ${y - 2} ${x - 8} ${y - 18} ${x + 6} ${y - 8}C${x + 18} ${y} ${x + 6} ${y + 20} ${x - 4} ${y + 34}`, NEW, 6);
const hanging = stroke('M104 172C100 130 108 112 118 114C132 116 128 146 128 172', OLD);

export const TECHNIQUES = [
  { name: 'Лицевая петля', note: 'Классический способ, за переднюю стенку. Нить всё время за работой.', frames: [
    ['Нить за работой. Введите правую спицу в петлю слева направо, она проходит за левой.', svg(tailBack + back() + rest + RIGHT + LEFT + front() + arrow('M62 44Q100 40 128 74') + names)],
    ['Обведите нитью кончик правой спицы против часовой стрелки.', svg(back() + rest + RIGHT + LEFT + front() + wrap + arrow('M168 28Q120 8 74 40') + names)],
    ['Кончиком правой спицы вытяните нить через петлю на себя.', svg(tailBack + back() + rest + LEFT + front() + RIGHT + newOnRight(112, 84) + arrow('M112 40Q150 40 162 80') + names)],
    ['Спустите старую петлю с левой спицы. Новая осталась на правой.', svg(tailBack + rest + LEFT + hanging + RIGHT + newOnRight(158, 112) + arrow('M108 80Q92 92 108 108') + names)],
  ] },
  { name: 'Изнаночная петля', note: 'Нить перед работой, спица входит справа налево.', frames: [
    ['Нить перед работой. Введите правую спицу в петлю справа налево, перед левой спицей.', svg(back() + rest + LEFT + front() + RIGHT + tailFront + arrow('M170 66Q140 40 98 66') + names)],
    ['Обведите нитью правую спицу против часовой стрелки: сверху и вниз.', svg(back() + rest + LEFT + front() + RIGHT + wrapFront + arrow('M140 30Q88 16 66 60') + names)],
    ['Протяните нить через петлю от себя, назад.', svg(back() + rest + RIGHT + newOnRight(104, 78) + LEFT + front() + tailFront + arrow('M84 34Q60 60 76 96') + names)],
    ['Спустите старую петлю с левой спицы.', svg(rest + LEFT + hanging + RIGHT + newOnRight(158, 112) + tailFront + arrow('M108 80Q92 92 108 108') + names)],
  ] },
  { name: 'Набор петель (вязаный)', note: 'Набор теми же движениями, что и лицевая. Подходит новичку.', frames: [
    ['Сделайте узелок-петлю и наденьте на левую спицу.', svg(stroke('M120 172C128 140 140 92 118 80C96 76 104 120 130 128C150 134 160 150 176 172', NEW) + LEFT + names)],
    ['Провяжите из неё лицевую, но саму петлю не снимайте.', svg(tailBack + back() + RIGHT + LEFT + front() + wrap + names)],
    ['Наденьте новую петлю на левую спицу. Стало две.', svg(back() + LEFT + front() + rest + RIGHT + newOnRight(146, 104) + arrow('M160 92Q132 38 92 90') + names)],
    ['Повторяйте из последней петли, пока не наберёте нужное число.', svg(back() + back(-44) + LEFT + front() + front(-44) + tailBack + names + tag(60, 40, 'ещё, ещё…'))],
  ] },
  { name: '2 петли вместе лицевой', note: 'Убавка с наклоном вправо (╱ на схеме).', frames: [
    ['Введите правую спицу сразу в две петли слева направо.', svg(tailBack + back() + back(-30) + RIGHT + LEFT + front(-30) + front() + arrow('M50 40Q96 30 132 74') + names)],
    ['Накиньте нить, как на лицевой.', svg(back() + back(-30) + RIGHT + LEFT + front(-30) + front() + wrap + names)],
    ['Вытяните одну петлю и спустите обе старые. Стало на петлю меньше.', svg(tailBack + LEFT + hanging + RIGHT + newOnRight(158, 112) + names + tag(60, 46, 'было 2, стала 1'))],
  ] },
  { name: 'Накид', note: 'Прибавка с дырочкой (○ на схеме).', frames: [
    ['Переведите нить вперёд, перед правой спицей.', svg(back() + rest + LEFT + front() + RIGHT + tailFront + arrow('M200 60Q170 110 130 130') + names)],
    ['Перекиньте нить через правую спицу назад и вяжите следующую петлю.', svg(back() + rest + LEFT + front() + RIGHT + stroke('M236 60C200 40 172 80 158 132C146 150 128 110 150 96', NEW, 5) + arrow('M126 120Q150 60 196 66') + names)],
    ['На правой спице появилась лишняя петля. В следующем ряду вяжите её как обычную.', svg(rest + LEFT + front() + back() + RIGHT + newOnRight(160, 112) + newOnRight(186, 128) + names)],
  ] },
];

const root = document.querySelector('#tech');
root.replaceChildren(...TECHNIQUES.map((t, i) => {
  const box = document.createElement('details');
  box.className = 'panel';
  box.open = i === 0;
  box.innerHTML = `<summary><h2></h2></summary><p class="hint"></p><div class="frames"></div>`;
  box.querySelector('h2').textContent = t.name;
  box.querySelector('p').textContent = t.note;
  box.querySelector('.frames').replaceChildren(...t.frames.map(([text, picture], j) => {
    const fig = document.createElement('figure');
    fig.innerHTML = picture.replaceAll('id="go"', `id="go-${i}-${j}"`).replaceAll('url(#go)', `url(#go-${i}-${j})`) + '<figcaption></figcaption>';
    fig.lastChild.textContent = `${j + 1}. ${text}`;
    return fig;
  }));
  return box;
}), Object.assign(document.createElement('p'), { className: 'hint', textContent: 'Рисунки упрощённые: белая спица — левая, мятная — правая, коралловая — рабочая нить и новая петля, сиреневая — старые петли. «Бабушкин» способ изнаночной выглядит иначе.' }));
