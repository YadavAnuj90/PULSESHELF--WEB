"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  labelRight?: React.ReactNode;
  error?: string;
  icon?: React.ReactNode;
};

export default function Field({
  label,
  labelRight,
  error,
  icon,
  type = "text",
  id,
  className,
  ...rest
}: Props) {
  const [show, setShow] = useState(false);
  const isPw = type === "password";
  const fid = id ?? rest.name;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label
          htmlFor={fid}
          className="block text-[12px] font-semibold tracking-tight text-slate-800"
        >
          {label}
        </label>
        {labelRight}
      </div>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </span>
        )}
        <input
          id={fid}
          type={isPw && show ? "text" : type}
          aria-invalid={!!error}
          className={`h-11 w-full rounded-xl border bg-white text-[13.5px] text-[#0B1220] shadow-[0_1px_2px_rgba(11,18,32,0.03)] outline-none transition placeholder:text-slate-400 hover:border-slate-400/90 focus:border-[#059669] focus:ring-4 focus:ring-emerald-500/12 ${
            error
              ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/12"
              : "border-slate-300/90"
          } ${icon ? "pl-10" : "pl-3.5"} ${isPw ? "pr-11" : "pr-3.5"} ${className ?? ""}`}
          {...rest}
          aria-describedby={
            [rest["aria-describedby"], error && `${fid}-err`].filter(Boolean).join(" ") || undefined
          }
        />
        {isPw && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#0B1220]"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error && (
        <p id={`${fid}-err`} role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
