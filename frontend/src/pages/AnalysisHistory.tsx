import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { marketService } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { 
  History, 
  MapPin, 
  Search, 
  Calendar, 
  Compass, 
  ArrowRight,
  TrendingUp,
  SlidersHorizontal,
  Loader2
} from 'lucide-react';

export const AnalysisHistory: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const [historyList, setHistoryList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reopeningId, setReopeningId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Fetch search history
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        const data = await marketService.getHistory();
        setHistoryList(data);
      } catch (err: any) {
        console.error("Error loading history list:", err);
        setError("Could not retrieve past analysis records.");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  // Fetch detail and reopen on map
  const handleReopen = async (item: any) => {
    try {
      setReopeningId(item.id);
      if (item.type === 'compare') {
        const detailData = await marketService.getComparisonDetail(item.id);
        navigate('/dashboard/compare', {
          state: {
            category: item.category,
            location_a_name: item.location_a_name,
            location_b_name: item.location_b_name,
            radius: item.radius,
            comparisonData: detailData
          }
        });
      } else {
        const detailData = await marketService.getHistoryDetail(item.id);
        navigate('/dashboard/search', {
          state: {
            category: item.category,
            location_name: item.location_name,
            latitude: item.latitude,
            longitude: item.longitude,
            radius: item.radius,
            autoRun: false,
            analysisData: detailData
          }
        });
      }
    } catch (err) {
      console.error("Failed to reopen analysis details:", err);
      alert("Could not load details for this past history log.");
    } finally {
      setReopeningId(null);
    }
  };

  // Filter history list
  const filteredHistory = historyList.filter(item => {
    const query = searchQuery.toLowerCase().trim();
    return (
      item.category.toLowerCase().includes(query) ||
      item.location_name.toLowerCase().includes(query)
    );
  });

  return (
    <div className="flex-1 w-full p-6 md:p-8 space-y-6 overflow-y-auto">
      
      {/* Header Description */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 pb-5">
        <div className="text-left">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-500 flex items-center justify-center shadow-md">
              <History className="w-4.5 h-4.5 text-white" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Analysis History Logs</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Audit, filter, and reopen past physical location viability evaluations instantly.
          </p>
        </div>

        {/* Search Panel */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter by category or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-emerald-600 transition-all text-slate-800 placeholder:text-slate-400 shadow-sm"
          />
        </div>
      </div>

      {/* Main logs display */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
          <span className="text-xs font-bold text-slate-500">Retrieving diagnostic logs...</span>
        </div>
      ) : error ? (
        <div className="py-16 text-center text-rose-500 bg-rose-50/50 border border-rose-100 rounded-2xl max-w-md mx-auto">
          <p className="text-sm font-extrabold">{error}</p>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="py-20 text-center max-w-sm mx-auto space-y-3">
          <Compass className="w-12 h-12 text-slate-300 mx-auto animate-pulse" />
          <h3 className="text-sm font-extrabold text-slate-700">No Historical Records Found</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Run a physical viability check inside the <strong>Market Search</strong> map page to record data here.
          </p>
          <button 
            onClick={() => navigate('/dashboard/search')}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
          >
            Go to Market Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredHistory.map((item) => {
            const oppScore = item.opportunity_score ?? 50;
            const isCompare = item.type === 'compare';
            
            const scoreColor = isCompare
              ? 'bg-violet-50 border-violet-200 text-violet-700'
              : oppScore >= 70 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
              : oppScore >= 50 
              ? 'bg-amber-50 border-amber-200 text-amber-700' 
              : 'bg-rose-50 border-rose-200 text-rose-700';

            return (
              <div 
                key={`${item.type}-${item.id}`}
                className="p-5 bg-white border border-slate-200 hover:border-slate-300 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between text-left space-y-4 relative group"
              >
                <div className="flex justify-between items-start gap-4">
                  <div className="space-y-1.5 truncate">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2.5 py-0.5 rounded border font-black uppercase text-[10px] tracking-wide ${
                        isCompare ? 'bg-violet-50 text-violet-700 border-violet-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                      }`}>
                        {item.category}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${scoreColor}`}>
                        {isCompare ? 'Comparison Scenario' : `${oppScore.toFixed(0)}% Score`}
                      </span>
                    </div>
                    
                    <h3 className="text-sm font-extrabold text-slate-900 truncate flex items-center gap-1.5 mt-1" title={item.location_name}>
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {item.location_name}
                    </h3>
                  </div>

                  <div className="text-[10px] text-slate-400 font-semibold flex items-center gap-1 shrink-0 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {new Date(item.created_at).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3.5 border-t border-slate-100">
                  <div className="flex gap-4 text-[10px] font-extrabold text-slate-500 uppercase">
                    <div>
                      Radius: <span className="text-slate-800 font-black">{item.radius} km</span>
                    </div>
                    {!isCompare && (
                      <div>
                        Found: <span className="text-slate-800 font-black">{item.businesses_found_count ?? 0} competitor(s)</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleReopen(item)}
                    disabled={reopeningId !== null}
                    className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-[11px] font-bold transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    {reopeningId === item.id ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-white" />
                        Opening...
                      </>
                    ) : (
                      <>
                        {isCompare ? 'Reopen Comparison' : 'Reopen Analysis'}
                        <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AnalysisHistory;
