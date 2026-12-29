import {test,expect} from "@playwright/test";

test("old and new cinematic invitations are scroll-led without website navigation",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  for(const slug of ["aurora-camping","aurora-lakeside","enchanted-journey","the-secret-manor"]){
    await page.goto("/render/template/"+slug);
    await page.getByTestId("inv-open-btn").click();
    const world=page.getByTestId("lakeside");
    await expect(world).toBeVisible();
    await expect(world.locator("nav")).toHaveCount(0);
    await expect(world.getByRole("button",{name:"Buka menu adegan"})).toHaveCount(0);
    await world.getByRole("button",{name:"Jelajahi cerita"}).click();
    await expect(world.locator('[data-cine-stop="opening"]')).toBeInViewport();
    await world.getByRole("button",{name:"Baca langsung",exact:true}).click();
    await expect(world).toHaveAttribute("data-reading","true");
    await expect(page.getByTestId("inv-section-schedule")).toContainText("Resepsi");
    await expect(page.getByTestId("inv-rsvp-name")).toBeVisible();
    await world.getByRole("button",{name:"Kembali ke adegan",exact:true}).click();
    await expect(world).toHaveAttribute("data-reading","false");
  }
});

 test("Beyond reading toggle preserves the RSVP entered inside a scene popup",async({page})=>{
   await page.emulateMedia({reducedMotion:"reduce"});
   await page.goto("/render/template/the-secret-manor");
   await page.getByTestId("inv-open-btn").click();
   await page.getByRole("button",{name:"Konfirmasi hadir",exact:true}).click();
   const dialog=page.getByRole("dialog",{name:"Konfirmasi hadir"});
   await dialog.getByTestId("inv-rsvp-name").fill("Keluarga Uji");
   await dialog.getByRole("button",{name:"Tutup popup"}).click();
   await page.getByRole("button",{name:"Baca langsung",exact:true}).click();
   await expect(page.getByTestId("inv-rsvp-name")).toHaveValue("Keluarga Uji");
   await page.getByRole("button",{name:"Kembali ke adegan",exact:true}).click();
   await page.getByRole("button",{name:"Konfirmasi hadir",exact:true}).click();
   await expect(dialog.getByTestId("inv-rsvp-name")).toHaveValue("Keluarga Uji");
 });
