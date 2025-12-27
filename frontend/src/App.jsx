import React, { useState } from 'react';
import Header from './components/Header';
import MapView from './components/MapView'; // Module 2
import HeatmapView from './components/HeatmapView'; // Module 1
import Scheduler from './components/Scheduler'; // Module 3
import CitizenResponsibility from './components/CitizenResponsibility'; // Module 4
import RouteCard from './components/RouteCard'; // Module 2 Helper
import LungAQI from "./components/LungAQI"; // Module 5 (New)
import { Map, Wind, Calendar, Users, Activity } from 'lucide-react';

export default function App() {
  const [activeModule, setActiveModule] = useState('routing');
  const [routeData, setRouteData] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null); // Set to null initially to show both routes on map
  
  // State for the Virtual Lung (Module 5)
  const [currentAqi, setCurrentAqi] = useState(75);

  const menu = [
    { id: 'routing', name: 'Green Route', icon: <Map size={18}/> },
    { id: 'heatmap', name: 'ML Heatmap', icon: <Wind size={18}/> },
    { id: 'scheduler', name: 'Plan Scheduler', icon: <Calendar size={18}/> },
    { id: 'impact', name: 'Citizen Impact', icon: <Users size={18}/> },
    { id: 'lungs', name: 'Virtual Lung', icon: <Activity size={18}/> }, // New Module Integrated
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col overflow-hidden">
      <Header />
      
      <div className="flex flex-1 overflow-hidden">
        {/* Navigation Sidebar */}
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

          <div className="mt-auto p-4 bg-blue-50 rounded-2xl border border-blue-100">
            <p className="text-[10px] font-bold text-blue-600 uppercase mb-1 text-center">Live Status</p>
            <p className="text-xs text-blue-800 font-medium leading-tight text-center italic">Hybrid Engine Online</p>
          </div>
        </aside>

        {/* Dynamic Content Area */}
        <main className="flex-1 overflow-y-auto p-8 bg-slate-50">
          <div className="max-w-5xl mx-auto pb-20">
            
            {/* MODULE 2: GREEN ROUTING */}
            {activeModule === 'routing' && (
              <div className="space-y-8 animate-in fade-in duration-700">
                <MapView 
                  onRouteDataReceived={(data) => {
                    setRouteData(data);
                    // Sync Lung AQI with the Recommended route's AQI
                    if(data?.cleanest?.aqi) setCurrentAqi(data.cleanest.aqi);
                  }} 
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
                <div className="bg-white p-6 rounded-[2rem] border border-gray-100 flex justify-around items-center shadow-sm">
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

            {/* MODULE 1: HEATMAP */}
            {activeModule === 'heatmap' && (
               <div className="animate-in slide-in-from-bottom-4 duration-500">
                  <HeatmapView />
               </div>
            )}

            {/* MODULE 3: SCHEDULER */}
            {activeModule === 'scheduler' && (
              <div className="animate-in slide-in-from-bottom-4 duration-500">
                <Scheduler />
              </div>
            )}

            {/* MODULE 4: CITIZEN IMPACT */}
            {activeModule === 'impact' && (
               <div className="animate-in slide-in-from-bottom-4 duration-500">
                  <CitizenResponsibility />
               </div>
            )}

            {/* MODULE 5: VIRTUAL LUNG (New Integration) */}
            {activeModule === 'lungs' && (
              <div className="animate-in zoom-in-95 duration-500 space-y-6">
                <div className="h-[500px] w-full">
                  <LungAQI aqi={currentAqi} />
                </div>
                
                {/* Simulator Slider to show judges the transition effects */}
                <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4 text-center">Live Simulator: Drag to test Respiratory Impact</p>
                    <div className="flex items-center gap-6">
                      <span className="text-sm font-bold text-green-600">Pure</span>
                      <input 
                        type="range" 
                        min="10" max="400" 
                        value={currentAqi} 
                        onChange={(e) => setCurrentAqi(Number(e.target.value))}
                        className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
                      />
                      <span className="text-sm font-bold text-red-600">Hazard</span>
                    </div>
                    <p className="mt-4 text-center text-2xl font-black text-gray-800">
                       Current Simulation: <span className={currentAqi > 100 ? "text-red-500" : "text-green-500"}>{currentAqi} AQI</span>
                    </p>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}