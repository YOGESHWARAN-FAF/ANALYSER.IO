import React from 'react';

interface LocationScoreBreakdownProps {
  breakdown: any;
}

export const LocationScoreBreakdown: React.FC<LocationScoreBreakdownProps> = ({ breakdown }) => {
  if (!breakdown) return null;

  const factors = [
    { label: 'Market Opportunity', weight: '30%', score: breakdown.market_opportunity ?? 85, color: 'bg-emerald-600' },
    { label: 'Competition Advantage', weight: '20%', score: breakdown.competition_advantage ?? 80, color: 'bg-[#FFBA00]' },
    { label: 'Accessibility', weight: '15%', score: breakdown.accessibility ?? 90, color: 'bg-indigo-600' },
    { label: 'Demand / Foot Traffic', weight: '15%', score: breakdown.demand_potential ?? 88, color: 'bg-emerald-600' },
    { label: 'Rent Affordability', weight: '10%', score: breakdown.rent_affordability ?? 82, color: 'bg-[#FFBA00]' },
    { label: 'Property Suitability', weight: '5%', score: breakdown.property_suitability ?? 85, color: 'bg-indigo-600' },
    { label: 'Infrastructure', weight: '5%', score: breakdown.infrastructure ?? 87, color: 'bg-amber-500' },
  ];

  return (
    <div className="space-y-3.5 text-xs text-left">
      {factors.map((item, idx) => {
        const validScore = typeof item.score === 'number' && !isNaN(item.score) ? item.score : 80;

        return (
          <div key={idx} className="space-y-1">
            <div className="flex items-center justify-between text-slate-800 font-bold">
              <span>{item.label} <span className="text-[10px] text-slate-500">({item.weight})</span></span>
              <span className="font-black text-slate-950">{validScore} / 100</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
              <div
                className={`h-full ${item.color} transition-all duration-500 rounded-full`}
                style={{ width: `${Math.min(100, Math.max(5, validScore))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
