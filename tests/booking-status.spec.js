const { test, expect } = require("@playwright/test");
const receipt = "f".repeat(62);
const config = {
  botUsername: "luma_studiobot",
  locations: [{ id: "studio", name: "Luma" }],
  extras: [],
  services: [{id:"base", title:"Аренда", description:"Студия", options:[{label:"1 ч",minutes:60,price:2500}]}],
};
async function setup(page, linked) {
  const state = { telegram: linked, status: "tentative", when: "Пт, 15 января, 12:00–13:00" };
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1") return route.continue();
    if (!url.pathname.includes("luma-bot/api/")) return route.abort();
    const path = url.pathname.split("/").pop();
    if (path === "config") return route.fulfill({ json: config });
    if (path === "slots") return route.fulfill({ json:{dates:[{date:"2027-01-15",long:"Пт, 15 января",label:"Пт 15.01",times:["12:00"]}]} });
    if (path === "book") return route.fulfill({json:{ok:true,kind:"booking",receipt, telegram: linked}});
    if (path === "booking-status") {
      expect(route.request().postDataJSON()).toEqual({receipt});
      return route.fulfill({json:state});
    }
    return route.abort();
  });
  await page.goto("/?service=base#booking");
  await page.locator('[data-action="time"]').first().click();
  await page.locator('#booking-form input[name="name"]').fill("Тест");
  await page.locator('#booking-form input[name="phone"]').fill("+7 900 000 00 00");
  await page.locator('#booking-form [data-role="submit"]').click();
  await expect(page.locator(".success__title")).toContainText("Ждём подтверждения");
  return state;
}
test("Гость, Telegram, автообновление и перезагрузка с телефона", async ({page}) => {
  await page.setViewportSize({width:375,height:812});
  const state = await setup(page, false);
  await expect(page.locator('[data-role="subscribe-link"]')).toHaveAttribute("href","https://t.me/luma_studiobot?start=b_"+receipt);
  await page.locator("#booking-success").screenshot({path:".playwright-artifacts/booking-wait.png"});
  state.telegram = true;
  await page.reload();
  await expect(page.locator(".success__text").first()).toContainText("Ответ придёт и в Telegram");
  await expect(page.locator('[data-role="subscribe-link"]')).toBeHidden();
  state.status = "confirmed";
  await expect(page.locator(".success__title")).toHaveText("Бронь подтверждена!", {timeout:14000});
  await expect(page.locator("#booking-success")).toContainText("12:00–13:00");
  await page.locator("#booking-success").screenshot({path:".playwright-artifacts/booking-yes.png"});
  await page.locator("#booking-restart").click();
  await expect(page.locator("#booking-form")).toBeVisible();
  await expect(page.locator("#booking-success")).toBeHidden();
});
test("Связанный Telegram и отмена", async ({page}) => {
  const state = await setup(page, true);
  await expect(page.locator('[data-role="subscribe-link"]')).toBeHidden();
  state.status = "cancelled";
  await page.reload();
  await expect(page.locator(".success__title")).toHaveText("Бронь отменена");
});
