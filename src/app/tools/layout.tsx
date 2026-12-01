import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Agronomic Seed & Fertilizer Calculators",
  description:
    "PJTAU scientific NPK fertilizer deduction calculator and seed rate estimator for Telangana crops on Smart Farm Assistant.",
  alternates: { canonical: "/tools" },
};

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
