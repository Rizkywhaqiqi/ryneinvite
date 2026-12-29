import { test, expect } from "@playwright/test";

const designs = [
  ["essential", "ivory-garden"],
  ["alive", "puspa-agung"],
  ["story", "enchanted-journey"],
  ["beyond", "the-secret-manor"],
  ["infinity", "pulau-melati"],
] as const;

test("five launch designs open, respect package and keep schedule accessible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [tier, slug] of designs) {
    await page.goto("/render/template/" + slug);
    await expect(page.getByTestId("invitation-runtime")).toHaveAttribute("data-master", tier);
    await page.getByTestId("inv-open-btn").click();
    if (tier === "beyond") {
      await page.getByRole("button", { name: "Baca langsung", exact: true }).click();
    }
    if (tier === "infinity") {
      await page.getByRole("button", { name: "Lewati interaksi" }).click();
    }
    await expect(page.getByTestId("inv-section-schedule")).toContainText("Resepsi");
    await expect(page.getByTestId("inv-section-schedule")).toHaveCount(1);
    await expect(page.getByTestId("inv-rsvp-name")).toBeVisible();
  }
});

test("Beyond objects open one popup and restore focus", async ({page}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/render/template/the-secret-manor");
  await page.getByTestId("inv-open-btn").click();
  const clock = page.getByRole("button", { name: "Lihat tanggal dan jadwal", exact: true });
  await clock.click();
  const schedule = page.getByRole("dialog", { name: "Jadwal & lokasi" });
  await expect(schedule).toBeVisible();
  await expect(schedule).toContainText("Akad Nikah");
  await expect(page.getByTestId("inv-section-schedule")).toHaveCount(1);
  await schedule.getByRole("button", {name:"Tutup popup"}).click();
  await expect(schedule).not.toBeVisible();
  await expect(clock).toBeFocused();
  await page.getByRole("button", {name:"Konfirmasi hadir", exact:true}).first().click();
  const rsvp = page.getByRole("dialog", {name:"Konfirmasi hadir"});
  await expect(rsvp).toBeVisible();
  await expect(rsvp.getByTestId("inv-rsvp-name")).toBeVisible();
  await expect(rsvp.getByTestId("inv-rsvp-submit")).toHaveCSS("color", "rgb(17, 17, 17)");
});

test("the catalog and Studio offer the same five designs, with no broken art", async ({ page }) => {
  await page.goto("/templates");
  await expect(page.getByTestId(/^template-card-/)).toHaveCount(5);
  for (const [, slug] of designs) {
    const card = page.getByTestId("template-card-" + slug);
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.locator("img").evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await page.goto("/login");
  await page.getByTestId("auth-demo-admin").click();
  await page.waitForURL("**/admin");
  await page.goto("/admin/templates");
  await page.getByText("Template Studio", { exact: true }).click();
  await expect(page.getByTestId(/^flagship-/)).toHaveCount(5);
  await expect(page.getByTestId(/^model-/)).toHaveCount(0);
  await page.getByTestId("flagship-beyond").click();
  await page.getByText("Asset Pack & prompt AI").click();
  await page.getByPlaceholder("Misal taman sakura").fill("Batik pesisir");
  const kit = page.getByTestId("asset-recipes");
  await kit.getByLabel("Ganti gambar terpilih").setInputFiles("../frontend/public/covers/garden.webp");
  await expect(kit.getByRole("img")).toHaveAttribute("src", /^data:image\/webp/);
  await kit.getByRole("combobox").selectOption("clock");
  await expect(kit.getByLabel("Prompt satu gambar")).toHaveValue(/Batik pesisir.*clock/);
  await expect(kit.getByRole("img")).toHaveAttribute("src", "/covers/clock.webp");
  await kit.getByLabel("Ganti objek ini").setInputFiles("../frontend/public/covers/butterfly.webp");
  await expect(kit.getByRole("img")).toHaveAttribute("src", /^data:image\/webp/);
  await page.getByRole("button", {name:"Simpan draf",exact:true}).click();
  await expect(page.getByText("Draf tersimpan.")).toBeVisible();
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem("ryne:studio-shelf")!)[0].m);
  expect(draft.asset).toHaveLength(64);
  expect(draft.cinema.tracks.clock.link).toBe("schedule");
  expect(draft.motionTracks[0]).toMatchObject({slot:"opening",left:19,top:72});
  await page.getByTestId("flagship-infinity").click();
  await page.getByLabel("Mode permainan").selectOption("aurora-walk");
  const frame = page.frameLocator('iframe[title="Pratinjau undangan"]');
  await expect(frame.getByTestId("trail-camera").locator("img")).toHaveAttribute("src","/covers/village.webp");
  await page.getByLabel("Mode permainan").selectOption("little");
  await expect(frame.getByTestId("garden-camera")).toBeVisible();
});

test("signature motion remains optional and all three Beyond objects open real forms", async ({ page }) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/render/template/the-secret-manor");
  await expect(page.locator(".cs-particle")).toHaveCount(10);
  await page.getByTestId("inv-open-btn").click();
  await page.locator('[data-cine-stop="opening"]').evaluate(el => el.scrollIntoView({block:"start"}));
  for (const [id,title] of [["clock","Jadwal & lokasi"],["letter","Konfirmasi hadir"],["flower","Ucapan"]]) {
    const track = page.locator('[data-track="' + id + '"]');
    await expect(track.locator("img")).toHaveAttribute("src", "/covers/" + id + ".webp");
    await track.getByRole("button").click();
    const dialog = page.getByRole("dialog", {name:title,exact:true});
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", {name:"Tutup popup"}).click();
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(page.locator("[data-shot=opening] .cs-dust")).toBeHidden();
  await expect(page.locator(".cine-nav")).toHaveCount(0);
});
