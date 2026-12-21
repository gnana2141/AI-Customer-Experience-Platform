"""Vercel FastAPI entry point. Database migrations and seeding run separately."""
from backend.app.main import app

__all__ = ["app"]
