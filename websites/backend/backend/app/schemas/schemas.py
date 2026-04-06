from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class StudentBase(BaseModel):
    name: str
    dorm_id: str

class StudentCreate(StudentBase):
    password: str

class StudentLogin(BaseModel):
    dorm_id: str
    password: str

class StudentOut(StudentBase):
    id: int
    credit_balance: int
    is_admin: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class MachineOut(BaseModel):
    id: int
    number: str
    status: str
    current_student_id: Optional[int]
    state_started_at: Optional[datetime]
    is_faulty: bool

    class Config:
        from_attributes = True

class NotificationOut(BaseModel):
    id: int
    type: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

class SessionOut(BaseModel):
    id: int
    machine_id: int
    started_at: datetime
    ended_at: Optional[datetime]
    credits_used: int
    status: str

    class Config:
        from_attributes = True

class TopUpRequest(BaseModel):
    student_id: int
    amount: int
