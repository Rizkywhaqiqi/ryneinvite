import { lazy, Suspense } from "react";
// Guests never need to download the marketing shell or dashboard dependencies.
const App = lazy(() => import("./App"));
const PublicInvitation = lazy(() => import("./pages/PublicInvitation"));
const guestLink = /^\/u\/([a-z0-9_-]+)\/?$/i.exec(location.pathname);

export default function Entry() {
  return (
    <Suspense fallback={<div className="min-h-svh bg-[#F4F3EC]" />}>
      {guestLink ? (
        <PublicInvitation slug={guestLink[1]} search={location.search} />
      ) : (
        <App />
      )}
    </Suspense>
  );
}
