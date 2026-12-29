import { test, expect, type Page } from "@playwright/test";
import { guestContent } from "../../frontend/src/features/invitation-runtime/sections";
import type { Invitation } from "../../frontend/src/types";
import { readFileSync } from "node:fs";

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (r) =>
    ["localhost", "127.0.0.1"].includes(new URL(r.request().url()).hostname)
      ? r.continue()
      : r.abort(),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function customer(page: Page) {
  await page.goto("/login");
  await page.getByTestId("auth-demo-customer").click();
  await page.getByTestId("total").waitFor();
}
async function snapshot(page: Page): Promise<Invitation> {
  return page.evaluate(() =>
    JSON.parse(
      localStorage.getItem("ryneinvite_demo_store_v4")!,
    ).invitations.find((i: Invitation) => i.id === "inv-001"),
  );
}

test("both game designs open real sections, preserve form state and allow skipping", async ({
  page,
}) => {
  const by = (name: string) => page.getByTestId(name);
  for (const slug of ["angkasa", "astara"]) {
    await page.goto("/render/template/" + slug);
    await by("inv-open-btn").click();
    if (slug === "angkasa") await page.getByLabel(/Bintang 2/).click();
    else
      await by("garden")
        .getByRole("button", { name: "Pos", exact: true })
        .click();
    await by("inv-rsvp-name").fill("Keluarga Nara");
    if(slug === "astara") await page.getByRole("button",{name:"Tutup task"}).click();
    await by("visit-guestbook").click();
    await by("inv-guestbook-message").fill("Sampai jumpa");
    if(slug === "astara") await page.getByRole("button",{name:"Tutup task"}).click();
    await by("visit-schedule").click();
    await expect(by("inv-section-schedule")).toContainText("Taman Melati");
    await expect(by("inv-rsvp-name")).toBeHidden();
    if(slug === "astara") await page.getByRole("button",{name:"Tutup task"}).click();
    await page.getByText("Lewati interaksi").click();
    await expect(by("inv-rsvp-name")).toHaveValue("Keluarga Nara");
    await expect(by("inv-guestbook-message")).toHaveValue("Sampai jumpa");
    await expect(by("inv-section-schedule")).toHaveCount(1);
    await page.getByRole("button", { name: "Kembali ke permainan" }).click();
    await by("visit-rsvp").click();
    await expect(by("inv-rsvp-name")).toHaveValue("Keluarga Nara");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("failed game download still shows schedule and forms", async ({
  page,
}) => {
  let blocked = false;
  await page.route(/\/(Game-[^/]+\.js|Game\.tsx)(\?.*)?$/, (r) => {
    blocked = true;
    return r.abort();
  });
  await page.goto("/render/template/astara");
  await page.getByTestId("inv-open-btn").click();
  await expect.poll(() => blocked).toBe(true);
  await expect(page.getByTestId("inv-section-schedule")).toBeVisible();
  await expect(page.getByTestId("inv-rsvp-submit")).toBeVisible();
});

test("switching a paid design saves edits, leaves live snapshot and preserves expiry", async ({
  page,
  isMobile,
}) => {
  await customer(page);
  const by = (name: string) => page.getByTestId(name);
  const editor = "/app/invitations/inv-001/editor";
  await page.goto(editor);
  const title = by("field-cover-title");
  await title.fill("Pesta Ayu dan Budi");
  if (isMobile) await by("editor-mode-design").click();
  await by(
    isMobile ? "editor-mobile-section-template" : "editor-section-template",
  ).click();
  await by("editor-template-pick-ivory-garden").click();
  await expect(by("editor-undo")).toBeDisabled();
  await expect(title).toHaveValue("Pesta Ayu dan Budi");
  const first = await snapshot(page);
  expect(first.content.theme.master).toBe("essential");
  expect(first.liveContent?.theme.master).toBe("alive");
  expect(first.content.cover.image).toBe(first.liveContent?.cover.image);
  expect(first.packageCode).toBe("alive");
  await title.fill("Judul baru tersimpan");
  await by("editor-back").click();
  await page.waitForURL("**/app/invitations/inv-001");
  await page.goto("/u/" + first.slug);
  await expect(by("inv-title")).toHaveText(first.liveContent!.cover.title);
  await page.goto("/app/invitations/inv-001/publish");
  page.once("dialog", (d) => d.accept());
  await page
    .getByRole("button", { name: "Terbitkan perubahan", exact: true })
    .click();
  await expect.poll(async () => (await snapshot(page)).revised).toBe(false);
  const published = await snapshot(page);
  expect(published.expiresAt).toBe(first.expiresAt);
  expect(published.terms).toEqual(first.terms);
  await page.goto("/u/" + first.slug);
  await expect(by("inv-title")).toHaveText("Judul baru tersimpan");
  await expect(by("invitation-runtime")).toHaveAttribute(
    "data-master",
    "essential",
  );
});

test("public view omits hidden data, guest access is per invitation and repeatable", async ({
  page,
}) => {
  await customer(page);
  await page.goto("/app/invitations/inv-001/editor");
  await page.getByTestId("field-cover-title").fill("Uji akses");
  await page.getByTestId("editor-back").click();
  await page.waitForURL("**/app/invitations/inv-001");
  const first = await snapshot(page);
  const c = first.liveContent!;
  c.hiddenSections = ["opening", "schedule", "contact", "gift"];
  const publicView = guestContent(c);
  expect(publicView.schedules).toEqual([]);
  expect(publicView.contact.phone).toBe("");
  expect(publicView.gift.accounts).toEqual([]);
  expect(publicView.opening.greeting).toBe("");
  expect(publicView.sectionsOrder).not.toContain("countdown");
  expect(c.schedules.length).toBeGreaterThan(0);
  const { token, name, other } = await page.evaluate(() => {
    const key = "ryneinvite_demo_store_v4";
    const db = JSON.parse(localStorage.getItem(key)!);
    const { token, name } = db.guests[0];
    const first = db.invitations.find((i: Invitation) => i.id === "inv-001");
    first.liveContent.hiddenSections = ["contact", "gift"];
    first.liveContent.schedules[0].timezone = "Asia/Jayapura";
    const other = db.invitations.find(
      (i: Invitation) => i.id !== "inv-001" && i.status === "published",
    );
    localStorage.setItem(key, JSON.stringify(db));
    localStorage.setItem("ryne:passes:inv-001", JSON.stringify({ [token]: 2 }));
    return { token, name, other: other.slug };
  });
  for (let n = 0; n < 2; n++) {
    await page.goto("/u/" + first.slug + "?g=" + token);
    await expect(page.getByTestId("inv-guest-name")).toHaveText(name);
    await page.getByTestId("guest-pass-open").click();
    await expect(page.getByAltText("QR kehadiran")).toBeVisible();
    await page.getByLabel("Tutup QR").click();
    await page.getByTestId("inv-open-btn").click();
    await expect(page.getByTestId("guest-pass-open")).toBeVisible();
    await expect(page.getByTestId("inv-section-contact")).toHaveCount(0);
    await expect(page.getByTestId("inv-section-gift")).toHaveCount(0);
    await expect(page.getByTestId("inv-section-schedule")).toContainText("WIT");
  }
  await page.goto("/u/" + other + "?g=" + token);
  await expect(page.getByTestId("inv-guest-name")).toHaveText("Tamu Undangan");
  await page.getByTestId("inv-open-btn").click();
  await expect(page.getByTestId("guest-pass-open")).toHaveCount(0);
});

test("Studio game sample, validation, missing destination fallback and publish", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByTestId("auth-demo-admin").click();
  await page.waitForURL("**/admin");
  await page.goto("/admin/templates");
  await page.getByText("Template Studio", { exact: true }).click();
  const studio = page
    .locator("details")
    .filter({ has: page.getByText("Template Studio", { exact: true }) });
  const file = studio.locator('input[accept=".json"]');
  const sample = "../docs/template-system/game.json";
  await file.setInputFiles(sample);
  await expect(studio.getByLabel("Nama dunia")).toHaveValue(
    "Perjalanan Bintang",
  );
  await studio.getByText("Validasi & tinjau").click();
  await expect(studio.getByTestId("inv-rsvp-name")).toBeVisible();
  const bad = { ...JSON.parse(readFileSync(sample, "utf8")), start: "private" };
  await file.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(bad)),
  });
  await expect(studio.getByText("Terbitkan desain")).toBeDisabled();
  await studio.getByLabel("Bagian awal").selectOption("gallery");
  await studio.getByText("Validasi & tinjau").click();
  await expect(studio.getByTestId("visit-schedule")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await studio.getByText("Terbitkan desain").click();
  await expect(studio.getByText(/Langit Desember .*Terbit/)).toBeVisible();
});

test("failed save keeps the editor open, then retries both title and content", async ({
  page,
}) => {
  await customer(page);
  await page.goto("/app/invitations/inv-001/editor");
  const by = (name: string) => page.getByTestId(name);
  await by("editor-title-input").fill("Acara keluarga");
  await by("field-cover-title").fill("Judul sementara");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "ryneinvite_demo_store_v4") {
        Storage.prototype.setItem = original;
        throw new DOMException("Storage full", "QuotaExceededError");
      }
      original.call(this, key, value);
    };
  });
  await by("editor-back").click();
  await expect(by("editor-save-status")).toContainText("Gagal menyimpan");
  await expect(by("field-cover-title")).toHaveValue("Judul sementara");
  await by("editor-back").click();
  await page.waitForURL("**/app/invitations/inv-001");
  const inv = await snapshot(page);
  expect(inv.title).toBe("Acara keluarga");
  expect(inv.content.cover.title).toBe("Judul sementara");
  expect(inv.liveContent?.cover.title).not.toBe(inv.content.cover.title);
});

test("one editor switches game to cinematic and back without losing the chosen package", async ({
  page,
  isMobile,
}) => {
  const by = (name: string) => page.getByTestId(name);
  await page.goto("/templates/pulau-melati");
  await by("detail-use-btn").click();
  await by("auth-demo-customer").click();
  await by("wizard-title").fill("Pernikahan Nara dan Bayu");
  await by("wizard-name-a").fill("Nara");
  await by("wizard-name-b").fill("Bayu");
  await by("wizard-save-draft").click();
  await expect(by("game-guide")).toContainText("taman");
  for (const [slug, master] of [
    ["puspa-agung", "alive"],
    ["the-secret-manor", "beyond"],
  ]) {
    if (isMobile) await by("editor-mode-design").click();
    await by(
      isMobile ? "editor-mobile-section-template" : "editor-section-template",
    ).click();
    await by("editor-template-pick-" + slug).click();
    await expect(by("field-cover-title")).toHaveValue(
      "Pernikahan Nara dan Bayu",
    );
    if (isMobile) await by("editor-mode-preview").click();
    await expect(by("invitation-runtime")).toHaveAttribute(
      "data-master",
      master,
    );
    await page.reload();
    await expect(by("field-cover-title")).toHaveValue(
      "Pernikahan Nara dan Bayu",
    );
    const item = await page.evaluate(() =>
      JSON.parse(
        localStorage.getItem("ryneinvite_demo_store_v4")!,
      ).invitations.at(-1),
    );
    expect(item.packageCode).toBe("infinity");
    expect(item.content.theme.master).toBe(master);
  }
});

test("tablet visitors can open the game menu and read all details without arrow keys", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/render/template/astara");
  await page.getByTestId("inv-open-btn").click();
  await page.getByTestId("visit-schedule").click();
  await expect(page.getByTestId("inv-section-schedule")).toContainText(
    "Taman Melati",
  );
  await page.getByRole("button",{name:"Tutup task"}).click();
  await page.getByText("Lewati interaksi").click();
  await expect(page.getByTestId("inv-section-rsvp")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
