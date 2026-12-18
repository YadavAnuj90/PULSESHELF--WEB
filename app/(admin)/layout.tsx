import type { Metadata } from "next";
import { PlatformAuthProvider } from "../../components/admin/PlatformAuthContext";

export const metadata: Metadata = {
  title: "PulseShelf Control Plane — L0 Platform Admin",
  description: "Isolated L0 platform operator portal for PulseShelf infrastructure and governance.",
  robots: { index: false, follow: false },
};

export default function AdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PlatformAuthProvider>
      <div className="min-h-screen bg-[#070B10] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-100">
        {children}
      </div>
    </PlatformAuthProvider>
  );
}
