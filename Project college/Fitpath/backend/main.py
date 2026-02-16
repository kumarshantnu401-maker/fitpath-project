from fastapi import FastAPI, Depends, HTTPException, status, Request
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, Integer, String, Date, DateTime, Float, ForeignKey, Boolean, func
from sqlalchemy.orm import sessionmaker, declarative_base, relationship, Session
import os, hashlib, hmac, base64, json, time
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

DATABASE_URL = os.getenv("FITPATH_DB_URL", "sqlite:///./fitpath.db")
JWT_SECRET = os.getenv("FITPATH_JWT_SECRET", "dev-secret-change")
JWT_EXP_MIN = int(os.getenv("FITPATH_JWT_EXP_MIN", "60"))

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def b64url_encode(b: bytes) -> str:
  return base64.urlsafe_b64encode(b).rstrip(b"=").decode()
def b64url_decode(s: str) -> bytes:
  s += "=" * (-len(s) % 4)
  return base64.urlsafe_b64decode(s.encode())
def jwt_sign(payload: Dict[str, Any]) -> str:
  header = {"alg": "HS256", "typ": "JWT"}
  h = b64url_encode(json.dumps(header, separators=(",", ":"), ensure_ascii=False).encode())
  p = dict(payload)
  p["exp"] = int(time.time()) + JWT_EXP_MIN * 60
  pay = b64url_encode(json.dumps(p, separators=(",", ":"), ensure_ascii=False).encode())
  signing_input = f"{h}.{pay}".encode()
  sig = hmac.new(JWT_SECRET.encode(), signing_input, hashlib.sha256).digest()
  return f"{h}.{pay}.{b64url_encode(sig)}"
def jwt_verify(token: str) -> Optional[Dict[str, Any]]:
  try:
    parts = token.split(".")
    if len(parts) != 3:
      return None
    h, p, s = parts
    signing_input = f"{h}.{p}".encode()
    expected = hmac.new(JWT_SECRET.encode(), signing_input, hashlib.sha256).digest()
    if not hmac.compare_digest(expected, b64url_decode(s)):
      return None
    payload = json.loads(b64url_decode(p).decode())
    if int(payload.get("exp", 0)) < int(time.time()):
      return None
    return payload
  except Exception:
    return None
def hash_password(password: str) -> str:
  salt = os.urandom(16)
  iters = 200_000
  dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iters)
  return f"pbkdf2${iters}${salt.hex()}${dk.hex()}"
def verify_password(password: str, stored: str) -> bool:
  try:
    _, iters_s, salt_hex, dk_hex = stored.split("$")
    iters = int(iters_s)
    salt = bytes.fromhex(salt_hex)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iters)
    return hmac.compare_digest(dk.hex(), dk_hex)
  except Exception:
    return False

class User(Base):
  __tablename__ = "users"
  id = Column(Integer, primary_key=True, index=True)
  email = Column(String, unique=True, index=True, nullable=False)
  name = Column(String, nullable=True)
  password_hash = Column(String, nullable=False)
  created_at = Column(DateTime, default=datetime.utcnow)
  logs = relationship("DailyLog", back_populates="user", cascade="all, delete-orphan")
  habits = relationship("Habit", back_populates="user", cascade="all, delete-orphan")
  tasks = relationship("Task", back_populates="user", cascade="all, delete-orphan")
  xp = relationship("XpLedger", back_populates="user", cascade="all, delete-orphan")
class DailyLog(Base):
  __tablename__ = "daily_logs"
  id = Column(Integer, primary_key=True, index=True)
  user_id = Column(Integer, ForeignKey("users.id"), index=True)
  date = Column(Date, nullable=False)
  weight = Column(Float, nullable=True)
  workout_type = Column(String, nullable=True)
  note = Column(String, nullable=True)
  user = relationship("User", back_populates="logs")
class Habit(Base):
  __tablename__ = "habits"
  id = Column(Integer, primary_key=True, index=True)
  user_id = Column(Integer, ForeignKey("users.id"), index=True)
  name = Column(String, nullable=False)
  streak = Column(Integer, default=0)
  last_marked_date = Column(Date, nullable=True)
  user = relationship("User", back_populates="habits")
class Task(Base):
  __tablename__ = "tasks"
  id = Column(Integer, primary_key=True, index=True)
  user_id = Column(Integer, ForeignKey("users.id"), index=True)
  name = Column(String, nullable=False)
  completed_date = Column(Date, nullable=False)
  xp_awarded = Column(Integer, default=0)
  user = relationship("User", back_populates="tasks")
class XpLedger(Base):
  __tablename__ = "xp_ledger"
  id = Column(Integer, primary_key=True, index=True)
  user_id = Column(Integer, ForeignKey("users.id"), index=True)
  source = Column(String, nullable=False)
  amount = Column(Integer, default=0)
  created_at = Column(DateTime, default=datetime.utcnow)
  user = relationship("User", back_populates="xp")
class ResetToken(Base):
  __tablename__ = "reset_tokens"
  id = Column(Integer, primary_key=True, index=True)
  user_id = Column(Integer, ForeignKey("users.id"), index=True)
  token = Column(String, unique=True, index=True, nullable=False)
  expires_at = Column(DateTime, nullable=False)
  used = Column(Boolean, default=False)
  user = relationship("User")

Base.metadata.create_all(bind=engine)

def get_db():
  db = SessionLocal()
  try:
    yield db
  finally:
    db.close()

app = FastAPI()

class SignupIn(BaseModel):
  name: str
  email: str
  password: str
class LoginIn(BaseModel):
  email: str
  password: str
class ForgotIn(BaseModel):
  email: str
class ResetIn(BaseModel):
  token: str
  new_password: str
class TokenOut(BaseModel):
  access_token: str
  token_type: str = "bearer"
class ProfileOut(BaseModel):
  id: int
  email: str
  name: Optional[str]
  created_at: datetime
class LogIn(BaseModel):
  date: datetime
  weight: Optional[float] = None
  workout_type: Optional[str] = None
  note: Optional[str] = None
class LogOut(BaseModel):
  id: int
  date: datetime
  weight: Optional[float]
  workout_type: Optional[str]
  note: Optional[str]
class HabitMarkOut(BaseModel):
  name: str
  streak: int
  last_marked_date: Optional[datetime]
class TaskCheckIn(BaseModel):
  name: str
  xp: int = 10
class XpOut(BaseModel):
  total: int
class XpItemOut(BaseModel):
  source: str
  amount: int
  created_at: datetime
class ImportBody(BaseModel):
  daily_logs: Optional[List[Dict[str, Any]]] = None
  habits: Optional[List[Dict[str, Any]]] = None
  tasks: Optional[List[Dict[str, Any]]] = None
  xp_ledger: Optional[List[Dict[str, Any]]] = None

def get_current_user(req: Request, db: Session = Depends(get_db)) -> User:
  auth = req.headers.get("Authorization", "")
  if not auth.startswith("Bearer "):
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
  token = auth.split(" ", 1)[1]
  payload = jwt_verify(token)
  if not payload:
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
  user = db.query(User).filter(User.id == payload.get("sub")).first()
  if not user:
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
  return user
def is_valid_email(email: str) -> bool:
  try:
    if not isinstance(email, str):
      return False
    if "@" not in email:
      return False
    local, domain = email.split("@", 1)
    if not local or not domain or "." not in domain:
      return False
    if len(email) > 254:
      return False
    return True
  except Exception:
    return False

@app.post("/auth/signup", response_model=TokenOut)
def signup(body: SignupIn, db: Session = Depends(get_db)):
  if not is_valid_email(body.email):
    raise HTTPException(status_code=400, detail="Invalid email")
  existing = db.query(User).filter(User.email == body.email).first()
  if existing:
    raise HTTPException(status_code=400, detail="Email exists")
  u = User(email=body.email, name=body.name, password_hash=hash_password(body.password))
  db.add(u)
  db.commit()
  db.refresh(u)
  token = jwt_sign({"sub": u.id})
  return TokenOut(access_token=token)

@app.post("/auth/login", response_model=TokenOut)
def login(body: LoginIn, db: Session = Depends(get_db)):
  if not is_valid_email(body.email):
    raise HTTPException(status_code=401, detail="Invalid credentials")
  u = db.query(User).filter(User.email == body.email).first()
  if not u or not verify_password(body.password, u.password_hash):
    raise HTTPException(status_code=401, detail="Invalid credentials")
  token = jwt_sign({"sub": u.id})
  return TokenOut(access_token=token)

@app.get("/profile", response_model=ProfileOut)
def profile(user: User = Depends(get_current_user)):
  return ProfileOut(id=user.id, email=user.email, name=user.name, created_at=user.created_at)

@app.post("/auth/forgot")
def forgot(body: ForgotIn, db: Session = Depends(get_db)):
  if not is_valid_email(body.email):
    return {"ok": True}
  u = db.query(User).filter(User.email == body.email).first()
  if u:
    tok = b64url_encode(os.urandom(24))
    exp = datetime.utcnow() + timedelta(minutes=30)
    db.add(ResetToken(user_id=u.id, token=tok, expires_at=exp))
    db.commit()
    dev = os.getenv("FITPATH_DEV", "0") == "1"
    if dev:
      return {"ok": True, "dev_reset_token": tok}
  return {"ok": True}

@app.post("/auth/reset")
def reset(body: ResetIn, db: Session = Depends(get_db)):
  rt = db.query(ResetToken).filter(ResetToken.token == body.token).first()
  if not rt or rt.used or rt.expires_at < datetime.utcnow():
    raise HTTPException(status_code=400, detail="Invalid or expired token")
  u = db.query(User).filter(User.id == rt.user_id).first()
  if not u:
    raise HTTPException(status_code=400, detail="Invalid token")
  u.password_hash = hash_password(body.new_password)
  rt.used = True
  db.commit()
  return {"ok": True}

@app.get("/logs", response_model=List[LogOut])
def list_logs(user: User = Depends(get_current_user), db: Session = Depends(get_db), frm: Optional[str] = None, to: Optional[str] = None):
  q = db.query(DailyLog).filter(DailyLog.user_id == user.id)
  if frm:
    q = q.filter(DailyLog.date >= datetime.fromisoformat(frm).date())
  if to:
    q = q.filter(DailyLog.date <= datetime.fromisoformat(to).date())
  rows = q.order_by(DailyLog.date.desc()).all()
  return [LogOut(id=r.id, date=datetime.combine(r.date, datetime.min.time()), weight=r.weight, workout_type=r.workout_type, note=r.note) for r in rows]

@app.post("/logs", response_model=LogOut)
def create_log(body: LogIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  r = DailyLog(user_id=user.id, date=body.date.date(), weight=body.weight, workout_type=body.workout_type, note=body.note)
  db.add(r)
  db.add(XpLedger(user_id=user.id, source="Daily Log", amount=15))
  db.commit()
  db.refresh(r)
  return LogOut(id=r.id, date=datetime.combine(r.date, datetime.min.time()), weight=r.weight, workout_type=r.workout_type, note=r.note)

@app.patch("/logs/{log_id}", response_model=LogOut)
def update_log(log_id: int, body: LogIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  r = db.query(DailyLog).filter(DailyLog.id == log_id, DailyLog.user_id == user.id).first()
  if not r:
    raise HTTPException(status_code=404)
  r.date = body.date.date()
  r.weight = body.weight
  r.workout_type = body.workout_type
  r.note = body.note
  db.commit()
  db.refresh(r)
  return LogOut(id=r.id, date=datetime.combine(r.date, datetime.min.time()), weight=r.weight, workout_type=r.workout_type, note=r.note)

@app.delete("/logs/{log_id}")
def delete_log(log_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  r = db.query(DailyLog).filter(DailyLog.id == log_id, DailyLog.user_id == user.id).first()
  if not r:
    raise HTTPException(status_code=404)
  db.delete(r)
  db.commit()
  return {"ok": True}

@app.get("/habits")
def get_habits(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  rows = db.query(Habit).filter(Habit.user_id == user.id).order_by(Habit.name.asc()).all()
  return [{"name": r.name, "streak": r.streak, "last_marked_date": r.last_marked_date} for r in rows]

@app.post("/habits/{name}/mark", response_model=HabitMarkOut)
def mark_habit(name: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  today = datetime.utcnow().date()
  r = db.query(Habit).filter(Habit.user_id == user.id, Habit.name == name).first()
  if not r:
    r = Habit(user_id=user.id, name=name, streak=0)
    db.add(r)
    db.flush()
  if r.last_marked_date == today:
    return HabitMarkOut(name=r.name, streak=r.streak, last_marked_date=r.last_marked_date)
  y = today - timedelta(days=1)
  r.streak = r.streak + 1 if r.last_marked_date == y else 1
  r.last_marked_date = today
  db.add(XpLedger(user_id=user.id, source="Habit", amount=5))
  db.commit()
  db.refresh(r)
  return HabitMarkOut(name=r.name, streak=r.streak, last_marked_date=r.last_marked_date)

@app.get("/tasks")
def get_tasks(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  rows = db.query(Task).filter(Task.user_id == user.id).order_by(Task.completed_date.desc()).limit(50).all()
  return [{"name": r.name, "completed_date": r.completed_date, "xp_awarded": r.xp_awarded} for r in rows]

@app.post("/tasks/check")
def check_task(body: TaskCheckIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  today = datetime.utcnow().date()
  r = Task(user_id=user.id, name=body.name, completed_date=today, xp_awarded=body.xp)
  db.add(r)
  db.add(XpLedger(user_id=user.id, source="Task", amount=body.xp))
  db.commit()
  return {"ok": True}

@app.get("/xp", response_model=XpOut)
def get_xp(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  s = db.query(func.coalesce(func.sum(XpLedger.amount), 0)).filter(XpLedger.user_id == user.id).scalar() or 0
  return XpOut(total=int(s))

@app.get("/xp/ledger", response_model=List[XpItemOut])
def xp_ledger(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  rows = db.query(XpLedger).filter(XpLedger.user_id == user.id).order_by(XpLedger.created_at.desc()).limit(50).all()
  return [XpItemOut(source=r.source, amount=r.amount, created_at=r.created_at) for r in rows]

@app.get("/export")
def export_all(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  data = {}
  data["daily_logs"] = [{"date": r.date.isoformat(), "weight": r.weight, "workout_type": r.workout_type, "note": r.note} for r in db.query(DailyLog).filter(DailyLog.user_id == user.id).all()]
  data["habits"] = [{"name": r.name, "streak": r.streak, "last_marked_date": r.last_marked_date.isoformat() if r.last_marked_date else None} for r in db.query(Habit).filter(Habit.user_id == user.id).all()]
  data["tasks"] = [{"name": r.name, "completed_date": r.completed_date.isoformat(), "xp_awarded": r.xp_awarded} for r in db.query(Task).filter(Task.user_id == user.id).all()]
  data["xp_ledger"] = [{"source": r.source, "amount": r.amount, "created_at": r.created_at.isoformat()} for r in db.query(XpLedger).filter(XpLedger.user_id == user.id).all()]
  return data

@app.post("/import")
def import_all(body: ImportBody, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  if body.daily_logs:
    for r in body.daily_logs:
      db.add(DailyLog(user_id=user.id, date=datetime.fromisoformat(r["date"]).date(), weight=r.get("weight"), workout_type=r.get("workout_type"), note=r.get("note")))
  if body.habits:
    for r in body.habits:
      d = datetime.fromisoformat(r["last_marked_date"]).date() if r.get("last_marked_date") else None
      ex = db.query(Habit).filter(Habit.user_id == user.id, Habit.name == r["name"]).first()
      if ex:
        ex.streak = r.get("streak", ex.streak)
        ex.last_marked_date = d
      else:
        db.add(Habit(user_id=user.id, name=r["name"], streak=r.get("streak", 0), last_marked_date=d))
  if body.tasks:
    for r in body.tasks:
      db.add(Task(user_id=user.id, name=r["name"], completed_date=datetime.fromisoformat(r["completed_date"]).date(), xp_awarded=r.get("xp_awarded", 0)))
  if body.xp_ledger:
    for r in body.xp_ledger:
      db.add(XpLedger(user_id=user.id, source=r["source"], amount=r.get("amount", 0), created_at=datetime.fromisoformat(r["created_at"])))
  db.commit()
  return {"ok": True}
