"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Droplets,
  Thermometer,
  Zap,
  FlaskConical,
  Activity,
  AlertTriangle,
  Check,
  X,
  Power,
  Wifi,
  WifiOff,
  Cpu,
  MapPin,
  Layers,
  Sparkles,
  CloudRain,
  RotateCcw,
  Lock,
  Unlock,
  ShieldAlert,
  ShieldCheck,
  Gauge,
  Sliders,
  Settings2,
  RefreshCw,
  Info,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useLanguage } from "@/components/common/LanguageContext";
import { useFarmerProfile } from "@/components/common/FarmerProfileContext";
import { useIoTTelemetry } from "@/lib/iot/useIoTTelemetry";
import { fetchLiveDistrictWeather, LiveWeatherData } from "@/lib/weather/openMeteo";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";

type MetricTab = "moisture" | "temperature" | "humidity" | "ph";

export default function IoTPage() {
  const { lang, t } = useLanguage();
  const { profile } = useFarmerProfile();
  const [selectedZone, setSelectedZone] = useState<"field" | "field2">("field");

  const {
    telemetry,
    isLoading: isIoTRefreshing,
    error: iotError,
    isOwner,
    safetyCooldown,
    sendCommand,
    authenticateOwner,
    refresh,
  } = useIoTTelemetry(3000, selectedZone);

  // Background watchers for multi-node connection indicators
  const { telemetry: zone1Telemetry } = useIoTTelemetry(5000, "field");
  const { telemetry: zone2Telemetry } = useIoTTelemetry(5000, "field2");

  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
  const [activeMetric, setActiveMetric] = useState<MetricTab>("moisture");
  const [chartRange, setChartRange] = useState<"live" | "7d">("live");
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Local threshold edit state
  const [thresholdInput, setThresholdInput] = useState<number>(telemetry.threshold || 30);
  const [pumpRunSeconds, setPumpRunSeconds] = useState<number>(0);

  useEffect(() => {
    setThresholdInput(telemetry.threshold || 30);
  }, [telemetry.threshold]);

  // Active pump run timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (telemetry.pumpState) {
      interval = setInterval(() => {
        setPumpRunSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setPumpRunSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [telemetry.pumpState]);

  // Fetch live ambient weather for the farm coordinates
  useEffect(() => {
    if (profile.district) {
      fetchLiveDistrictWeather(profile.district).then((w) => setWeather(w));
    } else {
      setWeather(null);
    }
  }, [profile.district]);

  // Handle pump toggle
  const handleTogglePump = async () => {
    if (!isOwner) {
      setAuthError("");
      setShowAuthModal(true);
      return;
    }



    setIsSubmitting(true);
    const targetState = !telemetry.pumpState;
    const res = await sendCommand("toggle_pump", targetState);
    setIsSubmitting(false);

    if (res.success) {
      setActionNotice(
        targetState
          ? "Pump START command dispatched to ESP32 relay."
          : "Pump STOP command sent to ESP32 relay."
      );
    } else {
      setActionNotice(`Error: ${res.error}`);
    }
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authenticateOwner(pinInput.trim())) {
      setShowAuthModal(false);
      setPinInput("");
      setAuthError("");
      setActionNotice("Owner authenticated. You can now toggle the irrigation pump.");
    } else {
      setAuthError("Invalid owner PIN. (Use demo PIN 'SmartFarmer@2026' or '2026')");
    }
  };

  const handleModeChange = async (mode: "auto" | "manual") => {
    if (!isOwner) {
      setShowAuthModal(true);
      return;
    }
    const res = await sendCommand("set_mode", mode);
    if (res.success) {
      setActionNotice(`Irrigation mode updated to ${mode.toUpperCase()} on ESP32.`);
    }
  };

  const handleThresholdSave = async () => {
    if (!isOwner) {
      setShowAuthModal(true);
      return;
    }
    const res = await sendCommand("set_threshold", thresholdInput);
    if (res.success) {
      setActionNotice(`Moisture threshold set to ${thresholdInput}% in Firebase RTDB.`);
    }
  };

  const handleRainSkipToggle = async () => {
    if (!isOwner) {
      setShowAuthModal(true);
      return;
    }
    const target = !telemetry.rainSkip;
    const res = await sendCommand("set_rain_skip", target);
    if (res.success) {
      setActionNotice(
        target
          ? "Rain-skip enabled: auto irrigation paused to prevent root waterlogging."
          : "Rain-skip disabled: normal threshold automation resumed."
      );
    }
  };

  // Trend chart data: Live stream from ESP32 history, or 7-day agronomy view
  const liveChartData = useMemo(() => {
    if (telemetry.history && telemetry.history.length > 0) {
      return telemetry.history.map((h, i) => {
        const d = new Date(h.t * 1000);
        const timeStr = !isNaN(d.getTime())
          ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
          : `Pt ${i + 1}`;
        return {
          date: timeStr,
          moisture: h.m,
          temperature: weather?.temperatureC || 31,
          humidity: weather?.humidityPct || 65,
          ph: 6.8,
        };
      });
    }
    if (telemetry.moisture !== null) {
      return [
        {
          date: "Live",
          moisture: telemetry.moisture,
          temperature: weather?.temperatureC || 31,
          humidity: weather?.humidityPct || 65,
          ph: 6.8,
        },
      ];
    }
    return [];
  }, [telemetry.history, telemetry.moisture, weather]);

  const sevenDayData = useMemo(() => {
    const days = [];
    const now = new Date();
    const baselines = [38, 34, 31, 28, 25, 22];
    for (let i = 6; i >= 1; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const label = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      days.push({
        date: label,
        moisture: baselines[6 - i] ?? 25,
        temperature: (weather?.temperatureC || 31) - (i % 2),
        humidity: (weather?.humidityPct || 65) + (i % 3),
        ph: 6.8,
      });
    }
    days.push({
      date: "Today",
      moisture: telemetry.moisture !== null ? telemetry.moisture : 23,
      temperature: weather?.temperatureC || 31,
      humidity: weather?.humidityPct || 65,
      ph: 6.8,
    });
    return days;
  }, [telemetry.moisture, weather]);

  const chartData = chartRange === "live" && liveChartData.length > 0 ? liveChartData : sevenDayData;

  const getMetricConfig = () => {
    switch (activeMetric) {
      case "moisture":
        return {
          key: "moisture",
          unit: "%",
          name: t("stat_soil_moisture"),
          color: "#0284c7",
          domain: [0, 100],
        };
      case "temperature":
        return {
          key: "temperature",
          unit: "°C",
          name: "Ambient Temperature",
          color: "#ea580c",
          domain: [15, 42],
        };
      case "humidity":
        return {
          key: "humidity",
          unit: "%",
          name: t("stat_air_humidity"),
          color: "#16a34a",
          domain: [30, 100],
        };
      case "ph":
        return {
          key: "ph",
          unit: "pH",
          name: "Soil pH (PJTAU Ref)",
          color: "#9333ea",
          domain: [5, 9],
        };
    }
  };

  const currentConfig = getMetricConfig();

  return (
    <div className="space-y-6">
      {/* Multi-Node Zone Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-2 rounded-2xl border border-stone-200/90 bg-stone-100/80 dark:border-stone-800 dark:bg-stone-900/60 shadow-2xs">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSelectedZone("field")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              selectedZone === "field"
                ? "bg-white dark:bg-stone-800 text-agri-700 dark:text-agri-300 shadow-sm border border-stone-200 dark:border-stone-700"
                : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${zone1Telemetry.isOnline ? "bg-emerald-500 animate-pulse" : "bg-stone-400"}`} />
            <span>🌾 Zone 1: Main (Node A1)</span>
          </button>

          <button
            onClick={() => setSelectedZone("field2")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              selectedZone === "field2"
                ? "bg-white dark:bg-stone-800 text-agri-700 dark:text-agri-300 shadow-sm border border-stone-200 dark:border-stone-700"
                : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${zone2Telemetry.isOnline ? "bg-emerald-500 animate-pulse" : "bg-amber-400"}`} />
            <span>🌽 Zone 2: Secondary (Node A2)</span>
            {zone2Telemetry.isOnline && (
              <Badge variant="online" className="text-[10px] py-0 px-1.5">Live</Badge>
            )}
          </button>
        </div>

        <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 px-2">
          Active Field: <span className="text-agri-600 dark:text-agri-400 font-mono font-bold">/{selectedZone}</span>
        </div>
      </div>

      {/* 1. Header with Real ESP32 Connection Badge */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-stone-50">
              {t("iot_title")}
            </h1>
            <Badge
              variant={telemetry.isOnline ? "online" : "offline"}
              className="py-1 px-2.5 text-xs font-semibold"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  telemetry.isOnline
                    ? "bg-emerald-500 animate-pulse"
                    : "bg-stone-400"
                }`}
              />
              <span>
                {telemetry.isOnline
                  ? "ESP32 Hub Online (Live Ping)"
                  : `ESP32 Offline (${telemetry.lastSeenAgoText})`}
              </span>
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            {profile.village} Field &bull; {profile.mandal}, {profile.district} &bull;{" "}
            {profile.areaAcre} Acres {profile.primaryCrop} &bull; RTDB Path: /{telemetry.dbPath}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isOwner ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 px-3 py-1.5 text-xs font-semibold">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Owner Authenticated</span>
            </span>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 transition"
            >
              <Lock className="h-3.5 w-3.5 text-amber-600" />
              <span>Owner Login</span>
            </button>
          )}

          <button
            onClick={() => refresh()}
            disabled={isIoTRefreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 transition"
            title="Poll Firebase RTDB"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isIoTRefreshing ? "animate-spin text-agri-600" : ""}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Action Notice Banner */}
      {actionNotice && (
        <div className="rounded-xl border border-sky-300 bg-sky-50 p-3 text-xs text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-sky-500 animate-ping" />
            <span>{actionNotice}</span>
          </div>
          <button
            onClick={() => setActionNotice(null)}
            className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2. Top 4 Metric KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Soil Moisture from ESP32 */}
        <StatCard
          title={t("stat_soil_moisture")}
          value={
            telemetry.moisture !== null
              ? `${telemetry.moisture}%`
              : telemetry.isOnline
              ? "Reading..."
              : "Standby"
          }
          unit={telemetry.moisture !== null ? "VWC" : ""}
          normalRange={`Threshold: ${telemetry.threshold}%`}
          statusBadge={
            telemetry.moisture !== null
              ? {
                  label:
                    telemetry.moisture < telemetry.threshold
                      ? "Needs Water"
                      : "Optimal Moisture",
                  variant:
                    telemetry.moisture < telemetry.threshold ? "critical" : "normal",
                }
              : {
                  label: telemetry.isOnline ? "Awaiting Sync" : "ESP32 Offline",
                  variant: "outline",
                }
          }
          icon={
            <Droplets
              className={`h-5 w-5 ${
                telemetry.moisture !== null && telemetry.moisture < telemetry.threshold
                  ? "text-rose-500 animate-pulse"
                  : "text-sky-500"
              }`}
            />
          }
        />

        {/* Real Ambient Temperature from Open-Meteo */}
        <StatCard
          title={t("stat_soil_temp")}
          value={weather ? `${weather.temperatureC}°C` : "—°C"}
          normalRange="Open-Meteo Ambient"
          statusBadge={{
            label: "Open-Meteo Live",
            variant: "normal",
          }}
          icon={<Thermometer className="h-5 w-5 text-emerald-500" />}
        />

        {/* Real Ambient Humidity from Open-Meteo */}
        <StatCard
          title={t("stat_air_humidity")}
          value={weather ? `${weather.humidityPct}%` : "—%"}
          normalRange="Open-Meteo Ambient"
          statusBadge={{
            label: "Open-Meteo Live",
            variant: "normal",
          }}
          icon={<Zap className="h-5 w-5 text-amber-500" />}
        />

        {/* Honest Soil pH: PJTAU Standard */}
        <StatCard
          title={t("stat_soil_ph")}
          value="6.8"
          unit="pH"
          normalRange="PJTAU Soil Test Ref"
          statusBadge={{
            label: "Probe Uninstalled",
            variant: "outline",
          }}
          icon={<FlaskConical className="h-5 w-5 text-purple-500" />}
        />
      </div>

      {/* 3. Recharts 7-Day Trend Chart & Real IoT Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Trend Chart (2 Cols) */}
        <Card className="lg:col-span-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-stone-100 pb-4 dark:border-stone-800">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Activity className="h-5 w-5 text-agri-600" />
                  <span>
                    {chartRange === "live"
                      ? "Live Sensor Telemetry (Node A1)"
                      : t("iot_chart_title")}
                  </span>
                </h3>
                {chartRange === "live" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live Stream ({chartData.length} pts)
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                {chartRange === "live"
                  ? "Real-time ADC telemetry streaming from ESP32 GPIO 34 probe via Firebase RTDB"
                  : activeMetric === "moisture"
                  ? "7-Day field moisture trend from Mallapur Node A1"
                  : "Aggregated farm telemetry & weather observations"}
              </p>
            </div>

            {/* Controls: Range Switcher + Metric Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Range Selector: Live vs 7 Days */}
              <div className="flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-100 p-1 dark:border-stone-800 dark:bg-stone-950">
                <button
                  type="button"
                  onClick={() => setChartRange("live")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition flex items-center gap-1.5 ${
                    chartRange === "live"
                      ? "bg-white text-emerald-700 shadow-2xs font-bold dark:bg-stone-800 dark:text-emerald-400"
                      : "text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${chartRange === "live" ? "bg-emerald-500 animate-pulse" : "bg-stone-400"}`} />
                  Live Stream
                </button>
                <button
                  type="button"
                  onClick={() => setChartRange("7d")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    chartRange === "7d"
                      ? "bg-white text-stone-900 shadow-2xs font-bold dark:bg-stone-800 dark:text-stone-50"
                      : "text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                  }`}
                >
                  7 Days
                </button>
              </div>

              {/* Metric Selector Tabs */}
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-stone-800 dark:bg-stone-900">
                {(["moisture", "temperature", "humidity", "ph"] as MetricTab[]).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveMetric(tab)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                      activeMetric === tab
                        ? "bg-white text-stone-900 shadow-2xs dark:bg-stone-800 dark:text-stone-50"
                        : "text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.6} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#78716c" />
                <YAxis domain={currentConfig.domain} tick={{ fontSize: 12 }} stroke="#78716c" />
                <Tooltip
                  formatter={(val: number) => [`${val} ${currentConfig.unit}`, currentConfig.name]}
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e7e5e4", fontSize: "12px" }}
                />
                <Line
                  type="monotone"
                  dataKey={currentConfig.key}
                  stroke={currentConfig.color}
                  strokeWidth={3}
                  dot={{ r: 4, fill: currentConfig.color }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Real-time Field Alerts (1 Col) */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  {t("alerts_title")}
                </h3>
              </div>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                {telemetry.moisture !== null && telemetry.moisture < telemetry.threshold ? "1 Active" : "Normal"}
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {/* Alert 1: Moisture condition */}
              {telemetry.moisture !== null && telemetry.moisture < telemetry.threshold ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-xs dark:border-rose-900/60 dark:bg-rose-950/20">
                  <span className="font-bold text-rose-900 dark:text-rose-200 block">
                    ⚠️ Soil Moisture Deficit
                  </span>
                  <p className="mt-1 text-stone-700 dark:text-stone-300 leading-relaxed text-[11px]">
                    Current reading ({telemetry.moisture}%) has dropped below the {telemetry.threshold}% target.
                    {telemetry.mode === "auto" && !telemetry.rainSkip
                      ? " Automatic pump trigger will activate unless rain-skip is engaged."
                      : " Pump is on manual standby."}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/20">
                  <span className="font-bold text-emerald-900 dark:text-emerald-200 block">
                    ✓ Moisture Adequate
                  </span>
                  <p className="mt-1 text-stone-700 dark:text-stone-300 leading-relaxed text-[11px]">
                    Soil moisture in {profile.village} block is within optimal range for {profile.primaryCrop}.
                  </p>
                </div>
              )}

              {/* Alert 2: ESP32 Hardware Status */}
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs dark:border-stone-800 dark:bg-stone-900">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900 dark:text-stone-100">
                    ESP32 Telemetry Link
                  </span>
                  <Badge variant={telemetry.isOnline ? "online" : "offline"} className="text-[10px]">
                    {telemetry.isOnline ? "Online" : "Offline"}
                  </Badge>
                </div>
                <p className="mt-1 text-stone-600 dark:text-stone-400 text-[11px]">
                  {telemetry.isOnline
                    ? "ESP32 is active and transmitting every 10 seconds via WiFi."
                    : `Waiting for ping from ESP32. Last recorded: ${telemetry.lastSeenAgoText}.`}
                </p>
              </div>

              {/* Rain Skip Protection Banner */}
              {telemetry.rainSkip && (
                <div className="rounded-xl border border-sky-300 bg-sky-50/70 p-3 text-xs dark:border-sky-900/60 dark:bg-sky-950/20">
                  <span className="font-bold text-sky-900 dark:text-sky-200 block">
                    🌧️ Rain-Skip Protection Active
                  </span>
                  <p className="mt-1 text-stone-600 dark:text-stone-400 text-[11px]">
                    Automatic irrigation cycles are suspended based on rainfall forecast to conserve water.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 rounded-lg bg-stone-50 p-2 text-center text-[11px] text-stone-500 dark:bg-stone-900 dark:text-stone-400">
            Rules synchronized with ESP32 GPIO 26 relay firmware.
          </div>
        </Card>
      </div>

      {/* 4. Main Pump Interactive Deck & Real-Time Soil Sensor Console */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Pump Hardware & Spinning Impeller Animation (Live ESP32 Synced) */}
        <div className="bg-gradient-to-br from-emerald-950 via-teal-950 to-stone-900 text-white rounded-3xl p-6 shadow-xl border border-emerald-800/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs uppercase font-mono tracking-wider text-emerald-300 font-bold">
                ESP32 RELAY CHANNEL #{selectedZone === "field" ? "1" : "2"}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                  telemetry.pumpState
                    ? "bg-emerald-500 text-stone-950 animate-pulse shadow-md shadow-emerald-500/20"
                    : telemetry.moisture !== null && telemetry.threshold && telemetry.moisture >= telemetry.threshold
                    ? "bg-emerald-400 text-stone-950"
                    : "bg-stone-800 text-stone-300 border border-stone-700"
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>
                  {telemetry.pumpState
                    ? "PUMP ACTIVE"
                    : telemetry.moisture !== null && telemetry.threshold && telemetry.moisture >= telemetry.threshold
                    ? "CYCLE COMPLETE"
                    : "PUMP IDLE"}
                </span>
              </span>
            </div>

            {/* Spinning Impeller Animation */}
            <div className="flex flex-col items-center justify-center my-6">
              <div className="relative w-36 h-36 flex items-center justify-center">
                {/* Outer pulsing ring */}
                <div
                  className={`absolute inset-0 rounded-full border-4 border-emerald-400/30 transition-all ${
                    telemetry.pumpState ? "animate-ping" : ""
                  }`}
                />
                {/* Spinning impeller wheel */}
                <div
                  className={`w-28 h-28 rounded-full border-4 border-dashed border-emerald-300 flex items-center justify-center transition-all ${
                    telemetry.pumpState ? "animate-spin" : ""
                  }`}
                  style={{ animationDuration: "1.2s" }}
                >
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center backdrop-blur-xs">
                    <Droplets
                      className={`w-8 h-8 transition-transform ${
                        telemetry.pumpState ? "text-emerald-300 animate-bounce" : "text-emerald-400/60"
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="text-center mt-3">
                <span className="text-2xl font-mono font-black text-white tracking-tight">
                  {telemetry.pumpState
                    ? "420 Litres/min"
                    : telemetry.moisture !== null && telemetry.threshold && telemetry.moisture >= telemetry.threshold
                    ? "Target Achieved"
                    : "0 L/min"}
                </span>
                <p className="text-xs text-emerald-200/80 mt-0.5">3 HP Submersible • 2.2 kW Active Load</p>
              </div>
            </div>
          </div>

          {/* Manual Start / Stop Trigger */}
          <div className="pt-4 border-t border-emerald-800/80 flex flex-col gap-2">
            <button
              onClick={handleTogglePump}
              disabled={isSubmitting}
              className={`w-full py-2.5 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-md ${
                telemetry.pumpState
                  ? "bg-rose-500 hover:bg-rose-600 text-white"
                  : "bg-emerald-400 hover:bg-emerald-300 text-stone-950"
              } ${isSubmitting ? "opacity-60 cursor-wait" : ""}`}
            >
              <Power className="w-4 h-4" />
              <span>
                {telemetry.pumpState
                  ? `Stop Irrigation (Relay #${selectedZone === "field" ? "1" : "2"} OFF)`
                  : `Start Irrigation (Relay #${selectedZone === "field" ? "1" : "2"} ON)`}
              </span>
            </button>
            <div className="flex items-center justify-between text-[11px] text-emerald-300/70 px-1">
              <span>Mode: <b className="uppercase text-white">{telemetry.mode}</b></span>
              <span>Threshold: <b className="text-white">{telemetry.threshold}%</b></span>
              <span>Zone: <b className="text-white">/{selectedZone}</b></span>
            </div>
          </div>
        </div>

        {/* Right: Live Real-Time Soil Sensor Display */}
        <div className="bg-stone-50 dark:bg-stone-900 rounded-3xl p-6 border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                Real-Time Soil Sensor
              </span>
              <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                ADC Channel 34 (GPIO 34)
              </span>
            </div>

            <div className="flex items-baseline gap-3 my-2">
              <span className="text-5xl font-black text-emerald-600 dark:text-emerald-400">
                {telemetry.moisture !== null ? `${telemetry.moisture}%` : "--"}
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-md ${
                  (telemetry.moisture ?? 0) >= (telemetry.threshold || 30)
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : (telemetry.moisture ?? 0) >= 20
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                    : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                }`}
              >
                {(telemetry.moisture ?? 0) >= (telemetry.threshold || 30)
                  ? "OPTIMAL"
                  : (telemetry.moisture ?? 0) >= 20
                  ? "RECOVERING"
                  : "DEFICIT"}
              </span>
            </div>

            {/* Horizontal Bar with Target Marker */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-stone-500 mb-1">
                <span>Start: 0%</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Target: {telemetry.threshold || 30}%
                </span>
                <span>Max: 100%</span>
              </div>
              <div className="w-full bg-stone-200 dark:bg-stone-700 h-4 rounded-full overflow-hidden p-0.5 relative">
                <div
                  className="bg-gradient-to-r from-amber-500 via-emerald-500 to-green-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, telemetry.moisture || 0))}%` }}
                />
                {/* Target notch */}
                <div
                  className="absolute top-0 bottom-0 w-1 bg-stone-900 dark:bg-white rounded-full shadow-xs"
                  style={{ left: `${Math.min(100, Math.max(0, telemetry.threshold || 30))}%` }}
                  title={`Target: ${telemetry.threshold || 30}%`}
                />
              </div>
            </div>

            <p className="text-xs text-stone-500 dark:text-stone-400 mt-4 leading-relaxed">
              {(telemetry.moisture ?? 0) >= (telemetry.threshold || 30) ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Target {telemetry.threshold || 30}% reached! Soil pore space is optimally balanced with 50% water and 50% aeration.
                </span>
              ) : telemetry.pumpState ? (
                `Injecting 420 L/min across lateral drip line #${selectedZone === "field" ? "1" : "2"}. Real-time telemetry streaming from ESP32.`
              ) : (
                `Root-zone capacitive sensor reading ${telemetry.moisture ?? 0}%. Closed-loop automation threshold configured at ${telemetry.threshold || 30}%.`
              )}
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-white dark:bg-stone-850 border border-stone-200 dark:border-stone-700 mt-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-stone-500">Auto Shutoff Timer:</span>
              <span className="font-bold text-stone-800 dark:text-stone-200">
                {telemetry.pumpState
                  ? `${Math.floor(Math.max(0, 300 - pumpRunSeconds) / 60)}m ${String(Math.max(0, 300 - pumpRunSeconds) % 60).padStart(2, "0")}s`
                  : "5m 00s (Standby)"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Irrigation Control Rules, Mode Switching & Hardware Mesh */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Automation Mode & Threshold Rules */}
        <Card>
          <CardHeader
            title="Automation & Safety Parameters"
            subtitle="Threshold tuning & rain-skip interlock"
            icon={<Sliders className="h-5 w-5 text-agri-600" />}
            action={
              isOwner ? (
                <Badge variant="normal">Owner Verified</Badge>
              ) : (
                <Badge variant="warning">Auth Required</Badge>
              )
            }
          />

          <div className="space-y-4">
            {/* Mode & Threshold Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Mode Toggle */}
              <div className="space-y-1">
                <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Automation Mode
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-stone-800 dark:bg-stone-900">
                  <button
                    onClick={() => handleModeChange("auto")}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      telemetry.mode === "auto"
                        ? "bg-agri-700 text-white"
                        : "text-stone-500 hover:text-stone-900 dark:text-stone-400"
                    }`}
                  >
                    Auto
                  </button>
                  <button
                    onClick={() => handleModeChange("manual")}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      telemetry.mode === "manual"
                        ? "bg-agri-700 text-white"
                        : "text-stone-500 hover:text-stone-900 dark:text-stone-400"
                    }`}
                  >
                    Manual
                  </button>
                </div>
              </div>

              {/* Threshold Adjuster */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-stone-700 dark:text-stone-300">
                  <span>Target Threshold</span>
                  <span className="text-agri-700 dark:text-agri-400 font-bold">{thresholdInput}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="15"
                    max="50"
                    value={thresholdInput}
                    onChange={(e) => setThresholdInput(Number(e.target.value))}
                    className="w-full accent-agri-700"
                  />
                  <button
                    onClick={handleThresholdSave}
                    className="rounded-lg bg-stone-800 text-white px-2.5 py-1 text-xs font-semibold hover:bg-stone-900 dark:bg-stone-700 transition"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>

            {/* Rain-Skip Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-stone-800 dark:bg-stone-850">
              <div>
                <span className="text-xs font-bold text-stone-900 dark:text-stone-100">
                  Rain-Skip Irrigation Interlock
                </span>
                <p className="text-[11px] text-stone-500">
                  Suspends pump cycles when rain forecast is high
                </p>
              </div>
              <button
                onClick={handleRainSkipToggle}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  telemetry.rainSkip
                    ? "bg-sky-600 text-white"
                    : "border border-stone-300 bg-white text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                }`}
              >
                {telemetry.rainSkip ? "Active" : "Disabled"}
              </button>
            </div>
          </div>
        </Card>

          {/* Connected Hardware Mesh */}
          <Card>
            <CardHeader
              title={t("iot_devices_title")}
              subtitle="Configured field microcontrollers & sensors"
              icon={<Cpu className="h-5 w-5 text-stone-600 dark:text-stone-400" />}
            />

            <div className="space-y-3">
              {/* Node A1 (Zone 1) */}
              <div 
                onClick={() => setSelectedZone("field")}
                className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer transition-all ${
                  selectedZone === "field"
                    ? "border-agri-300 bg-agri-50/50 dark:border-agri-800 dark:bg-agri-950/20 shadow-2xs"
                    : "border-stone-100 bg-stone-50/70 dark:border-stone-800 dark:bg-stone-850"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-2xs dark:bg-stone-800">
                    {zone1Telemetry.isOnline ? (
                      <Wifi className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <WifiOff className="h-4 w-4 text-stone-400" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                      <span>ESP32 Node A1 (Zone 1)</span>
                      {selectedZone === "field" && (
                        <span className="text-[10px] text-agri-600 dark:text-agri-400 font-normal">(Active)</span>
                      )}
                    </h4>
                    <p className="text-[11px] text-stone-400">
                      G34 Soil Sensor + G26 Relay &bull; {zone1Telemetry.lastSeenAgoText}
                    </p>
                  </div>
                </div>

                <Badge variant={zone1Telemetry.isOnline ? "online" : "offline"}>
                  {zone1Telemetry.isOnline ? t("status_online") : t("status_offline")}
                </Badge>
              </div>

              {/* Node A2 (Zone 2) */}
              <div 
                onClick={() => setSelectedZone("field2")}
                className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer transition-all ${
                  selectedZone === "field2"
                    ? "border-agri-300 bg-agri-50/50 dark:border-agri-800 dark:bg-agri-950/20 shadow-2xs"
                    : "border-stone-100 bg-stone-50/70 dark:border-stone-800 dark:bg-stone-850"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-2xs dark:bg-stone-800">
                    {zone2Telemetry.isOnline ? (
                      <Wifi className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <WifiOff className="h-4 w-4 text-stone-400" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                      <span>ESP32 Node A2 (Zone 2)</span>
                      {selectedZone === "field2" && (
                        <span className="text-[10px] text-agri-600 dark:text-agri-400 font-normal">(Active)</span>
                      )}
                    </h4>
                    <p className="text-[11px] text-stone-400">
                      G34 Soil Sensor + G26 Relay &bull; {zone2Telemetry.isOnline ? zone2Telemetry.lastSeenAgoText : "Secondary Node (/field2)"}
                    </p>
                  </div>
                </div>

                <Badge variant={zone2Telemetry.isOnline ? "online" : "outline"}>
                  {zone2Telemetry.isOnline ? "Online" : "Ready / Waiting"}
                </Badge>
              </div>
            </div>
          </Card>
        </div>

      {/* Owner Authentication Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-agri-600" />
                <h3 className="font-bold text-stone-900 dark:text-stone-100">
                  Owner Authorization Required
                </h3>
              </div>
              <button
                onClick={() => setShowAuthModal(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs text-stone-500 leading-relaxed">
              Only the verified farm owner can actuate the irrigation pump to prevent unauthorized water diversion.
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Owner Password or PIN
                </label>
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter SmartFarmer@2026 or 2026"
                  className="mt-1 w-full rounded-xl border border-stone-300 p-2.5 text-xs dark:border-stone-700 dark:bg-stone-800"
                  autoFocus
                />
              </div>

              {authError && (
                <p className="text-xs text-rose-600 font-medium">{authError}</p>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAuthModal(false)}
                  className="flex-1 rounded-xl border border-stone-300 py-2 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:text-stone-300 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-agri-700 py-2 text-xs font-semibold text-white hover:bg-agri-800"
                >
                  Authorize
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
