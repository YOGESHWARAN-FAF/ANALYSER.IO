import os
import logging
import httpx
import asyncio
from typing import Dict, Any, List

logger = logging.getLogger("apify_service")

async def fetch_apify_businesses(category: str, latitude: float, longitude: float, radius_km: float, max_places: int = 15) -> List[Dict[str, Any]]:
    """
    Fetch business data using Apify Google Maps Scraper Actor (compass/crawler-google-places).
    Calls the synchronous execution endpoint:
    POST https://api.apify.com/v2/acts/compass~crawler-google-places/run-sync-get-dataset-items?token={token}
    """
    token = os.getenv("APIFY_API_TOKEN", "").strip()
    if not token:
        logger.error("APIFY_API_TOKEN is not configured in the environment.")
        raise ValueError("APIFY_API_TOKEN is not configured. Please add it to your environment variables.")

    actor_id = os.getenv("APIFY_ACTOR_ID", "compass~crawler-google-places")
    url = f"https://api.apify.com/v2/acts/{actor_id}/run-sync-get-dataset-items?token={token}"

    # As per user comments, search limit is 15 places to save API tokens.
    run_input = {
        "searchStringsArray": [category],
        "maxCrawledPlacesPerSearch": max_places,
        "language": "en",
        "scrapePlaceDetails": True,
        "customGeolocation": {
            "type": "Point",
            "coordinates": [longitude, latitude],  # GeoJSON coordinate order: [longitude, latitude]
            "radiusKm": radius_km
        }
    }

    # Print input request for transparency
    print("\n" + "="*30 + " APIFY REQUEST " + "="*30)
    print(f"URL: {url}")
    print(f"Actor: {actor_id}")
    print(f"Category: {category}")
    print(f"Coordinates: [{longitude}, {latitude}]")
    print(f"Radius: {radius_km} km")
    print(f"Max Results Limit: 15")
    print("=" * 75 + "\n")

    max_retries = 3
    for attempt in range(max_retries):
        try:
            logger.info(f"Apify call attempt {attempt + 1}/{max_retries}...")
            # We set a high timeout (300 seconds) since Google Maps Scraper can take time to run and finish.
            async with httpx.AsyncClient(timeout=300.0) as client:
                resp = await client.post(url, json=run_input)

            print("\n" + "="*30 + f" APIFY RESPONSE (Attempt {attempt+1}, Status: {resp.status_code}) " + "="*30)
            if resp.status_code in (200, 201):
                items = resp.json()
                print(f"Successfully retrieved {len(items)} business records from Google Maps.")
                print("=" * 75 + "\n")
                return items
            else:
                err_text = resp.text
                print(f"API Error Response: {err_text}")
                print("=" * 75 + "\n")
                logger.error(f"[Apify API] Error {resp.status_code}: {err_text}")
        except Exception as exc:
            print("\n" + "="*30 + f" APIFY EXCEPTION (Attempt {attempt+1}) " + "="*30)
            print(f"Exception: {exc}")
            print("=" * 75 + "\n")
            logger.error(f"[Apify API] Exception during attempt {attempt + 1}: {exc}")

        if attempt < max_retries - 1:
            await asyncio.sleep(2 ** attempt)

    logger.error("[Apify API] Failed to fetch businesses after all retries.")
    return []


async def fetch_apify_nearby_places(latitude: float, longitude: float, radius_km: float) -> List[Dict[str, Any]]:
    """
    Fetch nearby important supporting places (schools, colleges, universities, hospitals, banks, shopping areas, bus/railway stations)
    using the Apify Google Maps Scraper.
    """
    token = os.getenv("APIFY_API_TOKEN", "").strip()
    if not token:
        logger.error("APIFY_API_TOKEN is not configured in the environment.")
        raise ValueError("APIFY_API_TOKEN is not configured. Please add it to your environment variables.")

    actor_id = os.getenv("APIFY_ACTOR_ID", "compass~crawler-google-places")
    url = f"https://api.apify.com/v2/acts/{actor_id}/run-sync-get-dataset-items?token={token}"

    # Search categories: Schools, Colleges, Universities, Hospitals, Banks, Shopping areas, Bus stations, Railway stations
    queries = ["school", "college", "university", "hospital", "bank", "shopping area", "bus station", "railway station"]

    run_input = {
        "searchStringsArray": queries,
        "maxCrawledPlacesPerSearch": 1,
        "language": "en",
        "scrapePlaceDetails": True,
        "customGeolocation": {
            "type": "Point",
            "coordinates": [longitude, latitude],
            "radiusKm": radius_km
        }
    }

    print("\n" + "="*30 + " APIFY NEARBY PLACES REQUEST " + "="*30)
    print(f"URL: {url}")
    print(f"Categories: {queries}")
    print(f"Coordinates: [{longitude}, {latitude}]")
    print(f"Radius: {radius_km} km")
    print("=" * 75 + "\n")

    max_retries = 3
    for attempt in range(max_retries):
        try:
            logger.info(f"Apify call (nearby places) attempt {attempt + 1}/{max_retries}...")
            async with httpx.AsyncClient(timeout=300.0) as client:
                resp = await client.post(url, json=run_input)

            print("\n" + "="*30 + f" APIFY NEARBY RESPONSE (Attempt {attempt+1}, Status: {resp.status_code}) " + "="*30)
            if resp.status_code in (200, 201):
                items = resp.json()
                print(f"Successfully retrieved {len(items)} nearby places from Google Maps.")
                print("=" * 75 + "\n")
                return items
            else:
                err_text = resp.text
                print(f"API Error Response: {err_text}")
                print("=" * 75 + "\n")
                logger.error(f"[Apify API] Error {resp.status_code}: {err_text}")
        except Exception as exc:
            print("\n" + "="*30 + f" APIFY EXCEPTION (Attempt {attempt+1}) " + "="*30)
            print(f"Exception: {exc}")
            print("=" * 75 + "\n")
            logger.error(f"[Apify API] Exception during attempt {attempt + 1}: {exc}")

        if attempt < max_retries - 1:
            await asyncio.sleep(2 ** attempt)

    logger.error("[Apify API] Failed to fetch nearby places after all retries.")
    return []


async def fetch_apify_commercial_rentals(latitude: float, longitude: float, radius_km: float, category: str = "Commercial", location_name: str = "Salem") -> List[Dict[str, Any]]:
    """
    Fetch category-specific commercial rental properties, retail spaces, office spaces, and shops for rent
    near target coordinates using Apify Google Maps Scraper.
    """
    token = os.getenv("APIFY_API_TOKEN", "").strip()
    loc_clean = location_name.split(',')[0].strip() if location_name else "Salem"
    cat_lower = category.lower()

    if any(k in cat_lower for k in ["gym", "fitness", "workout"]):
        queries = [
            f"gym space for rent in {loc_clean}",
            f"fitness center for rent in {loc_clean}",
            f"commercial hall for rent in {loc_clean}"
        ]
    elif any(k in cat_lower for k in ["office", "corporate", "co-working", "it"]):
        queries = [
            f"office space for rent in {loc_clean}",
            f"commercial office building for rent in {loc_clean}",
            f"it park office for rent in {loc_clean}"
        ]
    elif any(k in cat_lower for k in ["bakery", "tea", "coffee", "cafe", "restaurant", "food"]):
        queries = [
            f"{category} space for rent in {loc_clean}",
            f"restaurant property for rent in {loc_clean}",
            f"food outlet commercial shop for rent in {loc_clean}"
        ]
    elif any(k in cat_lower for k in ["salon", "spa", "beauty"]):
        queries = [
            f"salon space for rent in {loc_clean}",
            f"commercial shop for rent in {loc_clean}"
        ]
    else:
        queries = [
            f"{category} commercial space for rent in {loc_clean}",
            f"commercial shop for rent in {loc_clean}",
            f"retail space for rent in {loc_clean}"
        ]

    if not token:
        logger.warning("APIFY_API_TOKEN is not configured. Returning category-aware search structure.")
        return []

    actor_id = os.getenv("APIFY_ACTOR_ID", "compass~crawler-google-places")
    url = f"https://api.apify.com/v2/acts/{actor_id}/run-sync-get-dataset-items?token={token}"

    run_input = {
        "searchStringsArray": queries,
        "maxCrawledPlacesPerSearch": 4,
        "language": "en",
        "scrapePlaceDetails": True,
        "customGeolocation": {
            "type": "Point",
            "coordinates": [longitude, latitude],
            "radiusKm": radius_km
        }
    }

    print("\n" + "="*30 + " APIFY RENTAL PROPERTIES REQUEST " + "="*30)
    print(f"URL: {url}")
    print(f"Queries: {queries}")
    print(f"Coordinates: [{longitude}, {latitude}]")
    print(f"Radius: {radius_km} km")
    print("=" * 75 + "\n")

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(url, json=run_input)
            if resp.status_code in (200, 201):
                items = resp.json()
                print(f"Successfully retrieved {len(items)} rental items from Google Maps.")
                return items
    except Exception as exc:
        logger.warning(f"[Apify Commercial Rentals] Fast timeout/fallback notice: {exc}")

    return []


