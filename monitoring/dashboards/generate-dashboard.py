import json
from pathlib import Path

DATASOURCE = {
    "type": "prometheus",
    "uid": "eatify-prometheus"
}

panels = []

def add_panel(title, expr, panel_type, x, y, w, h,
              unit="short", legend="", thresholds=None,
              description=""):

    panel = {
        "id": len(panels) + 1,
        "title": title,
        "description": description,
        "type": panel_type,
        "datasource": DATASOURCE,
        "gridPos": {
            "x": x,
            "y": y,
            "w": w,
            "h": h
        },
        "targets": [{
            "refId": "A",
            "datasource": DATASOURCE,
            "expr": expr,
            "legendFormat": legend,
            "instant": panel_type == "stat",
            "range": panel_type != "stat",
            "editorMode": "code"
        }],
        "fieldConfig": {
            "defaults": {
                "unit": unit,
                "color": {
                    "mode": "thresholds" if panel_type == "stat"
                    else "palette-classic"
                },
                "thresholds": {
                    "mode": "absolute",
                    "steps": thresholds or [
                        {"color": "green", "value": None}
                    ]
                }
            },
            "overrides": []
        }
    }

    if panel_type == "stat":
        panel["options"] = {
            "colorMode": "value",
            "graphMode": "none",
            "textMode": "auto",
            "justifyMode": "center",
            "reduceOptions": {
                "calcs": ["lastNotNull"],
                "fields": "",
                "values": False
            }
        }
    else:
        panel["options"] = {
            "legend": {
                "displayMode": "list",
                "placement": "bottom",
                "showLegend": True
            },
            "tooltip": {
                "mode": "multi",
                "sort": "desc"
            }
        }

    panels.append(panel)


# Row 1: Application health

add_panel(
    "Running Eatify Pods",
    'sum(kube_pod_status_phase{namespace="eatify",phase="Running"})',
    "stat", 0, 0, 6, 4,
    description="Number of Eatify pods in Running phase."
)

add_panel(
    "Available Deployment Replicas",
    'sum(kube_deployment_status_replicas_available{namespace="eatify"})',
    "stat", 6, 0, 6, 4
)

add_panel(
    "Healthy Scrape Targets",
    "sum(up)",
    "stat", 12, 0, 6, 4
)

add_panel(
    "Failed Scrape Targets",
    "count(up) - sum(up)",
    "stat", 18, 0, 6, 4,
    thresholds=[
        {"color": "green", "value": None},
        {"color": "red", "value": 1}
    ]
)


# Row 2: Reliability

add_panel(
    "Application Container Restarts",
    'sum(kube_pod_container_status_restarts_total{namespace="eatify"})',
    "stat", 0, 4, 8, 4,
    thresholds=[
        {"color": "green", "value": None},
        {"color": "red", "value": 1}
    ]
)

add_panel(
    "Pending Application Pods",
    'sum(kube_pod_status_phase{namespace="eatify",phase="Pending"})',
    "stat", 8, 4, 8, 4,
    thresholds=[
        {"color": "green", "value": None},
        {"color": "orange", "value": 1}
    ]
)

add_panel(
    "Bound Application PVCs",
    'sum(kube_persistentvolumeclaim_status_phase{namespace="eatify",phase="Bound"})',
    "stat", 16, 4, 8, 4
)


# Row 3: CPU and memory

add_panel(
    "Application CPU Usage",
    'sum by (pod) (rate(container_cpu_usage_seconds_total{namespace="eatify",container!="",container!="POD"}[5m])) * 1000',
    "timeseries", 0, 8, 12, 8,
    unit="suffix: mCPU",
    legend="{{pod}}"
)

add_panel(
    "Application Memory Usage",
    'sum by (pod) (container_memory_working_set_bytes{namespace="eatify",container!="",container!="POD"})',
    "timeseries", 12, 8, 12, 8,
    unit="bytes",
    legend="{{pod}}"
)


# Row 4: Network traffic

add_panel(
    "Network Receive Traffic",
    'sum by (pod) (rate(container_network_receive_bytes_total{namespace="eatify"}[5m]))',
    "timeseries", 0, 16, 12, 8,
    unit="Bps",
    legend="{{pod}}"
)

add_panel(
    "Network Transmit Traffic",
    'sum by (pod) (rate(container_network_transmit_bytes_total{namespace="eatify"}[5m]))',
    "timeseries", 12, 16, 12, 8,
    unit="Bps",
    legend="{{pod}}"
)


# Row 5: Autoscaling

add_panel(
    "Horizontal Pod Autoscaler - Current Replicas",
    'kube_horizontalpodautoscaler_status_current_replicas{namespace="eatify"}',
    "timeseries", 0, 24, 24, 8,
    legend="{{horizontalpodautoscaler}}"
)


dashboard = {
    "id": None,
    "uid": "eatify-overview",
    "title": "Eatify | Kubernetes Observability",
    "description": "Infrastructure monitoring for the Eatify application.",
    "tags": ["eatify", "kubernetes", "devops", "prometheus"],
    "timezone": "browser",
    "schemaVersion": 39,
    "version": 1,
    "refresh": "30s",
    "editable": True,
    "time": {
        "from": "now-15m",
        "to": "now"
    },
    "templating": {
        "list": []
    },
    "panels": panels
}

output = Path(__file__).parent / "eatify-overview.json"

output.write_text(
    json.dumps(dashboard, indent=2) + "\n"
)

print(f"Dashboard generated: {output}")
print(f"Total panels: {len(panels)}")
