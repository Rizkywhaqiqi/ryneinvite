import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Essential v6 edits, previews, exports and publishes decorative motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/login");
  await page.getByTestId("auth-demo-admin").click();
  await page.waitForURL("**/admin");
  await page.goto("/admin/templates");
  await page.getByText("Template Studio", { exact: true }).click();
  await page.getByLabel("Impor paket").setInputFiles("../docs/template-system/v5/Ivory-Editorial.json");
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  await page.getByRole("button",{name:"Aktifkan Motion Studio v6"}).click();
  const studio=page.getByTestId("motion-studio");
  await studio.getByRole("button",{name:"Tambah animasi"}).click();
  await studio.getByLabel("Bagian animasi").selectOption("schedule");
  await studio.getByLabel("Unggah ornamen").setInputFiles("../frontend/public/covers/aurora.webp");
  await expect(studio.getByAltText("Ornamen terpilih")).toBeVisible();
  await studio.getByRole("button",{name:"Bergoyang"}).click();
  await studio.getByRole("button",{name:"Keyframe 50%"}).click();
  await studio.getByRole("button",{name:"Putar",exact:true}).click();
  await expect(studio.getByRole("button",{name:"Jeda",exact:true})).toBeVisible();
  await studio.getByRole("button",{name:"Jeda",exact:true}).click();
  const frame=page.frameLocator('iframe[title="Pratinjau undangan"]');
  const layer=frame.locator('[data-motion-slot="schedule"]');
  await expect(layer).toHaveCount(1);
  await layer.scrollIntoViewIfNeeded();
  const asset=layer.locator("[data-motion-id]");
  await expect.poll(()=>asset.evaluate(el=>el.getAnimations().some(a=>a.playState==="running"))).toBe(true);
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect.poll(()=>asset.evaluate(el=>el.getAnimations().length)).toBe(0);
  await expect(frame.getByTestId("inv-section-schedule")).toContainText("Resepsi");
  const downloading=page.waitForEvent("download");
  await page.getByRole("button",{name:"Ekspor ZIP",exact:true}).click();
  const zip=readFileSync((await (await downloading).path())!);
  await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("ryne:art:")).forEach(k=>localStorage.removeItem(k)));
  await page.getByLabel("Impor paket").setInputFiles({name:"motion.zip",mimeType:"application/zip",buffer:zip});
  await expect(page.getByText(/Impor berhasil/)).toBeVisible();
  await expect(frame.locator('[data-motion-slot="schedule"] img')).toHaveAttribute("src",/^data:image\/webp/);
  await page.getByText("Validasi & tinjau").click();
  await page.getByRole("button",{name:"Terbitkan desain",exact:true}).click();
  await expect(page.getByText(/terbit di katalog demo/)).toBeVisible();
  const latest=await page.evaluate(()=>JSON.parse(localStorage.getItem("ryneinvite_demo_store_v4")!).templates[0]);
  expect(latest.manifest.schema).toBe(6);
  await page.goto("/render/template/"+latest.slug);
  await page.getByTestId("inv-open-btn").click();
  await expect(page.locator('[data-motion-slot="schedule"] img')).toHaveCount(1);
  await expect(page.getByTestId("inv-rsvp-name")).toBeVisible();
});
test("invalid v6 animation data is rejected", async ({page})=>{
  await page.goto("/login");
  await page.getByTestId("auth-demo-admin").click();
  await page.waitForURL("**/admin");
  await page.goto("/admin/templates");
  await page.getByText("Template Studio",{exact:true}).click();
  const m=JSON.parse(readFileSync("../docs/template-system/v6/Ivory-Motion.json","utf8"));
  for (const bad of [
    {...m,motionTracks:[{...m.motionTracks[0],duration:0}]},
    {...m,motionTracks:[{...m.motionTracks[0],asset:"https://example.org/x"}]},
    {...m,motionTracks:[{...m.motionTracks[0],frames:[m.motionTracks[0].frames[2],m.motionTracks[0].frames[0]]}]},
    {...m,motionTracks:[m.motionTracks[0],m.motionTracks[0]]},
  ]) {
    await page.getByLabel("Impor paket").setInputFiles({name:"bad.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(bad))});
    await expect(page.getByText(/Animasi tidak valid/)).toBeVisible();
  }
});
