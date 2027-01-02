import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { Branches } from "../ui/Branches";
import { AppearanceSection } from "./settings/AppearanceSection";
import { BackupSection } from "./settings/BackupSection";
import { CategoriesSection } from "./settings/CategoriesSection";
import { ClassificationSection } from "./settings/ClassificationSection";
import { FontSection } from "./settings/FontSection";
import { GoalsSection } from "./settings/GoalsSection";
import { IntegrationsSection } from "./settings/IntegrationsSection";
import { JevSection } from "./settings/JevSection";
import { SECTIONS, sectionId } from "./settings/sections";
import { ThemeColorsSection } from "./settings/ThemeColorsSection";

// All sections on one page, on wide screens. Phones show one at a time
// (src/phone/Settings.tsx).
export function SettingsPage() {
  const { hash } = useLocation();

  // Opened from a search result such as /settings#backup: scroll to it.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  return (
    <>
      <PageHeader title="Settings" />

      <div className="lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <SettingsNav />
        <div className="space-y-6">
          <AppearanceSection />
          <FontSection />
          <ThemeColorsSection />
          <ClassificationSection />
          <GoalsSection />
          <BackupSection />
          <JevSection />
          <IntegrationsSection />
          <CategoriesSection />
        </div>
      </div>
    </>
  );
}

// Follows the scroll position and jumps to a section when clicked. A row of
// chips on small screens, a column beside the sections on large ones.
function SettingsNav() {
  const navigate = useNavigate();
  const [active, setActive] = useState(sectionId(SECTIONS[0].title));
  const ignoreScrollUntil = useRef(0);

  // The current section is the last one whose top has passed a line just below
  // the top of the scrolling area.
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    const update = () => {
      if (Date.now() < ignoreScrollUntil.current) return;
      const line = main.getBoundingClientRect().top + 120;
      let current = sectionId(SECTIONS[0].title);
      for (const { title } of SECTIONS) {
        const id = sectionId(title);
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = id;
      }
      setActive(current);
    };
    update();
    main.addEventListener("scroll", update, { passive: true });
    return () => main.removeEventListener("scroll", update);
  }, []);

  // Keep the current chip in view in the sideways-scrolling phone row.
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const chip = navRef.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const nav = navRef.current;
    if (chip && nav && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: chip.offsetLeft, behavior: "smooth" });
  }, [active]);

  const go = (id: string) => {
    // Don't let sections passing by during the smooth scroll flicker the nav.
    ignoreScrollUntil.current = Date.now() + 900;
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    void navigate({ hash: id }, { replace: true });
  };

  return (
    <nav
      ref={navRef}
      aria-label="Settings sections"
      className="sticky top-0 z-10 -mx-4 mb-4 overflow-x-auto bg-page/90 px-4 py-2 backdrop-blur-md md:-mx-8 md:px-8 lg:top-6 lg:mx-0 lg:mb-0 lg:overflow-visible lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
    >
      <Branches trunkX={8} endX={18} lineClassName="max-lg:hidden">
        <div className="flex w-max gap-1 lg:w-auto lg:flex-col lg:pl-5">
          {SECTIONS.map(({ title, label, icon: Icon }) => {
            const id = sectionId(title);
            return (
              <button
                key={id}
                type="button"
                aria-current={active === id ? "true" : undefined}
                data-branch
                onClick={() => go(id)}
                className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-1.5 text-left text-sm whitespace-nowrap text-caption transition-colors hover:bg-soft hover:text-title focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-[current=true]:bg-surface aria-[current=true]:font-medium aria-[current=true]:text-title aria-[current=true]:shadow-(--card-shadow)"
              >
                <Icon className="size-4 shrink-0" />
                {label ?? title}
              </button>
            );
          })}
        </div>
      </Branches>
    </nav>
  );
}
