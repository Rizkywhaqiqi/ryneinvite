# Essential Studio v6 acceptance gates

The [v6 cinematic editor](v6/CINEMATIC-STUDIO.md) implements the demo workflow for Essential, Alive, Story and cinematic Beyond. It supports bounded individual layers, timeline playback, the existing customer forms and declarative ZIP interchange. The old standalone Studio v5.7 remains separate. Schemas 1–5 remain readable.

The following production checks still apply. Nested group transforms are outside the current flat layer model. Production authorization and physical device measurements remain open.

- Admin-only lazy-loaded visual editor; customer editor uses existing invitation content and bounded personalization, not arbitrary layers.
- Versioned schema 6 must validate exact keys, stable section/layer IDs, bounded coordinates and keyframes, acyclic groups, allowed data bindings and asset references. No executable HTML/JS or external asset URLs. Keep customer data separate.
- Runtime must render the same scene as editor, support reduced motion and responsive layouts, and preserve RSVP and existing entitlements. Pin renderer version at publication.
- Test round-trip, old manifests, long names, timezone, upload validation, cross-tenant authorization, mobile rendering, timeline and group transforms. Measure public JS, LCP and animation performance on actual devices. Do not mark production-ready until tests pass.
- Compatibility export from standalone v5.7 is lossy: Ivory master and accent only. It is not a migration of Sakinah motion or layout. Use v6 Studio exports for complete v6 ZIP interchange.
