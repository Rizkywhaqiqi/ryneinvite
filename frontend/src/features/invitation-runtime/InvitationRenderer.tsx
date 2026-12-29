import {InvitationArt, Surface} from "./Scenery";
import {fmtDate,zone} from "./time";
import {useSong} from "../media/songs";
// Isolated invitation runtime. Independent of the dashboard theme/layout and never imports
// dashboard code. Sections are memoized individually so editing one field does not
// re-render unrelated sections.
import SceneBoundary from "./SceneBoundary";
import {guestContent,visibleSections,type Destination} from "./sections";
import {artwork,familyFor} from "@/features/studio/manifest";
import "@fontsource-variable/lora";
import "./motion.css";
import {lazy,Suspense,memo, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Music, Pause, Copy, Check, Gift, Clock, CalendarDays, Navigation, Play, Phone, Mail } from "lucide-react-upstream";
import type { EventSchedule, InvitationContent, RsvpEntry } from "@/types";
import { guestbookService, rsvpService } from "@/services/guests";

const GuestPass=lazy(()=>import("@/features/shop/GuestPass"));
const Film=lazy(()=>import("./Lakeside"));
const Game=lazy(()=>import("./Game"));

export type RuntimeMode = "preview" | "live";

interface Props {
  content: InvitationContent;
  guestName?: string;
  mode: RuntimeMode;
  invitationId?: string;
  slug?: string;
  guestToken?: string;
  seats?: number;
  compact?: boolean; // rendered inside a narrow device frame
  hideBrand?:boolean; skipCover?: boolean;
}

const PALETTES: Record<string, string> = { sage: "inv-theme-sage", royal: "inv-theme-royal", editorial: "inv-theme-editorial" };

function safeUrl(u: string): string | null {
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function onAccent(hex:string) {
  if (!/^#[a-f0-9]{6}$/i.test(hex)) return "#fff";
  const channels = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255)
    .map(v => v <= .04045 ? v / 12.92 : ((v+.055)/1.055)**2.4);
  return .2126*channels[0]+.7152*channels[1]+.0722*channels[2] > .179 ? "#111" : "#fff";
}
function font(name:string){
  return name==="Georgia"?"Georgia, serif":name==="DM Sans"?"'DM Sans Variable', sans-serif":name==="Lora"?"'Lora Variable', Georgia, serif":"'Playfair Display Variable', Georgia, serif";
}

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

const Title = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mb-6 text-center font-heading text-3xl" style={{ color: "var(--inv-fg)" }}>{children}</h2>
);

const Section = ({ id, children, soft = false }: { id: string; children: React.ReactNode; soft?: boolean }) => (
  <section data-testid={`inv-section-${id}`} className="px-6 py-14" style={{ background: soft ? "var(--inv-soft)" : "transparent" }}>
    <div className="mx-auto max-w-xl">{children}</div>
  </section>
);

const Opening = memo(function Opening({ greeting, quote }: { greeting: string; quote: string }) {
  return (
    <Section id="opening">
      <p className="text-center text-sm tracking-[0.2em] uppercase opacity-70">{greeting}</p>
      {quote && <p className="mt-6 text-center font-heading text-lg leading-relaxed italic opacity-90">{quote}</p>}
    </Section>
  );
});

const Couple = memo(function Couple({ org, illustrated=false }: { org: InvitationContent["organizer"];illustrated?:boolean }) {
  if (org.mode === "organizer") {
    return (
      <Section id="couple" soft>
        <Title>{org.organizerName || "Penyelenggara"}</Title>
        <p className="text-center leading-relaxed opacity-80">{org.organizerDesc}</p>
      </Section>
    );
  }
  const person = (p: InvitationContent["organizer"]["bride"], label: string) => (
    <div className="text-center">
      {p.photo ? (
        <img src={p.photo} alt={p.name || label} loading="lazy" className="mx-auto h-36 w-28 object-cover" style={{ borderRadius: "999px 999px 4px 4px" }} />
      ) : illustrated ? null : (
        <div className="mx-auto flex h-36 w-28 items-center justify-center text-xs opacity-50" style={{ background: "var(--inv-soft)", borderRadius: "999px 999px 4px 4px" }}>{label}</div>
      )}
      <p className="mt-4 font-heading text-2xl">{p.name || label}</p>
      {p.parents && <p className="mt-1 text-sm opacity-70">{p.parents}</p>}
      {p.instagram && <p className="mt-1 text-xs opacity-60">{p.instagram}</p>}
    </div>
  );
  return (
    <Section id="couple" soft>
      <div className="grid gap-10 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        {person(org.groom, "Mempelai Pria")}
        <span className="text-center font-heading text-4xl opacity-60">&amp;</span>
        {person(org.bride, "Mempelai Wanita")}
      </div>
    </Section>
  );
});

function LazyMap({ s }: { s: EventSchedule }) {
  const [show, setShow] = useState(false);
  const q = encodeURIComponent(`${s.venueName} ${s.address}`.trim());
  const directions = safeUrl(s.mapsUrl) ?? `https://maps.google.com/?q=${q}`;
  return (
    <div className="mt-4">
      {show ? (
        <iframe title={`Peta ${s.venueName}`} src={`https://maps.google.com/maps?q=${q}&output=embed`} loading="lazy" className="h-48 w-full border-0" />
      ) : (
        <button type="button" data-testid={`inv-map-load-${s.id}`} onClick={() => setShow(true)} className="flex h-24 w-full items-center justify-center gap-2 border text-sm opacity-80 hover:opacity-100" style={{ borderColor: "var(--inv-accent)" }}>
          <MapPin className="h-4 w-4" /> Tampilkan peta
        </button>
      )}
      <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
        <a href={directions} target="_blank" rel="noopener noreferrer" data-testid={`inv-directions-${s.id}`} className="inline-flex items-center gap-1.5 px-3 py-2 text-white" style={{ background: "var(--inv-accent)", color: "var(--inv-on-accent, #fff)" }}>
          <Navigation className="h-3.5 w-3.5" /> Petunjuk arah
        </a>
        <button type="button" data-testid={`inv-copy-address-${s.id}`} onClick={() => copy(s.address)} className="inline-flex items-center gap-1.5 border px-3 py-2" style={{ borderColor: "var(--inv-accent)" }}>
          <Copy className="h-3.5 w-3.5" /> Salin alamat
        </button>
      </div>
    </div>
  );
}

const Schedule = memo(function Schedule({ schedules }: { schedules: EventSchedule[] }) {
  return (
    <Section id="schedule">
      <Title>Rangkaian Acara</Title>
      <div className="space-y-6">
        {schedules.map((s) => (
          <div key={s.id} className="border p-6 text-center" style={{ borderColor: "color-mix(in srgb, var(--inv-accent) 40%, transparent)" }}>
            <p className="font-heading text-2xl">{s.title || "Acara"}</p>
            <p className="mt-3 flex items-center justify-center gap-2 text-sm"><CalendarDays className="h-4 w-4" /> {fmtDate(s.date)}</p>
            <p className="mt-1 flex items-center justify-center gap-2 text-sm"><Clock className="h-4 w-4" /> {s.startTime}{s.endTime ? ` – ${s.endTime}` : ""} {zone(s.timezone).label}</p>
            {s.venueName && <p className="mt-4 font-medium">{s.venueName}</p>}
            {s.address && <p className="mt-1 text-sm opacity-75">{s.address}</p>}
            {(s.venueName || s.address) && <LazyMap s={s} />}
          </div>
        ))}
      </div>
    </Section>
  );
});

const Countdown = memo(function Countdown({ date, time, timezone }: { date: string; time: string; timezone:string }) {
  const target = date ? new Date(`${date}T${time || "00:00"}:00${zone(timezone).offset}`).getTime() : 0;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return;
    const t = setInterval(() => { if (!document.hidden) setNow(Date.now()); }, 1000);
    return () => clearInterval(t);
  }, [target]);
  if (!target) return null;
  const diff = Math.max(0, target - now);
  const parts = [
    ["Hari", Math.floor(diff / 86400000)],
    ["Jam", Math.floor((diff / 3600000) % 24)],
    ["Menit", Math.floor((diff / 60000) % 60)],
    ["Detik", Math.floor((diff / 1000) % 60)],
  ] as const;
  return (
    <Section id="countdown" soft>
      <p className="mb-5 text-center text-xs tracking-[0.2em] uppercase opacity-70">Menuju hari bahagia</p>
      <div className="grid grid-cols-4 gap-2">
        {parts.map(([l, v]) => (
          <div key={l} className="py-3 text-center" style={{ background: "var(--inv-bg)" }}>
            <p className="font-heading text-3xl tabular-nums">{v}</p>
            <p className="text-[0.65rem] tracking-widest uppercase opacity-60">{l}</p>
          </div>
        ))}
      </div>
    </Section>
  );
});

const Story = memo(function Story({ items }: { items: InvitationContent["story"]["items"] }) {
  return (
    <Section id="story">
      <Title>Kisah Kami</Title>
      <ol className="relative space-y-8 border-l pl-6" style={{ borderColor: "var(--inv-accent)" }}>
        {items.map((it) => (
          <li key={it.id} className="relative">
            <span className="absolute top-1.5 -left-[1.95rem] h-3 w-3 rounded-full" style={{ background: "var(--inv-accent)", color: "var(--inv-on-accent, #fff)" }} />
            <p className="text-xs tracking-widest uppercase opacity-60">{it.date}</p>
            <p className="mt-1 font-heading text-xl">{it.title}</p>
            <p className="mt-2 text-sm leading-relaxed opacity-80">{it.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
});

const Gallery = memo(function Gallery({ images, videoUrl }: { images: string[]; videoUrl: string }) {
  const [playVideo, setPlayVideo] = useState(false);
  const yt = videoUrl.match(/(?:youtu\.be\/|v=)([\w-]{11})/)?.[1];
  return (
    <Section id="gallery" soft>
      <Title>Galeri</Title>
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {images.map((src, i) => (
            <img key={src + i} src={src} alt={`Foto galeri ${i + 1}`} loading="lazy" decoding="async" className={`w-full object-cover ${i % 3 === 0 ? "col-span-2 aspect-[16/10]" : "aspect-square"}`} />
          ))}
        </div>
      )}
      {yt && (
        <div className="mt-4 aspect-video w-full">
          {playVideo ? (
            <iframe title="Video" className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1`} allow="autoplay; encrypted-media" allowFullScreen />
          ) : (
            <button type="button" data-testid="inv-video-play" onClick={() => setPlayVideo(true)} className="relative flex h-full w-full items-center justify-center bg-black/80 text-white">
              <img src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-60" />
              <span className="relative flex items-center gap-2 bg-black/60 px-4 py-2 text-sm"><Play className="h-4 w-4" /> Putar video</span>
            </button>
          )}
        </div>
      )}
    </Section>
  );
});

function RsvpForm({ content, mode, invitationId, guestName, guestToken }: { content: InvitationContent; mode: RuntimeMode; invitationId?: string; guestName?: string; guestToken?: string }) {
  const [name, setName] = useState(guestName ?? "");
  const [status, setStatus] = useState<RsvpEntry["status"]>("attending");
  const [count, setCount] = useState(1);
  const [eventId, setEventId] = useState<string>(content.schedules[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const deadlinePassed = content.rsvp.deadline && new Date(`${content.rsvp.deadline}T23:59:59+07:00`) < new Date();
  const m = useMutation({
    mutationFn: () => rsvpService.submit(invitationId!, { name, status, count: status === "attending" ? count : 0, eventId: content.rsvp.multiEvent ? eventId : null, message, token: guestToken }),
    onSuccess: () => setDone(true),
    onError: (e: Error) => setError(e.message),
  });
  return (
    <Section id="rsvp">
      <Title>Konfirmasi Kehadiran</Title>
      {content.rsvp.deadline && <p className="-mt-3 mb-6 text-center text-xs opacity-70">Mohon konfirmasi sebelum {fmtDate(content.rsvp.deadline)}</p>}
      {done ? (
        <p data-testid="inv-rsvp-success" className="border p-6 text-center" style={{ borderColor: "var(--inv-accent)" }}>Terima kasih, {name}. Konfirmasi Anda telah kami terima.</p>
      ) : deadlinePassed ? (
        <p className="text-center text-sm opacity-70">Batas waktu konfirmasi telah lewat.</p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            if (!name.trim()) { setError("Nama wajib diisi."); return; }
            if (mode === "preview" || !invitationId) { setDone(true); return; }
            m.mutate();
          }}
        >
          <label className="block text-sm">
            Nama
            <input data-testid="inv-rsvp-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full border bg-transparent px-3 py-2.5" style={{ borderColor: "color-mix(in srgb, var(--inv-fg) 25%, transparent)" }} />
          </label>
          <fieldset>
            <legend className="mb-1 text-sm">Kehadiran</legend>
            <div className="grid grid-cols-3 gap-2 text-sm">
              {([["attending", "Hadir"], ["not_attending", "Tidak hadir"], ["undecided", "Ragu-ragu"]] as const).map(([v, l]) => (
                <button key={v} type="button" data-testid={`inv-rsvp-status-${v}`} aria-pressed={status === v} onClick={() => setStatus(v)} className="border px-2 py-2.5" style={status === v ? { background: "var(--inv-accent)", color: "var(--inv-on-accent, #fff)", borderColor: "var(--inv-accent)" } : { borderColor: "color-mix(in srgb, var(--inv-fg) 25%, transparent)" }}>
                  {l}
                </button>
              ))}
            </div>
          </fieldset>
          {status === "attending" && (
            <label className="block text-sm">
              Jumlah tamu
              <input data-testid="inv-rsvp-count" type="number" min={1} max={10} value={count} onChange={(e) => setCount(Number(e.target.value))} className="mt-1 w-full border bg-transparent px-3 py-2.5" style={{ borderColor: "color-mix(in srgb, var(--inv-fg) 25%, transparent)" }} />
            </label>
          )}
          {content.rsvp.multiEvent && content.schedules.length > 1 && (
            <label className="block text-sm">
              Acara yang dihadiri
              <select data-testid="inv-rsvp-event" value={eventId} onChange={(e) => setEventId(e.target.value)} className="mt-1 w-full border bg-transparent px-3 py-2.5" style={{ borderColor: "color-mix(in srgb, var(--inv-fg) 25%, transparent)" }}>
                {content.schedules.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </label>
          )}
          <label className="block text-sm">
            Pesan (opsional)
            <textarea data-testid="inv-rsvp-message" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={300} className="mt-1 w-full border bg-transparent px-3 py-2.5" style={{ borderColor: "color-mix(in srgb, var(--inv-fg) 25%, transparent)" }} />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button data-testid="inv-rsvp-submit" type="submit" disabled={m.isPending} className="w-full py-3 text-sm font-medium text-white" style={{ background: "var(--inv-accent)", color: "var(--inv-on-accent, #fff)" }}>Kirim Konfirmasi</button>
        </form>
      )}
    </Section>
  );
}

function Guestbook({ mode, invitationId, slug }: { mode: RuntimeMode; invitationId?: string; slug?: string }) {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  // Loaded only when the section is rendered; incremental "load more" — no polling.
  const q = useQuery({
    queryKey: ["public-guestbook", slug, page],
    queryFn: () => guestbookService.listPublic(slug!, page),
    enabled: mode === "live" && !!slug,
    placeholderData: (prev) => prev,
  });
  const m = useMutation({
    mutationFn: () => guestbookService.submit(invitationId!, { name, message }),
    onSuccess: () => {
      setMessage("");
      qc.invalidateQueries({ queryKey: ["public-guestbook", slug] });
    },
    onError: (e: Error) => setError(e.message),
  });
  const items = q.data?.items ?? [];
  return (
    <Section id="guestbook" soft>
      <Title>Ucapan &amp; Doa</Title>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          if (!name.trim() || !message.trim()) { setError("Nama dan ucapan wajib diisi."); return; }
          if (mode === "preview") { setMessage(""); return; }
          m.mutate();
        }}
      >
        <input data-testid="inv-guestbook-name" placeholder="Nama Anda" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="w-full border bg-transparent px-3 py-2.5 text-sm" style={{ borderColor: "color-mix(in srgb, var(--inv-fg) 25%, transparent)" }} />
        <textarea data-testid="inv-guestbook-message" placeholder="Tulis ucapan & doa" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={500} className="w-full border bg-transparent px-3 py-2.5 text-sm" style={{ borderColor: "color-mix(in srgb, var(--inv-fg) 25%, transparent)" }} />
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button data-testid="inv-guestbook-submit" type="submit" disabled={m.isPending} className="w-full py-3 text-sm font-medium text-white" style={{ background: "var(--inv-accent)", color: "var(--inv-on-accent, #fff)" }}>Kirim Ucapan</button>
      </form>
      <ul className="mt-8 space-y-4" data-testid="inv-guestbook-list">
        {mode === "preview" && <li className="text-center text-xs opacity-60">Ucapan tamu akan tampil di sini setelah undangan dipublikasikan.</li>}
        {items.map((g) => (
          // Rendered as plain text — never as HTML.
          <li key={g.id} className="p-4" style={{ background: "var(--inv-bg)" }}>
            <p className="text-sm font-medium">{g.name}</p>
            <p className="mt-1 text-sm leading-relaxed whitespace-pre-line opacity-80">{g.message}</p>
            <p className="mt-2 text-[0.65rem] opacity-50">{new Date(g.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
          </li>
        ))}
      </ul>
      {q.data?.hasMore && (
        <button type="button" data-testid="inv-guestbook-more" onClick={() => setPage((p) => p + 1)} className="mt-4 w-full border py-2.5 text-sm" style={{ borderColor: "var(--inv-accent)" }}>Muat ucapan lainnya</button>
      )}
    </Section>
  );
}

function CopyLine({ value, testId }: { value: string; testId: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" data-testid={testId} onClick={async () => { if (await copy(value)) { setOk(true); setTimeout(() => setOk(false), 1500); } }} className="mt-3 inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs" style={{ borderColor: "var(--inv-accent)" }}>
      {ok ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {ok ? "Tersalin" : "Salin"}
    </button>
  );
}

const GiftSection = memo(function GiftSection({ gift }: { gift: InvitationContent["gift"] }) {
  const accounts = gift.accounts.filter((a) => !a.hidden);
  const addresses = gift.addresses.filter((a) => !a.hidden);
  return (
    <Section id="gift">
      <Title>Amplop Digital</Title>
      <p className="-mt-2 mb-6 text-center text-sm opacity-75">Doa restu Anda adalah karunia terindah. Namun jika ingin memberi tanda kasih, dapat melalui:</p>
      <div className="space-y-4">
        {accounts.map((a) => (
          <div key={a.id} className="border p-5 text-center" style={{ borderColor: "color-mix(in srgb, var(--inv-accent) 40%, transparent)" }}>
            <p className="text-xs tracking-widest uppercase opacity-60">{a.bank}</p>
            <p className="mt-2 font-mono text-xl tracking-wider">{a.number}</p>
            <p className="mt-1 text-sm">a.n. {a.holder}</p>
            {a.note && <p className="mt-1 text-xs opacity-60">{a.note}</p>}
            <CopyLine value={a.number} testId={`inv-copy-account-${a.id}`} />
          </div>
        ))}
        {addresses.map((a) => (
          <div key={a.id} className="border p-5 text-center" style={{ borderColor: "color-mix(in srgb, var(--inv-accent) 40%, transparent)" }}>
            <p className="flex items-center justify-center gap-1.5 text-xs tracking-widest uppercase opacity-60"><Gift className="h-3.5 w-3.5" /> Kirim kado</p>
            <p className="mt-2 font-medium">{a.recipient}</p>
            <p className="mt-1 text-sm opacity-80">{a.address}</p>
            {a.note && <p className="mt-1 text-xs opacity-60">{a.note}</p>}
            <CopyLine value={`${a.recipient} — ${a.address}${a.phone ? ` (${a.phone})` : ""}`} testId={`inv-copy-gift-address-${a.id}`} />
          </div>
        ))}
      </div>
    </Section>
  );
});

function MusicControl({ url, title,volume=100,loop=true }: { url: string; title: string;volume?:number;loop?:boolean }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const src = useSong(url);
  useEffect(()=>{if(ref.current)ref.current.volume=volume/100},[volume,src]);
  if (!src) return null;
  return (
    <>
      <audio ref={ref} src={src} loop={loop} preload="none" onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />
      <button
        type="button" data-testid="inv-music-toggle"
        aria-label={playing ? `Jeda musik ${title}` : `Putar musik ${title}`}
        onClick={() => { const a = ref.current; if (!a) return; if (a.paused) void a.play().catch(() => setPlaying(false)); else a.pause(); }}
        className="sticky bottom-4 z-20 ml-auto mr-4 -mt-14 flex h-11 w-11 items-center justify-center rounded-full text-white shadow-md"
        style={{ background: "var(--inv-accent)", color: "var(--inv-on-accent, #fff)" }}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Music className="h-4 w-4" />}
      </button>
    </>
  );
}

export default function InvitationRenderer({ content: source, guestName, mode, invitationId, slug, guestToken, seats, compact = false, hideBrand=true,skipCover = false }: Props) {
  const [opened, setOpened] = useState(skipCover);
  const [readDirectly,setReadDirectly]=useState(false);
  const content=useMemo(()=>mode==="preview"?guestContent(source):source,[source,mode]);
  const master=content.theme.master??"essential";
  const cinematic=master==="story" || content.theme.scene==="aurora-film";
  const game=familyFor(master, content.theme.scene)==="game";
  const sections=visibleSections(content);
  const first = content.schedules[0];
  const art=content.cover.image || artwork(content.theme.asset);
  const t=content.theme;
  const photoStyle={scale:String((t.zoom??100)/100),objectPosition:"50% "+(t.focus??50)+"%",filter:"blur("+(t.blur??0)+"px)"};
  const titleStyle={fontSize:"clamp(1.6rem,"+(9*(t.titleScale??100)/100)+"vw,"+(3*(t.titleScale??100)/100)+"rem)",overflowWrap:"anywhere" as const};
  const palette = PALETTES[content.theme.palette] ?? PALETTES.sage;
  const style = { "--font-heading":font(t.fontHeading), fontFamily:font(t.fontBody), "--inv-accent": content.theme.accent, "--inv-on-accent":onAccent(t.accent), "--film-on-accent":onAccent(t.accent), background: "var(--inv-bg)", color: "var(--inv-fg)" } as React.CSSProperties;

  if(t.cinema)Object.assign(style,{"--inv-bg":t.cinema.paper,"--inv-soft":t.cinema.soft,"--inv-fg":t.cinema.ink,"--film-paper":t.cinema.paper,"--film-ink":t.cinema.ink,"--film-soft":t.cinema.soft,"--film-accent":t.accent});
  const renderSection = (key: Destination) => {
    switch (key) {
      case "guestbook": return <Guestbook key={key} mode={mode} invitationId={invitationId} slug={slug} />;
      case "opening": return <Opening key={key} greeting={content.opening.greeting} quote={content.opening.quote} />;
      case "couple": return <Couple key={key} org={content.organizer} illustrated={cinematic} />;
      case "schedule": return content.schedules.length ? <Schedule key={key} schedules={content.schedules} /> : null;
      case "countdown": return content.countdownEnabled && first ? <Countdown key={key} date={first.date} time={first.startTime} timezone={first.timezone} /> : null;
      case "story": return content.story.enabled && content.story.items.length ? <Story key={key} items={content.story.items} /> : null;
      case "gallery": return content.gallery.length || content.videoUrl ? <Gallery key={key} images={content.gallery} videoUrl={content.videoUrl} /> : null;
      case "dresscode": return content.dressCode.enabled && content.dressCode.text ? (
        <Section key={key} id="dresscode"><Title>Dress Code</Title><p className="text-center opacity-80">{content.dressCode.text}</p></Section>
      ) : null;
      case "rsvp": return content.rsvp.enabled ? <RsvpForm key={key} content={content} mode={mode} invitationId={invitationId} guestName={guestName} guestToken={guestToken} /> : null;
      case "gift": return content.gift.enabled ? <GiftSection key={key} gift={content.gift} /> : null;
      case "contact": return content.contact.enabled ? (
        <Section key={key} id="contact"><Title>Kontak</Title>
          <div className="flex flex-col items-center gap-2 text-sm">
            {content.contact.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" />{content.contact.phone}</p>}
            {content.contact.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" />{content.contact.email}</p>}
          </div>
        </Section>
      ) : null;
      case "closing": return (
        <Section key={key} id="closing" soft>
          <p className="text-center leading-relaxed opacity-85">{content.closing.message}</p>
          {!cinematic && <p className="mt-8 text-center font-heading text-2xl">{content.cover.title}</p>}
        </Section>
      );
      default: return null;
    }
  };

  const render=(key:Destination)=><Surface key={key} section={key} content={content} cinematic={cinematic}>{renderSection(key)}</Surface>;
  const infinityGame = master === "infinity" && game && !readDirectly && opened;
  const pass = mode==="live" && guestToken && !!seats ? (
    <SceneBoundary fallback={<p role="alert" className="p-4 text-center">QR belum bisa ditampilkan. Muat ulang atau hubungi penerima tamu.</p>}>
      <Suspense fallback={<p role="status">Menyiapkan QR…</p>}><GuestPass seats={seats} token={guestToken} guestName={guestName} compact={compact} embedded={infinityGame}/></Suspense>
    </SceneBoundary>
  ) : null;
  return (
    <div data-edition={t.edition} data-cinema={!!t.cinema} data-scene={t.scene} data-family={familyFor(master, content.theme.scene)} data-master={master} data-motion={content.theme.motion} data-testid="invitation-runtime" className={`${palette} relative min-h-full break-words ${compact&&!opened?"h-full overflow-hidden":""}`} style={style}>
      {t.scene?<>{!opened&&<div data-testid="inv-cover" className={`ry-backdrop ${compact?"absolute":"fixed"} inset-0 z-30`}>
  <InvitationArt content={content} guest={guestName} open={()=>setOpened(true)}/></div>}
  {opened&&!cinematic&&!infinityGame&&<header className="ry-header"><InvitationArt content={content}/></header>}</>:<>
  {!opened && (
        <div data-testid="inv-cover" className={`${compact ? "absolute" : "fixed"} inset-0 z-30 flex flex-col items-center overflow-y-auto bg-[#29463c] text-center text-white`}>
          {art && <img style={photoStyle} src={art} alt="" className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" />}
          <div className="pointer-events-none absolute inset-0" style={{opacity:(t.glare??0)/100,background:"linear-gradient(115deg,transparent 12%,white 34%,transparent 55%)"}}/>
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/40 to-black/80" />
          <div className="relative mt-auto max-w-full px-5 py-10">
            <p className="text-xs tracking-[0.3em] uppercase opacity-80">Undangan</p>
            <h1 style={titleStyle} className="mt-3 font-heading text-4xl leading-tight">{content.cover.title}</h1>
            <p className="mt-3 text-sm opacity-85">{content.cover.subtitle}</p>
            <div className="mt-8 text-sm">
              <p className="opacity-75">{content.guestLabel}</p>
              <p data-testid="inv-guest-name" className="mt-1 font-heading text-2xl">{guestName || "Tamu Undangan"}</p>
            </div>
            <button type="button" data-testid="inv-open-btn" onClick={() => setOpened(true)} className="mt-8 border border-white/70 px-6 py-3 text-sm tracking-wide backdrop-blur-sm transition-colors hover:bg-white hover:text-black">
              Buka Undangan
            </button>
          </div>
        </div>
      )}
      {!cinematic&&!infinityGame&&<header inert={!opened} className={`relative flex flex-col items-center justify-center overflow-hidden px-6 text-center text-white ${game && opened?"min-h-44 py-8":"min-h-[70vh] py-20"}`}>
        {art && <img style={photoStyle} src={art} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <div className="pointer-events-none absolute inset-0" style={{opacity:(t.glare??0)/100,background:"linear-gradient(115deg,transparent 12%,white 34%,transparent 55%)"}}/>
        <div className="absolute inset-0 bg-black/55" />
        {content.theme.master==="alive"&&<div className="journey-frame absolute inset-8 rounded-t-full border border-white/60" aria-hidden="true"/>}
        <div className="relative">
          <p className="text-xs tracking-[0.3em] uppercase opacity-80">The Celebration of</p>
          <h1 style={titleStyle} data-testid="inv-title" className="mt-4 font-heading text-4xl leading-tight sm:text-5xl">{content.cover.title}</h1>
          <p className="mt-4 text-sm opacity-85">{content.cover.subtitle}</p>
        </div>
      </header>}</>}
      {!infinityGame && pass}

      <div inert={!opened} className="inv-body">
      {cinematic ? opened&&(
        <SceneBoundary fallback={sections.map(render)}>
          <Suspense fallback={<p role="status" className="p-5 text-center">Menyiapkan adegan…</p>}>
             <Film content={content} sections={sections} renderSection={key=>render(key)}/>
          </Suspense>
        </SceneBoundary>
      ) : game && !readDirectly ? opened && (
        <SceneBoundary key={master} fallback={<>{infinityGame && pass}{sections.map(render)}</>}>
          <Suspense fallback={<button type="button" className="mx-auto block p-5 underline" onClick={()=>setReadDirectly(true)}>Langsung baca undangan</button>}>
            <Game content={content} sections={sections} renderSection={render} guestPass={infinityGame ? pass : null}/>
          </Suspense>
        </SceneBoundary>
      ):(!t.cinema||opened)&&sections.map(render)}
      </div>
      {!hideBrand&&<footer className="px-6 py-8 text-center text-[0.65rem] tracking-widest uppercase opacity-50">Dibuat dengan RyneInvite</footer>}
      {content.music.enabled && opened && <MusicControl volume={t.cinema?.audio.volume} loop={t.cinema?.audio.loop} url={content.music.url} title={content.music.title||"Taman Senja"} />}
    </div>
  );
}
