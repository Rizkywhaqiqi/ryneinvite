import {
  LayoutDashboard, Mail, PlusCircle, Sparkles, Users, BookOpen, Receipt, Gift, Wallet, Settings, LifeBuoy,
  ShieldCheck, Layers, FolderTree, Tag, CreditCard, Coins, Percent, Megaphone, Ticket, LineChart, FileText,
  Headphones, Activity, ToggleLeft, Plug, Lock, Server, Banknote, Calculator, Network, Handshake,
} from "lucide-react";
import { WorkspaceLayout, type NavGroup, type NavItem } from "./WorkspaceLayout";

const CUSTOMER_GROUPS: NavGroup[] = [
  {
    items: [
      { label: "Ringkasan", href: "/app", icon: LayoutDashboard, end: true, testId: "sidebar-link-dashboard" },
      { label: "Undangan Saya", href: "/app/invitations", icon: Mail, end: true, testId: "sidebar-link-invitations" },
      { label: "Buat Undangan", href: "/app/invitations/new", icon: PlusCircle, testId: "sidebar-link-create" },
      { label: "Template", href: "/app/templates", icon: Sparkles, testId: "sidebar-link-templates" },
      { label: "Tamu dan RSVP", href: "/app/guests", icon: Users, testId: "sidebar-link-guests" },
      { label: "Buku Tamu", href: "/app/guestbook", icon: BookOpen, testId: "sidebar-link-guestbook" },
      { label: "Pesanan", href: "/app/orders", icon: Receipt, testId: "sidebar-link-orders" },
    ],
  },
  {
    title: "Penghasilan",
    items: [
      { label: "Refer & Earn", href: "/app/referral", icon: Gift, testId: "sidebar-link-referral" },
      { label: "Saldo dan Pencairan", href: "/app/wallet", icon: Wallet, testId: "sidebar-link-wallet" },
    ],
  },
  {
    title: "Akun",
    items: [
      { label: "Pengaturan Akun", href: "/app/settings/profile", icon: Settings, testId: "sidebar-link-settings" },
      { label: "Bantuan", href: "/app/help", icon: LifeBuoy, testId: "sidebar-link-help" },
    ],
  },
];

const CUSTOMER_MOBILE: NavItem[] = [
  { label: "Ringkasan", href: "/app", icon: LayoutDashboard, end: true, testId: "nav-dashboard" },
  { label: "Undangan", href: "/app/invitations", icon: Mail, end: true, testId: "nav-invitations" },
  { label: "Buat", href: "/app/invitations/new", icon: PlusCircle, testId: "nav-create" },
  { label: "Referral", href: "/app/referral", icon: Gift, testId: "nav-referral" },
  { label: "Akun", href: "/app/settings/profile", icon: Settings, testId: "nav-settings" },
];

const ADMIN_GROUPS: NavGroup[] = [
  { items: [{ label: "Overview", href: "/admin", icon: ShieldCheck, end: true, testId: "admin-link-overview" }] },
  {
    title: "Operasional",
    items: [
      { label: "Pengguna", href: "/admin/users", icon: Users, testId: "admin-link-users" },
      { label: "Undangan", href: "/admin/invitations", icon: Mail, testId: "admin-link-invitations" },
      { label: "Template", href: "/admin/templates", icon: Layers, testId: "admin-link-templates" },
      { label: "Kategori", href: "/admin/categories", icon: FolderTree, testId: "admin-link-categories" },
      { label: "Paket", href: "/admin/packages", icon: Tag, testId: "admin-link-packages" },
      { label: "Pesanan", href: "/admin/orders", icon: Receipt, testId: "admin-link-orders" },
      { label: "Pembayaran", href: "/admin/payments", icon: CreditCard, testId: "admin-link-payments" },
    ],
  },
  {
    title: "Referral",
    items: [
      { label: "Referral", href: "/admin/referrals", icon: Network, testId: "admin-link-referrals" },
      { label: "Komisi", href: "/admin/commissions", icon: Handshake, testId: "admin-link-commissions" },
      { label: "Penarikan", href: "/admin/withdrawals", icon: Coins, testId: "admin-link-withdrawals" },
    ],
  },
  {
    title: "Marketing & Keuangan",
    items: [
      { label: "Marketing", href: "/admin/marketing", icon: Megaphone, end: true, testId: "admin-link-marketing" },
      { label: "Promosi", href: "/admin/marketing/promotions", icon: Percent, testId: "admin-link-promotions" },
      { label: "Kupon", href: "/admin/marketing/coupons", icon: Ticket, testId: "admin-link-coupons" },
      { label: "Kampanye", href: "/admin/marketing/campaigns", icon: Megaphone, testId: "admin-link-campaigns" },
      { label: "Keuangan", href: "/admin/finance", icon: Banknote, end: true, testId: "admin-link-finance" },
      { label: "Profit Guard", href: "/admin/finance/profit-guard", icon: Calculator, testId: "admin-link-profit-guard" },
      { label: "Analitik", href: "/admin/analytics", icon: LineChart, testId: "admin-link-analytics" },
    ],
  },
  {
    title: "Sistem",
    items: [
      { label: "Konten Situs", href: "/admin/content", icon: FileText, testId: "admin-link-content" },
      { label: "Dukungan", href: "/admin/support", icon: Headphones, testId: "admin-link-support" },
      { label: "Audit Log", href: "/admin/audit-logs", icon: Activity, testId: "admin-link-audit" },
      { label: "Pengaturan", href: "/admin/settings", icon: Settings, end: true, testId: "admin-link-settings" },
      { label: "Feature Flags", href: "/admin/settings/features", icon: ToggleLeft, testId: "admin-link-features" },
      { label: "Integrasi", href: "/admin/settings/integrations", icon: Plug, testId: "admin-link-integrations" },
      { label: "Keamanan", href: "/admin/settings/security", icon: Lock, testId: "admin-link-security" },
      { label: "Kesehatan Sistem", href: "/admin/system", icon: Server, testId: "admin-link-system" },
    ],
  },
];

export function CustomerLayout() {
  return <WorkspaceLayout groups={CUSTOMER_GROUPS} mobileNav={CUSTOMER_MOBILE} role="customer" badge="Demo" />;
}

export function AdminLayout() {
  return <WorkspaceLayout groups={ADMIN_GROUPS} role="admin" badge="Admin" />;
}
