import json
import os
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

load_dotenv()

app = FastAPI(title="ZavIQ Jewel Studio Backend", version="1.0.0")

cors_origins = [o.strip() for o in (os.getenv("CORS_ORIGINS") or "").split(",") if o.strip()]
if not cors_origins:
    cors_origins = ["http://localhost:3000", "http://localhost:3001"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=r"^(http://localhost:\d+|https://([a-z0-9-]+\.)?zaviq\.tech)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"ok": True, "service": "zaviq-jewel-studio-backend"}


@app.post("/api/openai/{subpath:path}")
async def proxy_openai(subpath: str, request: Request):
    api_key = (os.getenv("OPENAI_API_KEY") or "").strip()
    if not api_key:
        return JSONResponse(
            status_code=500,
            content={"error": {"message": "Server OPENAI_API_KEY is not configured."}},
        )

    clean_subpath = (subpath or "v1/images/edits").lstrip("/")
    target_url = f"https://api.openai.com/{clean_subpath}"

    try:
        body_bytes = await request.body()
        headers = {"Authorization": f"Bearer {api_key}"}
        content_type = request.headers.get("content-type")
        if content_type:
            headers["Content-Type"] = content_type

        async with httpx.AsyncClient(timeout=120.0) as client:
            upstream = await client.post(target_url, headers=headers, content=body_bytes)

        raw_text = upstream.text
        try:
            data = json.loads(raw_text) if raw_text else {}
        except Exception:
            data = {
                "error": {
                    "message": f"Upstream error ({upstream.status_code}): {raw_text[:200] or upstream.reason_phrase}",
                }
            }

        return JSONResponse(status_code=upstream.status_code, content=data)
    except Exception as exc:
        return JSONResponse(
            status_code=500,
            content={"error": {"message": str(exc) or "Server error contacting OpenAI."}},
        )
