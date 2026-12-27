import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.route("**/*", (r) =>
    ["localhost", "127.0.0.1"].includes(new URL(r.request().url()).hostname)
      ? r.continue()
      : r.abort(),
  );
});
test("single template, add-on, payment, credit and archive", async ({
  page,
}) => {
  const by = (key: string) => page.getByTestId(key);
  await page.goto("/templates/botanical-elegance");
  await by("single-buy").click();
  await by("auth-demo-customer").click();
  await expect(by("wizard-package-chip-price")).toContainText("59.000");
  await by("wizard-title").fill("Acara Uji");
  await by("wizard-name-a").fill("Anita");
  for (let i = 0; i < 3; i++) await by("wizard-next").click();
  await by("editor-publish-btn").click();
  await expect(by("checkout-total")).toContainText("59.000");
  await page.getByText("Ryne Memories", { exact: false }).first().click();
  await expect(by("checkout-total")).toContainText("84.000");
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
  await expect(page.getByRole("dialog")).toContainText("90.000");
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
  await page
    .getByRole("combobox", { name: "Template", exact: true })
    .selectOption("tpl-botanical");
  await page.getByLabel("Harga satuan").fill("64000");
  await page.getByRole("button", { name: "Simpan harga" }).click();
  await page.goto("/templates/botanical-elegance");
  await expect(page.getByTestId("single-buy")).toContainText("64.000");
});
test("paid invitation pays only for extension", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("auth-demo-customer").click();
  await page.getByTestId("total").waitFor();
  await page.goto("/app/invitations/inv-001");
  await page.getByText("Tambah fitur atau perpanjang").click();
  await page.getByText("Perpanjang 6 bulan", { exact: false }).first().click();
  await expect(page.getByTestId("checkout-total")).toContainText("25.000");
  await page.getByTestId("checkout-create-order").click();
  await page.getByTestId("payment-simulate-paid").click();
  await page.getByRole("link", { name: "Kelola undangan" }).click();
  await expect(page.getByText(/3[23]\d hari tersisa/)).toBeVisible();
});
