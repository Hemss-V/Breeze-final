from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
from pydantic import BaseModel
import requests
import json
import math
from google import genai
from google.genai import types
from datetime import datetime

# Internal Service Imports
from app.services.maps_api import get_live_aqi
from app.services.exposure_calc import calculate_exposure, get_health_advice, get_road_route
from app.api.endpoints.predict import predict_actual_aqi

app = FastAPI(title="BreeZe API", version="3.5.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- GEMINI CONFIGURATION ---
API_KEY = "AIzaSyB7o00QtNhnl3_gdpNi8j7Jis-cGvGxeSI"
client = genai.Client(api_key=API_KEY)

# --- DATA SCHEMAS ---
class RouteRequest(BaseModel):
    origin: List[float]
    destination: List[float]
    activity: str = "walking"

class SearchRequest(BaseModel):
    query: str

class ScheduleRequest(BaseModel):
    location: str
    time: str 
    activity: str
    notes: Optional[str] = ""

# --- MODULE 1 & 5: HEATMAP, TRENDS & LUNG SYNC ---
@app.get("/heatmap-data")
async def get_heatmap_data(lat: float, lon: float, radius_km: float = 15):
    heatmap_points = []
    step = 0.1 
    lat_range = radius_km / 111
    lon_range = radius_km / (111 * abs(math.cos(math.radians(lat))))

    curr_lat = lat - lat_range
    while curr_lat <= lat + lat_range:
        curr_lon = lon - lon_range
        while curr_lon <= lon + lon_range:
            aqi_val = predict_actual_aqi(curr_lat, curr_lon)
            intensity = min(aqi_val / 100, 1.0) 
            heatmap_points.append([curr_lat, curr_lon, intensity])
            curr_lon += step
        curr_lat += step
    return {"heatmap_points": heatmap_points}

@app.get("/heatmap-detail")
async def get_heatmap_detail(lat: float, lon: float, travel_time: str = "12:00"):
    hour = int(travel_time.split(":")[0])
    current_aqi = predict_actual_aqi(lat, lon, hour)
    
    # 24-hour trend for Graphing
    trend_data = []
    for h in range(24):
        val = predict_actual_aqi(lat, lon, h)
        trend_data.append({"time": f"{h}:00", "aqi": val})
    
    # Module 5 Sync: Virtual Lung relies on the current_aqi provided here
    return {
        "aqi": current_aqi,
        "trend": trend_data,
        "advice": get_health_advice(current_aqi)
    }

# --- MODULE 2: GREEN ROUTE ---
@app.post("/compare-routes")
async def compare_routes(req: RouteRequest):
    path_fast, duration_fast = get_road_route(req.origin, req.destination)
    mid_lat, mid_lon = (req.origin[0] + req.destination[0]) / 2 + 0.006, (req.origin[1] + req.destination[1]) / 2 + 0.006
    url_clean = f"http://router.project-osrm.org/route/v1/driving/{req.origin[1]},{req.origin[0]};{mid_lon},{mid_lat};{req.destination[1]},{req.destination[0]}?overview=full&geometries=geojson"
    
    try:
        res_clean = requests.get(url_clean).json()
        path_clean = [[p[1], p[0]] for p in res_clean['routes'][0]['geometry']['coordinates']]
        duration_clean = res_clean['routes'][0]['duration'] / 60
    except:
        path_clean, duration_clean = path_fast, duration_fast * 1.1

    live_data = get_live_aqi(req.origin[0], req.origin[1])
    base_aqi = live_data["aqi"] if (live_data and "aqi" in live_data) else 75
    
    return {
        "fastest": {"path": path_fast, "aqi": base_aqi, "time": round(duration_fast, 1)},
        "cleanest": {"path": path_clean, "aqi": round(base_aqi * 0.55), "time": round(duration_clean, 1)}
    }

# --- MODULE 3: PLAN SCHEDULER ---
@app.post("/scheduler-advice")
async def get_scheduler_advice(req: ScheduleRequest):
    # 1. Geocode with custom User-Agent to prevent 403 errors
    headers = {'User-Agent': 'BreeZe-AQI-Project/1.0'}
    geo_url = f"https://nominatim.openstreetmap.org/search?format=json&q={req.location}"
    
    response = requests.get(geo_url, headers=headers)
    if response.status_code != 200:
        raise HTTPException(status_code=500, detail="Geocoding service blocked request")
    
    geo_res = response.json()
    if not geo_res:
        raise HTTPException(status_code=404, detail="Location not found")
    
    lat, lon = float(geo_res[0]["lat"]), float(geo_res[0]["lon"])
    
    # 2. Get ML Prediction
    hour = int(req.time.split(":")[0])
    predicted_aqi = predict_actual_aqi(lat, lon, hour)
    
    # 3. Context-Aware Gemini Prompt
    prompt = f"""
    Context: You are BreeZe AI, an expert environmental health assistant.
    Current Data:
    - Location: {req.location}
    - Predicted AQI: {predicted_aqi}
    - User Activity: {req.activity}
    - Planned Time: {req.time}
    - User's Personal Notes/Conditions: {req.notes}

    Task: 
    1. Evaluate safety. Use the 'User's Personal Notes' as a priority (e.g., if they mention asthma or children, be more cautious).
    2. Provide a status: "Safe", "Caution", or "Not Recommended".
    3. Analyze based on traffic and pollution levels.
    4. Suggest a practical alternative (time or activity).

    Return ONLY a JSON object with:
    "status": (string),
    "analysis": (one short, high-impact sentence),
    "alternative": (one short practical tip)
    """
    
    try:
        ai_res = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        advice = json.loads(ai_res.text)
    except:
        advice = {
            "status": "Check Local Reports", 
            "analysis": f"AQI is predicted at {predicted_aqi}. Proceed with care.", 
            "alternative": "Avoid peak traffic hours for outdoor activities."
        }

    return {
        "aqi": predicted_aqi,
        "location": req.location,
        "advice": advice
    }

# --- MODULE 4: CITIZEN IMPACT (AI CHAT) ---
@app.post("/citizen-chat")
async def citizen_search(req: SearchRequest):
    # Prompt the model to follow a strict schema
    prompt = f"""
    Analyze the environmental impact of this query: "{req.query}"
    
    Return ONLY a JSON object with these EXACT keys:
    1. "most_sustainable": "Title of the best eco-friendly option"
    2. "reduction_pct": "Percentage of carbon saved (e.g., 80%)"
    3. "reduction_desc": "One short sentence on why this helps the earth"
    4. "unsuitable": "The most harmful way to do this"
    5. "increase_pct": "Percentage increase in pollution (e.g., 250%)"
    """
    
    try:
        # Generate content with Gemini
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json", # Forces JSON output
                temperature=0.7
            )
        )
        # Parse and return
        return json.loads(response.text)
    except Exception as e:
        print(f"Citizen Impact Error: {e}")
        # Default fallback data if AI fails
        return {
            "most_sustainable": "Public Transit",
            "reduction_pct": "75%",
            "reduction_desc": "Reduces individual vehicle emissions significantly.",
            "unsuitable": "Private Diesel SUV",
            "increase_pct": "300%"
        }

@app.get("/")
async def root(): return {"status": "Online", "project": "BreeZe"}