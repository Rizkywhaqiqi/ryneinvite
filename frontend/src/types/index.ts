// RyneInvite — centralized TypeScript data contracts.
// These interfaces mirror the future Rust/Cloudflare API resources (see docs/API_CONTRACT.md).
// Mock services in src/services return these shapes so presentation never touches fixtures directly.

export type Role = "customer" | "admin";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  phone: string;
  status: "active" | "suspended";
  createdAt: string; // ISO
  commissionRate: number; // percent, per-user configurable
  referralCode: string;
  referredByCode: string | null;
  adminNotes: string;
}

export interface Session {
  userId: string;
  email: string;
  name: string;
  role: Role;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  thumbnail: string;
  icon: string; // lucide icon key
  status: "active" | "inactive";
  order: number;
  schemaId: string; // editor schema family
}

export interface PackagePlan {
  id: string;
  code: "essential" | "alive" | "story" | "beyond" | "infinity";
  name: string;
  price: number;
  regularPrice: number;
  launchPrice: number;
  launchEnd: string;
  revision: number;
  commission:number;
  voucherCap:number;
  hpp:number;
  tagline: string;
  experience: string;
  qrLimit: number;
  photoLimit: number;
  storageMb: number;
  features: string[];
  entitlements: Record<string, boolean>;
  order: number;
  status: "active" | "hidden";
  highlighted: boolean;
}

export interface Template {
  series?:string;
  manifest?:import("@/features/studio/manifest").Manifest;
  id: string;
  slug: string;
  name: string;
  version: string;
  categoryIds: string[];
  thumbnail: string;
  style: string;
  palette: string[]; // hex colors for filters
  tier: PackagePlan["code"];
  featured: boolean;
  isNew: boolean;
  status: "draft" | "published" | "archived";
  capabilities: string[]; // music, video, rsvp, guestbook, gift...
  themeId: "sage" | "royal" | "editorial";
  defaultContent: Partial<InvitationContent>;
  createdAt: string;
}

// ---- Invitation content (schema-driven editor state) ----

export interface EventSchedule {
  id: string;
  title: string;
  date: string; // yyyy-mm-dd
  startTime: string; // HH:mm
  endTime: string;
  venueName: string;
  address: string;
  mapsUrl: string;
  timezone: string;
}

export interface StoryItem {
  id: string;
  date: string;
  title: string;
  text: string;
  image: string;
}

export interface GiftAccount {
  id: string;
  bank: string;
  holder: string;
  number: string;
  note: string;
  hidden: boolean;
}

export interface GiftAddress {
  id: string;
  recipient: string;
  address: string;
  phone: string;
  note: string;
  hidden: boolean;
}

export interface InvitationContent {
  cover: { title: string; subtitle: string; image: string };
  guestLabel: string;
  opening: { greeting: string; quote: string };
  organizer: {
    mode: "couple" | "organizer";
    bride: { name: string; parents: string; instagram: string; photo: string };
    groom: { name: string; parents: string; instagram: string; photo: string };
    organizerName: string;
    organizerDesc: string;
  };
  schedules: EventSchedule[];
  countdownEnabled: boolean;
  gallery: string[];
  videoUrl: string;
  music: { enabled: boolean; title: string; url: string };
  story: { enabled: boolean; items: StoryItem[] };
  quote: { enabled: string };
  dressCode: { enabled: boolean; text: string };
  rsvp: {
    enabled: boolean;
    deadline: string;
    quota: number;
    allowEdit: boolean;
    multiEvent: boolean;
  };
  guestbook: { enabled: boolean };
  gift: {
    enabled: boolean;
    accounts: GiftAccount[];
    addresses: GiftAddress[];
  };
  contact: { enabled: boolean; phone: string; email: string };
  closing: { message: string };
  backgrounds?: Partial<Record<import("@/features/invitation-runtime/sections").Destination, {source:"cover"|number; blur:number; glare:number; focus:number; zoom:number}>>;
  theme: { edition?: import("@/features/studio/signature").Edition; cinema?: import("@/features/studio/cinema").Cinema; motionTracks?: import("@/features/studio/motion").MotionTrack[]; masterVersion?: "1"; sceneAssets?:import("@/features/studio/assetSpec").SceneAssets; scene?:import("@/features/studio/models").Scene; layers?:import("@/features/studio/models").Layers; worldTitle?:string; start?:"opening"|"schedule"|"gallery"|"rsvp"; titleScale?:number; zoom?:number; focus?:number; blur?:number; glare?:number; master?:Template["tier"]; motion?:"soft"|"full"; asset?:string; palette: string; fontHeading: string; fontBody: string; accent: string };
  sectionsOrder: string[];
  hiddenSections: string[];
}

export type InvitationStatus =
  | "draft"
  | "ready"
  | "published"
  | "unpublished"
  | "expired"
  | "archived";

export interface Invitation {
  // A paid design is pinned separately from the public copy when editing.
  designGrant?: {templateId:string; tier:Template["tier"]};
  liveTemplateId?:string;
  templateBlocked?:boolean; // computed for owner views only
  qrBonus?: number;
  firstPublishedAt?: string;
 basePaid?:number
 terms?:PackagePlan
 extras?:import("@/features/shop/rules").Extra[]
 liveContent?:InvitationContent
 revised?:boolean

  id: string;
  ownerId: string;
  ownerName: string;
  templateId: string;
  templateName: string;
  categoryId: string;
  title: string;
  slug: string;
  status: InvitationStatus;
  paid: boolean;
  packageCode: PackagePlan["code"] | null;
  content: InvitationContent;
  views: number;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  expiresAt: string | null;
  publicationHistory: { at: string; action: string }[];
  firstPaidAt?: string | null; // anchor for active period (upgrades do not reset it)
}

export type GuestRsvpStatus = "pending" | "attending" | "not_attending" | "undecided";

export interface Guest {
  id: string;
  invitationId: string;
  name: string;
  group: string;
  phone: string;
  note: string;
  token: string;
  rsvpStatus: GuestRsvpStatus;
  createdAt: string;
}

export interface RsvpEntry {
  id: string;
  invitationId: string;
  guestId: string | null;
  name: string;
  status: Exclude<GuestRsvpStatus, "pending">;
  count: number;
  eventId: string | null;
  message: string;
  createdAt: string;
}

export interface GuestbookEntry {
  id: string;
  invitationId: string;
  name: string;
  message: string;
  status: "visible" | "hidden";
  createdAt: string;
}

// ---- Commerce ----

export type OrderStatus =
  | "draft"
  | "pending"
  | "paid"
  | "failed"
  | "expired"
  | "cancelled"
  | "refunded";

export type OrderKind = "new" | "upgrade";

export interface Order {
 terms?:PackagePlan
 extras?:import("@/features/shop/rules").Extra[]
 extraCost?:number
 addonOnly?:boolean
 templateId?:string

  id: string;
  number: string;
  kind: OrderKind;
  fromPackageCode: PackagePlan["code"] | null; // set for upgrade orders
  userId: string;
  userName: string;
  invitationId: string;
  invitationTitle: string;
  packageCode: PackagePlan["code"];
  packageName: string;
  amount: number;
  referralDiscount: number;
  couponDiscount: number;
  total: number;
  referralCode: string | null;
  couponCode: string | null;
  status: OrderStatus;
  createdAt: string;
  expiresAt: string | null;
}

export interface Payment {
  id: string;
  orderId: string;
  method: "qris";
  status: OrderStatus;
  expiresAt: string;
  paidAt: string | null;
  reference: string;
}

export interface QuoteResult {
  amount: number;
  referralDiscount: number;
  couponDiscount: number;
  total: number;
  referralApplied: boolean;
  couponApplied: boolean;
  couponMessage: string;
}

export interface UpgradeQuote {
  invitationId: string;
  fromPackageCode: PackagePlan["code"];
  toPackageCode: PackagePlan["code"];
  amount: number; // regular-price difference; referral/coupon not applicable (phase 1)
  newExpiresAt: string | null;
}

// ---- Referral / commission / wallet ----

export interface ReferralRecord {
  id: string;
  referrerId: string;
  referrerName: string;
  referredUserId: string;
  referredUserName: string;
  orderId: string | null;
  amount: number;
  commissionRate: number;
  commissionAmount: number;
  status: "pending" | "approved" | "paid";
  campaign: string | null;
  createdAt: string;
}

export type WithdrawalStatus =
  | "requested"
  | "review"
  | "approved"
  | "processing"
  | "paid"
  | "rejected"
  | "cancelled";

export interface Withdrawal {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  status: WithdrawalStatus;
  adminNote: string;
  requestedAt: string;
  paidAt: string | null;
}

export interface WalletSummary {
  pending: number;
  available: number;
  reserved: number;
  paid: number;
  minWithdrawal: number;
  holdingDays: number;
}

export interface BankAccount {
  id: string;
  userId: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

// ---- Marketing ----

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  packages: PackagePlan["code"][];
  minPurchase: number;
  maxDiscount: number;
  usageLimit: number;
  usedCount: number;
  perUserLimit: number;
  newCustomersOnly: boolean;
  startDate: string;
  endDate: string;
  publicVisible: boolean;
  stackableWithReferral: boolean;
  status: "active" | "inactive";
}

export interface Promotion {
  id: string;
  name: string;
  packages: PackagePlan["code"][];
  discountType: "percent" | "fixed";
  discountValue: number;
  startDate: string;
  endDate: string;
  status: "draft" | "active" | "ended";
  budget: number;
  usageLimit: number;
  eligibility: string;
}

export interface Campaign {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  eligiblePackages: PackagePlan["code"][];
  bonusType: "percent" | "fixed";
  bonusValue: number;
  maxRate: number;
  budget: number;
  priority: number;
  status: "draft" | "active" | "ended";
  participants: number;
}

// ---- Admin ----

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

export interface FeatureFlag {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  scope: "public" | "customer" | "admin";
}

export interface ContentBlock {
  id: string;
  key: string;
  title: string;
  body: string;
  updatedAt: string;
  status: "published" | "draft";
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  sort?: string;
  dir?: "asc" | "desc";
  filters?: Record<string, string>;
}
