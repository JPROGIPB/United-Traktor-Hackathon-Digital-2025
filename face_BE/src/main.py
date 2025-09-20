from fastapi import FastAPI
from .routers import employees
from fastapi.middleware.cors import CORSMiddleware
from src.routers import stream, db_api, anti_spoof, train_api, firebase_api

app = FastAPI(title="Face Anti-Spoofing API")

# ---------------- CORS ----------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Bisa dibatasi ke domain frontend kamu
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------- ROUTERS ----------------
app.include_router(stream.router, prefix="/api/stream", tags=["stream"])
app.include_router(employees.router, prefix="/api/db", tags=["employees"])
app.include_router(db_api.router, prefix="/api/db", tags=["database"])
app.include_router(anti_spoof.router, prefix="/api/anti-spoof", tags=["anti-spoof"])
app.include_router(train_api.router, prefix="/api/train", tags=["train"])
app.include_router(firebase_api.router, prefix="/api/firebase", tags=["firebase"])

# ---------------- HEALTH CHECK ----------------
@app.get("/")
def health():
    return {"status": "ok", "message": "Face Anti-Spoofing API is running"}

@app.get("/")
def root():
    return {"message": "Backend FastAPI berjalan"}