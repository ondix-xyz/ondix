import { BRAND } from "@/config/brand";

export const NAV = [
  { href: "/claims", label: "Claims" },
  { href: "/rerun", label: "Rerun" },
  { href: "/ledger", label: "Ledger" },
  { href: "/method", label: "Method" },
  { href: "/token", label: BRAND.symbol },
] as const;

/** Every public route, for the sitemap. */
export const ROUTES = ["/", "/claims", "/rerun", "/register", "/ledger", "/method", "/token"] as const;
