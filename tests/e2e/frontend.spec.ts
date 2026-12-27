import { expect, test } from "@playwright/test";

test("demo customer can change a draft package, pay and publish", async ({page}) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const host = new URL(route.request().url()).hostname;
    return ["localhost","127.0.0.1"].includes(host) ? route.continue() : route.abort();
  });
  await page.goto("/templates");
  await expect(page.getByTestId("catalog-filters")).toBeVisible();
  await page.goto("/login");
  await page.getByTestId("auth-demo-customer").click();
  await expect(page.getByTestId("total")).toBeVisible();
  await page.goto("/app/invitations/new");
  await page.getByTestId("package-basic").click();
  await page.getByTestId("wizard-next").click();
  await expect(page.getByTestId("wizard-category-pernikahan")).toBeVisible();
  await page.goto("/app/invitations/inv-002");
  await page.getByText("Ganti paket", {exact:true}).first().click();
  await page.getByRole("dialog").getByRole("button", {name:/Premium/}).click();
  await page.getByText("Lanjut bayar").click();
  await expect(page.getByTestId("checkout-package-tier")).toHaveText("Premium");
  await page.getByTestId("checkout-create-order").click();
  await page.getByTestId("payment-simulate-paid").click();
  await page.getByTestId("result-publish-btn").click();
  page.once("dialog", d => d.accept());
  await page.getByRole("button",{name:"Publikasikan",exact:true}).click();
  await expect(page.getByTestId("copy-public-link")).toBeVisible();
  await page.goto("/u/aqiqah-arkaan");
  await expect(page.getByText("Aqiqah Arkaan").first()).toBeVisible();
  expect(errors).toEqual([]);
});
