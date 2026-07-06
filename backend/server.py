from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import hashlib
import secrets
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone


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


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
