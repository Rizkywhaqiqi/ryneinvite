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
    await page.getByTestId("flagship-" + tier).click();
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
  for (const tier of ["infinity"]) {
    await page.getByTestId("flagship-" + tier).click();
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
  await page.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Aurora-Lakeside.json");
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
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
  await page.getByLabel("Impor paket").setInputFiles({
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
  await expect(page.locator(".cine-nav")).toHaveCount(0);
  await page.locator("[data-cine-stop=schedule]").scrollIntoViewIfNeeded();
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
  const popup = page.getByRole("dialog", { name: "Konfirmasi hadir" });
  await expect(popup).toBeInViewport();
  await expect(popup.getByRole("button", { name: "Tutup popup" })).toBeFocused();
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
    page.getByLabel("Impor paket").setInputFiles({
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
  await page.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Pawiwahan-Agung.json");
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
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

test("Cinematic Studio | keep the canvas in sync and recover an interrupted edit", async ({
  page,
}) => {
  const d = await studio(page);
  await page.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Aurora-Lakeside.json");
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  await page.getByText("Buka Cinematic Studio").click();
  const click = (name: string) =>
    d.getByRole("button", { name, exact: true }).click();
  const frame = d.frameLocator("iframe");
  const control = (name: string) => d.getByLabel(name, { exact: true });
  const section = control("Bagian undangan");
  await frame.getByTestId("inv-open-btn").click();
  await expect(frame.locator('[data-shot="cover"]')).toBeVisible();
  for (let i = 0; i < 3; i++) await click("Tambah aset");
  const positions = await frame
    .locator(".cs-anchor[data-edit=yes]")
    .evaluateAll((items) =>
      items.map((el) => (el as HTMLElement).style.cssText),
    );
  expect(new Set(positions).size).toBe(3);
  await control("Nama layer").fill("Daun sore");
  await section.selectOption("schedule");
  await click("Urungkan perubahan");
  await expect(section).toHaveValue("cover");
  await click("Ulangi perubahan");
  await expect(control("Nama layer")).toHaveValue("Daun sore");
  await control("Salin layer ke bagian lain").selectOption("opening");
  await expect(section).toHaveValue("opening");
  await click("Ke tengah");
  await expect(control("Posisi X")).toHaveValue("50");
  await control("Nilai Posisi X").fill("28");
  await control("Nilai Posisi X").press("Enter");
  await expect(control("Posisi X")).toHaveValue("28");
  await page.reload();
  await page.getByText("Template Studio", { exact: true }).click();
  await page.getByLabel("Pulihkan sesi").selectOption("0");
  await expect(section).toHaveValue("opening");
  await expect(control("Posisi X")).toHaveValue("28");
  await expect(control("Nama layer")).toHaveValue("Daun sore");
  await click("Simpan draf");
  await expect(d).toBeVisible();
  await expect(
    d.getByRole("status").filter({ hasText: "Draf tersimpan." }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("ryne:cinema-recovery-v1") ?? "[]")
            .length,
      ),
    )
    .toBe(0);
  await click("Mode tamu");
  await expect(d.locator(".rc-timeline")).toHaveCount(0);
  await click("Edit");
  await expect(d.locator(".rc-timeline")).toBeVisible();
});

test("Cinematic Studio | import a layer, resize on canvas, keyboard edits and export on quota failure", async ({
  page,
}) => {
  const d = await studio(page);
  await page.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Pawiwahan-Agung.json");
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  await page.getByText("Buka Cinematic Studio").click();
  const click = (name: string) =>
    d.getByRole("button", { name, exact: true }).click();
  const frame = d.frameLocator("iframe");
  const control = (name: string) => d.getByLabel(name, { exact: true });
  await control("Unggah layer baru").setInputFiles(
    "../frontend/public/covers/aurora.webp",
  );
  await expect(frame.locator(".cs-anchor img")).toHaveCount(1);
  const handle = frame.locator(".cs-handle");
  await expect(handle).toBeVisible();
  const box = (await handle.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 15, y, { steps: 5 });
  await page.mouse.up();
  await expect
    .poll(async () => Number(await control("Ukuran").inputValue()))
    .toBeGreaterThan(16);
  await click("Perbesar kanvas");
  await click("Kembalikan panel");
  await page.keyboard.press("Control+d");
  await expect(d.locator(".rc-clip")).toHaveCount(2);
  await page.keyboard.press("Control+z");
  await expect(d.locator(".rc-clip")).toHaveCount(1);
  await page.keyboard.press("Control+s");
  await expect(
    d.getByRole("status").filter({ hasText: "Draf tersimpan." }),
  ).toBeVisible();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.startsWith("ryne:cinema-recovery") || k === "ryne:studio-shelf")
        throw new DOMException("Full", "QuotaExceededError");
      return write.call(this, k, v);
    };
  });
  await click("Tambah aset");
  await expect(d.getByText(/Penyimpanan penuh atau diblokir/)).toBeVisible();
  await click("Simpan draf");
  await expect(
    d.getByText(/Penyimpanan browser penuh atau diblokir/),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await click("Ekspor ZIP");
  const file = await download;
  expect(readFileSync((await file.path())!).length).toBeGreaterThan(1000);
  await expect(d).toBeVisible();
});

test("Cinematic Studio | navigating a section by scroll leaves the same preview mounted", async ({
  page,
}) => {
  const d = await studio(page);
  await page.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Aurora-Lakeside.json");
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  await page.getByText("Buka Cinematic Studio").click();
  const section = d.getByLabel("Bagian undangan");
  await section.selectOption("opening");
  const frame = d.frameLocator("iframe");
  const opening = frame.locator('[data-shot="opening"]');
  await expect(opening).toBeInViewport();
  await opening.evaluate((el) =>
    el.setAttribute("data-preview-check", "same-document"),
  );
  const target = frame.locator('[data-shot="couple"]');
  await target.evaluate((el) => {
    const win = el.ownerDocument.defaultView!;
    win.dispatchEvent(new win.WheelEvent("wheel", { deltaY: 140 }));
    el.scrollIntoView({ behavior: "instant", block: "center" });
  });
  await expect(section).toHaveValue("couple");
  await expect(opening).toHaveAttribute("data-preview-check", "same-document");
  await d.getByRole("button", { name: "Tambah aset", exact: true }).click();
  await expect(target.locator(".cs-anchor[data-edit=yes]")).toHaveCount(1);
  await d.getByLabel("Salin layer ke bagian lain").selectOption("cover");
  await expect(section).toHaveValue("cover");
  await d.getByRole("button", { name: "Urungkan perubahan" }).click();
  await expect(section).toHaveValue("couple");
  await d.getByRole("button", { name: "Ulangi perubahan" }).click();
  await expect(section).toHaveValue("cover");
});

test("Cinematic Studio | independent inside and section artwork without a top bar", async ({page}) => {
  const d = await studio(page);
  await page.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Aurora-Lakeside.json");
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  await page.getByText("Buka Cinematic Studio").click();
  const frame = d.frameLocator("iframe");
  const select = (slot: string) => d.getByLabel("Bagian undangan").selectOption(slot);
  const image = (slot: string) => frame.locator('[data-shot="'+slot+'"] .cs-background img');
  const cover = await image("cover").getAttribute("src");
  await select("header");
  await expect(frame.locator(".cine-nav")).toHaveCount(0);
  await d.getByRole("button", {name:"Latar",exact:true}).click();
  for (const [slot,color] of [["header","red"],["schedule","blue"]]) {
    await select(slot);
    const data = await page.evaluate((color) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 128;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = color;
      ctx.fillRect(0,0,128,128);
      return canvas.toDataURL().split(",")[1];
    }, color);
    await d.getByLabel("Unggah latar").setInputFiles({
      name:slot+".png", mimeType:"image/png", buffer:Buffer.from(data,"base64")
    });
    await expect(image(slot)).toHaveAttribute("src",/^data:image\/webp/);
  }
  const inside = await image("header").getAttribute("src");
  expect(inside).not.toEqual(await image("schedule").getAttribute("src"));
  await d.getByRole("button",{name:"Pulihkan latar master"}).click();
  await expect(image("schedule")).toHaveCount(0);
  await expect(image("header")).toHaveAttribute("src",inside!);
  await select("cover");
  await expect(image("cover")).toHaveAttribute("src",cover!);
});

test("Lakeside v6 uses one scenery and no section card", async ({page}) => {
  const d = await studio(page);
  await page.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Aurora-Lakeside.json");
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  await page.getByText("Buka Cinematic Studio").click();
  const f = d.frameLocator("iframe");
  await d.getByLabel("Bagian undangan").selectOption("schedule");
  await d.getByRole("button",{name:"Latar",exact:true}).click();
  const host=f.locator("[data-shot=schedule]");
  await expect(host.locator(".cine-copy")).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
  await expect(host.locator(".cine-copy")).toHaveCSS("backdrop-filter","none");
  await expect(host).toHaveAttribute("data-shared-panorama","true");
  await d.getByLabel("Gerak latar").selectOption("push");
  await expect(host.locator(".cs-background img")).toHaveCount(0);
  await expect(host.locator(".cs-reveal")).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
  await d.getByLabel("Jenis latar").selectOption("solid");
  await expect(host).toHaveAttribute("data-local-background","true");
  await expect(host.locator(".cs-art")).not.toHaveCSS("background-color","rgba(0, 0, 0, 0)");
  await d.getByLabel("Jenis latar").selectOption("master");
  await expect(host).toHaveAttribute("data-shared-panorama","true");
  await expect(f.getByTestId("inv-section-schedule")).toHaveCount(1);
});

test("Cinematic Studio | both zoom directions and direct saving", async ({page}) => {
  const d = await studio(page);
  await page.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Aurora-Lakeside.json");
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  await page.getByText("Buka Cinematic Studio").click();
  const f = d.frameLocator("iframe");
  await d.getByLabel("Bagian undangan").selectOption("schedule");
  const host=f.locator("[data-shot=schedule]");
  const button = (name: string) => d.getByRole("button",{name,exact:true});
  const head = d.getByLabel("Playhead bersama");
  await button("Transisi").click();
  await button("Zoom in · kecil ke normal").click();
  await button("Jeda timeline").click();
  await button("Kembali ke awal").click();
  await expect(host).toHaveAttribute("data-transition","zoomIn");
  await expect(host.locator(".cs-reveal")).toHaveCSS("transform","matrix(0.72, 0, 0, 0.72, 0, 0)");
  await head.press("End");
  await expect(host.locator(".cs-reveal")).toHaveCSS("transform",/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  await button("Zoom in · mendekat").click();
  await button("Jeda timeline").click();
  await button("Kembali ke awal").click();
  await expect(host).toHaveAttribute("data-transition","zoomDeep");
  await expect(host.locator(".cs-art")).toHaveCSS("transform","matrix(1, 0, 0, 1, 0, 0)");
  await head.press("End");
  await expect(host.locator(".cs-art")).toHaveCSS("transform","matrix(1.35, 0, 0, 1.35, 0, 0)");
  await expect(host.locator(".cs-reveal")).toHaveCSS("transform","none");
  await expect(host.locator(".cs-background img")).toHaveCount(0);
  await expect(f.getByTestId("inv-section-schedule")).toHaveCount(1);
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(host.locator(".cs-art")).toHaveCSS("transform","none");
  await button("Simpan draf").click();
  await expect(d.getByText("Draf tersimpan.",{exact:true})).toBeVisible();
  await button("Kembali ke Template Studio").click();
  await page.getByText("Validasi & tinjau").click();
  await page.getByRole("button",{name:"Terbitkan desain",exact:true}).click();
  await expect(page.getByText(/terbit di katalog demo/)).toBeVisible();
});
