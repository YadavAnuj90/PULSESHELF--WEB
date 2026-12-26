import "./workspace.css";
import "@/styles/ui-v2-tokens.css";
import { v2FontClasses } from "@/components/landing/v2/fonts";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";

export const metadata = { robots: { index: false, follow: false } };

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={v2FontClasses}>
      <WorkspaceProvider>{children}</WorkspaceProvider>
    </div>
  );
}
