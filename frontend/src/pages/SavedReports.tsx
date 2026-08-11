"use client";

import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { marketService } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { 
  MapContainer, 
  TileLayer, 
  Marker, 
  Popup, 
  Circle,
  useMap
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  FileSpreadsheet, 
  MapPin, 
  Trash2, 
  Calendar, 
  ChevronLeft, 
  Activity, 
  Users, 
  TrendingUp, 
  Star, 
  DollarSign,
  Briefcase,
  Sparkles,
  Info,
  ListTodo,
  ArrowRight,
  Search,
  BookOpen,
  Compass,
  Clock,
  GraduationCap,
  HeartPulse,
  Building2,
  Bus,
  Navigation,
  Trophy,
  Columns,
  Bookmark,
  CheckCircle,
  Maximize2,
  ChevronDown,
  AlertTriangle,
  Phone,
  Globe
} from 'lucide-react';

// Leaflet default icon fix
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom dynamic markers using SVG divIcons
const createMarkerIcon = (color: string, label: string, iconHtml?: string) => {
  return L.divIcon({
    html: `
      <div class="relative flex items-center justify-center select-none">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5" class="w-8.5 h-8.5 drop-shadow-md cursor-pointer hover:scale-115 transition-all">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
        </svg>
        <span class="absolute font-sans font-black text-[9px] text-white" style="top: 7px; text-shadow: 0 1px 2px rgba(0,0,0,0.5);">${iconHtml || label}</span>
        <span class="absolute -top-3.5 bg-white text-slate-700 font-extrabold text-[8px] px-1 rounded border border-slate-200 shadow-sm whitespace-nowrap">${label}</span>
      </div>
    `,
    className: '',
    iconSize: [34, 34],
    iconAnchor: [17, 34],
  });
};

// Map center controller for standard maps
const MapController: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.5 });
  }, [center, zoom, map]);
  return null;
};

// Map fly controller for comparison maps
const CompareMapController: React.FC<{ 
  target: [number, number] | null; 
  zoom: number;
  locA: [number, number];
  locB: [number, number];
}> = ({ target, zoom, locA, locB }) => {
  const map = useMap();
  
  useEffect(() => {
    if (target) {
      map.flyTo(target, zoom, { duration: 1.5 });
    } else {
      const bounds = L.latLngBounds([locA, locB]);
      map.fitBounds(bounds, { padding: [50, 50], duration: 1.5 });
    }
  }, [target, zoom, locA, locB, map]);

  return null;
};

export const SavedReports: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const locationState = useLocation().state;

  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  // Layout states for standard report details
  const [poiFilter, setPoiFilter] = useState<'all' | 'education' | 'healthcare' | 'transportation' | 'financial_services' | 'commercial'>('all');
  const [bizSortOrder, setBizSortOrder] = useState<'distance' | 'rating' | 'reviews'>('distance');
  const [chartTab, setChartTab] = useState<'all' | 'saturation' | 'performance'>('all');
  const [activePopupPlace, setActivePopupPlace] = useState<any>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([11.1271, 78.6569]);
  const [mapZoom, setMapZoom] = useState<number>(13);

  // Layout states for comparative report details
  const [compareMapTarget, setCompareMapTarget] = useState<[number, number] | null>(null);
  const [compareMapZoom, setCompareMapZoom] = useState<number>(13);
  const [compareActiveLocTab, setCompareActiveLocTab] = useState<'A' | 'B'>('A');
  const [compareViewMode, setCompareViewMode] = useState<'both' | 'A' | 'B'>('both');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    if (selectedReport) {
      if (selectedReport.metrics?.isComparison) {
        const coordsA = selectedReport.metrics.locACoords || [selectedReport.latitude, selectedReport.longitude];
        setCompareMapTarget(coordsA);
      } else {
        setMapCenter([selectedReport.latitude, selectedReport.longitude]);
        setMapZoom(13);
      }
    }
  }, [selectedReport]);

  const renderFormattedMarkdown = (markdownText: string) => {
    if (!markdownText) return null;
    return markdownText.split('\n').map((line: string, i: number) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={i} className="h-2" />;
      if (trimmed.startsWith('#')) {
        const level = (trimmed.match(/^#+/) || ['#'])[0].length;
        const cleanText = trimmed.replace(/^#+\s*/, '');
        let headerClass = "font-black tracking-tight text-slate-900 dark:text-slate-100 mt-4 mb-2 block ";
        if (level === 1) headerClass += "text-sm border-b border-slate-500/10 pb-1 text-[#FFBA00]";
        else if (level === 2) headerClass += "text-xs text-[#FFBA00]";
        else headerClass += "text-[11px] text-indigo-400";
        return <span key={i} className={headerClass}>{cleanText}</span>;
      }
      if (trimmed.startsWith('*') || trimmed.startsWith('-')) {
        const cleanText = trimmed.replace(/^[*-\s]+/, '');
        return (
          <div key={i} className="flex items-start gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 pl-4 py-0.5">
            <span className="text-[#FFBA00] shrink-0 mt-1.5">•</span>
            <span>{cleanText}</span>
          </div>
        );
      }
      return <p key={i} className="text-xs text-slate-700 dark:text-slate-350 font-semibold leading-relaxed mb-2.5">{line}</p>;
    });
  };

  const loadReports = async () => {
    setLoading(true);
    try {
      const data = await marketService.getReports();
      setReports(data);
      
      // Auto-open if redirected from dashboard with selectedReportId
      if (locationState?.selectedReportId) {
        const matched = data.find((r: any) => r.id === locationState.selectedReportId);
        if (matched) setSelectedReport(matched);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to query saved reports archive.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this report?')) return;
    try {
      await marketService.deleteReport(id);
      setReports(prev => prev.filter(r => r.id !== id));
      if (selectedReport?.id === id) setSelectedReport(null);
    } catch (err) {
      console.error("Delete report failed:", err);
    }
  };

  const getDemographicsChartData = (metrics: any) => {
    if (!metrics?.demographics) return [];
    const d = metrics.demographics;
    return [
      { name: 'Income/1k', val: Math.round((d.median_income || d.income || 0) / 1000) },
      { name: 'Pop/1k', val: Math.round((d.population || 0) / 1000) },
      { name: 'Households/1k', val: Math.round((d.household_count || d.households || 0) / 1000) },
      { name: 'Employment %', val: Math.round(d.employment_rate || d.employment || 80) },
    ];
  };

  const getDemandSupplyChartData = (metrics: any) => {
    if (!metrics?.demand_supply) return [];
    const ds = metrics.demand_supply;
    return [
      { subject: 'Demand Index', value: ds.demand_index || ds.demand || 50, fullMark: 100 },
      { subject: 'Supply Index', value: ds.supply_index || ds.supply || 50, fullMark: 100 },
      { subject: 'Saturation', value: ds.market_saturation || ds.saturation || 50, fullMark: 100 },
      { subject: 'Opportunity', value: metrics.scores?.opportunity_score || metrics.suitabilityScore || 50, fullMark: 100 },
      { subject: 'Competition', value: metrics.scores?.competition_score || metrics.competitionScore || 50, fullMark: 100 }
    ];
  };

  // ─── Standard Report Layout Helpers ──────────────────────────────────────────

  const getRiskLabel = (oppScore: number) => {
    if (oppScore >= 70) return 'Low Risk';
    if (oppScore <= 42) return 'High Risk';
    return 'Medium Risk';
  };

  // Render Opportunity radial gauge
  const renderRadialGauge = (score: number) => {
    const radius = 38;
    const strokeWidth = 7;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    let gaugeColor = "#10b981"; // emerald
    let label = "High Suitability";
    let scoreColor = "text-emerald-500";
    
    if (score >= 70) {
      gaugeColor = "#10b981";
      label = "Recommended";
      scoreColor = "text-emerald-500";
    } else if (score >= 42) {
      gaugeColor = "#f59e0b"; // amber
      label = "Conditionally Viable";
      scoreColor = "text-amber-500";
    } else {
      gaugeColor = "#ef4444"; // rose
      label = "High Risk Area";
      scoreColor = "text-rose-500";
    }

    return (
      <div className="flex flex-col items-center">
        <svg width="100" height="100" className="rotate-[-90deg]">
          <circle cx="50" cy="50" r={radius} fill="transparent" stroke={isDark ? "rgba(255,255,255,0.05)" : "#e2e8f0"} strokeWidth={strokeWidth} />
          <circle 
            cx="50" 
            cy="50" 
            r={radius} 
            fill="transparent" 
            stroke={gaugeColor} 
            strokeWidth={strokeWidth} 
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <span className={`text-xl font-mono font-black mt-2 ${scoreColor}`}>{score}%</span>
        <span className="text-[9px] font-black text-slate-500 uppercase mt-0.5 tracking-wider">{label}</span>
      </div>
    );
  };

  // Render Charts exactly like MarketSearch.tsx
  const renderCompetitionLevelChart = (analysisData: any) => {
    const score = analysisData.competitionScore || 50;
    let label = "Medium Saturation";
    let scoreColor = "text-amber-500";
    let gaugeColor = "#f59e0b";
    
    if (score >= 70) {
      label = "High Saturation";
      scoreColor = "text-rose-500";
      gaugeColor = "#ef4444";
    } else if (score < 42) {
      label = "Low Saturation";
      scoreColor = "text-emerald-500";
      gaugeColor = "#10b981";
    }

    return (
      <div className={`p-4 border rounded-2xl h-[310px] flex flex-col justify-between text-left transition-all duration-300 hover:shadow-md ${
        isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/50'
      }`}>
        <div className="px-1 py-0.5">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-555">Competition Level</h5>
          <p className="text-[8px] text-slate-400 mt-0.5">Relative market saturation index</p>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center relative pb-4">
          <div className="w-full h-[110px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[{ value: 100 }]}
                  cx="50%"
                  cy="100%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius={44}
                  outerRadius={56}
                  fill={isDark ? "rgba(255,255,255,0.05)" : "#f1f5f9"}
                  stroke="none"
                  dataKey="value"
                  isAnimationActive={false}
                />
                <Pie
                  data={[{ value: score }, { value: 100 - score }]}
                  cx="50%"
                  cy="100%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius={44}
                  outerRadius={56}
                  dataKey="value"
                  stroke="none"
                  isAnimationActive={true}
                >
                  <Cell fill={gaugeColor} />
                  <Cell fill="transparent" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="absolute bottom-4 text-center flex flex-col items-center select-none">
            <span className={`text-2xl font-extrabold ${scoreColor} tracking-tight font-mono`}>{score}%</span>
            <span className="block text-[8px] font-black text-slate-555 uppercase tracking-wider mt-0.5">{label}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderBusinessCategoriesChart = (analysisData: any) => {
    if (!analysisData || !analysisData.poiSummary) return null;
    const data = Object.entries(analysisData.poiSummary).map(([cat, count]) => ({
      name: cat,
      value: count
    })).slice(0, 8);
    
    if (data.length === 0) return null;
    const COLORS = ['#FFBA00', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#3f3f46', '#14b8a6', '#f43f5e'];

    return (
      <div className={`p-4 border rounded-2xl h-[310px] flex flex-col justify-between text-left transition-all duration-300 hover:shadow-md ${
        isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/50'
      }`}>
        <div className="px-1 py-0.5">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-555">Business Categories</h5>
          <p className="text-[8px] text-slate-400 mt-0.5">Category distribution of POIs</p>
        </div>
        <div className="flex-1 flex items-center justify-center relative">
          <ResponsiveContainer width="100%" height="90%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="45%"
                innerRadius={34}
                outerRadius={52}
                paddingAngle={3}
                dataKey="value"
                isAnimationActive={true}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke={isDark ? "#0f172a" : "#fff"} strokeWidth={1} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(226, 232, 240, 0.8)', background: isDark ? '#0f172a' : '#fff' }} 
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '7px', fontWeight: 600, color: '#64748b' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderCompetitorRatingsChart = (analysisData: any) => {
    if (!analysisData || !analysisData.competitors || analysisData.competitors.length === 0) return null;
    const data = analysisData.competitors.slice(0, 10).map((c: any) => ({
      name: c.name.length > 10 ? c.name.substring(0, 8) + '..' : c.name,
      rating: c.rating || 0.0
    }));
    return (
      <div className={`p-4 border rounded-2xl h-[310px] flex flex-col justify-between text-left transition-all duration-300 hover:shadow-md ${
        isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/50'
      }`}>
        <div className="px-1 py-0.5">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-555">Competitor Ratings</h5>
          <p className="text-[8px] text-slate-400 mt-0.5">Rating scores of top competitors</p>
        </div>
        <div className="flex-1 min-h-0 px-1 pb-1 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -25, bottom: 5 }}>
              <defs>
                <linearGradient id="ratingBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#fbbf24" stopOpacity={0.25}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.03)"} />
              <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 5]} tick={{ fontSize: 8, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(245, 158, 11, 0.03)' }}
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(226, 232, 240, 0.8)', background: isDark ? '#0f172a' : '#fff' }} 
              />
              <Bar dataKey="rating" fill="url(#ratingBarGrad)" radius={[4, 4, 0, 0]} barSize={10} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderReviewCountChart = (analysisData: any) => {
    if (!analysisData || !analysisData.competitors || analysisData.competitors.length === 0) return null;
    const data = analysisData.competitors.slice(0, 10).map((c: any) => ({
      name: c.name.length > 10 ? c.name.substring(0, 8) + '..' : c.name,
      reviews: c.reviews || c.user_ratings_total || 0
    }));
    return (
      <div className={`p-4 border rounded-2xl h-[310px] flex flex-col justify-between text-left transition-all duration-300 hover:shadow-md ${
        isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/50'
      }`}>
        <div className="px-1 py-0.5">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-555">Review Count Comparison</h5>
          <p className="text-[8px] text-slate-400 mt-0.5">Total user reviews per competitor</p>
        </div>
        <div className="flex-1 min-h-0 px-1 pb-1 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="reviewBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.25}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.03)"} />
              <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 8, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(59, 130, 246, 0.03)' }}
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(226, 232, 240, 0.8)', background: isDark ? '#0f172a' : '#fff' }} 
              />
              <Bar dataKey="reviews" fill="url(#reviewBarGrad)" radius={[4, 4, 0, 0]} barSize={10} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderCompetitorDistanceChart = (analysisData: any) => {
    if (!analysisData || !analysisData.competitors || analysisData.competitors.length === 0) return null;
    const data = analysisData.competitors.slice(0, 10).map((c: any) => ({
      name: c.name.length > 10 ? c.name.substring(0, 8) + '..' : c.name,
      distance: +(c.distance || 0).toFixed(2)
    }));
    return (
      <div className={`p-4 border rounded-2xl h-[310px] flex flex-col justify-between text-left transition-all duration-300 hover:shadow-md ${
        isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/50'
      }`}>
        <div className="px-1 py-0.5">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-555">Competitor Distance</h5>
          <p className="text-[8px] text-slate-400 mt-0.5">Distance (km) from scan center</p>
        </div>
        <div className="flex-1 min-h-0 px-1 pb-1 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -25, bottom: 5 }}>
              <defs>
                <linearGradient id="distanceBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#34d399" stopOpacity={0.25}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.03)"} />
              <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 8, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(16, 185, 129, 0.03)' }}
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(226, 232, 240, 0.8)', background: isDark ? '#0f172a' : '#fff' }} 
              />
              <Bar dataKey="distance" fill="url(#distanceBarGrad)" radius={[4, 4, 0, 0]} barSize={10} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderNearbyDistributionChart = (analysisData: any) => {
    if (!analysisData || !analysisData.categorized_pois) return null;
    const data = [
      { name: 'Education', count: analysisData.categorized_pois.education?.length || 0 },
      { name: 'Healthcare', count: analysisData.categorized_pois.healthcare?.length || 0 },
      { name: 'Transport', count: analysisData.categorized_pois.transportation?.length || 0 },
      { name: 'Financial', count: analysisData.categorized_pois.financial_services?.length || 0 },
      { name: 'Commercial', count: analysisData.categorized_pois.commercial?.length || 0 }
    ].filter(item => item.count > 0);

    return (
      <div className={`p-4 border rounded-2xl h-[310px] flex flex-col justify-between text-left transition-all duration-300 hover:shadow-md ${
        isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/50'
      }`}>
        <div className="px-1 py-0.5">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-555">Nearby Place Distribution</h5>
          <p className="text-[8px] text-slate-400 mt-0.5">Anchor infrastructure counts</p>
        </div>
        <div className="flex-1 min-h-0 px-1 pb-1 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -25, bottom: 5 }}>
              <defs>
                <linearGradient id="nearbyBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.25}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.03)"} />
              <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 8, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(139, 92, 246, 0.03)' }}
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(226, 232, 240, 0.8)', background: isDark ? '#0f172a' : '#fff' }} 
              />
              <Bar dataKey="count" fill="url(#nearbyBarGrad)" radius={[4, 4, 0, 0]} barSize={10} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderNearbyPlacesList = (analysisData: any) => {
    if (!analysisData || !analysisData.categorized_pois) return null;
    
    const list: any[] = [];
    const keys = poiFilter === 'all'
      ? ["education", "healthcare", "transportation", "financial_services", "commercial"]
      : [poiFilter];

    keys.forEach(k => {
      const items = (analysisData.categorized_pois as any)?.[k];
      if (Array.isArray(items)) {
        items.forEach((item: any) => {
          list.push({ ...item, groupKey: k });
        });
      }
    });

    const seen = new Set();
    const deduped: any[] = [];
    list.forEach(p => {
      const k = `${p.name?.toLowerCase()}|${p.latitude?.toFixed(4)}|${p.longitude?.toFixed(4)}`;
      if (!seen.has(k)) {
        seen.add(k);
        deduped.push(p);
      }
    });

    const getPoiPriority = (p: any) => {
      const cat = (p.category || "").toLowerCase();
      if (cat.includes("school") || cat.includes("college") || cat.includes("university") || cat.includes("education")) return 1;
      if (cat.includes("hospital") || cat.includes("clinic") || cat.includes("medical") || cat.includes("health")) return 2;
      if (cat.includes("bank") || cat.includes("atm") || cat.includes("finance")) return 3;
      if (cat.includes("station") || cat.includes("stop") || cat.includes("transit") || cat.includes("bus") || cat.includes("railway")) return 4;
      return 5;
    };
    
    deduped.sort((a, b) => (getPoiPriority(a) - getPoiPriority(b)) || ((a.distance || 0) - (b.distance || 0)));
    const topPlaces = deduped.slice(0, 5);

    return (
      <div className="space-y-4 text-left">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/50 dark:border-white/5 pb-3">
          <div className="flex flex-wrap gap-2">
            {(['all', 'education', 'healthcare', 'transportation', 'financial_services', 'commercial'] as const).map((cat) => {
              const label = cat === 'all' ? 'All Places' 
                          : cat === 'financial_services' ? 'Financial'
                          : cat === 'commercial' ? 'Commercial'
                          : cat.charAt(0).toUpperCase() + cat.slice(1);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPoiFilter(cat)}
                  className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider border cursor-pointer transition-all duration-200 active:scale-95 ${
                    poiFilter === cat
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                      : isDark
                        ? 'bg-slate-900/60 border-white/5 text-slate-400 hover:text-slate-200'
                        : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <span className="text-[9px] bg-indigo-500/10 px-2.5 py-1 rounded-full font-bold text-indigo-400 border border-indigo-500/10">Found: {topPlaces.length}</span>
        </div>

        {topPlaces.length === 0 ? (
          <div className="py-8 text-center bg-slate-100/10 rounded-2xl border border-dashed border-slate-200 dark:border-white/5">
            <MapPin className="w-8 h-8 text-slate-505 mx-auto mb-2" />
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">No matches in this category nearby</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch">
            {topPlaces.map((poi: any, idx: number) => {
              const cat = (poi.category || "").toLowerCase();
              let IconComponent = MapPin;
              let iconColor = "text-slate-500 bg-slate-50 border-slate-200/50";
              
              if (cat.includes("school") || cat.includes("college") || cat.includes("university") || cat.includes("education")) {
                IconComponent = GraduationCap;
                iconColor = "text-emerald-650 bg-emerald-500/10 border-emerald-500/10";
              } else if (cat.includes("hospital") || cat.includes("clinic") || cat.includes("medical") || cat.includes("health")) {
                IconComponent = HeartPulse;
                iconColor = "text-rose-650 bg-rose-500/10 border-rose-500/10";
              } else if (cat.includes("bank") || cat.includes("atm") || cat.includes("finance")) {
                IconComponent = Building2;
                iconColor = "text-amber-650 bg-amber-500/10 border-amber-500/10";
              } else if (cat.includes("station") || cat.includes("stop") || cat.includes("transit") || cat.includes("bus") || cat.includes("railway")) {
                IconComponent = Bus;
                iconColor = "text-blue-650 bg-blue-500/10 border-blue-500/10";
              } else if (poi.groupKey === 'commercial') {
                IconComponent = Briefcase;
                iconColor = "text-indigo-650 bg-indigo-500/10 border-indigo-500/10";
              }
              
              return (
                <div 
                  key={`${poi.name}-${idx}`}
                  className={`border rounded-2xl flex flex-col justify-between hover:shadow-md transition-all duration-300 h-full text-left overflow-hidden group ${
                    isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/70'
                  }`}
                >
                  <div className="p-4 space-y-2.5 flex-1">
                    <div className="flex justify-between items-start">
                      <div className={`p-2 rounded-xl border ${iconColor}`}>
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <span className="text-[7px] font-black shrink-0 px-2 py-0.5 bg-slate-500/10 text-slate-400 rounded-full border border-slate-500/10 uppercase tracking-wider leading-none">
                        {poi.category || "Anchor"}
                      </span>
                    </div>
                    
                    <div className="space-y-1">
                      <h5 className="font-black text-[11px] text-slate-800 dark:text-slate-200 line-clamp-2 leading-snug group-hover:text-indigo-400 transition-colors" title={poi.name}>
                        {poi.name}
                      </h5>
                      <p className="text-[8px] text-slate-400 line-clamp-1 mt-0.5">{poi.address || "Address N/A"}</p>
                    </div>
                    
                    <div className="space-y-1.5 text-[10px] text-slate-500 font-semibold bg-slate-500/5 p-2 rounded-xl border border-slate-500/5">
                      <p className="text-emerald-500 font-black flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-emerald-500" />
                        <span>{poi.distance ? `${poi.distance.toFixed(2)} km` : "N/A"}</span>
                      </p>
                      <div className="flex items-center gap-1 text-amber-500 font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-500 border-none" />
                        <span>{poi.rating ? `${poi.rating.toFixed(1)}` : '0.0'}</span>
                        <span className="text-slate-400 font-normal">({poi.user_ratings_total || 0})</span>
                      </div>
                    </div>
                  </div>
                  <div className="px-4 pb-3">
                    <button
                      type="button"
                      onClick={() => {
                        setMapCenter([poi.latitude || poi.lat, poi.longitude || poi.lng]);
                        setMapZoom(16);
                        setActivePopupPlace(poi);
                        document.getElementById('standard-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                      className="w-full py-2 bg-slate-500/5 hover:bg-indigo-500/10 hover:text-indigo-400 text-slate-400 font-bold rounded-xl text-[9px] flex items-center justify-center gap-1 active:scale-95 cursor-pointer border border-slate-500/10 transition-all"
                    >
                      <Navigation className="w-2.5 h-2.5 text-[#FFBA00] group-hover:animate-pulse" /> Focus Pin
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

  const renderCompetitorsList = (analysisData: any) => {
    if (!analysisData?.competitors) return null;
    const sorted = [...analysisData.competitors].sort((a: any, b: any) => {
      if (bizSortOrder === 'rating') {
        return b.rating - a.rating;
      } else if (bizSortOrder === 'reviews') {
        return (b.reviews || b.user_ratings_total || 0) - (a.reviews || a.user_ratings_total || 0);
      } else {
        return a.distance - b.distance;
      }
    });

    return (
      <div className="space-y-4 text-left">
        <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-white/5 pb-2">
          <div className="flex gap-2">
            {(['distance', 'rating', 'reviews'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setBizSortOrder(mode)}
                className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider border cursor-pointer transition-all duration-205 ${
                  bizSortOrder === mode
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                    : isDark
                      ? 'bg-slate-900/60 border-white/5 text-slate-400 hover:text-slate-200'
                      : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                Sort by {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
          {sorted.slice(0, 10).map((comp: any, idx: number) => {
            const hasPhone = comp.phone && comp.phone !== 'Not Available' && comp.phone !== 'N/A';
            const hasWebsite = comp.website && comp.website !== 'Not Available' && comp.website !== 'N/A';

            return (
              <div 
                key={idx}
                className={`p-4 border rounded-2xl flex flex-col justify-between text-left transition-all duration-300 hover:shadow-md h-full ${
                  isDark ? 'bg-slate-900/40 border-white/5 hover:border-yellow-500/30' : 'bg-white border-slate-200 hover:border-[#FFBA00]/45'
                }`}
              >
                <div className="space-y-3 flex-grow">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-200 leading-snug truncate max-w-[180px]" title={comp.name}>{comp.name}</h4>
                      <span className="inline-block text-[9px] font-black uppercase text-emerald-500 tracking-wider mt-0.5">{comp.category || selectedReport.category}</span>
                    </div>
                    <span className="text-[9px] font-extrabold text-slate-400">{comp.distance.toFixed(2)} km</span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-555 font-medium">
                    <div className="flex items-center gap-1 text-amber-500 font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      <span>{(comp.rating || 0).toFixed(1)} / 5</span>
                      <span className="text-slate-400 font-normal">({comp.reviews || comp.user_ratings_total || 0} reviews)</span>
                    </div>

                    <div className="flex items-start gap-1 text-slate-500 leading-snug">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="truncate max-w-[200px]" title={comp.address}>{comp.address || "Address N/A"}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-500/5 border border-slate-500/10 rounded-xl text-[10px] text-slate-400 space-y-1.5 mt-3">
                    <p className="font-extrabold text-slate-300">Details Archive:</p>
                    <p><span className="font-bold text-slate-500">Coordinates:</span> {(comp.latitude || comp.lat)?.toFixed(5)}, {(comp.longitude || comp.lng)?.toFixed(5)}</p>
                    <p><span className="font-bold text-slate-500">Phone:</span> {hasPhone ? comp.phone : "N/A"}</p>
                    <p className="break-all"><span className="font-bold text-slate-500">Website:</span> {hasWebsite ? comp.website : "N/A"}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-500/10 mt-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setMapCenter([comp.latitude || comp.lat, comp.longitude || comp.lng]);
                      setMapZoom(16);
                      setActivePopupPlace(comp);
                      document.getElementById('standard-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="flex-1 min-w-[70px] py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[9px] font-bold transition-all active:scale-95 cursor-pointer text-center"
                  >
                    Focus Map
                  </button>
                  
                  <a
                    href={comp.google_maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(comp.name + " " + (comp.address || ''))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[70px] py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-[9px] font-bold transition-all active:scale-95 cursor-pointer text-center block hover:no-underline"
                  >
                    Open Maps
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ─── Render View Selection ───────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse p-6">
        <div className="h-8 bg-slate-500/10 rounded-lg w-1/4"></div>
        <div className="h-64 bg-slate-500/10 rounded-3xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-44 bg-slate-500/10 rounded-2xl"></div>
          <div className="h-44 bg-slate-500/10 rounded-2xl"></div>
          <div className="h-44 bg-slate-500/10 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* List View */}
      {!selectedReport ? (
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Saved Reports Archive</h1>
            <p className={`text-sm mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-555'}`}>
              Access details of previously calculated location and market queries.
            </p>
          </div>

          {reports.length === 0 ? (
            <div className={`flex flex-col items-center justify-center py-20 border border-dashed rounded-3xl text-center ${
              isDark ? 'border-white/5 bg-slate-900/10' : 'border-slate-200 bg-white'
            }`}>
              <FileSpreadsheet className="w-12 h-12 text-slate-600 mb-3" />
              <h3 className="font-bold text-base mb-1">Reports list empty</h3>
              <p className="text-xs text-slate-500 max-w-sm mb-4">Run analysis on the Market Search screen and click "Save Report" to build your expansion portfolio.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {reports.map((report) => {
                const isComp = report.metrics?.isComparison === true;
                return (
                  <div
                    key={report.id}
                    onClick={() => setSelectedReport(report)}
                    className={`p-5 rounded-2xl border cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                      isDark 
                        ? 'border-white/5 bg-slate-900/40 hover:bg-slate-900/60' 
                        : 'border-slate-200 bg-white hover:bg-slate-55'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isComp
                            ? 'bg-violet-500/10 text-violet-400'
                            : 'bg-indigo-500/10 text-indigo-400'
                        }`}>
                          {isComp ? <Columns className="w-5 h-5" /> : <Briefcase className="w-5 h-5" />}
                        </div>
                        <div className="text-left">
                          <h3 className="font-bold text-base text-slate-800 dark:text-slate-200">{report.category}</h3>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3 text-slate-400" /> {report.location_name}</p>
                          <span className={`inline-block mt-2 px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                            isComp
                              ? 'bg-violet-500/10 border border-violet-500/10 text-violet-400'
                              : 'bg-indigo-500/10 border border-indigo-500/10 text-indigo-400'
                          }`}>
                            {isComp ? 'GIS Comparison' : 'Geo-diagnostic Search'}
                          </span>
                        </div>
                      </div>
                      
                      <button
                        onClick={(e) => handleDelete(report.id, e)}
                        className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-500/5 pt-3">
                      <span className="text-xs text-slate-555 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(report.created_at).toLocaleDateString()}
                      </span>
                      <span className="text-xs px-2.5 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/10 text-indigo-400 font-bold">
                        {isComp ? 'Compare Report' : `Opportunity Score: ${report.metrics?.scores?.opportunity_score || report.metrics?.suitabilityScore || 50}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        
        // Detailed Snapshots View
        <div className="space-y-6 animate-fade-in text-left">
          
          {/* Header Actions */}
          <div className="flex items-center gap-3 border-b border-slate-500/10 pb-4">
            <button
              onClick={() => setSelectedReport(null)}
              className={`p-2 rounded-lg border transition-all cursor-pointer ${
                isDark ? 'border-white/5 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                {selectedReport.category} - {selectedReport.location_name}
              </h2>
              <p className="text-xs text-slate-500">Saved Archive Report | Radius: {selectedReport.radius} km</p>
            </div>
          </div>

          {/* ────────────────────────────────────────────────────────────────────────── */}
          {/* CASE A: COMPARISON REPORT DETAILED VIEW */}
          {/* ────────────────────────────────────────────────────────────────────────── */}
          {selectedReport.metrics?.isComparison ? (
            <div className="space-y-8 animate-slide-up-fade">
              
              {/* Maps and visual dual center Map */}
              <div id="compare-map-section" className={`p-4 rounded-2xl border ${isDark ? 'glass-panel border-white/5' : 'bg-white border-slate-200'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 gap-3 border-b border-slate-500/5 mb-3">
                  <h3 className="text-base font-bold flex items-center gap-1.5"><MapPin className="w-5 h-5 text-violet-400" /> Unified Proximity Map</h3>
                  
                  {/* Focus Toggle */}
                  <div className="flex bg-slate-500/5 border border-slate-500/10 p-0.5 rounded-xl text-xs font-bold no-print shrink-0">
                    <button
                      onClick={() => {
                        setCompareViewMode('both');
                        setCompareMapTarget(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${compareViewMode === 'both' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-350'}`}
                    >
                      Show Both
                    </button>
                    <button
                      onClick={() => {
                        setCompareViewMode('A');
                        setCompareMapTarget(selectedReport.metrics.locACoords);
                      }}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${compareViewMode === 'A' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-350'}`}
                    >
                      Focus A
                    </button>
                    <button
                      onClick={() => {
                        setCompareViewMode('B');
                        setCompareMapTarget(selectedReport.metrics.locBCoords);
                      }}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${compareViewMode === 'B' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-350'}`}
                    >
                      Focus B
                    </button>
                  </div>
                </div>

                <div className="h-[450px] w-full rounded-xl overflow-hidden relative">
                  {isMounted && (
                    <MapContainer
                      center={selectedReport.metrics.locACoords || [selectedReport.latitude, selectedReport.longitude]}
                      zoom={12}
                      style={{ height: '100%', width: '100%' }}
                      scrollWheelZoom={true}
                    >
                      <TileLayer
                        attribution='&copy; OpenStreetMap contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        className={isDark ? 'dark-theme-map' : ''}
                      />
                      <CompareMapController 
                        target={compareMapTarget}
                        zoom={compareMapZoom}
                        locA={selectedReport.metrics.locACoords || [selectedReport.latitude, selectedReport.longitude]}
                        locB={selectedReport.metrics.locBCoords || [selectedReport.latitude, selectedReport.longitude]}
                      />

                      {/* Location A Marker & boundary circle */}
                      {(compareViewMode === 'both' || compareViewMode === 'A') && (
                        <>
                          <Marker position={selectedReport.metrics.locACoords} icon={createMarkerIcon('#6366f1', 'Location A', 'A')}>
                            <Popup>
                              <div className="text-xs text-slate-800">
                                <strong>Location A</strong>
                                <p className="mt-1 font-semibold">{selectedReport.metrics.locAName}</p>
                              </div>
                            </Popup>
                          </Marker>
                          <Circle
                            center={selectedReport.metrics.locACoords}
                            radius={selectedReport.radius * 1000}
                            pathOptions={{ color: '#6366f1', fillColor: '#6366f1', fillOpacity: 0.08, weight: 1.5 }}
                          />
                        </>
                      )}

                      {/* Location B Marker & boundary circle */}
                      {(compareViewMode === 'both' || compareViewMode === 'B') && (
                        <>
                          <Marker position={selectedReport.metrics.locBCoords} icon={createMarkerIcon('#8b5cf6', 'Location B', 'B')}>
                            <Popup>
                              <div className="text-xs text-slate-800">
                                <strong>Location B</strong>
                                <p className="mt-1 font-semibold">{selectedReport.metrics.locBName}</p>
                              </div>
                            </Popup>
                          </Marker>
                          <Circle
                            center={selectedReport.metrics.locBCoords}
                            radius={selectedReport.radius * 1000}
                            pathOptions={{ color: '#8b5cf6', fillColor: '#8b5cf6', fillOpacity: 0.08, weight: 1.5 }}
                          />
                        </>
                      )}

                      {/* Competitor Markers for Location A */}
                      {(compareViewMode === 'both' || compareViewMode === 'A') && selectedReport.metrics.location_a?.competitors?.slice(0, 5).map((c: any, idx: number) => (
                        <Marker
                          key={`compA-${idx}`}
                          position={[c.latitude || c.lat || selectedReport.metrics.locACoords[0], c.longitude || c.lon || selectedReport.metrics.locACoords[1]]}
                          icon={createMarkerIcon('#6366f1', `Comp A${idx + 1}`, `A${idx + 1}`)}
                        >
                          <Popup>
                            <div className="text-[11px] text-slate-700 min-w-44 p-1">
                              <strong>Competitor A{idx + 1}</strong>
                              <h4 className="font-extrabold text-xs">{c.name}</h4>
                              <p>Rating: ★ {c.rating} ({c.reviews || c.user_ratings_total || 0} reviews)</p>
                            </div>
                          </Popup>
                        </Marker>
                      ))}

                      {/* Competitor Markers for Location B */}
                      {(compareViewMode === 'both' || compareViewMode === 'B') && selectedReport.metrics.location_b?.competitors?.slice(0, 5).map((c: any, idx: number) => (
                        <Marker
                          key={`compB-${idx}`}
                          position={[c.latitude || c.lat || selectedReport.metrics.locBCoords[0], c.longitude || c.lon || selectedReport.metrics.locBCoords[1]]}
                          icon={createMarkerIcon('#8b5cf6', `Comp B${idx + 1}`, `B${idx + 1}`)}
                        >
                          <Popup>
                            <div className="text-[11px] text-slate-700 min-w-44 p-1">
                              <strong>Competitor B{idx + 1}</strong>
                              <h4 className="font-extrabold text-xs">{c.name}</h4>
                              <p>Rating: ★ {c.rating} ({c.reviews || c.user_ratings_total || 0} reviews)</p>
                            </div>
                          </Popup>
                        </Marker>
                      ))}

                      {activePopupPlace && (
                        <Popup
                          className="yellow-popup"
                          position={[
                            activePopupPlace.latitude || activePopupPlace.lat,
                            activePopupPlace.longitude || activePopupPlace.lng || activePopupPlace.lon
                          ]}
                          eventHandlers={{ remove: () => setActivePopupPlace(null) }}
                        >
                          <div className="p-3 font-sans min-w-[200px] text-slate-800 space-y-2 text-left">
                            <h4 className="font-extrabold text-xs text-[#FFBA00] leading-tight pr-4">{activePopupPlace.name}</h4>
                            <span className="inline-block text-[8px] font-black uppercase text-slate-500 tracking-wider mt-0.5">{activePopupPlace.category || 'Competitor'}</span>
                            <div className="space-y-1 text-[10px] text-slate-700 font-semibold pt-1">
                              {activePopupPlace.rating !== undefined && (
                                <div className="flex items-center gap-1 text-amber-500 font-bold">
                                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 border-none" />
                                  <span>{activePopupPlace.rating ? activePopupPlace.rating.toFixed(1) : '0.0'} / 5</span>
                                  <span className="text-slate-500 font-normal">({activePopupPlace.user_ratings_total || activePopupPlace.reviews || 0} reviews)</span>
                                </div>
                              )}
                              <div className="flex items-start gap-1 leading-tight text-slate-600">
                                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                <span className="truncate max-w-[170px]">{activePopupPlace.address || "Address N/A"}</span>
                              </div>
                              {activePopupPlace.phone && activePopupPlace.phone !== 'Not Available' && (
                                <div className="flex items-center gap-1 text-slate-600">
                                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>{activePopupPlace.phone}</span>
                                </div>
                              )}
                              {activePopupPlace.distance !== undefined && (
                                <div className="flex items-center gap-1 text-slate-600">
                                  <Compass className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>Distance: <span className="font-extrabold text-slate-900">{activePopupPlace.distance.toFixed(2)} km</span></span>
                                </div>
                              )}
                            </div>
                          </div>
                        </Popup>
                      )}
                    </MapContainer>
                  )}
                </div>
              </div>

              {/* Side-by-side KPI Comparisons Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
                  <span className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">Location A Summary</span>
                  <h4 className="text-lg font-black text-slate-900 dark:text-slate-100 truncate mt-1">{selectedReport.metrics.locAName}</h4>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="p-3.5 bg-indigo-500/5 rounded-xl border border-indigo-500/10">
                      <span className="text-[8px] text-slate-500 uppercase tracking-widest block font-bold">Opportunity Score</span>
                      <span className="text-2xl font-black text-indigo-400 font-mono block mt-1">
                        {selectedReport.metrics.location_a?.scores?.opportunity_score || selectedReport.metrics.location_a?.suitabilityScore || 50}%
                      </span>
                    </div>
                    <div className="p-3.5 bg-indigo-500/5 rounded-xl border border-indigo-500/10">
                      <span className="text-[8px] text-slate-500 uppercase tracking-widest block font-bold">Competitors</span>
                      <span className="text-2xl font-black text-indigo-400 font-mono block mt-1">
                        {selectedReport.metrics.location_a?.competitors?.length || 0} Records
                      </span>
                    </div>
                  </div>
                </div>

                <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
                  <span className="text-[10px] font-black uppercase text-violet-400 tracking-wider">Location B Summary</span>
                  <h4 className="text-lg font-black text-slate-900 dark:text-slate-100 truncate mt-1">{selectedReport.metrics.locBName}</h4>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="p-3.5 bg-violet-500/5 rounded-xl border border-violet-500/10">
                      <span className="text-[8px] text-slate-500 uppercase tracking-widest block font-bold">Opportunity Score</span>
                      <span className="text-2xl font-black text-violet-400 font-mono block mt-1">
                        {selectedReport.metrics.location_b?.scores?.opportunity_score || selectedReport.metrics.location_b?.suitabilityScore || 50}%
                      </span>
                    </div>
                    <div className="p-3.5 bg-violet-500/5 rounded-xl border border-violet-500/10">
                      <span className="text-[8px] text-slate-500 uppercase tracking-widest block font-bold">Competitors</span>
                      <span className="text-2xl font-black text-violet-400 font-mono block mt-1">
                        {selectedReport.metrics.location_b?.competitors?.length || 0} Records
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Comparative Matrix Table */}
              <div className={`p-6 rounded-2xl border ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/80'}`}>
                <h3 className="text-sm font-black mb-6 uppercase tracking-wider flex items-center gap-2 text-[#FFBA00]">
                  <Columns className="w-5 h-5" /> Comparative Matrix
                </h3>
                
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-500/10">
                        <th className="pb-3.5 font-black text-slate-400 uppercase tracking-wider text-[9px]">Suitability KPI Parameter</th>
                        <th className="pb-3.5 font-black text-indigo-400 uppercase tracking-wider">{selectedReport.metrics.locAName.split(',')[0]} (A)</th>
                        <th className="pb-3.5 font-black text-violet-400 uppercase tracking-wider">{selectedReport.metrics.locBName.split(',')[0]} (B)</th>
                        <th className="pb-3.5 font-black text-slate-400 uppercase tracking-wider text-[9px] text-right">Top Opportunity Match</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-500/10 font-semibold text-slate-655 dark:text-slate-300">
                      {(() => {
                        const getAverageRating = (res: any) => {
                          const comps = res.competitors || [];
                          if (comps.length === 0) return 0;
                          return parseFloat((comps.reduce((acc: number, c: any) => acc + (c.rating || 0), 0) / comps.length).toFixed(2));
                        };

                        const getAverageReviews = (res: any) => {
                          const comps = res.competitors || [];
                          if (comps.length === 0) return 0;
                          return Math.round(comps.reduce((acc: number, c: any) => acc + (c.user_ratings_total || c.reviews || 0), 0) / comps.length);
                        };

                        const getSchoolsCount = (res: any) => {
                          const edu = res.categorized_pois?.education || [];
                          return edu.filter((p: any) => p.category?.toLowerCase().includes('school')).length;
                        };

                        const getCollegesCount = (res: any) => {
                          const edu = res.categorized_pois?.education || [];
                          return edu.filter((p: any) => !p.category?.toLowerCase().includes('school')).length;
                        };

                        const resA = selectedReport.metrics.location_a || {};
                        const resB = selectedReport.metrics.location_b || {};

                        const oppA = resA.scores?.opportunity_score || resA.suitabilityScore || 0;
                        const oppB = resB.scores?.opportunity_score || resB.suitabilityScore || 0;

                        const ratingA = getAverageRating(resA);
                        const ratingB = getAverageRating(resB);

                        const reviewsA = getAverageReviews(resA);
                        const reviewsB = getAverageReviews(resB);

                        const schoolsA = getSchoolsCount(resA);
                        const schoolsB = getSchoolsCount(resB);

                        const collegesA = getCollegesCount(resA);
                        const collegesB = getCollegesCount(resB);

                        const compScoreA = resA.scores?.competition_score || resA.competitionScore || 0;
                        const compScoreB = resB.scores?.competition_score || resB.competitionScore || 0;

                        const demandA = resA.scores?.demand_score || resA.demandScore || 0;
                        const demandB = resB.scores?.demand_score || resB.demandScore || 0;

                        const rows = [
                          { label: 'Suitability Score (Opportunity)', a: oppA, b: oppB, displayA: `${oppA}%`, displayB: `${oppB}%`, win: oppA >= oppB ? 'A' : 'B' },
                          { label: 'Demand Index Score', a: demandA, b: demandB, displayA: `${demandA}%`, displayB: `${demandB}%`, win: demandA >= demandB ? 'A' : 'B' },
                          { label: 'Competition Index Score', a: compScoreA, b: compScoreB, displayA: `${compScoreA}%`, displayB: `${compScoreB}%`, win: compScoreA <= compScoreB ? 'A' : 'B' },
                          { label: 'Competitor Count (Radius)', a: resA.competitors?.length || 0, b: resB.competitors?.length || 0, displayA: `${resA.competitors?.length || 0} comps`, displayB: `${resB.competitors?.length || 0} comps`, win: (resA.competitors?.length || 0) <= (resB.competitors?.length || 0) ? 'A' : 'B' },
                          { label: 'Average Competitor Rating', a: ratingA, b: ratingB, displayA: `${ratingA} ★`, displayB: `${ratingB} ★`, win: ratingA <= ratingB || ratingA === 0 ? 'B' : 'A' },
                          { label: 'Average Competitor Reviews', a: reviewsA, b: reviewsB, displayA: `${reviewsA} reviews`, displayB: `${reviewsB} reviews`, win: reviewsA <= reviewsB ? 'B' : 'A' },
                          { label: 'Nearby Schools', a: schoolsA, b: schoolsB, displayA: `${schoolsA} schools`, displayB: `${schoolsB} schools`, win: schoolsA >= schoolsB ? 'A' : 'B' },
                          { label: 'Nearby Colleges/Universities', a: collegesA, b: collegesB, displayA: `${collegesA} colleges`, displayB: `${collegesB} colleges`, win: collegesA >= collegesB ? 'A' : 'B' },
                        ];

                        return rows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-500/5">
                            <td className="py-4 pr-4 font-bold text-slate-500 dark:text-slate-400 text-left">{row.label}</td>
                            <td className="py-4 text-indigo-500 font-mono">{row.displayA}</td>
                            <td className="py-4 text-violet-500 font-mono">{row.displayB}</td>
                            <td className="py-4 text-right">
                              <span className={`px-2 py-0.5 rounded font-black text-[9px] uppercase tracking-wider ${
                                row.win === 'A' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/10' : 'bg-violet-500/10 text-violet-400 border border-violet-500/10'
                              }`}>
                                Location {row.win} ({row.win === 'A' ? selectedReport.metrics.locAName.split(',')[0] : selectedReport.metrics.locBName.split(',')[0]})
                              </span>
                            </td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Comparison Visual Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
                  <h4 className="text-xs font-black uppercase text-slate-500 mb-4 flex items-center gap-1"><TrendingUp className="w-4 h-4 text-slate-400" /> Multi-Index Comparative Matrix</h4>
                  <div className="h-64 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={(() => {
                          const resA = selectedReport.metrics.location_a || {};
                          const resB = selectedReport.metrics.location_b || {};
                          const nameA = selectedReport.metrics.locAName.split(',')[0];
                          const nameB = selectedReport.metrics.locBName.split(',')[0];
                          return [
                            { name: 'Suitability', [nameA]: resA.scores?.opportunity_score || resA.suitabilityScore || 50, [nameB]: resB.scores?.opportunity_score || resB.suitabilityScore || 50 },
                            { name: 'Demand', [nameA]: resA.scores?.demand_score || resA.demandScore || 50, [nameB]: resB.scores?.demand_score || resB.demandScore || 50 },
                            { name: 'Competition', [nameA]: resA.scores?.competition_score || resA.competitionScore || 50, [nameB]: resB.scores?.competition_score || resB.competitionScore || 50 },
                            { name: 'Growth', [nameA]: resA.scores?.growth_potential || resA.aiAnalysis?.growth_potential || 65, [nameB]: resB.scores?.growth_potential || resB.aiAnalysis?.growth_potential || 65 },
                          ];
                        })()}
                        margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "#e2e8f0"} />
                        <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} />
                        <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} />
                        <Tooltip contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#fff', border: 'none', borderRadius: '12px' }} />
                        <Bar dataKey={selectedReport.metrics.locAName.split(',')[0]} fill="#6366f1" radius={[4, 4, 0, 0]} />
                        <Bar dataKey={selectedReport.metrics.locBName.split(',')[0]} fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '8px' }} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Competitor count comparison chart */}
                <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
                  <h4 className="text-xs font-black uppercase text-slate-500 mb-4 flex items-center gap-1"><Users className="w-4 h-4 text-slate-400" /> Active Competitor Counts</h4>
                  <div className="h-64 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={[
                          { 
                            name: 'Competitors', 
                            [selectedReport.metrics.locAName.split(',')[0]]: selectedReport.metrics.location_a?.competitors?.length || 0,
                            [selectedReport.metrics.locBName.split(',')[0]]: selectedReport.metrics.location_b?.competitors?.length || 0
                          }
                        ]}
                        margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "#e2e8f0"} />
                        <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} />
                        <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} />
                        <Tooltip contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#fff', border: 'none', borderRadius: '12px' }} />
                        <Bar dataKey={selectedReport.metrics.locAName.split(',')[0]} fill="#6366f1" radius={[4, 4, 0, 0]} barSize={36} />
                        <Bar dataKey={selectedReport.metrics.locBName.split(',')[0]} fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={36} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '8px' }} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Detailed Competitors Side-by-Side Lists */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                
                {/* Location A Detailed Competitors */}
                <div className={`p-5 rounded-2xl border text-left ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-500/10 mb-4">
                    <span className="w-5 h-5 rounded-full bg-indigo-500/15 text-indigo-400 font-black text-[10px] flex items-center justify-center">A</span>
                    <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200 truncate">{selectedReport.metrics.locAName.split(',')[0]} Competitors</h4>
                  </div>
                  
                  <div className="space-y-4">
                    {selectedReport.metrics.location_a?.competitors?.slice(0, 5).map((comp: any, idx: number) => {
                      const hasPhone = comp.phone && comp.phone !== 'Not Available' && comp.phone !== 'N/A';
                      const hasWebsite = comp.website && comp.website !== 'Not Available' && comp.website !== 'N/A';
                      return (
                        <div 
                          key={`detCompA-${idx}`}
                          className="p-4 bg-slate-500/5 hover:bg-slate-500/10 border border-slate-200/50 dark:border-white/5 rounded-2xl transition-all shadow-sm space-y-3"
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <h5 className="font-extrabold text-sm text-slate-855 dark:text-slate-200 leading-snug">{comp.name}</h5>
                              <span className="inline-block text-[9px] font-black uppercase text-[#FFBA00] tracking-wider mt-1">{comp.category || selectedReport.category}</span>
                            </div>
                            <span className="text-[10px] font-bold text-slate-400 bg-slate-500/10 px-2 py-0.5 rounded-lg shrink-0">
                              A{idx + 1}
                            </span>
                          </div>

                          <div className="flex flex-col gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-semibold font-sans">
                            <div className="flex items-center gap-1.5 text-amber-500 font-bold">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 border-none" />
                              <span>{comp.rating ? comp.rating.toFixed(1) : '0.0'} / 5</span>
                              <span className="text-slate-400 font-normal">({comp.user_ratings_total || comp.reviews || 0} reviews)</span>
                            </div>

                            <div className="flex items-start gap-1.5 leading-snug text-slate-600 dark:text-slate-350">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <span>{comp.address || "Address Not Available"}</span>
                            </div>

                            {hasPhone && (
                              <div className="flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <a href={`tel:${comp.phone}`} className="hover:text-indigo-400 hover:underline font-bold text-slate-655 dark:text-slate-350">{comp.phone}</a>
                              </div>
                            )}

                            {hasWebsite && (
                              <div className="flex items-center gap-1.5">
                                <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <a href={comp.website.startsWith('http') ? comp.website : `http://${comp.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-400 hover:underline truncate max-w-[200px] font-bold text-slate-655 dark:text-slate-350">{comp.website}</a>
                              </div>
                            )}

                            <div className="flex items-center gap-1.5">
                              <Compass className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>Distance: <span className="font-extrabold text-slate-700 dark:text-slate-300">{comp.distance?.toFixed(2)} km</span></span>
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2 border-t border-slate-500/10 mt-2">
                            <button
                              onClick={() => {
                                const targetCoords: [number, number] = [
                                  comp.latitude || comp.lat || selectedReport.metrics.locACoords[0],
                                  comp.longitude || comp.lng || selectedReport.metrics.locACoords[1]
                                ];
                                setCompareMapTarget(targetCoords);
                                setCompareMapZoom(16);
                                setCompareViewMode('A');
                                setActivePopupPlace(comp);
                                document.getElementById('compare-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              }}
                              className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-[#FFBA00] rounded-xl text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center border-none"
                            >
                              Show on Map
                            </button>
                            
                            {comp.google_maps_url && (
                              <a
                                href={comp.google_maps_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 py-2 bg-slate-500/5 hover:bg-slate-500/10 text-slate-700 dark:text-slate-350 border border-slate-500/10 rounded-xl text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center block hover:no-underline"
                              >
                                Open Maps
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {(!selectedReport.metrics.location_a?.competitors || selectedReport.metrics.location_a.competitors.length === 0) && (
                      <p className="text-xs text-slate-555">No competitors found in this radius.</p>
                    )}
                  </div>
                </div>

                {/* Location B Detailed Competitors */}
                <div className={`p-5 rounded-2xl border text-left ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-500/10 mb-4">
                    <span className="w-5 h-5 rounded-full bg-violet-500/15 text-violet-400 font-black text-[10px] flex items-center justify-center">B</span>
                    <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200 truncate">{selectedReport.metrics.locBName.split(',')[0]} Competitors</h4>
                  </div>
                  
                  <div className="space-y-4">
                    {selectedReport.metrics.location_b?.competitors?.slice(0, 5).map((comp: any, idx: number) => {
                      const hasPhone = comp.phone && comp.phone !== 'Not Available' && comp.phone !== 'N/A';
                      const hasWebsite = comp.website && comp.website !== 'Not Available' && comp.website !== 'N/A';
                      return (
                        <div 
                          key={`detCompB-${idx}`}
                          className="p-4 bg-slate-500/5 hover:bg-slate-500/10 border border-slate-200/50 dark:border-white/5 rounded-2xl transition-all shadow-sm space-y-3"
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <h5 className="font-extrabold text-sm text-slate-855 dark:text-slate-200 leading-snug">{comp.name}</h5>
                              <span className="inline-block text-[9px] font-black uppercase text-[#FFBA00] tracking-wider mt-1">{comp.category || selectedReport.category}</span>
                            </div>
                            <span className="text-[10px] font-bold text-slate-400 bg-slate-500/10 px-2 py-0.5 rounded-lg shrink-0">
                              B{idx + 1}
                            </span>
                          </div>

                          <div className="flex flex-col gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-semibold font-sans">
                            <div className="flex items-center gap-1.5 text-amber-500 font-bold">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 border-none" />
                              <span>{comp.rating ? comp.rating.toFixed(1) : '0.0'} / 5</span>
                              <span className="text-slate-400 font-normal">({comp.user_ratings_total || comp.reviews || 0} reviews)</span>
                            </div>

                            <div className="flex items-start gap-1.5 leading-snug text-slate-600 dark:text-slate-350">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <span>{comp.address || "Address Not Available"}</span>
                            </div>

                            {hasPhone && (
                              <div className="flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <a href={`tel:${comp.phone}`} className="hover:text-indigo-400 hover:underline font-bold text-slate-655 dark:text-slate-350">{comp.phone}</a>
                              </div>
                            )}

                            {hasWebsite && (
                              <div className="flex items-center gap-1.5">
                                <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <a href={comp.website.startsWith('http') ? comp.website : `http://${comp.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-400 hover:underline truncate max-w-[200px] font-bold text-slate-655 dark:text-slate-350">{comp.website}</a>
                              </div>
                            )}

                            <div className="flex items-center gap-1.5">
                              <Compass className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>Distance: <span className="font-extrabold text-slate-700 dark:text-slate-300">{comp.distance?.toFixed(2)} km</span></span>
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2 border-t border-slate-500/10 mt-2">
                            <button
                              onClick={() => {
                                const targetCoords: [number, number] = [
                                  comp.latitude || comp.lat || selectedReport.metrics.locBCoords[0],
                                  comp.longitude || comp.lon || selectedReport.metrics.locBCoords[1]
                                ];
                                setCompareMapTarget(targetCoords);
                                setCompareMapZoom(16);
                                setCompareViewMode('B');
                                setActivePopupPlace(comp);
                                document.getElementById('compare-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              }}
                              className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-[#FFBA00] rounded-xl text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center border-none"
                            >
                              Show on Map
                            </button>
                            
                            {comp.google_maps_url && (
                              <a
                                href={comp.google_maps_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 py-2 bg-slate-500/5 hover:bg-slate-500/10 text-slate-700 dark:text-slate-300 border border-slate-500/10 rounded-xl text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center block hover:no-underline"
                              >
                                Open Maps
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {(!selectedReport.metrics.location_b?.competitors || selectedReport.metrics.location_b.competitors.length === 0) && (
                      <p className="text-xs text-slate-555">No competitors found in this radius.</p>
                    )}
                  </div>
                </div>

              </div>

              {/* Detailed Nearby Important Places (POIs) Side-by-Side Lists */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                
                {/* Location A POIs */}
                <div className={`p-5 rounded-2xl border text-left ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-500/10 mb-4">
                    <span className="w-5 h-5 rounded-full bg-indigo-500/15 text-indigo-400 font-black text-[10px] flex items-center justify-center">A</span>
                    <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200 truncate">Nearby POIs & Infrastructure - Location A</h4>
                  </div>
                  
                  <div className="space-y-3">
                    {(() => {
                      const listA = [
                        ...(selectedReport.metrics.location_a?.categorized_pois?.education || []),
                        ...(selectedReport.metrics.location_a?.categorized_pois?.supporting_businesses || []),
                        ...(selectedReport.metrics.location_a?.categorized_pois?.healthcare || []),
                        ...(selectedReport.metrics.location_a?.categorized_pois?.transportation || []),
                        ...(selectedReport.metrics.location_a?.categorized_pois?.financial_services || []),
                        ...(selectedReport.metrics.location_a?.categorized_pois?.commercial || [])
                      ];
                      
                      // Deduplicate listA by name/lat/lon
                      const seen = new Set();
                      const dedupedA = listA.filter(p => {
                        const key = `${p.name?.toLowerCase()}|${p.latitude || p.lat}|${p.longitude || p.lng}`;
                        if (!seen.has(key)) {
                          seen.add(key);
                          return true;
                        }
                        return false;
                      });

                      if (dedupedA.length === 0) {
                        return <p className="text-xs text-slate-555">No major anchor facilities detected in perimeter A.</p>;
                      }

                      return dedupedA.slice(0, 5).map((item: any, idx: number) => (
                        <div key={idx} className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                          isDark ? 'bg-slate-900/20 border-white/5' : 'bg-slate-50 border-slate-200/50'
                        }`}>
                          <div className="space-y-0.5">
                            <span className="block font-black text-slate-800 dark:text-slate-200 capitalize">{item.name}</span>
                            <span className="text-[10px] text-slate-405 font-semibold">Category: {item.category || "Anchor"}</span>
                          </div>
                          <span className="text-indigo-500 font-extrabold shrink-0 ml-2">{item.distance?.toFixed(2)} km away</span>
                        </div>
                      ));
                    })()}
                  </div>
                </div>

                {/* Location B POIs */}
                <div className={`p-5 rounded-2xl border text-left ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-500/10 mb-4">
                    <span className="w-5 h-5 rounded-full bg-violet-500/15 text-violet-400 font-black text-[10px] flex items-center justify-center">B</span>
                    <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200 truncate">Nearby POIs & Infrastructure - Location B</h4>
                  </div>
                  
                  <div className="space-y-3">
                    {(() => {
                      const listB = [
                        ...(selectedReport.metrics.location_b?.categorized_pois?.education || []),
                        ...(selectedReport.metrics.location_b?.categorized_pois?.supporting_businesses || []),
                        ...(selectedReport.metrics.location_b?.categorized_pois?.healthcare || []),
                        ...(selectedReport.metrics.location_b?.categorized_pois?.transportation || []),
                        ...(selectedReport.metrics.location_b?.categorized_pois?.financial_services || []),
                        ...(selectedReport.metrics.location_b?.categorized_pois?.commercial || [])
                      ];
                      
                      // Deduplicate listB by name/lat/lon
                      const seen = new Set();
                      const dedupedB = listB.filter(p => {
                        const key = `${p.name?.toLowerCase()}|${p.latitude || p.lat}|${p.longitude || p.lng}`;
                        if (!seen.has(key)) {
                          seen.add(key);
                          return true;
                        }
                        return false;
                      });

                      if (dedupedB.length === 0) {
                        return <p className="text-xs text-slate-555">No major anchor facilities detected in perimeter B.</p>;
                      }

                      return dedupedB.slice(0, 5).map((item: any, idx: number) => (
                        <div key={idx} className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                          isDark ? 'bg-slate-900/20 border-white/5' : 'bg-white border-slate-200/50'
                        }`}>
                          <div className="space-y-0.5">
                            <span className="block font-black text-slate-800 dark:text-slate-200 capitalize">{item.name}</span>
                            <span className="text-[10px] text-slate-405 font-semibold">Category: {item.category || "Anchor"}</span>
                          </div>
                          <span className="text-violet-500 font-extrabold shrink-0 ml-2">{item.distance?.toFixed(2)} km away</span>
                        </div>
                      ));
                    })()}
                  </div>
                </div>

              </div>

              {/* AI Comparison Analysis report */}
              {selectedReport.metrics.ai_report && (
                <div className={`p-6 rounded-3xl border text-slate-900 dark:text-slate-100 leading-relaxed ${
                  isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'
                }`}>
                  <h3 className="font-extrabold text-sm text-[#FFBA00] uppercase tracking-wider mb-6 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#FFBA00]" /> Groq AI Advisor Verdict
                  </h3>
                  
                  {/* Executive Summary */}
                  {selectedReport.metrics.ai_report.executive_summary ? (
                    <>
                      {selectedReport.metrics.ai_report.executive_summary && (
                        <div className="mb-6 p-4.5 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 text-left">
                          <span className="text-[10px] font-black text-indigo-550 uppercase tracking-widest block mb-2">Executive Recommendation Summary</span>
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{selectedReport.metrics.ai_report.executive_summary}</p>
                        </div>
                      )}

                      {/* Verdict Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                        {/* Location A details */}
                        <div className="bg-slate-500/5 border border-slate-500/10 p-5 rounded-2xl space-y-3">
                          <span className="text-[10px] font-black uppercase text-indigo-550 tracking-wider">Analysis: Location A</span>
                          <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">{selectedReport.metrics.locAName.split(',')[0]}</h4>
                          <div className="space-y-1.5 text-xs text-slate-850 dark:text-slate-200 font-semibold">
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Competitors Quality:</strong> {selectedReport.metrics.ai_report.location_a_analysis?.competitor_quality || 'N/A'}</p>
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Competitors Count:</strong> {selectedReport.metrics.ai_report.location_a_analysis?.competitor_count || 'N/A'}</p>
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Infrastructure Support:</strong> {selectedReport.metrics.ai_report.location_a_analysis?.nearby_schools_colleges || 'N/A'}</p>
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Strengths:</strong> {selectedReport.metrics.ai_report.location_a_analysis?.strengths?.join(', ') || 'N/A'}</p>
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Opportunities:</strong> {selectedReport.metrics.ai_report.location_a_analysis?.customer_opportunities?.join(', ') || 'N/A'}</p>
                          </div>
                        </div>

                        {/* Location B details */}
                        <div className="bg-slate-500/5 border border-slate-500/10 p-5 rounded-2xl space-y-3">
                          <span className="text-[10px] font-black uppercase text-violet-550 tracking-wider">Analysis: Location B</span>
                          <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">{selectedReport.metrics.locBName.split(',')[0]}</h4>
                          <div className="space-y-1.5 text-xs text-slate-850 dark:text-slate-200 font-semibold">
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Competitors Quality:</strong> {selectedReport.metrics.ai_report.location_b_analysis?.competitor_quality || 'N/A'}</p>
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Competitors Count:</strong> {selectedReport.metrics.ai_report.location_b_analysis?.competitor_count || 'N/A'}</p>
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Infrastructure Support:</strong> {selectedReport.metrics.ai_report.location_b_analysis?.nearby_schools_colleges || 'N/A'}</p>
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Strengths:</strong> {selectedReport.metrics.ai_report.location_b_analysis?.strengths?.join(', ') || 'N/A'}</p>
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Opportunities:</strong> {selectedReport.metrics.ai_report.location_b_analysis?.customer_opportunities?.join(', ') || 'N/A'}</p>
                          </div>
                        </div>
                      </div>

                      {/* Competitor Comparisons & Hour gaps */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left mt-6">
                        <div className="bg-slate-500/5 border border-slate-500/10 p-5 rounded-2xl space-y-2">
                          <span className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest block">Competitor Ratings & Reviews comparison</span>
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{selectedReport.metrics.ai_report.competitor_comparison?.ratings_reviews}</p>
                          {selectedReport.metrics.ai_report.competitor_comparison?.stronger_competitors_location && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-500 font-bold mt-1 bg-slate-500/5 p-2 rounded-xl">
                              <strong className="text-slate-900 dark:text-slate-100">Competitively Stronger Location:</strong> {selectedReport.metrics.ai_report.competitor_comparison.stronger_competitors_location}
                            </p>
                          )}
                        </div>

                        <div className="bg-slate-500/5 border border-slate-500/10 p-5 rounded-2xl space-y-2">
                          <span className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest block">Operating Hour Gaps & Recommended Schedules</span>
                          <div className="space-y-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Common hours:</strong> {selectedReport.metrics.ai_report.operating_hours_analysis?.common_opening_times} - {selectedReport.metrics.ai_report.operating_hours_analysis?.common_closing_times}</p>
                            <p><strong className="text-slate-900 dark:text-slate-100 font-black">Hour gaps:</strong> {selectedReport.metrics.ai_report.operating_hours_analysis?.possible_operating_hour_gaps}</p>
                            <p className="text-emerald-600 dark:text-emerald-500 font-extrabold"><strong className="text-emerald-700 dark:text-emerald-450 font-black">Suggested hours:</strong> {selectedReport.metrics.ai_report.operating_hours_analysis?.suggested_opening_time} - {selectedReport.metrics.ai_report.operating_hours_analysis?.suggested_closing_time}</p>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    selectedReport.metrics.ai_report.report && (
                      <div className="mt-4 p-5 bg-slate-500/5 border border-slate-500/10 rounded-2xl text-left whitespace-normal text-xs font-semibold leading-relaxed text-slate-900 dark:text-slate-100 space-y-2">
                        {renderFormattedMarkdown(selectedReport.metrics.ai_report.report)}
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          ) : (
            
            // ──────────────────────────────────────────────────────────────────────────
            // CASE B: STANDARD Geo-Diagnostic Search REPORT DETAILED VIEW
            // ──────────────────────────────────────────────────────────────────────────
            <div className="space-y-8 animate-slide-up-fade">
              
              {/* KPIs Overview cards grid */}
              <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                {[
                  { label: "Opportunity Score", score: selectedReport.metrics?.scores?.opportunity_score || selectedReport.metrics?.suitabilityScore || 50, color: "text-indigo-400 bg-indigo-500/10" },
                  { label: "Competition Index", score: selectedReport.metrics?.scores?.competition_score || selectedReport.metrics?.competitionScore || 45, color: "text-rose-400 bg-rose-500/10" },
                  { label: "Demand Score", score: selectedReport.metrics?.scores?.demand_score || selectedReport.metrics?.demandScore || 55, color: "text-amber-400 bg-amber-500/10" },
                  { label: "Growth Potential", score: selectedReport.metrics?.scores?.growth_potential || selectedReport.metrics?.aiAnalysis?.growth_potential || 65, color: "text-emerald-400 bg-emerald-500/10" },
                  { label: "Population Index", score: selectedReport.metrics?.scores?.population_score || selectedReport.metrics?.aiAnalysis?.population_score || 75, color: "text-teal-400 bg-teal-500/10" },
                  { label: "Risk Level", score: selectedReport.metrics?.scores?.risk_level || selectedReport.metrics?.aiAnalysis?.risk_level || getRiskLabel(selectedReport.metrics?.scores?.opportunity_score || selectedReport.metrics?.suitabilityScore || 50).split(' ')[0], color: (selectedReport.metrics?.scores?.risk_level || selectedReport.metrics?.aiAnalysis?.risk_level || getRiskLabel(selectedReport.metrics?.scores?.opportunity_score || selectedReport.metrics?.suitabilityScore || 50).split(' ')[0]) === 'Low' ? 'text-emerald-400 bg-emerald-500/10' : (selectedReport.metrics?.scores?.risk_level || selectedReport.metrics?.aiAnalysis?.risk_level || getRiskLabel(selectedReport.metrics?.scores?.opportunity_score || selectedReport.metrics?.suitabilityScore || 50).split(' ')[0]) === 'Medium' ? 'text-amber-400 bg-amber-500/10' : 'text-rose-400 bg-rose-500/10' }
                ].map((kpi, idx) => (
                  <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'glass-panel border-white/5 bg-slate-900/30' : 'bg-white border-slate-200'} text-center`}>
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{kpi.label}</span>
                    <div className={`text-2xl font-bold mt-2 py-1 px-2.5 rounded-lg inline-block font-mono ${kpi.color}`}>
                      {kpi.score}
                    </div>
                  </div>
                ))}
              </div>

              {/* Main Layout containing Map and SWOT details side-by-side */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Proximity map container */}
                <div id="standard-map-section" className={`lg:col-span-2 p-4 rounded-2xl border flex flex-col justify-between ${
                  isDark ? 'glass-panel border-white/5' : 'bg-white border-slate-200'
                }`}>
                  <h3 className="text-base font-bold mb-3 flex items-center gap-1.5"><MapPin className="w-5 h-5 text-indigo-400" /> Map Proximity Grid</h3>
                  <div className="h-80 w-full rounded-xl overflow-hidden relative">
                    {isMounted && (
                      <MapContainer
                        center={mapCenter}
                        zoom={mapZoom}
                        style={{ height: '100%', width: '100%' }}
                        scrollWheelZoom={false}
                      >
                        <TileLayer
                          attribution='&copy; OpenStreetMap contributors'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          className={isDark ? 'dark-theme-map' : ''}
                        />
                        <MapController center={mapCenter} zoom={mapZoom} />
                        <Circle
                          center={[selectedReport.latitude, selectedReport.longitude]}
                          radius={selectedReport.radius * 1000}
                          pathOptions={{ color: '#6366f1', fillColor: '#6366f1', fillOpacity: 0.1 }}
                        />
                        <Marker position={[selectedReport.latitude, selectedReport.longitude]} />
                        {selectedReport.metrics?.competitors?.map((comp: any, idx: number) => (
                          <Marker key={idx} position={[comp.latitude || comp.lat || 0, comp.longitude || comp.lng || 0]} />
                        ))}

                        {activePopupPlace && (
                          <Popup
                            className="yellow-popup"
                            position={[
                              activePopupPlace.latitude || activePopupPlace.lat,
                              activePopupPlace.longitude || activePopupPlace.lng || activePopupPlace.lon
                            ]}
                            eventHandlers={{ remove: () => setActivePopupPlace(null) }}
                          >
                            <div className="p-3 font-sans min-w-[200px] text-slate-800 space-y-2 text-left">
                              <h4 className="font-extrabold text-xs text-[#FFBA00] leading-tight pr-4">{activePopupPlace.name}</h4>
                              <span className="inline-block text-[8px] font-black uppercase text-slate-500 tracking-wider mt-0.5">{activePopupPlace.category || 'Competitor'}</span>
                              <div className="space-y-1 text-[10px] text-slate-700 font-semibold pt-1">
                                {activePopupPlace.rating !== undefined && (
                                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 border-none" />
                                    <span>{activePopupPlace.rating ? activePopupPlace.rating.toFixed(1) : '0.0'} / 5</span>
                                    <span className="text-slate-500 font-normal">({activePopupPlace.user_ratings_total || activePopupPlace.reviews || 0} reviews)</span>
                                  </div>
                                )}
                                <div className="flex items-start gap-1 leading-tight text-slate-600">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                  <span className="truncate max-w-[170px]">{activePopupPlace.address || "Address N/A"}</span>
                                </div>
                                {activePopupPlace.phone && activePopupPlace.phone !== 'Not Available' && (
                                  <div className="flex items-center gap-1 text-slate-600">
                                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span>{activePopupPlace.phone}</span>
                                  </div>
                                )}
                                {activePopupPlace.distance !== undefined && (
                                  <div className="flex items-center gap-1 text-slate-600">
                                    <Compass className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span>Distance: <span className="font-extrabold text-slate-900">{activePopupPlace.distance.toFixed(2)} km</span></span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </Popup>
                        )}
                      </MapContainer>
                    )}
                  </div>
                </div>

                {/* SWOT Board */}
                <div className={`p-5 rounded-2xl border flex flex-col justify-between ${
                  isDark ? 'glass-panel border-white/5' : 'bg-white border-slate-200'
                }`}>
                  <h3 className="text-sm font-black uppercase text-[#FFBA00] tracking-wider mb-3 flex items-center gap-1"><Sparkles className="w-4 h-4" /> SWOT Analysis</h3>
                  
                  {selectedReport.metrics?.aiAnalysis?.swot_analysis ? (
                    <div className="grid grid-cols-2 gap-2 text-[10px] flex-grow">
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/10 text-left">
                        <span className="font-black text-emerald-400 block mb-1">Strengths</span>
                        <ul className="list-disc pl-3 text-[9px] text-slate-500 dark:text-slate-400 space-y-0.5">
                          {selectedReport.metrics.aiAnalysis.swot_analysis.strengths?.slice(0, 2).map((s: string, i: number) => <li key={i} className="leading-tight font-semibold">{s}</li>)}
                        </ul>
                      </div>
                      <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/10 text-left">
                        <span className="font-black text-rose-400 block mb-1">Weaknesses</span>
                        <ul className="list-disc pl-3 text-[9px] text-slate-500 dark:text-slate-400 space-y-0.5">
                          {selectedReport.metrics.aiAnalysis.swot_analysis.weaknesses?.slice(0, 2).map((w: string, i: number) => <li key={i} className="leading-tight font-semibold">{w}</li>)}
                        </ul>
                      </div>
                      <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/10 text-left">
                        <span className="font-black text-sky-400 block mb-1">Opportunities</span>
                        <ul className="list-disc pl-3 text-[9px] text-slate-500 dark:text-slate-400 space-y-0.5">
                          {selectedReport.metrics.aiAnalysis.swot_analysis.opportunities?.slice(0, 2).map((o: string, i: number) => <li key={i} className="leading-tight font-semibold">{o}</li>)}
                        </ul>
                      </div>
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/10 text-left">
                        <span className="font-black text-amber-400 block mb-1">Threats</span>
                        <ul className="list-disc pl-3 text-[9px] text-slate-500 dark:text-slate-400 space-y-0.5">
                          {selectedReport.metrics.aiAnalysis.swot_analysis.threats?.slice(0, 2).map((t: string, i: number) => <li key={i} className="leading-tight font-semibold">{t}</li>)}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-48 bg-slate-500/5 rounded-xl border border-dashed border-slate-500/10 text-xs text-slate-400">
                      SWOT board not archived for this snapshot.
                    </div>
                  )}
                </div>
              </div>

              {/* Charts section (Demographics and Saturation Radar) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className={`p-5 rounded-2xl border ${isDark ? 'glass-panel border-white/5' : 'bg-white border-slate-200'}`}>
                  <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5"><Users className="w-4.5 h-4.5 text-slate-400" /> Demographics Chart</h3>
                  <div className="h-56 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={getDemographicsChartData(selectedReport.metrics)}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.05)" : "#e2e8f0"} />
                        <XAxis dataKey="name" stroke={isDark ? "#64748b" : "#475569"} />
                        <YAxis stroke={isDark ? "#64748b" : "#475569"} />
                        <Tooltip contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#fff', border: 'none', borderRadius: '12px' }} />
                        <Bar dataKey="val" fill="#6366f1" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className={`p-5 rounded-2xl border ${isDark ? 'glass-panel border-white/5' : 'bg-white border-slate-200'}`}>
                  <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5"><TrendingUp className="w-4.5 h-4.5 text-slate-400" /> Scoring Metrics Radar</h3>
                  <div className="h-56 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="75%" data={getDemandSupplyChartData(selectedReport.metrics)}>
                        <PolarGrid stroke={isDark ? "rgba(255,255,255,0.05)" : "#cbd5e1"} />
                        <PolarAngleAxis dataKey="subject" stroke={isDark ? "#64748b" : "#475569"} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} stroke={isDark ? "#64748b" : "#475569"} />
                        <Radar name="Scoring" dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.25} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Strategic Advice */}
              {selectedReport.metrics?.aiAnalysis?.recommended_strategy && (
                <div className={`p-5 rounded-2xl border text-left space-y-4 ${
                  isDark ? 'glass-panel border-white/5' : 'bg-white border-slate-200'
                }`}>
                  <h3 className="text-sm font-black uppercase text-indigo-400 tracking-wider flex items-center gap-1.5"><ListTodo className="w-4.5 h-4.5" /> Strategic Advisor Advice</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <div className="p-3.5 bg-slate-500/5 border border-slate-500/10 rounded-2xl">
                      <span className="text-[9px] text-slate-500 uppercase block mb-1">Differentiation Strategy</span>
                      <p>{selectedReport.metrics.aiAnalysis.recommended_strategy.business_differentiation}</p>
                    </div>
                    <div className="p-3.5 bg-slate-500/5 border border-slate-500/10 rounded-2xl">
                      <span className="text-[9px] text-slate-500 uppercase block mb-1">Pricing Strategy</span>
                      <p>{selectedReport.metrics.aiAnalysis.recommended_strategy.pricing_strategy}</p>
                    </div>
                    <div className="p-3.5 bg-slate-500/5 border border-slate-500/10 rounded-2xl">
                      <span className="text-[9px] text-slate-500 uppercase block mb-1">Operating Hours Gap</span>
                      <p className="italic text-yellow-500">{selectedReport.metrics.aiAnalysis.competitor_operating_hours_analysis?.possible_operating_hour_gaps || "N/A"}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* POI Breakdown widgets */}
              <div className="space-y-4 text-left">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Business Infrastructure (POI Breakdown)</h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  <div className={`p-4 border rounded-2xl text-center group ${isDark ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/70'}`}>
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center mx-auto mb-2"><GraduationCap className="w-4.5 h-4.5 text-blue-500" /></div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase block">Education</span>
                    <span className="text-xl font-black text-slate-800 dark:text-slate-100">{selectedReport.metrics?.categorized_pois?.education?.length || 0}</span>
                  </div>
                  <div className={`p-4 border rounded-2xl text-center group ${isDark ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/70'}`}>
                    <div className="w-9 h-9 rounded-xl bg-rose-500/10 flex items-center justify-center mx-auto mb-2"><HeartPulse className="w-4.5 h-4.5 text-rose-500" /></div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase block">Healthcare</span>
                    <span className="text-xl font-black text-slate-800 dark:text-slate-100">{selectedReport.metrics?.categorized_pois?.healthcare?.length || 0}</span>
                  </div>
                  <div className={`p-4 border rounded-2xl text-center group ${isDark ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/70'}`}>
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-2"><Bus className="w-4.5 h-4.5 text-emerald-500" /></div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase block">Transport</span>
                    <span className="text-xl font-black text-slate-800 dark:text-slate-100">{selectedReport.metrics?.categorized_pois?.transportation?.length || 0}</span>
                  </div>
                  <div className={`p-4 border rounded-2xl text-center group ${isDark ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/70'}`}>
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center mx-auto mb-2"><Building2 className="w-4.5 h-4.5 text-amber-500" /></div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase block">Financial</span>
                    <span className="text-xl font-black text-slate-800 dark:text-slate-100">{selectedReport.metrics?.categorized_pois?.financial_services?.length || 0}</span>
                  </div>
                  <div className={`p-4 border rounded-2xl text-center group ${isDark ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/70'}`}>
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center mx-auto mb-2"><Briefcase className="w-4.5 h-4.5 text-indigo-500" /></div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase block">Commercial</span>
                    <span className="text-xl font-black text-slate-800 dark:text-slate-100">{selectedReport.metrics?.categorized_pois?.commercial?.length || 0}</span>
                  </div>
                </div>
              </div>

              {/* Complete Interactive Charts Layout (Gauge, Pie, Bar charts) */}
              <div className="space-y-4 text-left">
                <div className="flex items-center justify-between border-b border-slate-500/10 pb-2">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Detailed Geospatial Charts</h4>
                  
                  {/* Chart tab switcher */}
                  <div className="flex bg-slate-500/5 p-0.5 rounded-xl border border-slate-500/10 text-xs font-bold no-print">
                    {(['all', 'saturation', 'performance'] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setChartTab(tab)}
                        className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                          chartTab === tab ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400'
                        }`}
                      >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                  {(chartTab === 'all' || chartTab === 'saturation') && renderCompetitionLevelChart(selectedReport.metrics)}
                  {(chartTab === 'all' || chartTab === 'saturation') && renderBusinessCategoriesChart(selectedReport.metrics)}
                  {(chartTab === 'all' || chartTab === 'performance') && renderCompetitorRatingsChart(selectedReport.metrics)}
                  {(chartTab === 'all' || chartTab === 'performance') && renderReviewCountChart(selectedReport.metrics)}
                  {(chartTab === 'all' || chartTab === 'performance') && renderCompetitorDistanceChart(selectedReport.metrics)}
                  {(chartTab === 'all' || chartTab === 'saturation') && renderNearbyDistributionChart(selectedReport.metrics)}
                </div>
              </div>

              {/* Nearby Important Places List */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider text-left">Nearby Important Places</h4>
                {renderNearbyPlacesList(selectedReport.metrics)}
              </div>

              {/* Top Competitors list */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider text-left">Top Competitors</h4>
                {renderCompetitorsList(selectedReport.metrics)}
              </div>

              {/* Executive AI Report Summary (rendered in full text layout) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  {selectedReport.metrics?.aiAnalysis?.executive_summary && (
                    <div className={`p-6 rounded-2xl border text-left ${isDark ? 'glass-panel border-white/5' : 'bg-white border-slate-200'}`}>
                      <h3 className="text-sm font-black uppercase text-indigo-400 tracking-wider mb-3">AI Executive Summary</h3>
                      <p className="text-xs font-semibold leading-relaxed text-slate-700 dark:text-slate-300">{selectedReport.metrics.aiAnalysis.executive_summary}</p>
                    </div>
                  )}

                  {selectedReport.metrics?.aiAnalysis?.population_opportunity && (
                    <div className={`p-6 rounded-2xl border text-left ${isDark ? 'glass-panel border-white/5' : 'bg-white border-slate-200'}`}>
                      <h3 className="text-sm font-black uppercase text-indigo-400 tracking-wider mb-3 font-semibold">Population & Growth Potential Analysis</h3>
                      <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold leading-relaxed">{selectedReport.metrics.aiAnalysis.population_opportunity}</p>
                      {selectedReport.metrics.aiAnalysis.traffic_opportunity && (
                        <p className="text-xs text-slate-400 font-medium leading-relaxed mt-2">{selectedReport.metrics.aiAnalysis.traffic_opportunity}</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div className={`p-6 rounded-2xl border ${isDark ? 'glass-panel border-white/5 bg-slate-900/40' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <h3 className="font-bold text-sm text-indigo-400 mb-4 flex items-center gap-1.5">
                      <FileSpreadsheet className="w-4.5 h-4.5" /> AI Advisor Report
                    </h3>
                    <div className={`prose prose-sm prose-invert whitespace-pre-line leading-relaxed text-xs overflow-y-auto max-h-[550px] ${isDark ? 'text-slate-350' : 'text-slate-700'}`}>
                      {selectedReport.ai_summary}
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
};

