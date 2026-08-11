import React from 'react';
import { Trophy, ShieldCheck, MapPin, Building, Route, Scale, Globe } from 'lucide-react';

interface BestLocationHeroCardProps {
  property: any;
  onViewDetails: (property: any) => void;
  onAnalyzeRoute: (property: any) => void;
  onOpenCompare: () => void;
}

export const BestLocationHeroCard: React.FC<BestLocationHeroCardProps> = ({
  property,
  onViewDetails,
  onAnalyzeRoute,
  onOpenCompare,
}) => {
  if (!property) return null;

  const score = property.score_breakdown?.final_location_score || 0;
  const rentDisplay = property.monthly_rent ? `₹${property.monthly_rent.toLocaleString()}/month` : 'Rent not disclosed';
  const areaDisplay = property.area_sqft ? `${property.area_sqft.toLocaleString()} sq.ft` : 'Not specified';
  const nearestCompRoad = property.road_nearest_competitor ? `${property.road_nearest_competitor} km` : 'N/A';
  const avgCompRoad = property.average_road_competitor_distance ? `${property.average_road_competitor_distance} km` : 'N/A';
  const riskLevel = property.score_breakdown?.risk_level || 'Low';

  return (
    <div className="relative overflow-hidden rounded-3xl bg-amber-50/70 border-2 border-amber-300 p-6 md:p-8 shadow-md text-slate-950 my-8 text-left">
      {/* Header Badge */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-amber-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-[#FFBA00] text-slate-950 shadow-md border border-amber-400">
            <Trophy className="w-7 h-7 text-slate-950 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-[#FFBA00] text-slate-950 px-2.5 py-0.5 rounded border border-amber-400">
              🏆 #1 BEST AVAILABLE LOCATION
            </span>
            <h2 className="text-2xl md:text-3xl font-black text-slate-950 mt-1">{property.name}</h2>
          </div>
        </div>

        {/* Big Score Dial */}
        <div className="flex items-center gap-3 bg-white border border-amber-300 rounded-2xl px-5 py-3 shadow-sm">
          <div className="text-right">
            <span className="text-[9px] uppercase font-black text-slate-500 block tracking-wider">LOCATION SCORE</span>
            <span className="text-2xl font-black text-slate-950">{score} <span className="text-xs text-slate-500">/ 100</span></span>
          </div>
          <div className="w-12 h-12 rounded-full border-4 border-[#FFBA00] flex items-center justify-center font-black text-slate-950 text-sm bg-[#FFBA00]">
            {score}%
          </div>
        </div>
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* Left Column: Address & Pricing */}
        <div className="space-y-3">
          <div className="flex items-start gap-2 text-slate-700 text-xs font-semibold">
            <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{property.address}</span>
          </div>
          <div className="pt-2">
            <span className="text-[10px] text-slate-500 font-extrabold uppercase block">Monthly Rent</span>
            <span className="text-2xl font-black text-emerald-700">{rentDisplay}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-extrabold uppercase block">Usable Area & Type</span>
            <span className="text-xs font-bold text-slate-800">{areaDisplay} • {property.property_type || 'Commercial Shop'}</span>
          </div>
        </div>

        {/* Middle Column: Competitor Separation */}
        <div className="bg-white border border-amber-200 rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs text-slate-600 font-bold">Nearest Competitor (Road)</span>
            <span className="text-sm font-black text-slate-950">{nearestCompRoad}</span>
          </div>
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs text-slate-600 font-bold">Avg Competitor Separation</span>
            <span className="text-sm font-black text-indigo-700">{avgCompRoad}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-600 font-bold">Competition Advantage</span>
            <span className="text-sm font-black text-emerald-700">{property.score_breakdown?.competition_advantage}/100</span>
          </div>
        </div>

        {/* Right Column: Key Rating & Risk */}
        <div className="bg-white border border-amber-200 rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs text-slate-600 font-bold">Market Risk Level</span>
            <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
              riskLevel === 'Low' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-amber-100 text-amber-900 border border-amber-300'
            }`}>
              <ShieldCheck className="w-3 h-3 inline mr-1" /> {riskLevel} Risk
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs text-slate-600 font-bold">Demand Potential</span>
            <span className="text-sm font-black text-emerald-700">{property.score_breakdown?.demand_potential}/100</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-600 font-bold">Property Rating</span>
            <span className="text-xs font-bold text-amber-700">⭐ {property.rating || '4.5'} ({property.reviews_count || 12} reviews)</span>
          </div>
        </div>
      </div>

      {/* Action Buttons Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-amber-200">
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={property.website && property.website !== 'Not Available' ? property.website : (property.listing_url || `https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 bg-[#FFBA00] hover:bg-[#e6a800] text-slate-950 font-black px-5 py-2.5 rounded-xl transition text-xs shadow-md border border-amber-400 active:scale-95 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-slate-950" /> Book / Visit Listing Website
          </a>

          <button
            onClick={() => onViewDetails(property)}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2.5 rounded-xl transition text-xs active:scale-95 cursor-pointer shadow-sm"
          >
            <Building className="w-4 h-4 text-amber-400" /> View Full Specs
          </button>

          <button
            onClick={() => onAnalyzeRoute(property)}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 px-4 py-2.5 rounded-xl transition text-xs font-bold active:scale-95 cursor-pointer shadow-sm"
          >
            <Route className="w-4 h-4 text-cyan-600" /> Analyze OSRM Routes
          </button>
        </div>

        <button
          onClick={onOpenCompare}
          className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 px-4 py-2.5 rounded-xl transition text-xs font-bold active:scale-95 cursor-pointer shadow-sm"
        >
          <Scale className="w-4 h-4 text-emerald-600" /> Compare Locations
        </button>
      </div>
    </div>
  );
};
