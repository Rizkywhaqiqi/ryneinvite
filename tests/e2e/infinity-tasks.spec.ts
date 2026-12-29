import {test,expect} from "@playwright/test";

test("Infinity open world tasks remain in one modal and preserve RSVP and position",async({page})=>{
  await page.goto("/render/template/melati-little-world");
  await page.getByTestId("inv-open-btn").click();
  const world=page.getByTestId("game-world");
  await expect(world).toHaveAttribute("data-world-mode","open-world");
  const avatar=page.getByTestId("world-character");
  await expect(avatar).toBeVisible();
  await expect(page.getByTestId("inv-section-schedule")).toBeHidden();
  const rsvp=page.getByTestId("visit-rsvp");
  await page.getByTestId("garden").getByRole("button",{name:"Pos",exact:true}).click();
  await page.getByRole("button",{name:"Buka Pos",exact:true}).click();
  const x=await avatar.getAttribute("data-x");
  const dialog=page.getByRole("dialog",{name:"Konfirmasi hadir"});
  await expect(dialog).toBeVisible();
  await dialog.getByTestId("inv-rsvp-name").fill("Keluarga Uji");
  await dialog.getByRole("button",{name:"Tutup task"}).click();
  await expect(dialog).not.toBeVisible();
  await expect(avatar).toHaveAttribute("data-x",x!);
  await expect(page.getByTestId("task-progress")).toContainText(/^1\//);
  await page.getByTestId("visit-schedule").click();
  await expect(page.getByRole("dialog",{name:"Jadwal & lokasi"})).toContainText("Taman Melati");
  await page.getByRole("button",{name:"Tutup task"}).click();
  await rsvp.click();
  await expect(dialog.getByTestId("inv-rsvp-name")).toHaveValue("Keluarga Uji");
  await page.getByRole("button",{name:"Tutup task"}).click();
  await page.getByRole("button",{name:"Lewati interaksi"}).click();
  await expect(page.getByTestId("inv-rsvp-name")).toHaveValue("Keluarga Uji");
  await expect(page.getByTestId("inv-section-schedule")).toBeVisible();
  await page.getByRole("button",{name:"Kembali ke permainan"}).click();
  await expect(avatar).toBeVisible();
});

test("Infinity side scroll uses two directions, checkpoint interaction, and shared task popups",async({page})=>{
  await page.goto("/render/template/aurora-trail");
  await page.getByTestId("inv-open-btn").click();
  await expect(page.getByTestId("game-world")).toHaveAttribute("data-world-mode","side-scroll");
  const trail=page.getByTestId("trail-world");
  const avatar=trail.getByTestId("world-character");
  await expect(avatar).toBeVisible();
  const start=Number(await avatar.getAttribute("data-x"));
  await trail.getByLabel("ArrowRight",{exact:true}).click();
  await expect.poll(async()=>Number(await avatar.getAttribute("data-x"))).toBeGreaterThan(start);
  await expect(trail.getByLabel("ArrowUp",{exact:true})).toHaveCount(0);
  await trail.getByRole("button",{name:"Buka Sambutan",exact:true}).click();
  await expect(page.getByRole("dialog",{name:"Sambutan",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Tutup task"}).click();
  await expect(page.getByTestId("task-progress")).toContainText(/^1\//);
  await page.getByTestId("visit-schedule").click();
  await expect(page.getByRole("dialog",{name:"Jadwal & lokasi"})).toBeVisible();
});

test("authorized Infinity guest sees QR inside a single task; anonymous guest does not",async({page})=>{
  await page.goto("/login");
  await page.getByTestId("auth-demo-customer").click();
  await page.getByTestId("total").waitFor();
  await page.goto("/app/invitations/inv-001/editor");
  await page.getByTestId("field-cover-title").fill("Uji Infinity QR");
  await page.getByTestId("editor-back").click();
  await page.waitForURL("**/app/invitations/inv-001");
  const fixture=await page.evaluate(()=>{
    const key="ryneinvite_demo_store_v4";
    const db=JSON.parse(localStorage.getItem(key)!);
    const inv=db.invitations.find((i:any)=>i.id==="inv-001");
    const template=db.templates.find((t:any)=>t.slug==="melati-little-world");
    const guest=db.guests.find((g:any)=>g.invitationId===inv.id);
    inv.packageCode="infinity";
    inv.terms.code="infinity";
    inv.terms.entitlements.qr=true;
    inv.templateId=template.id;inv.liveTemplateId=template.id;
    inv.liveContent.theme=structuredClone(template.defaultContent.theme);
    inv.content.theme=structuredClone(template.defaultContent.theme);
    for(const order of db.orders) if(order.invitationId===inv.id && order.status==="paid") {
      order.packageCode="infinity";order.terms=inv.terms;
    }
    localStorage.setItem(key,JSON.stringify(db));
    localStorage.setItem("ryne:passes:"+inv.id,JSON.stringify({[guest.token]:2}));
    return {slug:inv.slug,token:guest.token};
  });
  await page.goto("/u/"+fixture.slug+"?g="+fixture.token);
  await page.getByTestId("inv-open-btn").click();
  await page.getByTestId("visit-guest-pass").click();
  const task=page.getByRole("dialog",{name:"Guest Pass QR"});
  await expect(task.getByAltText("QR kehadiran")).toBeVisible();
  await expect(task).toContainText("2 orang");
  await expect(task.locator("dialog")).toHaveCount(0);
  await task.getByRole("button",{name:"Tutup task"}).click();
  await page.goto("/u/"+fixture.slug);
  await page.getByTestId("inv-open-btn").click();
  await expect(page.getByTestId("visit-guest-pass")).toHaveCount(0);
});
