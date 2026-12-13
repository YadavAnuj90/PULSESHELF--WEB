"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  icon?: React.ReactNode;
};

export default function Field({ label, error, icon, type = "text", id, ...rest }: Props) {
  const [show, setShow] = useState(false);
  const isPw = type === "password";
  const fid = id ?? rest.name;

  return (
    <div>
      <label htmlFor={fid} className="mb-1.5 block text-xs font-semibold tracking-wide text-[#0B0F14]">
        {label}
      </label>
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

          className={`w-full rounded-xl border bg-[#F7F8FA] py-3 text-sm text-[#0B0F14] outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#059669] focus:bg-white focus:ring-4 focus:ring-[#059669]/12 ${
            error ? "border-rose-500 bg-rose-50/40" : "border-slate-300"
          } ${icon ? "pl-10" : "pl-4"} ${isPw ? "pr-11" : "pr-4"}`}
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
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:text-[#0B0F14]"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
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
