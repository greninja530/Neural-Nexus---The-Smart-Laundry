from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List

from app.db.database import get_db
from app.db.models import Machine, Student, Session
from app.schemas.schemas import MachineOut
from app.core.security import get_current_user
from app.api.websockets import manager

router = APIRouter()

@router.get("/", response_model=List[MachineOut])
async def get_machines(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Machine).order_by(Machine.number))
    return result.scalars().all()

@router.post("/{machine_id}/reserve")
async def reserve_machine(machine_id: int, current_user: Student = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if current_user.credit_balance <= 0:
        raise HTTPException(status_code=400, detail="Not enough credits")
    
    result = await db.execute(select(Machine).where(Machine.id == machine_id))
    machine = result.scalars().first()
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")
    
    if machine.status != "AVAILABLE":
        raise HTTPException(status_code=400, detail="Machine is not available")
    
    machine.status = "RESERVED"
    machine.current_student_id = current_user.id
    
    # In real app, we should set a Redis key with TTL here or use APScheduler
    
    await db.commit()
    await manager.broadcast({"type": "MACHINE_UPDATED", "machine_id": machine.id, "status": machine.status})
    return {"message": "Reserved successfully"}

@router.post("/{machine_id}/start")
async def start_machine(machine_id: int, current_user: Student = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Machine).where(Machine.id == machine_id))
    machine = result.scalars().first()
    
    if not machine or machine.current_student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your reservation")
    if machine.status != "RESERVED":
        raise HTTPException(status_code=400, detail="Machine not reserved")
    
    if current_user.credit_balance <= 0:
        raise HTTPException(status_code=400, detail="Not enough credits")
    
    current_user.credit_balance -= 1
    machine.status = "IN_USE"
    
    # Create Session record
    new_session = Session(
        student_id=current_user.id,
        machine_id=machine.id,
        status="ACTIVE"
    )
    db.add(new_session)
    await db.commit()
    await manager.broadcast({"type": "MACHINE_UPDATED", "machine_id": machine.id, "status": machine.status})
    return {"message": "Wash started"}
