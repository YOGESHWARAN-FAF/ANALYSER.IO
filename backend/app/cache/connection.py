import os
import time
import json
import logging
from typing import Optional, Any

logger = logging.getLogger("cache")

class MemoryCache:
    """Fallback in-memory cache with TTL support."""
    def __init__(self):
        self._store = {}
        logger.warning("Using in-memory fallback cache. Redis is not configured or unavailable.")

    async def get(self, key: str) -> Optional[str]:
        if key not in self._store:
            return None
        val, expiry = self._store[key]
        if expiry and time.time() > expiry:
            del self._store[key]
            return None
        return val

    async def set(self, key: str, value: str, expire: Optional[int] = None) -> bool:
        expiry = time.time() + expire if expire else None
        self._store[key] = (value, expiry)
        return True

    async def delete(self, key: str) -> bool:
        if key in self._store:
            del self._store[key]
            return True
        return False

class RedisCache:
    """Standard Redis cache wrapper."""
    def __init__(self, url: str):
        import redis.asyncio as aioredis
        self.client = aioredis.from_url(url, decode_responses=True)

    async def get(self, key: str) -> Optional[str]:
        try:
            return await self.client.get(key)
        except Exception as e:
            logger.error(f"Redis get error: {e}")
            return None

    async def set(self, key: str, value: str, expire: Optional[int] = None) -> bool:
        try:
            await self.client.set(key, value, ex=expire)
            return True
        except Exception as e:
            logger.error(f"Redis set error: {e}")
            return False

    async def delete(self, key: str) -> bool:
        try:
            await self.client.delete(key)
            return True
        except Exception as e:
            logger.error(f"Redis delete error: {e}")
            return False

# Initialize Global Cache instance
cache = None
redis_url = os.getenv("REDIS_URL", "")

if redis_url:
    try:
        cache = RedisCache(redis_url)
    except Exception as e:
        logger.error(f"Failed to connect to Redis at {redis_url}: {e}")
        cache = MemoryCache()
else:
    cache = MemoryCache()

async def get_cache():
    return cache
