// Takes one screenshot into scripts/.shots. Usage:
//   node scripts/shot.mjs <url-path> <name> [width] [height] [theme] [fullPage]
import { BASE, run, shot } from './lib/browser.mjs';

const [route = '/', name = 'shot', width = '1440', height = '1000', theme = 'light', full = '0'] = process.argv.slice(2);

await run(async ({ open }) => {
  const page = await open({ viewport: { width: Number(width), height: Number(height) }, colorScheme: theme });
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await shot(page, name, { fullPage: full === '1' });
});
