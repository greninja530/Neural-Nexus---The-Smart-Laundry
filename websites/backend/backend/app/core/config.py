import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "SpinSync API"
    SECRET_KEY: str = "supersecretkey_change_in_production_123!"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 1 week
    
    # DB Settings
    DATABASE_URL: str = "sqlite+aiosqlite:///./spinsync.db"
    REDIS_URL: str = "redis://localhost:6379/0" # Unused for now

    class Config:
        case_sensitive = True

settings = Settings()
