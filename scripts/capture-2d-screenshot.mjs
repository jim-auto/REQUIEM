import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outputPath = path.join(rootDir, 'docs', '2d-screenshot.png');
const pageUrl = process.env.REQUIEM_CAPTURE_URL || 'http://localhost:8080/index-2d.html?capture=1';

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 2,
});

await page.goto(pageUrl, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__REQUIEM_2D_CAPTURE_READY__ === true, undefined, { timeout: 15000 });
await page.waitForTimeout(350);

await mkdir(path.dirname(outputPath), { recursive: true });
await page.locator('#app').screenshot({ path: outputPath, type: 'png' });
await browser.close();

console.log(`Saved ${outputPath}`);
