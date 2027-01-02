import { GalleryHorizontalEnd } from "lucide-react";
import { Link } from "react-router";
import { button } from "../ui/Button";

// Goes through the Inbox one card at a time.
export const TriageLink = () => (
  <Link to="/inbox?view=triage" className={button({ variant: "outlined", size: "sm" })}>
    <GalleryHorizontalEnd className="size-4" aria-hidden />
    Triage
  </Link>
);
