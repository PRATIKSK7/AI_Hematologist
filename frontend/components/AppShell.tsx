"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Microscope,
  ZoomIn,
  Clock,
  FileText,
  Cpu,
  Settings,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Activity,
  Bell,
  ChevronDown,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/BrandMark";
import { hematologyApi, HealthStatus, HistoryRecord } from "@/lib/api";
import { DEFAULT_SETTINGS, loadWorkspaceSettings, WorkspaceSettings } from "@/lib/settings";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analysis", label: "Blood Cell Analysis", icon: Microscope },
  { href: "/microscopy", label: "Microscopy", icon: ZoomIn },
  { href: "/history", label: "Analysis History", icon: Clock },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/models", label: "Model Information", icon: Cpu },
  { href: "/settings", label: "Settings", icon: Settings },
];

interface SidebarContentProps {
  isMobile?: boolean;
  collapsed: boolean;
  setCollapsed: (val: boolean) => void;
  setMobileOpen: (val: boolean) => void;
  pathname: string;
  healthChecked: boolean;
  isOnline: boolean;
  isFullyHealthy: boolean;
}

function SidebarContent({
  isMobile = false,
  collapsed,
  setCollapsed,
  setMobileOpen,
  pathname,
  healthChecked,
  isOnline,
  isFullyHealthy,
}: SidebarContentProps) {
  const showFull = !collapsed || isMobile;

  return (
    <div className="relative flex flex-col h-full bg-[#091120] border-r border-slate-800/90 select-none overflow-hidden">
      {/* Atmospheric Bottom Blood-Cell Backdrop (matches IMAGE 1) */}
      <div className="absolute inset-x-0 bottom-0 h-60 pointer-events-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/sidebar-blood-bg.webp"
          alt=""
          className="w-full h-full object-cover object-bottom opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#091120] via-[#091120]/55 to-transparent" />
      </div>

      {/* Brand Header */}
      <div className="relative z-10 px-4 pt-5 pb-4 border-b border-slate-800/70">
        <div className={cn("flex items-center justify-between gap-2", !showFull && "justify-center")}>
          <Link
            href="/"
            onClick={() => isMobile && setMobileOpen(false)}
            className={cn("flex items-center gap-3 min-w-0 group", !showFull && "justify-center")}
          >
            <div className="relative shrink-0">
              <div className="absolute inset-0 bg-[#DC3545]/30 blur-lg rounded-full opacity-70 group-hover:opacity-100 transition-opacity" />
              <BrandMark className="relative w-10 h-10 transition-transform duration-200 group-hover:scale-105" />
            </div>
            {showFull && (
              <div className="min-w-0">
                <div className="text-base font-bold tracking-tight text-white truncate">AI Hematologist</div>
                <div className="text-[11px] font-medium text-slate-400 truncate">Smart Blood Analysis</div>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            showFull && (
              <button
                onClick={() => setCollapsed(true)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {!showFull && !isMobile && (
          <div className="flex justify-center mt-3">
            <button
              onClick={() => setCollapsed(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="relative z-10 flex-1 overflow-y-auto py-4 px-3 space-y-1.5" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => isMobile && setMobileOpen(false)}
              title={!showFull ? item.label : undefined}
              className={cn(
                "relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group",
                !showFull && "justify-center px-2",
                active
                  ? "text-white bg-gradient-to-r from-[#DC3545]/30 via-[#A91D32]/20 to-transparent border border-[#DC3545]/45 shadow-[0_4px_18px_rgba(220,53,69,0.18)]"
                  : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent"
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-indicator"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#DC3545] shadow-[0_0_10px_#DC3545]"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <Icon
                className={cn(
                  "w-[18px] h-[18px] shrink-0 transition-colors",
                  active ? "text-[#FF6B7A]" : "text-slate-400 group-hover:text-slate-200"
                )}
              />
              {showFull && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Engine Readiness Card */}
      <div className="relative z-10 p-3.5 space-y-2.5 border-t border-slate-800/60 bg-gradient-to-t from-[#080F1C]/90 via-[#080F1C]/65 to-transparent">
        <Link
          href="/models"
          onClick={() => isMobile && setMobileOpen(false)}
          className={cn(
            "block rounded-xl bg-gradient-to-br from-[#1C1220]/95 via-[#141728]/95 to-[#101828]/95 border border-[#DC3545]/35 hover:border-[#DC3545]/60 p-3 transition-all shadow-[0_6px_20px_rgba(220,53,69,0.14)]",
            !showFull && "p-2 flex justify-center"
          )}
        >
          {showFull ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#DC3545]/20 border border-[#DC3545]/40 flex items-center justify-center shrink-0">
                  <Zap className="w-3.5 h-3.5 text-[#FF6B7A]" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-400 leading-none">Powered by</div>
                  <div className="text-xs font-bold text-white truncate mt-0.5">YOLOv8 + EffNetB0</div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] pt-1 border-t border-white/10">
                <span className="text-slate-400">Pipeline</span>
                <span
                  className={cn(
                    "font-semibold inline-flex items-center gap-1",
                    !healthChecked
                      ? "text-slate-400"
                      : isFullyHealthy
                      ? "text-emerald-400"
                      : isOnline
                      ? "text-amber-400"
                      : "text-[#F87171]"
                  )}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {!healthChecked
                    ? "Checking"
                    : isFullyHealthy
                    ? "Models Ready"
                    : isOnline
                    ? "Partial"
                    : "Offline"}
                </span>
              </div>
            </div>
          ) : (
            <Zap className="w-4 h-4 text-[#FF6B7A]" />
          )}
        </Link>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthChecked, setHealthChecked] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState<HistoryRecord[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSettings(loadWorkspaceSettings());
    }, 0);
    const onSettingsUpdate = (e: Event) => {
      const custom = e as CustomEvent<WorkspaceSettings>;
      if (custom.detail) setSettings(custom.detail);
    };
    window.addEventListener("ai-hematologist-settings-updated", onSettingsUpdate);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("ai-hematologist-settings-updated", onSettingsUpdate);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const pollHealth = async () => {
      try {
        const [healthData, histData] = await Promise.allSettled([
          hematologyApi.getHealth(),
          hematologyApi.getHistory({ limit: 4 }),
        ]);
        if (!active) return;
        if (healthData.status === "fulfilled") setHealth(healthData.value);
        else setHealth(null);
        if (histData.status === "fulfilled") setRecentNotifs(histData.value.items);
        setHealthChecked(true);
      } catch {
        if (active) {
          setHealth(null);
          setHealthChecked(true);
        }
      }
    };
    pollHealth();
    const timer = window.setInterval(pollHealth, 25000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/history?q=${encodeURIComponent(q)}`);
    setMobileOpen(false);
  };

  const initials =
    settings.operatorName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "PS";

  const isOnline = Boolean(health?.fastapi);
  const isFullyHealthy = Boolean(health?.fastapi && health?.model && health?.database);

  return (
    <div className="min-h-screen w-full hematology-canvas text-slate-100 flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 sticky top-0 h-screen z-40 transition-all duration-200 no-print",
          collapsed ? "w-[76px]" : "w-[244px]"
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          setMobileOpen={setMobileOpen}
          pathname={pathname}
          healthChecked={healthChecked}
          isOnline={isOnline}
          isFullyHealthy={isFullyHealthy}
        />
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 lg:hidden no-print"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 w-64 z-50 lg:hidden no-print"
            >
              <SidebarContent
                isMobile
                collapsed={collapsed}
                setCollapsed={setCollapsed}
                setMobileOpen={setMobileOpen}
                pathname={pathname}
                healthChecked={healthChecked}
                isOnline={isOnline}
                isFullyHealthy={isFullyHealthy}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#091120]/85 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleGlobalSearch} className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search samples, reports..."
                className="w-full h-9 pl-10 pr-4 rounded-full bg-[#111C2D]/90 border border-slate-700/70 text-xs sm:text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#DC3545]/60 focus:ring-1 focus:ring-[#DC3545]/30 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 relative">
            <Link
              href="/models"
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium transition-colors",
                !healthChecked
                  ? "bg-slate-800/60 border-slate-700 text-slate-300"
                  : isFullyHealthy
                  ? "bg-emerald-500/12 border-emerald-500/35 text-emerald-400"
                  : isOnline
                  ? "bg-amber-500/12 border-amber-500/35 text-amber-400"
                  : "bg-[#DC3545]/12 border-[#DC3545]/40 text-[#F87171]"
              )}
            >
              <span
                className={cn(
                  "w-2 h-2 rounded-full",
                  !healthChecked
                    ? "bg-slate-400 animate-pulse"
                    : isFullyHealthy
                    ? "bg-emerald-400 animate-pulse"
                    : isOnline
                    ? "bg-amber-400"
                    : "bg-[#DC3545]"
                )}
              />
              <span className="hidden md:inline">
                {!healthChecked
                  ? "Checking..."
                  : isFullyHealthy
                  ? "Backend Online"
                  : isOnline
                  ? "Partial Service"
                  : "Backend Offline"}
              </span>
              <Activity className="w-3.5 h-3.5 md:hidden" />
            </Link>

            {/* Recent Activity Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-full bg-[#111C2D] border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors"
                aria-label="Recent sample notifications"
              >
                <Bell className="w-4 h-4" />
                {recentNotifs.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#DC3545] text-[10px] font-bold text-white flex items-center justify-center">
                    {recentNotifs.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl clinical-surface p-3 shadow-2xl z-50 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-white pb-2 border-b border-slate-800">
                    <span>Latest Analyzed Samples</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {recentNotifs.length === 0 ? (
                    <div className="text-xs text-slate-400 py-3 text-center">No recent analyses</div>
                  ) : (
                    <div className="space-y-1.5">
                      {recentNotifs.map((item) => (
                        <Link
                          key={item.id}
                          href={`/reports?id=${item.id}`}
                          onClick={() => setNotifOpen(false)}
                          className="block p-2 rounded-lg bg-[#080F1C]/80 hover:bg-slate-800/60 transition-colors text-xs"
                        >
                          <div className="flex items-center justify-between font-mono text-white">
                            <span>{item.sample_identifier}</span>
                            <span className="text-emerald-400">{item.counts?.total_cells ?? 0} cells</span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">{item.sample_name}</div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Link */}
            <Link
              href="/settings"
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#111C2D] border border-slate-800 hover:border-slate-700 transition-colors"
              title={`${settings.operatorName} — ${settings.labName}`}
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#DC3545] to-[#A91D32] flex items-center justify-center text-[11px] font-bold text-white shadow-sm">
                {initials}
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1">
          <div className="max-w-[1520px] mx-auto w-full p-4 sm:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
