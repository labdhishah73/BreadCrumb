from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import auth, history, paper, problems, sessions, sheets
from app.seed import seed_starter_problems


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_starter_problems(db)
    finally:
        db.close()
    yield


app = FastAPI(title="Breadcrumb API", version="0.1.0", lifespan=lifespan)

origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(sheets.router)
app.include_router(problems.router)
app.include_router(sessions.router)
app.include_router(history.router)
app.include_router(paper.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "breadcrumb"}
