export interface WorkspaceSettings {
  operatorName: string;
  operatorRole: string;
  labName: string;
  defaultViewMode: "annotated" | "original" | "split" | "interactive";
  showLabelsByDefault: boolean;
  showConfidenceBadges: boolean;
  minDisplayConfidence: number; // 0 to 0.9
  boxStrokeWidth: 1 | 2 | 3;
}

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  operatorName: "Pratik S Kanoj",
  operatorRole: "Hematology AI Researcher",
  labName: "Clinical Microscopy Lab",
  defaultViewMode: "annotated",
  showLabelsByDefault: true,
  showConfidenceBadges: true,
  minDisplayConfidence: 0,
  boxStrokeWidth: 2,
};

const STORAGE_KEY = "ai_hematologist_settings_v1";

export function loadWorkspaceSettings(): WorkspaceSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveWorkspaceSettings(next: WorkspaceSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("ai-hematologist-settings-updated", { detail: next }));
}

