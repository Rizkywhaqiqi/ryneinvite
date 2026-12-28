import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

async function studio(page: Page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/login");
  await page.getByTestId("auth-demo-admin").click();
  await page.waitForURL("**/admin");
  await page.goto("/admin/templates");
  await page.getByText("Template Studio", { exact: true }).click();
  return page.locator("dialog.rc-studio");
}

test("Cinematic Studio | eligible masters, editable sections and package limits", async ({
  page,
}) => {
  const d = await studio(page);
  const open = page.getByRole("button", { name: "Buka Cinematic Studio" });
  const screen = d.frameLocator("iframe");
  for (const tier of ["essential", "alive", "story", "beyond"]) {
    await page.getByTestId("model-" + tier).click();
    await open.click();
    await expect(screen.locator('[data-shot="cover"]')).toBeVisible();
    await d.getByLabel("Bagian undangan").selectOption("schedule");
    await expect(screen.getByTestId("inv-section-schedule")).toHaveCount(1);
    await d.getByRole("button", { name: "Kamera", exact: true }).click();
    if (tier === "essential")
      await expect(d.getByText(/Fitur ini tersedia mulai Alive/)).toBeVisible();
    else await expect(d.getByLabel("Kamera aktif")).toBeVisible();
    await d.getByRole("button", { name: "Interaksi", exact: true }).click();
    if (tier !== "beyond")
      await expect(d.getByText(/Objek yang dapat ditekan/)).toBeVisible();
    await d.getByRole("button", { name: "Kembali ke Template Studio" }).click();
  }
  for (const tier of ["pixel", "infinity"]) {
    await page.getByTestId("model-" + tier).click();
    await expect(open).toHaveCount(0);
  }
});

test("Cinematic Studio | shared timeline, PNG replacement, media, ZIP and guest interaction", async ({
  page,
}) => {
  test.setTimeout(100000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const d = await studio(page);
  const screen = d.frameLocator("iframe");
  const click = (name: string) =>
    d.getByRole("button", { name, exact: true }).click();
  const control = (name: string) => d.getByLabel(name, { exact: true });
  await page.getByTestId("model-beyond").click();
  await page.getByText("Buka Cinematic Studio").click();
  await control("Bagian undangan").selectOption("schedule");
  await click("Tambah aset");
  await click("Duplikasi layer");
  await expect(d.locator(".rc-clip")).toHaveCount(2);
  await click("Urungkan perubahan");
  await expect(d.locator(".rc-clip")).toHaveCount(1);
  await click("Ulangi perubahan");
  await expect(d.locator(".rc-clip")).toHaveCount(2);
  await click("Gerakan");
  await click("Bergoyang");
  await click("Jeda timeline");
  await click("Kembali ke awal");
  await click("Keyframe");
  await expect(
    d.locator(".rc-row[data-active=true] .rc-clip button"),
  ).toHaveCount(4);
  await control("Geser X").press("End");
  await click("Aset");
  await control("Nama layer").fill("Ke konfirmasi");
  const buf = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 80;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#e0b843";
    ctx.fillRect(12, 12, 56, 56);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await control("Ganti gambar").setInputFiles({
    name: "ornamen.png",
    mimeType: "image/png",
    buffer: Buffer.from(buf, "base64"),
  });
  const host = screen.locator('[data-shot="schedule"]');
  const img = host.locator(".cs-anchor img");
  await expect(img).toHaveAttribute("src", /^data:image\/webp/);
  await expect(
    d.locator(".rc-row[data-active=true] .rc-clip button"),
  ).toHaveCount(4);
  await click("Masker & cahaya");
  await control("Masker gambar").selectOption("circle");
  await control("Cahaya").press("End");
  await expect(host.locator("[data-mask=circle] img")).toHaveCount(1);
  await expect(host.locator(".cs-light")).toHaveCSS("opacity", "0.6");
  await click("Transisi");
  await click("Tumpuk");
  await control("Pemicu transisi").selectOption("scroll");
  await expect(host).toHaveAttribute("data-transition", "stack");
  await click("Latar");
  await control("Jenis latar").selectOption("gradient");
  await control("Gerak latar").selectOption("push");
  await expect(host.locator(".cs-background")).toHaveCSS(
    "background-image",
    /linear-gradient/,
  );
  await click("Kamera");
  await control("Kamera aktif").check();
  await control("Zoom akhir").press("End");
  await click("Parallax");
  await control("Kedalaman layer").press("End");
  await click("Partikel");
  await control("Jenis partikel").selectOption("petal");
  await expect(host.locator(".cs-particle")).toHaveCount(8);
  await click("Gaya");
  await control("Huruf judul").selectOption("Lora");
  await click("Musik");
  await control("Ulangi lagu").uncheck();
  await control("Volume").press("ArrowRight");
  await click("Interaksi");
  await control("Saat objek ditekan").selectOption("rsvp");
  await control("Playhead bersama").press("End");
  await expect(host.locator(".cs-camera")).toHaveCSS(
    "transform",
    /matrix\(2\.2/,
  );
  await expect
    .poll(() =>
      host
        .locator(".cs-motion")
        .evaluateAll((els) =>
          els.map((el) => el.getAnimations()[0]?.currentTime),
        ),
    )
    .toEqual([8000, 8000]);
  await click("Mode tamu");
  await expect(host.locator(".cs-hotspot")).toHaveCount(1);
  await click("Edit");
  await click("Simpan draf");
  await expect(page.getByText("Draf tersimpan.")).toBeVisible();
  await page.reload();
  await page.getByText("Template Studio", { exact: true }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Ekspor ZIP", exact: true }).click();
  const zip = readFileSync((await (await downloading).path())!);
  await page.evaluate(() =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith("ryne:art:"))
      .forEach((k) => localStorage.removeItem(k)),
  );
  await page
    .getByLabel("Impor paket")
    .setInputFiles({
      name: "film.zip",
      mimeType: "application/zip",
      buffer: zip,
    });
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  await page.getByText("Validasi & tinjau").click();
  await page
    .getByRole("button", { name: "Terbitkan desain", exact: true })
    .click();
  await expect(page.getByText(/terbit di katalog demo/)).toBeVisible();
  const latest = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("ryneinvite_demo_store_v4")!)
        .templates[0],
  );
  expect(latest.manifest.cinema.audio).toEqual({
    loop: false,
    volume: 66,
    enabled: true,
  });
  expect(latest.manifest.cinema.heading).toBe("Lora");
  expect(
    latest.manifest.motionTracks.find((t: { asset: string }) => !!t.asset)
      .frames[1].x,
  ).toBe(100);
  await page.goto("/render/template/" + latest.slug);
  await page.getByTestId("inv-open-btn").click();
  await expect(page.locator("dialog.rc-studio")).toHaveCount(0);
  await page.getByTestId("visit-schedule").click();
  const link = page.getByRole("button", { name: "Ke konfirmasi", exact: true });
  await expect(link).toHaveCount(1);
  await expect(
    page.locator("[data-shot=schedule] .cs-anchor img"),
  ).toHaveAttribute("src", /^data:image\/webp/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() =>
      page
        .locator(".cs-motion")
        .evaluateAll((els) => els.flatMap((el) => el.getAnimations()).length),
    )
    .toBe(0);
  await link.focus();
  await link.press("Enter");
  await expect(page.locator("[data-cine-stop=rsvp]")).toBeFocused();
  await page.getByRole("button", { name: "Mode baca" }).click();
  await expect(page.getByTestId("inv-rsvp-name")).toBeVisible();
  await expect(page.getByTestId("inv-section-schedule")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("Cinematic Studio | imports sample and rejects untrusted extra settings", async ({
  page,
}) => {
  await studio(page);
  const m = JSON.parse(
    readFileSync("../docs/template-system/v6/Ivory-Editorial.json", "utf8"),
  );
  const upload = () =>
    page
      .getByLabel("Impor paket")
      .setInputFiles({
        name: "studio.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(m)),
      });
  await upload();
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  m.cinema.sections.schedule.camera = true;
  await upload();
  await expect(page.getByText(/kamera, tirai, cahaya/)).toBeVisible();
});

test("Cinematic Studio | canvas drag, clip timing and a full 12-layer preview", async ({
  page,
}) => {
  const d = await studio(page);
  const screen = d.frameLocator("iframe");
  await page.getByTestId("model-alive").click();
  await page.getByText("Buka Cinematic Studio").click();
  const click = (name: string) =>
    d.getByRole("button", { name, exact: true }).click();
  await click("Tambah aset");
  const anchor = screen.locator(".cs-anchor").first();
  await expect(anchor).toBeVisible();
  const box = (await anchor.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 33, y + 29, { steps: 5 });
  await page.mouse.up();
  await expect
    .poll(async () =>
      Number(await d.getByLabel("Posisi X", { exact: true }).inputValue()),
    )
    .toBeGreaterThan(17);
  await expect
    .poll(async () =>
      Number(await d.getByLabel("Posisi Y", { exact: true }).inputValue()),
    )
    .toBeGreaterThan(20);
  const clip = d.locator(".rc-clip").first();
  const r = (await clip.boundingBox())!;
  await page.mouse.move(r.x + r.width * 0.25, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * 0.42, r.y + r.height / 2, { steps: 5 });
  await page.mouse.up();
  await click("Gerakan");
  await expect
    .poll(async () =>
      Number(await d.getByLabel("Jeda", { exact: true }).inputValue()),
    )
    .toBeGreaterThan(0);
  await click("Aset");
  for (let i = 1; i < 12; i++) await click("Tambah aset");
  await expect(
    d.getByRole("button", { name: "Tambah aset", exact: true }),
  ).toBeDisabled();
  await expect(screen.locator(".cs-anchor")).toHaveCount(12);
  await click("Kembali ke awal");
  await click("Putar timeline");
  await expect
    .poll(async () =>
      Number(await d.getByLabel("Playhead bersama").inputValue()),
    )
    .toBeGreaterThan(500);
  await click("Jeda timeline");
  const times = await screen
    .locator(".cs-motion")
    .evaluateAll((els) => els.map((el) => el.getAnimations()[0]?.currentTime));
  expect(new Set(times).size).toBe(1);
  expect(Number(times[0])).toBeGreaterThan(500);
  await click("768 px");
  await expect(d.locator("iframe")).toHaveCSS("width", "768px");
  await click("1200 px");
  await expect(d.locator("iframe")).toHaveCSS("width", "1200px");
  await click("360 px");
  await expect(d.locator("iframe")).toHaveCSS("width", "360px");
});
