import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Telangana APMC Mandi Rates",
  description:
    "Live APMC market yard prices, Telangana ₹500/Qtl fine rice bonus calculations, and payout estimator on Smart Farm Assistant.",
  alternates: { canonical: "/market" },
};

export default function MarketLayout({ children }: { children: React.ReactNode }) {
  return children;
}
