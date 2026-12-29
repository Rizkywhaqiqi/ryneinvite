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
    await expect(preview.getByTestId("invitation-runtime")).toBeVisible();
    await s.getByText("Lihat sampul").click();
    await preview.getByTestId("inv-open-btn").click();
    if (i === 2) {
      await preview.getByTestId("inv-section-schedule").scrollIntoViewIfNeeded();
      await expect(preview.getByTestId("inv-section-schedule")).toContainText("Resepsi");
    }
    if (i === 3) await preview.getByLabel(/Bintang 2/).click();
    if (i === 4) {
      await preview.getByLabel("ArrowUp").click();
      await preview
        .getByTestId("garden")
        .getByText("Pos", { exact: true })
        .click();
      await preview.getByRole("button",{name:"Buka Pos",exact:true}).click();
    }
    if (i === 4) await preview.getByRole("button",{name:"Tutup task"}).click();
    if (i >= 3) await preview.getByText("Lewati interaksi").click();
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
  await s.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Pawiwahan-Agung.json");
  await expect(s.getByText(/Impor berhasil/)).toBeVisible();
  await s.getByLabel("Latar yang diedit").selectOption("schedule");
  await s
    .locator('input[accept^="image/"]')
    .setInputFiles("../frontend/public/covers/aurora.webp");
  await expect(s.locator("img[alt^=Aset]")).toHaveCount(1);
  await s.getByLabel("Nama desain").fill("Langit Sore");
  await s.getByRole("button",{name:"Simpan draf",exact:true}).click();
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
  await s.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Ivory-Editorial.json");
  await expect(s.getByText(/Impor berhasil/)).toBeVisible();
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
  await s.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Aurora-Lakeside.json");
  await expect(s.getByText(/Impor berhasil/)).toBeVisible();
  await expect(frame.getByTestId("lakeside")).toBeVisible();
  await expect(frame.getByLabel("Jeda film")).toHaveCount(0);
  await frame.locator('[data-cine-stop="opening"]').scrollIntoViewIfNeeded();
  await expect(frame.getByTestId("inv-section-opening")).toContainText("Ar-Rum");
  await frame.getByTestId("inv-rsvp-name").scrollIntoViewIfNeeded();
  await expect(frame.getByTestId("inv-rsvp-name")).toBeVisible();
  await s.getByLabel("Impor paket").setInputFiles("../docs/template-system/v4/Pixel-Adventure.json");
  await expect(s.getByText(/Impor berhasil/)).toBeVisible();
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
test("Beyond follows scroll, renders each section once and preserves RSVP",async({page})=>{
 await page.emulateMedia({reducedMotion:"no-preference"});
 await page.goto("/render/template/aurora-lakeside");
 await page.getByTestId("inv-open-btn").click();
 const world=page.getByTestId("lakeside");
 await expect(world).toHaveAttribute("data-experience","interactive-film");
 await expect(page.getByLabel("Jeda film")).toHaveCount(0);
 await expect(world).toHaveAttribute("data-active","intro");
 await page.evaluate(()=>window.scrollBy(0,innerHeight));
 await expect(world).not.toHaveAttribute("data-active","intro");
 await page.getByTestId("inv-section-schedule").scrollIntoViewIfNeeded();
 const schedule=page.getByTestId("inv-section-schedule");
 await expect(schedule).toBeInViewport();
 await expect(schedule).toContainText("Akad Nikah");
 await expect(schedule).toContainText("Resepsi");
 await expect(schedule).toHaveCount(1);
 for(const k of ["opening","couple","closing","rsvp","guestbook"])await expect(page.getByTestId("inv-section-"+k)).toHaveCount(1);
 await page.getByTestId("inv-rsvp-name").scrollIntoViewIfNeeded();
 await page.getByTestId("inv-rsvp-name").fill("Tamu Uji");
 await page.getByTestId("inv-section-schedule").scrollIntoViewIfNeeded();
 await page.getByTestId("inv-rsvp-name").scrollIntoViewIfNeeded();
 await expect(page.getByTestId("inv-rsvp-name")).toHaveValue("Tamu Uji");
 await page.getByRole("button",{name:"Baca langsung",exact:true}).click();
 await expect(world).toHaveAttribute("data-reading","true");
 await expect(schedule).toHaveCount(1);
 await expect(page.getByTestId("inv-rsvp-name")).toHaveValue("Tamu Uji");
});
test("v5 asset prompt, slot ratio and round-trip pack",async({page})=>{
 const s=await studio(page);
 await s.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Aurora-Lakeside.json");
  await expect(s.getByText(/Impor berhasil/)).toBeVisible();
 const pack=s.getByTestId("asset-pack-studio");
 await pack.getByText("Asset Pack & prompt AI").click();
 await pack.getByPlaceholder("Misal taman sakura").fill("Sakura");
 await pack.getByText("Buat prompt AI").click();
 await expect(pack.getByLabel("Prompt penggantian aset")).toHaveValue(/Sakura/);
 await expect(pack.getByLabel("Prompt penggantian aset")).toHaveValue(/1774/);
 const png=async(w:number,h:number)=>Buffer.from(await page.evaluate(({w,h})=>{const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d")!.fillRect(0,0,w,h);return c.toDataURL("image/png").split(",")[1]}, {w,h}),"base64");
 const input=pack.getByLabel("Ganti Dunia perkemahan");
 await input.setInputFiles({name:"wrong.png",mimeType:"image/png",buffer:await png(800,800)});
 await expect(s.getByText(/rasio harus/)).toBeVisible();
 await input.setInputFiles({name:"correct.png",mimeType:"image/png",buffer:await png(1024,512)});
 await expect(pack.getByRole("img",{name:"Dunia perkemahan"})).toHaveAttribute("src",/^data:image\/webp/);
 const downloaded=page.waitForEvent("download");
 await s.getByText("Ekspor ZIP",{exact:true}).click();
 const zip=await downloaded;
 await s.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Ivory-Editorial.json");
  await expect(s.getByText(/Impor berhasil/)).toBeVisible();
 await page.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith("ryne:art:"))localStorage.removeItem(k)});
 await s.getByLabel("Impor paket").setInputFiles({name:"restored.zip",mimeType:"application/zip",buffer:readFileSync((await zip.path())!)});
 await expect(s.getByText(/Impor berhasil/)).toBeVisible();
 await s.getByText("Validasi & tinjau").click();
 await expect(s.getByText("Terbitkan desain")).toBeEnabled();
});
