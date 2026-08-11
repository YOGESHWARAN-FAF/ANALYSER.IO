import React, { useState, useEffect } from 'react';
import { X, Scale, Sparkles, Loader2 } from 'lucide-react';
import { advancedLocationService } from '../../services/api';

interface RentalComparisonModalProps {
  analysisId: number;
  selectedProperties: any[];
  onClose: () => void;
}

export const RentalComparisonModal: React.FC<RentalComparisonModalProps> = ({
  analysisId,
  selectedProperties,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [comparisonData, setComparisonData] = useState<any>(null);

  useEffect(() => {
    if (selectedProperties.length >= 2) {
      fetchComparison();
    }
  }, [selectedProperties]);

  const fetchComparison = async () => {
    try {
      setLoading(true);
      const propIds = selectedProperties.map((p) => p.id);
      const res = await advancedLocationService.compareProperties({
        analysis_id: analysisId,
        property_ids: propIds,
      });
      setComparisonData(res);
    } catch (e) {
      console.error('Failed to load rental comparison:', e);
    } finally {
      setLoading(false);
    }
  };

  if (selectedProperties.length < 2) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto text-left">
      <div className="relative w-full max-w-5xl bg-white border-2 border-slate-200 rounded-3xl shadow-2xl overflow-hidden my-8 text-slate-950 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#FFBA00] text-slate-950 rounded-xl font-black shadow-sm">
              <Scale className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-black tracking-wider text-amber-400">SIDE-BY-SIDE MATRIX</span>
              <h3 className="text-xl font-black text-white">Rental Properties Comparison</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#FFBA00] hover:bg-[#e6a800] text-slate-950 font-black rounded-xl text-xs transition cursor-pointer shadow-sm border border-amber-400"
          >
            <X className="w-4 h-4 text-slate-950 inline mr-1" /> Close Comparison
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-600 gap-3 font-semibold">
              <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
              <p className="text-sm">Groq AI is comparing selected rental locations...</p>
            </div>
          ) : (
            <>
              {/* Matrix Table */}
              <div className="overflow-x-auto bg-slate-50 rounded-2xl border border-slate-200 shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100 text-slate-700">
                      <th className="py-3.5 px-4 w-48 font-black">Metric</th>
                      {selectedProperties.map((p, idx) => (
                        <th key={p.id} className="py-3.5 px-4 font-black text-slate-950 min-w-[180px]">
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded bg-[#FFBA00] text-slate-950 flex items-center justify-center text-[10px] font-black">
                              #{idx + 1}
                            </span>
                            <span className="truncate">{p.name}</span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800 font-semibold">
                    <tr>
                      <td className="py-3 px-4 font-black text-slate-700">Location Score</td>
                      {selectedProperties.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-black text-amber-700 text-sm">
                          {p.score_breakdown?.final_location_score}/100
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="py-3 px-4 font-black text-slate-700">Monthly Rent</td>
                      {selectedProperties.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-black text-emerald-700">
                          {p.monthly_rent ? `₹${p.monthly_rent.toLocaleString()}` : 'Rent undisclosed'}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="py-3 px-4 font-black text-slate-700">Usable Area</td>
                      {selectedProperties.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-extrabold text-slate-900">
                          {p.area_sqft ? `${p.area_sqft.toLocaleString()} sq.ft` : 'Not specified'}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="py-3 px-4 font-black text-slate-700">Nearest Competitor (Road)</td>
                      {selectedProperties.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-black text-indigo-700">
                          {p.road_nearest_competitor} km
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="py-3 px-4 font-black text-slate-700">Avg Competitor Separation</td>
                      {selectedProperties.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-black text-blue-800">
                          {p.average_road_competitor_distance} km
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="py-3 px-4 font-black text-slate-700">Market Opportunity</td>
                      {selectedProperties.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-black text-emerald-700">
                          {p.score_breakdown?.market_opportunity}/100
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="py-3 px-4 font-black text-slate-700">Competition Advantage</td>
                      {selectedProperties.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-black text-indigo-700">
                          {p.score_breakdown?.competition_advantage}/100
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="py-3 px-4 font-black text-slate-700">Risk Level</td>
                      {selectedProperties.map((p) => (
                        <td key={p.id} className="py-3 px-4">
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-black ${
                            p.score_breakdown?.risk_level === 'Low' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}>
                            {p.score_breakdown?.risk_level} Risk
                          </span>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* AI Strategic Synthesis */}
              {comparisonData?.ai_synthesis && (
                <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-5 space-y-3 shadow-sm">
                  <div className="flex items-center gap-2 text-slate-950 font-black text-sm">
                    <Sparkles className="w-4 h-4 text-amber-600" /> Groq AI Comparative Location Synthesis
                  </div>
                  <div className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-semibold">
                    {comparisonData.ai_synthesis}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-900 border-t border-slate-800 shrink-0 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-[#FFBA00] hover:bg-[#e6a800] text-slate-950 rounded-xl text-xs font-black transition cursor-pointer shadow-md border border-amber-400"
          >
            Close Comparison
          </button>
        </div>
      </div>
    </div>
  );
};
