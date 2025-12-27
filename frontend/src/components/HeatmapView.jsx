import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css'; // MUST IMPORT THIS
import 'leaflet.heat'; 
import axios from 'axios';
import { Search, Loader2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

function HeatmapLayer({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !points || points.length === 0) return;
    const heatLayer = L.heatLayer(points, {
      radius: 40, blur: 25, max: 1.0,
      gradient: { 0.4: 'blue', 0.6: 'lime', 0.8: 'yellow', 1.0: 'red' }
    }).addTo(map);
    return () => map.removeLayer(heatLayer);
  }, [map, points]);
  return null;
}

export default function HeatmapView() {
  const [data, setData] = useState({ aqi: 0, trend: [], points: [] });
  const [search, setSearch] = useState({ location: "Chennai", time: "12:00" });
  const [center, setCenter] = useState([13.0827, 80.2707]);
  const [loading, setLoading] = useState(false);

  const fetchDetails = async (lat, lon) => {
    setLoading(true);
    try {
      const [detailRes, mapRes] = await Promise.all([
        axios.get(`http://localhost:8000/heatmap-detail?lat=${lat}&lon=${lon}&travel_time=${search.time}`),
        axios.get(`http://localhost:8000/heatmap-data?lat=${lat}&lon=${lon}`)
      ]);
      setData({ ...detailRes.data, points: mapRes.data.heatmap_points });
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const geo = await axios.get(`https://nominatim.openstreetmap.org/search?format=json&q=${search.location}`, {
      headers: { 'User-Agent': 'BreeZe-App/1.0' }
    });
    if (geo.data[0]) {
      const pos = [parseFloat(geo.data[0].lat), parseFloat(geo.data[0].lon)];
      setCenter(pos);
      fetchDetails(pos[0], pos[1]);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSearch} className="flex gap-4 bg-white p-6 rounded-[2rem] shadow-sm">
        <input className="flex-1 p-3 bg-gray-50 rounded-2xl outline-none" placeholder="Enter Location" 
               onChange={e => setSearch({...search, location: e.target.value})} />
        <input type="time" className="p-3 bg-gray-50 rounded-2xl outline-none" 
               onChange={e => setSearch({...search, time: e.target.value})} />
        <button className="bg-green-600 text-white px-8 rounded-2xl font-black">Analyze</button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* FIX: Height must be explicitly set on this container */}
        <div className="h-[450px] rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-white relative">
          {loading && <div className="absolute inset-0 z-[1000] bg-white/60 flex items-center justify-center"><Loader2 className="animate-spin" /></div>}
          <MapContainer center={center} zoom={11} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <HeatmapLayer points={data.points} />
          </MapContainer>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] shadow-lg border border-gray-100 h-[450px]">
          <h3 className="text-xl font-black mb-6">24-Hour AQI Trend</h3>
          <ResponsiveContainer width="100%" height="80%">
            <LineChart data={data.trend}>
              <XAxis dataKey="time" hide />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="aqi" stroke="#10b981" strokeWidth={4} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}