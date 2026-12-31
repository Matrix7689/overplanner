import { useMediaQuery } from "../ui/reactbits/environment";

// Below Tailwind's `md`: these screens get the phone view (src/phone/).
export const PHONE_QUERY = "not all and (min-width: 48rem)";

export const isPhone = () => window.matchMedia(PHONE_QUERY).matches;
export const usePhone = () => useMediaQuery(PHONE_QUERY);
