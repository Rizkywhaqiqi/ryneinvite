import { test, expect } from "@playwright/test";

const designs = [
  ["essential", "ivory-garden"],
  ["alive", "puspa-agung"],
  ["story", "aurora-campfire"],
  ["beyond", "aurora-afterglow"],
  ["infinity", "melati-little-world"],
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
  await page.goto("/render/template/aurora-afterglow");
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
