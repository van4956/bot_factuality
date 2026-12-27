// Сборка карточек для Telegram: node testing/render_population_cards.cjs.
// Нужен Playwright с Chromium только при изменении вёрстки или переводов.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const assets = path.resolve(__dirname, "../assets");
const maps = fs.readFileSync(path.join(assets, "population_maps.png"), "base64");
const translations = {
  ru: ["Карта", "Одна фигурка — один миллиард человек."],
  en: ["Map", "One figure represents one billion people."],
  es: ["Mapa", "Cada figura representa a mil millones de personas."],
  uk: ["Карта", "Одна фігурка — один мільярд людей."],
};

async function render() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1260, height: 600 } });
    for (const [locale, [label, legend]] of Object.entries(translations)) {
      await page.setContent(`
        <!doctype html>
        <html lang="${locale}">
        <meta charset="utf-8">
        <style>
          body { margin: 0; background: white; color: #232323; font-family: "Segoe UI", Arial, sans-serif; }
          figure { margin: 0; padding-bottom: 30px; text-align: center; }
          img { display: block; width: 100%; }
          .labels { display: grid; grid-template-columns: repeat(3, 1fr); font-size: 46px; font-weight: 600; line-height: 60px; }
          figcaption { margin-top: 20px; font-size: 40px; line-height: 54px; color: #383838; }
        </style>
        <figure>
          <img src="data:image/png;base64,${maps}" alt="">
          <div class="labels">
            <span>${label} 1</span><span>${label} 2</span><span>${label} 3</span>
          </div>
          <figcaption>${legend}</figcaption>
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
