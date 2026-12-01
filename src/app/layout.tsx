import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LanguageProvider } from "@/components/common/LanguageContext";
import { ThemeProvider } from "@/components/common/ThemeContext";
import { FarmerProfileProvider } from "@/components/common/FarmerProfileContext";
import { AppShell } from "@/components/layout/AppShell";
import { PWARegister } from "@/components/common/PWARegister";
import { PWAInstallProvider } from "@/components/common/PWAInstallContext";
import { AnalyticsTracker } from "@/components/common/AnalyticsTracker";

export const viewport: Viewport = {
  themeColor: "#15803d",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://smartfarming-web.vercel.app"),
  title: {
    default: "Smart Farm Assistant | AI Crop Doctor, IoT & Telangana Rythu Portal",
    template: "%s | Smart Farm Assistant",
  },
  description:
    "Smart Farm Assistant — Official bilingual (English & Telugu) AI-powered agronomic advisory, live ESP32 IoT soil moisture & pump automation, Telangana APMC mandi rates, and PJTAU package of practices for farmers.",
  keywords: [
    "Smart Farm Assistant",
    "Smart Farming Assistant",
    "Smart Farm Assistant Telangana",
    "smartfarming-web",
    "AI Crop Disease Diagnosis",
    "Krishi Sahayak AI",
    "ESP32 IoT Soil Moisture Pump",
    "Telangana APMC Mandi Rates",
    "Rythu Digital Portal",
    "PJTAU Package of Practices",
  ],
  authors: [{ name: "Smart Farm Assistant Team" }],
  creator: "Smart Farm Assistant",
  publisher: "Smart Farm Assistant",
  applicationName: "Smart Farm Assistant",
  manifest: "/manifest.json",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
      { url: "/images/smart_farm_app_icon.jpg", sizes: "512x512", type: "image/jpeg" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/images/smart_farm_app_icon.jpg" },
    ],
  },
  verification: {
    google: "6T6_uPweHA5yPTKumhdlNSNq2gEXdzQQ1TVda3CIt5M",
  },
  alternates: {
    canonical: "./",
    languages: {
      "en-IN": "./",
      "te-IN": "./",
    },
  },
  openGraph: {
    title: "Smart Farm Assistant — Telangana Rythu AI & IoT Portal",
    description:
      "Bilingual AI crop disease diagnosis, live ESP32 IoT irrigation control, APMC Mandi rates, and government schemes for farmers.",
    type: "website",
    url: "https://smartfarming-web.vercel.app",
    locale: "en_IN",
    alternateLocale: "te_IN",
    siteName: "Smart Farm Assistant",
    images: [
      {
        url: "/hero-banner.jpg",
        width: 1200,
        height: 630,
        alt: "Smart Farm Assistant — AI & IoT Digital Agriculture Portal",
      },
      {
        url: "/icon-512x512.png",
        width: 512,
        height: 512,
        alt: "Smart Farm Assistant Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Smart Farm Assistant | AI & IoT Digital Agriculture Portal",
    description:
      "AI Crop Disease Diagnosis, live ESP32 IoT soil moisture & pump automation, and Telangana APMC Mandi rates.",
    images: ["/hero-banner.jpg"],
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://smartfarming-web.vercel.app/#website",
      url: "https://smartfarming-web.vercel.app",
      name: "Smart Farm Assistant",
      alternateName: ["Smart Farming Assistant", "Telangana Rythu Digital Portal"],
      description:
        "AI-powered agronomic advisory, live ESP32 IoT irrigation automation, and APMC Mandi rates for Telangana farmers.",
      inLanguage: ["en-IN", "te-IN"],
    },
    {
      "@type": "Organization",
      "@id": "https://smartfarming-web.vercel.app/#organization",
      name: "Smart Farm Assistant",
      url: "https://smartfarming-web.vercel.app",
      logo: "https://smartfarming-web.vercel.app/icon-512x512.png",
    },
    {
      "@type": "WebApplication",
      "@id": "https://smartfarming-web.vercel.app/#webapp",
      name: "Smart Farm Assistant",
      url: "https://smartfarming-web.vercel.app",
      applicationCategory: "AgricultureApplication",
      operatingSystem: "Web, Android, iOS",
      browserRequirements: "Requires JavaScript. Supports offline PWA mode.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
      description:
        "Multimodal AI plant disease diagnosis, bilingual Krishi Sahayak advisor, dual-zone ESP32 IoT soil moisture telemetry and pump automation, and live APMC Mandi rates.",
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100 selection:bg-agri-200 selection:text-agri-900">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <ThemeProvider>
          <LanguageProvider>
            <FarmerProfileProvider>
              <PWAInstallProvider>
                <PWARegister />
                <AnalyticsTracker />
                <AppShell>{children}</AppShell>
              </PWAInstallProvider>
            </FarmerProfileProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
