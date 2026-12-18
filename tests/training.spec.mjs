import { test, expect } from "@playwright/test";
import { setup } from "./pilot.mjs";
const base = process.env.TEST_ORIGIN || "http://127.0.0.1:3911";
for (const width of [390, 768, 1440]) {
  test("layout " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["", "/workspace", "/guide", "/phone", "/pharmacist"]) {
      await page.goto(base + path);
      await page.locator("body").waitFor();
      if (!path)
        await page.screenshot({
          path: "node_modules/.cache/home" + width + ".png",
        });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path,
      ).toBeTruthy();
    }
  });
}
test("fictional approval to keypad", async ({ page }) => {
  await page.goto(base + "/pharmacist");
  await page.getByText("Load sample A").click();
  const boxes = page.getByText("Verified against the original");
  await boxes.nth(0).click();
  await boxes.nth(1).click();
  await page.getByText("Approve for laptop demo").click();
  await expect(page.getByText("Approved and active")).toBeVisible();
  await page.goto(base + "/phone");
  for (const key of "2246813571")
    await page.getByRole("button", { name: key, exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Demo Alpha");
});
test("staff with test identity and real PostgreSQL functions", async ({
  page,
}) => {
  const { call, verify, db, branch } = await setup();
  try {
    await verify();
    let ticket = "";
    await page.route("**/api/workspace", async (route) => {
      const { area, op, payload } = route.request().postDataJSON();
      if (op === "watch") return route.fulfill({ status: 503, body: "" });
      const result = await call("staff", area, op, payload);
      if (op === "issue") ticket = result;
      await route.fulfill({
        body: JSON.stringify(result),
        contentType: "application/json",
      });
    });
    await page.goto(base + "/workspace");
    await page.getByLabel("Branch", { exact: true }).selectOption(branch);
    await page.getByText("Import CSV or enter one product").click();
    await page.getByLabel("CSV file").setInputFiles("public/training.csv");
    await page.getByLabel("Source", { exact: true }).fill("Fictional");
    await page.getByLabel("Version", { exact: true }).fill("1");
    await page.getByText("Import 2 rows").click();
    await page.getByText("Verify product").first().click();
    await expect(page.getByText(/· Verified/)).toBeVisible();
    await page.getByLabel("Fictional patient code").fill("TEST-0001");
    await page.getByLabel("Verified product").selectOption({ index: 1 });
    for (const field of ["quantity", "slot", "days", "food", "symbol"])
      await page.getByLabel(field, { exact: true }).selectOption({ index: 1 });
    await page.getByText("Save for review").click();
    await page.getByRole("checkbox").check();
    await page.getByText(/I checked every field/).click();
    await expect(page.getByText(/Labels, pairing/)).toBeVisible();
    await page.getByText(/Labels, pairing/).click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByText("New pairing QR").click();
    await expect(page.getByAltText("Single use pairing code")).toBeVisible();
    const patient = await page.context().newPage();
    await patient.route("**/api/workspace", async (route) => {
      const { area, op, payload } = route.request().postDataJSON();
      const result = await call("visitor", area, op, payload);
      await route.fulfill({
        body: JSON.stringify(result),
        contentType: "application/json",
      });
    });
    await patient.goto(base + "/guide#" + ticket);
    await patient.getByText("Pair with scanned code").click();
    await patient.getByText("Practise together").click();
    for (const response of ["circle", "1", "morning", "before food"]) {
      await patient
        .getByRole("button", { name: new RegExp(response + "$") })
        .click();
    }
    await expect(patient.getByText("Practice complete")).toBeVisible();
    await expect(page.getByText(/Check complete/)).toBeVisible({
      timeout: 10000,
    });
    await patient.context().setOffline(true);
    await expect(patient.getByText("Practice complete")).toBeHidden();
    await patient.context().setOffline(false);
    await expect(patient.getByText("Practise together")).toBeVisible({
      timeout: 10000,
    });
    await patient.close();
  } finally {
    await db.close();
  }
});
