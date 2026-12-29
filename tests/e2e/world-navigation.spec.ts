import { test, expect } from "@playwright/test";

test("Infinity: four directions, hold, collision, map tap and direct RSVP", async ({page}, info) => {
  await page.goto("/render/template/little-world");
  await page.getByTestId("inv-open-btn").click();
  const garden=page.getByTestId("garden");
  const avatar=garden.getByTestId("world-character");
  const map=garden.getByLabel("Peta taman",{exact:true});
  await expect(avatar).toBeVisible();
  const position=async()=>[
    Number(await avatar.getAttribute("data-x")),
    Number(await avatar.getAttribute("data-y")),
  ];
  for (const [key, axis, sign] of [["ArrowLeft",0,-1],["ArrowRight",0,1],["ArrowUp",1,-1],["ArrowDown",1,1]] as const) {
    const before=await position();
    if(info.project.name==="mobile") await garden.getByLabel(key,{exact:true}).tap();
    else await map.press(key);
    await expect.poll(async()=>((await position())[axis]-before[axis])*sign).toBeGreaterThan(.5);
  }
  // Holding right meets the shoreline; no jump through a wall or outside the map.
  await map.focus();
  await page.keyboard.down("ArrowRight");
  await expect.poll(async()=>(await position())[0]).toBeGreaterThan(54.5);
  await expect(avatar).toHaveAttribute("data-moving","false");
  await page.keyboard.up("ArrowRight");
  const stopped=await position();
  expect(stopped[0]).toBeGreaterThan(55.5);
  expect(stopped[0]).toBeLessThan(60);
  await garden.getByRole("button",{name:"Peta penuh"}).click();
  const ground=garden.getByTestId("garden-camera");
  const box=(await ground.boundingBox())!;
  // Water/pond is not a teleport target.
  await ground.click({position:{x:box.width*.82,y:box.height*.70}});
  await expect(avatar).toHaveAttribute("data-x",stopped[0].toFixed(3));
  await expect(avatar).toHaveAttribute("data-y",stopped[1].toFixed(3));
  // A nearby walkable point is reached along the route.
  await ground.click({position:{x:box.width*.45,y:box.height*.84}});
  await expect.poll(async()=>Math.hypot((await position())[0]-45,(await position())[1]-84),{timeout:5000}).toBeLessThan(1.5);
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(avatar).toHaveCSS("animation-name","none");
  await page.getByTestId("visit-rsvp").click();
  await expect(page.getByTestId("inv-rsvp-name")).toBeVisible();
  await page.getByRole("button",{name:"Tutup task"}).click();
  await page.getByText("Lewati interaksi",{exact:true}).click();
  await expect(page.getByTestId("inv-section-schedule")).toBeVisible();
  await expect(page.getByTestId("inv-rsvp-name")).toBeVisible();
});
