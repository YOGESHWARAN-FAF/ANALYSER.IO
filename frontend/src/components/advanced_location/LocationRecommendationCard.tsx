import React from 'react';
import { MapPin, Building2, Route, ShieldCheck, CheckSquare, Square, Eye, Globe } from 'lucide-react';

interface LocationRecommendationCardProps {
  property: any;
  rank: number;
  isSelectedForCompare: boolean;
  onToggleCompare: (propertyId: number) => void;
  onViewDetails: (property: any) => void;
  onAnalyzeRoute: (property: any) => void;
}

export const LocationRecommendationCard: React.FC<LocationRecommendationCardProps> = ({
  property,
  rank,
  isSelectedForCompare,
  onToggleCompare,
  onViewDetails,
  onAnalyzeRoute,
}) => {
  const score = property.score_breakdown?.final_location_score || 0;
  const rentDisplay = property.monthly_rent ? `₹${property.monthly_rent.toLocaleString()}/mo` : 'Rent not disclosed';
  const areaDisplay = property.area_sqft ? `${property.area_sqft.toLocaleString()} sq.ft` : 'N/A';
  const nearestCompRoad = property.road_nearest_competitor ? `${property.road_nearest_competitor} km` : 'N/A';
  const riskLevel = property.score_breakdown?.risk_level || 'Low';

  const rankBadgeColors: Record<number, string> = {
    1: 'bg-[#FFBA00] text-slate-950 font-black shadow-sm',
    2: 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white font-extrabold',
    3: 'bg-amber-700 text-white font-bold',
    4: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold',
    5: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold',
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/40 rounded-2xl p-5 shadow-sm hover:shadow-md transition duration-200 flex flex-col justify-between text-left">
      <div>
        {/* Card Header: Rank & Score */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs ${rankBadgeColors[rank] || 'bg-slate-200 text-slate-800'}`}>
              #{rank}
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
              {property.score_breakdown?.recommendation_tier || 'Recommended'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleCompare(property.id)}
              className={`flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-lg transition ${
                isSelectedForCompare
                  ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {isSelectedForCompare ? <CheckSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Square className="w-3.5 h-3.5" />} Compare
            </button>

            <span className="text-xs font-black text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800">
              {score} <span className="text-[9px] text-slate-400">/100</span>
            </span>
          </div>
        </div>

        {/* Property Name & Location */}
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-1">{property.name}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1 line-clamp-1">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {property.address}
        </p>

        {/* Quick Details Pills */}
        <div className="grid grid-cols-2 gap-2 my-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <span className="text-[9px] text-slate-400 font-bold uppercase block">Monthly Rent</span>
            <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-xs">{rentDisplay}</span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <span className="text-[9px] text-slate-400 font-bold uppercase block">Usable Area</span>
            <span className="font-bold text-slate-700 dark:text-slate-200 text-xs">{areaDisplay}</span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <span className="text-[9px] text-slate-400 font-bold uppercase block">Nearest Comp (Road)</span>
            <span className="font-bold text-amber-600 dark:text-amber-300 text-xs">{nearestCompRoad}</span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <span className="text-[9px] text-slate-400 font-bold uppercase block">Risk Level</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs">{riskLevel}</span>
          </div>
        </div>
      </div>

      {/* Card Action Footer */}
      <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
        <a
          href={property.website && property.website !== 'Not Available' ? property.website : (property.listing_url || `https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`)}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1.5 bg-[#FFBA00] hover:bg-[#e6a800] text-slate-950 font-black text-xs py-2 px-3 rounded-xl shadow-sm border border-amber-400 transition cursor-pointer active:scale-95 w-full text-center"
        >
          <Globe className="w-3.5 h-3.5 text-slate-950" /> Book / Visit Listing Website
        </a>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onViewDetails(property)}
            className="flex-1 flex items-center justify-center gap-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-bold py-2 px-3 rounded-xl transition cursor-pointer active:scale-95"
          >
            <Eye className="w-3.5 h-3.5 text-amber-400" /> Details
          </button>
          <button
            onClick={() => onAnalyzeRoute(property)}
            className="flex-1 flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-cyan-300 text-xs font-bold py-2 px-3 rounded-xl transition border border-slate-200 dark:border-cyan-500/20 cursor-pointer active:scale-95"
          >
            <Route className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /> OSRM Route
          </button>
        </div>
      </div>
    </div>
  );
};
