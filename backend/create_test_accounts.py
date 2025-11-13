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

async def create_test_accounts():
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print("🔐 Creating Test Accounts...")
    
    # Check if admin exists
    admin = await db.users.find_one({"phone_e164": "+919876543210"}, {"_id": 0})
    if not admin:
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
        print(f"✅ Admin created - Phone: +919876543210, OTP: 123456")
    else:
        print(f"✅ Admin exists - Phone: +919876543210, OTP: 123456")
    
    # Check if manager exists
    manager = await db.users.find_one({"phone_e164": "+919123456789"}, {"_id": 0})
    
    # Get first site for manager assignment
    first_site = await db.sites.find_one({}, {"_id": 0})
    
    if not manager:
        manager_user = {
            "id": str(uuid.uuid4()),
            "full_name": "Manager User",
            "role": "manager",
            "phone_e164": "+919123456789",
            "email": "manager@stge.com",
            "manager_sites": [first_site['id']] if first_site else [],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(manager_user)
        print(f"✅ Manager created - Phone: +919123456789, OTP: 123456")
        if first_site:
            # Assign manager to first site
            await db.sites.update_one({"id": first_site['id']}, {"$set": {"manager_id": manager_user['id']}})
            print(f"   Assigned to site: {first_site['name']}")
    else:
        print(f"✅ Manager exists - Phone: +919123456789, OTP: 123456")
    
    print("\\n📱 TEST CREDENTIALS:")
    print("=" * 50)
    print("ADMIN:")
    print("  Phone: +919876543210")
    print("  OTP: 123456")
    print("  Access: Full system control, Excel import")
    print("")
    print("MANAGER:")
    print("  Phone: +919123456789")
    print("  OTP: 123456")
    print("  Access: Daily task updates with photos")
    print("=" * 50)
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_test_accounts())
