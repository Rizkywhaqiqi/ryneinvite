import { test, expect, type Page } from "@playwright/test";
import type { Invitation } from "../../frontend/src/types";

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (r) =>
    ["localhost", "127.0.0.1"].includes(new URL(r.request().url()).hostname)
      ? r.continue()
      : r.abort(),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function essential(page: Page) {
  const by = (name: string) => page.getByTestId(name);
  await page.goto("/templates/ivory-garden");
  await by("detail-use-btn").click();
  await by("auth-demo-customer").click();
  await expect(by("wizard-package-chip-price")).toContainText("49.000");
  await by("wizard-title").fill("Pesta Nara dan Bayu");
  await by("wizard-name-a").fill("Nara");
  await by("wizard-name-b").fill("Bayu");
  await by("wizard-date").fill("2032-05-01");
  await by("wizard-next").click();
  await by("wizard-venue").fill("Pendopo Kenanga");
  await by("wizard-next").click();
  await by("wizard-next").click();
  await by("editor-publish-btn").waitFor();
  const editor = new URL(page.url()).pathname;
  await by("editor-publish-btn").click();
  await expect(by("checkout-total")).toContainText("49.000");
  await by("checkout-create-order").click();
  await by("payment-simulate-paid").click();
  await by("result-publish-btn").click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Publikasikan", exact: true }).click();
  await by("copy-public-link").waitFor();
  return editor;
}

async function designs(page: Page, mobile: boolean) {
  if (mobile) await page.getByTestId("editor-mode-design").click();
  await page
    .getByTestId(
      mobile ? "editor-mobile-section-template" : "editor-section-template",
    )
    .click();
}
const read = (page: Page) =>
  page.evaluate((): Invitation =>
    JSON.parse(
      localStorage.getItem("ryneinvite_demo_store_v4")!,
    ).invitations.at(-1),
  );

test("Essential stays locked through a pending upgrade and unlocks only the tier paid for", async ({
  page,
  isMobile,
}) => {
  const editor = await essential(page);
  const by = (name: string) => page.getByTestId(name);
  const initial = await read(page);
  await page.goto(editor);
  await designs(page, isMobile);
  for (const slug of ["puspa-agung", "enchanted-journey", "the-secret-manor", "pulau-melati"]) {
    await expect(by("editor-template-locked-" + slug)).toBeVisible();
    await expect(by("editor-template-pick-" + slug)).toHaveCount(0);
  }
  await by("editor-template-locked-pulau-melati").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /Infinity/ })).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /Alive|Story|Beyond/ }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await by("editor-template-locked-puspa-agung").click();
  await dialog.getByRole("button", { name: /Alive/ }).click();
  await by("payment-simulate-paid").waitFor();
  const payment = page.url();
  await page.goto(editor);
  await designs(page, isMobile);
  await expect(by("editor-template-locked-puspa-agung")).toBeVisible();
  expect((await read(page)).packageCode).toBe("essential");
  await page.goto(payment);
  await by("payment-simulate-paid").click();
  await expect.poll(async () => (await read(page)).packageCode).toBe("alive");
  await page.goto(editor);
  await designs(page, isMobile);
  await expect(by("editor-template-locked-enchanted-journey")).toBeVisible();
  await by("editor-template-pick-puspa-agung").click();
  await expect
    .poll(async () => (await read(page)).templateId)
    .toBe("ryne-puspa-agung");
  const next = await read(page);
  expect(next.expiresAt).toEqual(initial.expiresAt);
  expect(next.firstPublishedAt).toEqual(initial.firstPublishedAt);
  expect(next.content.theme.master).toBe("alive");
  await page.goto("/u/" + initial.slug);
  await expect(by("invitation-runtime")).toHaveAttribute(
    "data-master",
    "essential",
  );
});

test("old mismatched paid copies stay readable but cannot publish or use a premium design", async ({
  page,
}) => {
  const editor = await essential(page);
  const initial = await read(page);
  const by = (name: string) => page.getByTestId(name);
  // Recreate an older saved demo with a stale plan selection and no design snapshot.
  await page.evaluate(() => {
    const key = "ryneinvite_demo_store_v4";
    const db = JSON.parse(localStorage.getItem(key)!);
    const i = db.invitations.at(-1);
    delete i.designGrant;
    delete i.liveTemplateId;
    i.packageCode = "infinity";
    i.templateId = "ryne-astara";
    i.templateName = "Astara";
    i.content.theme.master = "infinity";
    i.liveContent.theme.master = "infinity";
    i.revised = true;
    localStorage.setItem(key, JSON.stringify(db));
  });
  await page.goto("/u/" + initial.slug);
  await expect(by("invitation-runtime")).toHaveAttribute(
    "data-master",
    "essential",
  );
  await by("inv-open-btn").click();
  await expect(by("garden")).toHaveCount(0);
  await expect(by("inv-section-schedule")).toContainText("Pendopo Kenanga");
  await page.goto(editor.replace(/editor$/, "publish"));
  await expect(
    page.getByRole("button", { name: "Terbitkan perubahan", exact: true }),
  ).toBeDisabled();
  await page.goto(editor);
  await expect(page.getByText(/Desain lama tidak sesuai/)).toBeVisible();
  await expect(by("editor-template-locked-pulau-melati")).toBeVisible();
  await by("editor-template-pick-ivory-garden").click();
  await expect(by("field-cover-title")).toHaveValue(
    initial.content.cover.title,
  );
  const repaired = await read(page);
  expect(repaired.packageCode).toBe("essential");
  expect(repaired.content.theme.master).toBe("essential");
  expect(repaired.expiresAt).toBe(initial.expiresAt);
  expect(repaired.slug).toBe(initial.slug);
  expect(repaired.content.schedules).toEqual(initial.content.schedules);
});

test("the Essential birthday example never renders the higher plan", async ({
  page,
}) => {
  await page.goto("/u/ultah-25-maya");
  await expect(page.getByTestId("invitation-runtime")).toHaveAttribute(
    "data-master",
    "essential",
  );
  await page.getByTestId("inv-open-btn").click();
  await expect(page.getByTestId("inv-section-schedule")).toContainText(
    "Cafe Kopi Kina",
  );
});
