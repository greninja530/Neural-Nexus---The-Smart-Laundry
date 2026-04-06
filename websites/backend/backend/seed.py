import asyncio
from app.db.database import AsyncSessionLocal, engine
from app.db.models import Base, Machine, Student, Session
from app.core.security import get_password_hash

async def seed_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        # Create 1 Admin
        admin = Student(
            name="Admin",
            dorm_id="admin@dorm.in",
            password_hash=get_password_hash("admin123"),
            credit_balance=999,
            is_admin=True
        )
        session.add(admin)

        # Create 10 Students
        students = []
        for i in range(1, 11):
            student = Student(
                name=f"Student {i}",
                dorm_id=f"student{i}@dorm.in",
                password_hash=get_password_hash("test123"),
                credit_balance=10
            )
            session.add(student)
            students.append(student)

        await session.commit()

        # Create 20 Machines
        for i in range(1, 21):
            machine_num = f"M{i:02d}"
            status = "AVAILABLE"
            if i <= 5:
                status = "IN_USE"
            elif 5 < i <= 8:
                status = "RESERVED"
            elif 8 < i <= 10:
                status = "FINISHED"
            elif i == 11:
                status = "MAINTENANCE"

            m = Machine(
                number=machine_num,
                status=status,
                is_faulty=(status == "MAINTENANCE")
            )
            session.add(m)
        
        await session.commit()
        print("Database seeded successfully!")

if __name__ == "__main__":
    asyncio.run(seed_db())
