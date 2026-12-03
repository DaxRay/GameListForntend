/* JavaScript только для интерактивных элементов лендинга. Данные не отправляются. */
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#main-nav');
const mobileLayout = window.matchMedia('(max-width: 800px)');

function setMenuOpen(isOpen) {
  navigation.classList.toggle('is-open', isOpen);
  menuButton.setAttribute('aria-expanded', String(isOpen));
}

// Без JS навигация остаётся видимой. Скрываем её только после настройки кнопки.
menuButton.hidden = false;
menuButton.addEventListener('click', () => {
  setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
});
navigation.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('a')) {
    setMenuOpen(false);
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    menuButton.focus();
  }
});
mobileLayout.addEventListener('change', () => setMenuOpen(false));
document.documentElement.classList.add('js');

const cards = [...document.querySelectorAll('[data-game]')];
const count = document.querySelector('#result-count');
const plural = new Intl.PluralRules('ru');
const gameWords = { one: 'игра', few: 'игры', many: 'игр', other: 'игры' };

function filterGames(value) {
  // Infinity позволяет использовать одно сравнение и для варианта «Все игры».
  const maxHours = value === 'all' ? Infinity : Number(value);
  let visibleCount = 0;
  for (const card of cards) {
    const matches = Number(card.dataset.hours) <= maxHours;
    card.hidden = !matches;
    if (matches) visibleCount += 1;
  }
  count.textContent = `${visibleCount} ${gameWords[plural.select(visibleCount)]}`;
}

document.querySelector('.time-filter').addEventListener('change', (event) => {
  if (event.target instanceof HTMLInputElement) filterGames(event.target.value);
});
// Браузер может восстановить выбранный radio после обновления страницы.
filterGames(document.querySelector('input[name="duration"]:checked').value);

const dialog = document.querySelector('#game-dialog');
const dialogCover = document.querySelector('#dialog-cover');
let dialogTrigger = null;

function openGame(card, trigger) {
  const data = card.dataset;
  document.querySelector('#dialog-title').textContent = data.title;
  document.querySelector('#dialog-genre').textContent = data.genre;
  document.querySelector('#dialog-description').textContent = data.description;
  document.querySelector('#dialog-platforms').textContent = data.platforms;
  document.querySelector('#dialog-duration').textContent = `${data.hours} ч`;
  dialogCover.src = card.querySelector('img').getAttribute('src');
  dialogTrigger = trigger;
  dialog.showModal();
  document.body.classList.add('dialog-open');
}

// Кнопки появляются только там, где браузер поддерживает нативный dialog.
if (typeof dialog.showModal === 'function') {
  for (const button of document.querySelectorAll('[data-open-game]')) {
    button.hidden = false;
    button.addEventListener('click', () => openGame(button.closest('[data-game]'), button));
  }
}

for (const button of dialog.querySelectorAll('.dialog-close, .dialog-return')) {
  button.addEventListener('click', () => dialog.close());
}
// close срабатывает и при Escape: возвращаем прокрутку и фокус к исходной карточке.
dialog.addEventListener('close', () => {
  document.body.classList.remove('dialog-open');
  dialogTrigger?.focus();
});
