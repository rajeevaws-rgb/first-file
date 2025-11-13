from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone
import uuid

router = APIRouter()

class DailyTask(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    site_id: str
    date: str  # YYYY-MM-DD
    time_slot: str
    activity: str
    status: str = "pending"  # pending, done, issue
    remarks: Optional[str] = None
    photos: List[str] = Field(default_factory=list)
    recorded_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DailyTaskCreate(BaseModel):
    site_id: str
    date: str
    time_slot: str
    activity: str
    status: str = "pending"
    remarks: Optional[str] = None
    photos: List[str] = Field(default_factory=list)

def init_routes(api_router, db):
    @api_router.post("/daily-tasks", response_model=DailyTask)
    async def create_daily_task(task_data: DailyTaskCreate):
        task = DailyTask(**task_data.model_dump())
        doc = task.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.daily_tasks.insert_one(doc)
        return task

    @api_router.get("/daily-tasks", response_model=List[DailyTask])
    async def get_daily_tasks(site_id: Optional[str] = None, date: Optional[str] = None):
        query = {}
        if site_id:
            query['site_id'] = site_id
        if date:
            query['date'] = date
        tasks = await db.daily_tasks.find(query, {"_id": 0}).to_list(1000)
        for task in tasks:
            if isinstance(task.get('created_at'), str):
                task['created_at'] = datetime.fromisoformat(task['created_at'])
            if isinstance(task.get('updated_at'), str):
                task['updated_at'] = datetime.fromisoformat(task['updated_at'])
        return tasks

    @api_router.put("/daily-tasks/{task_id}", response_model=DailyTask)
    async def update_daily_task(task_id: str, task_data: dict):
        task_data['updated_at'] = datetime.now(timezone.utc).isoformat()
        await db.daily_tasks.update_one({"id": task_id}, {"$set": task_data})
        task = await db.daily_tasks.find_one({"id": task_id}, {"_id": 0})
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        if isinstance(task.get('created_at'), str):
            task['created_at'] = datetime.fromisoformat(task['created_at'])
        if isinstance(task.get('updated_at'), str):
            task['updated_at'] = datetime.fromisoformat(task['updated_at'])
        return task

    @api_router.delete("/daily-tasks/{task_id}")
    async def delete_daily_task(task_id: str):
        await db.daily_tasks.delete_one({"id": task_id})
        return {"message": "Task deleted"}

    @api_router.get("/daily-tasks/stats")
    async def get_task_stats(site_id: Optional[str] = None, date: Optional[str] = None):
        query = {}
        if site_id:
            query['site_id'] = site_id
        if date:
            query['date'] = date
        
        tasks = await db.daily_tasks.find(query, {"_id": 0}).to_list(1000)
        total = len(tasks)
        completed = len([t for t in tasks if t.get('status') == 'done'])
        issues = len([t for t in tasks if t.get('status') == 'issue'])
        pending = len([t for t in tasks if t.get('status') == 'pending'])
        
        return {
            "total": total,
            "completed": completed,
            "issues": issues,
            "pending": pending,
            "completion_rate": round((completed / total * 100) if total > 0 else 0, 2)
        }