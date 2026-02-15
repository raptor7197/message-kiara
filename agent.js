require("dotenv").config();
const puppeteer = require("puppeteer");

async function run() {
  const browser = await puppeteer.launch({
    headless: false,
    executablePath:
      "./browsers/chrome/linux-145.0.7632.46/chrome-linux64/chrome",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-blink-features=AutomationControlled",
    ],
  });

  const page = await browser.newPage();

  // Set viewport
  await page.setViewport({ width: 1366, height: 768 });

  // Set timeouts
  page.setDefaultTimeout(600000);
  page.setDefaultNavigationTimeout(600000);

  // Set user agent to avoid detection
  await page.setUserAgent(
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  );

  try {
    console.log("Navigating to Instagram...");
    await page.goto("https://www.instagram.com/accounts/login/", {
      waitUntil: "domcontentloaded",
    });

    // Wait a bit for page to fully load
    await page.waitForTimeout(3000);

    // Wait for login form - try multiple selectors
    console.log("Waiting for login form...");
    await page.waitForSelector('input[name="username"]', {
      visible: true,
      timeout: 30000,
    });

    console.log("Login form found!");

    // Enter username
    console.log("Entering username...");
    await page.click('input[name="username"]');
    await page.waitForTimeout(500);
    await page.keyboard.type(process.env.INSTAGRAM_USERNAME, { delay: 100 });

    // Enter password
    console.log("Entering password...");
    await page.click('input[name="password"]');
    await page.waitForTimeout(500);
    await page.keyboard.type(process.env.INSTAGRAM_PASSWORD, { delay: 100 });

    await page.waitForTimeout(1000);

    // Click login button
    console.log("Clicking login button...");
    await page.keyboard.press("Enter");

    // Wait for navigation after login
    console.log("Waiting for login to complete...");
    await page.waitForTimeout(5000);

    // Check current URL
    const currentUrl = page.url();
    console.log("Current URL:", currentUrl);

    // Handle various post-login popups
    console.log("Handling potential popups...");

    // Try to dismiss "Save Your Login Info" popup
    try {
      const notNowButtons = await page.$x(
        "//button[contains(text(), 'Not now') or contains(text(), 'Not Now')]",
      );
      if (notNowButtons.length > 0) {
        await notNowButtons[0].click();
        console.log("Dismissed 'Save Login Info' popup");
        await page.waitForTimeout(2000);
      }
    } catch (e) {
      console.log("No 'Save Login Info' popup");
    }

    // Try to dismiss "Turn on Notifications" popup
    try {
      const notNowButtons = await page.$x(
        "//button[contains(text(), 'Not now') or contains(text(), 'Not Now')]",
      );
      if (notNowButtons.length > 0) {
        await notNowButtons[0].click();
        console.log("Dismissed 'Notifications' popup");
        await page.waitForTimeout(2000);
      }
    } catch (e) {
      console.log("No 'Notifications' popup");
    }

    // Navigate to target profile
    const targetUsername = process.env.TARGET_USERNAME;
    console.log(`Navigating to profile: ${targetUsername}...`);
    await page.goto(`https://www.instagram.com/${targetUsername}/`, {
      waitUntil: "domcontentloaded",
    });

    // Wait for profile to load
    console.log("Waiting for profile to load...");
    await page.waitForTimeout(5000);

    // Take a screenshot for debugging
    await page.screenshot({ path: "profile-loaded.png", fullPage: false });
    console.log("Screenshot saved: profile-loaded.png");

    // Get all buttons and their text
    console.log("Finding all buttons on page...");
    const buttons = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      return btns.map((btn, idx) => ({
        index: idx,
        text: btn.innerText,
        className: btn.className,
      }));
    });
    console.log("Available buttons:", JSON.stringify(buttons, null, 2));

    // Try multiple approaches to find and click Follow button
    console.log("Attempting to find Follow button...");

    let followSuccess = false;

    // Method 1: XPath with exact text match
    try {
      console.log("Method 1: Looking for Follow button via XPath...");
      const followButtons = await page.$x(
        "//button[text()='Follow' or contains(text(), 'Follow')]",
      );

      if (followButtons.length > 0) {
        console.log(`Found ${followButtons.length} potential Follow button(s)`);

        // Click the first one
        await followButtons[0].click();
        console.log("✓ Clicked Follow button!");
        followSuccess = true;
        await page.waitForTimeout(3000);
      }
    } catch (e) {
      console.log("Method 1 failed:", e.message);
    }

    // Method 2: CSS selector approach
    if (!followSuccess) {
      try {
        console.log("Method 2: Looking for Follow button via CSS selector...");
        const followButton = await page.evaluate(() => {
          const buttons = document.querySelectorAll("button");
          for (let btn of buttons) {
            if (btn.innerText.trim() === "Follow") {
              btn.scrollIntoView({ behavior: "smooth", block: "center" });
              return true;
            }
          }
          return false;
        });

        if (followButton) {
          await page.waitForTimeout(1000);
          await page.evaluate(() => {
            const buttons = document.querySelectorAll("button");
            for (let btn of buttons) {
              if (btn.innerText.trim() === "Follow") {
                btn.click();
                return;
              }
            }
          });
          console.log("✓ Clicked Follow button via Method 2!");
          followSuccess = true;
          await page.waitForTimeout(3000);
        }
      } catch (e) {
        console.log("Method 2 failed:", e.message);
      }
    }

    // Method 3: Click by coordinates if we can find the button
    if (!followSuccess) {
      try {
        console.log("Method 3: Looking for Follow button coordinates...");
        const buttonCoords = await page.evaluate(() => {
          const buttons = document.querySelectorAll("button");
          for (let btn of buttons) {
            if (btn.innerText.trim() === "Follow") {
              const rect = btn.getBoundingClientRect();
              return {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
              };
            }
          }
          return null;
        });

        if (buttonCoords) {
          await page.mouse.click(buttonCoords.x, buttonCoords.y);
          console.log("✓ Clicked Follow button via Method 3!");
          followSuccess = true;
          await page.waitForTimeout(3000);
        }
      } catch (e) {
        console.log("Method 3 failed:", e.message);
      }
    }

    if (followSuccess) {
      // Verify the button changed
      const verification = await page.evaluate(() => {
        const buttons = document.querySelectorAll("button");
        for (let btn of buttons) {
          const text = btn.innerText.toLowerCase();
          if (text.includes("requested") || text.includes("following")) {
            return btn.innerText;
          }
        }
        return null;
      });

      if (verification) {
        console.log(`✓✓ SUCCESS! Button now shows: "${verification}"`);
      } else {
        console.log("Button clicked but couldn't verify status change");
      }
    } else {
      console.log("✗ Could not find or click Follow button");
      console.log("Possible reasons:");
      console.log("  - Already following this user");
      console.log("  - Follow request already pending");
      console.log("  - User has blocked you");
      console.log("  - Instagram changed their UI");
    }

    // Take final screenshot
    await page.screenshot({ path: "final-result.png", fullPage: false });
    console.log("Final screenshot saved: final-result.png");

    // Keep browser open for inspection
    console.log("Waiting 10 seconds before closing...");
    await page.waitForTimeout(10000);
  } catch (error) {
    console.error("Error occurred:", error.message);
    console.error("Stack trace:", error.stack);

    // Take error screenshot
    try {
      await page.screenshot({ path: "error-screenshot.png", fullPage: true });
      console.log("Error screenshot saved: error-screenshot.png");
    } catch (e) {
      console.log("Could not save screenshot");
    }

    throw error;
  } finally {
    console.log("Closing browser...");
    await browser.close();
  }
}

run().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
