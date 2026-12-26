import type { Metadata } from "next";
import "@/styles/ui-v2-tokens.css";
import { v2FontClasses } from "@/components/landing/v2/fonts";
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
      <div
        data-ui-v2="true"
        data-ui-theme="dark"
        data-admin-portal="true"
        className={`${v2FontClasses} min-h-screen antialiased`}
        style={{ backgroundColor: "var(--ui-canvas)", color: "var(--ui-text-primary)" }}
      >
        {children}
      </div>
    </PlatformAuthProvider>
  );
}
