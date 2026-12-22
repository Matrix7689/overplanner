import { useState } from "react";
import { Link } from "react-router";
import { useStore } from "../../store/useStore";
import { QuickAdd } from "../QuickAdd";

// Quick Add, with a line saying where the last item went.
export function DashboardQuickAdd() {
  const categories = useStore((s) => s.categories);
  const [lastAdded, setLastAdded] = useState<{ title: string; categories: string[] } | null>(null);

  return (
    <>
      <QuickAdd onAdded={(title, slugs) => setLastAdded({ title, categories: slugs })} />
      {lastAdded && (
        <p className="mt-2 px-1 text-xs break-words text-caption">
          Added “{lastAdded.title}” to{" "}
          {lastAdded.categories.length === 0 ? (
            <Link to="/inbox" className="underline hover:text-title">
              the Inbox
            </Link>
          ) : (
            lastAdded.categories.map((slug, i) => (
              <span key={slug}>
                {i > 0 && ", "}
                <Link to={`/category/${slug}`} className="underline hover:text-title">
                  {categories.find((c) => c.slug === slug)?.name ?? slug}
                </Link>
              </span>
            ))
          )}
          .
        </p>
      )}
    </>
  );
}
