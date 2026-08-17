from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timedelta

from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel, Field
from sqlalchemy import Column, DateTime, Integer, String, create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker

from analytics.bottleneck import analyze_bottleneck
from analytics.oee import calculate_line_oee
from analytics.spc import build_spc_series, evaluate_andon_level
from simulator.line import AssemblyLine

DATABASE_URL = "sqlite:///./tmmt.db"
SECRET_KEY = "tmmt-demo-secret-key"
ALGORITHM = "HS256"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

assembly_line = AssemblyLine.create_default()
cycle_history: list[float] = []
connected_clients: set[WebSocket] = set()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String, default="operator")


class KaizenTicket(Base):
    __tablename__ = "kaizen_tickets"
    id = Column(Integer, primary_key=True)
    title = Column(String)
    description = Column(String)
    station_id = Column(String)
    status = Column(String, default="open")
    created_by = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)


class QualityRecord(Base):
    __tablename__ = "quality_records"
    id = Column(Integer, primary_key=True)
    station_id = Column(String)
    defect_type = Column(String)
    notes = Column(String, default="")
    created_by = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)


class LoginRequest(BaseModel):
    username: str
    password: str


class KaizenCreate(BaseModel):
    title: str
    description: str
    station_id: str


class QualityCreate(BaseModel):
    station_id: str
    defect_type: str
    notes: str = ""


class ScenarioRequest(BaseModel):
    scenario: str = Field(pattern="^(bottleneck|jidoka|spc_drift)$")


def seed_data() -> None:
    db = SessionLocal()
    if not db.query(User).first():
        users = [
            User(username="operator", password_hash=pwd_context.hash("operator123"), role="operator"),
            User(username="engineer", password_hash=pwd_context.hash("engineer123"), role="engineer"),
            User(username="admin", password_hash=pwd_context.hash("admin123"), role="admin"),
        ]
        db.add_all(users)
        db.commit()
    db.close()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_token(username: str, role: str) -> str:
    expire = datetime.utcnow() + timedelta(hours=8)
    payload = {"sub": username, "role": role, "exp": expire}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(token: str, db: Session) -> User:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
    except JWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid token") from exc
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def build_dashboard_payload() -> dict:
    snapshot = assembly_line.tick()
    stations = snapshot.stations
    oee = calculate_line_oee(stations, assembly_line.takt_time)
    bottleneck = analyze_bottleneck(stations)

    for station in stations:
        station_oee = next(item for item in oee["stations"] if item["station_id"] == station["id"])
        station["andon_level"] = evaluate_andon_level(
            station_oee["oee_percent"],
            station.get("defect_rate", 0),
            station.get("jidoka_triggered", False),
        )

    if stations:
        cycle_history.append(stations[0]["last_cycle_time"])
    if len(cycle_history) > 50:
        cycle_history.pop(0)

    return {
        "snapshot": snapshot.to_dict(),
        "oee": oee,
        "bottleneck": bottleneck,
        "spc": build_spc_series(cycle_history),
    }


async def broadcast(payload: dict) -> None:
    stale: list[WebSocket] = []
    for websocket in connected_clients:
        try:
            await websocket.send_json(payload)
        except Exception:
            stale.append(websocket)
    for websocket in stale:
        connected_clients.discard(websocket)


async def simulation_loop() -> None:
    while True:
        payload = build_dashboard_payload()
        await broadcast({"type": "dashboard", "data": payload})
        await asyncio.sleep(2)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_data()
    task = asyncio.create_task(simulation_loop())
    yield
    task.cancel()


app = FastAPI(title="TMMT Assembly Monitor", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/login")
def login(request: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == request.username).first()
    if not user or not pwd_context.verify(request.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {
        "access_token": create_token(user.username, user.role),
        "token_type": "bearer",
        "role": user.role,
        "username": user.username,
    }


@app.get("/line/status")
def line_status():
    stations = [station.to_dict() for station in assembly_line.stations]
    return {
        "line_running": assembly_line.line_running,
        "takt_time": assembly_line.takt_time,
        "units_completed": assembly_line.units_completed,
        "stations": stations,
    }


@app.get("/analytics/oee")
def analytics_oee():
    stations = [station.to_dict() for station in assembly_line.stations]
    return calculate_line_oee(stations, assembly_line.takt_time)


@app.get("/analytics/spc")
def analytics_spc():
    return build_spc_series(cycle_history)


@app.get("/analytics/bottleneck")
def analytics_bottleneck():
    stations = [station.to_dict() for station in assembly_line.stations]
    return analyze_bottleneck(stations)


@app.post("/line/scenario")
def apply_scenario(request: ScenarioRequest):
    assembly_line.inject_scenario(request.scenario)
    return {"message": f"Scenario '{request.scenario}' applied"}


@app.post("/line/reset-jidoka")
def reset_jidoka(station_id: str | None = None):
    assembly_line.reset_jidoka(station_id)
    return {"message": "Jidoka reset completed", "line_running": assembly_line.line_running}


@app.get("/kaizen")
def list_kaizen(db: Session = Depends(get_db)):
    tickets = db.query(KaizenTicket).order_by(KaizenTicket.created_at.desc()).all()
    return [
        {
            "id": ticket.id,
            "title": ticket.title,
            "description": ticket.description,
            "station_id": ticket.station_id,
            "status": ticket.status,
            "created_by": ticket.created_by,
            "created_at": ticket.created_at.isoformat(),
        }
        for ticket in tickets
    ]


@app.post("/kaizen")
def create_kaizen(payload: KaizenCreate, token: str, db: Session = Depends(get_db)):
    user = get_current_user(token, db)
    ticket = KaizenTicket(
        title=payload.title,
        description=payload.description,
        station_id=payload.station_id,
        created_by=user.username,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return {"id": ticket.id, "status": ticket.status}


@app.patch("/kaizen/{ticket_id}/close")
def close_kaizen(ticket_id: int, token: str, db: Session = Depends(get_db)):
    get_current_user(token, db)
    ticket = db.query(KaizenTicket).filter(KaizenTicket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.status = "closed"
    db.commit()
    return {"id": ticket.id, "status": ticket.status}


@app.get("/quality")
def list_quality(db: Session = Depends(get_db)):
    records = db.query(QualityRecord).order_by(QualityRecord.created_at.desc()).limit(20).all()
    return [
        {
            "id": record.id,
            "station_id": record.station_id,
            "defect_type": record.defect_type,
            "notes": record.notes,
            "created_by": record.created_by,
            "created_at": record.created_at.isoformat(),
        }
        for record in records
    ]


@app.post("/quality")
def create_quality(payload: QualityCreate, token: str, db: Session = Depends(get_db)):
    user = get_current_user(token, db)
    record = QualityRecord(
        station_id=payload.station_id,
        defect_type=payload.defect_type,
        notes=payload.notes,
        created_by=user.username,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"id": record.id}


@app.websocket("/ws/live")
async def websocket_live(websocket: WebSocket):
    await websocket.accept()
    connected_clients.add(websocket)
    try:
        await websocket.send_json({"type": "dashboard", "data": build_dashboard_payload()})
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        connected_clients.discard(websocket)
    except Exception:
        connected_clients.discard(websocket)
        await websocket.close()