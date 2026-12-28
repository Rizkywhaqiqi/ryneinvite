import {missingDetails} from "@/features/invitations/readiness";
import {Tools} from "@/features/shop/Tools"
import { useState, type ReactNode } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import {
  PageHeader,
  CopyButton,
  StatBlock,
  StatusBadge,
} from "@/components/shared";
import { useInvitation, useMyInvitations } from "@/features/invitations/hooks";
import InvitationRenderer from "@/features/invitation-runtime/InvitationRenderer";
import { PackageDialog, TierBadge } from "@/features/packages/components";
import { useSession } from "@/hooks/useSession";
import { formatDate } from "@/lib/format";
import { invitationService } from "@/services/invitations";
import { rsvpService } from "@/services/guests";
import type { Invitation } from "@/types";
import { publicUrl } from "@/features/invitations/publicUrl";

const base = "/app/invitations/";
const tabs = [
  ["", "Ringkasan"],
  ["editor", "Editor"],
  ["preview", "Pratinjau"],
  ["publish", "Publikasi"],
  ["guests", "Tamu"],
  ["rsvp", "RSVP"],
  ["guestbook", "Buku tamu"],
  ["analytics", "Analitik"],
];
export function InvitationSubnav({ id }: { id: string }) {
  return (
    <nav
      className="my-5 flex flex-wrap gap-4 border-b pb-3 text-sm"
      aria-label="Undangan"
    >
      {tabs.map(([path, label]) => (
        <NavLink
          end
          key={path}
          to={base + id + (path ? "/" + path : "")}
          className={({ isActive }) =>
            isActive
              ? "font-semibold underline underline-offset-4"
              : "text-muted-foreground"
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
function List({
  title,
  target = "",
  dashboard = false,
}: {
  title: string;
  target?: string;
  dashboard?: boolean;
}) {
  const q = useMyInvitations();
  const [search, setSearch] = useState("");
  const all = q.data?.items ?? [];
  const rows = all.filter((i) =>
    i.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        actions={
          <Link className={buttonVariants()} to={base + "new"}>
            Buat undangan
          </Link>
        }
      />
      {dashboard && q.data && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatBlock label="Undangan" value={q.data.total} testId="total" />
          <StatBlock
            label="Dipublikasikan"
            value={all.filter((i) => i.status === "published").length}
            testId="published"
          />
          <StatBlock
            label="Kunjungan"
            value={all.reduce((n, i) => n + i.views, 0)}
            testId="views"
          />
        </div>
      )}
      {dashboard ? (
        <div className="flex justify-between">
          <h2 className="font-heading text-xl">Terakhir diperbarui</h2>
          <Link to="/app/invitations" className="underline">
            Lihat semua
          </Link>
        </div>
      ) : (
        <input
          type="search"
          className="w-full rounded border bg-background p-3"
          placeholder="Cari undangan"
          aria-label="Cari undangan"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      {q.isError ? (
        <p role="alert">Gagal mengambil undangan.</p>
      ) : q.isPending ? (
        <p>Memuat undangan…</p>
      ) : !rows.length ? (
        <p>{search ? "Tidak ada hasil." : "Belum ada undangan."}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.slice(0, dashboard ? 4 : rows.length).map((i) => (
            <Link
              key={i.id}
              className="space-y-3 rounded-xl border bg-card p-5 hover:border-olive"
              to={base + i.id + (target ? "/" + target : "")}
            >
              <StatusBadge status={i.status} />
              <h2 className="font-heading text-xl break-words">{i.title}</h2>
              {dashboard&&<p className="text-sm font-medium text-olive-dark dark:text-sand">{nextAction(i)}</p>}
              <p className="text-sm text-muted-foreground">
                {i.templateName} · {formatDate(i.updatedAt)}
                {i.expiresAt&&<span className="mt-1 block">Aktif sampai {formatDate(i.expiresAt)}{Date.parse(i.expiresAt)-Date.now()<30*86400000?" · Simpan arsip":""}</span>}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
function nextAction(i:Invitation){
  if(i.status==="expired"||i.status==="archived")return "Periksa arsip";
  if(i.revised)return "Tinjau perubahan sebelum terbit";
  if(i.status==="published")return "Bagikan tautan dan pantau RSVP";
  const missing=missingDetails(i.content);
  if(missing.length)return "Lengkapi "+missing.join(", ");
  return i.paid?"Siap diterbitkan":"Periksa pratinjau sebelum membayar";
}
export function Dashboard() {
  return <List title="Ringkasan" dashboard />;
}
export function InvitationsList() {
  return <List title="Undangan Saya" />;
}
export function InvitationPicker(p: { target: string; title: string }) {
  return <List {...p} />;
}
function Detail({ children }: { children: (i: Invitation) => ReactNode }) {
  const { id } = useParams(),
    q = useInvitation(id),
    s = useSession();
  if (q.isPending) return <p>Memuat undangan…</p>;
  if (!q.data || q.data.ownerId !== s?.userId)
    return <p role="alert">Undangan tidak tersedia.</p>;
  return (
    <>
      <PageHeader title={q.data.title} eyebrow={q.data.templateName} />
      <InvitationSubnav id={q.data.id} />
      {children(q.data)}
    </>
  );
}
export function InvitationOverview() {
  const [open, setOpen] = useState(false);
  return (
    <Detail>
      {(i) => (
        <section className="space-y-5 rounded-xl border bg-card p-6">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={i.status} />
            {i.packageCode && <TierBadge tier={i.packageCode} />}
            {(!i.paid || i.packageCode !== "infinity") && (
              <Button variant="outline" onClick={() => setOpen(true)}>
                {i.paid ? "Naik paket" : "Ganti paket"}
              </Button>
            )}
          </div>
          <p>
            {i.paid ? "Lunas" : "Belum dibayar"}
            {i.expiresAt ? " · Berlaku hingga " + formatDate(i.expiresAt) : ""}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to={base + i.id + "/editor"} className={buttonVariants()}>
              Edit undangan
            </Link>
            <Link
              className={buttonVariants({ variant: "outline" })}
              to={
                i.paid
                  ? base + i.id + "/publish"
                  : "/checkout?invitation=" + i.id
              }
            >
              {i.paid ? "Kelola publikasi" : "Lanjut bayar"}
            </Link>
          </div>
          <p className="text-sm" data-testid="next-action">{nextAction(i)}</p>
          {i.status==="published"&&<Stats inv={i}/>}
          <Tools i={i}/>{i.status === "published" && <PublicLink inv={i} />}
          {open && (
            <PackageDialog invitationId={i.id} open onOpenChange={setOpen} />
          )}
        </section>
      )}
    </Detail>
  );
}
function PublicLink({ inv }: { inv: Invitation }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a className="break-all underline" href={publicUrl(inv)}>
        {publicUrl(inv)}
      </a>
      <CopyButton testId="copy-public-link" value={publicUrl(inv)} />
      <Link className="underline" to={base+inv.id+"/guests"}>Siapkan tautan personal</Link>
      <p className="w-full text-xs text-muted-foreground">Tautan umum dapat dibuka berulang kali tanpa memakai QR. Selama demo, tautan hanya berfungsi di browser ini.</p>
    </div>
  );
}
export function InvitationPreviewPage() {
  return (
    <Detail>
      {(i) => (
        <div className="relative mx-auto h-[75svh] max-w-md overflow-y-auto rounded-xl">
          <InvitationRenderer
            content={i.content}
            mode="preview"
            guestName="Nama Tamu"
            compact
          />
        </div>
      )}
    </Detail>
  );
}
export function PublishPage() {
  const qc = useQueryClient();
  const change = useMutation({
    mutationFn: async (i: Invitation) =>
      i.status === "published"&&!i.revised
        ? invitationService.unpublish(i.id)
        : invitationService.publish(i.id),
    onSuccess: (i) => {
      void qc.invalidateQueries({queryKey:["public-invitation",i.slug]});qc.setQueryData(["invitation", i.id], { ...i });
      void qc.invalidateQueries({ queryKey: ["invitations"] });
    },
  });
  return (
    <Detail>
      {(i) => {
        const missing=missingDetails(i.content);
        const live = i.status === "published";
        const action = live&&i.revised?"Terbitkan perubahan":live ? "Batalkan publikasi" : "Publikasikan";
        return (
          <section className="space-y-4 rounded-xl border bg-card p-6">
            <StatusBadge status={i.status} />
            <p className="text-sm">{i.expiresAt?"Masa aktif berakhir "+formatDate(i.expiresAt):"Masa aktif 180 hari dimulai saat pertama kali diterbitkan."}</p>
            {live ? (
              <PublicLink inv={i} />
            ) : (
              <p className="break-all">{publicUrl(i)}</p>
            )}
            {i.templateBlocked&&<p role="alert">Desain ini tidak tersedia di paket Anda. <Link className="underline" to={base+i.id+"/editor"}>Pilih desain lain</Link></p>}
            {missing.length>0&&(!live||i.revised)&&<p role="alert" className="text-sm">Lengkapi {missing.join(", ")} sebelum terbit. <Link className="underline" to={base+i.id+"/editor"}>Buka editor</Link></p>}
            {i.paid ? (
              <Button
                disabled={change.isPending||i.status==="expired"||((!live||i.revised)&&(i.templateBlocked||missing.length>0))}
                onClick={() => {
                  if (window.confirm(action + " undangan " + i.title + "?"))
                    change.mutate(i);
                }}
              >
                {action}
              </Button>
            ) : (
              <Link
                className={buttonVariants()}
                to={"/checkout?invitation=" + i.id}
              >
                Bayar untuk menerbitkan
              </Link>
            )}
            {change.error && <p role="alert">{change.error.message}</p>}
          </section>
        );
      }}
    </Detail>
  );
}
function Stats({ inv }: { inv: Invitation }) {
  const q = useQuery({
    queryKey: ["rsvp-summary", inv.id],
    queryFn: () => rsvpService.summary(inv.id),
  });
  if (!q.data)
    return (
      <p>{q.isError ? "Statistik tidak tersedia." : "Memuat statistik…"}</p>
    );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <StatBlock label="Kunjungan" value={inv.views} testId="views" />
      <StatBlock
        label="Tamu terdaftar"
        value={q.data.totalGuests}
        testId="guests"
      />
      <StatBlock
        label="Konfirmasi hadir"
        value={q.data.attending}
        testId="attending"
      />
      <StatBlock label="Jumlah kursi" value={q.data.seats} testId="seats" />
    </div>
  );
}
export function AnalyticsPage() {
  return <Detail>{(i) => <Stats inv={i} />}</Detail>;
}
