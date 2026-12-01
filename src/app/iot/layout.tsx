import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ESP32 IoT Soil Moisture & Pump Control",
  description:
    "Real-time multi-zone ESP32 soil moisture telemetry and automated irrigation pump relay control on Smart Farm Assistant.",
  alternates: { canonical: "/iot" },
};

export default function IoTLayout({ children }: { children: React.ReactNode }) {
  return children;
}
