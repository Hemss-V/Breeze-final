import React, { useState } from 'react';
import Header from './components/Header';
import MapView from './components/MapView';
import HeatmapView from './components/HeatmapView';
import Scheduler from './components/Scheduler';
import CitizenResponsibility from './components/CitizenResponsibility';
import RouteCard from './components/RouteCard'; // Ensure this matches your component name
import { Map, Wind, Calendar, Users, Activity, Clock, Gauge } from 'lucide-react';

export default function App() {
  const [activeModule, setActiveModule] = useState('routing');
  const [routeData, setRouteData] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState('cleanest');

  const menu = [
    { id: 'routing', name: 'Green Route', icon: <Map size={18}/> },
    { id: 'heatmap', name: 'ML Heatmap', icon: <Wind size={18}/> },
    { id: 'scheduler', name: 'Plan Scheduler', icon: <Calendar size={18}/> },
    { id: 'impact', name: 'Citizen Impact', icon: <Users size={18}/> },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col overflow-hidden">
      <Header />
      
      <div className="flex flex-1 overflow-hidden">
        <aside className="w-64 bg-white border-r border-gray-200 flex flex-col p-6 shadow-sm z-10">
          <div className="mb-10">
            <h1 className="text-3xl font-black text-green-600 tracking-tighter italic">BreeZe</h1>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">AI Urban Intelligence</p>
          </div>
          
          <nav className="flex-1 space-y-3">
            {menu.map(item => (
              <button
                key={item.id}
                onClick={() => setActiveModule(item.id)}
                className={`w-full flex items-center gap-3 px-5 py-4 rounded-[1.5rem] text-sm font-black transition-all ${
                  activeModule === item.id 
                    ? 'bg-green-600 text-white shadow-xl shadow-green-100 scale-105' 
                    : 'text-gray-500 hover:bg-slate-50'
                }`}
              >
                {item.icon} {item.name}
              </button>
            ))}
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto p-8 bg-slate-50">
          <div className="max-w-5xl mx-auto pb-20">
            {activeModule === 'routing' && (
              <div className="space-y-8 animate-in fade-in duration-700">
                <MapView 
                  onRouteDataReceived={setRouteData} 
                  selectedType={selectedRoute} 
                />
                
                {/* Route Comparison Cards */}
                {routeData && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-top-4 duration-500">
                    <RouteCard 
                      type="fastest"
                      time={routeData.fastest.time}
                      aqi={routeData.fastest.aqi}
                      selected={selectedRoute === 'fastest'}
                      onClick={() => setSelectedRoute('fastest')}
                    />
                    <RouteCard 
                      type="cleanest"
                      time={routeData.cleanest.time}
                      aqi={routeData.cleanest.aqi}
                      selected={selectedRoute === 'cleanest'}
                      onClick={() => setSelectedRoute('cleanest')}
                    />
                  </div>
                )}
                
                {/* Visual Legend */}
                <div className="bg-white p-6 rounded-3xl border border-gray-100 flex justify-around items-center shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-1.5 rounded-full bg-blue-500 opacity-60" />
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-tighter">Fastest Route (OSRM)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-2.5 rounded-full bg-green-500" />
                    <span className="text-xs font-bold text-gray-700 uppercase tracking-tighter italic">Green Detox Path</span>
                  </div>
                </div>
              </div>
            )}

            {activeModule === 'heatmap' && <HeatmapView />}
            {activeModule === 'scheduler' && <Scheduler />}
            {activeModule === 'impact' && <CitizenResponsibility />}
          </div>
        </main>
      </div>
    </div>
  );
}