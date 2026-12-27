# RyneInvite — Performance Budget

Targets for mid-range Android on 4G (Indonesian guest audience is mobile-first).

| Surface | Metric | Budget |
|---|---|---|
| Public invitation `/u/:slug` | LCP | ≤ 2.5 s |
| | JS (gzip, route) | ≤ 120 KB |
| | CLS | ≤ 0.05 |
| Marketing pages | LCP | ≤ 2.5 s · JS ≤ 150 KB gzip |
| Workspace / editor | TTI | ≤ 3.5 s · editor keystroke → preview ≤ 50 ms |
| Admin | Table render (50 rows) | ≤ 100 ms |
| Images | Hero ≤ 200 KB, thumbnails ≤ 40 KB (served via R2/CDN resizing in production) |

## Techniques in place
- Every route is `React.lazy` — admin and editor code never ships to invitation guests.
- TanStack Query: `staleTime` 30 s, no refetch on window focus, no retry on 4xx/429, request de-duplication.
- Debounced search inputs (`useDebounced`) to avoid per-keystroke list requests.
- Images `loading="lazy"` below the fold; fonts via @fontsource (self-hosted, no third-party font CDN).
- No animation libraries beyond the existing `motion`; reduced-motion respected.

## Production follow-ups
- Cloudflare CDN caching for `/u/:slug` (edge HTML + `stale-while-revalidate`), R2 image variants (AVIF/WebP).
- Measure with Lighthouse CI on the three key routes per release; fail the build when budgets regress >10%.
