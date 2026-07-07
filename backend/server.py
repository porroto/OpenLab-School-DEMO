from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import hashlib
import secrets
import httpx
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="OpenLab S.A.T. API")
api_router = APIRouter(prefix="/api")


# ==================== Models ====================

class Student(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    grade: str
    avatar_seed: str
    wallet_address: str  # visual only "0x...abcd"
    class_name: str
    share_consent: bool = False  # family opt-in for public badge pages


class BadgeTemplate(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str  # STEM, Digital Literacy, Community, Onboarding
    description: str
    level: str  # Beginner / Intermediate / Advanced
    icon: str  # lucide icon key
    color: str  # hex


class Evidence(BaseModel):
    label: str
    detail: str
    kind: str  # 'project' | 'quiz' | 'reflection' | 'file'


REQUEST_TYPES = [
    "Explore a new strength",
    "Reinforce an area",
    "Understand my child's progress",
    "Request an enrichment challenge",
    "Support learning at home",
    "Ask about a specific badge",
    "Schedule a conversation",
]

RESPONSE_TYPES = [
    "Recommend next badge",
    "Recommend home activity",
    "Recommend classroom support",
    "Suggest enrichment pathway",
    "Suggest reinforcement pathway",
    "Schedule meeting",
    "Add private teacher note",
]


class FamilyRequestCreate(BaseModel):
    student_id: str
    request_type: str
    area: Optional[str] = ""
    note: Optional[str] = ""


class FamilyRequestRespond(BaseModel):
    response_type: str
    response_note: Optional[str] = ""
    teacher_name: Optional[str] = "Ms. Chen"


class FamilyRequest(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    student_name: str = ""
    request_type: str
    area: str = ""
    note: str = ""
    status: str = "pending"  # pending | responded
    response_type: Optional[str] = None
    response_note: Optional[str] = None
    teacher_name: Optional[str] = None
    created_at: str = ""
    responded_at: Optional[str] = None


class IssueBadgeRequest(BaseModel):
    student_id: str
    template_id: str
    teacher_name: str
    note: Optional[str] = ""


class IssuedBadge(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    template_id: str
    template_name: str
    category: str
    level: str
    icon: str
    color: str
    teacher_name: str
    note: str = ""
    tx_hash: str  # visual only 0x...
    ipfs_cid: str  # visual only Qm...
    issued_at: str  # ISO
    verified: bool = True


# ==================== Seed Data ====================

SEED_STUDENTS = [
    {"name": "Maya Rivera", "grade": "Grade 8", "class_name": "Ms. Chen · STEM Lab", "avatar_seed": "maya", "wallet_address": "0x7a3f...9b2c"},
    {"name": "Jordan Patel", "grade": "Grade 8", "class_name": "Ms. Chen · STEM Lab", "avatar_seed": "jordan", "wallet_address": "0x1c88...4de1"},
    {"name": "Amelia Ortiz", "grade": "Grade 7", "class_name": "Ms. Chen · STEM Lab", "avatar_seed": "amelia", "wallet_address": "0x9e12...7fa0"},
    {"name": "Liam Nguyen", "grade": "Grade 8", "class_name": "Ms. Chen · STEM Lab", "avatar_seed": "liam", "wallet_address": "0x44bb...2c31"},
    {"name": "Sofia Alvarez", "grade": "Grade 7", "class_name": "Ms. Chen · STEM Lab", "avatar_seed": "sofia", "wallet_address": "0xa011...88fe"},
]

SEED_TEMPLATES = [
    {"name": "OpenLab Portfolio", "category": "Onboarding", "description": "Awarded for creating a student learning portfolio in OpenLab.", "level": "Beginner", "icon": "FolderHeart", "color": "#2563EB"},
    {"name": "STEM Project Builder", "category": "STEM", "description": "Completed and presented an end-to-end STEM project with documented evidence.", "level": "Intermediate", "icon": "Beaker", "color": "#0A192F"},
    {"name": "Digital Literacy Champion", "category": "Digital Literacy", "description": "Demonstrated safe, ethical, and effective use of digital tools.", "level": "Intermediate", "icon": "ShieldCheck", "color": "#10B981"},
    {"name": "Peer Collaboration", "category": "Community", "description": "Recognized for outstanding collaboration and peer support.", "level": "Beginner", "icon": "Users", "color": "#F59E0B"},
    {"name": "Research Scholar", "category": "STEM", "description": "Produced original research with sources, methodology, and reflection.", "level": "Advanced", "icon": "GraduationCap", "color": "#E11D48"},
    {"name": "Creative Coder", "category": "Digital Literacy", "description": "Wrote and shared original working code that solves a real problem.", "level": "Intermediate", "icon": "Code2", "color": "#38BDF8"},
]

SEED_EVIDENCE = {
    # keyed by (student_name, template_name) -> list of evidence
    "default": [
        {"label": "Project Submission", "detail": "Uploaded final PDF report on renewable energy prototype.", "kind": "project"},
        {"label": "Reflection", "detail": "\"I learned how solar panels convert light into electricity and iterated three times on my circuit.\"", "kind": "reflection"},
        {"label": "Quiz", "detail": "Scored 92% on the associated concept check.", "kind": "quiz"},
    ]
}


def _fake_hash(prefix: str = "0x") -> str:
    h = hashlib.sha256(secrets.token_bytes(16)).hexdigest()
    return f"{prefix}{h[:6]}...{h[-4:]}"


def _fake_cid() -> str:
    h = hashlib.sha256(secrets.token_bytes(16)).hexdigest()
    return f"Qm{h[:38]}"


@app.on_event("startup")
async def seed_data():
    # Students
    if await db.students.count_documents({}) == 0:
        docs = [Student(**s).model_dump() for s in SEED_STUDENTS]
        await db.students.insert_many(docs)
    # Templates
    if await db.badge_templates.count_documents({}) == 0:
        docs = [BadgeTemplate(**t).model_dump() for t in SEED_TEMPLATES]
        await db.badge_templates.insert_many(docs)
    # Role map: pre-seed demo emails so first Google login auto-lands in right role
    demo_roles = {
        "teacher.demo@openlab.test": "teacher",
        "admin.demo@openlab.test": "admin",
        "family.demo@openlab.test": "family",
        "student.demo@openlab.test": "student",
    }
    for email, role in demo_roles.items():
        await db.role_map.update_one(
            {"email": email}, {"$setOnInsert": {"email": email, "role": role}}, upsert=True
        )
    # Portfolio language migration: rename any legacy "Digital Wallet Setup" template
    await db.badge_templates.update_many(
        {"name": "Digital Wallet Setup"},
        {"$set": {
            "name": "OpenLab Portfolio",
            "description": "Awarded for creating a student learning portfolio in OpenLab.",
            "icon": "FolderHeart",
        }},
    )
    await db.issued_badges.update_many(
        {"template_name": "Digital Wallet Setup"},
        {"$set": {"template_name": "OpenLab Portfolio", "icon": "FolderHeart"}},
    )
    # Ensure every student has a share_consent flag (default False for privacy)
    await db.students.update_many(
        {"share_consent": {"$exists": False}},
        {"$set": {"share_consent": False}},
    )


# ==================== Routes ====================

@api_router.get("/")
async def root():
    return {"service": "OpenLab S.A.T.", "status": "ok"}


@api_router.get("/students", response_model=List[Student])
async def list_students():
    docs = await db.students.find({}, {"_id": 0}).to_list(1000)
    return docs


@api_router.get("/students/{student_id}", response_model=Student)
async def get_student(student_id: str):
    doc = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Student not found")
    return doc


@api_router.get("/badge-templates", response_model=List[BadgeTemplate])
async def list_templates():
    docs = await db.badge_templates.find({}, {"_id": 0}).to_list(1000)
    return docs


@api_router.get("/evidence/{student_id}/{template_id}", response_model=List[Evidence])
async def get_evidence(student_id: str, template_id: str):
    # Deterministic mock evidence for demo
    return SEED_EVIDENCE["default"]


@api_router.get("/badges", response_model=List[IssuedBadge])
async def list_badges(student_id: Optional[str] = None):
    q = {"student_id": student_id} if student_id else {}
    docs = await db.issued_badges.find(q, {"_id": 0}).sort("issued_at", -1).to_list(1000)
    return docs


@api_router.post("/badges/issue", response_model=IssuedBadge)
async def issue_badge(payload: IssueBadgeRequest):
    student = await db.students.find_one({"id": payload.student_id}, {"_id": 0})
    template = await db.badge_templates.find_one({"id": payload.template_id}, {"_id": 0})
    if not student or not template:
        raise HTTPException(status_code=404, detail="Student or template not found")

    badge = IssuedBadge(
        student_id=payload.student_id,
        template_id=payload.template_id,
        template_name=template["name"],
        category=template["category"],
        level=template["level"],
        icon=template["icon"],
        color=template["color"],
        teacher_name=payload.teacher_name or "Ms. Chen",
        note=payload.note or "",
        tx_hash=_fake_hash(),
        ipfs_cid=_fake_cid(),
        issued_at=datetime.now(timezone.utc).isoformat(),
        verified=True,
    )
    await db.issued_badges.insert_one(badge.model_dump())
    return badge


@api_router.get("/admin/stats")
async def admin_stats():
    """Aggregate impact metrics for the school-leader dashboard."""
    total_students = await db.students.count_documents({})
    total_templates = await db.badge_templates.count_documents({})
    all_badges = await db.issued_badges.find({}, {"_id": 0}).to_list(5000)
    total_badges = len(all_badges)
    verified_badges = sum(1 for b in all_badges if b.get("verified"))

    # Category & level breakdowns
    by_category, by_level, by_teacher = {}, {}, {}
    for b in all_badges:
        by_category[b["category"]] = by_category.get(b["category"], 0) + 1
        by_level[b["level"]] = by_level.get(b["level"], 0) + 1
        by_teacher[b["teacher_name"]] = by_teacher.get(b["teacher_name"], 0) + 1

    # Students with at least one badge
    active_student_ids = {b["student_id"] for b in all_badges}
    students_with_portfolios = len(active_student_ids)
    adoption_rate = (
        round(100 * students_with_portfolios / total_students) if total_students else 0
    )

    # Recent activity (last 10)
    recent = sorted(all_badges, key=lambda x: x.get("issued_at", ""), reverse=True)[:10]
    student_docs = await db.students.find({}, {"_id": 0}).to_list(1000)
    name_map = {s["id"]: s["name"] for s in student_docs}
    recent_activity = [
        {
            "id": b["id"],
            "student_name": name_map.get(b["student_id"], "Unknown student"),
            "template_name": b["template_name"],
            "category": b["category"],
            "level": b["level"],
            "color": b["color"],
            "icon": b["icon"],
            "teacher_name": b["teacher_name"],
            "tx_hash": b["tx_hash"],
            "issued_at": b["issued_at"],
            "verified": b.get("verified", True),
        }
        for b in recent
    ]

    return {
        "total_students": total_students,
        "total_templates": total_templates,
        "total_badges": total_badges,
        "verified_badges": verified_badges,
        "students_with_portfolios": students_with_portfolios,
        "adoption_rate": adoption_rate,
        "active_teachers": len(by_teacher),
        "by_category": [{"label": k, "count": v} for k, v in sorted(by_category.items(), key=lambda x: -x[1])],
        "by_level": [{"label": k, "count": v} for k, v in sorted(by_level.items(), key=lambda x: -x[1])],
        "teacher_adoption": [{"teacher": k, "count": v} for k, v in sorted(by_teacher.items(), key=lambda x: -x[1])],
        "recent_activity": recent_activity,
    }


# -------------------- Family View --------------------

def _growth_highlights(badges):
    if not badges:
        return {
            "summary": "Just beginning their OpenLab learning journey.",
            "strengths": [],
            "suggested_next": "Ask your child to log in and set up their OpenLab Portfolio.",
        }
    by_cat = {}
    for b in badges:
        by_cat[b["category"]] = by_cat.get(b["category"], 0) + 1
    strengths = [c for c, _ in sorted(by_cat.items(), key=lambda x: -x[1])[:3]]
    cat_copy = {
        "STEM": "STEM exploration",
        "Digital Literacy": "digital literacy",
        "Community": "collaboration and teamwork",
        "Onboarding": "getting started with OpenLab",
    }
    friendly = [cat_copy.get(s, s.lower()) for s in strengths]
    if len(friendly) == 1:
        summary = f"Showing growth in {friendly[0]}."
    elif len(friendly) == 2:
        summary = f"Showing growth in {friendly[0]} and {friendly[1]}."
    else:
        summary = f"Showing growth in {friendly[0]}, {friendly[1]}, and {friendly[2]}."

    # Suggest next: a category the student hasn't explored much
    priority = ["STEM", "Digital Literacy", "Community"]
    next_cat = next((p for p in priority if p not in strengths), None)
    if next_cat == "STEM":
        nxt = "Try a beginner STEM Explorer challenge focused on observation and reflection."
    elif next_cat == "Digital Literacy":
        nxt = "Try a Digital Literacy challenge on safe, ethical use of tools online."
    elif next_cat == "Community":
        nxt = "Try a peer collaboration project — pair with a classmate to build something together."
    else:
        nxt = "Keep exploring! Ask the teacher what's next in the portfolio."
    return {"summary": summary, "strengths": strengths, "suggested_next": nxt}


@api_router.get("/family/overview/{student_id}")
async def family_overview(student_id: str):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    badges = await db.issued_badges.find({"student_id": student_id}, {"_id": 0}).sort("issued_at", -1).to_list(1000)
    highlights = _growth_highlights(badges)
    return {
        "student": student,
        "recent_badges": badges[:3],
        "total_badges": len(badges),
        "growth": highlights,
        "request_types": REQUEST_TYPES,
    }


@api_router.post("/family/requests", response_model=FamilyRequest)
async def create_family_request(payload: FamilyRequestCreate):
    student = await db.students.find_one({"id": payload.student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    req = FamilyRequest(
        student_id=payload.student_id,
        student_name=student["name"],
        request_type=payload.request_type,
        area=payload.area or "",
        note=payload.note or "",
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    await db.family_requests.insert_one(req.model_dump())
    return req


@api_router.get("/family/requests", response_model=List[FamilyRequest])
async def list_family_requests(student_id: Optional[str] = None, status: Optional[str] = None):
    q = {}
    if student_id:
        q["student_id"] = student_id
    if status:
        q["status"] = status
    docs = await db.family_requests.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return docs


@api_router.post("/family/requests/{req_id}/respond", response_model=FamilyRequest)
async def respond_to_family_request(req_id: str, payload: FamilyRequestRespond):
    doc = await db.family_requests.find_one({"id": req_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Request not found")
    update = {
        "status": "responded",
        "response_type": payload.response_type,
        "response_note": payload.response_note or "",
        "teacher_name": payload.teacher_name or "Ms. Chen",
        "responded_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.family_requests.update_one({"id": req_id}, {"$set": update})
    doc.update(update)
    return doc


@api_router.get("/family/response-types")
async def get_response_types():
    return {"request_types": REQUEST_TYPES, "response_types": RESPONSE_TYPES}


class AIDraftRequest(BaseModel):
    response_type: str


class ConsentUpdate(BaseModel):
    share_consent: bool


@api_router.patch("/students/{student_id}/consent")
async def update_consent(student_id: str, payload: ConsentUpdate):
    res = await db.students.update_one(
        {"id": student_id}, {"$set": {"share_consent": payload.share_consent}}
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    doc = await db.students.find_one({"id": student_id}, {"_id": 0})
    return doc


@api_router.get("/public/badges/{badge_id}")
async def public_badge(badge_id: str):
    """Publicly viewable badge page (privacy-gated).
    Returns a redacted view if the student has not opted-in to sharing.
    """
    badge = await db.issued_badges.find_one({"id": badge_id}, {"_id": 0})
    if not badge:
        raise HTTPException(status_code=404, detail="Badge not found")
    student = await db.students.find_one({"id": badge["student_id"]}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if not student.get("share_consent", False):
        return {"private": True, "reason": "The family has not enabled public sharing for this portfolio."}
    first_name = student["name"].split(" ")[0]
    return {
        "private": False,
        "badge": {
            "id": badge["id"],
            "template_name": badge["template_name"],
            "category": badge["category"],
            "level": badge["level"],
            "icon": badge["icon"],
            "color": badge["color"],
            "teacher_name": badge["teacher_name"],
            "note": badge.get("note", ""),
            "issued_at": badge["issued_at"],
            "tx_hash": badge["tx_hash"],
            "ipfs_cid": badge["ipfs_cid"],
            "verified": badge.get("verified", True),
        },
        "student_first_name": first_name,
        "student_grade": student["grade"],
        "issuer": "OpenLab S.A.T.",
    }


@api_router.post("/family/requests/{req_id}/ai-draft")
async def ai_draft_response(req_id: str, payload: AIDraftRequest):
    """Generate a warm, teacher-tone draft response using Claude Sonnet 4.5.
    The teacher always reviews and approves before publishing.
    """
    doc = await db.family_requests.find_one({"id": req_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Request not found")
    badges = await db.issued_badges.find(
        {"student_id": doc["student_id"]}, {"_id": 0}
    ).sort("issued_at", -1).to_list(10)
    badge_summary = ", ".join(
        f"{b['template_name']} ({b['category']})" for b in badges[:5]
    ) or "no badges yet"

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="LLM key not configured")

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM library unavailable: {e}")

    system = (
        "You are OpenLab's warm, growth-oriented teacher assistant. "
        "Draft a short 2-3 sentence response from Ms. Chen to the family. "
        "Use growth language (not deficit language). Be specific to the student. "
        "Never promise grades, rankings, or high-stakes recommendations. "
        "The teacher will approve or edit your draft before sending."
    )
    user_text = (
        f"Student: {doc['student_name']}\n"
        f"Badges earned so far: {badge_summary}\n"
        f"Family request type: {doc['request_type']}\n"
        f"Family note: {doc.get('note') or '(no note)'}\n"
        f"Teacher's chosen response type: {payload.response_type}\n\n"
        "Draft the response now."
    )
    try:
        chat = LlmChat(
            api_key=api_key,
            session_id=f"family-draft-{req_id}",
            system_message=system,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        draft = await chat.send_message(UserMessage(text=user_text))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"AI draft failed: {e}")
    draft_text = str(draft).strip()
    # Audit log: schools can prove that AI suggested, teacher approved.
    await db.ai_drafts.insert_one({
        "id": str(uuid.uuid4()),
        "request_id": req_id,
        "student_id": doc["student_id"],
        "student_name": doc.get("student_name", ""),
        "response_type": payload.response_type,
        "prompt": user_text,
        "draft": draft_text,
        "model": "anthropic/claude-sonnet-4-5-20250929",
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"draft_note": draft_text}


@api_router.get("/admin/audit")
async def admin_audit():
    """Compliance audit log for schools: family requests + AI drafts."""
    drafts = await db.ai_drafts.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    requests_ = await db.family_requests.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {
        "ai_drafts": drafts,
        "family_requests": requests_,
        "ai_draft_count": len(drafts),
        "family_request_count": len(requests_),
    }


# -------------------- Emergent Google Auth --------------------

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    role: str = "student"


async def _resolve_role(email: str) -> str:
    doc = await db.role_map.find_one({"email": email.lower()}, {"_id": 0})
    return doc["role"] if doc else "student"


async def current_user(request: Request) -> User:
    """Reads session_token from cookie first, then Authorization header."""
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            token = auth.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    exp = session["expires_at"]
    if isinstance(exp, str):
        exp = datetime.fromisoformat(exp)
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user)


class SessionExchange(BaseModel):
    session_id: str


@api_router.post("/auth/session")
async def auth_session(payload: SessionExchange, response: Response):
    """Exchange the URL-fragment session_id for a persistent session_token cookie."""
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": payload.session_id},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Session exchange failed")
    data = r.json()
    email = (data.get("email") or "").lower()
    if not email:
        raise HTTPException(status_code=400, detail="No email from provider")
    session_token = data["session_token"]
    picture = data.get("picture", "")
    name = data.get("name", email.split("@")[0])

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        role = await _resolve_role(email)
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "role": role,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc),
    })
    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=7 * 24 * 60 * 60,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
    )
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"user": User(**user).model_dump()}


@api_router.get("/auth/me", response_model=User)
async def auth_me(user: User = Depends(current_user)):
    return user


@api_router.post("/auth/logout")
async def auth_logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            token = auth.split(" ", 1)[1].strip()
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"ok": True}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
