import { notFound } from "next/navigation";
import "@/styles/ui-v2-tokens.css";
import { v2FontClasses } from "@/components/landing/v2/fonts";
import { DesignSystemView } from "./DesignSystemView";

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return (
    <div className={v2FontClasses}>
      <DesignSystemView />
    </div>
  );
}
