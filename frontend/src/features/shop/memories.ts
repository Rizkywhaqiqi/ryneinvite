import {collection} from "@/services/mock/collection";
import {artwork} from "@/features/studio/manifest";
import {read,included} from "./rules";
import { zip, strToU8 } from "fflate";
import { jsPDF } from "jspdf";
import { guestWorkbook } from "./guestWorkbook";
import type { Invitation } from "@/types";
import { db } from "@/services/mock/store";
function safe(value: string) {
  const span = document.createElement("span");
  span.textContent = value;
  return span.innerHTML;
}
function save(data: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function pdf(title: string, lines: string[]) {
  const doc = new jsPDF();
  doc.setFont("times");
  doc.setTextColor(54, 74, 47);
  doc.setFontSize(22);
  doc.text(title, 18, 24);
  doc.setFontSize(13);
  let y = 40;
  for (const line of lines) {
    for (const row of doc.splitTextToSize(line, 172)) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      doc.text(row, 18, y);
      y += 7;
    }
    y += 4;
  }
  return new Uint8Array(doc.output("arraybuffer"));
}
export async function download(
  i: Invitation,
  onlyHtml: boolean,
  report: (s: string) => void,
) {
  const c = i.liveContent ?? i.content;
  const files: Record<string, Uint8Array> = {};
  const images: string[] = [];
  let bytes = 0,
    missed = 0;
  const urls = [...new Set([artwork(c.theme.asset)??c.cover.image,c.organizer.bride.photo,c.organizer.groom.photo,...c.gallery].filter(Boolean))];
  for (const [j, url] of urls.entries()) {
    report("Foto " + (j + 1) + " / " + urls.length);
    try {
      // Only these bundled covers are trusted. Never embed externally supplied SVG.
      if(collection.some(([slug])=>url==="/covers/"+slug+".svg")){
        const response=await fetch(url,{credentials:"omit",redirect:"error"});
        if(!response.ok||!response.headers.get("content-type")?.startsWith("image/svg+xml"))throw Error();
        const raw=await response.text();
        if(raw.length>32000)throw Error();
        images.push('<img alt="Sampul" src="data:image/svg+xml,'+encodeURIComponent(raw)+'">');
        continue;
      }
      if (!url||bytes >= 16e6 || !/^(https:\/\/|data:image\/webp;base64,)/i.test(url)) throw Error();
      const r = await fetch(url, {
        signal: AbortSignal.timeout(4000),
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      const mime = r.headers.get("content-type")?.split(";")[0];
      if (!r.ok || !r.body || !mime || !/^image\/(jpeg|png|webp)$/.test(mime))
        throw Error();
      const reader = r.body.getReader(),
        parts: Uint8Array<ArrayBuffer>[] = [];
      let n = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        n += value.length;
        if (n > 3e6 || bytes + n > 16e6) {
          await reader.cancel();
          throw Error();
        }
        parts.push(new Uint8Array(value));
      }
      const blob = new Blob(parts, { type: mime });
      bytes += n;
      files["foto/" + j + "." + mime.slice(6)] = new Uint8Array(
        await blob.arrayBuffer(),
      );
      const encoded = await new Promise<string>((resolve, reject) => {
        const f = new FileReader();
        f.onload = () => resolve(String(f.result));
        f.onerror = reject;
        f.readAsDataURL(blob);
      });
      images.push('<img alt="Foto acara" src="' + encoded + '">');
    } catch {
      missed++;
    }
  }
  const title = safe(c.cover.title || i.title);
  const html =
    '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    title +
    "</title><style>body{margin:8vh auto;max-width:650px;padding:20px;background:#faf8f3;color:#364a2f;text-align:center;font:18px/1.7 Georgia}img{max-width:100%;display:block;margin:24px auto}h1{font-weight:400;font-size:2.5em}section{border-top:1px solid #cca;padding:24px} @media(prefers-reduced-motion:no-preference){body{animation:show 1s}@keyframes show{from{opacity:0}}}</style><h1>" +
    title +
    "</h1><p>" +
    safe(c.cover.subtitle) +
    "</p><p>" +
    safe(c.opening.greeting) +
    "</p>" +
    c.schedules
      .map(
        (x) =>
          "<section><h2>" +
          safe(x.title) +
          "</h2>" +
          safe(
            [x.date, x.startTime, x.timezone, x.venueName, x.address]
              .filter(Boolean)
              .join(" · "),
          ) +
          "</section>",
      )
      .join("") +
    images.join("") +
    "<p>" +
    safe(c.closing.message) +
    "</p></html>";
  const note = missed ? " · " + missed + " foto tidak bisa disertakan" : "";
  if (onlyHtml) {
    save(new Blob([html], { type: "text/html" }), i.slug + ".html");
    report("HTML ringkas siap" + note);
    return;
  }
  files["index.html"] = strToU8(html);
  const messages = db.guestbook.filter(
    (x) => x.invitationId === i.id && x.status === "visible",
  );
  const guests = db.guests.filter((g) => g.invitationId === i.id);
  const replies = db.rsvps.filter((x) => x.invitationId === i.id);
  report("Menyusun arsip pribadi…");
  files["Kenangan.pdf"] = pdf("Buku kenangan", [
    i.title,
    ...messages.map((x) => x.name + " - " + x.message),
  ]);
  files["Statistik.pdf"] = pdf("Statistik acara", [
    i.title,
    "Kunjungan demo: " + i.views,
    "Tamu: " + guests.length,
    "Jawaban: " + replies.length,
    "Ucapan: " + messages.length,
  ]);
  const counts = new Map(replies.toReversed().map((r) => [r.guestId, r.count]));
  if(included(i,"qr")){
    const arrivals=read<Record<string,{n:number;at:string}>>("arrival:v4:"+i.id,{});
    files["Kehadiran.xlsx"]=guestWorkbook([["Nama","Hadir","Terakhir masuk"],
      ...guests.map(g=>[g.name,arrivals[g.id]?.n??0,arrivals[g.id]?.at??""])]);
  }
  files["Ucapan.xlsx"]=guestWorkbook([["Nama","Ucapan"],...messages.map(m=>[m.name,m.message])]);
  files["Tamu.xlsx"] = guestWorkbook([
    ["Nama", "Status", "Jumlah"],
    ...guests.map((g) => [g.name, g.rsvpStatus, counts.get(g.id) ?? 0]),
    ...replies.filter((r) => !r.guestId).map((r) => [r.name, r.status, r.count]),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#faf8f3";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.textAlign = "center";
  ctx.fillStyle = "#364a2f";
  ctx.font = "62px Georgia";
  ctx.fillText(c.cover.title || i.title, 540, 630, 980);
  ctx.font = "34px Georgia";
  ctx.fillText(c.cover.subtitle, 540, 740, 960);
  files["Kartu.png"] = new Uint8Array(
    await (
      await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject())),
      )
    ).arrayBuffer(),
  );
  const data = await new Promise<Uint8Array>((resolve, reject) =>
    zip(files, { level: 0 }, (err, data) =>
      err ? reject(err) : resolve(data),
    ),
  );
  save(new Blob([new Uint8Array(data)]), "RyneMemories-" + i.slug + ".zip");
  report("Arsip siap" + note);
}
