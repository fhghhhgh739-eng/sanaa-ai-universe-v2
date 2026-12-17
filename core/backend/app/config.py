from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_env: str = "development"
    app_secret: str = "change-me"
    database_url: str = "sqlite:///./sanaa.db"
    openai_api_key: str = ""
    openai_model: str = "gpt-5"
    learning_enabled: bool = False
    learning_interval_hours: int = 24
    max_learning_topics_per_run: int = 3
    learning_topics: str = "AI safety,Python programming,mathematics,defensive cybersecurity"
    cors_origins: str = "http://localhost:3000"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
