import "./workspace.css";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceProvider>{children}</WorkspaceProvider>;
}
