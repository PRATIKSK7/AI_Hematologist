from unittest.mock import patch
from backend.services.detector_service import DetectorService
from backend.services.gemini_service import GeminiService


def test_dashboard_stats_endpoint(client):
    response = client.get("/dashboard/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_samples" in data
    assert "total_cells_detected" in data
    assert "cell_distribution" in data
    assert "recent_analyses" in data
    assert isinstance(data["recent_analyses"], list)

    filtered = client.get("/dashboard/stats?days=7")
    assert filtered.status_code == 200
    assert "total_samples" in filtered.json()


def test_history_list_and_search(client):
    response = client.get("/history?limit=10")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "items" in data
    assert isinstance(data["items"], list)


def test_history_not_found(client):
    response = client.get("/history/99999999")
    assert response.status_code == 404


def test_debug_status_fields(client):
    response = client.get("/debug/status")
    assert response.status_code == 200
    data = response.json()
    assert data["backend"] is True
    assert "yolo_loaded" in data
    assert "tf_loaded" in data
    assert "class_names" in data
    assert "morphology_classes" in data


@patch.object(DetectorService, "detect")
@patch.object(GeminiService, "generate_report")
def test_analyze_and_delete_roundtrip(mock_gemini, mock_detect, client, tmp_path):
    mock_detect.return_value = (
        [
            {"class_name": "RBC", "confidence": 0.92, "bbox": [10, 10, 50, 50]},
            {"class_name": "WBC", "confidence": 0.88, "bbox": [60, 60, 110, 110]},
        ],
        "mock_roundtrip_annotated.jpg",
    )
    mock_gemini.return_value = "Test summary.\n\nAI-generated educational assessment. Not a medical diagnosis."

    test_file = tmp_path / "roundtrip.jpg"
    test_file.write_bytes(b"fake-image")

    with open(test_file, "rb") as f:
        res = client.post("/analyze", files={"file": ("roundtrip.jpg", f, "image/jpeg")})
    assert res.status_code == 200
    payload = res.json()
    assert payload["sample_id"] is not None
    assert payload["counts"]["total_cells"] == 2
    assert len(payload["detections"]) == 2

    sample_id = payload["sample_id"]
    item_res = client.get(f"/history/{sample_id}")
    assert item_res.status_code == 200
    assert item_res.json()["id"] == sample_id

    del_res = client.delete(f"/history/{sample_id}")
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True

    after_del = client.get(f"/history/{sample_id}")
    assert after_del.status_code == 404

