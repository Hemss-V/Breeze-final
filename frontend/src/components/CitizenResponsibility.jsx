import React, { useState } from 'react';
import axios from 'axios';
import { Search, Leaf, AlertTriangle, TrendingDown, Loader2, Sparkles } from 'lucide-react';

export default function CitizenResponsibility() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query) return;
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/citizen-chat', { query });
      setResult(res.data);
    } catch (err) {
      console.error("Impact search failed", err);
    }
    setLoading(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Search Header */}
      <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-gray-100 text-center">
        <div className="inline-flex items-center gap-2 bg-green-50 text-green-600 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest mb-4">
          <Sparkles size={14} /> AI Powered Impact Analysis
        </div>
        <h2 className="text-4xl font-black text-gray-800 mb-6 tracking-tight">Environmental <span className="text-green-600">Oracle</span></h2>
        
        <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
          <input 
            type="text"
            className="w-full bg-slate-50 border-2 border-transparent focus:border-green-500 focus:bg-white rounded-[2rem] py-5 px-16 text-lg transition-all outline-none shadow-inner"
            placeholder="Ask about commuting, waste, or energy..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={24} />
          <button type="submit" disabled={loading} className="absolute right-3 top-1/2 -translate-y-1/2 bg-green-600 text-white px-8 py-3 rounded-[1.5rem] font-bold hover:bg-green-700 transition flex items-center gap-2">
            {loading ? <Loader2 className="animate-spin" size={20} /> : "Analyze"}
          </button>
        </form>
      </div>

      {/* Results Section */}
      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-bottom-8 duration-500">
          
          {/* Box 1: Best Option */}
          <div className="bg-white p-8 rounded-[2.5rem] border-b-8 border-green-500 shadow-xl">
            <div className="bg-green-100 w-14 h-14 rounded-2xl flex items-center justify-center text-green-600 mb-6">
              <Leaf size={28} />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Sustainable Path</p>
            <h3 className="text-2xl font-black text-gray-800 mb-4">{result.most_sustainable}</h3>
            <p className="text-sm text-gray-500 leading-relaxed font-medium">{result.reduction_desc}</p>
          </div>

          {/* Box 2: Reduction Metric */}
          <div className="bg-green-600 p-8 rounded-[2.5rem] text-white shadow-2xl shadow-green-200 flex flex-col justify-center items-center text-center transform hover:scale-105 transition-transform">
            <TrendingDown size={56} className="mb-4 opacity-80" />
            <p className="text-6xl font-black mb-2 tracking-tighter">{result.reduction_pct}</p>
            <p className="text-sm font-bold uppercase tracking-widest opacity-90">Emissions Saved</p>
          </div>

          {/* Box 3: Warning */}
          <div className="bg-white p-8 rounded-[2.5rem] border-b-8 border-red-500 shadow-xl">
            <div className="bg-red-100 w-14 h-14 rounded-2xl flex items-center justify-center text-red-600 mb-6">
              <AlertTriangle size={28} />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Hazardous Choice</p>
            <h3 className="text-2xl font-black text-red-600 mb-4">{result.unsuitable}</h3>
            <p className="text-sm text-gray-500 font-medium">
               This choice increases local pollutants by <span className="text-red-600 font-bold">{result.increase_pct}</span> compared to the ideal alternative.
            </p>
          </div>

        </div>
      )}
    </div>
  );
}