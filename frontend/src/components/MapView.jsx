import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import axios from 'axios';
import { Search, Navigation, MapPin, Loader2 } from 'lucide-react';

// Marker Fixes
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({ iconUrl: markerIcon, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

function ChangeView({ center }) {
  const map = useMap();
  if (center) map.setView(center, 13);
  return null;
}

export default function MapView({ onRouteDataReceived, selectedType }) {
  const [startPos, setStartPos] = useState([13.0827, 80.2707]);
  const [endPos, setEndPos] = useState(null);
  const [selectionMode, setSelectionMode] = useState('start');
  const [searchText, setSearchText] = useState("");
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(false);

  function MapEvents() {
    useMapEvents({
      click: (e) => {
        const { lat, lng } = e.latlng;
        if (selectionMode === 'start') setStartPos([lat, lng]);
        else setEndPos([lat, lng]);
      },
    });
    return null;
  }

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchText) return;
    try {
      const res = await axios.get(`https://nominatim.openstreetmap.org/search?format=json&q=${searchText}`);
      if (res.data.length > 0) {
        const newCoords = [parseFloat(res.data[0].lat), parseFloat(res.data[0].lon)];
        if (selectionMode === 'start') setStartPos(newCoords);
        else setEndPos(newCoords);
        setSearchText(""); 
      }
    } catch (err) { alert("Location not found"); }
  };

  const findRoutes = async () => {
    if (!endPos) return alert("Please select a destination first!");
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/compare-routes', {
        origin: startPos,
        destination: endPos
      });
      
      setRoutes([
        { type: 'fastest', color: '#3b82f6', positions: res.data.fastest.path },
        { type: 'cleanest', color: '#10b981', positions: res.data.cleanest.path }
      ]);
      
      onRouteDataReceived(res.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  return (
    <div className="relative w-full space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between bg-white p-4 rounded-[2rem] border shadow-sm">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2 min-w-[250px]">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3 text-gray-400" size={18} />
            <input 
              className="w-full pl-11 pr-4 py-2.5 bg-gray-50 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-green-500"
              placeholder={`Search for ${selectionMode}...`}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
          <button type="submit" className="bg-gray-800 text-white px-4 py-2 rounded-xl text-sm font-bold tracking-tight">Go</button>
        </form>

        <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl">
          <button onClick={() => setSelectionMode('start')} className={`px-4 py-2 rounded-lg text-xs font-bold ${selectionMode === 'start' ? 'bg-white shadow-sm' : ''}`}>Start</button>
          <button onClick={() => setSelectionMode('end')} className={`px-4 py-2 rounded-lg text-xs font-bold ${selectionMode === 'end' ? 'bg-white shadow-sm' : ''}`}>End</button>
        </div>

        <button onClick={findRoutes} disabled={loading} className="bg-green-600 text-white px-8 py-2.5 rounded-2xl text-sm font-black disabled:opacity-50">
          {loading ? <Loader2 className="animate-spin" size={18} /> : "Find Route"}
        </button>
      </div>

      <div className="h-[480px] w-full rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-white">
        <MapContainer center={startPos} zoom={13} className="h-full w-full">
          <ChangeView center={startPos} />
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapEvents />
          
          <Marker position={startPos} />
          {endPos && <Marker position={endPos} />}

          {/* TOGGLE LOGIC: Initial both, then toggle based on card click */}
          {routes
            .filter(r => !selectedType || r.type === selectedType) 
            .map((r, i) => (
              <Polyline 
                key={i} 
                positions={r.positions} 
                pathOptions={{
                  color: r.color,
                  weight: 5,
                  opacity: 1,
                  lineJoin: 'round'
                }} 
              />
            ))}
        </MapContainer>
      </div>
    </div>
  );
}