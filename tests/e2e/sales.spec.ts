import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (r) =>
    ["localhost", "127.0.0.1"].includes(new URL(r.request().url()).hostname)
      ? r.continue()
      : r.abort(),
  );
});

test("showcase, five demos, mobile catalog and help", async ({ page }) => {
  await page.goto("/");
  for (const [name, slug] of [
    ["pernikahan", "enchanted-journey"],
    ["khitanan", "puspa-agung"],
    ["ulang-tahun", "pulau-melati"],
  ]) {
    await page.getByTestId("home-category-" + name).click();
    await expect(page.getByTestId("hero-cta-create")).toHaveAttribute(
      "href",
      "/preview/" + slug + "?event=" + name,
    );
    await expect(page.getByTestId("hero-cta-templates")).toHaveAttribute(
      "href",
      "/categories/" + name,
    );
  }
  await expect(
    page.getByTestId(/^demo-(essential|alive|story|beyond|infinity)$/),
  ).toHaveCount(5);
  await page.getByTestId("hero-cta-templates").click();
  await expect(page.getByTestId("catalog-grid")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByTestId("template-preview-pulau-melati").click();
  const frame = page.frameLocator("iframe").first();
  await expect(frame.getByTestId("inv-title")).toHaveText("Ulang Tahun Nara");
  await frame.getByTestId("inv-open-btn").click();
  await frame.getByRole("button", { name: "Lewati interaksi" }).click();
  await expect(frame.getByTestId("inv-section-schedule")).toContainText(
    "Taman Melati",
  );
  await page.goto("/help");
  await page.getByTestId("help-search").fill("QRIS");
  await page.getByText("Mengapa status QRIS masih tertunda?").click();
  await expect(page.getByText(/Jangan membayar dua kali/)).toBeVisible();
});

test("shared design carries event, trial and photo through registration and reload", async ({
  page, isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/categories/khitanan");
  await page.getByTestId("template-use-ivory-garden").click();
  await page.getByTestId("detail-preview-btn").click();
  await expect(page).toHaveURL(/event=khitanan/);
  const frame = page.frameLocator("iframe").first();
  await expect(frame.getByTestId("inv-title")).toHaveText("Khitanan Arka");
  await page.getByTestId("try-first").fill("Bima");
  await page.getByTestId("try-date").fill("2027-09-19");
  const png = await page.evaluate(
    () => document.createElement("canvas").toDataURL().split(",")[1],
  );
  await page
    .getByTestId("try-image")
    .setInputFiles({
      name: "foto.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await expect(frame.getByTestId("inv-cover").locator(".cs-background img")).toHaveAttribute(
    "src",
    /^data:image\/webp/,
  );
  await expect(frame.getByTestId("inv-title")).toHaveText("Khitanan Bima");
  if (isMobile) await page.getByRole("link", { name: "Kembali ke pratinjau" }).click();
  await frame.getByTestId("inv-open-btn").click();
  await expect(frame.getByTestId("inv-section-gift")).toHaveCount(0);
  await expect(frame.getByTestId("inv-section-opening")).not.toContainText(
    "pasangan",
  );
  await page.getByTestId("preview-use-btn").click();
  await page.getByTestId("auth-to-register").click();
  expect(page.url()).not.toContain("Bima");
  await page.getByTestId("auth-demo-customer").click();
  await expect(page.getByTestId("wizard-selected-template")).toContainText(
    "Khitanan",
  );
  await expect(page.getByTestId("wizard-name-b")).toHaveCount(0);
  await expect(page.getByTestId("wizard-date")).toHaveValue("2027-09-19");
  await page.getByTestId("wizard-next").click();
  await page.getByTestId("wizard-venue").fill("Taman Uji");
  await page.getByTestId("wizard-next").click();
  await expect(page.getByTestId("inv-title")).toHaveText("Khitanan Bima");
  await page.reload();
  await expect(page.getByTestId("inv-title")).toHaveText("Khitanan Bima");
  await page.getByTestId("wizard-next").click();
  await page.getByTestId("editor-publish-btn").waitFor();
  const data = await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem("ryneinvite_demo_store_v4")!);
    const inv = db.invitations.at(-1);
    return [
      inv.categoryId,
      inv.content.schedules[0].venueName,
      inv.content.cover.image.startsWith("data:image/webp"),
      inv.packageCode,
      localStorage.getItem("ryne:count:draft"),
      sessionStorage.getItem("ryne:trial"),
    ];
  });
  expect(data).toEqual([
    "cat-khitanan",
    "Taman Uji",
    true,
    "essential",
    "1",
    null,
  ]);
});

test("repeat customer coupon, pending result, retry and incomplete publication", async ({
  page,
}) => {
  const by = (id: string) => page.getByTestId(id);
  await page.goto("/preview/puspa-agung");
  await by("try-first").fill("Arya");
  await by("try-second").fill("Mira");
  await by("preview-use-btn").click();
  await by("auth-demo-customer").click();
  await expect(by("wizard-title")).toHaveValue("Arya & Mira");
  await by("wizard-save-draft").click();
  await by("editor-publish-btn").click();
  await by("checkout-coupon-input").fill("WEDDING10");
  await expect(by("checkout-code-message")).toContainText("pembelian pertama");
  await expect(by("checkout-create-order")).toBeDisabled();
  await by("checkout-coupon-input").fill("");
  await by("checkout-create-order").click();
  await by("payment-simulate-failed").waitFor();
  const id = new URL(page.url()).pathname.split("/").pop();
  await page.goto("/payment/success?order=" + id);
  await expect(by("payment-result-pending")).toBeVisible();
  await expect(by("result-publish-btn")).toHaveCount(0);
  await by("result-retry-btn").click();
  await by("payment-simulate-failed").click();
  await by("result-retry-btn").click();
  await by("payment-retry").click();
  await by("payment-simulate-paid").click();
  await by("result-publish-btn").click();
  await expect(
    page.getByRole("button", { name: "Publikasikan", exact: true }),
  ).toBeDisabled();
  await expect(page.getByText(/Lengkapi tanggal, lokasi/)).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("ryne:count:paid")),
  ).toBe("1");
});

test("pricing links open the chosen master, including offline artwork and 3D gestures", async ({
  page,
}) => {
  await page.goto("/pricing");
  for (const [code, slug] of [
    ["essential", "ivory-garden"],
    ["alive", "puspa-agung"],
    ["story", "enchanted-journey"],
    ["beyond", "the-secret-manor"],
    ["infinity", "pulau-melati"],
  ]) {
    await expect(page.getByTestId("demo-" + code)).toHaveAttribute(
      "href",
      new RegExp("/preview/" + slug + "[?]"),
    );
  }
  await page.getByTestId("demo-infinity").click();
  const frame = page.frameLocator("iframe").first();
  await expect(frame.getByTestId("invitation-runtime")).toHaveAttribute(
    "data-master",
    "infinity",
  );
  await frame.getByTestId("inv-open-btn").click();
  const character=frame.getByTestId("world-character");
  await expect(character).toBeVisible();
  const before=await character.getAttribute("style");
  await frame.getByLabel("ArrowUp").click();
  await expect(character).not.toHaveAttribute("style",before!);
  await expect(frame.getByTestId("garden-camera")).toBeVisible();
  await frame.getByText("Peta penuh",{exact:true}).click();
  await frame.getByTestId("visit-rsvp").click();
  await expect(frame.getByTestId("inv-rsvp-name")).toBeVisible();
});
