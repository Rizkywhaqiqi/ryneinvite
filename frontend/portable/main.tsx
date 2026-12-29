import { useState } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Film,
  ArrowUpRight,
  Download,
  Upload,
  Pencil,
} from "lucide-react-upstream";
import "@/index.css";
import CinematicStudio from "@/features/studio/CinematicStudio";
import { recovered, type Session } from "@/features/studio/cinemaRecovery";
import { supportsCinema } from "@/features/studio/cinema";
import { validate, type Manifest } from "@/features/studio/manifest";
import { backdrop } from "@/features/studio/models";
import { importPack, exportPack } from "@/features/studio/pack";
import { studioService } from "@/services/studio";
import { TIER_LABEL } from "@/features/packages/tiers";
import { CATEGORIES } from "@/config/site";
import ivory from "../../docs/template-system/v6/Ivory-Editorial.json";
import bali from "../../docs/template-system/v6/Pawiwahan-Agung.json";
import story from "../../docs/template-system/v6/Aurora-Camping.json";
import film from "../../docs/template-system/v6/Aurora-Lakeside.json";
import "./portable.css";

const examples = [ivory, bali, story, film] as Manifest[];
const client = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});
export function Portable() {
  const [sessions, setSessions] = useState(recovered);
  const [resume, setResume] = useState<Session | undefined>(sessions[0]);
  const [m, set] = useState<Manifest>(() => {
    if (resume) return resume.m;
    for (const d of studioService.drafts()) {
      try {
        if (supportsCinema(d.m)) return validate(d.m);
      } catch {
        /* Keep usable masters available if a file is missing. */
      }
    }
    return examples[3];
  });
  const [editing, edit] = useState(true);
  const [message, say] = useState("");
  const [sample, example] = useState("");
  const [guest, invite] = useState("");
  const [busy, wait] = useState(false);
  const drafts = studioService.drafts().filter((d) => supportsCinema(d.m));
  async function safely(fn: () => Promise<void>) {
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e instanceof Error ? e.message : "Berkas tidak dapat diproses.");
    } finally {
      wait(false);
    }
  }
  function open(source: Manifest, session?: Session) {
    if (!supportsCinema(source))
      throw Error("Pilih master sinematik Essential hingga Beyond v4–v6.");
    set(validate(source));
    setResume(session);
    edit(true);
    say("");
  }
  async function download() {
    const file = await exportPack(m);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = m.name.trim().replaceAll(" ", "-") + ".zip";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    say(
      "ZIP siap. Impor lewat Template Studio untuk meninjau dan menerbitkan desain.",
    );
  }
  return (
    <main className="portable">
      <header>
        <strong>
          <Film /> RyneInvite
        </strong>
        <span>Studio lokal · v6</span>
      </header>
      <h1>Template Studio</h1>
      <p>
        Pilih master untuk mulai mendesain. Simpan draf di peramban ini atau
        ekspor ZIP untuk dipindahkan ke RyneInvite.
      </p>
      <fieldset disabled={busy}>
        <div className="p-cards">
          {examples.map((item) => (
            <button key={item.master} onClick={() => open(item)}>
              <img alt="" src={backdrop(item.scene!)} />
              <div>
                <b>{TIER_LABEL[item.master]}</b>
                <ArrowUpRight />
              </div>
              {item.name.replace(" Studio", "")}
            </button>
          ))}
        </div>
        <section>
          <h2>Desain aktif</h2>
          <div className="p-form">
            <label>
              Nama desain
              <input
                value={m.name}
                maxLength={48}
                onChange={(e) => set({ ...m, name: e.target.value })}
              />
            </label>
            <label>
              Kategori acara
              <select
                value={m.category}
                onChange={(e) => set({ ...m, category: e.target.value })}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Contoh judul
              <input
                placeholder="Dimas & Anisa"
                value={sample}
                onChange={(e) => example(e.target.value)}
              />
            </label>
            <label>
              Contoh tamu
              <input
                placeholder="Tamu Undangan"
                value={guest}
                onChange={(e) => invite(e.target.value)}
              />
            </label>
          </div>
          <div className="p-actions">
            <button onClick={() => safely(async () => open(m))}>
              <Pencil /> Lanjut mengedit
            </button>
            <button onClick={() => safely(download)}>
              <Download /> Ekspor ZIP
            </button>
            <label>
              <Upload /> Impor ZIP / JSON
              <input
                aria-label="Impor ZIP atau JSON"
                type="file"
                accept=".json,.zip"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file)
                    void safely(async () => open(await importPack(file)));
                }}
              />
            </label>
            {!!sessions.length && (
              <select
                value=""
                aria-label="Pulihkan sesi"
                onChange={(e) => {
                  const item = sessions[Number(e.target.value)];
                  if (item) void safely(async () => open(item.m, item));
                }}
              >
                <option disabled value="">
                  Pulihkan sesi ({sessions.length})
                </option>
                {sessions.map(({ m }, i) => (
                  <option key={i} value={i}>
                    {m.name} · {TIER_LABEL[m.master]}
                  </option>
                ))}
              </select>
            )}
            {!!drafts.length && (
              <select
                value=""
                aria-label="Muat draf"
                onChange={(e) => {
                  const d = drafts[Number(e.target.value)];
                  if (d) void safely(async () => open(d.m));
                }}
              >
                <option disabled value="">
                  Muat draf ({drafts.length})
                </option>
                {drafts.map(({ m }, i) => (
                  <option key={i} value={i}>
                    {m.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          {message && <p role="status">{message}</p>}
          <p>
            Nama contoh hanya untuk pratinjau. Enam sesi terakhir dapat
            dipulihkan di browser ini. Simpan draf dengan nama berbeda untuk
            membuat salinan.
          </p>
        </section>
      </fieldset>
      {editing && (
        <CinematicStudio
          source={m}
          resume={resume}
          sample={sample}
          guest={guest}
          close={() => {
            setSessions(recovered());
            setResume(undefined);
            edit(false);
          }}
          accept={(next, save) => {
            if (save) studioService.saveDraft(next);
            set(next);
            say(
              save
                ? "Draf tersimpan di browser ini."
                : "Perubahan diterapkan. Ekspor ZIP atau simpan draf sebelum menutup tab.",
            );
          }}
        />
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <Portable />
  </QueryClientProvider>,
);
