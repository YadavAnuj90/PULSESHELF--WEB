"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
export function reportPath(path: string) {
  if (typeof window === "undefined") return path;
  const value = sessionStorage.getItem("ps:dates");
  return value ? path + "?" + value : path;
}
export default function ReportDates() {
  const path = usePathname();
  const [range, set] = useState<URLSearchParams>();
  useEffect(() => set(new URLSearchParams(sessionStorage.getItem("ps:dates") || "")), [path]);
  if (!range || !["/portfolio", "/financial-overview", "/enterprise"].includes(path)) return null;
  return (
    <details className="datesPanel"><summary><span>Claim dates</span> {range.get("from")||range.get("to")?(range.get("from")||"Start")+" → "+(range.get("to")||"Today"):"All dates"}</summary><form
      className="card-corp mb-4 flex flex-wrap items-center gap-3 p-3 text-xs"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          start = String(f.get("from")),
          end = String(f.get("to"));
        if (start && end && end < start) {
          setInvalid(e.currentTarget);
          return;
        }
        const q = new URLSearchParams();
        if (start) q.set("from", start);
        if (end) q.set("to", end);
        sessionStorage.setItem("ps:dates", q.toString());
        location.reload();
      }}
    >

      {["from", "to"].map((k) => (
        <label key={k} className="capitalize">
          {k}{" "}
          <input
            type="date"
            name={k}
            className="rounded-lg border p-2"
            defaultValue={range.get(k) || ""}
            onChange={(e) =>
              e.currentTarget.form
                ?.querySelector<HTMLInputElement>("[name=to]")
                ?.setCustomValidity("")
            }
          />
        </label>
      ))}
      <button className="rounded-lg bg-emerald-800 px-3 py-2 text-white">Apply</button>
      <button
        type="button"
        onClick={() => {
          sessionStorage.removeItem("ps:dates");
          location.reload();
        }}
      >
        All dates
      </button>
      <span className="text-slate-500">
        Shared across Dashboard, Portfolio and Control room in this tab
      </span>
    </form></details>
  );
}
function setInvalid(form: HTMLFormElement) {
  const el = form.querySelector<HTMLInputElement>("[name=to]")!;
  el.setCustomValidity("Choose an end date after the start");
  el.reportValidity();
}
