import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (r) =>
    ["localhost", "127.0.0.1"].includes(new URL(r.request().url()).hostname)
      ? r.continue()
      : r.abort(),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/login");
});
async function studio(page: Page) {
  await page.getByTestId("auth-demo-admin").click();
  await page.waitForURL("**/admin");
  await page.goto("/admin/templates");
  await page.getByText("Template Studio", { exact: true }).click();
  return page
    .locator("details")
    .filter({ has: page.getByText("Template Studio", { exact: true }) });
}
const samples = [
  "Ivory-Editorial",
  "Pawiwahan-Agung",
  "Aurora-Camping",
  "Pixel-Adventure",
  "Little-World",
];
const sample = (i: number) =>
  "../docs/template-system/v4/" + samples[i] + ".json";

test("five v4 masters load, publish, and lead to the guest runtime", async ({
  page,
}) => {
  const s = await studio(page);
  const preview = page.frameLocator('iframe[title="Pratinjau undangan"]');
  for (let i = 0; i < samples.length; i++) {
    const m = JSON.parse(readFileSync(sample(i), "utf8"));
    await s.getByLabel("Impor paket").setInputFiles(sample(i));
    await expect(s.getByText(/Impor berhasil/)).toBeVisible();
    await expect(preview.getByTestId("invitation-runtime")).toHaveAttribute(
      "data-scene",
      m.scene,
    );
    await expect(preview.locator(".ry-letter")).toHaveCSS(
      "animation-name",
      "none",
    );
    await s.getByText("Lihat sampul").click();
    await preview.getByTestId("inv-open-btn").click();
    if (i === 2) {
      await preview.getByText("Adegan berikutnya").click();
      await expect(preview.getByTestId("aurora-story")).toContainText(
        "Resepsi",
      );
    }
    if (i === 3) await preview.getByLabel(/Bintang 2/).click();
    if (i === 4) {
      await preview.getByLabel("ArrowUp").click();
      await preview
        .getByTestId("garden")
        .getByText("Pos", { exact: true })
        .click();
    }
    if (i >= 2) await preview.getByText("Lewati interaksi").click();
    await expect(preview.getByTestId("inv-section-schedule")).toBeVisible();
    await expect(preview.getByTestId("inv-rsvp-name")).toBeVisible();
    await s.getByText("Validasi & tinjau").click();
    await s.getByText("Terbitkan desain").click();
    await expect(s.getByText(/terbit di katalog demo/)).toBeVisible();
  }
  const latest = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("ryneinvite_demo_store_v4")!)
        .templates[0],
  );
  await page.goto("/render/template/" + latest.slug);
  await page.getByTestId("inv-open-btn").click();
  await expect(page.getByTestId("garden")).toBeVisible();
});
test("ZIP carries custom images into empty storage, corrupt packages and tier mismatches fail closed", async ({
  page,
}) => {
  const s = await studio(page);
  await s.getByTestId("model-alive").click();
  await s.getByLabel("Latar yang diedit").selectOption("schedule");
  await s
    .locator('input[accept^="image/"]')
    .setInputFiles("../frontend/public/covers/aurora.webp");
  await expect(s.locator("img[alt^=Aset]")).toHaveCount(1);
  await s.getByLabel("Nama desain").fill("Langit Sore");
  await s.getByText("Simpan draf").click();
  await expect(s.getByText("Draf tersimpan.")).toBeVisible();
  await page.reload();
  await page.getByText("Template Studio", { exact: true }).click();
  await expect(s.getByLabel("Nama desain")).toHaveValue("Langit Sore");
  const pending = page.waitForEvent("download");
  await s.getByRole("button", { name: "Ekspor ZIP", exact: true }).click();
  const buf = readFileSync(await (await pending).path());
  await page.evaluate(() =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith("ryne:art:"))
      .forEach((k) => localStorage.removeItem(k)),
  );
  await s.getByTestId("model-essential").click();
  const receive = (buffer: Buffer) =>
    s.getByLabel("Impor paket").setInputFiles({
      name: "desain.zip",
      mimeType: "application/zip",
      buffer,
    });
  await receive(buf);
  await expect(s.getByText(/Impor berhasil/)).toBeVisible();
  await expect(s.getByLabel("Nama desain")).toHaveValue("Langit Sore");
  const frame = page
    .frameLocator("iframe")
    .locator('[data-surface="schedule"]>img');
  await expect(frame).toHaveAttribute("src", /^data:image\/webp/);
  await s.getByText("Validasi & tinjau").click();
  buf[150] ^= 1;
  await receive(buf);
  await expect(s.getByText(/ZIP tidak valid/)).toBeVisible();
  await expect(s.getByText("Terbitkan desain")).toBeDisabled();
  const m = JSON.parse(readFileSync(sample(0), "utf8"));
  for (const bad of [
    { ...m, scene: "little" },
    { ...m, script: "x" },
    { ...m, layers: { cover: { ...m.layers.cover, blur: 5 } } },
  ]) {
    await s.getByText("Validasi & tinjau").click();
    await s.getByLabel("Impor paket").setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(bad)),
    });
    await expect(s.getByText("Terbitkan desain")).toBeDisabled();
    await expect(s.getByLabel("Nama desain")).toHaveValue("Langit Sore");
  }
});
test("customer backgrounds use existing photos and survive saving", async ({
  page,
  isMobile,
}) => {
  await page.getByTestId("auth-demo-customer").click();
  await page.getByTestId("total").waitFor();
  await page.goto("/app/invitations/inv-001/editor");
  const section = page.getByTestId(
    isMobile ? "editor-mobile-section-schedule" : "editor-section-schedule",
  );
  await section.click();
  await page.getByText(/Latar bagian/).click();
  await page.getByLabel("Gunakan gambar").selectOption("0");
  await page
    .getByTestId(isMobile ? "editor-save-btn-mobile" : "editor-save-btn")
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem("ryneinvite_demo_store_v4")!,
          ).invitations.find((i: { id: string }) => i.id === "inv-001").content
            .backgrounds?.schedule?.source,
      ),
    )
    .toBe(0);
  await page.reload();
  await section.click();
  await page.getByText(/Latar bagian/).click();
  await expect(page.getByLabel("Gunakan gambar")).toHaveValue("0");
});

test("Beyond panorama supports manual viewing, same-tier Pixel and JSON validation", async ({
  page,
}) => {
  const s = await studio(page);
  const frame = page.frameLocator('iframe[title="Pratinjau undangan"]');
  await s.getByTestId("model-beyond").click();
  await expect(frame.getByTestId("lakeside")).toBeVisible();
  await expect(frame.getByLabel("Jeda film")).toHaveCount(0);
  await frame.getByLabel("Adegan berikutnya").click();
  await expect(frame.getByTestId("film-caption")).toContainText("Ar-Rum");
  await frame.getByRole("button", { name: "RSVP", exact: true }).click();
  await expect(frame.getByTestId("inv-rsvp-name")).toBeInViewport();
  await s.getByTestId("model-pixel").click();
  await expect(frame.getByTestId("game-world")).toBeVisible();
  const file = "../docs/template-system/v4/Aurora-Lakeside.json";
  const m = JSON.parse(readFileSync(file, "utf8"));
  await s.getByLabel("Impor paket").setInputFiles(file);
  await expect(frame.getByTestId("lakeside")).toBeVisible();
  await s.getByText("Validasi & tinjau").click();
  await expect(s.getByText("Terbitkan desain")).toBeEnabled();
  await s
    .getByLabel("Impor paket")
    .setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ ...m, master: "essential" })),
    });
  await expect(s.getByText("Terbitkan desain")).toBeDisabled();
});
test("Beyond plays, pauses and jumps directly to both events", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/render/template/aurora-lakeside");
  await page.getByTestId("inv-open-btn").click();
  await page.getByLabel("Jeda film").click();
  await expect(page.getByLabel("Lanjutkan film")).toBeVisible();
  const next = page.getByLabel("Adegan berikutnya");
  for (const text of ["Ar-Rum", "Anisa", "Dimas", "Akad Nikah", "Resepsi"]) {
    await next.click();
    await expect(page.getByTestId("film-caption")).toContainText(text);
  }
  await page.getByLabel("Lanjutkan film").click();
  await page
    .getByRole("button", { name: "Jadwal & lokasi", exact: true })
    .click();
  const schedule = page.getByTestId("inv-section-schedule");
  await expect(schedule).toBeInViewport();
  await expect(schedule).toContainText("Akad Nikah");
  await expect(schedule).toContainText("Resepsi");
});
