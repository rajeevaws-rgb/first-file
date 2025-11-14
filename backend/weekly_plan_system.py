from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import uuid
import openpyxl
import io

router = APIRouter()

# Models
class WeeklyPlanMaster(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    week_id: str  # YYYY-WW format
    site_id: str
    day: str
    hour: str
    planned_activity: str
    image_required: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ManagerSubmission(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    plan_id: str  # Reference to WeeklyPlanMaster
    week_id: str
    site_id: str
    day: str
    hour: str
    planned_activity: str
    actual_activity: str
    images: List[str] = Field(default_factory=list)
    notes: Optional[str] = None
    status: str = "completed"  # completed, partial, not_done
    match_status: str = "pending"  # matched, mismatch, pending
    submitted_by: str
    submitted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ApprovalAction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    submission_id: str
    action: str  # approved, rejected, flagged
    comments: Optional[str] = None
    approved_by: str
    approved_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Mismatch(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    submission_id: str
    reason: str
    severity: str  # high, medium, low
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

def init_routes(api_router, db):
    # EXCEL IMPORT FOR WEEKLY PLAN
    @api_router.post("/admin/upload-weekly-plan")
    async def upload_weekly_plan(file: UploadFile = File(...), site_id: str = None, week_id: str = None):
        try:
            contents = await file.read()
            wb = openpyxl.load_workbook(io.BytesIO(contents))
            ws = wb.active
            
            # Parse Excel structure
            days_map = {
                'SUNDAY': 'Sunday',
                'MONDAY': 'Monday',
                'TUESDAY': 'Tuesday',
                'WEDNESDAY': 'Wednesday',
                'THURSDAY': 'Thursday',
                'FRIDAY': 'Friday',
                'SATURDAY': 'Saturday'
            }
            
            hours = [
                '8-9 AM', '9-10 AM', '10-11 AM', '11 AM-12 PM',
                '12-1 PM', '1-2 PM', '2-3 PM', '3-4 PM', '4-5 PM', '5-6 PM'
            ]
            
            imported_count = 0
            
            # Row 1 has headers, rows 2+ have data
            for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
                if not row[0]:
                    continue
                    
                day_raw = str(row[0]).strip().upper()
                day = days_map.get(day_raw, day_raw.capitalize())
                
                # Each hour is in columns 1-10
                for col_idx, activity in enumerate(row[1:11], start=0):
                    if activity and str(activity).strip():
                        plan = WeeklyPlanMaster(
                            week_id=week_id or '2025-W01',
                            site_id=site_id or 'default-site',
                            day=day,
                            hour=hours[col_idx],
                            planned_activity=str(activity).strip(),
                            image_required=True
                        )
                        
                        # Check if exists
                        existing = await db.weekly_plan_master.find_one({
                            "week_id": plan.week_id,
                            "site_id": plan.site_id,
                            "day": plan.day,
                            "hour": plan.hour
                        })
                        
                        doc = plan.model_dump()
                        doc['created_at'] = doc['created_at'].isoformat()
                        
                        if existing:
                            await db.weekly_plan_master.update_one(
                                {"id": existing['id']},
                                {"$set": doc}
                            )
                        else:
                            await db.weekly_plan_master.insert_one(doc)
                        
                        imported_count += 1
            
            return {
                "success": True,
                "message": f"Imported {imported_count} planned activities",
                "imported_count": imported_count
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Import failed: {str(e)}")
    
    # GET WEEKLY PLAN FOR MANAGER
    @api_router.get("/manager/weekly-plan")
    async def get_manager_weekly_plan(site_id: str, week_id: str):
        plans = await db.weekly_plan_master.find(
            {"site_id": site_id, "week_id": week_id},
            {"_id": 0}
        ).to_list(1000)
        
        for plan in plans:
            if isinstance(plan.get('created_at'), str):
                plan['created_at'] = datetime.fromisoformat(plan['created_at'])
        
        return plans
    
    # SUBMIT MANAGER WORK
    @api_router.post("/manager/submit-work")
    async def submit_manager_work(submission_data: dict, user_id: str = None):
        # Find the plan
        plan = await db.weekly_plan_master.find_one({
            "site_id": submission_data['site_id'],
            "week_id": submission_data['week_id'],
            "day": submission_data['day'],
            "hour": submission_data['hour']
        }, {"_id": 0})
        
        if not plan:
            raise HTTPException(status_code=404, detail="Plan not found")
        
        # Check for match
        match_status = "matched" if submission_data['actual_activity'].lower() == plan['planned_activity'].lower() else "mismatch"
        
        submission = ManagerSubmission(
            plan_id=plan['id'],
            week_id=submission_data['week_id'],
            site_id=submission_data['site_id'],
            day=submission_data['day'],
            hour=submission_data['hour'],
            planned_activity=plan['planned_activity'],
            actual_activity=submission_data['actual_activity'],
            images=submission_data.get('images', []),
            notes=submission_data.get('notes'),
            status=submission_data.get('status', 'completed'),
            match_status=match_status,
            submitted_by=user_id or 'unknown'
        )
        
        doc = submission.model_dump()
        doc['submitted_at'] = doc['submitted_at'].isoformat()
        
        # Check if already submitted
        existing = await db.manager_submissions.find_one({
            "site_id": submission_data['site_id'],
            "week_id": submission_data['week_id'],
            "day": submission_data['day'],
            "hour": submission_data['hour']
        })
        
        if existing:
            await db.manager_submissions.update_one({"id": existing['id']}, {"$set": doc})
            submission_id = existing['id']
        else:
            await db.manager_submissions.insert_one(doc)
            submission_id = submission.id
        
        # Create mismatch if needed
        if match_status == "mismatch":
            mismatch = Mismatch(
                submission_id=submission_id,
                reason=f"Planned: {plan['planned_activity']}, Actual: {submission_data['actual_activity']}",
                severity="medium"
            )
            mismatch_doc = mismatch.model_dump()
            mismatch_doc['created_at'] = mismatch_doc['created_at'].isoformat()
            await db.mismatches.insert_one(mismatch_doc)
        
        return {"success": True, "submission_id": submission_id, "match_status": match_status}
    
    # GET SUBMISSIONS FOR ADMIN
    @api_router.get("/admin/submissions")
    async def get_admin_submissions(week_id: Optional[str] = None, site_id: Optional[str] = None):
        query = {}
        if week_id:
            query['week_id'] = week_id
        if site_id:
            query['site_id'] = site_id
        
        submissions = await db.manager_submissions.find(query, {"_id": 0}).to_list(1000)
        
        for sub in submissions:
            if isinstance(sub.get('submitted_at'), str):
                sub['submitted_at'] = datetime.fromisoformat(sub['submitted_at'])
        
        return submissions
    
    # APPROVE/REJECT SUBMISSION
    @api_router.post("/admin/approve-submission")
    async def approve_submission(approval_data: dict, admin_id: str = None):
        approval = ApprovalAction(
            submission_id=approval_data['submission_id'],
            action=approval_data['action'],  # approved, rejected, flagged
            comments=approval_data.get('comments'),
            approved_by=admin_id or 'admin'
        )
        
        doc = approval.model_dump()
        doc['approved_at'] = doc['approved_at'].isoformat()
        await db.approvals.insert_one(doc)
        
        # Update submission
        await db.manager_submissions.update_one(
            {"id": approval_data['submission_id']},
            {"$set": {"approval_status": approval_data['action']}}
        )
        
        return {"success": True}
    
    # GET MISMATCHES
    @api_router.get("/admin/mismatches")
    async def get_mismatches():
        mismatches = await db.mismatches.find({}, {"_id": 0}).to_list(1000)
        for m in mismatches:
            if isinstance(m.get('created_at'), str):
                m['created_at'] = datetime.fromisoformat(m['created_at'])
        return mismatches
    
    # GET DASHBOARD STATS
    @api_router.get("/admin/dashboard-stats")
    async def get_dashboard_stats(week_id: str = None):
        query = {"week_id": week_id} if week_id else {}
        
        total_planned = await db.weekly_plan_master.count_documents(query)
        total_submitted = await db.manager_submissions.count_documents(query)
        pending_approval = await db.manager_submissions.count_documents({**query, "approval_status": {"$exists": False}})
        mismatches = await db.mismatches.count_documents({})
        
        return {
            "total_planned": total_planned,
            "total_submitted": total_submitted,
            "pending_approval": pending_approval,
            "mismatches": mismatches,
            "completion_rate": round((total_submitted / total_planned * 100) if total_planned > 0 else 0, 2)
        }