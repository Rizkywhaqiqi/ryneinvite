# Essential Studio v6 acceptance gates

Status: proposed integration contract, not implemented. Standalone Studio v5.7 is not a production renderer. Existing schema 1–5 remain unchanged.

- Admin-only lazy-loaded visual editor; customer editor uses existing invitation content and bounded personalization, not arbitrary layers.
- Versioned schema 6 must validate exact keys, stable section/layer IDs, bounded coordinates and keyframes, acyclic groups, allowed data bindings and asset references. No executable HTML/JS or external asset URLs. Keep customer data separate.
- Runtime must render the same scene as editor, support reduced motion and responsive layouts, and preserve RSVP and existing entitlements. Pin renderer version at publication.
- Test round-trip, old manifests, long names, timezone, upload validation, cross-tenant authorization, mobile rendering, timeline and group transforms. Measure public JS, LCP and animation performance on actual devices. Do not mark production-ready until tests pass.
- Compatibility export from standalone v5.7 is lossy: Ivory master and accent only. It is not a migration of Sakinah motion or layout. ZIP integration deferred.
