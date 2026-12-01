import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Telangana & Central Government Farmer Schemes",
  description:
    "Unified eligibility guide for Rythu Bharosa, PM-KISAN, Rythu Bima, PMFBY, and PM-KUSUM solar pumps on Smart Farm Assistant.",
  alternates: { canonical: "/schemes" },
};

export default function SchemesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
