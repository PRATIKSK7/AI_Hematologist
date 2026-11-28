"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Microscope,
  ZoomIn,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Zap,
  Activity,
  ShieldAlert,
  Calendar,
  Play,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import {
  hematologyApi,
  DashboardStats,
  HealthStatus,
  DebugStatus,
  resolveMediaUrl,
} from "@/lib/api";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import {
  RbcClusterIcon,
  TotalCellsIcon,
  ErythrocyteDiscIcon,
  LeukocyteCellIcon,
  PlateletClusterIcon,
  Sparkline,
  CircularGauge,
} from "@/components/BloodCellIcons";
import { DEFAULT_SETTINGS, loadWorkspaceSettings, WorkspaceSettings } from "@/lib/settings";

const DONUT_COLORS: Record<string, string> = {
  RBC: "#DC3545",
  WBC: "#3B82F6",
  Platelets: "#F59E0B",
};

interface DonutTooltipProps {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; payload?: { percentage?: number } }>;
}

function DistributionTooltip({ active, payload }: DonutTooltipProps) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-lg bg-[#091120] border border-slate-700/80 px-3 py-2 shadow-2xl text-xs">
      <div className="font-semibold text-white">{item.name}</div>
      <div className="text-slate-300 mt-0.5 font-mono tabular-nums">
        {(item.value || 0).toLocaleString()} ({item.payload?.percentage ?? 0}%)
      </div>
    </div>
  );
}

function formatRelativeTime(isoString?: string | null): string {
  if (!isoString) return "Recently";
  const date = new Date(isoString);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [filteredStats, setFilteredStats] = useState<DashboardStats | null>(null);
  const [distDays, setDistDays] = useState<number | undefined>(undefined);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [debug, setDebug] = useState<DebugStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const t = window.setTimeout(() => setSettings(loadWorkspaceSettings()), 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      hematologyApi.getDashboardStats(),
      hematologyApi.getHealth(),
      hematologyApi.getDebugStatus(),
    ])
      .then(([statsRes, healthRes, debugRes]) => {
        if (!active) return;
        if (statsRes.status === "fulfilled") {
          setStats(statsRes.value);
          setFilteredStats(statsRes.value);
          setApiError(null);
        } else {
          setApiError("Unable to reach the FastAPI backend at http://127.0.0.1:8000.");
        }
        if (healthRes.status === "fulfilled") setHealth(healthRes.value);
        if (debugRes.status === "fulfilled") setDebug(debugRes.value);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePeriodChange = async (nextVal: string) => {
    const days = nextVal === "all" ? undefined : Number(nextVal);
    setDistDays(days);
    try {
      const data = await hematologyApi.getDashboardStats(days);
      setFilteredStats(data);
    } catch {
      // Keep current chart if network fails
    }
  };

  const activeDistStats = filteredStats || stats;

  const pieData = useMemo(() => {
    if (!activeDistStats) return [];
    return [
      {
        name: "RBC",
        value: activeDistStats.cell_distribution.RBC.count,
        percentage: activeDistStats.cell_distribution.RBC.percentage,
      },
      {
        name: "WBC",
        value: activeDistStats.cell_distribution.WBC.count,
        percentage: activeDistStats.cell_distribution.WBC.percentage,
      },
      {
        name: "Platelets",
        value: activeDistStats.cell_distribution.Platelets.count,
        percentage: activeDistStats.cell_distribution.Platelets.percentage,
      },
    ].filter((d) => d.value > 0);
  }, [activeDistStats]);

  // Real chronological series from recent stored samples for sparklines
  const sparkSeries = useMemo(() => {
    const items = [...(stats?.recent_analyses || [])].reverse();
    return {
      totalCells: items.map((r) => r.counts?.total_cells ?? 0),
      rbc: items.map((r) => r.counts?.rbc_count ?? 0),
      wbc: items.map((r) => r.counts?.wbc_count ?? 0),
      platelets: items.map((r) => r.counts?.platelet_count ?? 0),
      conf: items.map((r) => Math.round((r.statistics?.avg_confidence ?? 0) * 100)),
    };
  }, [stats]);

  const firstName = settings.operatorName.split(/\s+/)[0] || "Doctor";

  const onlineServicesCount = [
    health?.fastapi,
    debug?.yolo_loaded ?? health?.model,
    debug?.tf_loaded ?? health?.model,
    health?.database,
  ].filter(Boolean).length;

  const lastUpdatedText = stats?.last_updated
    ? new Date(stats.last_updated).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Awaiting first scan";

  return (
    <div className="space-y-5">
      {/* 1. IMMERSIVE HERO SECTION (IMAGE 1 Layout) */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative rounded-2xl overflow-hidden border border-slate-700/50 shadow-[0_20px_50px_rgba(3,7,15,0.65)] min-h-[250px] flex items-center"
      >
        {/* Photorealistic Blood Cell & WBC Microscopy Backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-microscopy.webp"
          alt="Microscopic red blood cells and glowing leukocyte"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Layered atmospheric gradient overlays for text legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#080F1C]/95 via-[#0B1424]/70 to-[#140B16]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080F1C]/65 via-transparent to-transparent" />

        <div className="relative z-10 w-full p-6 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Hero Copy & CTAs */}
          <div className="lg:col-span-8 space-y-3">
            <div className="text-xl sm:text-2xl font-bold text-white/95 tracking-tight">
              Welcome back, {firstName}
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-white tracking-tight leading-tight">
              Intelligent Blood Cell Analysis
            </h1>
            <p className="text-sm text-slate-300/95 max-w-xl leading-relaxed">
              Powered by advanced AI and computer vision to detect, classify and analyze blood cells with precision.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/analysis"
                className="crimson-glow-btn inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full text-sm font-semibold text-white transition-all hover:scale-[1.01]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Start New Analysis
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/microscopy"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium text-slate-100 bg-[#0B1424]/75 backdrop-blur-md border border-slate-600/60 hover:border-[#DC3545]/60 hover:bg-[#111C2D]/90 transition-all"
              >
                <ZoomIn className="w-4 h-4 text-[#FF6B7A]" />
                Explore Microscopy
              </Link>
            </div>
          </div>

          {/* Right Floating Model-Status Glass Panel */}
          <div className="lg:col-span-4">
            <div className="relative rounded-2xl bg-[#0D1627]/80 backdrop-blur-md border border-[#DC3545]/40 p-4 sm:p-5 shadow-[0_0_32px_rgba(220,53,69,0.2)] overflow-hidden">
              {/* Subtle crimson waveform accent */}
              <svg
                viewBox="0 0 180 42"
                className="absolute right-2 top-8 w-36 h-12 opacity-40 pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M0 24 L42 24 L52 14 L60 32 L68 8 L76 36 L85 22 L120 22 L128 18 L135 26 L142 22 L180 22"
                  fill="none"
                  stroke="#DC3545"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="relative z-10 space-y-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      health?.status === "healthy"
                        ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-400"
                        : health?.fastapi
                        ? "bg-amber-500/20 border border-amber-400/40 text-amber-400"
                        : "bg-[#DC3545]/20 border border-[#DC3545]/40 text-[#F87171]"
                    }`}
                  >
                    {health?.status === "healthy" ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">Model Status</div>
                    <div
                      className={`text-xs font-semibold ${
                        health?.status === "healthy"
                          ? "text-emerald-400"
                          : health?.fastapi
                          ? "text-amber-400"
                          : loading
                          ? "text-slate-400"
                          : "text-[#F87171]"
                      }`}
                    >
                      {health?.status === "healthy"
                        ? "All Systems Operational"
                        : health?.fastapi
                        ? "Partial Pipeline Ready"
                        : loading
                        ? "Connecting to Backend..."
                        : "Backend Offline"}
                    </div>
                  </div>
                </div>

                {/* Live Subsystem Pills */}
                <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
                  <StatusMiniBadge label="YOLOv8" ok={debug?.yolo_loaded ?? health?.model} />
                  <StatusMiniBadge label="EffNetB0" ok={debug?.tf_loaded ?? health?.model} />
                  <StatusMiniBadge label="Backend" ok={health?.fastapi} />
                  <StatusMiniBadge label="Database" ok={health?.database} />
                </div>

                <div className="pt-2.5 border-t border-white/10 flex items-center gap-2 text-[11px] text-slate-300">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div>
                    <span className="text-slate-400 mr-1.5">Last Updated:</span>
                    <span className="font-mono text-white">{lastUpdatedText}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {apiError && (
        <div className="rounded-xl border border-[#DC3545]/40 bg-[#DC3545]/10 px-4 py-3 flex items-center gap-3 text-xs sm:text-sm text-rose-200">
          <AlertTriangle className="w-4 h-4 text-[#DC3545] shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {/* 2. FIVE COLORFUL KPI CARDS (IMAGE 1 Palette & Real Backend Values) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <HeroKpiCard
          loading={loading}
          title="Total Samples Analyzed"
          value={stats?.total_samples ?? 0}
          subtitle="Stored in reports.db"
          icon={<RbcClusterIcon className="w-11 h-11" />}
          sparkValues={sparkSeries.conf}
          sparkColor="#38BDF8"
          cardGradient="from-[#1F1526] via-[#131C2F] to-[#111C2D]"
          borderClass="border-[#F43F5E]/30 hover:border-[#F43F5E]/60"
          sparkId="samples"
        />
        <HeroKpiCard
          loading={loading}
          title="Total Cells Detected"
          value={stats?.total_cells_detected ?? 0}
          subtitle={
            stats?.avg_confidence !== null && stats?.avg_confidence !== undefined
              ? `Avg ${(stats.avg_confidence * 100).toFixed(1)}% conf`
              : "Across all smears"
          }
          icon={<TotalCellsIcon className="w-11 h-11" />}
          sparkValues={sparkSeries.totalCells}
          sparkColor="#34D399"
          cardGradient="from-[#1B1633] via-[#131C31] to-[#111C2D]"
          borderClass="border-purple-500/30 hover:border-purple-400/60"
          sparkId="total"
        />
        <HeroKpiCard
          loading={loading}
          title="RBC Count"
          value={stats?.total_rbc ?? 0}
          subtitle={stats ? `${stats.cell_distribution.RBC.percentage}% of total` : "Erythrocytes"}
          icon={<ErythrocyteDiscIcon className="w-11 h-11" />}
          sparkValues={sparkSeries.rbc}
          sparkColor="#DC3545"
          cardGradient="from-[#24121D] via-[#151A2C] to-[#111C2D]"
          borderClass="border-[#DC3545]/35 hover:border-[#DC3545]/70"
          sparkId="rbc"
        />
        <HeroKpiCard
          loading={loading}
          title="WBC Count"
          value={stats?.total_wbc ?? 0}
          subtitle={stats ? `${stats.cell_distribution.WBC.percentage}% of total` : "Leukocytes"}
          icon={<LeukocyteCellIcon className="w-11 h-11" />}
          sparkValues={sparkSeries.wbc}
          sparkColor="#3B82F6"
          cardGradient="from-[#111D38] via-[#121D31] to-[#111C2D]"
          borderClass="border-blue-500/35 hover:border-blue-400/70"
          sparkId="wbc"
        />
        <HeroKpiCard
          loading={loading}
          title="Platelet Detection"
          value={stats?.total_platelets ?? 0}
          subtitle={stats ? `${stats.cell_distribution.Platelets.percentage}% of total` : "Thrombocytes"}
          icon={<PlateletClusterIcon className="w-11 h-11" />}
          sparkValues={sparkSeries.platelets}
          sparkColor="#F59E0B"
          cardGradient="from-[#241B16] via-[#161D2C] to-[#111C2D]"
          borderClass="border-amber-500/35 hover:border-amber-400/70"
          sparkId="platelets"
        />
      </section>

      {/* 3. CENTRAL 3-COLUMN BENTO GRID (Recent Activity | Detection Visual | Distribution & System Perf) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT: Recent Analysis Activity Feed */}
        <div className="lg:col-span-4 clinical-surface rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-slate-800/80">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-300" />
              Recent Analysis Activity
            </h2>
            <Link
              href="/history"
              className="text-xs font-semibold text-sky-400 hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 space-y-2.5 mt-3.5">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-800/55 animate-pulse" />
              ))
            ) : !stats || stats.recent_analyses.length === 0 ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center p-4 space-y-2">
                <Microscope className="w-9 h-9 text-slate-600" />
                <p className="text-sm font-medium text-slate-300">No analyzed samples yet</p>
                <Link href="/analysis" className="text-xs text-[#FF6B7A] hover:underline">
                  Analyze your first smear
                </Link>
              </div>
            ) : (
              stats.recent_analyses.slice(0, 5).map((item) => {
                const thumb = resolveMediaUrl(item.annotated_image_url || item.original_image_url);
                const rbc = item.counts?.rbc_count ?? 0;
                const wbc = item.counts?.wbc_count ?? 0;
                const plt = item.counts?.platelet_count ?? 0;

                return (
                  <Link
                    key={item.id}
                    href={`/reports?id=${item.id}`}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0B1424]/85 border border-slate-800/80 hover:border-[#DC3545]/45 hover:bg-[#131F35] transition-all group"
                  >
                    <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#060C17] border border-slate-700/70 shrink-0">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={item.sample_identifier}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-600">
                          <Microscope className="w-4 h-4" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold text-white truncate group-hover:text-[#FF8593] transition-colors">
                        Sample #{item.sample_identifier}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5 font-mono">
                        {formatRelativeTime(item.created_at)} · {rbc}R / {wbc}W / {plt}P
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 shrink-0">
                      {item.status}
                    </span>

                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* CENTER: AI-Powered Blood Cell Detection Feature Visual */}
        <div className="lg:col-span-4 relative rounded-2xl overflow-hidden border border-purple-500/35 shadow-[0_14px_40px_rgba(3,7,15,0.6)] min-h-[340px] flex flex-col justify-between group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/detection-feature.webp"
            alt="AI-Powered Blood Cell Detection visualization"
            className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
          />
          {/* Deep purple-navy gradient overlay on left for crisp readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C1224]/95 via-[#13152E]/78 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080F1C]/80 via-transparent to-transparent" />

          {/* Subtle AI Reticle Overlay around leukocyte region */}
          <svg
            viewBox="0 0 120 120"
            className="absolute right-6 top-1/2 -translate-y-1/2 w-36 h-36 opacity-50 pointer-events-none"
            aria-hidden="true"
          >
            <path d="M12 30 V12 H30" stroke="#C084FC" strokeWidth="1.5" fill="none" />
            <path d="M90 12 H108 V30" stroke="#C084FC" strokeWidth="1.5" fill="none" />
            <path d="M12 90 V108 H30" stroke="#C084FC" strokeWidth="1.5" fill="none" />
            <path d="M90 108 H108 V90" stroke="#C084FC" strokeWidth="1.5" fill="none" />
          </svg>

          <div className="relative z-10 p-6 sm:p-7 flex-1 flex flex-col justify-between">
            <div className="space-y-4 max-w-[265px]">
              <div>
                <h2 className="text-2xl font-extrabold text-white leading-tight tracking-tight">
                  AI-Powered Blood Cell Detection
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 font-medium">
                  Fast. Accurate. Reliable.
                </p>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-100">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Detect and Classify Blood Cells</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Analyze Cell Morphology</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Generate Detailed Insights</span>
                </li>
              </ul>
            </div>

            <div className="pt-6">
              <Link
                href="/analysis"
                className="crimson-glow-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold text-white transition-all hover:scale-[1.02]"
              >
                Analyze Now
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* RIGHT: Blood Cell Distribution + System Performance */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Blood Cell Distribution Donut */}
          <div className="clinical-surface rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 pb-2">
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <span className="w-1.5 h-4 rounded-full bg-[#DC3545]" />
                Blood Cell Distribution
              </h2>
              <select
                value={distDays === undefined ? "all" : String(distDays)}
                onChange={(e) => handlePeriodChange(e.target.value)}
                className="h-7 px-2.5 rounded-lg bg-[#091120] border border-slate-700/80 text-[11px] text-slate-300 focus:outline-none focus:border-[#DC3545]"
                aria-label="Filter distribution time window"
              >
                <option value="all">All Samples</option>
                <option value="7">Last 7 Days</option>
                <option value="30">Last 30 Days</option>
              </select>
            </div>

            {loading ? (
              <div className="h-44 flex items-center justify-center">
                <div className="w-32 h-32 rounded-full border-8 border-slate-800 animate-pulse" />
              </div>
            ) : pieData.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-slate-500">
                No detections in selected window
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-2 items-center pt-1">
                <div className="col-span-6 h-44 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={68}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={DONUT_COLORS[entry.name] || "#94A3B8"} />
                        ))}
                      </Pie>
                      <Tooltip content={<DistributionTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <div className="text-lg font-bold text-white tabular-nums">
                      {(activeDistStats?.total_cells_detected ?? 0).toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-400">Total Cells</div>
                  </div>
                </div>

                <div className="col-span-6 space-y-2.5 text-xs">
                  {[
                    {
                      label: "RBC",
                      dot: "bg-[#DC3545]",
                      pct: activeDistStats?.cell_distribution.RBC.percentage ?? 0,
                    },
                    {
                      label: "WBC",
                      dot: "bg-[#3B82F6]",
                      pct: activeDistStats?.cell_distribution.WBC.percentage ?? 0,
                    },
                    {
                      label: "Platelets",
                      dot: "bg-[#F59E0B]",
                      pct: activeDistStats?.cell_distribution.Platelets.percentage ?? 0,
                    },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-slate-300 font-medium">
                        <span className={`w-2.5 h-2.5 rounded-full ${row.dot}`} />
                        {row.label}
                      </span>
                      <span className="font-mono font-semibold text-white tabular-nums">{row.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* System Performance Circular Gauges (Real Metrics Only) */}
          <div className="clinical-surface rounded-2xl p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#DC3545]" />
                System Performance
              </h2>
              <span className="text-[11px] font-mono text-slate-400">Live Telemetry</span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <CircularGauge
                percentage={
                  stats?.avg_confidence !== null && stats?.avg_confidence !== undefined
                    ? stats.avg_confidence * 100
                    : null
                }
                valueText={
                  stats?.avg_confidence !== null && stats?.avg_confidence !== undefined
                    ? `${Math.round(stats.avg_confidence * 100)}%`
                    : "N/A"
                }
                label="Avg Confidence"
                color="#DC3545"
              />
              <CircularGauge
                percentage={
                  stats?.avg_inference_time_ms !== null && stats?.avg_inference_time_ms !== undefined
                    ? Math.max(15, Math.min(100, 100 - stats.avg_inference_time_ms / 200))
                    : null
                }
                valueText={
                  stats?.avg_inference_time_ms !== null && stats?.avg_inference_time_ms !== undefined
                    ? stats.avg_inference_time_ms >= 1000
                      ? `${(stats.avg_inference_time_ms / 1000).toFixed(1)}s`
                      : `${Math.round(stats.avg_inference_time_ms)}ms`
                    : "—"
                }
                label="Avg Inference"
                color="#818CF8"
              />
              <CircularGauge
                percentage={(onlineServicesCount / 4) * 100}
                valueText={`${onlineServicesCount}/4`}
                label="Services Ready"
                color="#38BDF8"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. BOTTOM ROW: QUICK ACCESS (4 Visual Cards) + MEDICAL DISCLAIMER */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Quick Access Strip */}
        <div className="lg:col-span-8 clinical-surface rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
            Quick Access
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <QuickVisualCard
              href="/analysis"
              title="Blood Cell Analysis"
              subtitle="Upload & detect"
              image="/images/qa-analysis.webp"
              borderClass="border-[#DC3545]/35 hover:border-[#DC3545]/75"
            />
            <QuickVisualCard
              href="/microscopy"
              title="Microscopy Viewer"
              subtitle="Zoom & inspect"
              image="/images/qa-microscopy.webp"
              borderClass="border-purple-500/35 hover:border-purple-400/75"
            />
            <QuickVisualCard
              href="/reports"
              title="View Reports"
              subtitle="Clinical PDFs"
              image="/images/qa-reports.webp"
              borderClass="border-blue-500/35 hover:border-blue-400/75"
            />
            <QuickVisualCard
              href="/history"
              title="Analysis History"
              subtitle="Stored samples"
              image="/images/qa-history.webp"
              borderClass="border-emerald-500/35 hover:border-emerald-400/75"
            />
          </div>
        </div>

        {/* Medical Disclaimer with Lab Glassware Visual */}
        <div className="lg:col-span-4 relative rounded-2xl overflow-hidden border border-amber-500/35 bg-[#0D1625] p-5 flex flex-col justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/disclaimer-flask.webp"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-right opacity-75 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1424]/95 via-[#0B1424]/80 to-transparent pointer-events-none" />

          <div className="relative z-10 space-y-2 max-w-[85%]">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              Medical Disclaimer
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This application is for research and educational purposes only. Image-based AI detections should not be
              used as a substitute for clinical blood testing or medical diagnosis.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function StatusMiniBadge({ label, ok }: { label: string; ok?: boolean }) {
  return (
    <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#080F1C]/80 border border-white/10">
      <span className="text-slate-300">{label}</span>
      <span className={ok ? "text-emerald-400 font-semibold" : "text-slate-500"}>
        {ok ? "● Ready" : "○ Off"}
      </span>
    </div>
  );
}

function HeroKpiCard({
  loading,
  title,
  value,
  subtitle,
  icon,
  sparkValues,
  sparkColor,
  cardGradient,
  borderClass,
  sparkId,
}: {
  loading: boolean;
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  sparkValues: number[];
  sparkColor: string;
  cardGradient: string;
  borderClass: string;
  sparkId: string;
}) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
      className={`rounded-2xl bg-gradient-to-br ${cardGradient} border ${borderClass} p-4 shadow-[0_10px_26px_rgba(3,7,15,0.45)] transition-colors flex items-center gap-3.5`}
    >
      <div className="shrink-0">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-medium text-slate-300 truncate">{title}</div>
        {loading ? (
          <div className="mt-2 h-7 w-20 bg-slate-800 rounded animate-pulse" />
        ) : (
          <div className="flex items-end justify-between gap-2 mt-1">
            <div className="min-w-0">
              <div className="text-2xl font-extrabold text-white tracking-tight leading-none">
                <AnimatedCounter value={value} />
              </div>
              <div className="text-[10px] text-slate-400 mt-1.5 truncate font-mono">{subtitle}</div>
            </div>
            <Sparkline values={sparkValues} stroke={sparkColor} id={sparkId} />
          </div>
        )}
      </div>
    </motion.div>
  );
}

function QuickVisualCard({
  href,
  title,
  subtitle,
  image,
  borderClass,
}: {
  href: string;
  title: string;
  subtitle: string;
  image: string;
  borderClass: string;
}) {
  return (
    <Link
      href={href}
      className={`relative rounded-xl overflow-hidden border ${borderClass} h-24 p-3.5 flex flex-col justify-between transition-all group shadow-lg`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-right group-hover:scale-105 transition-transform duration-300"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B1424]/95 via-[#0B1424]/70 to-transparent" />

      <div className="relative z-10">
        <div className="text-xs sm:text-sm font-bold text-white leading-tight flex items-center gap-1">
          <span>{title}</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>
        <div className="text-[11px] text-slate-300/85 mt-1">{subtitle}</div>
      </div>
    </Link>
  );
}
