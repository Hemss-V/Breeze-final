import React, { useState } from 'react';
import axios from 'axios';
import { Clock, MapPin, Loader2, Footprints, ShoppingBag, Car, Bike, MessageSquare, AlertTriangle, CheckCircle } from 'lucide-react';

export default function Scheduler() {
  const [formData, setFormData] = useState({ 
    location: "", 
    time: "18:00", 
    activity: "Jogging",
    notes: "" // New state field
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const activities = [
    { name: 'Jogging', icon: <Footprints size={18} /> },
    { name: 'Shopping', icon: <ShoppingBag size={18} /> },
    { name: 'Cycling', icon: <Bike size={18} /> },
    { name: 'Evening Drive', icon: <Car size={18} /> },
  ];

  const handlePlan = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/scheduler-advice', formData);
      setResult(res.data);
    } catch (err) { alert("Could not get advice"); }
    setLoading(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100">
        <h2 className="text-2xl font-black text-gray-800 mb-6 flex items-center gap-2">
          <Clock className="text-green-600" /> Plan Your Outdoor Activity
        </h2>
        
        <form onSubmit={handlePlan} className="space-y-6">
          {/* Activity Selection */}
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">Select Activity</p>
            <div className="flex flex-wrap gap-2">
              {activities.map((act) => (
                <button
                  key={act.name}
                  type="button"
                  onClick={() => setFormData({...formData, activity: act.name})}
                  className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition-all border-2 ${
                    formData.activity === act.name 
                    ? 'bg-green-600 text-white border-green-600 shadow-lg' 
                    : 'bg-white text-gray-500 border-gray-100'
                  }`}
                >
                  {act.icon} {act.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
               <MapPin className="absolute left-4 top-4 text-gray-400" size={18} />
               <input 
                className="w-full pl-12 p-4 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold"
                placeholder="Where? (e.g. Velachery)"
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
              />
            </div>
            <input 
              type="time"
              className="p-4 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-700"
              value={formData.time}
              onChange={(e) => setFormData({...formData, time: e.target.value})}
            />
          </div>

          {/* New Personal Context Field */}
          <div className="relative">
            <MessageSquare className="absolute left-4 top-4 text-gray-400" size={18} />
            <textarea 
              className="w-full pl-12 p-4 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold min-h-[100px]"
              placeholder="Any special notes? (e.g. 'I have asthma', 'Traveling with children', 'Avoid heavy traffic')"
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
            />
          </div>
          
          <button type="submit" className="w-full bg-green-600 text-white py-4 rounded-2xl font-black hover:bg-green-700 transition flex items-center justify-center gap-2">
            {loading ? <Loader2 className="animate-spin" /> : "Generate Personal Advice"}
          </button>
        </form>
      </div>

      {result && (
        <div className="animate-in slide-in-from-bottom-4 duration-500">
           {/* (Same Result UI as before, it will now show the personalized AI advice) */}
           <div className={`p-8 rounded-[2.5rem] border-4 ${result.aqi > 100 ? 'border-red-100 bg-red-50' : 'border-green-100 bg-green-50'}`}>
            <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Personalized AQI Impact</p>
                <h3 className="text-5xl font-black text-gray-900">{result.aqi}</h3>
              </div>
              {result.aqi > 100 ? <AlertTriangle size={48} className="text-red-500" /> : <CheckCircle size={48} className="text-green-500" />}
            </div>
            <div className="space-y-4">
              <div className="bg-white/60 p-4 rounded-2xl">
                <p className="text-xs font-bold text-gray-500 uppercase">AI Evaluation for: {formData.activity}</p>
                <p className="text-lg font-bold text-gray-800">{result.advice.status}</p>
              </div>
              <div className="p-4 bg-white/40 rounded-2xl border border-white">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Context-Aware Analysis</p>
                  <p className="text-sm text-gray-700 leading-tight">{result.advice.analysis}</p>
              </div>
              <div className="p-4 bg-green-600 text-white rounded-2xl">
                  <p className="text-[10px] font-bold text-green-100 uppercase">BreeZe AI Suggestion</p>
                  <p className="text-sm font-bold leading-tight">{result.advice.alternative}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}