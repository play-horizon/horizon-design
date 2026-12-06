/**
 * Playwright configuration of the browser tests: each `<Name>.browser.ts`, beside its component,
 * opens the component's docs page in Chromium and measures what jsdom can't (boxes, radii,
 * positions, focus rings), and `src/routes/shell.browser.ts` measures the docs site's shell. They
 * run against the built docs site, served by `vite preview` (`pnpm test:browser` builds it first;
 * CI runs them after its build). `BROWSER_TEST_PORT` picks the port, so two checkouts can run them
 * side by side; `BROWSER_TEST_URL` runs them against a docs site already served instead
 * (`pnpm dev`, while a component is being written).
 * @module
 */
import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.BROWSER_TEST_PORT ?? 4180);
const served = process.env.BROWSER_TEST_URL;
const origin = served ?? `http://127.0.0.1:${port}`;

export default defineConfig({
	testDir: 'src',
	testMatch: '**/*.browser.ts',
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		...devices['Desktop Chrome'],
		baseURL: origin,
		viewport: { width: 1280, height: 900 }
	},
	webServer: served
		? undefined
		: {
				command: `vite preview --host 127.0.0.1 --port ${port} --strictPort`,
				url: origin,
				reuseExistingServer: false
			}
});
