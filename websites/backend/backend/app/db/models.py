from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    dorm_id = Column(String, unique=True, index=True)
    password_hash = Column(String)
    credit_balance = Column(Integer, default=10)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    sessions = relationship("Session", back_populates="student")

class Machine(Base):
    __tablename__ = "machines"

    id = Column(Integer, primary_key=True, index=True)
    number = Column(String, unique=True, index=True)  # M01 to M20
    status = Column(String, default="AVAILABLE") # AVAILABLE, RESERVED, IN_USE, FINISHED, ABANDONED, MAINTENANCE
    current_student_id = Column(Integer, ForeignKey("students.id"), nullable=True)
    state_started_at = Column(DateTime(timezone=True), nullable=True)
    is_faulty = Column(Boolean, default=False)

    sessions = relationship("Session", back_populates="machine")

class Session(Base):
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    machine_id = Column(Integer, ForeignKey("machines.id"))
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    ended_at = Column(DateTime(timezone=True), nullable=True)
    credits_used = Column(Integer, default=1)
    status = Column(String) # COMPLETED, ABORTED

    student = relationship("Student", back_populates="sessions")
    machine = relationship("Machine", back_populates="sessions")

class QueueEntry(Base):
    __tablename__ = "queue_entries"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    machine_id = Column(Integer, ForeignKey("machines.id"))
    joined_at = Column(DateTime(timezone=True), server_default=func.now())
    position = Column(Integer)
    status = Column(String) # WAITING, NOTIFIED, LEAVED

class FaultTicket(Base):
    __tablename__ = "fault_tickets"

    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(Integer, ForeignKey("machines.id"))
    fault_type = Column(String)
    flagged_at = Column(DateTime(timezone=True), server_default=func.now())
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String, default="OPEN") # OPEN, RESOLVED

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    type = Column(String)
    message = Column(String)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class CreditTransaction(Base):
    __tablename__ = "credit_transactions"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    amount = Column(Integer)
    type = Column(String) # DEDUCTION, TOPUP
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
