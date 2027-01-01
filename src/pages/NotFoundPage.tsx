import { Link } from "react-router";
import { usePhone } from "../lib/usePhone";

export function NotFoundPage() {
  const phone = usePhone();
  return (
    <div className="py-20 text-center">
      <p className="text-sm text-caption">Nothing here.</p>
      <Link to="/" className="mt-2 inline-block text-sm max-md:py-3 underline hover:text-body">
        Back to {phone ? "Home" : "Dashboard"}
      </Link>
    </div>
  );
}
