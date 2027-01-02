// Сборка карточек для Telegram: node testing/render_population_cards.cjs.
// Нужен Playwright с Chromium только при изменении вёрстки или переводов.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const assets = path.resolve(__dirname, "../assets");
const maps = fs.readFileSync(path.join(assets, "population_maps.png"), "base64");
const translations = {
  ru: "Карта",
  en: "Map",
  es: "Mapa",
  uk: "Карта",
};

async function render() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1260, height: 471 } });
    for (const [locale, label] of Object.entries(translations)) {
      await page.setContent(`
        <!doctype html>
        <html lang="${locale}">
        <meta charset="utf-8">
        <style>
          body { margin: 0; background: white; color: #232323; font-family: "Segoe UI", Arial, sans-serif; }
          figure { margin: 0; height: 100vh; display: grid; grid-template-rows: auto 1fr; text-align: center; }
          img { display: block; width: 100%; }
          figcaption { display: grid; grid-template-columns: repeat(3, 1fr); align-items: center; font-size: 46px; font-weight: 600; line-height: 60px; }
        </style>
        <figure>
          <img src="data:image/png;base64,${maps}" alt="">
          <figcaption>
            <span>${label} I</span><span>${label} II</span><span>${label} III</span>
          </figcaption>
        </figure>
        </html>
      `);
      await page.locator("figure").screenshot({
        path: path.join(assets, `population_maps_${locale}.png`),
      });
    }
  } finally {
    await browser.close();
  }
}

render().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
