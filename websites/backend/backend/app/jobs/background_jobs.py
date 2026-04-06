import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from app.db.database import AsyncSessionLocal
from sqlalchemy.future import select
from app.db.models import Machine, FaultTicket

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def check_faults():
    logger.info("Running fault detection job...")
    async with AsyncSessionLocal() as session:
        # Simplification: just identify long IN_USE machines or similar logic
        result = await session.execute(select(Machine).where(Machine.status == "IN_USE"))
        machines = result.scalars().all()
        # Full logic would check state_started_at difference
        for m in machines:
            pass # simulate check

scheduler = AsyncIOScheduler()
scheduler.add_job(check_faults, 'interval', minutes=10)

def start_jobs():
    scheduler.start()
