import requests

API_KEY = "b62bb571ff694a5ab8705ddaa88b21a2"

LAT = 11.6643
LON = 78.1460
RADIUS = 3000

url = "https://api.geoapify.com/v2/places"

params = {
    "categories": ",".join([
        "catering.restaurant",
        "catering.cafe",
        "catering.fast_food",
        "commercial.supermarket",
        "commercial.shopping_mall",
        "commercial.marketplace",
        "healthcare.hospital",
        "healthcare.pharmacy",
        "education.school",
        "education.college",
        "accommodation.hotel",
        "service.financial.bank",
        "service.financial.atm",
        "service.vehicle.fuel"
    ]),
    "filter": f"circle:{LON},{LAT},{RADIUS}",
    "limit": 100,
    "apiKey": API_KEY
}

response = requests.get(url, params=params, timeout=30)

print("Status Code:", response.status_code)

if response.status_code != 200:
    print(response.text)
    exit()

data = response.json()

print("Total Places:", len(data.get("features", [])))

for i, feature in enumerate(data.get("features", []), 1):

    prop = feature["properties"]

    print("=" * 60)
    print("No:", i)
    print("Name:", prop.get("name", "Unknown"))
    print("Category:", prop.get("categories"))
    print("Address:", prop.get("formatted"))
    print("Latitude:", prop.get("lat"))
    print("Longitude:", prop.get("lon"))
    print("Distance:", prop.get("distance"), "m")
    print("Website:", prop.get("website", "N/A"))
    print("Phone:", prop.get("contact", {}).get("phone", "N/A"))