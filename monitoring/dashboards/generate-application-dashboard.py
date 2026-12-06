import json
from pathlib import Path

DATASOURCE = {
    "type": "prometheus",
    "uid": "eatify-prometheus"
}

FILTER = 'namespace="eatify",app="backend"'

REQUESTS = f'eatify_http_requests_total{{{FILTER}}}'
BUCKETS = f'eatify_http_request_duration_seconds_bucket{{{FILTER}}}'

panels = []


def add_panel(
    title, expression, x, y, width, height,
    unit="short", panel_type="timeseries",
    legend="", description="", mappings=None
):
    defaults = {
        "unit": unit,
        "color": {
            "mode": "palette-classic"
            if panel_type == "timeseries"
            else "thresholds"
        },
        "thresholds": {
            "mode": "absolute",
            "steps": [
                {"color": "green", "value": None}
            ]
        },
        "mappings": mappings or []
    }

    panel = {
        "id": len(panels) + 1,
        "title": title,
        "description": description,
        "type": panel_type,
        "datasource": DATASOURCE,
        "gridPos": {
            "x": x, "y": y,
            "w": width, "h": height
        },
        "targets": [{
            "refId": "A",
            "datasource": DATASOURCE,
            "expr": expression,
            "legendFormat": legend,
            "editorMode": "code",
            "instant": panel_type == "stat",
            "range": panel_type != "stat"
        }],
        "fieldConfig": {
            "defaults": defaults,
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


def status_mapping(success, failure):
    return [{
        "type": "value",
        "options": {
            "0": {"text": failure, "color": "red"},
            "1": {"text": success, "color": "green"}
        }
    }]


# Row 1: Application health summary

add_panel(
    "Backend Scrape Health",
    f'min(up{{{FILTER},job="kubernetes-pods"}}) or vector(0)',
    0, 0, 6, 4,
    panel_type="stat",
    mappings=status_mapping("UP", "DOWN"),
    description="Whether Prometheus can scrape the backend."
)

add_panel(
    "MongoDB Connection Status",
    f'min(eatify_mongodb_connected{{{FILTER}}})',
    6, 0, 6, 4,
    panel_type="stat",
    mappings=status_mapping("Connected", "Disconnected"),
    description="Database connection reported by the backend."
)

add_panel(
    "Completed HTTP Requests",
    f'sum({REQUESTS})',
    12, 0, 6, 4,
    panel_type="stat",
    description="Completed requests since backend process start."
)

add_panel(
    "Backend Process Memory",
    f'sum(eatify_process_resident_memory_bytes{{{FILTER}}})',
    18, 0, 6, 4,
    unit="bytes",
    panel_type="stat",
    description="Total resident memory of backend processes."
)


# Row 2: Request traffic

add_panel(
    "HTTP Request Throughput",
    f'sum(rate({REQUESTS}[5m]))',
    0, 4, 12, 8,
    unit="reqps",
    description="Completed HTTP requests per second."
)

add_panel(
    "HTTP Requests by Status Code",
    f'sum by (status_code) (rate({REQUESTS}[5m]))',
    12, 4, 12, 8,
    unit="reqps",
    legend="{{status_code}}"
)


# Row 3: Latency and errors

add_panel(
    "P95 HTTP Request Latency",
    f'histogram_quantile(0.95, sum by (le) (rate({BUCKETS}[5m])))',
    0, 12, 12, 8,
    unit="s",
    description="Estimated 95th percentile request duration."
)

add_panel(
    "HTTP 5xx Error Rate",
    (
        '100 * '
        f'(sum(rate(eatify_http_requests_total'
        f'{{{FILTER},status_code=~"5.."}}[5m])) '
        f'or (0 * sum(rate({REQUESTS}[5m])))) '
        f'/ sum(rate({REQUESTS}[5m]))'
    ),
    12, 12, 12, 8,
    unit="percent",
    description="Percentage of requests returning server errors."
)


# Row 4: Node.js runtime

add_panel(
    "Node.js Heap Memory Used",
    f'eatify_nodejs_heap_size_used_bytes{{{FILTER}}}',
    0, 20, 12, 8,
    unit="bytes",
    legend="{{pod}}"
)

add_panel(
    "Node.js P99 Event Loop Delay",
    f'eatify_nodejs_eventloop_lag_p99_seconds{{{FILTER}}}',
    12, 20, 12, 8,
    unit="s",
    legend="{{pod}}"
)


# Row 5: Process performance

add_panel(
    "Backend CPU Usage",
    f'rate(eatify_process_cpu_seconds_total{{{FILTER}}}[5m]) * 1000',
    0, 28, 12, 8,
    unit="suffix: mCPU",
    legend="{{pod}}"
)

add_panel(
    "Backend Process Uptime",
    f'time() - eatify_process_start_time_seconds{{{FILTER}}}',
    12, 28, 12, 8,
    unit="s",
    legend="{{pod}}"
)


dashboard = {
    "id": None,
    "uid": "eatify-application",
    "title": "Eatify | Application Observability",
    "description": "Backend HTTP, database and Node.js monitoring",
    "tags": ["eatify", "backend", "nodejs", "prometheus"],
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

output = Path(__file__).parent / "eatify-application.json"

output.write_text(
    json.dumps(dashboard, indent=2) + "\n"
)

print("Dashboard created:", output)
print("Total panels:", len(panels))
