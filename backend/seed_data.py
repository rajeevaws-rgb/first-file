import asyncio
import sys
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone
import uuid
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
db_name = os.environ['DB_NAME']

async def seed_database():
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print("🌱 Seeding database with sample data...")
    
    # Clear existing data
    await db.users.delete_many({})
    await db.sites.delete_many({})
    await db.materials.delete_many({})
    await db.stock_transactions.delete_many({})
    await db.fertilizer_plans.delete_many({})
    
    # Create admin user
    admin_user = {
        "id": str(uuid.uuid4()),
        "full_name": "Admin User",
        "role": "admin",
        "phone_e164": "+919876543210",
        "email": "admin@stge.com",
        "manager_sites": [],
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(admin_user)
    print(f"✅ Created admin user (phone: +919876543210, OTP: 123456)")
    
    # Create manager users
    managers = []
    for i in range(1, 4):
        manager = {
            "id": str(uuid.uuid4()),
            "full_name": f"Manager {i}",
            "role": "manager",
            "phone_e164": f"+91987654321{i}",
            "email": f"manager{i}@stge.com",
            "manager_sites": [],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        managers.append(manager)
        await db.users.insert_one(manager)
    print(f"✅ Created {len(managers)} manager users")
    
    # Create sites from Excel data
    sites_data = [
        {"name": "Kishore Bharati Stadium, Kolkata", "type": "main", "region": "east", "address": "Kolkata, West Bengal"},
        {"name": "Salt Lake Stadium, Kolkata", "type": "main", "region": "east", "address": "Kolkata, West Bengal"},
        {"name": "JSW Salboni", "type": "training", "region": "east", "address": "Salboni, West Bengal"},
        {"name": "NEUFC Main Ground, Guwahati", "type": "main", "region": "east", "address": "Guwahati, Assam"},
        {"name": "NEUFC Training Ground, Guwahati", "type": "training", "region": "east", "address": "Guwahati, Assam"},
        {"name": "RG Punjab FC, Mohali", "type": "main", "region": "north", "address": "Mohali, Punjab"},
        {"name": "JLNS Delhi", "type": "main", "region": "north", "address": "Delhi"},
        {"name": "JSW Vasind, Mumbai", "type": "training", "region": "west", "address": "Mumbai, Maharashtra"},
        {"name": "IIT Gandhinagar", "type": "main", "region": "west", "address": "Gandhinagar, Gujarat"},
        {"name": "FC Goa Fatorda", "type": "main", "region": "west", "address": "Fatorda, Goa"},
        {"name": "FC Goa Bambolim", "type": "main", "region": "west", "address": "Bambolim, Goa"},
        {"name": "BFC Kanteerva, Bangalore", "type": "main", "region": "south", "address": "Bangalore, Karnataka"},
        {"name": "BFC MEG, Bangalore", "type": "main", "region": "south", "address": "Bangalore, Karnataka"},
        {"name": "JSW Vidyanagar, Bellary", "type": "training", "region": "south", "address": "Bellary, Karnataka"},
    ]
    
    sites = []
    for i, site_data in enumerate(sites_data):
        site = {
            "id": str(uuid.uuid4()),
            "name": site_data["name"],
            "type": site_data["type"],
            "region": site_data["region"],
            "address": site_data["address"],
            "lat": None,
            "lng": None,
            "manager_id": managers[i % len(managers)]["id"] if i < len(managers) * 3 else None,
            "photo_url": None,
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        sites.append(site)
        await db.sites.insert_one(site)
    print(f"✅ Created {len(sites)} sites")
    
    # Create materials (fertilizers, chemicals, etc.)
    materials_data = [
        {"name": "UREA N 46%", "category": "fertilizer", "unit": "kg", "reorder_level": 100, "rate_per_unit": 25},
        {"name": "NPK 19:19:19", "category": "fertilizer", "unit": "kg", "reorder_level": 100, "rate_per_unit": 45},
        {"name": "NPK 13:0:45", "category": "fertilizer", "unit": "kg", "reorder_level": 50, "rate_per_unit": 50},
        {"name": "Ammonium Sulphate", "category": "fertilizer", "unit": "kg", "reorder_level": 100, "rate_per_unit": 20},
        {"name": "Ferrous Sulphate", "category": "fertilizer", "unit": "kg", "reorder_level": 80, "rate_per_unit": 30},
        {"name": "Nano Urea", "category": "fertilizer", "unit": "ltr", "reorder_level": 30, "rate_per_unit": 240},
        {"name": "Ridomil Gold", "category": "chemical", "unit": "gm", "reorder_level": 2000, "rate_per_unit": 2.5},
        {"name": "Alitte", "category": "chemical", "unit": "gm", "reorder_level": 2000, "rate_per_unit": 2.0},
        {"name": "Tilt", "category": "chemical", "unit": "ml", "reorder_level": 2000, "rate_per_unit": 1.5},
        {"name": "Kavach", "category": "chemical", "unit": "gm", "reorder_level": 2000, "rate_per_unit": 1.2},
        {"name": "M-45 Mancozeb", "category": "chemical", "unit": "kg", "reorder_level": 20, "rate_per_unit": 280},
        {"name": "Hamala", "category": "chemical", "unit": "ml", "reorder_level": 2000, "rate_per_unit": 1.8},
        {"name": "Confidor", "category": "chemical", "unit": "ml", "reorder_level": 1000, "rate_per_unit": 3.5},
        {"name": "Carbofuran", "category": "chemical", "unit": "kg", "reorder_level": 10, "rate_per_unit": 350},
        {"name": "2,4-D Weedicide", "category": "chemical", "unit": "ml", "reorder_level": 2000, "rate_per_unit": 1.0},
        {"name": "Sunrise Herbicide", "category": "chemical", "unit": "ml", "reorder_level": 2000, "rate_per_unit": 1.2},
        {"name": "Marking Paint", "category": "paint", "unit": "ltr", "reorder_level": 20, "rate_per_unit": 450},
        {"name": "Petrol", "category": "consumable", "unit": "ltr", "reorder_level": 50, "rate_per_unit": 105},
        {"name": "Diesel", "category": "consumable", "unit": "ltr", "reorder_level": 100, "rate_per_unit": 95},
        {"name": "Engine Oil", "category": "consumable", "unit": "ltr", "reorder_level": 20, "rate_per_unit": 380},
    ]
    
    materials = []
    for mat_data in materials_data:
        material = {
            "id": str(uuid.uuid4()),
            "name": mat_data["name"],
            "category": mat_data["category"],
            "unit": mat_data["unit"],
            "reorder_level": mat_data["reorder_level"],
            "rate_per_unit": mat_data["rate_per_unit"],
            "vendor_ids": [],
            "image_url": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        materials.append(material)
        await db.materials.insert_one(material)
    print(f"✅ Created {len(materials)} materials")
    
    # Create sample stock transactions for first 3 sites
    for site in sites[:3]:
        for material in materials[:10]:
            # Opening stock
            opening_txn = {
                "id": str(uuid.uuid4()),
                "site_id": site["id"],
                "item_id": material["id"],
                "type": "opening",
                "qty": 100.0,
                "unit_cost": material["rate_per_unit"],
                "date": "2025-01-01",
                "note": "Opening stock",
                "recorded_by": admin_user["id"],
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.stock_transactions.insert_one(opening_txn)
    print(f"✅ Created sample stock transactions")
    
    print("\\n🎉 Database seeding completed successfully!")
    print("\\n📱 Login credentials:")
    print("   Phone: +919876543210")
    print("   OTP: 123456 (demo)")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())
