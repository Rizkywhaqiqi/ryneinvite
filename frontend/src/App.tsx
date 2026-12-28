import {useLayoutEffect} from "react";
import {useLocation,useNavigationType} from "react-router-dom";
import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { Toaster } from "@/components/ui/sooner";
import PublicLayout from "@/layouts/PublicLayout";
import Home from "@/pages/public/Home";

// Route-level code splitting: public marketing loads eagerly-light; app, editor,
// admin, checkout and the invitation runtime are separate chunks.
const Templates = lazy(() => import("@/pages/public/Templates"));
const TP = () => import("@/pages/public/TemplatePages");
const TemplateDetail = lazy(() => TP().then((m) => ({ default: m.TemplateDetail })));
const TemplatePreview = lazy(() => TP().then((m) => ({ default: m.TemplatePreview })));
const RenderTemplate = lazy(() => TP().then((m) => ({ default: m.RenderTemplate })));
const IP = () => import("@/pages/public/InfoPages");
const Categories = lazy(() => IP().then((m) => ({ default: m.Categories })));
const Pricing = lazy(() => IP().then((m) => ({ default: m.Pricing })));
const Features = lazy(() => IP().then((m) => ({ default: m.Features })));
const HowItWorks = lazy(() => IP().then((m) => ({ default: m.HowItWorks })));
const ReferAndEarn = lazy(() => IP().then((m) => ({ default: m.ReferAndEarn })));
const Faq = lazy(() => IP().then((m) => ({ default: m.Faq })));
const Help = lazy(() => IP().then((m) => ({ default: m.Help })));
const Contact = lazy(() => IP().then((m) => ({ default: m.Contact })));
const About = lazy(() => IP().then((m) => ({ default: m.About })));
const Terms = lazy(() => IP().then((m) => ({ default: m.Terms })));
const Privacy = lazy(() => IP().then((m) => ({ default: m.Privacy })));
const RefundPolicy = lazy(() => IP().then((m) => ({ default: m.RefundPolicy })));
const AU = () => import("@/pages/auth/AuthPages");
const LoginPage = lazy(() => AU().then((m) => ({ default: m.LoginPage })));
const VerifyEmail = lazy(() => AU().then((m) => ({ default: m.VerifyEmail })));
const AuthCallback = lazy(() => AU().then((m) => ({ default: m.AuthCallback })));
const Logout = lazy(() => AU().then((m) => ({ default: m.Logout })));


const L = () => import("@/layouts/AppLayouts");
const CustomerLayout = lazy(() => L().then((m) => ({ default: m.CustomerLayout })));
const AdminLayout = lazy(() => L().then((m) => ({ default: m.AdminLayout })));
const INV = () => import("@/pages/app/InvitationPages");
const Dashboard = lazy(() => INV().then((m) => ({ default: m.Dashboard })));
const InvitationsList = lazy(() => INV().then((m) => ({ default: m.InvitationsList })));
const InvitationOverview = lazy(() => INV().then((m) => ({ default: m.InvitationOverview })));
const InvitationPreviewPage = lazy(() => INV().then((m) => ({ default: m.InvitationPreviewPage })));
const PublishPage = lazy(() => INV().then((m) => ({ default: m.PublishPage })));
const AnalyticsPage = lazy(() => INV().then((m) => ({ default: m.AnalyticsPage })));
const InvitationPicker = lazy(() => INV().then((m) => ({ default: m.InvitationPicker })));
const CreateWizard = lazy(() => import("@/pages/app/CreateWizard"));
const Editor = lazy(() => import("@/pages/app/Editor"));
const CP = () => import("@/pages/app/CustomerPages");
const GuestsPage = lazy(() => CP().then((m) => ({ default: m.GuestsPage })));
const RsvpPage = lazy(() => CP().then((m) => ({ default: m.RsvpPage })));
const GuestbookPage = lazy(() => CP().then((m) => ({ default: m.GuestbookPage })));
const OrdersPage = lazy(() => CP().then((m) => ({ default: m.OrdersPage })));
const OrderDetail = lazy(() => CP().then((m) => ({ default: m.OrderDetail })));
const ReferralPage = lazy(() => CP().then((m) => ({ default: m.ReferralPage })));
const WalletPage = lazy(() => CP().then((m) => ({ default: m.WalletPage })));
const WithdrawalNew = lazy(() => CP().then((m) => ({ default: m.WithdrawalNew })));
const SettingsPage = lazy(() => CP().then((m) => ({ default: m.SettingsPage })));
const CustomerHelp = lazy(() => CP().then((m) => ({ default: m.CustomerHelp })));
const CK = () => import("@/pages/checkout/CheackoutPages");
const Checkout = lazy(() => CK().then((m) => ({ default: m.Checkout })));
const CheckoutOrder = lazy(() => CK().then((m) => ({ default: m.CheckoutOrder })));
const Payment = lazy(() => CK().then((m) => ({ default: m.Payment })));
const PaymentResult = lazy(() => CK().then((m) => ({ default: m.PaymentResult })));
const AD = () => import("@/pages/admin/AdminPages");
const AM = () => import("@/pages/admin/AdminMore");
const lz = <K extends string>(loader: () => Promise<Record<K, unknown>>, k: K) => lazy(() => loader().then((m) => ({ default: m[k] as React.ComponentType<Record<string, unknown>> })));
const A = {
  Overview: lz(AD, "AdminOverview"), Users: lz(AD, "AdminUsers"), UserDetail: lz(AD, "AdminUserDetail"), Invitations: lz(AD, "AdminInvitations"),
  Templates: lz(AD, "AdminTemplates"), TemplateForm: lz(AD, "AdminTemplateForm"), Categories: lz(AD, "AdminCategories"), Packages: lz(AD, "AdminPackages"),
  Orders: lz(AD, "AdminOrders"), Payments: lz(AD, "AdminPayments"), Referrals: lz(AD, "AdminReferrals"), Withdrawals: lz(AD, "AdminWithdrawals"),
  Marketing: lz(AM, "AdminMarketing"), Coupons: lz(AM, "AdminCoupons"), Promotions: lz(AM, "AdminPromotions"), Campaigns: lz(AM, "AdminCampaigns"),
  Finance: lz(AM, "AdminFinance"), ProfitGuard: lz(AM, "ProfitGuard"), Analytics: lz(AM, "AdminAnalytics"), Content: lz(AM, "AdminContent"),
  Support: lz(AM, "AdminSupport"), Audit: lz(AM, "AdminAuditLogs"), Flags: lz(AM, "AdminFeatureFlags"), Settings: lz(AM, "AdminSettings"),
};

const S = ({ children }: { children: ReactNode }) => <Suspense fallback={<div className="min-h-[40vh]" />}>{children}</Suspense>;

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center" data-testid="not-found">
      <p className="font-heading text-5xl">404</p>
      <p className="mt-3 text-charcoal/70">Halaman yang Anda cari tidak ditemukan.</p>
      <Link to="/" data-testid="not-found-home-link" className="mt-6 inline-block text-sm text-olive underline">Kembali ke beranda</Link>
    </div>
  );
}

const PublicInvitation=lazy(()=>import("@/pages/PublicInvitation"));
export default function App(){
  return <BrowserRouter><SiteRoutes/></BrowserRouter>;
}

function SiteRoutes() {
  const {pathname,search}=useLocation();
  const action=useNavigationType();
  useLayoutEffect(()=>{if(action!=="POP")window.scrollTo(0,0)},[pathname,action]);
  return (
    <S>
      <Toaster richColors />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/templates" element={<S><Templates /></S>} />
          <Route path="/templates/:slug" element={<S><TemplateDetail /></S>} />
          <Route path="/categories" element={<S><Categories /></S>} />
          <Route path="/categories/:slug" element={<S><Templates /></S>} />
          <Route path="/pricing" element={<S><Pricing /></S>} />
          <Route path="/features" element={<S><Features /></S>} />
          <Route path="/how-it-works" element={<S><HowItWorks /></S>} />
          <Route path="/refer-and-earn" element={<S><ReferAndEarn /></S>} />
          <Route path="/faq" element={<S><Faq /></S>} />
          <Route path="/help" element={<S><Help /></S>} />
          <Route path="/contact" element={<S><Contact /></S>} />
          <Route path="/about" element={<S><About /></S>} />
          <Route path="/terms" element={<S><Terms /></S>} />
          <Route path="/privacy" element={<S><Privacy /></S>} />
          <Route path="/refund-policy" element={<S><RefundPolicy /></S>} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/preview/:slug" element={<TemplatePreview key={pathname+search} />} />
        <Route path="/render/template/:slug" element={<RenderTemplate />} />

        <Route path="/u/:slug" element={<PublicInvitation slug={pathname.split("/")[2]} search={search} />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<LoginPage mode="register" />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/logout" element={<Logout />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/checkout/:orderId" element={<CheckoutOrder />} />
        <Route path="/payment/success" element={<PaymentResult />} />
        <Route path="/payment/pending" element={<PaymentResult />} />
        <Route path="/payment/failed" element={<PaymentResult />} />
        <Route path="/payment/:orderId" element={<Payment />} />
        <Route path="/app/invitations/:id/editor" element={<Editor />} />
        <Route path="/app" element={<CustomerLayout />}>
          <Route index element={<S><Dashboard /></S>} />
          <Route path="invitations" element={<S><InvitationsList /></S>} />
          <Route path="invitations/new" element={<S><CreateWizard key={search} /></S>} />
          <Route path="invitations/:id" element={<S><InvitationOverview /></S>} />
          <Route path="invitations/:id/preview" element={<S><InvitationPreviewPage /></S>} />
          <Route path="invitations/:id/publish" element={<S><PublishPage /></S>} />
          <Route path="invitations/:id/guests" element={<S><GuestsPage /></S>} />
          <Route path="invitations/:id/rsvp" element={<S><RsvpPage /></S>} />
          <Route path="invitations/:id/guestbook" element={<S><GuestbookPage /></S>} />
          <Route path="invitations/:id/analytics" element={<S><AnalyticsPage /></S>} />
          <Route path="templates" element={<S><Templates /></S>} />
          <Route path="guests" element={<S><InvitationPicker target="guests" title="Tamu dan RSVP" /></S>} />
          <Route path="guestbook" element={<S><InvitationPicker target="guestbook" title="Buku Tamu" /></S>} />
          <Route path="orders" element={<S><OrdersPage /></S>} />
          <Route path="orders/:id" element={<S><OrderDetail /></S>} />
          <Route path="referral" element={<S><ReferralPage /></S>} />
          <Route path="referral/history" element={<S><ReferralPage history /></S>} />
          <Route path="wallet" element={<S><WalletPage /></S>} />
          <Route path="withdrawals" element={<S><WalletPage list /></S>} />
          <Route path="withdrawals/new" element={<S><WithdrawalNew /></S>} />
          <Route path="settings/profile" element={<S><SettingsPage tab="profile" /></S>} />
          <Route path="settings/security" element={<S><SettingsPage tab="security" /></S>} />
          <Route path="settings/bank" element={<S><SettingsPage tab="bank" /></S>} />
          <Route path="help" element={<S><CustomerHelp /></S>} />
        </Route>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<S><A.Overview /></S>} />
          <Route path="users" element={<S><A.Users /></S>} />
          <Route path="users/:id" element={<S><A.UserDetail /></S>} />
          <Route path="invitations" element={<S><A.Invitations /></S>} />
          <Route path="templates" element={<S><A.Templates /></S>} />
          <Route path="templates/new" element={<S><A.TemplateForm /></S>} />
          <Route path="templates/:id" element={<S><A.TemplateForm /></S>} />
          <Route path="categories" element={<S><A.Categories /></S>} />
          <Route path="packages" element={<S><A.Packages /></S>} />
          <Route path="orders" element={<S><A.Orders /></S>} />
          <Route path="payments" element={<S><A.Payments /></S>} />
          <Route path="referrals" element={<S><A.Referrals /></S>} />
          <Route path="commissions" element={<S><A.Referrals commissions /></S>} />
          <Route path="withdrawals" element={<S><A.Withdrawals /></S>} />
          <Route path="marketing" element={<S><A.Marketing /></S>} />
          <Route path="marketing/promotions" element={<S><A.Promotions /></S>} />
          <Route path="marketing/coupons" element={<S><A.Coupons /></S>} />
          <Route path="marketing/campaigns" element={<S><A.Campaigns /></S>} />
          <Route path="finance" element={<S><A.Finance /></S>} />
          <Route path="finance/profit-guard" element={<S><A.ProfitGuard /></S>} />
          <Route path="analytics" element={<S><A.Analytics /></S>} />
          <Route path="content" element={<S><A.Content /></S>} />
          <Route path="support" element={<S><A.Support /></S>} />
          <Route path="audit-logs" element={<S><A.Audit /></S>} />
          <Route path="settings" element={<S><A.Settings tab="general" /></S>} />
          <Route path="settings/features" element={<S><A.Flags /></S>} />
          <Route path="settings/integrations" element={<S><A.Settings tab="integrations" /></S>} />
          <Route path="settings/security" element={<S><A.Settings tab="security" /></S>} />
          <Route path="system" element={<S><A.Settings tab="system" /></S>} />
        </Route>
      </Routes>
    </S>
  );
}
