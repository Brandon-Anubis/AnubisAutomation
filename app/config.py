from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite+aiosqlite:///./taskautomation.db"
    SECRET_KEY: str = "dev-secret-key-change-in-production-12345678901234567890"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    class Config:
        env_file = ".env"
        case_sensitive = True
    
    @property
    def async_database_url(self) -> str:
        """Convert DATABASE_URL to async format for asyncpg."""
        if self.DATABASE_URL.startswith("postgresql://"):
            url = self.DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)
            if "sslmode=" in url:
                url = url.replace("sslmode=", "ssl=")
            return url
        return self.DATABASE_URL


settings = Settings()
