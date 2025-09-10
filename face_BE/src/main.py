from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import stream, anti_spoof, db_api

app = FastAPI(title="Face Anti-Spoofing API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stream.router, prefix="/api", tags=["stream"]) 
app.include_router(anti_spoof.router, prefix="/api", tags=["anti-spoof"]) 
app.include_router(db_api.router, prefix="/api", tags=["db"]) 

@app.get("/")
def health():
    return {"status": "ok"}


