const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("node:fs");
const path = require("node:path");

const artifacts = path.resolve(__dirname, "../.playwright-artifacts");
test.beforeAll(() => fs.mkdirSync(artifacts, { recursive: true }));
test.use({ reducedMotion: "reduce" });
test.beforeEach(async ({ page }) => {
  // Отличающиеся от публичного прайса суммы выявят случайное дублирование цен в вёрстке.
  await page.route("**/api/config", (r) =>
    r.fulfill({
      json: {
        locations: [{ id: "studio", name: "Luma" }],
        extras: [],
        services: [
          {
            id: "rent_base",
            title: "Аренда",
            description: "Свет и звук",
            options: [
              { label: "1 час — 3 100 ₽", minutes: 60, price: 3100 },
              { label: "2 часа — 5 400 ₽", minutes: 120, price: 5400 },
            ],
          },
          {
            id: "rent_pro",
            title: "С оператором",
            description: "Камера",
            options: [{ label: "1 час — 5 300 ₽", minutes: 60, price: 5300 }],
          },
          {
            id: "podcast_shoot",
            title: "Только запись",
            description: "3 камеры",
            options: [
              { label: "До 2 часов — 12 000 ₽", minutes: 120, price: 12000 },
              { label: "До 1 часа — 7 500 ₽", minutes: 60, price: 7500 },
            ],
          },
          {
            id: "podcast_pro",
            title: "Подкаст под ключ · PRO",
            // Старая формулировка API не должна заменять состав PRO из каталога сайта.
            description: "Съёмка + монтаж выпуска + 5 Reels",
            options: [
              { label: "До 1 часа — 28 000 ₽", minutes: 60, price: 28000 },
              { label: "До 2 часов — 35 000 ₽", minutes: 120, price: 35000 },
            ],
          },
          {
            id: "podcast_base",
            title: "Подкаст под ключ",
            description: "Запись и монтаж",
            options: [
              { label: "До 1 часа — 21 000 ₽", minutes: 60, price: 21000 },
              { label: "До 2 часов — 26 000 ₽", minutes: 120, price: 26000 },
            ],
          },
        ],
      },
    }),
  );
  await page.route("**/api/slots?*", (r) =>
    r.fulfill({
      json: { dates: [{ date: "2027-01-15", long: "15 января", label: "Пт 15.01", times: ["12:00"] }] },
    }),
  );
  await page.route("**/api/book", (r) => r.fulfill({ json: { ok: true, kind: "booking" } }));
});
async function checkWidth(page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(1);
}
test("Главная, локации и портфолио на компьютере", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.locator("#mainTitle")).toHaveText("Подкаст под ключ + 10 Reels");
  for (const id of ["podcasts", "cases", "steps", "contacts", "faq"])
    await expect(page.locator("#" + id)).toBeVisible();
  for (const id of ["studio", "formats", "pricing", "team", "ai", "booking"])
    await expect(page.locator("#" + id)).toBeHidden();
  await expect(page.locator("#turnkey .price")).toBeInViewport();
  await expect(page.locator("#lead-price")).toHaveText("от 28 000 ₽");
  await expect(page.locator(".lead-actions .btn")).toHaveAttribute("href", "#series");
  await expect(page.locator("#series h3")).toHaveText("PRO · 10 Reels");
  await expect(page.locator("#turnkey h3")).toHaveText("База · 3 Reels");
  await page.locator(".reel-preview").click();
  await expect(page.locator("#verticals")).toBeInViewport();
  await expect(page.locator(".reels a")).toHaveCount(12);
  await expect(page.locator("#packages .plan")).toHaveCount(3);
  await page.locator('.venue').click();
  await expect(page.locator('#studio')).toBeInViewport();
  await expect(page.locator(".thumbs button")).toHaveCount(6);
  await expect(page.locator(".categories a")).toHaveCount(3);
  await expect(page.locator('[data-page="studio"] .service')).toHaveCount(7);
  await expect(page.locator(".pairName")).toContainText("За столом");
  await page.locator('[data-room="1"]').click();
  await expect(page.locator(".pairName")).toContainText("Терракота");
  await page.locator('[data-room="0"]').click();
  await expect(page.locator(".pairName")).toContainText("За столом");
  await page.locator("[data-open]").click();
  await expect(page.locator("#detail")).toBeVisible();
  await page.locator('[data-photo="1"]').click();
  await expect(page.locator("dialog .roomPhoto img")).toHaveAttribute("src", /3947.webp/);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toBeHidden();
  await page.locator('nav a[href="#cases"]').click();
  const playlist = page.getByRole("link", { name: "Все кейсы на YouTube" });
  await expect(playlist).toBeInViewport();
  await expect(playlist).toHaveAttribute("href", "https://www.youtube.com/playlist?list=PLHkCRZixFW1M");
  await expect(playlist).toHaveAttribute("target", "_blank");
  await expect(page.locator(".episode")).toHaveCount(6);
  await expect(page.locator(".episode").first()).toBeInViewport();
  await page.locator('[data-direction="1"]').click();
  await expect(page.locator(".episode").last()).toBeInViewport();
  await page.locator('[aria-controls="verticals"]').click();
  await expect(playlist).toBeVisible();
  const reels = page.locator(".reels a");
  await expect(reels).toHaveCount(12);
  await expect(reels.locator("img")).toHaveCount(12);
  await reels.last().scrollIntoViewIfNeeded();
  await expect.poll(() => reels.evaluateAll(links => links.every(link => {
    const img = link.querySelector("img");
    const { width, height } = img.getBoundingClientRect();
    return link.target === "_blank" && img.naturalWidth > 0 && img.alt && new URL(img.src).origin === location.origin
      && Math.abs(width / height - 9 / 16) < 0.01;
  }))).toBe(true);
  const urls = await reels.evaluateAll(links => links.map(a => a.href));
  expect(new Set(urls).size).toBe(12);
  for (const code of ["Df2YQgTxMqS", "DezODCpxNhZ", "Dhie90Bq06X", "Dg4-dR6NN_X", "DhntaPzg7pK", "DghcfwVN91J"]) {
    const url = "https://www.instagram.com/reel/" + code + "/";
    expect(urls).toContain(url);
    await expect(reels.nth(urls.indexOf(url)).locator("img")).toHaveAttribute("src", "./images/reel-" + code + ".jpg");
  }
  const reposts = page.getByRole("link", {name:"Смотреть репосты"});
  await reposts.scrollIntoViewIfNeeded();
  await expect(reposts).toBeInViewport();
  await expect(reposts).toHaveAttribute("href", "https://www.instagram.com/lumastudio_sf/reposts/");
  await expect(reposts).toHaveAttribute("target", "_blank");
  await expect(page.getByRole("link", {name:"@lumastudio_sf"})).toHaveAttribute("href", "https://www.instagram.com/lumastudio_sf/");
  await expect(page.locator("#episodes")).toBeHidden();
  await page.locator('[aria-controls="episodes"]').click();
  await expect(reposts).toBeHidden();
  await page.locator('#episodes a[href="#podcasts"]').click();
  await expect(page.locator("#turnkey")).toBeInViewport();
  await checkWidth(page);
  await page.screenshot({ path: path.join(artifacts, "desktop-full.png"), fullPage: true });
});
test("Локации на первом экране — выбор кадра, запись и возврат", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const stage = page.locator(".room-book");
  const thumbs = page.locator(".room-film button");
  await expect(stage).toBeInViewport();
  await expect(thumbs).toHaveCount(6);
  await expect(thumbs.last()).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#lead-price")).toBeInViewport();
  await page.getByRole("button", { name: "Предыдущая локация" }).click();
  await expect(stage).toContainText("Тёмный фон");
  await page.getByRole("button", { name: "Следующая локация" }).click();
  await expect(stage).toContainText("За столом");
  const box = await stage.boundingBox();
  await page.mouse.move(box.x + box.width * .8, box.y + box.height * .5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .2, box.y + box.height * .5, { steps: 6 });
  await page.mouse.up();
  await expect(stage).toContainText("Терракота");
  await expect(page.locator("#booking")).toBeHidden();
  await stage.click();
  await expect(page).toHaveURL(/#booking$/);
  await expect(page.locator('[data-role="background"]')).toHaveText("Терракота");
  await expect(page.locator(".selected-room")).toHaveAttribute("src", /4121\.webp$/);
  await expect(page.locator('[data-action="service"][aria-pressed=true]')).toHaveCount(0);
  await page.locator("#back-to-choice").click();
  await expect(thumbs.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(stage).toBeInViewport();
  await thumbs.nth(2).click();
  await page.keyboard.press("ArrowRight");
  await expect(thumbs.nth(3)).toBeFocused();
  await expect(stage).toContainText("Кабинет");
  await page.getByRole("button", { name: /Записаться.*Кабинет/ }).press("Enter");
  await expect(page.locator('[data-role="background"]')).toHaveText("Кабинет");
  await expect(page.locator(".selected-room")).toHaveAttribute("src", /4051\.webp$/);
  await page.locator('[data-action="clear-room"]').click();
  await expect(page.locator(".preference")).toBeHidden();
  await checkWidth(page);
});
test("Переходы к услугам и заявка на ИИ-аватар без бронирования студии", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("#toggle").click();
  await expect(page.locator("nav a")).toHaveCount(6);
  await page.locator('nav a[href="#pricing"]').click();
  await expect(page.locator("nav")).toBeHidden();
  await expect(page.locator("#pricing")).toBeInViewport();
  await page.locator("#four-cameras summary").click();
  await expect(page.locator("#four-cameras [data-book-service]")).toHaveCount(0);
  await page.locator("#toggle").click();
  await page.locator('nav a[href="#team"]').click();
  await page.locator('#formats [href="#web"]').click();
  await expect(page.locator("#site-card .price")).toHaveText("от 15 000 ₽");
  await page.locator('.web-goals [href="#telegram-bot"]').click();
  await expect(page.locator("#telegram-bot .price")).toHaveText("от 10 000 ₽");
  await page.locator('.web-goals [href="#business-site"]').click();
  await expect(page.locator("#business-site")).toBeVisible();
  await page.locator('#formats [href="#edit"]').click();
  await expect(page.locator("#catalog .service")).toHaveCount(6);
  await expect(page.locator("#short dd")).toHaveText(["от 1 500 ₽", "от 1 000 ₽", "от 800 ₽"]);
  await expect(page.locator("#creative-edit dd")).toHaveText(["от 2 500 ₽", "от 3 500 ₽"]);
  await expect(page.locator("#long .price")).toHaveText("от 8 000 ₽ за выпуск");
  await page.locator("#toggle").click();
  await page.locator('nav a[href="#ai"]').click();
  await expect(page.locator("#ai")).toBeInViewport();
  await expect(page.locator("#ai #avatar-full .price")).toHaveText("50 000 ₽ за пакет");
  for (const id of ["ai-series", "ai-inserts", "ai-video"])
    await expect(page.locator("#aiFilms #" + id + " .price")).toHaveText("По запросу");
  await page.locator("#avatar summary").click();
  await expect(page.locator("#avatar .price")).toHaveText("30 000 ₽");
  const link = await page.locator('#avatar a[href*="wa.me"]').getAttribute("href");
  expect(new URL(link).searchParams.get("text")).toContain("Создание ИИ-аватара");
  await expect(page.locator("#avatar [data-book-service]")).toHaveCount(0);
  await checkWidth(page);
  await page.screenshot({ path: path.join(artifacts, "mobile-full.png"), fullPage: true });
});
test("Заявка на Reels открывает чат только после заполнения анкеты", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    window.openedChats = [];
    window.open = (url) => window.openedChats.push(url);
  });
  await page.goto("/");
  await page.locator('[aria-controls="verticals"]').click();
  await page.locator('#verticals a[href="#reels-full"]').click();
  await expect(page.locator("#reels-full .price")).toHaveText("от 5 000 ₽ за ролик");
  await expect(page.locator("#reels-full a[href^='https:']")).toHaveCount(0);
  const form = page.locator(".reels-form");
  const send = form.locator('[value="whatsapp"]');
  const niche = form.locator('[name="niche"]');
  const profile = form.locator('[name="profile"]');
  const request = form.locator('[name="request"]');
  const chats = () => page.evaluate(() => window.openedChats);
  await niche.fill("   ");
  await send.click();
  await expect(niche).toBeFocused();
  await niche.fill("Дизайн & декор");
  for (const invalid of ["", "только текст", "javascript:alert(1)", "https://t.me/"]) {
    await profile.fill(invalid);
    await send.click();
    await expect(profile).toHaveAttribute("aria-invalid", "true");
  }
  await profile.fill("t.me/example?start=a&b=2");
  await send.click();
  await expect(request).toBeFocused();
  expect(await chats()).toEqual([]);
  await request.fill("5 роликов + съёмка #1");
  await page.locator('#formats [href="#edit"]').click();
  await expect(form).toHaveCount(0);
  await page.locator('#formats [href="#production"]').click();
  await expect(request).toHaveValue("5 роликов + съёмка #1");
  await send.click();
  await form.locator('[value="telegram"]').click();
  const urls = (await chats()).map((href) => new URL(href));
  expect(urls.map((u) => u.origin + u.pathname)).toEqual(["https://wa.me/79887727222", "https://t.me/+79887727222"]);
  for (const url of urls) {
    expect(url.searchParams.get("text")).toBe(
      "Здравствуйте! Меня интересуют Reels под ключ.\nНиша — Дизайн & декор\nСтраница — https://t.me/example?start=a&b=2\nЗапрос — 5 роликов + съёмка #1",
    );
  }
  await checkWidth(page);
});
test("После просмотра кейсов сохраняется выбранная длительность подкаста", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/#turnkey");
  await expect(page.locator("#turnkey .price")).toHaveText("21 000 ₽");
  await expect(page.locator("#two-cameras .price span")).toHaveText(["1 час — 6 000 ₽", "2 часа — 10 500 ₽"]);
  await page.locator('[data-length="120"]').click();
  await expect(page.locator("#packages .price")).toHaveText(["26 000 ₽","35 000 ₽","12 000 ₽"]);
  await page.locator(".watch-link").click();
  await page.locator('#episodes a[href="#podcasts"]').click();
  await expect(page.locator("#turnkey [data-book-service]")).toHaveAttribute("data-book-option","1");
  await page.locator("#turnkey [data-book-service]").click();
  await expect(page.locator('[data-action="option"][aria-pressed="true"]')).toContainText("26 000");
  await checkWidth(page);
});
test("Цена, длительность и фон переносятся в заявку вместе с комментарием", async ({ page }) => {
  await page.goto("/");
  await page.locator('nav [href="#pricing"]').click();
  await expect(page.locator(".firstprice")).toContainText("3 100");
  await expect(page.locator(".firstprice")).toContainText("2 300");
  await page.locator('[data-room="3"]').click();
  await page.locator("#pairNote button").click();
  await expect(page.locator('[data-role="background"]')).toHaveText("Кабинет");
  await page.locator("#back-to-choice").click();
  await page.locator("#rent summary").click();
  await page.locator("#rent select").selectOption("1");
  await page.locator("#rent [data-book-service]").click();
  await expect(page.locator('[data-action="option"][aria-pressed="true"]')).toContainText("5 400");
  await page.locator('[data-action="time"]').first().click();
  await page.locator("input[name=name]").fill("Тест");
  await page.locator("input[name=phone]").fill("+7 900 000 00 00");
  await page.locator("textarea[name=comment]").fill("Будем вдвоём");
  const sent = page.waitForRequest("**/api/book");
  await page.locator("[data-role=submit]").click();
  expect((await sent).postDataJSON()).toMatchObject({
    serviceId: "rent_base",
    option: 1,
    locationId: "studio",
    comment: "Пожелание к съёмке — Кабинет.\nБудем вдвоём",
  });
});
test("Запись без монтажа сохраняет серверный номер выбранной длительности", async ({page}) => {
  for (const [minutes, index, price] of [[60, 1, "7 500"], [120, 0, "12 000"]]) {
    await page.goto("/#podcasts");
    await page.locator(`[data-length="${minutes}"]`).click();
    await expect(page.locator("#raw .price")).toContainText(price);
    await page.locator("#raw [data-book-service]").click();
    await expect(page.locator("[data-action=option]").first()).toContainText("7 500");
    await expect(page.locator("[data-action=option][aria-pressed=true]")).toContainText(price);
    await page.locator("[data-action=time]").first().click();
    await page.locator("input[name=name]").fill("Тест");
    await page.locator("input[name=phone]").fill("+7 900 000 00 00");
    const sent = page.waitForRequest("**/api/book");
    await page.locator("[data-role=submit]").click();
    expect((await sent).postDataJSON()).toMatchObject({ serviceId: "podcast_shoot", option: index });
  }
});
test("Прямая ссылка, сохранение выбора и компактная форма Telegram", async ({ page }) => {
  await page.setViewportSize({ width: 834, height: 1194 });
  await page.goto("/#avatar");
  await expect(page.locator("#avatar")).toHaveAttribute("open", "");
  await checkWidth(page);
  await page.route("**/telegram-web-app.js", (r) => r.abort());
  await page.goto("/?from=tg&service=rent_base#booking");
  await expect(page.locator("header")).toBeHidden();
  await expect(page.locator("#studio")).toBeHidden();
  await expect(page.locator("#booking")).toBeVisible();
  await expect(page.locator('[data-action="service"][aria-pressed=true]')).toHaveAttribute(
    "data-value",
    "rent_base",
  );
  await checkWidth(page);
});
test("Отсутствуют нарушения, обнаруживаемые axe на главной", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#turnkey [data-book-service]")).toBeVisible();
  const report = await new AxeBuilder({ page }).analyze();
  expect(report.violations).toEqual([]);
});

test("Путь к дате записи и возврат к выбору тарифа", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await expect(page.locator(".lead-bundle")).toBeInViewport();
  await expect(page.locator("#lead-price")).toBeInViewport();
  await page.locator('.lead-actions .btn').click();
  await expect(page).toHaveURL(/#series$/);
  await expect(page.locator("#series [data-book-service]")).toBeInViewport();
  expect((await page.locator("#series").boundingBox()).y).toBeLessThan((await page.locator("#turnkey").boundingBox()).y);
  await expect(page.locator("#series .price")).toHaveText("28 000 ₽");
  await page.locator('[data-length="120"]').click();
  await page.locator("#series [data-book-service]").click();
  await expect(page.locator('[data-action="service"][aria-pressed="true"]')).toContainText("10 Reels");
  await expect(page.locator("#step-date")).toBeInViewport();
  await expect(page.locator('[data-action="option"][aria-pressed="true"]')).toContainText("35 000");
  await expect(page.locator('[data-action="service"]:visible')).toHaveCount(1);
  await page.locator("#change-service").click();
  await expect(page.locator('[data-action="service"]:visible')).toHaveCount(5);
  await page.locator("#back-to-choice").click();
  await expect(page.locator("#series .price")).toHaveText("35 000 ₽");
  await page.locator("#series summary").click();
  await page.locator('#series [href="#pack"]').click();
  await expect(page.locator("#pack")).toBeInViewport();
  await expect(page.locator("#pack h3")).toContainText("В «Базу» и PRO уже входят");
  await expect(page.locator("#pack li")).toHaveText(["Подготовка вопросов","Тизер выпуска","Обложка для YouTube","Описание и таймкоды","Аудиоверсия"]);
  await expect(page.locator("#pack")).not.toContainText("₽");
  await expect(page.locator("#pack button, #raw [href='#pack']")).toHaveCount(0);
  await expect(page.locator("#turnkey [href='#pack']")).toHaveCount(1);
  await expect(page.locator("#series .price")).toHaveText("35 000 ₽");
  await checkWidth(page);
  await page.goto("/#episode-services");
  await expect(page.locator("#episode-services .overview")).toContainText("Для отдельного заказа");
  await expect(page.locator("#episode-services dd")).toHaveText(["5 000 ₽","2 500 ₽","1 000 ₽","1 000 ₽","1 000 ₽"]);
  await expect(page.locator("#pack")).toBeHidden();
  await checkWidth(page);
});
test("Смета монтажа, повторная серия аватара и вопросы по направлению", async ({page}) => {
  await page.setViewportSize({width:360,height:800});
  await page.goto("/#edit");
  for (const [n,total] of [[1,"1 500"],[5,"5 000"],[10,"8 000"]]){
    await page.locator(".quote input").fill(String(n));
    await expect(page.locator(".quote-output strong")).toHaveText("от "+total+" ₽");
  }
  await page.locator(".quote select").selectOption({index:2});
  await expect(page.locator(".quote-output strong")).toHaveText("от 35 000 ₽");
  await expect(page.locator("#gear")).toBeHidden();
  await checkWidth(page);
  await page.locator("#toggle").click();
  await page.locator('nav a[href="#ai"]').click();
  await page.locator('a[href="#avatar-series"]').first().click();
  await page.locator('.quantities [aria-label="30 роликов"]').click();
  await expect(page.locator(".repeat-total")).toContainText("40 000 ₽");
  const url = new URL(await page.locator('#avatar-series a[href*="t.me"]').getAttribute("href"));
  expect(url.searchParams.get("text")).toContain("30 роликов за 40 000 ₽");
  await expect(page.locator("#faq details:visible")).toHaveCount(4);
  await checkWidth(page);
});
