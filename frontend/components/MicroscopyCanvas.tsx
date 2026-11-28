"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Scan,
  Eye,
  EyeOff,
  Columns2,
  Layers,
  Tag,
} from "lucide-react";
import { DetectionItem } from "@/lib/api";
import { cn } from "@/lib/utils";
import { DEFAULT_SETTINGS, loadWorkspaceSettings } from "@/lib/settings";

export type ViewerMode = "annotated" | "original" | "split" | "interactive";

interface MicroscopyCanvasProps {
  originalUrl?: string | null;
  annotatedUrl?: string | null;
  detections?: DetectionItem[];
  sampleLabel?: string;
  initialMode?: ViewerMode;
  selectedDetectionIndex?: number | null;
  onSelectDetection?: (index: number | null) => void;
  className?: string;
  heightClass?: string;
}

const CLASS_STYLE: Record<string, { stroke: string; fill: string; badgeBg: string; text: string }> = {
  RBC: {
    stroke: "#DC3545",
    fill: "rgba(220, 53, 69, 0.12)",
    badgeBg: "#DC3545",
    text: "text-[#F87171]",
  },
  WBC: {
    stroke: "#818CF8",
    fill: "rgba(129, 140, 248, 0.16)",
    badgeBg: "#6366F1",
    text: "text-indigo-400",
  },
  Platelets: {
    stroke: "#10B981",
    fill: "rgba(16, 185, 129, 0.16)",
    badgeBg: "#10B981",
    text: "text-emerald-400",
  },
};

export function MicroscopyCanvas({
  originalUrl,
  annotatedUrl,
  detections = [],
  sampleLabel = "Blood Smear Specimen",
  initialMode,
  selectedDetectionIndex = null,
  onSelectDetection,
  className,
  heightClass = "h-[460px] sm:h-[540px]",
}: MicroscopyCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const hasDetections = detections.length > 0 && Boolean(originalUrl);
  const [mode, setMode] = useState<ViewerMode>(() => {
    if (initialMode) return initialMode;
    if (typeof window !== "undefined") {
      const saved = loadWorkspaceSettings().defaultViewMode;
      if (saved === "interactive" && !hasDetections) return annotatedUrl ? "annotated" : "original";
      return saved;
    }
    return annotatedUrl ? "annotated" : "original";
  });

  const [showOverlay, setShowOverlay] = useState(true);
  const [showLabels, setShowLabels] = useState(() =>
    typeof window !== "undefined" ? loadWorkspaceSettings().showLabelsByDefault : DEFAULT_SETTINGS.showLabelsByDefault
  );
  const [minConf, setMinConf] = useState(() =>
    typeof window !== "undefined" ? loadWorkspaceSettings().minDisplayConfidence : 0
  );
  const [visibleClasses, setVisibleClasses] = useState<Record<string, boolean>>({
    RBC: true,
    WBC: true,
    Platelets: true,
  });

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const [splitPct, setSplitPct] = useState(52);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);

  const effectiveMode: ViewerMode =
    mode === "annotated" && !annotatedUrl
      ? "original"
      : mode === "original" && !originalUrl && annotatedUrl
      ? "annotated"
      : mode === "interactive" && !hasDetections
      ? annotatedUrl
        ? "annotated"
        : "original"
      : mode;

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const handleReset = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleFitScreen = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const stepZoom = useCallback((delta: number) => {
    setZoom((prev) => Math.min(5, Math.max(0.5, Number((prev + delta).toFixed(2)))));
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
      } else {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by browser
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    stepZoom(delta);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-no-pan='true']")) return;
    setIsDragging(true);
    setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragOrigin.x,
      y: e.clientY - dragOrigin.y,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const filteredDetections = useMemo(() => {
    return detections
      .map((det, idx) => ({ ...det, _idx: idx }))
      .filter((d) => {
        const clsKey = d.class_name in visibleClasses ? d.class_name : "RBC";
        return visibleClasses[clsKey] && d.confidence >= minConf;
      });
  }, [detections, visibleClasses, minConf]);

  const activeImageSrc =
    effectiveMode === "original" || effectiveMode === "interactive"
      ? originalUrl || annotatedUrl
      : showOverlay
      ? annotatedUrl || originalUrl
      : originalUrl || annotatedUrl;

  const toggleClass = (cls: string) => {
    setVisibleClasses((prev) => ({ ...prev, [cls]: !prev[cls] }));
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "clinical-surface rounded-xl overflow-hidden flex flex-col",
        isFullscreen && "bg-[#080F1C] h-screen w-screen rounded-none",
        className
      )}
    >
      {/* Top Toolbar */}
      <div className="px-3.5 py-2.5 bg-[#0B1424] border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-2.5">
        {/* View Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1 bg-[#080F1C] p-1 rounded-lg border border-slate-800">
          {annotatedUrl && (
            <ToolbarModeButton
              active={effectiveMode === "annotated"}
              onClick={() => setMode("annotated")}
              label="Annotated"
            />
          )}
          {originalUrl && (
            <ToolbarModeButton
              active={effectiveMode === "original"}
              onClick={() => setMode("original")}
              label="Original"
            />
          )}
          {originalUrl && annotatedUrl && (
            <ToolbarModeButton
              active={effectiveMode === "split"}
              onClick={() => setMode("split")}
              label="Split"
              icon={<Columns2 className="w-3.5 h-3.5" />}
            />
          )}
          {hasDetections && (
            <ToolbarModeButton
              active={effectiveMode === "interactive"}
              onClick={() => setMode("interactive")}
              label="Interactive Boxes"
              icon={<Layers className="w-3.5 h-3.5" />}
            />
          )}
        </div>

        {/* Zoom & Overlay Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {effectiveMode === "annotated" && originalUrl && (
            <button
              type="button"
              onClick={() => setShowOverlay((v) => !v)}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors",
                showOverlay
                  ? "bg-[#DC3545]/15 border-[#DC3545]/40 text-[#F87171]"
                  : "bg-[#111C2D] border-slate-700 text-slate-300 hover:text-white"
              )}
              title="Toggle detection overlay"
            >
              {showOverlay ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{showOverlay ? "Overlay On" : "Overlay Off"}</span>
            </button>
          )}

          {effectiveMode === "interactive" && (
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors",
                showLabels
                  ? "bg-[#DC3545]/15 border-[#DC3545]/40 text-[#F87171]"
                  : "bg-[#111C2D] border-slate-700 text-slate-300 hover:text-white"
              )}
              title="Toggle bounding box labels"
            >
              <Tag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Labels</span>
            </button>
          )}

          <div className="flex items-center bg-[#080F1C] border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => stepZoom(-0.25)}
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
              title="Zoom out"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono text-slate-200 tabular-nums min-w-[46px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => stepZoom(0.25)}
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
              title="Zoom in"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleFitScreen}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#111C2D] border border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-600 inline-flex items-center gap-1.5 transition-colors"
            title="Fit to screen"
          >
            <Scan className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Fit</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="p-1.5 rounded-lg bg-[#111C2D] border border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-600 transition-colors"
            title="Reset zoom and pan"
            aria-label="Reset image view"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg bg-[#111C2D] border border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-600 transition-colors"
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen viewer"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Class & Confidence Filter Strip (when in interactive mode) */}
      {effectiveMode === "interactive" && hasDetections && (
        <div className="px-3.5 py-2 bg-[#0E182B] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-400 font-medium">Classes:</span>
            {(["RBC", "WBC", "Platelets"] as const).map((cls) => {
              const count = detections.filter((d) => d.class_name === cls).length;
              const style = CLASS_STYLE[cls];
              const active = visibleClasses[cls];
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => toggleClass(cls)}
                  className={cn(
                    "px-2.5 py-1 rounded-full border text-[11px] font-medium inline-flex items-center gap-1.5 transition-all",
                    active
                      ? "bg-[#111C2D] border-slate-600 text-white"
                      : "bg-transparent border-slate-800 text-slate-500 opacity-60"
                  )}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: style.stroke }}
                  />
                  <span>{cls}</span>
                  <span className="font-mono text-slate-400">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-slate-400">Min Conf:</span>
            <input
              type="range"
              min={0}
              max={0.9}
              step={0.05}
              value={minConf}
              onChange={(e) => setMinConf(Number(e.target.value))}
              className="w-24 accent-[#DC3545]"
            />
            <span className="font-mono text-slate-200 w-9 text-right tabular-nums">
              {Math.round(minConf * 100)}%
            </span>
          </div>
        </div>
      )}

      {/* Viewport Stage */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={cn(
          "relative w-full bg-[#050A14] overflow-hidden select-none flex items-center justify-center",
          isFullscreen ? "flex-1" : heightClass,
          isDragging ? "cursor-grabbing" : "cursor-grab"
        )}
      >
        {/* Subtle corner reticle marks */}
        <div className="absolute top-3 left-3 w-4 h-4 border-t border-l border-slate-700/70 pointer-events-none z-20" />
        <div className="absolute top-3 right-3 w-4 h-4 border-t border-r border-slate-700/70 pointer-events-none z-20" />
        <div className="absolute bottom-3 left-3 w-4 h-4 border-b border-l border-slate-700/70 pointer-events-none z-20" />
        <div className="absolute bottom-3 right-3 w-4 h-4 border-b border-r border-slate-700/70 pointer-events-none z-20" />

        {!activeImageSrc ? (
          <div className="text-center text-slate-500 text-sm px-6">
            No microscopy image loaded. Upload or select an analyzed blood smear to inspect.
          </div>
        ) : (
          <div
            className="relative flex items-center justify-center w-full h-full"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "center center",
              transition: isDragging ? "none" : "transform 120ms ease-out",
            }}
          >
            {effectiveMode === "split" && originalUrl && annotatedUrl ? (
              <div className="relative w-full h-full flex items-center justify-center">
                {/* Base: Original */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={originalUrl}
                  alt={`${sampleLabel} original`}
                  className="max-w-full max-h-full object-contain pointer-events-none"
                  draggable={false}
                />
                {/* Foreground: Annotated clipped */}
                <div
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={annotatedUrl}
                    alt={`${sampleLabel} annotated`}
                    className="max-w-full max-h-full object-contain pointer-events-none"
                    draggable={false}
                  />
                </div>
                {/* Divider line */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#DC3545] shadow-[0_0_12px_rgba(220,53,69,0.9)] pointer-events-none"
                  style={{ left: `${splitPct}%` }}
                >
                  <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#DC3545] border-2 border-white flex items-center justify-center shadow-lg">
                    <Columns2 className="w-3.5 h-3.5 text-white" />
                  </div>
                </div>
              </div>
            ) : effectiveMode === "interactive" && naturalSize ? (
              <div className="relative inline-flex items-center justify-center max-w-full max-h-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={originalUrl || activeImageSrc}
                  alt={sampleLabel}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    if (img.naturalWidth && img.naturalHeight) {
                      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                    }
                  }}
                  className="max-w-full max-h-full object-contain pointer-events-none block"
                  draggable={false}
                />
                <svg
                  viewBox={`0 0 ${naturalSize.w} ${naturalSize.h}`}
                  className="absolute inset-0 w-full h-full pointer-events-auto"
                  preserveAspectRatio="xMidYMid meet"
                >
                  {filteredDetections.map((det) => {
                    const [x1, y1, x2, y2] = det.bbox;
                    const w = Math.max(4, x2 - x1);
                    const h = Math.max(4, y2 - y1);
                    const clsStyle = CLASS_STYLE[det.class_name] || CLASS_STYLE.RBC;
                    const isActive = selectedDetectionIndex === det._idx || hoveredIdx === det._idx;
                    const shouldShowLabel = showLabels || isActive;

                    return (
                      <g
                        key={det._idx}
                        data-no-pan="true"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(det._idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onSelectDetection?.(selectedDetectionIndex === det._idx ? null : det._idx);
                        }}
                      >
                        <rect
                          x={x1}
                          y={y1}
                          width={w}
                          height={h}
                          fill={isActive ? clsStyle.fill : "transparent"}
                          stroke={clsStyle.stroke}
                          strokeWidth={isActive ? Math.max(2.5, naturalSize.w / 320) : Math.max(1.2, naturalSize.w / 620)}
                          rx={2}
                        />
                        {shouldShowLabel && (
                          <g transform={`translate(${x1}, ${Math.max(14, y1 - 3)})`}>
                            <rect
                              x={0}
                              y={-13}
                              width={det.class_name.length * 6.5 + 34}
                              height={14}
                              rx={2}
                              fill={clsStyle.badgeBg}
                              opacity={isActive ? 0.96 : 0.82}
                            />
                            <text
                              x={4}
                              y={-3}
                              fill="#FFFFFF"
                              fontSize="9.5"
                              fontWeight="600"
                              fontFamily="monospace"
                            >
                              {det.class_name} {Math.round(det.confidence * 100)}%
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeImageSrc}
                alt={sampleLabel}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth && img.naturalHeight) {
                    setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                  }
                }}
                className="max-w-full max-h-full object-contain pointer-events-none"
                draggable={false}
              />
            )}
          </div>
        )}

        {/* Split slider control bar */}
        {effectiveMode === "split" && originalUrl && annotatedUrl && (
          <div
            data-no-pan="true"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 bg-[#0B1424]/90 border border-slate-700/80 rounded-full px-4 py-1.5 flex items-center gap-3 backdrop-blur-md shadow-xl"
          >
            <span className="text-[11px] font-medium text-slate-300">Annotated</span>
            <input
              type="range"
              min={5}
              max={95}
              value={splitPct}
              onChange={(e) => setSplitPct(Number(e.target.value))}
              className="w-32 sm:w-44 accent-[#DC3545]"
              aria-label="Comparison split position"
            />
            <span className="text-[11px] font-medium text-slate-300">Original</span>
          </div>
        )}

        {/* Active hover / selected detection pill */}
        {effectiveMode === "interactive" && (hoveredIdx !== null || selectedDetectionIndex !== null) && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-[#0B1424]/92 border border-slate-700 rounded-full px-3.5 py-1 text-xs flex items-center gap-2 shadow-xl pointer-events-none">
            {(() => {
              const targetIdx = hoveredIdx ?? selectedDetectionIndex;
              const det = targetIdx !== null ? detections[targetIdx] : null;
              if (!det) return null;
              const style = CLASS_STYLE[det.class_name] || CLASS_STYLE.RBC;
              return (
                <>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: style.stroke }} />
                  <span className="font-semibold text-white">{det.class_name}</span>
                  <span className="font-mono text-slate-300">{(det.confidence * 100).toFixed(1)}% conf</span>
                  <span className="font-mono text-slate-500 hidden sm:inline">
                    [{det.bbox.map((v) => Math.round(v)).join(", ")}]
                  </span>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* Bottom Status Strip */}
      <div className="px-3.5 py-2 bg-[#0B1424] border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <span className="font-medium text-slate-300 truncate max-w-[220px]">{sampleLabel}</span>
          {naturalSize && (
            <span className="font-mono text-slate-500">
              {naturalSize.w} × {naturalSize.h} px
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {hasDetections && (
            <span className="font-mono text-slate-300">
              Showing {filteredDetections.length} / {detections.length} detections
            </span>
          )}
          <span className="text-slate-500 hidden sm:inline">Scroll to zoom · Drag to pan</span>
        </div>
      </div>
    </div>
  );
}

function ToolbarModeButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-all",
        active
          ? "bg-[#DC3545] text-white shadow-sm"
          : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
