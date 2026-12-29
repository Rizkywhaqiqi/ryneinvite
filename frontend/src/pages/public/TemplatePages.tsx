import TryDesign from "@/features/sales/TryDesign";
import { emptyTrial, linksFor, type Trial } from "@/features/sales/selection";
import { record } from "@/features/sales/metrics";
import { thumbnail } from "@/features/studio/manifest";
import { useState, useEffect, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Monitor,
  Smartphone,
  Tablet,
} from "lucide-react";
import { templateService } from "@/services/catalog";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { CATEGORIES } from "@/config/site";
import { ErrorState, Skeleton } from "@/components/shared";
import { cn } from "@/lib/utils";
import InvitationRenderer from "@/features/invitation-runtime/InvitationRenderer";
import { demoContentFor } from "@/features/invitation-runtime/demo";
import { TierBadge } from "@/features/packages/TierBadge";
import { TIER_LABEL, packageByCode } from "@/features/packages/tiers";
import { formatIDR } from "@/lib/format";

const CAPS: Record<string, string> = {
  music: "Musik latar",
  video: "Video",
  story: "Kisah perjalanan",
  rsvp: "RSVP",
  guestbook: "Buku tamu",
  gift: "Amplop digital",
};

export function TemplateDetail() {
  const { slug } = useParams();
  const q = useQuery({
    queryKey: ["template", slug],
    queryFn: () => templateService.bySlug(slug!),
    retry: false,
  });
  const [params, setParams] = useSearchParams();
  if (q.isError)
    return (
      <div className="mx-auto max-w-3xl px-5 py-20">
        <ErrorState message="Template tidak ditemukan." />
      </div>
    );
  const t = q.data;
  const links = t && linksFor(t, params.get("event"));
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
      <Link
        to={links ? "/categories/" + links.event.slug : "/templates"}
        className="inline-flex items-center gap-1.5 text-sm text-charcoal/70 hover:text-charcoal"
        data-testid="detail-back"
      >
        <ArrowLeft className="h-4 w-4" /> Katalog
      </Link>
      <div className="mt-8 grid gap-12 lg:grid-cols-[1.1fr_1fr]">
        {t ? (
          <img
            src={thumbnail(t, 1000, links?.event.id)}
            alt={`Template ${t.name}`}
            className="aspect-[4/5] w-full object-cover"
          />
        ) : (
          <Skeleton className="aspect-[4/5]" />
        )}
        <div>
          <div className="flex items-center gap-3">
            <p className="label-caps">{t ? t.style : "Template"}</p>
            {t && <TierBadge tier={t.tier} testId="detail-tier" />}
          </div>
          <h1
            data-testid="detail-title"
            className="mt-3 font-heading text-5xl tracking-tight"
          >
            {t?.name ?? "…"}
          </h1>
          {t && links && (
            <div
              className="mt-4 flex flex-wrap gap-2"
              role="group"
              aria-label="Jenis acara"
            >
              {CATEGORIES.filter((c) => t.categoryIds.includes(c.id)).map(
                (c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={links.event.id === c.id}
                    onClick={() =>
                      setParams({ event: c.slug }, { replace: true })
                    }
                    className="border px-3 py-2 text-xs aria-pressed:bg-charcoal aria-pressed:text-ivory"
                  >
                    {c.name}
                  </button>
                ),
              )}
            </div>
          )}
          <p className="mt-6 max-w-lg leading-relaxed text-charcoal/75">
            Template ini menyusun sampul personal, informasi acara, galeri,
            RSVP, dan ucapan tamu dalam satu alur yang mengalir. Coba nama dan
            tanggal acara di pratinjau tanpa perlu membuat akun.
          </p>
          {t && (
            <p
              className="mt-6 max-w-lg border-l-2 border-olive/60 bg-white/60 px-4 py-3 text-sm"
              data-testid="detail-tier-note"
            >
              Paket minimum <strong>{TIER_LABEL[t.tier]}</strong> (mulai{" "}
              {formatIDR(packageByCode(t.tier).price)}).{" "}
              {t.tier === "essential"
                ? "Tersedia di semua paket."
                : packageByCode(t.tier).experience}
            </p>
          )}
          <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-charcoal/10 pt-6 text-sm">
            {t && (
              <div>
                <dt className="text-charcoal/60">Galeri dan check-in</dt>
                <dd className="mt-1">
                  {packageByCode(t.tier).photoLimit} foto ·{" "}
                  {packageByCode(t.tier).qrLimit
                    ? packageByCode(t.tier).qrLimit + " QR"
                    : "Tanpa QR"}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-charcoal/50">Palet</dt>
              <dd className="mt-1 flex gap-1.5">
                {t?.palette.map((p) => (
                  <span
                    key={p}
                    className="h-5 w-5 rounded-full border border-charcoal/15"
                    style={{ background: p }}
                  />
                ))}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-charcoal/50">Kemampuan</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {t?.capabilities
                  .filter(
                    (c) =>
                      t.tier !== "essential" ||
                      !["gift", "video", "story"].includes(c),
                  )
                  .map((c) => (
                    <span
                      key={c}
                      className="border border-charcoal/15 px-2 py-1 text-xs"
                    >
                      {CAPS[c] ?? c}
                    </span>
                  ))}
              </dd>
            </div>
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to={links?.preview ?? "/templates"}
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 bg-charcoal px-6 text-ivory hover:bg-charcoal/90",
              )}
              data-testid="detail-preview-btn"
            >
              Pratinjau langsung
            </Link>
            {t && (
              <Link
                to={links!.start}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-12 border-charcoal/25 bg-transparent px-6",
                )}
                data-testid="detail-use-btn"
              >
                Gunakan desain
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const DEVICES = {
  mobile: { w: 390, h: 760, icon: Smartphone, label: "Ponsel" },
  tablet: { w: 768, h: 900, icon: Tablet, label: "Tablet" },
  desktop: { w: 1200, h: 760, icon: Monitor, label: "Desktop" },
} as const;
type Device = keyof typeof DEVICES;

export function DeviceFrame({
  device,
  src,
  children,
  trial,
}: {
  trial?: Trial;
  device: Device;
  src?: string;
  children?: React.ReactNode;
}) {
  const d = DEVICES[device];
  const frame = useRef<HTMLIFrameElement>(null);
  function send(data?: Trial) {
    if (data)
      frame.current?.contentWindow?.postMessage(
        { type: "ryne:trial", data },
        location.origin,
      );
  }
  useEffect(() => {
    const ready = (e: MessageEvent) => {
      if (
        e.origin === location.origin &&
        e.source === frame.current?.contentWindow &&
        e.data === "ryne:ready"
      )
        send(trial);
    };
    window.addEventListener("message", ready);
    send(trial);
    return () => window.removeEventListener("message", ready);
  }, [trial]);
  return (
    <div
      className="mx-auto overflow-hidden border-[8px] border-charcoal bg-white shadow-xl"
      style={{
        width: `min(${d.w}px, 100%)`,
        height: `min(${d.h}px, 78vh)`,
        borderRadius: device === "desktop" ? 12 : 32,
      }}
      data-testid={`device-frame-${device}`}
    >
      {src ? (
        // Isolated iframe: template runtime never shares the dashboard component tree.
        <iframe
          ref={frame}
          title="Pratinjau undangan"
          src={src}
          className="h-full w-full border-0"
          sandbox="allow-scripts allow-same-origin allow-popups"
          loading="lazy"
        />
      ) : (
        <div className="relative h-full overflow-y-auto">{children}</div>
      )}
    </div>
  );
}

export function DeviceSwitcher({
  value,
  onChange,
  testPrefix = "device",
}: {
  value: Device;
  onChange: (d: Device) => void;
  testPrefix?: string;
}) {
  return (
    <div
      className="inline-flex border border-current/20"
      role="group"
      aria-label="Ukuran pratinjau"
    >
      {(Object.keys(DEVICES) as Device[]).map((k) => {
        const D = DEVICES[k];
        return (
          <button
            key={k}
            type="button"
            onClick={() => onChange(k)}
            aria-pressed={value === k}
            aria-label={D.label}
            data-testid={`${testPrefix}-${k}`}
            className={cn(
              "flex h-9 w-10 items-center justify-center transition-colors",
              value === k ? "bg-current/10" : "opacity-60 hover:opacity-100",
            )}
          >
            <D.icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}

export function TemplatePreview() {
  const { slug } = useParams();
  const [device, setDevice] = useState<Device>("mobile");
  const [full, setFull] = useState(false);
  const q = useQuery({
    queryKey: ["template", slug],
    queryFn: () => templateService.bySlug(slug!),
    retry: false,
  });
  const [params] = useSearchParams();
  const [trial, setTrial] = useState(emptyTrial);
  const event = params.get("event");
  const templateId = q.data?.id;
  useEffect(() => {
    if (templateId) record("preview");
  }, [templateId]);
  if (q.isError) return <ErrorState message="Template tidak ditemukan." />;
  if (!q.data) return <Skeleton className="h-96" />;
  const links = linksFor(q.data, event);
  return (
    <div className="min-h-svh bg-[#E9E6DD] text-charcoal">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/10 bg-ivory px-4 py-3 sm:px-6">
        <Link
          to={links.detail}
          className="inline-flex items-center gap-1.5 text-sm"
          data-testid="preview-back"
        >
          <ArrowLeft className="h-4 w-4" /> Detail
        </Link>
        <p
          className="flex flex-wrap items-center gap-2 font-heading text-lg"
          data-testid="preview-template-name"
        >
          {q.data.name}
          <TierBadge tier={q.data.tier} testId="preview-tier" />
        </p>
        <div className="flex items-center gap-2">
          <DeviceSwitcher
            value={device}
            onChange={setDevice}
            testPrefix="preview-device"
          />
          <button
            type="button"
            onClick={() => setFull((f) => !f)}
            className="hidden h-9 w-9 items-center justify-center border border-charcoal/20 sm:flex"
            aria-label={full ? "Tutup layar penuh" : "Layar penuh"}
            data-testid="preview-fullscreen"
          >
            {full ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
        <a
          className="bg-charcoal px-4 py-2 text-sm text-ivory lg:hidden"
          href="#coba"
          onClick={() => setFull(false)}
        >
          Coba nama Anda
        </a>
      </div>
      <div
        className={cn(
          "mx-auto grid max-w-[1660px] items-start gap-6 px-3 py-5 sm:px-6",
          !full && "lg:grid-cols-[minmax(0,1fr)_22rem]",
        )}
      >
        <div id="pratinjau" className="min-w-0 scroll-mt-3">
          <DeviceFrame
            device={device}
            trial={trial}
            src={`/render/template/${slug}?event=${links.event.slug}`}
          />
          <a
            className="mt-4 block text-center text-sm underline lg:hidden"
            href="#coba"
          >
            Ubah nama, tanggal dan foto
          </a>
        </div>
        <div
          id="coba"
          className={cn("mx-auto w-full min-w-0 max-w-md", full && "hidden")}
        >
          <TryDesign
            template={q.data}
            eventSlug={event}
            value={trial}
            change={setTrial}
          />
          <a
            className="mt-4 block text-center text-sm underline lg:hidden"
            href="#pratinjau"
          >
            Kembali ke pratinjau
          </a>
        </div>
      </div>
    </div>
  );
}

export function RenderTemplate() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const [trial, setTrial] = useState<Trial>();
  useEffect(() => {
    if (parent === window) return;
    const receive = (e: MessageEvent) => {
      if (
        e.origin === location.origin &&
        e.source === parent &&
        e.data?.type === "ryne:trial"
      )
        setTrial(e.data.data);
    };
    window.addEventListener("message", receive);
    parent.postMessage("ryne:ready", location.origin);
    return () => window.removeEventListener("message", receive);
  }, []);
  const q = useQuery({
    queryKey: ["template-render", slug],
    queryFn: () => templateService.preview(slug!),
    retry: false,
  });
  if (!q.data) return null;
  return (
    <InvitationRenderer
      content={demoContentFor(q.data, params.get("event"), trial)}
      mode="preview"
      guestName="Nama Tamu"
    />
  );
}
