from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# -------------------------------------------------------------------
# Database configuration
# -------------------------------------------------------------------

# For SQLite (local development)
DATABASE_URL = "sqlite:///./api_tool.db"

# If you want PostgreSQL instead, uncomment and adjust:
# DATABASE_URL = "postgresql://user:password@localhost:5432/api_tool"

# -------------------------------------------------------------------
# Engine and Session
# -------------------------------------------------------------------

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# -------------------------------------------------------------------
# Base class for models
# -------------------------------------------------------------------

Base = declarative_base()