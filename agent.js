require("dotenv").config();
const puppeteer = require("puppeteer");

async function run() {
  const browser = await puppeteer.launch({
    headless: false,
    executablePath:
      "./browsers/chrome/linux-145.0.7632.46/chrome-linux64/chrome",
  });
  const page = await browser.newPage();

  await page.goto("https://www.instagram.com/");

  await page.waitForSelector('input[name="username"]');

  await page.type('input[name="username"]', process.env.INSTAGRAM_USERNAME);
  await page.type('input[name="password"]', process.env.INSTAGRAM_PASSWORD);

  await page.click('button[type="submit"]');
  await page.waitForNavigation();

  const targetUsername = process.env.TARGET_USERNAME;
  await page.goto(`https://www.instagram.com/${targetUsername}/`);

  try {
    await page.waitForFunction(
      () => {
        const x = document.querySelectorAll("button");
        for (let i = 0; i < x.length; i++) {
          if (/follow/i.test(x[i].innerText)) return true;
        }
      },
      { timeout: 4000 },
    );

    await page.evaluate(() => {
      const x = document.querySelectorAll("button");
      for (let i = 0; i < x.length; i++) {
        if (/follow/i.test(x[i].innerText)) x[i].click();
      }
    });
  } catch (e) {}
}

run();
