import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.route("**/*", (r) =>
    ["localhost", "127.0.0.1"].includes(new URL(r.request().url()).hostname)
      ? r.continue()
      : r.abort(),
  );
});
test("package, payment, upgrade and archive", async ({ page }) => {
  const by = (key: string) => page.getByTestId(key);
  await page.goto("/templates/puspa-agung");
  await by("detail-use-btn").click();
  await by("auth-demo-customer").click();
  await expect(by("wizard-package-chip-price")).toContainText("99.000");
  await by("wizard-title").fill("Acara Uji");
  await by("wizard-name-a").fill("Anita");
  for (let i = 0; i < 3; i++) await by("wizard-next").click();
  await by("editor-publish-btn").click();
  await expect(by("checkout-total")).toContainText("99.000");
  await expect(page.getByText("Biaya layanan")).toBeVisible();
  await by("checkout-create-order").click();
  await by("payment-simulate-paid").click();
  await by("result-publish-btn").click();
  await page
    .getByRole("navigation", { name: "Undangan", exact: true })
    .getByText("Ringkasan")
    .click();
  const download = page.waitForEvent("download", { timeout: 10000 });
  await page.getByText("Unduh Ryne Memories").click();
  expect((await download).suggestedFilename()).toContain(".zip");
  await page.getByText("Naik paket", { exact: true }).first().click();
  await expect(
    page.getByRole("dialog").getByRole("button", { name: /Story/ }),
  ).toContainText("60.000");
});
test("manual check-in rejects repeats and archive opens", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("auth-demo-customer").click();
  await page.getByTestId("total").waitFor();
  await page.goto("/app/invitations/inv-001");
  await page.getByText("Check-in tamu", { exact: true }).click();
  await page
    .getByPlaceholder("Cari nama tamu")
    .locator("..")
    .locator("div.max-h-48 button")
    .first()
    .click();
  await page.getByText("Terbitkan QR").click();
  await page.getByText("Catat kehadiran").click();
  await expect(
    page.getByRole("button", { name: "Sudah hadir" }),
  ).toBeDisabled();
});
test("admin changes reach catalog", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("auth-demo-admin").click();
  await page.waitForURL("**/admin");
  await page.goto("/admin/packages");
  await page.getByTestId("admin-package-edit-alive").click();
  await page.getByTestId("admin-package-launchPrice").fill("104000");
  await page.getByTestId("admin-package-save").click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.goto("/pricing");
  await expect(page.getByTestId("pricing-price-alive")).toContainText(
    "104.000",
  );
});
test("paid invitation pays only for extra passes", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("auth-demo-customer").click();
  await page.getByTestId("total").waitFor();
  await page.goto("/app/invitations/inv-001");
  await page.getByText("Tambah 100 QR").click();
  await page
    .getByText("100 QR tamu tambahan", { exact: false })
    .first()
    .click();
  await expect(page.getByTestId("checkout-total")).toContainText("15.000");
  await page.getByTestId("checkout-create-order").click();
  await page.getByTestId("payment-simulate-paid").click();
  await page.getByRole("link", { name: "Kelola undangan" }).click();
  await expect(page.getByText(/200 tersisa/)).toBeVisible();
  await expect(page.getByText(/150 hari tersisa/)).toBeVisible();
});

test("five public prices and master previews", async ({ page }) => {
  await page.goto("/pricing");
  const plans = [
    ["essential", "49.000", "69.000", "ivory-garden"],
    ["alive", "99.000", "129.000", "puspa-agung"],
    ["story", "149.000", "189.000", "enchanted-journey"],
    ["beyond", "199.000", "249.000", "the-secret-manor"],
    ["infinity", "249.000", "299.000", "pulau-melati"],
  ];
  for (const [key, price, normal] of plans) {
    await expect(page.getByTestId("pricing-price-" + key)).toContainText(price);
    await expect(
      page.getByTestId("pricing-card-" + key).locator("s"),
    ).toContainText(normal);
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  for (const [key, , , slug] of plans) {
    await page.goto("/render/template/" + slug);
    await expect(page.getByTestId("invitation-runtime")).toHaveAttribute(
      "data-master",
      key,
    );
    await page.getByTestId("inv-open-btn").click();
    if (key === "story") await page.getByTestId("inv-section-opening").scrollIntoViewIfNeeded();
    if (key === "beyond")
      await page.getByRole("button", { name: "Lihat tanggal dan jadwal" }).click();
    if (key === "infinity")
      await page.getByRole("button", { name: "Acara", exact: true }).click();
  }
});

test("Studio rejects scripts, publishes two variants and restores a previous version", async ({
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
  await studio
    .locator('input[accept=".json"]')
    .setInputFiles("../docs/template-system/starter.json");
  await expect(studio.getByLabel("Nama desain")).toHaveValue("Senja di taman");
  await studio.getByLabel("Nama desain").fill("<script>test</script>");
  await studio.getByText("Validasi & tinjau").click();
  await expect(studio.getByText("Terbitkan desain")).toBeDisabled();
  for (const name of ["Rumah Pagi", "Rumah Senja"]) {
    await studio.getByLabel("Nama desain").fill(name);
    await studio.getByText("Validasi & tinjau").click();
    await studio.getByText("Terbitkan desain").click();
    await expect(
      studio.getByText(new RegExp(name + " .*Terbit")),
    ).toBeVisible();
    if (name === "Rumah Pagi") await studio.getByText("Duplikasi").click();
  }
  await studio.getByText("Muat versi").last().click();
  await studio.getByText("Validasi & tinjau").click();
  await studio.getByText("Terbitkan versi baru").click();
  await expect(studio.getByText(/Rumah Pagi .*Arsip/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: "Rumah Senja" })).toBeVisible();
});

test("Essential with coupon and referral cannot use scanner before or after payment", async ({
  page,
}) => {
  await page.goto("/templates/ivory-garden?event=khitanan");
  await page.getByTestId("detail-use-btn").click();
  await page.getByTestId("auth-email-input").fill("pembeli.baru@example.com");
  await page.getByTestId("auth-request-otp-btn").click();
  await page.getByTestId("auth-otp-input").fill("123456");
  await page.getByTestId("auth-verify-otp-btn").click();
  await page.getByTestId("wizard-title").fill("Khitanan Fajar");
  await page.getByTestId("wizard-name-a").fill("Fajar");
  await page.getByTestId("wizard-save-draft").click();
  await page.getByTestId("editor-publish-btn").waitFor();
  const id = new URL(page.url()).pathname.split("/")[3];
  await page.goto("/app/invitations/" + id);
  await expect(page.getByText("Pindai QR tamu")).toHaveCount(0);
  await page.getByRole("link", { name: "Lanjut bayar", exact: true }).click();
  await expect(page.getByTestId("checkout-total")).toContainText("49.000");
  await page.getByTestId("checkout-coupon-input").fill("WEDDING10");
  await page.getByTestId("checkout-referral-input").fill("RYNE-SITI");
  await expect(page.getByTestId("checkout-total")).toContainText("44.100");
  await expect(page.getByText("Kode referral diterima.")).toBeVisible();
  await page.getByTestId("checkout-create-order").click();
  await page.getByTestId("payment-simulate-paid").click();
  await expect(page.getByTestId("result-publish-btn")).toBeVisible();
  const snapshot = await page.evaluate((id) => {
    const db = JSON.parse(localStorage.getItem("ryneinvite_demo_store_v4")!);
    return [
      db.referrals.at(-1).commissionAmount,
      db.invitations.find((i: { id: string }) => i.id === id).expiresAt,
    ];
  }, id);
  expect(snapshot).toEqual([2205, null]);
  await page.goto("/app/invitations/" + id + "?scan=1");
  await expect(page.getByText(/Naik ke Story/)).toBeVisible();
  await expect(page.getByText("Pindai QR tamu")).toHaveCount(0);
  await expect(page.getByText("Unduh Ryne Memories")).toBeVisible();
});

test("Profit Guard rejects loss and ended launch returns regular prices", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByTestId("auth-demo-admin").click();
  await page.waitForURL("**/admin");
  await page.goto("/admin/finance/profit-guard");
  await expect(page.getByTestId("pg-selling")).toHaveValue("99000");
  await expect(page.getByTestId("pg-regular")).toHaveValue("129000");
  await expect(page.getByTestId("pg-discount")).toHaveValue("9900");
  await page.goto("/admin/packages");
  await page.getByTestId("admin-package-edit-alive").click();
  const hpp = page.getByTestId("admin-package-hpp");
  await hpp.fill("78000");
  await page.getByTestId("admin-package-save").click();
  await expect(page.getByRole("dialog")).toContainText(
    "margin simulasi di bawah 50%",
  );
  await hpp.fill("34650");
  await page.getByLabel("Akhir promo").fill("2020-01-01T00:00");
  await page.getByTestId("admin-package-save").click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.goto("/pricing");
  await expect(page.getByTestId("pricing-price-alive")).toContainText(
    "129.000",
  );
});

test("a family uses one QR and two partial admissions", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("auth-demo-customer").click();
  await page.getByTestId("total").waitFor();
  await page.goto("/app/invitations/inv-001?scan=1");
  const first = page
    .getByPlaceholder("Cari nama tamu")
    .locator("..")
    .locator("div.max-h-48 button")
    .first();
  await first.click();
  await page.getByLabel(/Kapasitas orang/).fill("2");
  await page.getByText("Terbitkan QR").click();
  await page.getByText("Catat kehadiran").click();
  await page.reload();
  await first.click();
  await page.getByText("Catat kehadiran").click();
  await expect(
    page.getByRole("button", { name: "Sudah hadir" }),
  ).toBeDisabled();
  await expect(page.getByText(/99 tersisa/)).toBeVisible();
  await expect(page.getByText(/2 orang hadir/)).toBeVisible();
});

test("QR packages, invitation garden and bundled song", async ({ page }) => {
  await page.goto("/pricing");
  for (const [code, count] of Object.entries({
    essential: 0,
    alive: 0,
    story: 100,
    beyond: 300,
    infinity: 600,
  })) {
    await expect(page.getByTestId("pricing-card-" + code)).toContainText(
      count ? count + " QR" : "Tanpa QR",
    );
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/render/template/astara");
  await page.getByTestId("inv-open-btn").click();
  await expect(page.getByTestId("invitation-runtime")).toHaveAttribute(
    "data-master",
    "infinity",
  );
  const garden = page.getByTestId("garden");
  await garden.getByText("Pendopo").click();
  await expect(page.getByTestId("inv-section-schedule")).toContainText(
    "Resepsi",
  );
  await page.getByRole("button",{name:"Tutup task"}).click();
  await garden.getByRole("button", { name: /Gerbang/ }).click();
  await expect(page.getByTestId("inv-section-schedule")).toContainText(
    "Pontianak",
  );
  await expect(page.locator("audio")).toHaveAttribute("src", "/taman.mp3");
  await page.getByRole("button",{name:"Tutup task"}).click();
  await page.getByText("Lewati interaksi").click();
  await expect(garden).toBeHidden();
  await expect(page.getByTestId("inv-section-schedule").first()).toBeVisible();
});

test("Alive keeps local MP3 after reload and Essential draft only has default music", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByTestId("auth-demo-customer").click();
  await page.getByTestId("total").waitFor();
  const music = page.locator('[data-testid$="section-music"]:visible').first();
  await page.goto("/app/invitations/inv-001/editor");
  await music.click();
  await page
    .locator('input[accept="audio/mpeg"]:visible')
    .first()
    .setInputFiles("../frontend/public/taman.mp3");
  await expect(
    page.getByText("Lagu disimpan di browser ini.").first(),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem("ryneinvite_demo_store_v4")!,
          )?.invitations.find((i: { id: string }) => i.id === "inv-001").content
            .music.url,
      ),
    )
    .toMatch(/^song:/);
  await page.reload();
  await music.click();
  await expect(page.locator("audio:visible").first()).toHaveAttribute(
    "src",
    /^blob:/,
  );
  await page.goto("/app/invitations/inv-002/editor");
  await music.click();
  await expect(page.locator('input[accept="audio/mpeg"]')).toHaveCount(0);
});
