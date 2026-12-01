import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Crop Disease Diagnosis",
  description:
    "Upload leaf photos or describe crop symptoms in Telugu or English for CIBRC-verified crop disease diagnosis and dosage guidance on Smart Farm Assistant.",
  alternates: { canonical: "/diagnosis" },
};

export default function DiagnosisLayout({ children }: { children: React.ReactNode }) {
  return children;
}
