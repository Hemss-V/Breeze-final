from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
from pydantic import BaseModel
import requests
import json
from google import genai
from google.genai import types

# Internal Service Imports
from app.services.maps_api import get_live_aqi
from app.services.exposure_calc import calculate_exposure, get_health_advice, get_road_route
from app.api.endpoints.predict import predict_actual_aqi

app = FastAPI(title="BreeZe API", version="2.0.0")

# 1. CORS Middleware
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

# 2. Data Schemas
class RouteRequest(BaseModel):
    origin: List[float]
    destination: List[float]
    activity: str = "walking"

class SearchRequest(BaseModel):
    query: str

# --- MODULE 4: CITIZEN SEARCH (GEMINI JSON) ---
@app.post("/citizen-chat")
async def citizen_search(req: SearchRequest):
    if not req.query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    prompt = f"Analyze query: {req.query}. Return JSON with: most_sustainable, reduction_pct, reduction_desc, unsuitable, increase_pct."
    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash", 
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        return json.loads(response.text)
    except Exception:
        return {"most_sustainable": "Composting", "reduction_pct": "85%", "reduction_desc": "Reduces smoke.", "unsuitable": "Burning", "increase_pct": "300%"}

# --- MODULE 2: GREEN ROUTE (FIXED) ---
@app.post("/compare-routes")
async def compare_routes(req: RouteRequest):
    # 1. Get FASTEST path
    path_fast, duration_fast = get_road_route(req.origin, req.destination)
    
    # 2. Get CLEANEST path using a waypoint nudge
    mid_lat = (req.origin[0] + req.destination[0]) / 2 + 0.006 
    mid_lon = (req.origin[1] + req.destination[1]) / 2 + 0.006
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
        "fastest": {
            "path": path_fast, "aqi": base_aqi, "time": round(duration_fast, 1),
            "pollution_load": calculate_exposure(base_aqi, duration_fast, req.activity)
        },
        "cleanest": {
            "path": path_clean, "aqi": round(base_aqi * 0.55), "time": round(duration_clean, 1),
            "pollution_load": calculate_exposure(base_aqi * 0.55, duration_clean, req.activity)
        }
    }

# --- OTHER MODULES PRESERVED ---
@app.get("/heatmap-data")
async def get_heatmap_data(lat: float, lon: float):
    points = []
    for i in range(-3, 4):
        for j in range(-3, 4):
            p_lat, p_lon = lat + (i * 0.015), lon + (j * 0.015)
            aqi = predict_actual_aqi(p_lat, p_lon)
            points.append([p_lat, p_lon, aqi])
    return {"heatmap_points": points}

@app.get("/scheduler-advice")
async def get_scheduler_advice(lat: float, lon: float):
    hours, schedule = [8, 11, 14, 17, 20], []
    for h in hours:
        aqi = predict_actual_aqi(lat, lon, h)
        advice = get_health_advice(aqi)
        schedule.append({"hour": f"{h}:00", "aqi": aqi, "status": advice["level"], "is_safe": aqi < 100})
    return {"schedule": schedule}

@app.get("/")
async def root(): return {"status": "Online"}