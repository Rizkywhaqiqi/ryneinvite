# RyneInvite — Frontend

Self-service digital invitation SaaS by **PT RYNEPROJECT CREATIVE LABS** (Bahasa Indonesia, IDR, WIB).
This package is a **frontend-only** build: every data call goes through typed mock adapters, with no real
backend, auth, payment, email or storage. It is structured to be swapped onto the future Rust + Cloudflare
(Workers / D1 / R2) REST API without touching presentation code.

See the [template guide](../docs/template-system/README.md) for the five-tier demo. The old v3 store is left intact and is not migrated.

## Run

```bash
yarn install
yarn dev          # http://localhost:3000
yarn typecheck    # TypeScript strict (the only correct way to typecheck)
yarn build        # production bundle -> dist/
yarn lint         # oxlint
```

## Demo access (MOCK — not production security)

| Role | How |
|---|---|
| Customer | `/login` → "Demo pelanggan", or email `budi@demo.ryne.id` + OTP `123456` |
| Superadmin | `/login` → "Demo superadmin", or email `admin@ryne.id` + OTP `123456` |
| New customer | any other email + OTP `123456` (account created on the fly) |

"Lanjutkan dengan Google" is a mock: it signs in as the demo customer. No OAuth happens.
Reset all demo data: clear the site's localStorage (`ryneinvite_demo_store_v4`, `ryneinvite_demo_session`).

## Architecture

```
src/
  types/            Domain types (single source of truth for API shapes — see API_CONTRACT.md)
  config/site.ts    Brand, nav, categories, feature constants
  services/
    api/base.ts     Latency/error simulation + ApiError (mirrors future REST errors)
    mock/           fixtures.ts (deterministic demo data), store.ts (persistence), engine.ts (list/search/sort/paginate)
    *.ts            Domain adapters: auth, catalog, invitations, guests, checkout, referral, settings, admin
  hooks/            useSession, useTheme, useDebounced, useMediaQuery
  features/
    invitation-runtime/  InvitationRenderer — ONE renderer for editor preview, template preview and /u/:slug
    editor/              schema.ts (schema-driven sections) + FieldRenderer.tsx
    media/               media field UI (URL/file mock, no upload)
    referral/            attribution (?ref= captured to sessionStorage until checkout)
    invitations/         TanStack Query hooks
  layouts/          PublicLayout, WorkspaceLayout (customer + admin), AppLayouts
  pages/            public/, auth/, app/, checkout/, admin/, PublicInvitation.tsx
  App.tsx           Route table — every page module is React.lazy (route-level code splitting)
```

**Swapping to the real backend:** replace the body of each `services/*.ts` method with an `apiGet/apiPost…`
call from `src/lib/api.ts` (relative `/api/...` paths). Method names and return types already match
`API_CONTRACT.md`; pages only talk to services via TanStack Query, so no UI change is needed.

## Rules that must survive the migration

- Prices, discounts, commissions, payment status and publish eligibility are **server-authoritative**. The
  frontend quote is display-only; the mock re-computes on `createOrder` to model that.
- No secrets or tokens in the browser. The mock session stored in localStorage holds only id/name/email/role
  and is labelled demo; production must use Better Auth httpOnly cookies.
- Feature flags only shape navigation — the backend must enforce availability independently.
- Templates render inside `InvitationRenderer` with scoped theme variables; no template code is mounted globally.

See `IMPLEMENTATION_STATUS.md` for what is real, mocked, or deferred, and `PERFORMANCE_BUDGET.md` for budgets.
