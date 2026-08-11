import React from 'react';
import { Route, Navigation, ShieldCheck, Clock, MapPin, X } from 'lucide-react';

interface RouteAnalysisPanelProps {
  property: any | null;
  onClose: () => void;
}

export const RouteAnalysisPanel: React.FC<RouteAnalysisPanelProps> = ({ property, onClose }) => {
  if (!property) return null;

  const competitorRoutes = property.competitor_distances || [];
  const nearestRoad = property.road_nearest_competitor || 0;
  const avgRoad = property.average_road_competitor_distance || 0;

  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-md my-6 text-slate-950 text-left">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-[#FFBA00] text-slate-950 border border-amber-400">
            <Route className="w-6 h-6 text-slate-950 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-black text-amber-700 tracking-wider">OSRM ROAD NETWORK ANALYSIS</span>
            <h3 className="text-xl font-black text-slate-950">Route & Competitor Separation Analysis</h3>
            <p className="text-xs text-slate-700 font-semibold flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-amber-600" /> {property.name} ({property.address})
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="px-4 py-2 bg-[#FFBA00] hover:bg-[#e6a800] text-slate-950 font-black rounded-xl border border-amber-400 transition text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <X className="w-4 h-4 text-slate-950" /> Close Panel
        </button>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <span className="text-xs text-slate-600 font-bold block">Nearest Competitor (Road Route)</span>
          <span className="text-2xl font-black text-slate-950">{nearestRoad} km</span>
          <span className="text-[10px] text-slate-500 font-bold block mt-1">Direct driving route distance</span>
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <span className="text-xs text-slate-600 font-bold block">Average Competitor Separation</span>
          <span className="text-2xl font-black text-indigo-700">{avgRoad} km</span>
          <span className="text-[10px] text-slate-500 font-bold block mt-1">Across all {competitorRoutes.length} top market competitors</span>
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <span className="text-xs text-slate-600 font-bold block">Competitor Separation Safety</span>
          <span className="text-lg font-black text-emerald-700 flex items-center gap-1 mt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> {nearestRoad >= 2.5 ? 'Excellent Separation' : 'Moderate Proximity'}
          </span>
          <span className="text-[10px] text-slate-500 font-bold block mt-1">Low risk of price wars & direct cannibalization</span>
        </div>
      </div>

      {/* Competitor Routes List */}
      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 mb-3">
        Detailed Road Routes To Competitors
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {competitorRoutes.map((cr: any, idx: number) => (
          <div key={idx} className="bg-slate-50 border border-slate-200 p-3.5 rounded-2xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-slate-950 truncate">{cr.competitor_name}</span>
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-black ${
                cr.risk_level === 'Very Low' || cr.risk_level === 'Low'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-amber-100 text-amber-900 border border-amber-300'
              }`}>
                {cr.risk_level} Risk
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-700 pt-2 border-t border-slate-200">
              <span className="flex items-center gap-1 font-semibold">
                <Navigation className="w-3 h-3 text-indigo-600" /> Road: <strong className="text-slate-950 font-black">{cr.road_distance} km</strong>
              </span>
              <span className="flex items-center gap-1 font-semibold">
                <Clock className="w-3 h-3 text-slate-600" /> Time: <strong className="text-slate-950 font-black">{cr.travel_time} min</strong>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
