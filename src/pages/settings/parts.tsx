import type { ReactNode } from "react";
import { usePhone } from "../../lib/usePhone";
import { sectionId } from "./sections";

// Each section is addressable as /settings#<slug of its title>, which the top
// search links to (e.g. "Classification thresholds" -> #classification-thresholds).
// On phones a section is a screen of its own, so its title is the page's.
export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const phone = usePhone();
  if (phone) {
    return (
      <>
        <h1 className="text-2xl font-bold tracking-tight text-title">{title}</h1>
        {description && <p className="mt-1 text-sm text-caption">{description}</p>}
        <div className="card-shadow mt-4 space-y-4 rounded-2xl border border-line bg-card p-4">{children}</div>
      </>
    );
  }
  return (
    <section
      id={sectionId(title)}
      className="card-shadow scroll-mt-16 rounded-2xl border border-line bg-card p-5 target:ring-2 target:ring-accent lg:scroll-mt-6"
    >
      <h2 className="text-base font-semibold text-title">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-caption">{description}</p>}
      <div className="mt-4 space-y-3">{children}</div>
    </section>
  );
}

export function Status({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm max-md:flex-wrap max-md:gap-y-0.5">
      <span className="shrink-0 text-body max-md:shrink">{label}</span>
      <span className="min-w-0 text-right break-words max-md:text-left text-caption">{value}</span>
    </div>
  );
}
