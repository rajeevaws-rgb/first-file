import asyncio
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

async def create_test_managers():
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print("🔐 Creating Test Manager Accounts...\n")
    
    # Get sites for assignment
    sites = await db.sites.find({}, {"_id": 0}).to_list(100)
    print(f"Found {len(sites)} sites in database\n")
    
    if len(sites) < 3:
        print("⚠️  Need at least 3 sites. Creating additional test sites...")
        # Create test sites
        test_sites = [
            {"id": str(uuid.uuid4()), "name": "Ground A", "type": "main", "region": "north", "address": "Location A", "status": "active", "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Training Ground A", "type": "training", "region": "north", "address": "Location A Training", "status": "active", "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Ground B", "type": "main", "region": "south", "address": "Location B", "status": "active", "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Ground C", "type": "main", "region": "east", "address": "Location C", "status": "active", "created_at": datetime.now(timezone.utc).isoformat()}
        ]
        await db.sites.insert_many(test_sites)
        sites = test_sites
        print("✅ Created 4 test sites\n")
    
    # Manager 1: Ground A & Training Ground A
    manager1_sites = [s for s in sites if 'Ground A' in s['name']][:2]
    manager1 = {
        "id": str(uuid.uuid4()),
        "full_name": "Test Manager 1",
        "role": "manager",
        "phone_e164": "+919111111111",
        "email": "manager1@stge.com",
        "manager_sites": [s['id'] for s in manager1_sites],
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.delete_many({"phone_e164": "+919111111111"})
    await db.users.insert_one(manager1)
    
    # Update sites with manager assignment
    for site in manager1_sites:
        await db.sites.update_one({"id": site['id']}, {"$set": {"manager_id": manager1['id']}})
    
    print("✅ MANAGER TEST 1 Created")
    print(f"   Phone: +919111111111")
    print(f"   OTP: 123456")
    print(f"   Sites: {', '.join([s['name'] for s in manager1_sites])}\n")
    
    # Manager 2: Ground B
    manager2_sites = [s for s in sites if s['name'] == 'Ground B'][:1]
    manager2 = {
        "id": str(uuid.uuid4()),
        "full_name": "Test Manager 2",
        "role": "manager",
        "phone_e164": "+919222222222",
        "email": "manager2@stge.com",
        "manager_sites": [s['id'] for s in manager2_sites],
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.delete_many({"phone_e164": "+919222222222"})
    await db.users.insert_one(manager2)
    
    for site in manager2_sites:
        await db.sites.update_one({"id": site['id']}, {"$set": {"manager_id": manager2['id']}})
    
    print("✅ MANAGER TEST 2 Created")
    print(f"   Phone: +919222222222")
    print(f"   OTP: 123456")
    print(f"   Sites: {', '.join([s['name'] for s in manager2_sites])}\n")
    
    # Manager 3: Ground C
    manager3_sites = [s for s in sites if s['name'] == 'Ground C'][:1]
    manager3 = {
        "id": str(uuid.uuid4()),
        "full_name": "Test Manager 3",
        "role": "manager",
        "phone_e164": "+919333333333",
        "email": "manager3@stge.com",
        "manager_sites": [s['id'] for s in manager3_sites],
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.delete_many({"phone_e164": "+919333333333"})
    await db.users.insert_one(manager3)
    
    for site in manager3_sites:
        await db.sites.update_one({"id": site['id']}, {"$set": {"manager_id": manager3['id']}})
    
    print("✅ MANAGER TEST 3 Created")
    print(f"   Phone: +919333333333")
    print(f"   OTP: 123456")
    print(f"   Sites: {', '.join([s['name'] for s in manager3_sites])}\n")
    
    print("="*60)
    print("📱 TEST MANAGER CREDENTIALS")
    print("="*60)
    print("\nMANAGER 1:")
    print("  Phone: +919111111111 | OTP: 123456")
    print(f"  Access: {', '.join([s['name'] for s in manager1_sites])}")
    print("\nMANAGER 2:")
    print("  Phone: +919222222222 | OTP: 123456")
    print(f"  Access: {', '.join([s['name'] for s in manager2_sites])}")
    print("\nMANAGER 3:")
    print("  Phone: +919333333333 | OTP: 123456")
    print(f"  Access: {', '.join([s['name'] for s in manager3_sites])}")
    print("\nADMIN:")
    print("  Phone: +919876543210 | OTP: 123456")
    print("  Access: Full System")
    print("="*60)
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_test_managers())