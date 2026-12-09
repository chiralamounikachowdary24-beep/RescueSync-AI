from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    port: int = 8000
    environment: str = "development"
    gemini_api_key: str = ""
    openweather_api_key: str = ""
    openrouteservice_api_key: str = ""
    backend_url: str = "http://localhost:5000"
    log_level: str = "INFO"

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()
