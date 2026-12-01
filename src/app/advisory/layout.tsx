import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Krishi Sahayak AI Crop Advisory",
  description:
    "Bilingual Telugu & English AI agronomic advisor grounded in PJTAU research publications and Vyavasaya Panchangam on Smart Farm Assistant.",
  alternates: { canonical: "/advisory" },
};

export default function AdvisoryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
