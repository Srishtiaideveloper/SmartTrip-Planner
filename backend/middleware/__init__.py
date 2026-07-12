"""
Rate limiting middleware for FastAPI using SlowAPI.
Protects auth endpoints from brute-force attacks.

Limits:
  - /api/auth/login:    5 requests per 15 minutes per IP
  - /api/auth/register: 5 requests per 15 minutes per IP
"""

from slowapi import Limiter
from slowapi.util import get_remote_address

# Create limiter instance — uses client IP as the key
limiter = Limiter(key_func=get_remote_address)
