import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { products, solutions, connections } from "@/lib/showcase";
import PublicFrame, { Banner, Callout } from "./PublicFrame";
import { Example, Directory } from "./Journey";
import { notFound } from "next/navigation";
export const catalog = { product: products, solutions, integrations: connections };
export type Kind = keyof typeof catalog;
export function Guide({ kind, slug }: { kind: Kind; slug: string }) {
  const item = catalog[kind].find((x) => x.slug === slug);
  if (!item) notFound();
  const tools = "tools" in item ? item.tools.map((t) => products[t]) : [item];
  return (
    <PublicFrame>
      <section className="tint">
        <div className="wrap blockSpace split">
          <div>
            <Link href={"/" + kind} className="kicker">
              ← {kind}
            </Link>
            <h1 className="headline">{item.name}</h1>
            <p className="lede">{item.body}</p>
            <div className="ctaRow">
              <Link href="/signup" className="psBtn solid">
                Start free pilot <ArrowRight size={16} />
              </Link>
              <Link href="/demo" className="psBtn outlined">
                Request a demo
              </Link>
            </div>
          </div>
          <Example slug={tools[0].slug} />
        </div>
      </section>
      <section className="wrap blockSpace">
        <div className="kicker">{item.line}</div>
        <h2>{"steps" in item ? "Your workflow" : "Relevant workflows"}</h2>
        <div className="directory">
          {"steps" in item
            ? item.steps.map((s, i) => (
                <div key={s}>
                  <small>0{i + 1}</small>
                  {s}
                </div>
              ))
            : tools.map((t) => (
                <Link key={t.slug} href={"/product/" + t.slug}>
                  <t.icon size={20} />
                  {t.name}
                  <ArrowRight size={16} />
                </Link>
              ))}
        </div>
      </section>
      <Callout />
    </PublicFrame>
  );
}
export function Index({ kind }: { kind: Kind }) {
  return (
    <PublicFrame>
      <Banner
        tag="PulseShelf"
        title={
          {
            product: "Explore the product",
            solutions: "Solutions by team",
            integrations: "Integration directory",
          }[kind]
        }
        intro={
          kind === "integrations"
            ? "Choose a source to check its connection method. Marketplace file support does not imply a partnership or live portal connection."
            : undefined
        }
      />
      <section className="wrap blockSpace">
        <Directory kind={kind} />
      </section>
      <Callout />
    </PublicFrame>
  );
}
