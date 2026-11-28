"use client";

import React, { useState } from "react";
import { ShieldAlert, Activity, Heart, Info, AlertTriangle, Bug } from "lucide-react";

interface DiseaseRisks {
  iron_deficiency_anemia: number;
  hereditary_spherocytosis: number;
  hemolytic_anemia: number;
  leukemia: number;
  infection: number;
}

interface Reasoning {
  iron_deficiency_anemia?: string;
  hereditary_spherocytosis?: string;
  hemolytic_anemia?: string;
  leukemia?: string;
  infection?: string;
}

interface RiskDashboardProps {
  risks: DiseaseRisks;
  healthScore: number;
  reasoning?: Reasoning;
}

export function RiskDashboard({ risks, healthScore, reasoning }: RiskDashboardProps) {
  const [activeInfo, setActiveInfo] = useState<string | null>(null);

  const getRiskBarColor = (score: number) => {
    if (score <= 20) return { bar: "bg-emerald-500", text: "text-emerald-400" };
    if (score <= 45) return { bar: "bg-amber-400", text: "text-amber-400" };
    if (score <= 70) return { bar: "bg-orange-500", text: "text-orange-400" };
    return { bar: "bg-[#DC3545]", text: "text-[#F87171]" };
  };

  const getHealthColor = (score: number) => {
    if (score >= 80) return "text-emerald-400";
    if (score >= 60) return "text-amber-400";
    if (score >= 40) return "text-orange-400";
    return "text-[#F87171]";
  };

  const getHealthLabel = (score: number) => {
    if (score >= 80) return "Low Risk Profile";
    if (score >= 60) return "Mild Morphological Flag";
    if (score >= 40) return "Moderate Risk Flag";
    return "Elevated Morphology Alert";
  };

  const riskCards = [
    {
      key: "iron_deficiency_anemia",
      title: "Iron Deficiency Anemia",
      score: risks?.iron_deficiency_anemia || 0,
      icon: Activity,
    },
    {
      key: "hereditary_spherocytosis",
      title: "Hereditary Spherocytosis",
      score: risks?.hereditary_spherocytosis || 0,
      icon: Bug,
    },
    {
      key: "hemolytic_anemia",
      title: "Hemolytic Anemia / DIC",
      score: risks?.hemolytic_anemia || 0,
      icon: AlertTriangle,
    },
    {
      key: "leukemia",
      title: "Leukemia Screening Flag",
      score: risks?.leukemia || 0,
      icon: ShieldAlert,
    },
    {
      key: "infection",
      title: "Infection Indicator",
      score: risks?.infection || 0,
      icon: Bug,
    },
  ];

  return (
    <div className="clinical-surface rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#DC3545]" />
            Heuristic Screening Index
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Rule-based assessment derived from detected cell counts and RBC morphology ratios.
          </p>
        </div>

        <div className="flex items-baseline gap-2 bg-[#080F1C] border border-slate-800 rounded-lg px-3.5 py-2">
          <span className={`text-2xl font-bold tabular-nums ${getHealthColor(healthScore)}`}>
            {Math.round(healthScore)}
          </span>
          <span className="text-xs text-slate-500 font-mono">/ 100</span>
          <span className={`text-[11px] font-semibold ml-1.5 ${getHealthColor(healthScore)}`}>
            {getHealthLabel(healthScore)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {riskCards.map((card) => {
          const { bar, text } = getRiskBarColor(card.score);
          const Icon = card.icon;
          const reasonText = reasoning?.[card.key as keyof Reasoning];

          return (
            <div
              key={card.key}
              className="rounded-lg bg-[#0B1424] border border-slate-800/90 p-3.5 transition-colors hover:border-slate-700"
            >
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${text}`} />
                  <span className="text-xs sm:text-sm font-medium text-slate-200 truncate">{card.title}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`text-xs font-bold font-mono tabular-nums ${text}`}>{card.score}%</span>
                  {reasonText && (
                    <button
                      type="button"
                      onClick={() => setActiveInfo(activeInfo === card.key ? null : card.key)}
                      className="p-1 hover:bg-slate-800 rounded-full transition-colors"
                      title="View heuristic reasoning"
                      aria-label={`View reasoning for ${card.title}`}
                    >
                      <Info className="w-3.5 h-3.5 text-slate-400 hover:text-white" />
                    </button>
                  )}
                </div>
              </div>

              <div className="w-full bg-[#080F1C] rounded-full h-2 overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all duration-700 ${bar}`}
                  style={{ width: `${Math.min(100, Math.max(0, card.score))}%` }}
                />
              </div>

              {activeInfo === card.key && reasonText && (
                <div className="mt-2.5 p-2.5 rounded-md bg-[#080F1C] border border-slate-800 text-xs text-slate-300 leading-relaxed">
                  <span className="font-semibold text-white block mb-0.5">Model Reasoning:</span>
                  {reasonText}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-500 text-center">
        AI-generated screening heuristics for research demonstration only — not a clinical medical diagnosis.
      </p>
    </div>
  );
}
