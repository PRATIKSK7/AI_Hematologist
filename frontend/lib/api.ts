import axios from "axios";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

export function resolveMediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

export interface CellCounts {
  rbc_count: number;
  wbc_count: number;
  platelet_count: number;
  total_cells: number;
  rbc_percentage: number;
  wbc_percentage: number;
  platelet_percentage: number;
  confidence_score: number;
}

export interface AnalysisStatistics {
  avg_confidence: number;
  total_detections: number;
  class_confidences: Record<string, number>;
}

export interface MorphologyCellPrediction {
  box: number[];
  class_name: string;
  confidence: number;
}

export interface MorphologyData {
  total_analyzed: number;
  counts: Record<string, number>;
  percentages: Record<string, number>;
  cell_predictions?: MorphologyCellPrediction[];
}

export interface DiseaseRisks {
  iron_deficiency_anemia: number;
  hereditary_spherocytosis: number;
  hemolytic_anemia: number;
  leukemia: number;
  infection: number;
}

export interface DetectionItem {
  class_name: string;
  confidence: number;
  bbox: [number, number, number, number];
}

export interface AnalysisResult {
  sample_id?: number | null;
  sample_name?: string | null;
  created_at?: string | null;
  counts: CellCounts;
  statistics: AnalysisStatistics;
  morphology?: MorphologyData | null;
  gemini_report: string;
  annotated_image_url: string;
  original_image_url?: string | null;
  detections?: DetectionItem[] | null;
  inference_time_ms?: number | null;
  image_width?: number | null;
  image_height?: number | null;
  disease_risks?: DiseaseRisks | null;
  overall_health_score?: number | null;
  reasoning?: Record<string, string> | null;
}

export interface HistoryRecord {
  id: number;
  sample_identifier: string;
  sample_name: string;
  created_at: string | null;
  counts: Partial<CellCounts>;
  statistics: Partial<AnalysisStatistics>;
  morphology?: MorphologyData | null;
  disease_risks?: Partial<DiseaseRisks>;
  reasoning?: Record<string, string>;
  overall_health_score: number | null;
  gemini_report: string;
  annotated_image_url: string | null;
  original_image_url: string | null;
  detections?: DetectionItem[];
  inference_time_ms?: number | null;
  status: string;
}

export interface DashboardStats {
  total_samples: number;
  total_cells_detected: number;
  total_rbc: number;
  total_wbc: number;
  total_platelets: number;
  avg_confidence: number | null;
  avg_rbc_confidence: number | null;
  avg_wbc_confidence: number | null;
  avg_platelet_confidence: number | null;
  avg_health_score: number | null;
  avg_inference_time_ms: number | null;
  cell_distribution: {
    RBC: { count: number; percentage: number };
    WBC: { count: number; percentage: number };
    Platelets: { count: number; percentage: number };
  };
  morphology_distribution: Record<string, number>;
  recent_analyses: HistoryRecord[];
  last_updated: string | null;
}

export interface HealthStatus {
  fastapi: boolean;
  database: boolean;
  gemini: boolean;
  model: boolean;
  status: "healthy" | "degraded" | string;
}

export interface DebugStatus {
  backend: boolean;
  yolo_loaded: boolean;
  tf_loaded?: boolean;
  gemini_available: boolean;
  database_connected?: boolean;
  model_path: string | null;
  class_names?: string[];
  morphology_classes?: string[];
  model_version?: string;
  api_version: string;
  last_error: string | null;
}

export interface ModelInfo {
  model_path: string;
  class_names: string[];
  model_version: string;
}

export interface GeminiHealth {
  api_key_loaded: boolean;
  sdk_installed: boolean;
  model_accessible: boolean;
  test_generation: boolean;
  error: string | null;
}

export const hematologyApi = {
  getHealth: async (): Promise<HealthStatus> => {
    const { data } = await api.get<HealthStatus>("/health");
    return data;
  },

  getDebugStatus: async (): Promise<DebugStatus> => {
    const { data } = await api.get<DebugStatus>("/debug/status");
    return data;
  },

  getModelInfo: async (): Promise<ModelInfo> => {
    const { data } = await api.get<ModelInfo>("/model-info");
    return data;
  },

  getGeminiHealth: async (): Promise<GeminiHealth> => {
    const { data } = await api.get<GeminiHealth>("/gemini-health");
    return data;
  },

  getDashboardStats: async (days?: number): Promise<DashboardStats> => {
    const { data } = await api.get<DashboardStats>("/dashboard/stats", {
      params: days ? { days } : undefined,
    });
    return data;
  },

  getHistory: async (params?: { limit?: number; offset?: number; search?: string }): Promise<{ total: number; items: HistoryRecord[] }> => {
    const { data } = await api.get<{ total: number; items: HistoryRecord[] }>("/history", { params });
    return data;
  },

  getHistoryItem: async (id: number): Promise<HistoryRecord> => {
    const { data } = await api.get<HistoryRecord>(`/history/${id}`);
    return data;
  },

  deleteHistoryItem: async (id: number): Promise<{ deleted: boolean; id: number }> => {
    const { data } = await api.delete<{ deleted: boolean; id: number }>(`/history/${id}`);
    return data;
  },

  analyzeSmear: async (file: File): Promise<AnalysisResult> => {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await api.post<AnalysisResult>("/analyze", formData);
    return data;
  },

  generatePdf: async (payload: {
    counts: Record<string, unknown>;
    statistics: Record<string, unknown>;
    morphology?: Record<string, unknown> | null;
    gemini_report: string;
    annotated_image_url: string;
    disease_risks?: Record<string, number> | null;
    overall_health_score?: number | null;
  }): Promise<{ pdf_url: string }> => {
    const { data } = await api.post<{ pdf_url: string }>("/generate-pdf", payload);
    return data;
  },
};
