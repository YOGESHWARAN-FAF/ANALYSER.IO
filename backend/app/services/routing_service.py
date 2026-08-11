import math
import logging
import httpx
import asyncio
from typing import Dict, Any, List, Tuple, Optional

logger = logging.getLogger("routing_service")

# In-memory route cache
_ROUTE_CACHE: Dict[str, Dict[str, Any]] = {}

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate Haversine straight-line distance in km."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))

def _get_cache_key(lat1: float, lon1: float, lat2: float, lon2: float, mode: str = "driving") -> str:
    return f"route:{round(lat1, 4)}:{round(lon1, 4)}:{round(lat2, 4)}:{round(lon2, 4)}:{mode}"

async def get_osrm_route(lat1: float, lon1: float, lat2: float, lon2: float, mode: str = "driving") -> Dict[str, Any]:
    """
    Query OSRM (Open Source Routing Machine) to get actual road distance, travel time, and route geometry.
    Returns dict:
      {
        "straight_distance": float (km),
        "road_distance": float (km),
        "travel_time": float (minutes),
        "route_geometry": [[lat, lon], ...]
      }
    """
    straight_km = haversine_distance(lat1, lon1, lat2, lon2)
    cache_key = _get_cache_key(lat1, lon1, lat2, lon2, mode)

    if cache_key in _ROUTE_CACHE:
        return _ROUTE_CACHE[cache_key]

    # OSRM expects coordinates as: longitude,latitude
    endpoints = [
        f"http://router.project-osrm.org/route/v1/driving/{lon1},{lat1};{lon2},{lat2}?overview=full&geometries=geojson",
        f"https://routing.openstreetmap.de/routed-car/route/v1/driving/{lon1},{lat1};{lon2},{lat2}?overview=full&geometries=geojson"
    ]

    headers = {"User-Agent": "MarketGapFinder/2.0 (contact@marketgapfinder.com)"}

    for url in endpoints:
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                resp = await client.get(url, headers=headers)
                if resp.status_code == 200:
                    data = resp.json()
                    if data.get("code") == "Ok" and data.get("routes"):
                        route = data["routes"][0]
                        distance_meters = route.get("distance", straight_km * 1000)
                        duration_seconds = route.get("duration", (straight_km / 25.0) * 3600)
                        
                        raw_coords = route.get("geometry", {}).get("coordinates", [])
                        # GeoJSON coordinates are [lon, lat], flip to [lat, lon] for Leaflet
                        leaflet_coords = [[coord[1], coord[0]] for coord in raw_coords]
                        
                        if not leaflet_coords:
                            leaflet_coords = [[lat1, lon1], [lat2, lon2]]

                        res = {
                            "straight_distance": round(straight_km, 3),
                            "road_distance": round(distance_meters / 1000.0, 3),
                            "travel_time": round(duration_seconds / 60.0, 1),
                            "route_geometry": leaflet_coords
                        }
                        _ROUTE_CACHE[cache_key] = res
                        return res
        except Exception as e:
            logger.debug(f"[OSRM Route] Endpoint {url} failed: {e}")

    # Fallback to circuity factor calculation if OSRM endpoints are unreachable
    road_km = round(straight_km * 1.25, 3)
    duration_min = round((road_km / 25.0) * 60.0, 1) # assuming 25 km/h average urban speed
    res = {
        "straight_distance": round(straight_km, 3),
        "road_distance": road_km,
        "travel_time": duration_min,
        "route_geometry": [[lat1, lon1], [lat2, lon2]]
    }
    _ROUTE_CACHE[cache_key] = res
    return res
