<div align="center">

# AI Hematologist
### AI-Powered Blood Cell Detection, Classification & Microscopy Intelligence

[![Next.js](https://img.shields.io/badge/Next.js-16-080F1C?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-111C2D?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-111C2D?style=for-the-badge&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.136+-080F1C?style=for-the-badge&logo=fastapi&logoColor=009688)](https://fastapi.tiangolo.com/)
[![YOLOv8](https://img.shields.io/badge/YOLOv8-Ultralytics-DC3545?style=for-the-badge)](https://ultralytics.com/)
[![TensorFlow](https://img.shields.io/badge/TensorFlow-EfficientNetB0-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)](https://www.tensorflow.org/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-AI%20Copilot-8E75B2?style=for-the-badge&logo=google&logoColor=white)](https://deepmind.google/technologies/gemini/)
[![SQLite](https://img.shields.io/badge/SQLite-Persistence-07405E?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)

An end-to-end medical AI platform for peripheral blood smear analysis—combining real-time **YOLOv8** cell localization, **EfficientNetB0** erythrocyte morphology classification, interactive digital microscopy, **Google Gemini** narrative synthesis, and structured laboratory reporting.

</div>

---

## Main Dashboard Preview

![AI Hematologist Dashboard](docs/screenshots/dashboard-v2.png)

---

## About the Project

Manual microscopic examination of peripheral blood smears is time-consuming, requires specialized expertise, and is prone to inter-observer variability when counting dense fields of erythrocytes, leukocytes, and platelets.

**AI Hematologist** addresses this workflow by automating blood smear image inspection inside a clinical-grade web platform:

- **Spatial Cell Detection**: A custom-trained **YOLOv8** detector localizes **Red Blood Cells (RBC)**, **White Blood Cells (WBC)**, and **Platelets**, applying centroid-based duplicate removal and platelet area filtering to reduce false positives.
- **Erythrocyte Morphology Profiling**: Every detected RBC bounding box is cropped, padded, and classified by a **TensorFlow/Keras EfficientNetB0** model trained across **11 Chula RBC-12 morphological classes**.
- **Research & Educational Utility**: Built for laboratory research, hematology education, and computer-vision demonstration—pairing quantitative model outputs and confidence distributions with interactive microscopy inspection and exportable reports.

---

## Key Features

- **AI-Powered Blood Cell Detection**: Automated detection and counting of `RBC`, `WBC`, and `Platelets` from uploaded smear images (`JPEG`, `PNG`, `WEBP`, `BMP`, `TIFF`).
- **YOLOv8 Spatial Localization**: High-resolution (`1024×1024`) inference with class-specific confidence thresholds, centroid distance deduplication, and platelet area filtering.
- **EfficientNetB0 Erythrocyte Morphology Classification**: Crops each detected RBC (`224×224 RGB`) and classifies across 11 subtypes: `BurrCell`, `Elliptocyte`, `Hypochromia`, `Macrocyte`, `Microcyte`, `Normal`, `Ovalocyte`, `Schistocyte`, `Spherocyte`, `Stomatocyte`, and `TargetCell`.
- **Interactive Microscopy Viewer**: Smooth zoom (`50%–500%`), drag pan, fit-to-screen, reset, fullscreen mode, `Annotated` / `Original` / `Split` comparison slider, and `Interactive Boxes` SVG overlay with class toggles, confidence threshold filtering, and cell selection.
- **Cell Classification & Confidence Analytics**: Real-time charts for blood cell distribution, class-wise counts, confidence histograms, heuristic screening vector maps, and RBC morphology breakdowns.
- **Analysis History & SQLite Persistence**: Searchable, filterable, sortable laboratory sample archive backed by SQLite (`reports.db`) with safe record deletion.
- **Professional Report Generation**: Print-ready laboratory report layout (`@media print`) and server-side PDF report generation via ReportLab (`POST /generate-pdf`).
- **Interactive Medical Analytics Dashboard**: Live KPI cards, chronological sparklines, recent smear activity feed, time-windowed cell distribution (`All Samples`, `Last 7 Days`, `Last 30 Days`), and live backend/model health telemetry.

---

## Application Screenshots

#### Dashboard
Live laboratory overview displaying real aggregated sample and cell counts, recent smear activity thumbnails, blood cell distribution, system telemetry gauges, and quick-access navigation.

![AI Hematologist Dashboard](docs/screenshots/dashboard-v2.png)

#### Blood Cell Analysis
Interactive specimen upload stage with drag-and-drop, format/size validation, image resolution preview, replace/remove controls, and multi-stage inference progress tracking.

![Blood Cell Analysis](docs/screenshots/blood-cell-analysis-v2.png)

#### AI Detection Results
Post-inference workspace showing side-by-side original vs. AI-annotated split comparison, class cards (`RBC`, `WBC`, `Platelets`), heuristic risk screening, interactive detection table, confidence histogram, and morphology breakdown.

![AI Detection Results](docs/screenshots/detection-results-v2.png)

#### Microscopy Viewer
Dedicated high-precision digital microscopy workstation with zoom/pan controls, interactive SVG bounding boxes, class filters, confidence threshold slider, and specimen metadata inspector.

![Microscopy Viewer](docs/screenshots/microscopy-viewer-v2.png)

#### Analysis History
Persistent SQLite sample archive with real-time search, score filtering, multi-column sorting, inline smear thumbnails, and direct links to reports and microscopy inspection.

![Analysis History](docs/screenshots/analysis-history-v2.png)

#### Reports
Laboratory reports hub featuring sample selection, dual specimen plates, print-optimized PDF export, and server-side ReportLab PDF generation.

![Reports Dashboard](docs/screenshots/reports-v2.png)

#### Report Preview
Complete structured laboratory report combining original and AI-annotated plates, class-wise detection summary, RBC morphology breakdown, Gemini AI narrative, model attribution, and medical disclaimer.

![Report Preview](docs/screenshots/report-preview-v2.png)

#### Model Information
Live system diagnostics and model registry detailing YOLOv8 weights, EfficientNetB0 morphology classes, FastAPI/SQLite/Gemini health status, and observed database telemetry.

![Model Information](docs/screenshots/model-information-v2.png)

#### Settings
Workspace configuration for operator/lab identity, default microscopy viewing mode, bounding-box label defaults, confidence filter presets, and live backend connectivity checks.

![Settings](docs/screenshots/settings-v2.png)

#### Responsive Dashboard
Adaptive mobile layout (`390×844`) with collapsible drawer navigation, stacked KPI cards, interactive charts, and zero horizontal overflow.

![Mobile Dashboard](docs/screenshots/mobile-dashboard-v2.png)

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS v4, Framer Motion, Recharts, Lucide Icons, Axios |
| **Backend API** | Python 3.10+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy, ReportLab |
| **Computer Vision & ML** | Ultralytics YOLOv8 (`best.pt`), TensorFlow / Keras (`EfficientNetB0` — `morphology_model.keras`), OpenCV, NumPy |
| **Generative AI** | Google GenAI SDK (`gemini-2.5-flash` / `gemini-2.5-pro`) with automatic local fallback engine |
| **Database & Storage** | SQLite (`reports.db`, PostgreSQL-ready via `DATABASE_URL`), Local Static Uploads (`/uploads`) |

---

## System Architecture

```mermaid
flowchart LR
    UI["Next.js 16 Frontend<br/>(Dashboard, Analysis, Microscopy, Reports)"] -->|REST / Multipart Upload| API["FastAPI Backend<br/>(backend/main.py)"]
    API --> PRE["OpenCV Image Processing<br/>& Validation"]
    PRE --> YOLO["YOLOv8 Detector<br/>(RBC · WBC · Platelets)"]
    YOLO -->|Centroid NMS & Area Filter| COUNTS["Cell Counts &<br/>Confidence Stats"]
    YOLO -->|Cropped RBC Boxes 224x224| EFF["EfficientNetB0 Classifier<br/>(11 RBC Morphology Classes)"]
    COUNTS --> RISK["Heuristic Disease<br/>Risk Engine"]
    EFF --> RISK
    RISK --> GEMINI["Google Gemini Copilot<br/>(with Local Fallback)"]
    GEMINI --> DB[("SQLite Database<br/>reports.db")]
    COUNTS --> PDF["ReportLab PDF<br/>Report Generator"]
    DB -->|History & Stats| UI
```

---

## How It Works

1. **Upload Blood Smear Image**: The user drags and drops or browses a peripheral blood smear image (`JPEG`, `PNG`, `WEBP`, `BMP`, or `TIFF`) in the **Blood Cell Analysis** workspace (`POST /analyze`).
2. **Image Preprocessing & Storage**: FastAPI validates the MIME type, persists the original smear to `uploads/`, and reads image dimensions via OpenCV.
3. **YOLOv8 Cell Detection**: `DetectorService` runs YOLOv8 inference at `1024×1024`, applies class-specific confidence thresholds and platelet area filtering (`area <= 1000` for platelets), and removes overlapping same-class detections using centroid distance deduplication.
4. **EfficientNetB0 Morphology Classification**: When RBC bounding boxes are detected, `MorphologyService` crops each erythrocyte with 5% padding, resizes to `224×224 RGB`, applies `efficientnet.preprocess_input`, and runs batch prediction across all 11 Chula RBC-12 classes.
5. **Result Processing & Risk Heuristics**: `DiseasePredictor` computes screening scores from cell counts and morphology percentages while `GeminiService` synthesizes a structured clinical summary (falling back cleanly to a local template engine if the Gemini API is unavailable).
6. **Visualization**: The frontend renders the annotated image, split-comparison slider, interactive SVG bounding-box viewer, class distribution donut chart, confidence histogram, and RBC morphology chart.
7. **Analysis Persistence & Reporting**: Results, detections, and inference latency are saved to SQLite (`analysis_reports`), immediately populating **Dashboard**, **Microscopy**, **Analysis History**, and **Reports** (with one-click PDF export via `POST /generate-pdf`).

---

## Installation and Execution

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**
- Trained model files present at `backend/models/weights/best.pt` and `models/morphology_model.keras`

### 1. Clone the Repository
```bash
git clone https://github.com/PRATIKSK7/AI_Hematologist.git
cd AI_Hematologist
```

### 2. Backend Setup (FastAPI + YOLOv8 + TensorFlow)
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

pip install -r backend/requirements.txt

# Configure Gemini API key (optional; local fallback engine activates if omitted)
cp .env.example backend/.env
# Edit backend/.env and set GEMINI_API_KEY=your_api_key_here

# Start the FastAPI server
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend Setup (Next.js)
```bash
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:3000` (or `http://localhost:3000`) in your browser.

### Core API Endpoints
| Endpoint | Method | Description |
|---|---|---|
| `/analyze` | `POST` | Runs YOLOv8 detection, EfficientNetB0 RBC morphology, risk heuristics, Gemini summary, and persists to SQLite. |
| `/dashboard/stats` | `GET` | Aggregates real sample, cell count, confidence, and morphology metrics (supports optional `?days=` window). |
| `/history` | `GET` | Lists stored smear analyses with search and pagination. |
| `/history/{report_id}` | `GET` / `DELETE` | Retrieves or removes a persisted analysis record. |
| `/generate-pdf` | `POST` | Generates a downloadable ReportLab PDF report. |
| `/health` | `GET` | Reports FastAPI, database, model, and Gemini readiness. |
| `/model-info` | `GET` | Returns active YOLOv8 weights path and class names. |

---

## Project Structure

```text
AI_Hematologist/
├── backend/
│   ├── api/
│   │   └── analyze_router.py        # Inference, dashboard stats, history, PDF & diagnostics routes
│   ├── database/
│   │   ├── database.py              # SQLAlchemy engine & session setup (SQLite / PostgreSQL)
│   │   └── models.py                # AnalysisReport ORM model
│   ├── models/
│   │   └── weights/best.pt          # Trained YOLOv8 weights
│   ├── services/
│   │   ├── detector_service.py      # YOLOv8 inference & OpenCV annotation
│   │   ├── count_cells.py           # Centroid deduplication & statistics
│   │   ├── morphology_service.py    # EfficientNetB0 11-class RBC morphology classifier
│   │   ├── disease_predictor.py     # Rule-based hematological risk heuristics
│   │   ├── gemini_service.py        # Google Gemini report generator + local fallback
│   │   └── pdf_service.py           # ReportLab PDF generator
│   ├── tests/                       # Pytest unit & API test suite
│   ├── config.py                    # Settings & JSON logging
│   ├── main.py                      # FastAPI entry point & startup health checks
│   ├── requirements.txt
│   └── schemas.py                   # Pydantic response/request schemas
├── frontend/
│   ├── app/
│   │   ├── page.tsx                 # Dashboard
│   │   ├── analysis/page.tsx        # Blood Cell Analysis Workspace
│   │   ├── microscopy/page.tsx      # Interactive Microscopy Viewer
│   │   ├── history/page.tsx         # Analysis History
│   │   ├── reports/page.tsx         # Laboratory Reports & Print Preview
│   │   ├── models/page.tsx          # Model Information & Diagnostics
│   │   ├── diagnostics/page.tsx     # Alias route to Model Diagnostics
│   │   ├── settings/page.tsx        # Workspace & Viewer Settings
│   │   ├── layout.tsx               # Root layout & typography
│   │   └── globals.css              # Clinical midnight navy & crimson theme
│   ├── components/
│   │   ├── AppShell.tsx             # Collapsible sidebar, header & connectivity pill
│   │   ├── MicroscopyCanvas.tsx     # Zoom, pan, split slider & interactive SVG overlay
│   │   ├── VisualAnalytics.tsx      # Recharts distributions & morphology charts
│   │   ├── RiskDashboard.tsx        # Heuristic risk assessment UI
│   │   ├── BloodCellIcons.tsx       # Custom vector blood-cell icons, sparklines & gauges
│   │   ├── BrandMark.tsx            # Brand emblem
│   │   └── ToastProvider.tsx        # Clinical toast notifications
│   ├── lib/
│   │   ├── api.ts                   # Typed FastAPI client
│   │   └── settings.ts              # Local workspace preferences
│   └── public/images/               # Optimized WebP medical microscopy & UI assets
├── models/
│   └── morphology_model.keras       # Trained EfficientNetB0 Keras 3 weights
├── docs/
│   └── screenshots/                 # Verified application screenshots
├── docker-compose.yml               # Multi-container setup (Frontend, FastAPI, PostgreSQL)
├── reports.db                       # SQLite analysis history database
└── README.md
```

---

## Future Enhancements (Planned)

- **Expanded Hematology Pathology Classes**: Extending detection and morphology datasets to cover sickle-cell crisis variants, malarial parasites, and leukocyte differential subtyping (neutrophils, lymphocytes, monocytes, eosinophils, basophils).
- **Whole-Slide Imaging (WSI) Tiling**: Supporting gigapixel slide tiling for multi-field smear aggregation.
- **Pathologist Active-Learning Feedback**: Allowing clinicians to confirm or adjust bounding boxes and morphology labels for continuous fine-tuning.
- **FHIR / HL7 Export Integration**: Standardized interoperability payloads for laboratory information systems (LIS).

---

## Medical Disclaimer

> **For Research, Educational, and Demonstration Purposes Only**
>
> **AI Hematologist** is not a cleared or approved medical device. Image-based blood cell counts, morphological classifications, heuristic risk indices, and AI-generated narratives are experimental outputs and **are not equivalent to a laboratory Complete Blood Count (CBC) or a medical diagnosis**. Always consult a qualified hematologist or licensed healthcare professional for clinical evaluation and patient care decisions.

---

## Author

**Pratik S Kanoj**  
*Artificial Intelligence & Data Science Engineer*

- **GitHub:** [github.com/PRATIKSK7](https://github.com/PRATIKSK7)
- **LinkedIn:** [Pratik S Kanoj](https://www.linkedin.com/in/pratik-s-kanoj-a81432300/)
- **Email:** [pratiksk0077@gmail.com](mailto:pratiksk0077@gmail.com)
