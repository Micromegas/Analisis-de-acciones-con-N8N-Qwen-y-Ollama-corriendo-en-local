import os
import json
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import urlopen

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="N8N Finanzas")
STATIC_DIR = Path(__file__).parent / "static"
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
def home():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/config")
def config():
    return {"chatWebhookUrl": os.getenv("N8N_CHAT_WEBHOOK_URL", "")}


@app.get("/api/prices/{symbol}")
def prices(symbol: str):
    webhook_url = os.getenv("N8N_DATA_WEBHOOK_URL", "")
    if not webhook_url:
        raise HTTPException(status_code=503, detail="n8n data webhook is not configured")
    request_url = f"{webhook_url}?{urlencode({'symbol': symbol.upper()})}"
    try:
        with urlopen(request_url, timeout=30) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"n8n responded with HTTP {exc.code}") from exc
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=502, detail="Could not fetch data from n8n") from exc
    if isinstance(payload, dict) and "data" in payload:
        payload = payload["data"]
    if not isinstance(payload, list):
        raise HTTPException(status_code=502, detail="n8n data webhook must return a list")
    return payload


@app.get("/api/signals/{symbol}")
def signals(symbol: str):
    webhook_url = os.getenv("N8N_SIGNALS_WEBHOOK_URL", "")
    if not webhook_url:
        raise HTTPException(status_code=503, detail="n8n signals webhook is not configured")
    request_url = f"{webhook_url}?{urlencode({'symbol': symbol.upper()})}"
    try:
        with urlopen(request_url, timeout=30) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"n8n responded with HTTP {exc.code}") from exc
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=502, detail="Could not fetch signals from n8n") from exc
    if isinstance(payload, dict) and "data" in payload:
        payload = payload["data"]
    if not isinstance(payload, list):
        raise HTTPException(status_code=502, detail="n8n signals webhook must return a list")
    return payload
