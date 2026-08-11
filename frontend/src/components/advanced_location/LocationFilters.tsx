import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';

interface LocationFiltersProps {
  maxRent: number | '';
  minArea: number | '';
  minCompDistance: number | '';
  riskLevel: string;
  onMaxRentChange: (val: number | '') => void;
  onMinAreaChange: (val: number | '') => void;
  onMinCompDistanceChange: (val: number | '') => void;
  onRiskLevelChange: (val: string) => void;
  onReset: () => void;
}

export const LocationFilters: React.FC<LocationFiltersProps> = ({
  maxRent,
  minArea,
  minCompDistance,
  riskLevel,
  onMaxRentChange,
  onMinAreaChange,
  onMinCompDistanceChange,
  onRiskLevelChange,
  onReset,
}) => {
  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 my-6 text-slate-950 text-xs text-left shadow-md">
      <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2 font-black text-slate-950 text-sm">
          <Filter className="w-4 h-4 text-amber-600" /> Filter Commercial Rental Properties
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 text-xs font-black text-slate-700 hover:text-slate-950 bg-amber-100 px-3 py-1.5 rounded-xl border border-amber-300 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {/* Max Rent */}
        <div>
          <label className="text-slate-700 font-extrabold block mb-1">Max Monthly Rent (₹)</label>
          <input
            type="number"
            placeholder="e.g. 40000"
            value={maxRent}
            onChange={(e) => onMaxRentChange(e.target.value ? Number(e.target.value) : '')}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-950 font-black focus:outline-none focus:border-amber-500 text-xs shadow-sm"
          />
        </div>

        {/* Min Area */}
        <div>
          <label className="text-slate-700 font-extrabold block mb-1">Min Usable Area (sq.ft)</label>
          <input
            type="number"
            placeholder="e.g. 800"
            value={minArea}
            onChange={(e) => onMinAreaChange(e.target.value ? Number(e.target.value) : '')}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-950 font-black focus:outline-none focus:border-amber-500 text-xs shadow-sm"
          />
        </div>

        {/* Min Competitor Distance */}
        <div>
          <label className="text-slate-700 font-extrabold block mb-1">Min Competitor Road Dist (km)</label>
          <input
            type="number"
            step="0.5"
            placeholder="e.g. 2.0"
            value={minCompDistance}
            onChange={(e) => onMinCompDistanceChange(e.target.value ? Number(e.target.value) : '')}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-950 font-black focus:outline-none focus:border-amber-500 text-xs shadow-sm"
          />
        </div>

        {/* Risk Level */}
        <div>
          <label className="text-slate-700 font-extrabold block mb-1">Market Risk Level</label>
          <select
            value={riskLevel}
            onChange={(e) => onRiskLevelChange(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-950 font-black focus:outline-none focus:border-amber-500 text-xs shadow-sm cursor-pointer"
          >
            <option value="All">All Risk Levels</option>
            <option value="Low">Low Risk Only</option>
            <option value="Medium">Medium Risk</option>
          </select>
        </div>
      </div>
    </div>
  );
};
