from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from enum import Enum
import cloudinary
import cloudinary.uploader
from daily_tasks_routes import init_routes as init_daily_tasks_routes
from weekly_plan_system import init_routes as init_weekly_plan_routes

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_DAYS = 7

# Cloudinary Setup (for image uploads)
cloudinary.config(
    cloud_name=os.environ.get('CLOUDINARY_CLOUD_NAME', 'demo'),
    api_key=os.environ.get('CLOUDINARY_API_KEY', 'demo'),
    api_secret=os.environ.get('CLOUDINARY_API_SECRET', 'demo')
)

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ ENUMS ============
class UserRole(str, Enum):
    admin = "admin"
    manager = "manager"
    finance = "finance"
    viewer = "viewer"

class SiteType(str, Enum):
    main = "main"
    training = "training"

class SiteStatus(str, Enum):
    active = "active"
    maintenance = "maintenance"
    closed = "closed"

class Region(str, Enum):
    north = "north"
    east = "east"
    west = "west"
    south = "south"

class MaterialCategory(str, Enum):
    fertilizer = "fertilizer"
    chemical = "chemical"
    paint = "paint"
    consumable = "consumable"
    tool = "tool"

class TransactionType(str, Enum):
    opening = "opening"
    purchase = "purchase"
    usage = "usage"
    waste = "waste"
    adjustment = "adjustment"

class TaskStatus(str, Enum):
    pending = "pending"
    done = "done"
    issue = "issue"

class MaintenanceStatus(str, Enum):
    ok = "ok"
    due = "due"
    critical = "critical"

class JobStatus(str, Enum):
    scheduled = "scheduled"
    in_progress = "in_progress"
    done = "done"
    cancelled = "cancelled"

class POStatus(str, Enum):
    draft = "draft"
    sent = "sent"
    delivered = "delivered"
    paid = "paid"
    closed = "closed"

class AlertType(str, Enum):
    low_stock = "low_stock"
    maintenance_due = "maintenance_due"
    task_overdue = "task_overdue"

class AlertSeverity(str, Enum):
    info = "info"
    warning = "warning"
    critical = "critical"

class AlertStatus(str, Enum):
    open = "open"
    acked = "acked"
    closed = "closed"

# ============ MODELS ============
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    full_name: str
    role: UserRole
    phone_e164: str
    email: Optional[str] = None
    manager_sites: List[str] = Field(default_factory=list)
    status: str = "active"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    full_name: str
    role: UserRole
    phone_e164: str
    email: Optional[str] = None
    manager_sites: List[str] = Field(default_factory=list)

class LoginRequest(BaseModel):
    phone_e164: str
    otp: str

class Site(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: SiteType
    region: Region
    address: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    manager_id: Optional[str] = None
    photo_url: Optional[str] = None
    status: SiteStatus = SiteStatus.active
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SiteCreate(BaseModel):
    name: str
    type: SiteType
    region: Region
    address: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    manager_id: Optional[str] = None
    photo_url: Optional[str] = None

class Material(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: MaterialCategory
    unit: str
    reorder_level: float
    rate_per_unit: float
    vendor_ids: List[str] = Field(default_factory=list)
    image_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MaterialCreate(BaseModel):
    name: str
    category: MaterialCategory
    unit: str
    reorder_level: float
    rate_per_unit: float
    vendor_ids: List[str] = Field(default_factory=list)

class StockTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    site_id: str
    item_id: str
    type: TransactionType
    qty: float
    unit_cost: float
    date: datetime
    note: Optional[str] = None
    source_doc_url: Optional[str] = None
    recorded_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StockTransactionCreate(BaseModel):
    site_id: str
    item_id: str
    type: TransactionType
    qty: float
    unit_cost: float
    date: datetime
    note: Optional[str] = None

class FertilizerPlan(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    site_id: str
    month: str  # YYYY-MM format
    item_id: str
    planned_qty: float
    planned_dates: List[str] = Field(default_factory=list)
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FertilizerPlanCreate(BaseModel):
    site_id: str
    month: str
    item_id: str
    planned_qty: float
    planned_dates: List[str] = Field(default_factory=list)
    notes: Optional[str] = None

class WeeklyPlanTemplate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    grid: List[Dict[str, Any]]  # [{day, slot, activity_key}]
    activity_catalog: List[str] = Field(default_factory=list)
    is_default: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WeeklyPlanTemplateCreate(BaseModel):
    name: str
    grid: List[Dict[str, Any]]
    activity_catalog: List[str]
    is_default: bool = False

class WeeklyTaskLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    site_id: str
    week_start: str  # date string
    day: str
    slot: str
    activity_key: str
    status: TaskStatus = TaskStatus.pending
    photo_url: Optional[str] = None
    remarks: Optional[str] = None
    recorded_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WeeklyTaskLogCreate(BaseModel):
    site_id: str
    week_start: str
    day: str
    slot: str
    activity_key: str
    status: TaskStatus = TaskStatus.pending
    photo_url: Optional[str] = None
    remarks: Optional[str] = None

class MaintenanceAsset(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    site_id: str
    asset_type: str
    make_model: str
    serial_no: str
    hours_meter: Optional[float] = None
    last_service_date: Optional[str] = None
    next_due_date: Optional[str] = None
    service_interval_days: int = 30
    status: MaintenanceStatus = MaintenanceStatus.ok
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MaintenanceAssetCreate(BaseModel):
    site_id: str
    asset_type: str
    make_model: str
    serial_no: str
    hours_meter: Optional[float] = None
    last_service_date: Optional[str] = None
    service_interval_days: int = 30

class MaintenanceJob(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    site_id: str
    asset_id: Optional[str] = None
    job_type: str
    scheduled_date: str
    completed_date: Optional[str] = None
    parts_used: List[Dict[str, Any]] = Field(default_factory=list)  # [{item_id, qty}]
    labor_hours: float = 0
    cost_parts: float = 0
    cost_labour: float = 0
    status: JobStatus = JobStatus.scheduled
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MaintenanceJobCreate(BaseModel):
    site_id: str
    asset_id: Optional[str] = None
    job_type: str
    scheduled_date: str
    parts_used: List[Dict[str, Any]] = Field(default_factory=list)
    labor_hours: float = 0
    cost_parts: float = 0
    cost_labour: float = 0
    notes: Optional[str] = None

class Vendor(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    contact_name: str
    phone: str
    email: Optional[str] = None
    address: str
    items_supplied: List[str] = Field(default_factory=list)
    payment_terms: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VendorCreate(BaseModel):
    name: str
    contact_name: str
    phone: str
    email: Optional[str] = None
    address: str
    items_supplied: List[str] = Field(default_factory=list)
    payment_terms: Optional[str] = None

class PurchaseOrder(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    site_id: str
    vendor_id: str
    status: POStatus = POStatus.draft
    items: List[Dict[str, Any]] = Field(default_factory=list)  # [{item_id, description, qty, rate, amount}]
    subtotal: float = 0
    tax_percent: float = 0
    tax_amount: float = 0
    total_amount: float = 0
    expected_delivery: Optional[str] = None
    invoice_url: Optional[str] = None
    requested_by: Optional[str] = None
    approved_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PurchaseOrderCreate(BaseModel):
    site_id: str
    vendor_id: str
    items: List[Dict[str, Any]]
    tax_percent: float = 0
    expected_delivery: Optional[str] = None

class Alert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    site_id: Optional[str] = None
    type: AlertType
    severity: AlertSeverity
    message: str
    status: AlertStatus = AlertStatus.open
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    resolved_at: Optional[datetime] = None
    assignee_id: Optional[str] = None

class AlertCreate(BaseModel):
    site_id: Optional[str] = None
    type: AlertType
    severity: AlertSeverity
    message: str

# ============ AUTH HELPER ============
def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except:
        return None

# ============ ROUTES ============
@api_router.get("/")
async def root():
    return {"message": "Smart Grounds OS API", "version": "1.0"}

# AUTH
@api_router.post("/auth/send-otp")
async def send_otp(request: dict):
    """Mock OTP - In production, use Firebase or Twilio"""
    phone = request.get("phone_e164")
    # Mock: return success (in production, send actual OTP)
    return {"success": True, "message": "OTP sent", "mock_otp": "123456"}

@api_router.post("/auth/verify-otp")
async def verify_otp(request: LoginRequest):
    # Mock validation (in production, verify actual OTP)
    if request.otp != "123456":
        raise HTTPException(status_code=401, detail="Invalid OTP")
    
    # Find or create user
    user = await db.users.find_one({"phone_e164": request.phone_e164}, {"_id": 0})
    if not user:
        # Auto-create viewer account
        new_user = User(
            full_name="User " + request.phone_e164[-4:],
            role=UserRole.viewer,
            phone_e164=request.phone_e164
        )
        user_dict = new_user.model_dump()
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        await db.users.insert_one(user_dict)
        user = user_dict
    
    # Generate JWT
    token_data = {
        "user_id": user["id"],
        "role": user["role"],
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)
    }
    token = jwt.encode(token_data, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    return {"token": token, "user": user}

# USERS
@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate):
    user = User(**user_data.model_dump())
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    return user

@api_router.get("/users", response_model=List[User])
async def get_users():
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    return user

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user_data: dict):
    await db.users.update_one({"id": user_id}, {"$set": user_data})
    return await get_user(user_id)

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str):
    await db.users.delete_one({"id": user_id})
    return {"message": "User deleted"}

# SITES
@api_router.post("/sites", response_model=Site)
async def create_site(site_data: SiteCreate):
    site = Site(**site_data.model_dump())
    doc = site.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.sites.insert_one(doc)
    return site

@api_router.get("/sites", response_model=List[Site])
async def get_sites():
    sites = await db.sites.find({}, {"_id": 0}).to_list(1000)
    for site in sites:
        if isinstance(site.get('created_at'), str):
            site['created_at'] = datetime.fromisoformat(site['created_at'])
    return sites

@api_router.get("/sites/{site_id}", response_model=Site)
async def get_site(site_id: str):
    site = await db.sites.find_one({"id": site_id}, {"_id": 0})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    if isinstance(site.get('created_at'), str):
        site['created_at'] = datetime.fromisoformat(site['created_at'])
    return site

@api_router.put("/sites/{site_id}", response_model=Site)
async def update_site(site_id: str, site_data: dict):
    await db.sites.update_one({"id": site_id}, {"$set": site_data})
    return await get_site(site_id)

@api_router.delete("/sites/{site_id}")
async def delete_site(site_id: str):
    await db.sites.delete_one({"id": site_id})
    return {"message": "Site deleted"}

# MATERIALS
@api_router.post("/materials", response_model=Material)
async def create_material(material_data: MaterialCreate):
    material = Material(**material_data.model_dump())
    doc = material.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.materials.insert_one(doc)
    return material

@api_router.get("/materials", response_model=List[Material])
async def get_materials():
    materials = await db.materials.find({}, {"_id": 0}).to_list(1000)
    for material in materials:
        if isinstance(material.get('created_at'), str):
            material['created_at'] = datetime.fromisoformat(material['created_at'])
    return materials

@api_router.get("/materials/{material_id}", response_model=Material)
async def get_material(material_id: str):
    material = await db.materials.find_one({"id": material_id}, {"_id": 0})
    if not material:
        raise HTTPException(status_code=404, detail="Material not found")
    if isinstance(material.get('created_at'), str):
        material['created_at'] = datetime.fromisoformat(material['created_at'])
    return material

@api_router.put("/materials/{material_id}", response_model=Material)
async def update_material(material_id: str, material_data: dict):
    await db.materials.update_one({"id": material_id}, {"$set": material_data})
    return await get_material(material_id)

@api_router.delete("/materials/{material_id}")
async def delete_material(material_id: str):
    await db.materials.delete_one({"id": material_id})
    return {"message": "Material deleted"}

# STOCK TRANSACTIONS
@api_router.post("/stock-transactions", response_model=StockTransaction)
async def create_stock_transaction(transaction_data: StockTransactionCreate, user=Depends(get_current_user)):
    transaction = StockTransaction(**transaction_data.model_dump())
    if user:
        transaction.recorded_by = user.get("user_id")
    doc = transaction.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['date'] = doc['date'].isoformat()
    await db.stock_transactions.insert_one(doc)
    
    # Check for low stock alerts
    await check_stock_alerts(transaction.site_id, transaction.item_id)
    
    return transaction

@api_router.get("/stock-transactions", response_model=List[StockTransaction])
async def get_stock_transactions(site_id: Optional[str] = None):
    query = {"site_id": site_id} if site_id else {}
    transactions = await db.stock_transactions.find(query, {"_id": 0}).to_list(1000)
    for txn in transactions:
        if isinstance(txn.get('created_at'), str):
            txn['created_at'] = datetime.fromisoformat(txn['created_at'])
        if isinstance(txn.get('date'), str):
            txn['date'] = datetime.fromisoformat(txn['date'])
    return transactions

@api_router.get("/stock-balance/{site_id}")
async def get_stock_balance(site_id: str):
    """Calculate stock balance for a site"""
    transactions = await db.stock_transactions.find({"site_id": site_id}, {"_id": 0}).to_list(10000)
    materials = await db.materials.find({}, {"_id": 0}).to_list(1000)
    
    balance = {}
    for material in materials:
        balance[material['id']] = {
            "material": material,
            "opening": 0,
            "purchase": 0,
            "usage": 0,
            "waste": 0,
            "adjustment": 0,
            "balance": 0
        }
    
    for txn in transactions:
        item_id = txn['item_id']
        if item_id not in balance:
            continue
        
        if txn['type'] == 'opening':
            balance[item_id]['opening'] += txn['qty']
        elif txn['type'] == 'purchase':
            balance[item_id]['purchase'] += txn['qty']
        elif txn['type'] == 'usage':
            balance[item_id]['usage'] += txn['qty']
        elif txn['type'] == 'waste':
            balance[item_id]['waste'] += txn['qty']
        elif txn['type'] == 'adjustment':
            balance[item_id]['adjustment'] += txn['qty']
    
    for item_id in balance:
        balance[item_id]['balance'] = (
            balance[item_id]['opening'] +
            balance[item_id]['purchase'] +
            balance[item_id]['adjustment'] -
            balance[item_id]['usage'] -
            balance[item_id]['waste']
        )
    
    return list(balance.values())

async def check_stock_alerts(site_id: str, item_id: str):
    """Check if stock is below reorder level and create alert"""
    balance_data = await get_stock_balance(site_id)
    for item in balance_data:
        if item['material']['id'] == item_id:
            if item['balance'] <= item['material']['reorder_level']:
                # Create alert
                alert = Alert(
                    site_id=site_id,
                    type=AlertType.low_stock,
                    severity=AlertSeverity.warning if item['balance'] > 0 else AlertSeverity.critical,
                    message=f"{item['material']['name']} is low at site ({item['balance']} {item['material']['unit']})"
                )
                doc = alert.model_dump()
                doc['created_at'] = doc['created_at'].isoformat()
                await db.alerts.insert_one(doc)

# FERTILIZER PLANS
@api_router.post("/fertilizer-plans", response_model=FertilizerPlan)
async def create_fertilizer_plan(plan_data: FertilizerPlanCreate):
    plan = FertilizerPlan(**plan_data.model_dump())
    doc = plan.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.fertilizer_plans.insert_one(doc)
    return plan

@api_router.get("/fertilizer-plans", response_model=List[FertilizerPlan])
async def get_fertilizer_plans(month: Optional[str] = None, site_id: Optional[str] = None):
    query = {}
    if month:
        query['month'] = month
    if site_id:
        query['site_id'] = site_id
    plans = await db.fertilizer_plans.find(query, {"_id": 0}).to_list(1000)
    for plan in plans:
        if isinstance(plan.get('created_at'), str):
            plan['created_at'] = datetime.fromisoformat(plan['created_at'])
    return plans

@api_router.put("/fertilizer-plans/{plan_id}", response_model=FertilizerPlan)
async def update_fertilizer_plan(plan_id: str, plan_data: dict):
    await db.fertilizer_plans.update_one({"id": plan_id}, {"$set": plan_data})
    plan = await db.fertilizer_plans.find_one({"id": plan_id}, {"_id": 0})
    if isinstance(plan.get('created_at'), str):
        plan['created_at'] = datetime.fromisoformat(plan['created_at'])
    return plan

# WEEKLY PLAN TEMPLATES
@api_router.post("/weekly-plan-templates", response_model=WeeklyPlanTemplate)
async def create_weekly_plan_template(template_data: WeeklyPlanTemplateCreate):
    template = WeeklyPlanTemplate(**template_data.model_dump())
    doc = template.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.weekly_plan_templates.insert_one(doc)
    return template

@api_router.get("/weekly-plan-templates", response_model=List[WeeklyPlanTemplate])
async def get_weekly_plan_templates():
    templates = await db.weekly_plan_templates.find({}, {"_id": 0}).to_list(1000)
    for template in templates:
        if isinstance(template.get('created_at'), str):
            template['created_at'] = datetime.fromisoformat(template['created_at'])
    return templates

@api_router.get("/weekly-plan-templates/default", response_model=WeeklyPlanTemplate)
async def get_default_template():
    template = await db.weekly_plan_templates.find_one({"is_default": True}, {"_id": 0})
    if not template:
        raise HTTPException(status_code=404, detail="No default template found")
    if isinstance(template.get('created_at'), str):
        template['created_at'] = datetime.fromisoformat(template['created_at'])
    return template

# WEEKLY TASK LOGS
@api_router.post("/weekly-task-logs", response_model=WeeklyTaskLog)
async def create_weekly_task_log(log_data: WeeklyTaskLogCreate, user=Depends(get_current_user)):
    log = WeeklyTaskLog(**log_data.model_dump())
    if user:
        log.recorded_by = user.get("user_id")
    doc = log.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.weekly_task_logs.insert_one(doc)
    return log

@api_router.get("/weekly-task-logs", response_model=List[WeeklyTaskLog])
async def get_weekly_task_logs(site_id: Optional[str] = None, week_start: Optional[str] = None):
    query = {}
    if site_id:
        query['site_id'] = site_id
    if week_start:
        query['week_start'] = week_start
    logs = await db.weekly_task_logs.find(query, {"_id": 0}).to_list(1000)
    for log in logs:
        if isinstance(log.get('created_at'), str):
            log['created_at'] = datetime.fromisoformat(log['created_at'])
    return logs

@api_router.put("/weekly-task-logs/{log_id}", response_model=WeeklyTaskLog)
async def update_weekly_task_log(log_id: str, log_data: dict):
    await db.weekly_task_logs.update_one({"id": log_id}, {"$set": log_data})
    log = await db.weekly_task_logs.find_one({"id": log_id}, {"_id": 0})
    if isinstance(log.get('created_at'), str):
        log['created_at'] = datetime.fromisoformat(log['created_at'])
    return log

# MAINTENANCE ASSETS
@api_router.post("/maintenance-assets", response_model=MaintenanceAsset)
async def create_maintenance_asset(asset_data: MaintenanceAssetCreate):
    asset = MaintenanceAsset(**asset_data.model_dump())
    # Calculate next due date
    if asset.last_service_date:
        from datetime import datetime, timedelta
        last_date = datetime.fromisoformat(asset.last_service_date)
        next_date = last_date + timedelta(days=asset.service_interval_days)
        asset.next_due_date = next_date.strftime("%Y-%m-%d")
    doc = asset.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.maintenance_assets.insert_one(doc)
    return asset

@api_router.get("/maintenance-assets", response_model=List[MaintenanceAsset])
async def get_maintenance_assets(site_id: Optional[str] = None):
    query = {"site_id": site_id} if site_id else {}
    assets = await db.maintenance_assets.find(query, {"_id": 0}).to_list(1000)
    for asset in assets:
        if isinstance(asset.get('created_at'), str):
            asset['created_at'] = datetime.fromisoformat(asset['created_at'])
    return assets

@api_router.put("/maintenance-assets/{asset_id}", response_model=MaintenanceAsset)
async def update_maintenance_asset(asset_id: str, asset_data: dict):
    await db.maintenance_assets.update_one({"id": asset_id}, {"$set": asset_data})
    asset = await db.maintenance_assets.find_one({"id": asset_id}, {"_id": 0})
    if isinstance(asset.get('created_at'), str):
        asset['created_at'] = datetime.fromisoformat(asset['created_at'])
    return asset

@api_router.delete("/maintenance-assets/{asset_id}")
async def delete_maintenance_asset(asset_id: str):
    await db.maintenance_assets.delete_one({"id": asset_id})
    return {"message": "Asset deleted"}

# MAINTENANCE JOBS
@api_router.post("/maintenance-jobs", response_model=MaintenanceJob)
async def create_maintenance_job(job_data: MaintenanceJobCreate):
    job = MaintenanceJob(**job_data.model_dump())
    doc = job.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.maintenance_jobs.insert_one(doc)
    return job

@api_router.get("/maintenance-jobs", response_model=List[MaintenanceJob])
async def get_maintenance_jobs(site_id: Optional[str] = None):
    query = {"site_id": site_id} if site_id else {}
    jobs = await db.maintenance_jobs.find(query, {"_id": 0}).to_list(1000)
    for job in jobs:
        if isinstance(job.get('created_at'), str):
            job['created_at'] = datetime.fromisoformat(job['created_at'])
    return jobs

@api_router.put("/maintenance-jobs/{job_id}", response_model=MaintenanceJob)
async def update_maintenance_job(job_id: str, job_data: dict):
    await db.maintenance_jobs.update_one({"id": job_id}, {"$set": job_data})
    job = await db.maintenance_jobs.find_one({"id": job_id}, {"_id": 0})
    if isinstance(job.get('created_at'), str):
        job['created_at'] = datetime.fromisoformat(job['created_at'])
    return job

@api_router.delete("/maintenance-jobs/{job_id}")
async def delete_maintenance_job(job_id: str):
    await db.maintenance_jobs.delete_one({"id": job_id})
    return {"message": "Job deleted"}

# VENDORS
@api_router.post("/vendors", response_model=Vendor)
async def create_vendor(vendor_data: VendorCreate):
    vendor = Vendor(**vendor_data.model_dump())
    doc = vendor.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.vendors.insert_one(doc)
    return vendor

@api_router.get("/vendors", response_model=List[Vendor])
async def get_vendors():
    vendors = await db.vendors.find({}, {"_id": 0}).to_list(1000)
    for vendor in vendors:
        if isinstance(vendor.get('created_at'), str):
            vendor['created_at'] = datetime.fromisoformat(vendor['created_at'])
    return vendors

@api_router.put("/vendors/{vendor_id}", response_model=Vendor)
async def update_vendor(vendor_id: str, vendor_data: dict):
    await db.vendors.update_one({"id": vendor_id}, {"$set": vendor_data})
    vendor = await db.vendors.find_one({"id": vendor_id}, {"_id": 0})
    if isinstance(vendor.get('created_at'), str):
        vendor['created_at'] = datetime.fromisoformat(vendor['created_at'])
    return vendor

@api_router.delete("/vendors/{vendor_id}")
async def delete_vendor(vendor_id: str):
    await db.vendors.delete_one({"id": vendor_id})
    return {"message": "Vendor deleted"}

# PURCHASE ORDERS
@api_router.post("/purchase-orders", response_model=PurchaseOrder)
async def create_purchase_order(po_data: PurchaseOrderCreate, user=Depends(get_current_user)):
    # Calculate amounts
    subtotal = sum(item.get('amount', 0) for item in po_data.items)
    tax_amount = subtotal * (po_data.tax_percent / 100)
    total_amount = subtotal + tax_amount
    
    po = PurchaseOrder(
        **po_data.model_dump(),
        subtotal=subtotal,
        tax_amount=tax_amount,
        total_amount=total_amount
    )
    if user:
        po.requested_by = user.get("user_id")
    doc = po.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.purchase_orders.insert_one(doc)
    return po

@api_router.get("/purchase-orders", response_model=List[PurchaseOrder])
async def get_purchase_orders(site_id: Optional[str] = None):
    query = {"site_id": site_id} if site_id else {}
    pos = await db.purchase_orders.find(query, {"_id": 0}).to_list(1000)
    for po in pos:
        if isinstance(po.get('created_at'), str):
            po['created_at'] = datetime.fromisoformat(po['created_at'])
    return pos

@api_router.put("/purchase-orders/{po_id}", response_model=PurchaseOrder)
async def update_purchase_order(po_id: str, po_data: dict):
    await db.purchase_orders.update_one({"id": po_id}, {"$set": po_data})
    po = await db.purchase_orders.find_one({"id": po_id}, {"_id": 0})
    if isinstance(po.get('created_at'), str):
        po['created_at'] = datetime.fromisoformat(po['created_at'])
    return po

@api_router.delete("/purchase-orders/{po_id}")
async def delete_purchase_order(po_id: str):
    await db.purchase_orders.delete_one({"id": po_id})
    return {"message": "Purchase order deleted"}

# ALERTS
@api_router.get("/alerts", response_model=List[Alert])
async def get_alerts(site_id: Optional[str] = None, status: Optional[str] = None):
    query = {}
    if site_id:
        query['site_id'] = site_id
    if status:
        query['status'] = status
    alerts = await db.alerts.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for alert in alerts:
        if isinstance(alert.get('created_at'), str):
            alert['created_at'] = datetime.fromisoformat(alert['created_at'])
        if alert.get('resolved_at') and isinstance(alert['resolved_at'], str):
            alert['resolved_at'] = datetime.fromisoformat(alert['resolved_at'])
    return alerts

@api_router.put("/alerts/{alert_id}")
async def update_alert(alert_id: str, alert_data: dict):
    if alert_data.get('status') == 'closed':
        alert_data['resolved_at'] = datetime.now(timezone.utc).isoformat()
    await db.alerts.update_one({"id": alert_id}, {"$set": alert_data})
    return {"message": "Alert updated"}

# DASHBOARD STATS
@api_router.get("/dashboard/stats")
async def get_dashboard_stats():
    total_sites = await db.sites.count_documents({"status": "active"})
    total_alerts = await db.alerts.count_documents({"status": "open"})
    
    # Get current month transactions
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    transactions = await db.stock_transactions.find({
        "date": {"$gte": month_start.isoformat()}
    }, {"_id": 0}).to_list(10000)
    
    total_cost = sum(txn['qty'] * txn['unit_cost'] for txn in transactions if txn['type'] in ['purchase', 'usage'])
    
    # Count machines due for maintenance
    assets = await db.maintenance_assets.find({}, {"_id": 0}).to_list(1000)
    machines_due = sum(1 for asset in assets if asset.get('status') in ['due', 'critical'])
    
    return {
        "total_sites": total_sites,
        "total_cost_month": round(total_cost, 2),
        "open_alerts": total_alerts,
        "machines_due": machines_due
    }

# IMAGE UPLOAD
@api_router.post("/upload-image")
async def upload_image(file: UploadFile = File(...)):
    try:
        # For demo, return mock URL
        # In production, upload to cloudinary
        mock_url = f"https://via.placeholder.com/400x300?text={file.filename}"
        return {"url": mock_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# EXCEL IMPORT
@api_router.post("/import-excel")
async def import_excel(file: UploadFile = File(...)):
    try:
        import openpyxl
        import io
        
        # Read file
        contents = await file.read()
        wb = openpyxl.load_workbook(io.BytesIO(contents))
        
        results = {
            "sites_imported": 0,
            "materials_imported": 0,
            "transactions_imported": 0,
            "fertilizer_plans_imported": 0
        }
        
        # Import sites from first sheet if exists
        if len(wb.sheetnames) > 0:
            ws = wb[wb.sheetnames[0]]
            for row in ws.iter_rows(min_row=2, values_only=True):
                if row[0]:  # Has site name
                    site = Site(
                        name=str(row[0]),
                        type="main" if "training" not in str(row[0]).lower() else "training",
                        region="north",
                        address=str(row[3]) if len(row) > 3 and row[3] else "Address TBD"
                    )
                    # Check if exists
                    existing = await db.sites.find_one({"name": site.name}, {"_id": 0})
                    if not existing:
                        doc = site.model_dump()
                        doc['created_at'] = doc['created_at'].isoformat()
                        await db.sites.insert_one(doc)
                        results["sites_imported"] += 1
        
        # Import materials from second sheet if exists
        if len(wb.sheetnames) > 1:
            ws = wb[wb.sheetnames[1]]
            for row in ws.iter_rows(min_row=2, values_only=True):
                if row[0]:  # Has item name
                    material = Material(
                        name=str(row[0]),
                        category="fertilizer",
                        unit=str(row[2]) if len(row) > 2 and row[2] else "kg",
                        reorder_level=float(row[3]) if len(row) > 3 and row[3] and isinstance(row[3], (int, float)) else 10,
                        rate_per_unit=float(row[4]) if len(row) > 4 and row[4] and isinstance(row[4], (int, float)) else 0
                    )
                    # Check if exists
                    existing = await db.materials.find_one({"name": material.name}, {"_id": 0})
                    if not existing:
                        doc = material.model_dump()
                        doc['created_at'] = doc['created_at'].isoformat()
                        await db.materials.insert_one(doc)
                        results["materials_imported"] += 1
        
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Import failed: {str(e)}")

# Initialize daily tasks routes
init_daily_tasks_routes(api_router, db)

# Initialize weekly plan system routes
init_weekly_plan_routes(api_router, db)

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()