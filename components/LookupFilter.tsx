"use client";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
function Sync({ apply }: { apply: (value: string) => void }) {
  const q = useSearchParams().get("q");
  useEffect(() => {
    apply(q ?? "");
  }, [q, apply]);
  return null;
}
export default function LookupFilter({ apply }: { apply: (value: string) => void }) {
  return (
    <Suspense fallback={null}>
      <Sync apply={apply} />
    </Suspense>
  );
}
