from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List

from app.db.database import get_db
from app.db.models import Machine, Student, FaultTicket
from app.schemas.schemas import MachineOut, StudentOut, TopUpRequest
from app.core.security import get_current_admin

router = APIRouter()

@router.get("/machines", response_model=List[MachineOut])
async def get_all_machines(admin: Student = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Machine).order_by(Machine.number))
    return result.scalars().all()

@router.post("/machines/{machine_id}/reset")
async def reset_machine(machine_id: int, admin: Student = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Machine).where(Machine.id == machine_id))
    machine = result.scalars().first()
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")
    
    machine.status = "AVAILABLE"
    machine.current_student_id = None
    machine.is_faulty = False
    
    await db.commit()
    # TODO: WebSocket broadcast
    return {"message": "Machine reset to AVAILABLE"}

@router.post("/machines/{machine_id}/maintenance")
async def flag_maintenance(machine_id: int, admin: Student = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Machine).where(Machine.id == machine_id))
    machine = result.scalars().first()
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")
    
    machine.status = "MAINTENANCE"
    machine.is_faulty = True
    
    await db.commit()
    # TODO: WebSocket broadcast
    return {"message": "Machine put under MAINTENANCE"}

@router.post("/students/topup")
async def topup_student(req: TopUpRequest, admin: Student = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Student).where(Student.id == req.student_id))
    student = result.scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    student.credit_balance += req.amount
    await db.commit()
    return {"message": f"Added {req.amount} credits. New balance: {student.credit_balance}"}
