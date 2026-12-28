import {CustomerBackground} from "@/features/studio/LayerControls";
import { useSession } from "@/hooks/useSession";
import {adjustments} from "@/features/invitations/design";
import {familyFor,thumbnail} from "@/features/studio/manifest";
import { SongPicker } from "@/features/media/SongPicker";
import { planFor,limit } from "@/features/shop/rules";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Undo2, Redo2, Eye, Send, Save, Check, Loader2, AlertCircle, Image, Type, Users, CalendarDays, Camera, Music, BookOpen, Shirt, CreditCard, Phone, MessageSquareQuote, Palette, ListOrdered, CheckSquare, BookMarked, Link2, Lock, LayoutTemplate, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { Input } from "@/components/ui/input";
import { useInvitation } from "@/features/invitations/hooks";
import { invitationService } from "@/services/invitations";
import { EDITOR_SCHEMA, setPath } from "@/features/editor/schema";
import { FieldRenderer } from "@/features/editor/FieldRenderer";
import InvitationRenderer from "@/features/invitation-runtime/InvitationRenderer";
import { DeviceFrame, DeviceSwitcher } from "@/pages/public/TemplatePages";
import { CopyButton, ErrorState, Logo } from "@/components/shared";
import { useTheme } from "@/hooks/useTheme";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { templateService } from "@/services/catalog";
import { PackageDialog, TierBadge } from "@/features/packages/components";
import { TIER_LABEL, TIER_ORDER, canUseTemplate, effectivePackage, packageByCode, type TierCode } from "@/features/packages/tiers";
import { cn } from "@/lib/utils";
import type { InvitationContent, Template } from "@/types";

const AUTOSAVE_MS = 4000;
const ICONS: Record<string, LucideIcon> = { cover: Image, opening: Type, couple: Users, schedule: CalendarDays, gallery: Camera, music: Music, story: BookOpen, dresscode: Shirt, gift: CreditCard, contact: Phone, closing: MessageSquareQuote, design: Palette, sections: ListOrdered, template: LayoutTemplate, rsvp: CheckSquare, guestbook: BookMarked, sharing: Link2 };
type SaveState = "saved" | "dirty" | "saving" | "error";
type MobileMode = "preview" | "content" | "design" | "settings";

export default function Editor() {
  const { id } = useParams();
  const inv = useInvitation(id);
  const session = useSession();
  if (inv.isError || (inv.data && inv.data.ownerId!==session?.userId)) return <div className="p-10"><ErrorState message="Undangan tidak ditemukan." /></div>;
  if (!inv.data) return <div className="flex h-svh items-center justify-center"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  return <EditorWorkspace blocked={!!inv.data.templateBlocked} key={[inv.data.id,inv.data.packageCode,inv.data.templateId,inv.data.templateBlocked].join("/")} invId={inv.data.id} initial={inv.data.content} title={inv.data.title} slug={inv.data.slug} packageCode={inv.data.packageCode} paid={inv.data.paid} templateId={inv.data.templateId} categoryId={inv.data.categoryId} />;
}

// Package-gated editor areas (production: backend enforces entitlements too).
const SECTION_ENTITLEMENT: Record<string, string> = { story: "story", gift: "gift" };
const FIELD_ENTITLEMENT: Record<string, string> = { videoUrl: "video" };
const minTierFor = (ent: string): TierCode => TIER_ORDER.find((c) => packageByCode(c).entitlements[ent]) ?? "infinity";

function EditorWorkspace({ blocked, invId, initial, title: initialTitle, slug, packageCode, paid, templateId, categoryId }: { blocked:boolean; invId: string; initial: InvitationContent; title: string; slug: string; packageCode: TierCode | null; paid: boolean; templateId: string; categoryId: string }) {
  const qc = useQueryClient();
  const nav = useNavigate();
  const { theme } = useTheme();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [content, setContent] = useState(initial);
  const [past, setPast] = useState<InvitationContent[]>([]);
  const [future, setFuture] = useState<InvitationContent[]>([]);
  const [active, setActive] = useState(blocked?"template":"cover");
  const [device, setDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");
  const [mobileMode, setMobileMode] = useState<MobileMode>(blocked?"design":"content");
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [initialSnapshot]=useState(()=>JSON.stringify([initialTitle,initial]));
  const lastSaved=useRef(initialSnapshot);
  const latestTitle=useRef(title);
  latestTitle.current=title;
  const inflight = useRef<Promise<boolean> | null>(null);
  const latest = useRef(content);
  latest.current = content;
  const pkgCode = effectivePackage(packageCode);
  const item=useInvitation(invId).data;const plan = item?planFor(item):packageByCode(pkgCode);
  const photoLimit = item?limit(item):plan.photoLimit;
  const [pkgDialog, setPkgDialog] = useState<{ target?: TierCode } | null>(null);
  const isLocked = (ent?: string) => !!ent && !plan.entitlements[ent];
  const tpls = useQuery({ queryKey:["templates","published"],queryFn:templateService.published });
  const currentTemplateId=templateId;
  const changeTemplate = useMutation({
    mutationFn: async (t:Template)=>{
      if(!(await save()))throw Error("Tunggu hingga perubahan tersimpan.");
      return invitationService.updateDraftSetup(invId,{templateId:t.id});
    },
    onSuccess: (_inv, t) => {
      qc.setQueryData(["invitation",invId], _inv);
      qc.invalidateQueries({ queryKey: ["invitations"] });
      toast.success(`Template diganti ke ${t.name}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const save = useCallback(async (explicit = false) => {
    if(inflight.current && !(await inflight.current)) return false;
    const draft=latest.current;
    const name=latestTitle.current;
    const snapshot=JSON.stringify([name,draft]);
    if(snapshot===lastSaved.current){
      if(explicit) toast.info("Tidak ada perubahan untuk disimpan");
      setSaveState("saved");
      return true;
    }
    if(inflight.current) return false;
    setSaveState("saving");
    const task=(async()=>{
      try{
        const saved=await invitationService.saveDraft(invId,{templateId,title:name,content:draft});
        lastSaved.current=snapshot;
        qc.setQueryData(["invitation",invId],saved);
        void qc.invalidateQueries({queryKey:["invitations"]});
        const upToDate=JSON.stringify([latestTitle.current,latest.current])===snapshot;
        setSaveState(upToDate?"saved":"dirty");
        if(explicit && upToDate) toast.success("Draf tersimpan");
        return upToDate;
      }catch(error){
        setSaveState("error");
        toast.error(error instanceof Error ? error.message : "Gagal menyimpan draf.");
        return false;
      }
    })();
    inflight.current=task;
    try{return await task;} finally{inflight.current=null;}
  }, [invId,qc,templateId]);

  const leave = async (url:string) => {
    if(await save()) nav(url);
  };
  const openPackages = async (target?:TierCode) => {
    if(await save()) setPkgDialog({target});
  };

  // Debounced autosave after meaningful changes — never per keystroke.
  useEffect(() => {
    if (saveState !== "dirty") return;
    const t = setTimeout(() => { void save(); }, AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [content, title, saveState, save]);

  // Best effort on tab hide. Warn before discarding an unsaved draft.
  useEffect(() => {
    const onHide = () => { if (document.hidden) void save(); };
    document.addEventListener("visibilitychange", onHide);
    const warn = (event:BeforeUnloadEvent) => {
      if(JSON.stringify([latestTitle.current,latest.current])!==lastSaved.current){ event.preventDefault(); event.returnValue=true; }
    };
    window.addEventListener("beforeunload",warn);
    return () => {document.removeEventListener("visibilitychange", onHide);window.removeEventListener("beforeunload",warn);};
  }, [save]);

  const lastEdit = useRef({ path: "", at: 0 });
  const onChange = useCallback((path: string, value: unknown) => {
    const now = Date.now();
    // Batch rapid consecutive edits of the SAME field (typing) into one undo step.
    const batch = lastEdit.current.path === path && now - lastEdit.current.at < 800;
    lastEdit.current = { path, at: now };
    const prev = latest.current;
    if (!batch) { setPast((p) => [...p.slice(-49), prev]); setFuture([]); }
    latest.current = setPath(prev, path, value);
    setContent(latest.current);
    setSaveState("dirty");
  }, []);

  const undo = () => { if (!past.length) return; lastEdit.current = { path: "", at: 0 }; setFuture((f) => [content, ...f]); setContent(past[past.length - 1]); setPast((p) => p.slice(0, -1)); setSaveState("dirty"); };
  const redo = () => { if (!future.length) return; setPast((p) => [...p, content]); setContent(future[0]); setFuture((f) => f.slice(1)); setSaveState("dirty"); };



  const goPublish = () => leave(paid ? `/app/invitations/${invId}/publish` : `/checkout?invitation=${invId}`);

  const section = EDITOR_SCHEMA.find((s) => s.id === active);
  const sharing = active === "sharing";
  const templatePanel = active === "template";
  const NAV = [...EDITOR_SCHEMA, { id: "template", title: "Ganti template", group: "design" as const }, { id: "sharing", title: "URL & berbagi", group: "settings" as const }];
  const sectionLocked = isLocked(SECTION_ENTITLEMENT[active]);
  const forCategory = (tpls.data ?? []).filter((t) => t.categoryIds.includes(categoryId) || t.id === currentTemplateId);
  const groups: { key: MobileMode; label: string }[] = [{ key: "preview", label: "Pratinjau" }, { key: "content", label: "Konten" }, { key: "design", label: "Desain" }, { key: "settings", label: "Pengaturan" }];

  const SaveIndicator = (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground" data-testid="editor-save-status" aria-live="polite">
      {saveState === "saved" && <><Check className="h-3.5 w-3.5 text-success" />Tersimpan</>}
      {saveState === "dirty" && <><span className="h-1.5 w-1.5 rounded-full bg-warning" />Perubahan belum disimpan</>}
      {saveState === "saving" && <><Loader2 className="h-3.5 w-3.5 animate-spin" />Menyimpan…</>}
      {saveState === "error" && <><AlertCircle className="h-3.5 w-3.5 text-destructive" />Gagal menyimpan</>}
    </span>
  );

  const sectionNav = (filter?: MobileMode) => (
    <ul className="space-y-0.5">
      {NAV.filter((s) => !filter || s.group === filter).map((s) => {
        const I = ICONS[s.id] ?? Type;
        const locked = isLocked(SECTION_ENTITLEMENT[s.id]);
        return (
          <li key={s.id}>
            <button type="button" disabled={blocked && s.id!=="template"} onClick={() => setActive(s.id)} data-testid={`editor-section-${s.id}`} aria-current={active === s.id}
              className={cn("flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm", active === s.id ? "bg-accent font-medium text-accent-foreground" : "text-foreground/75 hover:bg-muted")}>
              <I className="h-4 w-4 shrink-0" />{s.title}
              {locked && <Lock className="ml-auto h-3.5 w-3.5 text-muted-foreground" aria-label="Terkunci" data-testid={`editor-section-lock-${s.id}`} />}
            </button>
          </li>
        );
      })}
    </ul>
  );

  const inspector = (
    <div className="space-y-5" data-testid="editor-inspector">
      {blocked&&<p role="alert" className="rounded border p-3 text-sm">Desain lama tidak sesuai dengan paket {TIER_LABEL[pkgCode]}. Pilih desain yang tersedia atau naikkan paket. Isi acara tetap tersimpan.</p>}
      <div>
        <p className="label-caps">Pengaturan bagian</p>
        <h2 className="mt-1 text-base font-semibold">{sharing ? "URL & berbagi" : templatePanel ? "Ganti template" : section?.title}</h2>
      </div>
      {sectionLocked && (
        <div className="border border-border bg-muted/60 p-3 text-xs" data-testid="editor-locked-notice">
          <p className="flex items-center gap-1.5 font-medium"><Lock className="h-3.5 w-3.5" />Tersedia mulai paket {TIER_LABEL[minTierFor(SECTION_ENTITLEMENT[active])]}</p>
          <p className="mt-1 text-muted-foreground">Paket {plan.name} belum mencakup bagian ini. Isian dapat dilihat namun tidak dapat diubah.</p>
          <Button size="xs" className="mt-2" onClick={() => void openPackages(minTierFor(SECTION_ENTITLEMENT[active]))} data-testid="editor-locked-upgrade">{paid ? "Naik paket" : "Ganti paket"}</Button>
        </div>
      )}
      {active === "gallery" && (
        <p className="text-xs text-muted-foreground" data-testid="editor-photo-limit">Batas galeri paket {plan.name}: <strong className="text-foreground">{photoLimit} foto</strong>{pkgCode !== "infinity" && <> · <button type="button" className="text-olive underline underline-offset-2" onClick={() => void openPackages()} data-testid="editor-photo-limit-upgrade">tambah batas</button></>}</p>
      )}
      {section?.notice && <p className="border-l-2 border-warning bg-warning/10 px-3 py-2 text-xs text-warning" data-testid="editor-section-notice">{section.notice}</p>}
      {sharing ? (
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">Alamat undangan publik:</p>
          <code className="block truncate border border-border bg-muted px-3 py-2 font-mono text-xs">{location.origin}/u/{slug}</code>
          <CopyButton value={`${location.origin}/u/${slug}`} testId="editor-copy-url" />
          <p className="text-xs text-muted-foreground">Tautan personal per tamu dibuat dari menu Tamu.</p>
        </div>
      ) : templatePanel ? (
        <div className="space-y-4" data-testid="editor-template-panel">
          <p className="text-xs text-muted-foreground">Nama, jadwal, foto pribadi, dan kuota paket tetap sama saat desain berganti. Warna dan jenis huruf mengikuti desain baru.</p>
          {tpls.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          <div className="grid grid-cols-2 gap-3">
            {[...forCategory].sort((a, b) => Number(!canUseTemplate(pkgCode, a)) - Number(!canUseTemplate(pkgCode, b))).map((t) => {
              const current = !blocked && t.id === currentTemplateId;
              const locked = !canUseTemplate(pkgCode, t) && !current;
              return (
                <div key={t.id} data-testid={`editor-template-${t.slug}`} className={cn("border p-1.5", current ? "border-olive" : "border-border")}>
                  <button type="button" disabled={current || changeTemplate.isPending} onClick={() => (locked ? void openPackages(t.tier) : changeTemplate.mutate(t))}
                    data-testid={locked ? `editor-template-locked-${t.slug}` : `editor-template-pick-${t.slug}`} className="block w-full text-left disabled:cursor-default">
                    <div className="relative">
                      <img src={thumbnail(t,240,categoryId)} alt="" className={cn("aspect-[4/3] w-full object-cover", locked && "brightness-[0.82] saturate-[0.7]")} loading="lazy" />
                      <span className="absolute top-1 left-1"><TierBadge tier={t.tier} locked={locked} /></span>
                    </div>
                    <p className="mt-1.5 truncate text-xs font-medium">{t.name}</p>
                    <p className="text-xs">{t.manifest?.scene==="aurora-film"?"Film panorama":familyFor(t.tier)==="game" ? (t.tier==="infinity"?"Jelajah taman":"Peta bintang"):"Undangan gulir"}</p>
                    <p className="text-[0.65rem] text-muted-foreground">{current ? "Dipakai sekarang" : locked ? `Naik ke ${TIER_LABEL[t.tier]}` : "Gunakan"}</p>
                  </button>
                  <Link className="text-xs underline" target="_blank" rel="noopener" to={"/preview/"+t.slug}>{locked?"Lihat demo":"Pratinjau"}</Link>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <fieldset disabled={sectionLocked} className={cn("space-y-5", sectionLocked && "pointer-events-none opacity-50")} data-testid="editor-fields">
          {section?.id==="cover" && <>
            {familyFor(content.theme.master??"essential", content.theme.scene)==="game" && <p className="rounded-lg bg-muted p-3 text-sm" data-testid="game-guide">
              {content.theme.master==="infinity"?"Tamu bisa berjalan di taman atau mengetuk lokasi.":"Tamu bisa mengetuk bintang di peta."} Bagian yang aktif otomatis muncul di menu. Tamu juga bisa langsung membaca undangan tanpa bermain.
            </p>}
            {adjustments.map(([key,label,min,max,fallback])=>{
              if(pkgCode==="essential" && (key==="blur"||key==="glare"))return null;
              const value=content.theme[key]??fallback;
              return <label key={key} className="block text-sm">{label} · {value}{key==="blur"?" px":"%"}<input className="block w-full accent-olive" type="range" min={min} max={max} value={value} onChange={e=>onChange("theme."+key,e.target.valueAsNumber)}/></label>
            })}
          </>}
          {section && pkgCode!=="essential" && <CustomerBackground content={content} section={section.id} onChange={onChange}/>}
          {section?.fields.map((f) => {
            if(f.path==="music.title")return null;
            if(f.type==="audio")return <SongPicker key={invId} allow={pkgCode!=="essential"} music={content.music} change={m=>onChange("music",m)}/>;
            const fieldLocked = isLocked(FIELD_ENTITLEMENT[f.path]);
            const node = <FieldRenderer key={f.path} field={f} root={content as unknown as Record<string, unknown>} fullContent={content as unknown as Record<string, unknown>} onChange={onChange} photoLimit={photoLimit} />;
            return fieldLocked ? (
              <div key={f.path} className="space-y-2" data-testid={`editor-field-locked-${f.path.replace(/\./g, "-")}`}>
                <fieldset disabled className="pointer-events-none opacity-50">{node}</fieldset>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="h-3 w-3" />Video tersedia mulai paket {TIER_LABEL[minTierFor(FIELD_ENTITLEMENT[f.path])]}.
                  <button type="button" className="pointer-events-auto text-olive underline underline-offset-2" onClick={() => void openPackages(minTierFor(FIELD_ENTITLEMENT[f.path]))} data-testid="editor-video-upgrade">Buka</button></p>
              </div>
            ) : node;
          })}
        </fieldset>
      )}
    </div>
  );

  const preview = (
    <div className="flex h-full flex-col items-center overflow-auto bg-muted p-4 lg:p-6">
      <DeviceFrame device={device}><InvitationRenderer content={content} mode="preview" guestName="Nama Tamu" compact skipCover /></DeviceFrame>
    </div>
  );

  return (
    <div className={cn(theme === "dark" && "dark")}>
      <div inert={changeTemplate.isPending} className="flex h-svh flex-col bg-background text-foreground">
        {/* Toolbar */}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-4">
          <button type="button" onClick={()=>void leave(`/app/invitations/${invId}`)} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label="Kembali" data-testid="editor-back"><ArrowLeft className="h-4 w-4" /></button>
          <div className="hidden lg:block" onClickCapture={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();void leave("/app");}}}><Logo to="/app" /></div>
          <Input disabled={blocked} value={title} onChange={(e) => {setTitle(e.target.value);setSaveState("dirty");}} onBlur={()=>{if(!title.trim())setTitle(initialTitle);}} aria-label="Nama undangan" className="h-8 max-w-[11rem] border-transparent bg-transparent font-medium shadow-none hover:border-border sm:max-w-xs" data-testid="editor-title-input" />
          {isDesktop && SaveIndicator}
          <button type="button" onClick={() => void openPackages()} className="hidden items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground sm:flex" data-testid="editor-package-btn" title={paid ? "Naik paket" : "Ganti paket"}>
            {<TierBadge tier={pkgCode} testId="editor-package-tier" />}{pkgCode !== "infinity" && <span className="underline underline-offset-2">{paid ? "Naik paket" : "Ganti"}</span>}
          </button>
          <div className="ml-auto flex items-center gap-1">
            <Button size="icon-sm" variant="ghost" onClick={undo} disabled={!past.length} aria-label="Urungkan" data-testid="editor-undo"><Undo2 className="h-4 w-4" /></Button>
            <Button size="icon-sm" variant="ghost" onClick={redo} disabled={!future.length} aria-label="Ulangi" data-testid="editor-redo"><Redo2 className="h-4 w-4" /></Button>
            {isDesktop && <div className="mx-1"><DeviceSwitcher value={device} onChange={setDevice} testPrefix="editor-device" /></div>}
            {isDesktop && <Button size="sm" variant="ghost" onClick={() => void save(true)} data-testid="editor-save-btn"><Save className="h-4 w-4" />Simpan</Button>}
            <button type="button" onClick={() => void leave(`/app/invitations/${invId}/preview`)} className={cn(buttonVariants({ size: "sm", variant: "outline" }), "hidden sm:inline-flex")} data-testid="editor-preview-btn"><Eye className="h-4 w-4" />Pratinjau</button>
            <Button size="sm" disabled={blocked} onClick={() => void goPublish()} aria-label={paid?"Publikasikan":"Bayar & publikasi"} data-testid="editor-publish-btn"><Send className="h-4 w-4" /><span className="hidden sm:inline">{paid ? "Publikasikan" : "Bayar & publikasi"}</span></Button>
          </div>
        </header>

        {/* Desktop: three panels */}
        {isDesktop ? (
        <div className="grid min-h-0 flex-1 grid-cols-[15rem_1fr_22rem]">
          <aside className="overflow-y-auto border-r border-border p-3" aria-label="Navigasi bagian">
            <p className="mb-2 px-3 text-[0.65rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase">Struktur undangan</p>
            {sectionNav()}
          </aside>
          <main className="min-h-0">{preview}</main>
          <aside className="overflow-y-auto border-l border-border bg-card p-5">{inspector}</aside>
        </div>

        ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">{SaveIndicator}<Button size="xs" variant="outline" onClick={() => void save(true)} data-testid="editor-save-btn-mobile">Simpan</Button></div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {mobileMode === "preview" ? preview : (
              <div className="space-y-5 p-4">
                <div className="-mx-4 overflow-x-auto px-4"><div className="flex gap-1.5">
                  {NAV.filter((s) => s.group === mobileMode).map((s) => (
                    <button key={s.id} type="button" disabled={blocked && s.id!=="template"} onClick={() => setActive(s.id)} data-testid={`editor-mobile-section-${s.id}`} className={cn("shrink-0 border px-3 py-1.5 text-xs", active === s.id ? "border-foreground bg-foreground text-background" : "border-border")}>{s.title}</button>
                  ))}
                </div></div>
                {inspector}
              </div>
            )}
          </div>
          <nav className="grid shrink-0 grid-cols-4 border-t border-border" aria-label="Mode editor">
            {groups.map((g) => (
              <button key={g.key} type="button" disabled={blocked&&g.key!=="design"} onClick={() => { setMobileMode(g.key); if(blocked)setActive("template"); else if (g.key !== "preview") setActive(EDITOR_SCHEMA.find((s) => s.group === g.key)?.id ?? "sharing"); }}
                data-testid={`editor-mode-${g.key}`} aria-pressed={mobileMode === g.key}
                className={cn("py-3 text-xs", mobileMode === g.key ? "font-semibold text-olive" : "text-muted-foreground")}>{g.label}</button>
            ))}
          </nav>
        </div>
        )}
      </div>
      {pkgDialog && <PackageDialog invitationId={invId} open onOpenChange={(o) => !o && setPkgDialog(null)} target={pkgDialog.target} />}
    </div>
  );
}
