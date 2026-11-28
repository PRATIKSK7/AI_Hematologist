"use client";

import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  glow?: "crimson" | "emerald" | "blue" | "cyan" | "none";
  delay?: number;
}

export function GlassCard({ children, className, glow = "none", delay = 0, ...props }: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: "easeOut" }}
      className={cn(
        "clinical-surface rounded-xl p-5 sm:p-6 relative overflow-hidden transition-all duration-200",
        glow === "crimson" && "hover:border-[#DC3545]/45 hover:shadow-[0_10px_30px_rgba(220,53,69,0.12)]",
        glow === "emerald" && "hover:border-emerald-500/40 hover:shadow-[0_10px_28px_rgba(16,185,129,0.1)]",
        (glow === "blue" || glow === "cyan") && "hover:border-sky-400/35 hover:shadow-[0_10px_28px_rgba(56,189,248,0.08)]",
        className
      )}
      {...props}
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-400/15 to-transparent pointer-events-none" />
      {children}
    </motion.div>
  );
}
