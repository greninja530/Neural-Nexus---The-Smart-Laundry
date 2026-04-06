from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.db.database import get_db
from app.db.models import Student
from app.schemas.schemas import StudentCreate, StudentOut, Token
from app.core.security import get_password_hash, verify_password, create_access_token, get_current_user
from datetime import timedelta
from app.core.config import settings

router = APIRouter()

@router.post("/register", response_model=StudentOut)
async def register(student_in: StudentCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Student).where(Student.dorm_id == student_in.dorm_id))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Dorm ID already registered")
    
    new_student = Student(
        name=student_in.name,
        dorm_id=student_in.dorm_id,
        password_hash=get_password_hash(student_in.password)
    )
    db.add(new_student)
    await db.commit()
    await db.refresh(new_student)
    return new_student

@router.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Student).where(Student.dorm_id == form_data.username))
    student = result.scalars().first()
    if not student or not verify_password(form_data.password, student.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect dorm ID or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(student.id)}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=StudentOut)
async def read_users_me(current_user: Student = Depends(get_current_user)):
    return current_user
