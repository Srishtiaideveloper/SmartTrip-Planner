"""
Rate limiting middleware for FastAPI using SlowAPI.
Protects auth and AI endpoints from abuse.

Limits:
  - /api/auth/login:           5 requests per minute per IP
  - /api/auth/register:        5 requests per minute per IP
  - /api/ai/generate-itinerary: 10 requests per minute per IP
"""

from slowapi import Limiter
from slowapi.util import get_remote_address

# Create limiter instance — uses client IP as the key
limiter = Limiter(key_func=get_remote_address)
