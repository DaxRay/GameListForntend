import { expect, test } from '@playwright/test';

const orbit = 'a0ce4f2d-719a-4408-8e50-d06bad6a62cf';
async function openDemo(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Демопрофиль', exact: true }).click();
  await page.getByLabel('Как к вам обращаться?').fill('Алексей');
  await page.getByRole('button', { name: 'Открыть демопрофиль', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
}

test('catalog, CRUD, reload, cancellation and logout', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#/games');
  await expect(page.locator('.game-grid article')).toHaveCount(12);
  await page.getByLabel('Время на прохождение').selectOption('300');
  await expect(page.locator('.game-grid article')).toHaveCount(4);
  await page.getByLabel('Название игры').fill('no such game');
  await page.getByRole('button', { name: 'Найти', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Пока ничего не нашлось' })).toBeVisible();
  await page.getByRole('button', { name: 'Показать все игры' }).click();
  await page.getByRole('link', { name: 'Orbit Letters', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Orbit Letters', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/detail-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Добавить в коллекцию' }).click();
  await page.getByRole('button', { name: 'Начать коллекцию' }).click();
  await page.getByLabel('Как к вам обращаться?').fill('Алексей');
  await page.getByRole('button', { name: 'Открыть демопрофиль', exact: true }).click();
  await page.getByLabel('Статус прохождения').selectOption('playing');
  await page.getByLabel('Ваша оценка').fill('11');
  await page.getByRole('button', { name: 'Добавить на полку' }).click();
  await expect(page.getByRole('alert')).toContainText('от 1 до 10');
  await page.getByLabel('Ваша оценка').fill('8');
  await page.getByLabel('Заметка для себя').fill('Продолжить на выходных');
  await page.getByRole('button', { name: 'Добавить на полку' }).click();
  await expect(page.locator('.library-row')).toHaveCount(1);
  await expect(page.getByRole('status')).toContainText('Запись сохранена');
  await page.reload();
  await expect(page.locator('.library-row')).toContainText('Продолжить на выходных');
  await page.getByRole('link', { name: 'Изменить Orbit Letters' }).click();
  await page.getByLabel('Статус прохождения').selectOption('completed');
  await page.getByLabel('Ваша оценка').fill('9');
  await page.getByRole('button', { name: 'Сохранить изменения' }).click();
  await expect(page.locator('.library-row')).toContainText('Пройдено');
  await expect(page.locator('.library-row')).toContainText('9 / 10');
  await page.screenshot({ path: 'test-results/library-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/library-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Выйти', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Начать коллекцию' })).toBeVisible();
  await openDemo(page);
  await expect(page.locator('.library-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Удалить Orbit Letters' }).click();
  await page.getByRole('button', { name: 'Оставить', exact: true }).click();
  await expect(page.locator('.library-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Удалить Orbit Letters' }).click();
  await page.getByRole('button', { name: 'Удалить запись', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ваша полка ждёт первую игру' })).toBeVisible();
  await page.reload();
  await expect(page.locator('.library-row')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('direct links, URL filters, pagination, unknown route and mobile layouts', async ({
  page,
}) => {
  await page.goto('/#/games?genre=puzzle&platform=switch&pageSize=1');
  await expect(page.locator('.game-grid article')).toHaveCount(1);
  await expect(page.getByText('Страница 1 из 2')).toBeVisible();
  await page.getByRole('button', { name: 'Следующая', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Wandering Shapes' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Страница 2 из 2')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Moss Garden' })).toBeVisible();
  await page.goto('/#/not-found');
  await expect(page.getByRole('heading', { name: 'Такой страницы нет' })).toBeVisible();
  await page.goto('/#/games/not-a-game');
  await expect(page.getByRole('alert')).toContainText('Игра не найдена');
  await page.goto('/#/games');
  await expect(page.locator('.game-grid article')).toHaveCount(12);
  await page.getByRole('button', { name: 'Демопрофиль', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Демопрофиль', exact: true })).toBeFocused();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `catalog overflow at ${width}`,
    ).toBe(true);
  }
  await page.screenshot({ path: 'test-results/catalog-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/catalog-mobile.png', fullPage: true });
  await openDemo(page);
  await page.goto(`/#/library/${orbit}/edit`);
  await expect(page.getByLabel('Заметка для себя')).toBeVisible();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `form overflow at ${width}`,
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/edit-mobile.png', fullPage: true });
});

test('failed storage write preserves form and does not report success', async ({ page }) => {
  await page.goto('/#/games');
  await openDemo(page);
  await page.goto(`/#/library/${orbit}/edit`);
  await page.getByLabel('Заметка для себя').fill('Не потерять эту заметку');
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'playshelf.library.v1')
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: 'Добавить на полку' }).click();
  await expect(page.getByRole('alert')).toContainText('Браузер не сохранил');
  await expect(page.getByLabel('Заметка для себя')).toHaveValue('Не потерять эту заметку');
  expect(await page.evaluate(() => localStorage.getItem('playshelf.library.v1'))).toBeNull();
  await expect(page.getByRole('button', { name: 'Добавить на полку' })).toBeEnabled();
});
