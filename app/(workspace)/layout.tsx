import "./workspace.css";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";

export const metadata={robots:{index:false,follow:false}}
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceProvider>{children}</WorkspaceProvider>;
}
