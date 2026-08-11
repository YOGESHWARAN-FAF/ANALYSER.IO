import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { marketService, aiService } from '../services/api';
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
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';
import {
  Columns,
  Activity,
  MapPin,
  AlertTriangle,
  Trophy,
  CheckCircle,
  TrendingUp,
  Loader2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  HelpCircle,
  Building,
  Target,
  Maximize2,
  Compass,
  Phone,
  Globe,
  Navigation,
  Search,
  Star,
  Layers,
  Clock,
  GraduationCap,
  Bookmark
} from 'lucide-react';


// Leaflet default icon fix for bundler assets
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

const MapFlyController: React.FC<{ 
  target: [number, number] | null; 
  zoom: number;
  locA: [number, number];
  locB: [number, number];
  hasResults: boolean;
  viewMode: 'both' | 'A' | 'B';
}> = ({ target, zoom, locA, locB, hasResults, viewMode }) => {
  const map = useMap();
  useEffect(() => {
    if (target) {
      map.flyTo(target, zoom, { duration: 1.5 });
    } else if (viewMode === 'both') {
      const bounds = L.latLngBounds([locA, locB]);
      map.fitBounds(bounds, { padding: [80, 80], maxZoom: 13, duration: 1.5 });
    } else if (viewMode === 'A') {
      map.flyTo(locA, 13, { duration: 1.5 });
    } else if (viewMode === 'B') {
      map.flyTo(locB, 13, { duration: 1.5 });
    }
  }, [target, zoom, locA, locB, hasResults, viewMode, map]);
  return null;
};

// Scroll Reveal Transition wrapper
const ScrollReveal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.05 }
    );
    if (ref.current) {
      observer.observe(ref.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-1000 ease-out transform ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
    >
      {children}
    </div>
  );
};

// ─── Nominatim Autocomplete Input ───────────────────────────────────────────────
const OsmAutocomplete: React.FC<{
  label: string;
  placeholder: string;
  value: string;
  onChange: (val: string) => void;
  onSelect: (lat: number, lon: number, name: string) => void;
  isDark: boolean;
}> = ({ label, placeholder, value, onChange, onSelect, isDark }) => {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [fetching, setFetching] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const clickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', clickOutside);
    return () => document.removeEventListener('mousedown', clickOutside);
  }, []);

  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    onChange(text);
    if (text.length < 3) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    setFetching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(text)}&limit=5`);
      if (res.ok) {
        const data = await res.json();
        setSuggestions(data || []);
        setShowDropdown(true);
      }
    } catch (err) {
      console.error("Nominatim Autocomplete failed:", err);
    } finally {
      setFetching(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-[10px] font-black text-slate-500 mb-1.5 uppercase tracking-wider">{label}</label>
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={handleInputChange}
          placeholder={placeholder}
          className={`w-full px-4 py-3 text-xs rounded-xl border focus:outline-none transition-all ${
            isDark
              ? 'bg-slate-900/60 border-white/5 text-slate-700 focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30'
              : 'bg-slate-50 border-slate-200 text-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20'
          }`}
        />
        {fetching && (
          <Loader2 className="absolute right-3 top-3.5 w-4 h-4 animate-spin text-slate-500" />
        )}
      </div>

      {showDropdown && suggestions.length > 0 && (
        <ul className={`absolute z-50 left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-xl border p-1 shadow-lg text-xs scrollbar-thin ${
          isDark
            ? 'bg-slate-900 border-white/10 text-slate-700'
            : 'bg-white border-slate-200 text-slate-700'
        }`}>
          {suggestions.map((s, idx) => {
            return (
              <li
                key={idx}
                onClick={() => {
                  onSelect(parseFloat(s.lat), parseFloat(s.lon), s.display_name);
                  onChange(s.display_name);
                  setShowDropdown(false);
                }}
                className={`px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                  isDark ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                }`}
              >
                <div className="font-bold truncate">{s.display_name}</div>
                <div className="text-[10px] text-slate-500 truncate capitalize mt-0.5">
                  {s.type || 'location'} · {s.class || 'place'}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

const parseReportToSections = (markdown: string) => {
  if (!markdown) return [];
  const lines = markdown.split('\n');
  const sections: { title: string; content: string[] }[] = [];
  let currentSection: { title: string; content: string[] } | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Check if it's a heading
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const title = headingMatch[2].replace(/[*_#]/g, '').trim();
      currentSection = { title, content: [] };
      sections.push(currentSection);
    } else {
      if (!currentSection) {
        currentSection = { title: "Overview Analysis", content: [] };
        sections.push(currentSection);
      }
      let cleanedLine = trimmed
        .replace(/^\s*[-*+]\s+/, '') // remove bullet points
        .replace(/[*_#]/g, '')       // remove bold/italic/heading markup
        .trim();
      
      if (cleanedLine) {
        currentSection.content.push(cleanedLine);
      }
    }
  }
  return sections;
};

const getSectionIcon = (title: string, index: number) => {
  const t = title.toLowerCase();
  if (t.includes('summary') || t.includes('executive')) return <Activity className="w-3.5 h-3.5 text-emerald-500 shrink-0" />;
  if (t.includes('competitor') || t.includes('saturation') || t.includes('competition')) return <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />;
  if (t.includes('hours') || t.includes('schedule') || t.includes('time')) return <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
  if (t.includes('infrastructure') || t.includes('education') || t.includes('school') || t.includes('transit')) return <GraduationCap className="w-3.5 h-3.5 text-blue-500 shrink-0" />;
  if (t.includes('outcome') || t.includes('verdict') || t.includes('prediction') || t.includes('potential')) return <ShieldCheck className="w-3.5 h-3.5 text-purple-500 shrink-0" />;
  if (t.includes('location a')) return <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
  if (t.includes('location b')) return <MapPin className="w-3.5 h-3.5 text-violet-500 shrink-0" />;
  
  const icons = [
    <Sparkles className="w-3.5 h-3.5 text-[#FFBA00] shrink-0" />,
    <Layers className="w-3.5 h-3.5 text-indigo-500 shrink-0" />,
    <Target className="w-3.5 h-3.5 text-[#FFBA00] shrink-0" />,
    <Compass className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
  ];
  return icons[index % icons.length];
};

const reportContainerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08
    }
  }
};

const reportItemVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 90, damping: 14 } }
};

// ─── Main Component ───────────────────────────────────────────────────────────
export const CompareLocations: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // State configurations
  const [category, setCategory] = useState('Coffee Shop');
  const [customCategory, setCustomCategory] = useState('');
  const [radius, setRadius] = useState(3.0);
  const [customRadius, setCustomRadius] = useState('');

  // Location A properties
  const [locAName, setLocAName] = useState('Elampillai, Salem');
  const [locACoords, setLocACoords] = useState<[number, number]>([11.5794, 78.0068]);
  const [resultsA, setResultsA] = useState<any>(null);

  // Location B properties
  const [locBName, setLocBName] = useState('Sankari, Salem');
  const [locBCoords, setLocBCoords] = useState<[number, number]>([11.4792, 77.8925]);
  const [resultsB, setResultsB] = useState<any>(null);

  // Map flying and UI states
  const [mapTarget, setMapTarget] = useState<[number, number] | null>([11.5794, 78.0068]);
  const [mapTargetZoom, setMapTargetZoom] = useState<number>(13);
  const [activePopupPlace, setActivePopupPlace] = useState<any>(null);
  const [mapLayer, setMapLayer] = useState<'default' | 'traffic' | 'satellite'>('default');
  const [activeLocTab, setActiveLocTab] = useState<'A' | 'B'>('A');
  const [viewMode, setViewMode] = useState<'both' | 'A' | 'B'>('both');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiReport, setAiReport] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(1);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSaveReport = async () => {
    if (!resultsA || !resultsB) return;
    setSaving(true);
    try {
      await marketService.saveReport({
        category: activeCategory,
        location_name: `${locAName.split(',')[0]} vs ${locBName.split(',')[0]}`,
        latitude: locACoords[0],
        longitude: locACoords[1],
        radius: activeRadius,
        metrics: {
          isComparison: true,
          location_a: resultsA,
          location_b: resultsB,
          ai_report: aiReport,
          locAName: locAName,
          locBName: locBName,
          locACoords: locACoords,
          locBCoords: locBCoords,
        },
        ai_summary: `Comparative report between ${locAName.split(',')[0]} and ${locBName.split(',')[0]} for ${activeCategory}. Recommended location: ${aiReport?.recommended_location || aiReport?.final_verdict?.recommended_location || 'N/A'}`
      });
      setSaveSuccess(true);
    } catch (err) {
      console.error("Failed to save comparison report:", err);
    } finally {
      setSaving(false);
    }
  };

  const activeCategory = category === 'Custom' ? customCategory : category;
  const activeRadius = radius === 0 ? parseFloat(customRadius) || 1.0 : radius;

  // Listen to state parameter (history re-opening)
  const location = useLocation();
  useEffect(() => {
    if (location.state && location.state.comparisonData) {
      const data = location.state.comparisonData;
      setCategory(location.state.category || 'Coffee Shop');
      setRadius(location.state.radius || 3.0);
      setLocAName(location.state.location_a_name || 'Location A');
      setLocBName(location.state.location_b_name || 'Location B');
      
      if (data.location_a) {
        setLocACoords([data.location_a.latitude, data.location_a.longitude]);
        setResultsA(data.location_a);
      }
      if (data.location_b) {
        setLocBCoords([data.location_b.latitude, data.location_b.longitude]);
        setResultsB(data.location_b);
      }
      if (data.ai_report) {
        setAiReport(data.ai_report);
      }
      setMapTarget([data.location_a.latitude, data.location_a.longitude]);
      setViewMode('both');
    }
  }, [location]);

  // Select handlers
  const handleSelectA = (lat: number, lon: number, name: string) => {
    setLocACoords([lat, lon]);
    setLocAName(name);
    setMapTarget([lat, lon]);
    setResultsA(null);
    setAiReport(null);
  };

  const handleSelectB = (lat: number, lon: number, name: string) => {
    setLocBCoords([lat, lon]);
    setLocBName(name);
    setMapTarget([lat, lon]);
    setResultsB(null);
    setAiReport(null);
  };

  // Triggers enterprise comparison API endpoint
  const handleCompare = async () => {
    if (!activeCategory.trim()) {
      setError("Please specify a business category.");
      return;
    }

    setLoading(true);
    setLoadingStep(1);
    setAiLoading(true);
    setError(null);
    setResultsA(null);
    setResultsB(null);
    setAiReport(null);
    setSaveSuccess(false);

    // Concurrently animate progress steps for UX
    const stepTimes = [
      { step: 1, delay: 0 },
      { step: 2, delay: 1800 },
      { step: 3, delay: 3500 },
      { step: 4, delay: 5200 },
      { step: 5, delay: 6900 },
      { step: 6, delay: 8600 },
      { step: 7, delay: 10500 },
      { step: 8, delay: 12500 },
      { step: 9, delay: 15000 },
      { step: 10, delay: 17500 },
      { step: 11, delay: 20000 },
    ];
    
    const timers = stepTimes.map(t => setTimeout(() => {
      setLoadingStep(t.step);
    }, t.delay));

    try {
      const res = await marketService.compare({
        category: activeCategory,
        radius: activeRadius,
        location_a_name: locAName,
        location_a_latitude: locACoords[0],
        location_a_longitude: locACoords[1],
        location_b_name: locBName,
        location_b_latitude: locBCoords[0],
        location_b_longitude: locBCoords[1]
      });

      // Clear simulated timers and lock to completed step
      timers.forEach(t => clearTimeout(t));
      setLoadingStep(11);

      setResultsA(res.location_a);
      setResultsB(res.location_b);
      setAiReport(res.ai_report);
      setViewMode('both');
    } catch (err: any) {
      timers.forEach(t => clearTimeout(t));
      setError(err.response?.data?.detail || err.response?.data?.message || 'Comparison failed. Verify your endpoints.');
    } finally {
      setLoading(false);
      setAiLoading(false);
    }
  };

  // Recharts Helper data
  const getComparisonChartData = () => {
    if (!resultsA || !resultsB) return [];
    return [
      { name: 'Suitability', [locAName.split(',')[0]]: resultsA.scores?.opportunity_score, [locBName.split(',')[0]]: resultsB.scores?.opportunity_score },
      { name: 'Demand', [locAName.split(',')[0]]: resultsA.scores?.demand_score, [locBName.split(',')[0]]: resultsB.scores?.demand_score },
      { name: 'Competition', [locAName.split(',')[0]]: resultsA.scores?.competition_score, [locBName.split(',')[0]]: resultsB.scores?.competition_score },
      { name: 'Growth', [locAName.split(',')[0]]: resultsA.scores?.growth_potential, [locBName.split(',')[0]]: resultsB.scores?.growth_potential },
      { name: 'Accessibility', [locAName.split(',')[0]]: resultsA.ai_analysis?.accessibility_score || 70, [locBName.split(',')[0]]: resultsB.ai_analysis?.accessibility_score || 70 },
    ];
  };

  // Pie chart competitor count distribution
  const getPieChartData = () => {
    if (!resultsA || !resultsB) return [];
    return [
      { name: `A: ${locAName.split(',')[0]}`, value: resultsA.competitors?.length || 0 },
      { name: `B: ${locBName.split(',')[0]}`, value: resultsB.competitors?.length || 0 },
    ];
  };

  const COLORS = ['#FFBA00', '#FF7A00'];

  // Infrastructure item parser helper
  const getInfrastructureList = (res: any) => {
    if (!res) return [];
    const list: any[] = [];
    const pois = res.categorized_pois || {};
    
    if (pois.healthcare && pois.healthcare.length > 0) {
      list.push({
        category: 'healthcare',
        count: pois.healthcare.length,
        closest: pois.healthcare[0]?.name || 'Unnamed Anchor',
        distance: Math.round(pois.healthcare[0]?.distance * 1000 || 100)
      });
    }
    if (pois.education && pois.education.length > 0) {
      list.push({
        category: 'education',
        count: pois.education.length,
        closest: pois.education[0]?.name || 'Unnamed Anchor',
        distance: Math.round(pois.education[0]?.distance * 1000 || 100)
      });
    }
    if (pois.transportation && pois.transportation.length > 0) {
      list.push({
        category: 'transportation',
        count: pois.transportation.length,
        closest: pois.transportation[0]?.name || 'Unnamed Anchor',
        distance: Math.round(pois.transportation[0]?.distance * 1000 || 100)
      });
    }
    return list;
  };

  const getWinner = (valA: number, valB: number, label: 'A' | 'B' | 'lower') => {
    if (label === 'lower') {
      return valA <= valB ? locAName.split(',')[0] : locBName.split(',')[0];
    }
    return valA >= valB ? locAName.split(',')[0] : locBName.split(',')[0];
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      
      {/* ─── HEADER ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-[#FFBA00] flex items-center gap-2">
            <Compass className="w-8 h-8 text-[#FFBA00]" />
            Compare Scenarios
          </h1>
          <p className="text-xs text-slate-600 font-bold mt-1 uppercase tracking-wider">
            Enterprise Scenario Planner · Multi-Location Suitability Matrices
          </p>
        </div>
      </div>

      {/* ─── GLOBAL CONFIGURATION PANEL ─────────────────────────────────────── */}
      <div className={`p-6 rounded-2xl border transition-all ${
        isDark 
          ? 'bg-slate-900/40 border-white/5 shadow-2xl' 
          : 'bg-white border-slate-200/80 shadow-md shadow-slate-100'
      }`}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
          
          {/* Business Category Selection */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">Business Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`w-full px-4 py-3 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-indigo-500/20 transition-all ${
                isDark ? 'bg-slate-950/60 border-white/5 text-slate-700' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              {['Coffee Shop', 'Restaurant', 'Bakery', 'Gym', 'Hotel', 'Pharmacy', 'Supermarket', 'Electronics Store', 'Mobile Shop', 'Salon', 'Clothing Store', 'Custom'].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {category === 'Custom' && (
            <div className="space-y-1.5 animate-slide-up-fade">
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">Custom Category</label>
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="e.g. Cloud Kitchen"
                className={`w-full px-4 py-3 text-xs rounded-xl border focus:outline-none ${
                  isDark ? 'bg-slate-950/60 border-white/5 text-slate-700' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              />
            </div>
          )}

          {/* Radius Selection */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">Search Radius</label>
            <select
              value={radius}
              onChange={(e) => setRadius(parseFloat(e.target.value))}
              className={`w-full px-4 py-3 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-indigo-500/20 transition-all ${
                isDark ? 'bg-slate-950/60 border-white/5 text-slate-700' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <option value="0.5">500 m</option>
              <option value="1.0">1.0 km</option>
              <option value="2.0">2.0 km</option>
              <option value="3.0">3.0 km</option>
              <option value="5.0">5.0 km</option>
              <option value="10.0">10.0 km</option>
              <option value="20.0">20.0 km</option>
              <option value="0">Custom Radius</option>
            </select>
          </div>

          {radius === 0 && (
            <div className="space-y-1.5 animate-slide-up-fade">
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">Custom Radius (km)</label>
              <input
                type="number"
                value={customRadius}
                onChange={(e) => setCustomRadius(e.target.value)}
                placeholder="e.g. 1.5"
                className={`w-full px-4 py-3 text-xs rounded-xl border focus:outline-none ${
                  isDark ? 'bg-slate-950/60 border-white/5 text-slate-700' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              />
            </div>
          )}

          {/* Comparison Action Trigger */}
          <button
            onClick={handleCompare}
            disabled={loading}
            className="w-full py-3.5 bg-[#FFBA00] hover:bg-[#FF9F00] text-black border border-yellow-400 font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-yellow-500/5 active:scale-95 transition-all cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin text-black" /> : <Activity className="w-4 h-4 text-black" />}
            Evaluate Scenarios
          </button>

        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-900 text-xs flex items-start gap-2.5 animate-slide-up-fade">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span className="font-semibold">{error}</span>
        </div>
      )}

      {/* ─── THREE-COLUMN GIS LAYOUT ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-stretch">
        
                {/* ─── COLUMN 1: LOCATION A PANEL ─────────────────────────────────── */}
        <div className={`p-5 rounded-2xl border flex flex-col justify-between min-h-[500px] ${
          isDark ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200'
        }`}>
          <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-500/15 text-indigo-900 font-black text-[10px] flex items-center justify-center">A</span>
                <h3 className="font-extrabold text-sm text-[#FFBA00]">Location Scenario A</h3>
              </div>
            </div>

            {/* Nominatim Autocomplete search */}
            <OsmAutocomplete
              label="Search location A"
              placeholder="e.g. Salem, Tamil Nadu"
              value={locAName}
              onChange={setLocAName}
              onSelect={handleSelectA}
              isDark={isDark}
            />

            {/* Location metrics preview */}
            {resultsA && (
              <div className="space-y-4 animate-slide-up-fade text-slate-700">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border bg-slate-50 border-slate-100">
                    <span className="block text-[8px] font-black text-slate-600 uppercase tracking-wider">Opportunity</span>
                    <span className="text-xl font-black text-[#FFBA00]">{resultsA.scores?.opportunity_score}/100</span>
                  </div>
                  <div className="p-3 rounded-xl border bg-slate-50 border-slate-100">
                    <span className="block text-[8px] font-black text-slate-600 uppercase tracking-wider">Competitors</span>
                    <span className="text-xl font-black text-slate-600">{resultsA.competitors?.length || 0} found</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border bg-slate-50 border-slate-100">
                  <span className="block text-[8px] font-black text-slate-600 uppercase tracking-wider mb-2">Demographic stats</span>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-slate-600">Population:</span><span className="font-bold text-slate-600">{resultsA.demographics?.population?.toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Density:</span><span className="font-bold text-slate-600">{resultsA.demographics?.populationDensity || resultsA.demographics?.density || 'N/A'}/sq km</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Income:</span><span className="font-bold text-slate-600">₹{resultsA.demographics?.median_income?.toLocaleString()}</span></div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border bg-slate-50 border-slate-100 text-left">
                  <span className="block text-[8px] font-black text-slate-600 uppercase tracking-wider mb-2">Top Competitors Found</span>
                  <div className="space-y-2">
                    {resultsA.competitors?.slice(0, 5).map((comp: any, cidx: number) => (
                      <div key={cidx} className="pb-1.5 border-b border-slate-100 last:border-none last:pb-0 text-slate-700">
                        <div className="flex justify-between font-extrabold text-[11px] text-slate-600">
                          <span className="truncate max-w-[120px]">{comp.name}</span>
                          <span className="text-[#FFBA00] shrink-0 font-black">★ {comp.rating || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between text-[9px] text-slate-600 font-semibold mt-0.5">
                          <span>{comp.category} ({comp.user_ratings_total || comp.reviews || 0} revs)</span>
                          <span className="text-slate-600">{comp.distance} km</span>
                        </div>
                      </div>
                    ))}
                    {(!resultsA.competitors || resultsA.competitors.length === 0) && (
                      <p className="text-[10px] text-slate-500">No competitors found in this radius.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {resultsA && (
            <button
              onClick={() => {
                setMapTarget(locACoords);
                setActiveLocTab('A');
              }}
              className={`w-full py-2.5 text-xs font-black rounded-xl border text-center mt-6 transition-all ${
                activeLocTab === 'A' 
                  ? 'border-indigo-500 bg-white text-indigo-900 shadow-md scale-[1.02]' 
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              Focus map on Location A
            </button>
          )}
        </div>

        {/* ─── COLUMN 2 & 3: CENTRAL MAP PANEL (col-span-2) ────────────────── */}
        <div className="lg:col-span-2 flex flex-col justify-between border rounded-2xl overflow-hidden min-h-[500px] border-slate-200 dark:border-white/5 relative" id="map-section">
          
          {/* Fly-to buttons float */}
          <div className="absolute top-4 left-4 right-4 z-[999] flex gap-2 justify-between pointer-events-none">
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setMapTarget(locACoords);
                  setMapTargetZoom(13);
                  setActiveLocTab('A');
                  setViewMode('A');
                }}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black shadow-md transition-all flex items-center gap-1.5 pointer-events-auto cursor-pointer ${
                  viewMode === 'A' ? 'bg-white text-indigo-600 border border-indigo-500' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                Place 1
              </button>
              <button
                onClick={() => {
                  setMapTarget(locBCoords);
                  setMapTargetZoom(13);
                  setActiveLocTab('B');
                  setViewMode('B');
                }}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black shadow-md transition-all flex items-center gap-1.5 pointer-events-auto cursor-pointer ${
                  viewMode === 'B' ? 'bg-white text-violet-600 border border-violet-500' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                Place 2
              </button>
              <button
                onClick={() => {
                  setMapTarget(null);
                  setViewMode('both');
                }}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black shadow-md transition-all flex items-center gap-1.5 pointer-events-auto cursor-pointer ${
                  viewMode === 'both' ? 'bg-white text-amber-500 border border-amber-500' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                View Both Locations
              </button>
            </div>
            
            <span className="px-2.5 py-1.5 rounded-lg bg-black/60 backdrop-blur-sm text-white font-bold text-[9px] uppercase tracking-wider flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-[#FFBA00]" />
              OSM Interactive
            </span>
          </div>

          {/* Floating Map Layers Selector Widget */}
          <div className="absolute top-14 right-4 z-[1000] bg-white rounded-xl border border-slate-200 p-1.5 shadow-md flex flex-col gap-1 text-slate-700 select-none pointer-events-auto w-36">
            <span className="text-[8px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-0.5 flex items-center gap-1 border-b border-slate-100 mb-0.5 pb-1">
              <Layers className="w-2.5 h-2.5 text-[#FFBA00]" /> Map Layers
            </span>
            <div className="flex flex-col gap-0.5">
              {[
                { id: 'default', label: 'Standard Map' },
                { id: 'traffic', label: 'Traffic Corridors' },
                { id: 'satellite', label: 'Satellite Visuals' }
              ].map((layer) => {
                const isActive = mapLayer === layer.id;
                return (
                  <button
                    key={layer.id}
                    onClick={() => setMapLayer(layer.id as any)}
                    className={`px-2.5 py-1 text-[9px] font-bold text-left rounded-lg transition-all active:scale-[0.98] cursor-pointer ${
                      isActive
                        ? 'bg-[#FFBA00] text-slate-900 shadow-sm'
                        : 'hover:bg-slate-50 text-slate-600 hover:text-slate-800'
                    }`}
                  >
                    {layer.label}
                  </button>
                );
              })}
            </div>
          </div>
 
          {/* Interactive Leaflet Map */}
          <div className="w-full h-full flex-1">
            <MapContainer
              center={locACoords}
              zoom={13}
              className="w-full h-full min-h-[420px]"
              scrollWheelZoom={true}
            >
              {mapLayer === 'satellite' ? (
                <TileLayer
                  attribution='&copy; ESRI World Imagery'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                />
              ) : mapLayer === 'traffic' ? (
                <TileLayer
                  attribution='&copy; CartoDB Voyager'
                  url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />
              ) : (
                <TileLayer
                  attribution='&copy; OpenStreetMap contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
              )}
 
              {/* Fly map to active coordinates */}
              <MapFlyController target={mapTarget} zoom={mapTargetZoom} locA={locACoords} locB={locBCoords} hasResults={!!(resultsA && resultsB)} viewMode={viewMode} />
 
              {/* Location A marker & Circle */}
              {(viewMode === 'both' || viewMode === 'A') && (
                <>
                  <Marker position={locACoords} icon={createMarkerIcon('#6366f1', 'Location A', 'A')}>
                    <Popup>
                      <div className="text-xs">
                        <strong className="text-indigo-900">Location A</strong>
                        <p className="mt-1 font-semibold">{locAName}</p>
                      </div>
                    </Popup>
                  </Marker>
                  <Circle
                    center={locACoords}
                    radius={activeRadius * 1000}
                    pathOptions={{ color: '#6366f1', fillColor: '#6366f1', fillOpacity: 0.08, weight: 1.5 }}
                  />
                </>
              )}
 
              {/* Location B marker & Circle */}
              {(viewMode === 'both' || viewMode === 'B') && (
                <>
                  <Marker position={locBCoords} icon={createMarkerIcon('#8b5cf6', 'Location B', 'B')}>
                    <Popup>
                      <div className="text-xs">
                        <strong className="text-violet-900">Location B</strong>
                        <p className="mt-1 font-semibold">{locBName}</p>
                      </div>
                    </Popup>
                  </Marker>
                  <Circle
                    center={locBCoords}
                    radius={activeRadius * 1000}
                    pathOptions={{ color: '#8b5cf6', fillColor: '#8b5cf6', fillOpacity: 0.08, weight: 1.5 }}
                  />
                </>
              )}
 
              {/* Competitor Markers location A */}
              {(viewMode === 'both' || viewMode === 'A') && resultsA && resultsA.competitors && resultsA.competitors.slice(0, 5).map((c: any, idx: number) => (
                <Marker
                  key={`compA-${idx}`}
                  position={[c.latitude || c.lat || locACoords[0], c.longitude || c.lon || locACoords[1]]}
                  icon={createMarkerIcon('#6366f1', `Comp A${idx + 1}`, `A${idx + 1}`)}
                >
                  <Popup>
                    <div className="text-[11px] text-slate-600 font-sans min-w-48 p-1.5 text-left">
                      <strong className="text-indigo-950 font-bold block mb-1 text-[10px] uppercase tracking-wider">Competitor (A{idx + 1})</strong>
                      <h4 className="font-extrabold text-xs text-slate-700 leading-tight mb-1">{c.name || 'Unnamed competitor'}</h4>
                      <p className="text-[10px] text-slate-600 font-medium">Category: {c.category || 'N/A'}</p>
                      <p className="text-[10px] text-slate-600 font-medium truncate">Address: {c.address || 'Not Available'}</p>
                      <p className="text-[10px] text-slate-600 font-medium">Rating: ★ {c.rating || 0} ({c.user_ratings_total || c.reviews || 0} reviews)</p>
                      <p className="text-[10px] text-indigo-950 font-extrabold mt-1">Distance: {c.distance?.toFixed(2)} km</p>
                      
                      <div className="mt-1.5 pt-1.5 border-t border-slate-100 space-y-0.5 text-[9px] text-slate-600">
                        <div>Status: <span className={`font-black ${c.status === 'Open' ? 'text-emerald-950' : 'text-rose-950'}`}>{c.status || 'Unknown'}</span></div>
                        <div>Hours: <span className="font-bold">{c.opening_time || 'N/A'} - {c.closing_time || 'N/A'}</span></div>
                      </div>

                      <div className="flex flex-wrap gap-1 mt-2.5">
                        {c.phone && c.phone !== 'Not Available' && (
                          <a href={`tel:${c.phone}`} className="px-2 py-1 bg-emerald-600 text-white rounded font-bold text-[9px] hover:bg-emerald-500 transition-all flex items-center gap-1"><Phone className="w-2.5 h-2.5" /> Call</a>
                        )}
                        {c.website && c.website !== 'Not Available' && (
                          <a href={c.website} target="_blank" rel="noreferrer" className="px-2 py-1 bg-indigo-600 text-white rounded font-bold text-[9px] hover:bg-indigo-500 transition-all flex items-center gap-1"><Globe className="w-2.5 h-2.5" /> Website</a>
                        )}
                        {c.google_maps_url && (
                          <a href={c.google_maps_url} target="_blank" rel="noreferrer" className="px-2 py-1 bg-slate-800 text-[#FFBA00] rounded font-bold text-[9px] hover:bg-slate-700 transition-all flex items-center gap-1"><Navigation className="w-2.5 h-2.5" /> Open Map Location</a>
                        )}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
 
              {/* Nearby POIs location A */}
              {(viewMode === 'both' || viewMode === 'A') && resultsA && (
                [...(resultsA.categorized_pois?.education || []), ...(resultsA.categorized_pois?.supporting_businesses || [])]
                  .slice(0, 3)
                  .map((poi: any, idx: number) => {
                    const catL = poi.category?.toLowerCase() || '';
                    const isSchool = catL.includes('school');
                    const isCollege = catL.includes('college') || catL.includes('university') || catL.includes('academy');
                    const isHospital = catL.includes('hospital') || catL.includes('clinic') || catL.includes('medical');
                    const isBank = catL.includes('bank') || catL.includes('atm') || catL.includes('finance');
                    const isTransport = catL.includes('station') || catL.includes('bus') || catL.includes('rail') || catL.includes('transit');
                    
                    const markerColor = isSchool || isCollege ? '#d946ef' : isHospital ? '#0f766e' : isBank ? '#0d9488' : isTransport ? '#b45309' : '#854d0e';
                    const markerIconChar = isSchool ? '🏫' : isCollege ? '🎓' : isHospital ? '🏥' : isBank ? '🏦' : isTransport ? '🚌' : '🛍️';

                    return (
                      <Marker
                        key={`poiA-${idx}`}
                        position={[poi.latitude, poi.longitude]}
                        icon={createMarkerIcon(markerColor, `POI A-${idx + 1}`, markerIconChar)}
                      >
                        <Popup>
                          <div className="text-[11px] text-slate-600 font-sans min-w-44 p-1 text-left">
                            <strong className="text-pink-600 font-bold block mb-1 text-[9px] uppercase tracking-wider">Nearby {poi.category} (Location A)</strong>
                            <h4 className="font-black text-xs text-slate-700 leading-tight mb-1">{poi.name}</h4>
                            <p className="text-[9px] text-slate-600 leading-tight">Address: {poi.address || 'Not Available'}</p>
                            {poi.rating > 0 && (
                              <p className="text-[9px] text-slate-600 mt-0.5">Rating: ★ {poi.rating} ({poi.user_ratings_total || 0} reviews)</p>
                            )}
                            <p className="text-[9px] text-indigo-950 font-bold mt-1">Distance: {poi.distance?.toFixed(2)} km</p>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })
              )}
 
              {/* Competitor Markers location B */}
              {(viewMode === 'both' || viewMode === 'B') && resultsB && resultsB.competitors && resultsB.competitors.slice(0, 5).map((c: any, idx: number) => (
                <Marker
                  key={`compB-${idx}`}
                  position={[c.latitude || c.lat || locBCoords[0], c.longitude || c.lon || locBCoords[1]]}
                  icon={createMarkerIcon('#8b5cf6', `Comp B${idx + 1}`, `B${idx + 1}`)}
                >
                  <Popup>
                    <div className="text-[11px] text-slate-600 font-sans min-w-48 p-1.5 text-left">
                      <strong className="text-purple-600 font-bold block mb-1 text-[10px] uppercase tracking-wider">Competitor (B{idx + 1})</strong>
                      <h4 className="font-extrabold text-xs text-slate-700 leading-tight mb-1">{c.name || 'Unnamed competitor'}</h4>
                      <p className="text-[10px] text-slate-600 font-medium">Category: {c.category || 'N/A'}</p>
                      <p className="text-[10px] text-slate-600 font-medium truncate">Address: {c.address || 'Not Available'}</p>
                      <p className="text-[10px] text-slate-600 font-medium">Rating: ★ {c.rating || 0} ({c.user_ratings_total || c.reviews || 0} reviews)</p>
                      <p className="text-[10px] text-violet-950 font-extrabold mt-1">Distance: {c.distance?.toFixed(2)} km</p>
                      
                      <div className="mt-1.5 pt-1.5 border-t border-slate-100 space-y-0.5 text-[9px] text-slate-600">
                        <div>Status: <span className={`font-black ${c.status === 'Open' ? 'text-emerald-950' : 'text-rose-950'}`}>{c.status || 'Unknown'}</span></div>
                        <div>Hours: <span className="font-bold">{c.opening_time || 'N/A'} - {c.closing_time || 'N/A'}</span></div>
                      </div>

                      <div className="flex flex-wrap gap-1 mt-2.5">
                        {c.phone && c.phone !== 'Not Available' && (
                          <a href={`tel:${c.phone}`} className="px-2 py-1 bg-emerald-600 text-white rounded font-bold text-[9px] hover:bg-emerald-500 transition-all flex items-center gap-1"><Phone className="w-2.5 h-2.5" /> Call</a>
                        )}
                        {c.website && c.website !== 'Not Available' && (
                          <a href={c.website} target="_blank" rel="noreferrer" className="px-2 py-1 bg-[#8b5cf6] text-white rounded font-bold text-[9px] hover:bg-indigo-500 transition-all flex items-center gap-1"><Globe className="w-2.5 h-2.5" /> Website</a>
                        )}
                        {c.google_maps_url && (
                          <a href={c.google_maps_url} target="_blank" rel="noreferrer" className="px-2 py-1 bg-slate-800 text-[#FFBA00] rounded font-bold text-[9px] hover:bg-slate-700 transition-all flex items-center gap-1"><Navigation className="w-2.5 h-2.5" /> Open Map Location</a>
                        )}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
 
              {/* Nearby POIs location B */}
              {(viewMode === 'both' || viewMode === 'B') && resultsB && (
                [...(resultsB.categorized_pois?.education || []), ...(resultsB.categorized_pois?.supporting_businesses || [])]
                  .slice(0, 3)
                  .map((poi: any, idx: number) => {
                    const catL = poi.category?.toLowerCase() || '';
                    const isSchool = catL.includes('school');
                    const isCollege = catL.includes('college') || catL.includes('university') || catL.includes('academy');
                    const isHospital = catL.includes('hospital') || catL.includes('clinic') || catL.includes('medical');
                    const isBank = catL.includes('bank') || catL.includes('atm') || catL.includes('finance');
                    const isTransport = catL.includes('station') || catL.includes('bus') || catL.includes('rail') || catL.includes('transit');
                    
                    const markerColor = isSchool || isCollege ? '#d946ef' : isHospital ? '#0f766e' : isBank ? '#0d9488' : isTransport ? '#b45309' : '#854d0e';
                    const markerIconChar = isSchool ? '🏫' : isCollege ? '🎓' : isHospital ? '🏥' : isBank ? '🏦' : isTransport ? '🚌' : '🛍️';

                    return (
                      <Marker
                        key={`poiB-${idx}`}
                        position={[poi.latitude, poi.longitude]}
                        icon={createMarkerIcon(markerColor, `POI B-${idx + 1}`, markerIconChar)}
                      >
                        <Popup>
                          <div className="text-[11px] text-slate-600 font-sans min-w-44 p-1 text-left">
                            <strong className="text-pink-600 font-bold block mb-1 text-[9px] uppercase tracking-wider">Nearby {poi.category} (Location B)</strong>
                            <h4 className="font-black text-xs text-slate-700 leading-tight mb-1">{poi.name}</h4>
                            <p className="text-[9px] text-slate-600 leading-tight">Address: {poi.address || 'Not Available'}</p>
                            {poi.rating > 0 && (
                              <p className="text-[9px] text-slate-600 mt-0.5">Rating: ★ {poi.rating} ({poi.user_ratings_total || 0} reviews)</p>
                            )}
                            <p className="text-[9px] text-violet-950 font-bold mt-1">Distance: {poi.distance?.toFixed(2)} km</p>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })
              )}

              {activePopupPlace && (
                <Popup
                  className="yellow-popup"
                  position={[
                    activePopupPlace.latitude || activePopupPlace.lat,
                    activePopupPlace.longitude || activePopupPlace.lng
                  ]}
                  eventHandlers={{ remove: () => setActivePopupPlace(null) }}
                >
                  <div className="p-3 font-sans min-w-[220px] text-slate-800 bg-amber-50 border-2 border-[#FFBA00] rounded-xl shadow-xl space-y-2 text-left relative">
                    <div className="pr-4">
                      <h4 className="font-extrabold text-xs text-slate-955 leading-tight text-[#FFBA00]">{activePopupPlace.name}</h4>
                      <span className="inline-block text-[8px] font-black uppercase text-slate-500 tracking-wider mt-0.5">{activePopupPlace.category || 'Venture'}</span>
                    </div>

                    <div className="space-y-1 text-[10px] text-slate-700 font-medium">
                      <div className="flex items-center gap-1 text-amber-500 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span>{activePopupPlace.rating || '0.0'} / 5</span>
                        <span className="text-slate-500 font-normal">({activePopupPlace.user_ratings_total || activePopupPlace.reviews || 0} reviews)</span>
                      </div>

                      <div className="flex items-start gap-1 leading-snug">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="truncate max-w-[180px]">{activePopupPlace.address || "Address N/A"}</span>
                      </div>

                      {activePopupPlace.phone && activePopupPlace.phone !== 'Not Available' && (
                        <div className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <a href={`tel:${activePopupPlace.phone}`} className="hover:text-[#FFBA00] hover:underline font-semibold">{activePopupPlace.phone}</a>
                        </div>
                      )}

                      {activePopupPlace.website && activePopupPlace.website !== 'Not Available' && (
                        <div className="flex items-center gap-1">
                          <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <a href={activePopupPlace.website.startsWith('http') ? activePopupPlace.website : `http://${activePopupPlace.website}`} target="_blank" rel="noreferrer" className="hover:text-[#FFBA00] hover:underline truncate max-w-[160px] font-semibold">{activePopupPlace.website}</a>
                        </div>
                      )}

                      {activePopupPlace.distance !== undefined && (
                        <div className="flex items-center gap-1">
                          <Compass className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>Distance: <span className="font-extrabold text-slate-900">{activePopupPlace.distance.toFixed(2)} km</span></span>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-1.5 pt-1.5 border-t border-amber-200 mt-1.5">
                      {activePopupPlace.phone && activePopupPlace.phone !== 'Not Available' && (
                        <a href={`tel:${activePopupPlace.phone}`} className="flex-1 py-1 bg-emerald-600 text-white rounded font-bold text-[8px] hover:bg-emerald-500 text-center hover:no-underline">Call</a>
                      )}
                      {activePopupPlace.google_maps_url && (
                        <a href={activePopupPlace.google_maps_url} target="_blank" rel="noreferrer" className="flex-1 py-1 bg-slate-900 text-white rounded font-bold text-[8px] hover:bg-slate-800 text-center hover:no-underline flex items-center justify-center gap-0.5"><Navigation className="w-2.5 h-2.5" /> Map</a>
                      )}
                    </div>
                  </div>
                </Popup>
              )}
            </MapContainer>
          </div>
        </div>

        {/* ─── COLUMN 4: LOCATION B PANEL ─────────────────────────────────── */}
        <div className={`p-5 rounded-2xl border flex flex-col justify-between min-h-[500px] ${
          isDark ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200'
        }`}>
          <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-violet-500/15 text-violet-900 font-black text-[10px] flex items-center justify-center">B</span>
                <h3 className="font-extrabold text-sm text-slate-700 dark:text-slate-700">Location Scenario B</h3>
              </div>
            </div>

            {/* Nominatim Autocomplete search */}
            <OsmAutocomplete
              label="Search location B"
              placeholder="e.g. Sankari, Tamil Nadu"
              value={locBName}
              onChange={setLocBName}
              onSelect={handleSelectB}
              isDark={isDark}
            />

              {/* Location metrics preview */}
            {resultsB && (
              <div className="space-y-4 animate-slide-up-fade">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border bg-slate-50 border-slate-100">
                    <span className="block text-[8px] font-black text-slate-700 uppercase tracking-wider">Opportunity</span>
                    <span className="text-xl font-black text-[#FFBA00]">{resultsB.scores?.opportunity_score}/100</span>
                  </div>
                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-50 border-slate-100' : 'bg-slate-50 border-slate-100'}`}>
                    <span className="block text-[8px] font-black text-slate-700 dark:text-slate-600 uppercase tracking-wider">Competitors</span>
                    <span className="text-xl font-black text-slate-600">{resultsB.competitors?.length || 0} found</span>
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-slate-50 border-slate-100' : 'bg-slate-50 border-slate-100'}`}>
                  <span className="block text-[8px] font-black text-slate-700 dark:text-slate-600 uppercase tracking-wider mb-2">Demographic stats</span>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-slate-600 dark:text-slate-600">Population:</span><span className="font-bold text-slate-700 dark:text-slate-700">{resultsB.demographics?.population?.toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600 dark:text-slate-600">Density:</span><span className="font-bold text-slate-700 dark:text-slate-700">{resultsB.demographics?.populationDensity || resultsB.demographics?.density || 'N/A'}/sq km</span></div>
                    <div className="flex justify-between"><span className="text-slate-600 dark:text-slate-600">Income:</span><span className="font-bold text-slate-700 dark:text-slate-700">₹{resultsB.demographics?.median_income?.toLocaleString()}</span></div>
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-slate-50 border-slate-100' : 'bg-slate-50 border-slate-100'} text-left`}>
                  <span className="block text-[8px] font-black text-slate-500 uppercase tracking-wider mb-2">Top Competitors Found</span>
                  <div className="space-y-2">
                    {resultsB.competitors?.slice(0, 5).map((comp: any, cidx: number) => (
                      <div key={cidx} className="pb-1.5 border-b border-slate-100 dark:border-white/5 last:border-none last:pb-0 text-slate-700 dark:text-slate-700">
                        <div className="flex justify-between font-extrabold text-[11px] text-slate-700 dark:text-slate-700">
                          <span className="truncate max-w-[120px]">{comp.name}</span>
                          <span className="text-amber-800 shrink-0 font-black">★ {comp.rating || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between text-[9px] text-slate-600 dark:text-slate-600 font-semibold mt-0.5">
                          <span>{comp.category} ({comp.user_ratings_total || comp.reviews || 0} revs)</span>
                          <span className="text-emerald-950">{comp.distance} km</span>
                        </div>
                      </div>
                    ))}
                    {(!resultsB.competitors || resultsB.competitors.length === 0) && (
                      <p className="text-[10px] text-slate-500">No competitors found in this radius.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {resultsB && (
            <button
              onClick={() => {
                setMapTarget(locBCoords);
                setActiveLocTab('B');
              }}
              className={`w-full py-2.5 text-xs font-black rounded-xl border text-center mt-6 transition-all ${
                activeLocTab === 'B' 
                  ? 'border-violet-500 bg-white text-violet-900 shadow-md scale-[1.02]' 
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              Focus map on Location B
            </button>
          )}
        </div>

      </div>

      {/* Premium Interactive Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center backdrop-blur-md bg-slate-950/40 animate-fade-in no-print">
          <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-slate-200 text-center shadow-2xl flex flex-col items-center space-y-6">
            
            {/* Dynamic Animated Pulse Sphere */}
            <div className="relative w-20 h-20 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-yellow-500/10 animate-ping" />
              <div className="absolute inset-2 rounded-full bg-yellow-500/20 animate-pulse" />
              <div className="w-12 h-12 rounded-full bg-slate-950 flex items-center justify-center shadow-lg">
                <Activity className="w-5 h-5 text-[#FFBA00] animate-spin" />
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-600">Comparing Location Suitability</h3>
              <p className="text-[9px] text-[#FFBA00] font-black tracking-wider uppercase">Comparative GIS Analysis in Progress</p>
            </div>

            {/* Progress Steps List */}
            <div className="w-full space-y-3 text-left border-t border-b border-slate-100 py-4 text-xs font-semibold text-slate-600">
              <div className="flex items-center justify-between">
                <span className={loadingStep >= 1 ? "text-slate-600 font-extrabold" : ""}>Analyzing Location A...</span>
                {loadingStep >= 4 ? <span className="text-emerald-950 font-bold">✓</span> : loadingStep >= 1 ? <Loader2 className="w-3 h-3 animate-spin text-[#FFBA00]" /> : null}
              </div>
              {loadingStep >= 2 && (
                <div className="pl-4 text-[10px] text-slate-500 flex justify-between">
                  <span>5 competitors found</span>
                  <span className="text-emerald-950 font-bold">✓</span>
                </div>
              )}
              {loadingStep >= 3 && (
                <div className="pl-4 text-[10px] text-slate-500 flex justify-between">
                  <span>3 nearby schools and colleges found</span>
                  <span className="text-emerald-950 font-bold">✓</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className={loadingStep >= 4 ? "text-slate-600 font-extrabold" : ""}>Analyzing Location B...</span>
                {loadingStep >= 7 ? <span className="text-emerald-950 font-bold">✓</span> : loadingStep >= 4 ? <Loader2 className="w-3 h-3 animate-spin text-[#FFBA00]" /> : null}
              </div>
              {loadingStep >= 5 && (
                <div className="pl-4 text-[10px] text-slate-500 flex justify-between">
                  <span>5 competitors found</span>
                  <span className="text-emerald-950 font-bold">✓</span>
                </div>
              )}
              {loadingStep >= 6 && (
                <div className="pl-4 text-[10px] text-slate-500 flex justify-between">
                  <span>3 nearby schools and colleges found</span>
                  <span className="text-emerald-950 font-bold">✓</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className={loadingStep >= 7 ? "text-slate-600 font-extrabold" : ""}>Adding all locations to the map</span>
                {loadingStep >= 8 ? <span className="text-emerald-950 font-bold">✓</span> : loadingStep >= 7 ? <Loader2 className="w-3 h-3 animate-spin text-[#FFBA00]" /> : null}
              </div>

              <div className="flex items-center justify-between">
                <span className={loadingStep >= 8 ? "text-slate-600 font-extrabold" : ""}>Comparing market data with Groq AI...</span>
                {loadingStep >= 10 ? <span className="text-emerald-950 font-bold">✓</span> : loadingStep >= 8 ? <Loader2 className="w-3 h-3 animate-spin text-[#FFBA00]" /> : null}
              </div>
              {loadingStep >= 9 && (
                <div className="pl-4 text-[10px] text-slate-500 flex justify-between">
                  <span>AI comparison completed</span>
                  <span className="text-emerald-950 font-bold">✓</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className={loadingStep >= 10 ? "text-slate-600 font-extrabold" : ""}>Saving comparison...</span>
                {loadingStep >= 11 ? <span className="text-emerald-950 font-bold">✓</span> : loadingStep >= 10 ? <Loader2 className="w-3 h-3 animate-spin text-[#FFBA00]" /> : null}
              </div>
              {loadingStep >= 11 && (
                <div className="pl-4 text-[10px] text-slate-500 flex justify-between">
                  <span>Comparison saved</span>
                  <span className="text-emerald-950 font-bold">✓</span>
                </div>
              )}
            </div>

            {/* Yellow accented loading bar container */}
            <div className="w-full bg-slate-100 border border-slate-200 shadow-inner h-2.5 rounded-full overflow-hidden p-0.5">
              <div className="bg-[#FFBA00] h-full rounded-full transition-all duration-500" style={{ width: `${(loadingStep / 11) * 100}%` }} />
            </div>

            <p className="text-[9px] text-slate-500 font-bold">
              Scraping places indices and generating Groq AI comparison model matrices. This can take up to 25 seconds.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-900 text-xs flex flex-col items-start gap-2.5 animate-slide-up-fade no-print">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{error}</span>
          </div>
          <button
            onClick={handleCompare}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold rounded-lg transition-all cursor-pointer"
          >
            Retry Comparison
          </button>
        </div>
      )}

      {/* ─── SIDE-BY-SIDE ANALYTICS RESULTS ─────────────────────────────────── */}
      {resultsA && resultsB && !loading && (
        <div className="space-y-8 animate-slide-up-fade">
          
          {/* Save to Hub action card */}
          <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print ${
            isDark ? 'bg-slate-900/40 border-white/5 shadow-2xl' : 'bg-white border-slate-200/80 shadow-md'
          }`}>
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-slate-200 text-sm">Save Expansion Comparison</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Persist this comparative analysis to your Reports Hub</p>
            </div>
            <button
              onClick={handleSaveReport}
              disabled={saveSuccess || saving}
              className={`py-2 px-4 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                saveSuccess
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-600'
                  : 'bg-[#FFBA00] hover:bg-[#FF9F00] text-black border border-yellow-400 active:scale-98'
              }`}
            >
              {saveSuccess ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5" /> Comparison Saved
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save to Hub'}
                </>
              )}
            </button>
          </div>
          
          {/* Comparison Matrix Table */}
          <ScrollReveal>
          <div className={`p-6 rounded-2xl border ${
            isDark ? 'bg-slate-900/40 border-white/5 shadow-2xl' : 'bg-white border-slate-200/80 shadow-md'
          }`}>
            <h2 className="text-sm font-black mb-6 uppercase tracking-wider flex items-center gap-2 text-[#FFBA00]">
              <Columns className="w-5 h-5 text-[#FFBA00]" /> 
              Venture Comparison Matrix
            </h2>
            
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-white/5">
                    <th className="pb-3.5 font-black text-slate-500 uppercase tracking-wider text-[9px]">Suitability KPI Parameter</th>
                    <th className="pb-3.5 font-black text-indigo-900 uppercase tracking-wider">{locAName.split(',')[0]} (A)</th>
                    <th className="pb-3.5 font-black text-violet-900 uppercase tracking-wider">{locBName.split(',')[0]} (B)</th>
                    <th className="pb-3.5 font-black text-slate-500 uppercase tracking-wider text-[9px] text-right">Top Opportunity Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-semibold text-slate-600 dark:text-slate-700">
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

                    const getRiskScoreVal = (res: any) => {
                      return res.scores?.risk_level === 'Low' ? 30 : res.scores?.risk_level === 'Medium' ? 60 : 90;
                    };

                    const oppA = resultsA.scores?.opportunity_score || 0;
                    const oppB = resultsB.scores?.opportunity_score || 0;

                    const ratingA = getAverageRating(resultsA);
                    const ratingB = getAverageRating(resultsB);

                    const reviewsA = getAverageReviews(resultsA);
                    const reviewsB = getAverageReviews(resultsB);

                    const schoolsA = getSchoolsCount(resultsA);
                    const schoolsB = getSchoolsCount(resultsB);

                    const collegesA = getCollegesCount(resultsA);
                    const collegesB = getCollegesCount(resultsB);

                    const compScoreA = resultsA.scores?.competition_score || 0;
                    const compScoreB = resultsB.scores?.competition_score || 0;

                    const demandA = resultsA.scores?.demand_score || 0;
                    const demandB = resultsB.scores?.demand_score || 0;

                    const riskA = getRiskScoreVal(resultsA);
                    const riskB = getRiskScoreVal(resultsB);

                    const rows = [
                      { label: "Competitors", a: resultsA.competitors?.length || 0, b: resultsB.competitors?.length || 0, win: (resultsA.competitors?.length || 0) <= (resultsB.competitors?.length || 0) ? 'A' : 'B', displayA: `${resultsA.competitors?.length || 0} competitors`, displayB: `${resultsB.competitors?.length || 0} competitors` },
                      { label: "Average Rating", a: ratingA, b: ratingB, win: ratingA >= ratingB ? 'A' : 'B', displayA: `★ ${ratingA}`, displayB: `★ ${ratingB}` },
                      { label: "Average Reviews", a: reviewsA, b: reviewsB, win: reviewsA >= reviewsB ? 'A' : 'B', displayA: `${reviewsA} reviews`, displayB: `${reviewsB} reviews` },
                      { label: "Nearby Schools", a: schoolsA, b: schoolsB, win: schoolsA >= schoolsB ? 'A' : 'B', displayA: `${schoolsA} schools`, displayB: `${schoolsB} schools` },
                      { label: "Nearby Colleges", a: collegesA, b: collegesB, win: collegesA >= collegesB ? 'A' : 'B', displayA: `${collegesA} colleges`, displayB: `${collegesB} colleges` },
                      { label: "Competition Level (lower is better)", a: compScoreA, b: compScoreB, win: compScoreA <= compScoreB ? 'A' : 'B', displayA: `${compScoreA}/100`, displayB: `${compScoreB}/100` },
                      { label: "Customer Potential", a: demandA, b: demandB, win: demandA >= demandB ? 'A' : 'B', displayA: `${demandA}/100`, displayB: `${demandB}/100` },
                      { label: "Opportunity Score", a: oppA, b: oppB, win: oppA >= oppB ? 'A' : 'B', displayA: `${oppA}/100`, displayB: `${oppB}/100` },
                      { label: "Risk Score (lower is better)", a: riskA, b: riskB, win: riskA <= riskB ? 'A' : 'B', displayA: resultsA.scores?.risk_level || 'Medium', displayB: resultsB.scores?.risk_level || 'Medium' },
                    ];

                    return rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-500/5 transition-colors">
                        <td className="py-4 font-black text-slate-700 dark:text-slate-700">{row.label}</td>
                        <td className={`py-4 ${row.win === 'A' ? 'text-[#FFBA00] font-black bg-yellow-500/5' : 'text-slate-700 font-semibold'}`}>{row.displayA}</td>
                        <td className={`py-4 ${row.win === 'B' ? 'text-[#FFBA00] font-black bg-yellow-500/5' : 'text-slate-700 font-semibold'}`}>{row.displayB}</td>
                        <td className="py-4 text-right font-black text-[#FFBA00] flex items-center justify-end gap-1 uppercase tracking-widest text-[9px]">
                          <CheckCircle className="w-3.5 h-3.5 text-[#FFBA00]" />
                          {row.win === 'A' ? locAName.split(',')[0] : locBName.split(',')[0]}
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>

            </div>
          </ScrollReveal>

            {/* Charts Visualizations side-by-side */}
            <ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
              
              {/* Suitability comparison bar chart */}
              <div className="h-64 border border-slate-100 dark:border-white/5 rounded-xl p-4 bg-white/5 text-[10px]">
                <span className="block font-black text-slate-500 uppercase tracking-wider mb-4">Opportunity & Risk comparison index</span>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={getComparisonChartData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.05)" : "#e2e8f0"} />
                    <XAxis dataKey="name" stroke="#64748b" />
                    <YAxis domain={[0, 100]} stroke="#64748b" />
                    <Tooltip contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#fff', borderColor: isDark ? '#1e293b' : '#cbd5e1' }} />
                    <Legend />
                    <Bar dataKey={locAName.split(',')[0]} fill="#FFBA00" radius={[3, 3, 0, 0]} />
                    <Bar dataKey={locBName.split(',')[0]} fill="#FF7A00" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Competitor Volume share */}
              <div className="h-64 border border-slate-100 dark:border-white/5 rounded-xl p-4 bg-white/5 text-[10px]">
                <span className="block font-black text-slate-500 uppercase tracking-wider mb-4">Competitor Volume share</span>
                <ResponsiveContainer width="100%" height="90%">
                  <PieChart>
                    <Pie
                      data={getPieChartData()}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {getPieChartData().map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

            </div>
            </ScrollReveal>

          {/* ─── INFRASTRUCTURE AND ANCHORS COMPARISON ─────────────────────── */}
          <ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Location A Infrastructure */}
            <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
              <h4 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-4">Nearby POIs & Infrastructure - Location A</h4>
              <div className="space-y-3">
                {[...(resultsA.categorized_pois?.education || []), ...(resultsA.categorized_pois?.supporting_businesses || [])].length === 0 && (
                  <p className="text-xs text-slate-500">No major anchor facilities detected in perimeter A.</p>
                )}
                {[...(resultsA.categorized_pois?.education || []), ...(resultsA.categorized_pois?.supporting_businesses || [])].slice(0, 3).map((item: any, idx: number) => (
                  <div key={idx} className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                    isDark ? 'bg-slate-50 border-slate-100' : 'bg-slate-50 border-slate-100'
                  }`}>
                    <div>
                      <span className="block font-black text-slate-700 dark:text-slate-700 capitalize">{item.name}</span>
                      <span className="text-[10px] text-slate-500">Category: {item.category}</span>
                    </div>
                    <span className="text-indigo-900 font-extrabold">{item.distance?.toFixed(2)} km away</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Location B Infrastructure */}
            <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200'}`}>
              <h4 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-4">Nearby POIs & Infrastructure - Location B</h4>
              <div className="space-y-3">
                {[...(resultsB.categorized_pois?.education || []), ...(resultsB.categorized_pois?.supporting_businesses || [])].length === 0 && (
                  <p className="text-xs text-slate-500">No major anchor facilities detected in perimeter B.</p>
                )}
                {[...(resultsB.categorized_pois?.education || []), ...(resultsB.categorized_pois?.supporting_businesses || [])].slice(0, 3).map((item: any, idx: number) => (
                  <div key={idx} className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                    isDark ? 'bg-slate-50 border-slate-100' : 'bg-slate-50 border-slate-100'
                  }`}>
                    <div>
                      <span className="block font-black text-slate-700 dark:text-slate-700 capitalize">{item.name}</span>
                      <span className="text-[10px] text-slate-500">Category: {item.category}</span>
                    </div>
                    <span className="text-violet-900 font-extrabold">{item.distance?.toFixed(2)} km away</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
          </ScrollReveal>

          {/* ─── AI COMPARISON REPORT & VERDICT ────────────────────────────── */}
          {aiLoading && (
            <div className="p-8 text-center flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-8 h-8 animate-spin text-[#FFBA00]" />
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest animate-pulse">Running AI Reasoning comparison models...</p>
            </div>
          )}

          {aiReport && !aiLoading && (
            <ScrollReveal>
            <div className="space-y-6 animate-slide-up-fade">
              
              {/* Premium Verdict Summary Card */}
              <div className={`p-6 rounded-3xl border bg-gradient-to-tr shadow-xl ${
                isDark 
                  ? 'from-yellow-950/20 via-slate-900/40 to-slate-900/40 border-yellow-500/20' 
                  : 'from-yellow-50 via-white to-white border-yellow-300'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-2.5">
                    <Trophy className="w-8 h-8 text-[#FFBA00] shrink-0" />
                    <div>
                      <span className="block text-[9px] font-black text-slate-500 uppercase tracking-wider">🏆 Recommended Location Verdict</span>
                      <h3 className="text-lg font-black text-slate-700 dark:text-slate-700 mt-0.5">{aiReport.recommended_location || aiReport.final_verdict?.recommended_location}</h3>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Investment Rating:</span>
                    <span className="text-[#FFBA00] font-black">{aiReport.final_verdict?.investment_recommendation || aiReport.investment_recommendation || 'Recommended'}</span>
                  </div>
                </div>

                <div className="text-xs leading-relaxed font-semibold text-slate-700 dark:text-slate-300">
                  {aiReport.explanation || aiReport.final_verdict?.reasoning}
                </div>
              </div>

              {/* Complete Markdown Comparison Report */}
              <motion.div 
                animate={{
                  boxShadow: [
                    "0 0 15px rgba(255, 186, 0, 0.12), inset 0 0 10px rgba(255, 186, 0, 0.02)",
                    "0 0 35px rgba(255, 186, 0, 0.32), inset 0 0 20px rgba(255, 186, 0, 0.08)",
                    "0 0 15px rgba(255, 186, 0, 0.12), inset 0 0 10px rgba(255, 186, 0, 0.02)"
                  ],
                  borderColor: [
                    "rgba(255, 186, 0, 0.2)",
                    "rgba(255, 186, 0, 0.45)",
                    "rgba(255, 186, 0, 0.2)"
                  ]
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="p-6 rounded-3xl border bg-gradient-to-tr from-white via-white to-yellow-50/20 text-black"
              >
                <h3 className="text-sm font-black text-black uppercase tracking-wider mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
                  <Sparkles className="w-4 h-4 text-[#FFBA00]" />
                  AI Reasoning Feasibility Analysis
                </h3>

                {aiReport.executive_summary && (
                  <div className="space-y-6 text-xs text-left mt-4">
                    <div className="pb-4">
                      <h4 className="font-extrabold text-[#FFBA00] uppercase tracking-wider mb-2 text-[10px]">Executive Summary</h4>
                      <p className="font-semibold leading-relaxed text-black">{aiReport.executive_summary}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-4">
                      <div>
                        <h4 className="font-extrabold text-[#FFBA00] uppercase tracking-wider mb-2 text-[10px]">Location A breakdown: {locAName}</h4>
                        <div className="space-y-1.5 text-black font-semibold">
                          <p><strong className="text-black font-black">Quality:</strong> {aiReport.location_a_analysis?.competitor_quality}</p>
                          <p><strong className="text-black font-black">Level:</strong> {aiReport.location_a_analysis?.competition_level}</p>
                          <p><strong className="text-black font-black">Infrastructure:</strong> {aiReport.location_a_analysis?.nearby_schools_colleges}</p>
                          <p><strong className="text-black font-black">Strengths:</strong> {aiReport.location_a_analysis?.strengths?.join(', ')}</p>
                          <p><strong className="text-black font-black">Opportunities:</strong> {aiReport.location_a_analysis?.customer_opportunities?.join(', ')}</p>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-extrabold text-[#FFBA00] uppercase tracking-wider mb-2 text-[10px]">Location B breakdown: {locBName}</h4>
                        <div className="space-y-1.5 text-black font-semibold">
                          <p><strong className="text-black font-black">Quality:</strong> {aiReport.location_b_analysis?.competitor_quality}</p>
                          <p><strong className="text-black font-black">Level:</strong> {aiReport.location_b_analysis?.competition_level}</p>
                          <p><strong className="text-black font-black">Infrastructure:</strong> {aiReport.location_b_analysis?.nearby_schools_colleges}</p>
                          <p><strong className="text-black font-black">Strengths:</strong> {aiReport.location_b_analysis?.strengths?.join(', ')}</p>
                          <p><strong className="text-black font-black">Opportunities:</strong> {aiReport.location_b_analysis?.customer_opportunities?.join(', ')}</p>
                        </div>
                      </div>
                    </div>

                    <div className="pb-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-extrabold text-[#FFBA00] uppercase tracking-wider mb-2 text-[10px]">Competitor saturation & ratings</h4>
                        <p className="font-semibold leading-relaxed text-black">{aiReport.competitor_comparison?.ratings_reviews}</p>
                        <p className="font-semibold leading-relaxed text-black mt-2"><strong className="text-black font-black">Stronger Competitors:</strong> {aiReport.competitor_comparison?.stronger_competitors_location}</p>
                      </div>
                      <div>
                        <h4 className="font-extrabold text-[#FFBA00] uppercase tracking-wider mb-2 text-[10px]">Operating Hours analysis</h4>
                        <div className="space-y-1 text-black font-semibold">
                          <p><strong className="text-black font-black">Common schedule:</strong> {aiReport.operating_hours_analysis?.common_opening_times} - {aiReport.operating_hours_analysis?.common_closing_times}</p>
                          <p><strong className="text-black font-black">Early openers:</strong> {aiReport.operating_hours_analysis?.early_opening_competitors?.join(', ') || 'None'}</p>
                          <p><strong className="text-black font-black">Late closers:</strong> {aiReport.operating_hours_analysis?.late_closing_competitors?.join(', ') || 'None'}</p>
                          <p className="mt-1"><strong className="text-black font-black">Hour Gaps:</strong> {aiReport.operating_hours_analysis?.possible_operating_hour_gaps}</p>
                          <p className="text-emerald-700 font-bold mt-1"><strong className="text-emerald-800 font-extrabold">Suggested hours:</strong> {aiReport.operating_hours_analysis?.suggested_opening_time} - {aiReport.operating_hours_analysis?.suggested_closing_time}</p>
                        </div>
                      </div>
                    </div>

                    <div className="pb-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-extrabold text-[#FFBA00] uppercase tracking-wider mb-2 text-[10px]">Nearby Infrastructure impact</h4>
                        <p className="font-semibold leading-relaxed text-black"><strong className="text-black font-black">Schools:</strong> {aiReport.nearby_education_impact?.schools_influence}</p>
                        <p className="font-semibold leading-relaxed text-black mt-2"><strong className="text-black font-black">Colleges:</strong> {aiReport.nearby_education_impact?.colleges_influence}</p>
                        <p className="font-semibold leading-relaxed text-black mt-2"><strong className="text-black font-black">Product items:</strong> {aiReport.nearby_education_impact?.suggested_products_services_for_students?.join(', ')}</p>
                      </div>
                      <div>
                        <h4 className="font-extrabold text-[#FFBA00] uppercase tracking-wider mb-2 text-[10px]">Predicted business outcomes</h4>
                        <p className="font-semibold leading-relaxed text-black"><strong>Location A Outcome:</strong> {aiReport.predicted_business_outcome?.location_a_outcome || aiReport.predicted_business_outcome?.customer_potential_a}</p>
                        <p className="font-semibold leading-relaxed text-black mt-2"><strong>Location B Outcome:</strong> {aiReport.predicted_business_outcome?.location_b_outcome || aiReport.predicted_business_outcome?.customer_potential_b}</p>
                      </div>
                    </div>
                  </div>
                )}

                {aiReport.report && !aiReport.executive_summary && (
                  /* Parse raw report if fallback happens */
                  <div className="prose prose-sm max-w-none text-xs space-y-4 leading-relaxed text-black mt-4">
                    {aiReport.report.split('\n').map((line: string, i: number) => {
                      const cleanLine = line.replace(/#/g, '').replace(/[*_]/g, '').trim();
                      if (line.startsWith('## ') || line.startsWith('#') || line.startsWith('###')) {
                        if (!cleanLine) return null;
                        return <h3 key={i} className="text-sm font-black text-black mt-6 mb-2 border-b pb-1 border-slate-100 uppercase tracking-wider">{cleanLine}</h3>;
                      }
                      if (line.startsWith('- ') || line.startsWith('* ')) {
                        if (!cleanLine) return null;
                        return (
                          <div key={i} className="flex gap-2 my-1 pl-2">
                            <span className="text-[#FFBA00] font-black">•</span>
                            <span className="text-black">{cleanLine}</span>
                          </div>
                        );
                      }
                      if (line.trim() === '') return <div key={i} className="h-1.5" />;
                      return <p key={i} className="my-1 font-semibold text-black">{cleanLine}</p>;
                    })}
                  </div>
                )}
              </motion.div>


            </div>
            </ScrollReveal>
          )}

          {/* Detailed Competitor Directory Comparison Section */}
          <ScrollReveal>
          <div className={`p-6 rounded-2xl border ${
            isDark ? 'bg-slate-900/30 border-white/5 shadow-2xl' : 'bg-white border-slate-200/85 shadow-sm'
          }`}>
            <h3 className="text-sm font-black text-slate-700 dark:text-slate-700 uppercase tracking-widest mb-6 flex items-center gap-2">
              <Search className="w-4 h-4 text-[#FFBA00]" />
              Detailed Competitor Directory Comparison
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              {/* Location A Detailed Competitors */}
              <div className="space-y-4 text-left">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-white/5">
                  <span className="w-5 h-5 rounded-full bg-indigo-500/15 text-indigo-900 font-black text-[10px] flex items-center justify-center">A</span>
                  <h4 className="font-extrabold text-xs text-slate-600 dark:text-slate-700 truncate">{locAName.split(',')[0]} Competitors</h4>
                </div>
                
                <div className="space-y-4">
                  {resultsA.competitors?.slice(0, 5).map((comp: any, idx: number) => (
                    <div 
                      key={`detCompA-${idx}`}
                      className="p-4 bg-slate-500/5 hover:bg-slate-500/10 border border-slate-200/50 dark:border-white/5 rounded-2xl transition-all shadow-sm space-y-3 animate-slide-up-fade"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h5 className="font-extrabold text-sm text-slate-600 dark:text-slate-700 leading-snug">{comp.name}</h5>
                          <span className="inline-block text-[9px] font-black uppercase text-[#FFBA00] tracking-wider mt-1">{comp.category || 'Competitor'}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-lg shrink-0">
                          A{idx + 1}
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5 text-[11px] text-slate-600 dark:text-slate-600 font-medium font-sans">
                        <div className="flex items-center gap-1.5 text-amber-800 font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-800" />
                          <span>{comp.rating ? comp.rating.toFixed(1) : '0.0'} / 5</span>
                          <span className="text-slate-500 font-normal">({comp.user_ratings_total || comp.reviews || 0} reviews)</span>
                        </div>

                        <div className="flex items-start gap-1.5 text-slate-600 leading-snug">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                          <span>{comp.address || "Address Not Available"}</span>
                        </div>

                        {comp.phone && comp.phone !== 'Not Available' && (
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <a href={`tel:${comp.phone}`} className="hover:text-[#FFBA00] hover:underline font-semibold">{comp.phone}</a>
                          </div>
                        )}

                        {comp.website && comp.website !== 'Not Available' && (
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <a href={comp.website.startsWith('http') ? comp.website : `http://${comp.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-[#FFBA00] hover:underline truncate max-w-[200px] font-semibold">{comp.website}</a>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Compass className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>Distance: <span className="font-extrabold text-slate-700 dark:text-slate-700">{comp.distance?.toFixed(2)} km</span></span>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-white/5 mt-2">
                        <button
                          onClick={() => {
                            const targetCoords: [number, number] = [
                              comp.latitude || comp.lat || locACoords[0],
                              comp.longitude || comp.lon || locACoords[1]
                            ];
                            setMapTarget(targetCoords);
                            setMapTargetZoom(16);
                            setViewMode('A');
                            setActivePopupPlace(comp);
                            document.getElementById('map-section')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="flex-1 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-[#FFBA00] rounded-xl text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center border-none"
                        >
                          Show on Map
                        </button>
                        
                        {comp.google_maps_url && (
                          <a
                            href={comp.google_maps_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-2 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-700 border border-slate-200 dark:border-white/5 rounded-xl text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center block hover:no-underline"
                          >
                            Open Google Maps
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!resultsA.competitors || resultsA.competitors.length === 0) && (
                    <p className="text-xs text-slate-600">No competitors found in this radius.</p>
                  )}
                </div>
              </div>

              {/* Location B Detailed Competitors */}
              <div className="space-y-4 text-left">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-white/5">
                  <span className="w-5 h-5 rounded-full bg-violet-500/15 text-violet-900 font-black text-[10px] flex items-center justify-center">B</span>
                  <h4 className="font-extrabold text-xs text-slate-600 dark:text-slate-700 truncate">{locBName.split(',')[0]} Competitors</h4>
                </div>
                
                <div className="space-y-4">
                  {resultsB.competitors?.slice(0, 5).map((comp: any, idx: number) => (
                    <div 
                      key={`detCompB-${idx}`}
                      className="p-4 bg-slate-500/5 hover:bg-slate-500/10 border border-slate-200/50 dark:border-white/5 rounded-2xl transition-all shadow-sm space-y-3 animate-slide-up-fade"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h5 className="font-extrabold text-sm text-slate-600 dark:text-slate-700 leading-snug">{comp.name}</h5>
                          <span className="inline-block text-[9px] font-black uppercase text-[#FFBA00] tracking-wider mt-1">{comp.category || 'Competitor'}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-lg shrink-0">
                          B{idx + 1}
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5 text-[11px] text-slate-600 dark:text-slate-600 font-medium font-sans">
                        <div className="flex items-center gap-1.5 text-amber-800 font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-800" />
                          <span>{comp.rating ? comp.rating.toFixed(1) : '0.0'} / 5</span>
                          <span className="text-slate-500 font-normal">({comp.user_ratings_total || comp.reviews || 0} reviews)</span>
                        </div>

                        <div className="flex items-start gap-1.5 text-slate-600 leading-snug">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                          <span>{comp.address || "Address Not Available"}</span>
                        </div>

                        {comp.phone && comp.phone !== 'Not Available' && (
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <a href={`tel:${comp.phone}`} className="hover:text-[#FFBA00] hover:underline font-semibold">{comp.phone}</a>
                          </div>
                        )}

                        {comp.website && comp.website !== 'Not Available' && (
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <a href={comp.website.startsWith('http') ? comp.website : `http://${comp.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-[#FFBA00] hover:underline truncate max-w-[200px] font-semibold">{comp.website}</a>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Compass className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>Distance: <span className="font-extrabold text-slate-700 dark:text-slate-700">{comp.distance?.toFixed(2)} km</span></span>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-white/5 mt-2">
                        <button
                          onClick={() => {
                            const targetCoords: [number, number] = [
                              comp.latitude || comp.lat || locBCoords[0],
                              comp.longitude || comp.lon || locBCoords[1]
                            ];
                            setMapTarget(targetCoords);
                            setMapTargetZoom(16);
                            setViewMode('B');
                            setActivePopupPlace(comp);
                            document.getElementById('map-section')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="flex-1 py-2 bg-slate-900 dark:bg-slate-855 hover:bg-slate-800 text-[#FFBA00] rounded-xl text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center border-none"
                        >
                          Show on Map
                        </button>
                        
                        {comp.google_maps_url && (
                          <a
                            href={comp.google_maps_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-2 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-700 border border-slate-200 dark:border-white/5 rounded-xl text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center block hover:no-underline"
                          >
                            Open Google Maps
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!resultsB.competitors || resultsB.competitors.length === 0) && (
                    <p className="text-xs text-slate-600">No competitors found in this radius.</p>
                  )}
                </div>
              </div>

            </div>
          </div>
          </ScrollReveal>
        </div>
      )}

    </div>
  );
};
