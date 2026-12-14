import { expect, test } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * B-001 requirement "offline operation": every app route loads and computes with the network off.
 * 1. Start the production server and visit once, so the service worker precaches the site.
 * 2. Kill the server AND switch the browser offline.
 * 3. Open the dashboard and all 21 app routes; APP-001 must render its canvas and recompute its results.
 */
const PORT = 3100;
const BASE = `http://localhost:${PORT}`;
const root = join(__dirname, "..");
const catalogue = JSON.parse(readFileSync(join(root, "src", "generated", "apps.json"), "utf8")) as {
  apps: { id: string; title: string; route: string; status: string }[];
};

let server: ChildProcess | null = null;

async function waitFor(ok: () => Promise<boolean>, ms: number, what: string) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await ok()) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${what}`);
}

const reachable = () =>
  fetch(BASE + "/").then(
    (r) => r.ok,
    () => false,
  );

/**
 * Stop the server at once. SIGTERM lets Next.js shut down gracefully, which on Linux keeps it answering while the
 * browser holds keep-alive connections; SIGKILL ends it immediately, as on Windows.
 */
async function stopServer() {
  const s = server;
  server = null;
  if (!s || s.exitCode !== null || s.signalCode !== null) return;
  const exited = new Promise((r) => s.once("exit", r));
  s.kill("SIGKILL");
  await exited;
}

test.afterAll(stopServer);

test("all apps work with the server stopped and the network off", async ({ browser }) => {
  server = spawn(process.execPath, [join(root, ".next", "standalone", "server.js")], {
    env: { ...process.env, PORT: String(PORT), HOSTNAME: "localhost" },
    stdio: "ignore",
  });
  await waitFor(reachable, 30_000, "the production server");

  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(BASE + "/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const cached = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).length))).reduce((a, b) => a + b, 0));
  expect(cached).toBeGreaterThan(50);

  // Go offline for real: no server, no network.
  await stopServer();
  await waitFor(async () => !(await reachable()), 15_000, "the server to stop");
  await context.setOffline(true);

  await page.goto(BASE + "/");
  await expect(page.getByTestId("app-tiles").locator("li")).toHaveCount(21);
  await expect(page.getByText("Offline", { exact: true })).toBeVisible();

  for (const app of catalogue.apps) {
    await page.goto(BASE + app.route);
    await expect(page.locator("h1")).toHaveText(app.title);
    await expect(page.getByTestId("evidence-badge").first()).toBeVisible();
    if (app.status === "planned") await expect(page.getByTestId("planned-app")).toBeVisible();
  }

  // APP-001 computes in the browser.
  await page.goto(BASE + "/apps/app-001-julia151");
  await expect(page.getByTestId("julia-canvas").locator("canvas")).toBeVisible();
  await expect(page.getByTestId("result-elements")).toContainText("151");
  await expect(page.getByTestId("ground-view").locator("ellipse")).toHaveCount(302);
  await page.getByTestId("ground-mode").getByRole("button", { name: "Off" }).click();
  await expect(page.getByTestId("ground-view")).toHaveCount(0);
  await page.getByTestId("ground-mode").getByRole("button", { name: "Inset" }).click();
  await expect(page.getByTestId("ground-view")).toBeVisible();
  // Object and field: in the plane by default; hovering adds the height slider.
  await expect(page.getByTestId("hover")).toHaveCount(0);
  await page.getByTestId("field-position").getByRole("button", { name: "Hovering above" }).click();
  await expect(page.getByTestId("hover")).toBeVisible();
  // Default height 1.8: clear of the field, no cross-section; at 0 the field cuts through the object.
  await expect(page.getByTestId("result-section")).toContainText("none");
  await page.getByTestId("hover").fill("0");
  await expect(page.getByTestId("result-section")).toContainText("discs");
  await expect(page.getByTestId("ground-section").locator("ellipse").first()).toBeVisible();
  // Point lamp: a shadow that depends on the height.
  await page.getByTestId("light").getByRole("button", { name: "Point lamp" }).click();
  await expect(page.getByTestId("result-lamp")).toContainText("×");
  await expect(page.getByTestId("ground-lamp-shadow").locator("polygon").first()).toBeAttached();
  await page.getByTestId("light").getByRole("button", { name: "Straight down (P_xy)" }).click();
  await page.getByTestId("field-position").getByRole("button", { name: "In the plane" }).click();
  await expect(page.getByTestId("hover")).toHaveCount(0);
  await expect(page.getByTestId("result-xw-shift")).toContainText("0.0000");
  await page.getByTestId("xw").fill("50");
  await expect(page.getByTestId("result-xw-shift")).not.toContainText("0.0000");
  await expect(page.getByTestId("result-server")).toContainText("offline");
  await page.getByRole("button", { name: "Wireframe" }).click();
  await page.getByRole("button", { name: "Shadow" }).click();
  await page.getByTestId("reset").click();
  await expect(page.getByTestId("result-xw-shift")).toContainText("0.0000");

  // Client-side navigation from the dashboard also works offline.
  await page.goto(BASE + "/");
  await page.getByTestId("tile-APP-001").click();
  await expect(page).toHaveURL(/app-001-julia151/);
  await expect(page.locator("h1")).toHaveText(catalogue.apps[0].title);

  await context.close();
});
