"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import Field from "@/components/Field";
import PublicFrame from "@/components/PublicFrame";
import { ApiClientError, apiFetch } from "@/lib/api";
import { isEmail } from "@/lib/validate";

export default function ContactForm({ demo = false }: { demo?: boolean }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    const message = String(f.get("message") ?? "").trim();

    const er: Record<string, string> = {};
    if (name.length < 2) er.name = "Enter your name.";
    if (!isEmail(email)) er.email = "Enter a valid email.";
    if (message.length < 10) er.message = "Tell us a bit more (10+ characters).";

    setErrors(er);
    setServerError("");
    if (Object.keys(er).length > 0) return;

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: true; ticketId: string }>("/api/leads/contact", {
        method: "POST",
        body: JSON.stringify({ name, email, message }),
      });
      setTicketId(res.ticketId);
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "Could not send message.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicFrame>
      <section className="tint">
        <div className="wrap split blockSpace">
          <div>
            <div className="kicker">Contact PulseShelf</div>
            <h1 className="headline">{demo ? "Request a demo" : "Talk to our team"}</h1>
            <p className="lede">
              {demo
                ? "Tell us which marketplaces and payout workflows you want to see. We’ll use your message to arrange a walkthrough."
                : "Ask about a pilot, a marketplace file or managing several brands. Leave financial records and credentials out of the message."}
            </p>
            <a className="textLink" href="mailto:hello@pulseshelf.in">
              <Mail size={18} />
              hello@pulseshelf.in
            </a>
          </div>
          <div>
            {ticketId ? (
              <div className="card-corp mt-8 flex flex-col items-center rounded-2xl p-10 text-center">
                <CheckCircle2 size={44} className="text-emerald-600" />
                <p className="font-display mt-4 text-2xl font-bold text-slate-950">
                  Message received
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Reference ID:{" "}
                  <span className="font-mono font-semibold text-emerald-700">{ticketId}</span>
                </p>
                <Link href="/" className="btn-outline mt-6 rounded-xl px-5 py-2.5 text-sm">
                  Back to home
                </Link>
              </div>
            ) : (
              <form
                onSubmit={onSubmit}
                noValidate
                className="card-corp mt-8 space-y-5 rounded-2xl p-6"
              >
                <Field label="Name" name="name" autoComplete="name" error={errors.name} />
                <Field
                  label="Email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  error={errors.email}
                />
                <div>
                  <label
                    htmlFor="message"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    defaultValue={demo ? "I would like to request a demo for " : ""}
                    rows={5}
                    className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 ${
                      errors.message ? "border-red-500" : "border-slate-300"
                    }`}
                  />
                  {errors.message && (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                      {errors.message}
                    </p>
                  )}
                </div>
                {serverError && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {serverError}
                  </p>
                )}
                <button
                  disabled={loading}
                  className="btn-brand flex w-full items-center justify-center rounded-xl px-5 py-3.5 text-sm disabled:opacity-60"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : "Send message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicFrame>
  );
}
