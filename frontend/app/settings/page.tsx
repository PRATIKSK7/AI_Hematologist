"use client";

import React, { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  Save,
  RotateCcw,
  CheckCircle2,
  Server,
  Eye,
  User,
} from "lucide-react";
import {
  DEFAULT_SETTINGS,
  loadWorkspaceSettings,
  saveWorkspaceSettings,
  WorkspaceSettings,
} from "@/lib/settings";
import { API_BASE_URL, hematologyApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";

export default function SettingsPage() {
  const { toast } = useToast();
  const [form, setForm] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);
  const [testingConn, setTestingConn] = useState(false);
  const [connResult, setConnResult] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setForm(loadWorkspaceSettings());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveWorkspaceSettings(form);
    toast({
      title: "Settings Saved",
      description: "Workspace and microscopy viewer preferences updated.",
      variant: "success",
    });
  };

  const handleReset = () => {
    setForm(DEFAULT_SETTINGS);
    saveWorkspaceSettings(DEFAULT_SETTINGS);
    toast({
      title: "Defaults Restored",
      description: "Workspace preferences reset to clinical defaults.",
      variant: "info",
    });
  };

  const handleTestBackend = async () => {
    setTestingConn(true);
    setConnResult(null);
    try {
      const res = await hematologyApi.getHealth();
      setConnResult(`Connected (${res.status}) · DB: ${res.database ? "OK" : "Down"} · Model: ${res.model ? "OK" : "Down"}`);
      toast({ title: "Backend Connection Verified", description: `Status: ${res.status}`, variant: "success" });
    } catch {
      setConnResult("Connection failed — verify FastAPI is running on port 8000.");
      toast({ title: "Connection Failed", description: "Could not reach backend.", variant: "error" });
    } finally {
      setTestingConn(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <SettingsIcon className="w-7 h-7 text-[#DC3545]" />
          Workspace Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Configure laboratory operator identity, microscopy overlay defaults, and backend connectivity checks.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Operator Profile */}
        <section className="clinical-surface rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <User className="w-4 h-4 text-[#DC3545]" />
            Operator &amp; Laboratory Identity
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-300 font-medium block">Operator Name</span>
              <input
                type="text"
                value={form.operatorName}
                onChange={(e) => setForm({ ...form, operatorName: e.target.value })}
                className="w-full h-10 px-3 rounded-lg bg-[#080F1C] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#DC3545]"
              />
            </label>
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-300 font-medium block">Workspace / Lab Label</span>
              <input
                type="text"
                value={form.labName}
                onChange={(e) => setForm({ ...form, labName: e.target.value })}
                className="w-full h-10 px-3 rounded-lg bg-[#080F1C] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#DC3545]"
              />
            </label>
          </div>
        </section>

        {/* Microscopy Preferences */}
        <section className="clinical-surface rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Eye className="w-4 h-4 text-[#DC3545]" />
            Microscopy Viewer Defaults
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-300 font-medium block">Default Specimen Mode</span>
              <select
                value={form.defaultViewMode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultViewMode: e.target.value as WorkspaceSettings["defaultViewMode"],
                  })
                }
                className="w-full h-10 px-3 rounded-lg bg-[#080F1C] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#DC3545]"
              >
                <option value="annotated">AI-Annotated Plate</option>
                <option value="original">Original Smear</option>
                <option value="split">Side-by-Side Split Compare</option>
                <option value="interactive">Interactive SVG Detections</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-300 font-medium block">
                Default Confidence Filter ({Math.round(form.minDisplayConfidence * 100)}%)
              </span>
              <div className="h-10 px-3 rounded-lg bg-[#080F1C] border border-slate-800 flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={0.9}
                  step={0.05}
                  value={form.minDisplayConfidence}
                  onChange={(e) => setForm({ ...form, minDisplayConfidence: Number(e.target.value) })}
                  className="flex-1 accent-[#DC3545]"
                />
                <span className="font-mono text-xs text-slate-200 w-10 text-right">
                  {Math.round(form.minDisplayConfidence * 100)}%
                </span>
              </div>
            </label>
          </div>

          <label className="flex items-center gap-3 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showLabelsByDefault}
              onChange={(e) => setForm({ ...form, showLabelsByDefault: e.target.checked })}
              className="w-4 h-4 accent-[#DC3545] rounded"
            />
            <span className="text-xs sm:text-sm text-slate-300">
              Show cell class labels automatically on Interactive Bounding Boxes
            </span>
          </label>
        </section>

        {/* Backend Endpoint */}
        <section className="clinical-surface rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Server className="w-4 h-4 text-[#DC3545]" />
            Inference Backend Endpoint
          </h2>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-400">Configured API URL</div>
              <div className="text-sm font-mono text-white mt-0.5">{API_BASE_URL}</div>
            </div>
            <button
              type="button"
              onClick={handleTestBackend}
              disabled={testingConn}
              className="px-4 py-2 rounded-lg bg-[#080F1C] border border-slate-700 hover:border-[#DC3545]/50 text-xs font-medium text-slate-200 inline-flex items-center gap-2"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              {testingConn ? "Testing..." : "Test Connection"}
            </button>
          </div>
          {connResult && (
            <div className="text-xs font-mono text-slate-300 bg-[#080F1C] border border-slate-800 rounded-lg px-3 py-2">
              {connResult}
            </div>
          )}
        </section>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl bg-[#111C2D] border border-slate-700 text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>

          <button
            type="submit"
            className="crimson-glow-btn px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
}
