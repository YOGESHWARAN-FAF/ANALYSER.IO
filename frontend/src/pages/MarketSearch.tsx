"use client";

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { marketService, firebaseService } from '../services/api';
import { AdvancedLocationFinder } from '../components/advanced_location/AdvancedLocationFinder';
import type { PredictionResult, Competitor, AreaProfile } from '../utils/engine';
import { predictLocation, TAMIL_NADU_AREAS } from '../utils/engine';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer
} from 'recharts';

const getRiskLabel = (oppScore: number) => {
  if (oppScore >= 70) return 'Low Risk';
  if (oppScore <= 42) return 'High Risk';
  return 'Medium Risk';
};
import { 
  MapContainer, 
  TileLayer, 
  Marker, 
  Popup, 
  Circle,
  useMap,
  useMapEvents
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  MapPin, 
  Search, 
  Activity, 
  Users, 
  TrendingUp, 
  AlertTriangle, 
  Bookmark, 
  Check, 
  BarChart3, 
  Star,
  DollarSign,
  Printer,
  X,
  Layers,
  ChevronLeft,
  ChevronRight,
  Info,
  Lock,
  Sliders,
  Briefcase,
  Clock,
  Compass,
  Phone,
  Globe,
  SlidersHorizontal,
  Navigation,
  ChevronDown,
  GraduationCap,
  HeartPulse,
  Building2,
  Bus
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

// Helper component to center Leaflet Map on coords change and invalidate size when needed
const MapController: React.FC<{ 
  center: [number, number];
  zoom: number;
  isLeftPanelOpen: boolean;
  isRightPanelOpen: boolean;
}> = ({ center, zoom, isLeftPanelOpen, isRightPanelOpen }) => {
  const map = useMap();
  
  // Center map on coordinates change
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.5 });
  }, [center, zoom, map]);

  // Force Leaflet to recalculate container size when panel layout changes or on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);
    return () => clearTimeout(timer);
  }, [map, isLeftPanelOpen, isRightPanelOpen]);

  // Handle window resizing
  useEffect(() => {
    const handleResize = () => {
      map.invalidateSize();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [map]);

  return null;
};

// Map click handler to update coords and run diagnostic
const MapEventsHandler: React.FC<{ onMapClick: (lat: number, lon: number) => void }> = ({ onMapClick }) => {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

// Opportunity Score Radial Gauge
const OpportunityRadialGauge: React.FC<{ score: number; size?: number; hideText?: boolean }> = ({ score, size = 110, hideText = false }) => {
  const radius = 38;
  const strokeWidth = 7;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let gradientId = "emeraldGrad";
  let label = "High Suitability";
  let statusColor = "text-emerald-600";
  
  if (score >= 70) {
    gradientId = "emeraldGrad";
    label = "Recommended";
    statusColor = "text-emerald-600";
  } else if (score >= 42) {
    gradientId = "amberGrad";
    label = "Moderate";
    statusColor = "text-amber-600";
  } else {
    gradientId = "roseGrad";
    label = "High Risk";
    statusColor = "text-rose-600";
  }

  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: size, height: size }}>
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="amberGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id="roseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f87171" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
        
        {/* Track circle */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          className="stroke-slate-100"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        
        {/* Active gauge progress with gradient fill and subtle drop shadow glow */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          filter="url(#glow)"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      {!hideText && (
        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-xl font-extrabold text-slate-900 tracking-tight font-mono">{score}%</span>
          <span className={`text-[8px] font-black uppercase tracking-wider ${statusColor} mt-0.5`}>{label}</span>
        </div>
      )}
    </div>
  );
};

// Major Tamil Nadu coordinates for quick searches
const TAMIL_NADU_DISTRICTS = [
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Coimbatore", lat: 11.0168, lng: 76.9558 },
  { name: "Madurai", lat: 9.9252, lng: 78.1198 },
  { name: "Trichy", lat: 10.7905, lng: 78.7047 },
  { name: "Salem", lat: 11.6643, lng: 78.1460 },
  { name: "Tirunelveli", lat: 8.7139, lng: 77.7567 },
  { name: "Vellore", lat: 12.9165, lng: 79.1325 },
  { name: "Hosur", lat: 12.7409, lng: 77.8253 }
];

// Framer Motion Animation Variants for Premium UI Transitions
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 15, scale: 0.98 },
  show: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { 
      type: "spring" as const, 
      stiffness: 100, 
      damping: 15 
    } 
  }
};

const scanWidgetVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { 
    opacity: 1, 
    y: 0,
    transition: { 
      duration: 0.4, 
      ease: "easeOut" as const
    } 
  }
};

export const MarketSearch: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const routerState = useLocation().state;
  const isDark = theme === 'dark';

  // Search parameters
  const [category, setCategory] = useState('Coffee Shop');
  const [locationName, setLocationName] = useState('Salem, Tamil Nadu, India');
  const [latitude, setLatitude] = useState(11.6643);
  const [longitude, setLongitude] = useState(78.1460);
  const [radius, setRadius] = useState(3);
  
  // Caching / Smart map centering states
  const [mapCenter, setMapCenter] = useState<[number, number]>([11.6643, 78.1460]);
  const [mapZoom, setMapZoom] = useState<number>(12);
  const [activePopupPlace, setActivePopupPlace] = useState<any>(null);
  
  // Right panel tabs and filtering
  const [rightPanelTab, setRightPanelTab] = useState<'overview' | 'businesses'>('overview');
  const [bizSearchQuery, setBizSearchQuery] = useState('');
  const [bizSortOrder, setBizSortOrder] = useState<'rating' | 'reviews' | 'distance'>('distance');
  const [language, setLanguage] = useState('English');
  const [loadingStep, setLoadingStep] = useState(1);

  // Auto sync mapCenter when search latitude/longitude updates
  useEffect(() => {
    setMapCenter([latitude, longitude]);
    setMapZoom(12);
  }, [latitude, longitude]);
  
  // Custom Form controls
  const [businessName, setBusinessName] = useState('My Expansion Venture');
  const [businessSize, setBusinessSize] = useState(2500); // sqft
  const [budget, setBudget] = useState(45); // in Lakhs
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);
  const [targetCustomer, setTargetCustomer] = useState('Students');
  const [operatingHours, setOperatingHours] = useState('09:00 - 22:00');
  
  // Panel state: inputs vs history
  const [activePanel, setActivePanel] = useState<'inputs' | 'history'>('inputs');
  const [savedSearches, setSavedSearches] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Interactive layers state: default, population, traffic, satellite
  const [mapLayer, setMapLayer] = useState<'default' | 'population' | 'traffic' | 'satellite'>('default');
  
  // Custom interactive sub-tab state filters
  const [chartTab, setChartTab] = useState<'all' | 'saturation' | 'performance'>('all');
  const [poiFilter, setPoiFilter] = useState<string>('all');
  
  // Layout views state
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(window.innerWidth > 768);
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(window.innerWidth > 768);
  const [showReportModal, setShowReportModal] = useState(false);
  const [sidebarLocationQuery, setSidebarLocationQuery] = useState('');

  // App UI states
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'connected' | 'offline' | 'checking'>('checking');
  const [analysisData, setAnalysisData] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Load history from localStorage
  // Load history from localStorage (Clean old Overpass items on startup)
  useEffect(() => {
    localStorage.removeItem("locpredict_history");
    setSavedSearches([]);
  }, []);

  // Auto run scan if redirected with arguments
  useEffect(() => {
    if (routerState) {
      if (routerState.category) setCategory(routerState.category);
      if (routerState.location_name) setLocationName(routerState.location_name);
      if (routerState.latitude) setLatitude(routerState.latitude);
      if (routerState.longitude) setLongitude(routerState.longitude);
      if (routerState.radius) setRadius(routerState.radius);
      
      if (routerState.analysisData) {
        // Reopen previous analyses instantly!
        setBackendStatus("connected");
        const mapped = mapDataToResult(routerState.analysisData, routerState.latitude, routerState.longitude, routerState.category, routerState.location_name);
        setAnalysisData(mapped);
      } else if (routerState.autoRun) {
        runMarketAnalysis(
          routerState.category,
          routerState.location_name,
          routerState.latitude,
          routerState.longitude,
          routerState.radius
        );
      }
    } else {
      // First analysis on Salem load skipped to prevent auto-search on mount.
      // Wait for user trigger.
    }
  }, [routerState]);

  const handleLocationPresetSelect = (presetName: string) => {
    const matched = TAMIL_NADU_DISTRICTS.find(d => d.name.toLowerCase() === presetName.toLowerCase());
    if (matched) {
      setLocationName(`${matched.name}, TN`);
      setLatitude(matched.lat);
      setLongitude(matched.lng);
      setSidebarLocationQuery(`${matched.name}, TN`);
    }
  };

  const handleMapClick = async (lat: number, lon: number) => {
    const coordsStr = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    setLatitude(lat);
    setLongitude(lon);
    setSidebarLocationQuery(coordsStr); // update the location input in configure panel
    setLocationName(coordsStr);
    
    // Reverse geocoding utilizing OSM Nominatim
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, {
        headers: { "User-Agent": "MarketGapFinder/1.0" }
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.display_name) {
          const addr = data.display_name;
          const shortAddr = addr.length > 35 ? addr.substring(0, 35) + '...' : addr;
          setLocationName(shortAddr);
          setSidebarLocationQuery(shortAddr);
          return;
        }
      }
    } catch (e) {
      console.warn("OSM Reverse Geocoding failed, running with coords label.", e);
    }
  };

  // Maps backend data format to unified engine schema
  const mapDataToResult = (apiData: any, lat: number, lon: number, cat: string, locName: string): PredictionResult => {
    if (apiData.suitabilityScore !== undefined) {
      return apiData;
    }

    const rentAdvance = Math.round(businessSize * 65 * 6);
    const interiorDesign = Math.round(businessSize * 150);
    const licenses = 30000;
    const staffSalaries = 120000;
    const marketing = Math.round(budget * 100000 * 0.05);
    const workingCapital = Math.round(businessSize * 65 * 3);
    const totalInvestment = rentAdvance + interiorDesign + licenses + staffSalaries + marketing + workingCapital;

    const oppScore = apiData.scores?.opportunity_score || 50;
    const predictedRevenueLakhs = oppScore ? +(oppScore * 0.18 + 2.5).toFixed(2) : 10.5;

    let profitMargin = 0.15;
    if (cat === "Salon" || cat === "Gym") profitMargin = 0.35;
    else if (cat === "Pharmacy" || cat === "Bakery" || cat === "Coffee Shop" || cat.toLowerCase().includes("cafe") || cat.toLowerCase().includes("coffee") || cat.toLowerCase().includes("tea")) profitMargin = 0.25;
    else if (cat === "Supermarket") profitMargin = 0.08;

    const monthlyNetProfit = (predictedRevenueLakhs * 100000) * profitMargin;
    const roiMonths = monthlyNetProfit > 0 ? Math.max(6, Math.min(60, Math.round(totalInvestment / monthlyNetProfit))) : 18;

    return {
      id: apiData.id,
      scores: apiData.scores || {},
      demand_supply: apiData.demand_supply || {},
      ai_summary: apiData.ai_summary,
      suitabilityScore: apiData.scores?.opportunity_score || 50,
      demandScore: apiData.scores?.demand_score || 50,
      competitionScore: apiData.scores?.competition_score || 50,
      predictedRevenueLakhs,
      riskScore: apiData.scores?.opportunity_score ? Math.round(100 - apiData.scores.opportunity_score * 0.9) : 30,
      confidence: 88,
      feasibilityLabel: apiData.scores?.opportunity_score >= 70 ? 'Excellent' : apiData.scores?.opportunity_score >= 50 ? 'Average' : 'Risky',
      roiMonths,
      demographics: {
        population: apiData.demographics?.population || 120000,
        populationDensity: Math.round((apiData.demographics?.population || 120000) / 12.5),
        households: apiData.demographics?.household_count || 32000,
        literacyRate: 85.5,
        maleFemaleRatio: "982/1000",
        urbanPercent: Math.round((apiData.demographics?.urban_ratio || 0.8) * 100),
        growthRate: 2.1,
        employmentRate: apiData.demographics?.employment_rate || 94.5,
        avgHouseholdSize: 3.5
      },
      competitors: apiData.competitors?.map((c: any) => ({
        name: c.name,
        category: c.category,
        rating: c.rating,
        reviews: c.user_ratings_total || c.reviews || 0,
        distance: c.distance,
        lat: c.latitude || c.lat,
        lng: c.longitude || c.lng,
        isOpenNow: c.status === "Open" || c.isOpenNow,
        busyness: "Medium",
        phone: c.phone,
        website: c.website,
        google_maps_url: c.google_maps_url,
        address: c.address,
      })) || [],
      economics: {
        medianIncome: apiData.demographics?.median_income || 32000,
        commercialRentSqFt: 65,
        propertyPriceSqFt: 7800,
        spendingCapacity: 75
      },
      roadNetwork: {
        widthMeters: 18,
        nearestHighwayKm: 2.4,
        busConnectivity: 85,
        railwayAccessKm: 4.5,
        parkingScore: 70,
        walkability: 82,
        footfallEstimate: 450,
        trafficDensity: "High"
      },
      environmental: {
        floodRisk: 25,
        airQualityIndex: 85,
        disasterRisk: 15,
        averageRainfallMm: 1100
      },
      investmentBreakdown: {
        rentAdvance,
        interiorDesign,
        licenses,
        staffSalaries,
        marketing,
        workingCapital,
        totalInvestment
      },
      locationName: locName,
      district: locName.split(',')[1]?.trim() || "Tamil Nadu",
      taluk: locName.split(',')[0]?.trim() || "Local Area",
      poiSummary: apiData.poi_summary || {},
      aiAnalysis: apiData.ai_analysis ? {
        ...apiData.ai_analysis,
        swot_analysis: apiData.ai_analysis.swot_analysis || apiData.ai_analysis.swot,
        top_5_business_recommendations: apiData.ai_analysis.top_5_business_recommendations || apiData.ai_analysis.recommendations
      } : undefined,
      categorized_pois: apiData.categorized_pois || {}
    };
  };

  const runMarketAnalysis = async (
    cat = category,
    loc = locationName,
    lat = latitude,
    lon = longitude,
    rad = radius
  ) => {
    setLoading(true);
    setLoadingStep(1);
    setError(null);
    setSaveSuccess(false);
    setAnalysisData(null);

    const stepInterval = setInterval(() => {
      setLoadingStep((prev) => (prev < 5 ? prev + 1 : prev));
    }, 4000);

    try {
      // 1. Attempt FastAPI backend API check
      const data = await marketService.analyze({
        category: cat,
        location_name: loc,
        latitude: lat,
        longitude: lon,
        radius: Number(rad),
        business_name: businessName,
        target_customer: targetCustomer,
        budget: Number(budget),
        business_size: Number(businessSize),
        operating_hours: operatingHours,
        language: language
      });
      
      setBackendStatus("connected");
      const mapped = mapDataToResult(data, lat, lon, cat, loc);
      setAnalysisData(mapped);

      // Auto-save analysis to Firebase RT DB (for AI Chatbot grounding)
      if (user?.id) {
        firebaseService.saveAnalysis(user.id, {
          category: cat,
          location_name: loc,
          latitude: lat,
          longitude: lon,
          radius: Number(rad),
          scores: data.scores,
          demographics: data.demographics,
          competitors: (data.competitors || []).slice(0, 10), // cap for storage
          ai_analysis: data.ai_analysis || null,
        });
      }

      // Save query item to localStorage history
      saveToHistory(lat, lon, cat, loc, mapped.suitabilityScore, mapped.feasibilityLabel);
    } catch (err: any) {
      if (err.response?.status === 400) {
        const errorMsg = err.response?.data?.detail || "Please enter a more specific location, such as a city, town, locality, or neighborhood.";
        setError(errorMsg);
        setBackendStatus("connected");
        clearInterval(stepInterval);
        setLoading(false);
        return;
      }
      console.warn("FastAPI backend is offline or failed. Falling back to local predictive simulation.");
      setBackendStatus("offline");
      
      // 2. Client-side simulation fallback using engine.ts logic
      const budgetINR = budget * 100000;
      const simulatedResult = predictLocation(lat, lon, cat, budgetINR);
      
      setAnalysisData(simulatedResult);
      saveToHistory(lat, lon, cat, loc, simulatedResult.suitabilityScore, simulatedResult.feasibilityLabel);
    } finally {
      clearInterval(stepInterval);
      setLoading(false);
    }
  };

  const saveToHistory = (lat: number, lon: number, cat: string, loc: string, score: number, feasibility: string) => {
    const newItem = {
      id: Date.now(),
      lat: +lat.toFixed(6),
      lng: +lon.toFixed(6),
      businessName,
      category: cat,
      budget,
      locationName: loc,
      score,
      feasibility,
      timestamp: new Date().toLocaleDateString()
    };
    
    setSavedSearches(prev => {
      const updated = [newItem, ...prev.filter(item => !(item.lat === newItem.lat && item.lng === newItem.lng)).slice(0, 19)];
      localStorage.setItem("locpredict_history", JSON.stringify(updated));
      return updated;
    });
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery) return;
    const query = searchQuery.trim();
    setLoading(true);

    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`);
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          const first = data[0];
          const lat = parseFloat(first.lat);
          const lng = parseFloat(first.lon);
          const displayName = first.display_name;
          
          setLatitude(lat);
          setLongitude(lng);
          setLocationName(displayName);
          setSidebarLocationQuery(displayName);
          setSearchQuery('');
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      console.error("Nominatim Geocoding search failed:", err);
    }

    // Fallback: search inside Preset Districts
    const foundDistrict = TAMIL_NADU_DISTRICTS.find(
      d => d.name.toLowerCase().includes(query.toLowerCase())
    );
    if (foundDistrict) {
      handleLocationPresetSelect(foundDistrict.name);
      setSearchQuery('');
    } else {
      alert(`Location "${query}" was not found. Try searching for "elampillai", "Salem", "Chennai", etc.`);
    }
    setLoading(false);
  };

  const handleSidebarLocationSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!sidebarLocationQuery) return;
    const query = sidebarLocationQuery.trim();
    setLoading(true);

    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`);
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          const first = data[0];
          const lat = parseFloat(first.lat);
          const lng = parseFloat(first.lon);
          const displayName = first.display_name;
          
          setLatitude(lat);
          setLongitude(lng);
          setLocationName(displayName);
          setSidebarLocationQuery(displayName);
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      console.error("Nominatim Geocoding sidebar search failed:", err);
    }

    // Fallback: search inside Preset Districts
    const foundDistrict = TAMIL_NADU_DISTRICTS.find(
      d => d.name.toLowerCase().includes(query.toLowerCase())
    );
    if (foundDistrict) {
      handleLocationPresetSelect(foundDistrict.name);
      setSidebarLocationQuery('');
    } else {
      alert(`Location "${query}" was not found. Try searching for "elampillai", "Salem", "Chennai", etc.`);
    }
    setLoading(false);
  };

  const handleSaveReport = async () => {
    if (!analysisData) return;
    try {
      await marketService.saveReport({
        category: category,
        location_name: locationName,
        latitude: latitude,
        longitude: longitude,
        radius: radius,
        metrics: analysisData,
        ai_summary: `This is a premium feasibility report for ${category} at ${locationName} showing suitability score of ${analysisData.suitabilityScore}% and payback timeline of ${analysisData.roiMonths} months.`
      });
      setSaveSuccess(true);
    } catch (err) {
      console.error("Failed to save report:", err);
    }
  };

  // Custom visual components for charts (Pure SVGs for colorgrading styling alignment)
  
  // ─── Recharts Premium Charts ───────────────────────────────────────────────

  const renderCompetitorRatingsChart = () => {
    if (!analysisData || !analysisData.competitors || analysisData.competitors.length === 0) return null;
    const data = analysisData.competitors.slice(0, 10).map((c: any) => ({
      name: c.name.length > 10 ? c.name.substring(0, 8) + '..' : c.name,
      rating: c.rating || 0.0
    }));
    return (
      <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-2xl shadow-sm text-left h-[330px] flex flex-col hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden group">
        <div className="px-5 pt-4 pb-2 border-b border-slate-100/80 bg-gradient-to-r from-amber-50/40 to-transparent">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-600">Competitor Ratings</h5>
          <p className="text-[9px] text-slate-400 mt-0.5">Rating scores of top 10 competitors</p>
        </div>
        <div className="flex-1 min-h-0 px-2 pb-2 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="ratingBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#fbbf24" stopOpacity={0.25}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(15,23,42,0.03)" />
              <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 5]} tick={{ fontSize: 8, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(245, 158, 11, 0.03)' }}
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: '1px solid rgba(226, 232, 240, 0.8)', background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(4px)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }} 
              />
              <Bar dataKey="rating" fill="url(#ratingBarGrad)" radius={[6, 6, 0, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderReviewCountChart = () => {
    if (!analysisData || !analysisData.competitors || analysisData.competitors.length === 0) return null;
    const data = analysisData.competitors.slice(0, 10).map((c: any) => ({
      name: c.name.length > 10 ? c.name.substring(0, 8) + '..' : c.name,
      reviews: c.reviews || 0
    }));
    return (
      <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-2xl shadow-sm text-left h-[330px] flex flex-col hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden group">
        <div className="px-5 pt-4 pb-2 border-b border-slate-100/80 bg-gradient-to-r from-blue-50/40 to-transparent">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-600">Review Count Comparison</h5>
          <p className="text-[9px] text-slate-400 mt-0.5">Total user reviews per competitor</p>
        </div>
        <div className="flex-1 min-h-0 px-2 pb-2 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -15, bottom: 5 }}>
              <defs>
                <linearGradient id="reviewBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.25}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(15,23,42,0.03)" />
              <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 8, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(59, 130, 246, 0.03)' }}
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: '1px solid rgba(226, 232, 240, 0.8)', background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(4px)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }} 
              />
              <Bar dataKey="reviews" fill="url(#reviewBarGrad)" radius={[6, 6, 0, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderBusinessCategoriesChart = () => {
    if (!analysisData || !analysisData.poiSummary) return null;
    const data = Object.entries(analysisData.poiSummary).map(([cat, count]) => ({
      name: cat,
      value: count
    })).slice(0, 8);
    
    if (data.length === 0) return null;
    const COLORS = ['#FFBA00', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#3f3f46', '#14b8a6', '#f43f5e'];

    return (
      <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-2xl shadow-sm text-left h-[330px] flex flex-col hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden group">
        <div className="px-5 pt-4 pb-2 border-b border-slate-100/80 bg-gradient-to-r from-violet-50/40 to-transparent">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-600">Business Categories</h5>
          <p className="text-[9px] text-slate-400 mt-0.5">Category distribution of POIs</p>
        </div>
        <div className="flex-1 min-h-0 flex items-center justify-center px-2 pb-2 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="42%"
                innerRadius={38}
                outerRadius={58}
                paddingAngle={4}
                dataKey="value"
                isAnimationActive={true}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="rgba(255,255,255,0.8)" strokeWidth={1} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: '1px solid rgba(226, 232, 240, 0.8)', background: 'rgba(255,255,255,0.95)' }} 
              />
              <Legend verticalAlign="bottom" height={42} iconType="circle" wrapperStyle={{ fontSize: '8px', fontWeight: 600, color: '#64748b' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderCompetitorDistanceChart = () => {
    if (!analysisData || !analysisData.competitors || analysisData.competitors.length === 0) return null;
    const data = analysisData.competitors.slice(0, 10).map((c: any) => ({
      name: c.name.length > 10 ? c.name.substring(0, 8) + '..' : c.name,
      distance: +(c.distance || 0).toFixed(2)
    }));
    return (
      <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-2xl shadow-sm text-left h-[330px] flex flex-col hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden group">
        <div className="px-5 pt-4 pb-2 border-b border-slate-100/80 bg-gradient-to-r from-emerald-50/40 to-transparent">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-600">Competitor Distance</h5>
          <p className="text-[9px] text-slate-400 mt-0.5">Distance (km) from scan center</p>
        </div>
        <div className="flex-1 min-h-0 px-2 pb-2 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="distanceBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#34d399" stopOpacity={0.25}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(15,23,42,0.03)" />
              <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 8, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(16, 185, 129, 0.03)' }}
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: '1px solid rgba(226, 232, 240, 0.8)', background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(4px)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }} 
              />
              <Bar dataKey="distance" fill="url(#distanceBarGrad)" radius={[6, 6, 0, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderNearbyDistributionChart = () => {
    if (!analysisData || !analysisData.categorized_pois) return null;
    const data = [
      { name: 'Education', count: analysisData.categorized_pois.education?.length || 0 },
      { name: 'Healthcare', count: analysisData.categorized_pois.healthcare?.length || 0 },
      { name: 'Transport', count: analysisData.categorized_pois.transportation?.length || 0 },
      { name: 'Financial', count: analysisData.categorized_pois.financial_services?.length || 0 },
      { name: 'Commercial', count: analysisData.categorized_pois.commercial?.length || 0 }
    ].filter(item => item.count > 0);

    return (
      <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-2xl shadow-sm text-left h-[330px] flex flex-col hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden group">
        <div className="px-5 pt-4 pb-2 border-b border-slate-100/80 bg-gradient-to-r from-purple-50/40 to-transparent">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-600">Nearby Place Distribution</h5>
          <p className="text-[9px] text-slate-400 mt-0.5">Anchor infrastructure counts</p>
        </div>
        <div className="flex-1 min-h-0 px-2 pb-2 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="nearbyBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.9}/>
                  <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.25}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(15,23,42,0.03)" />
              <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 8, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(139, 92, 246, 0.03)' }}
                contentStyle={{ fontSize: '9px', borderRadius: '12px', border: '1px solid rgba(226, 232, 240, 0.8)', background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(4px)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }} 
              />
              <Bar dataKey="count" fill="url(#nearbyBarGrad)" radius={[6, 6, 0, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderCompetitionLevelChart = () => {
    if (!analysisData) return null;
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
      <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-2xl shadow-sm text-left h-[330px] flex flex-col hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden group">
        <div className="px-5 pt-4 pb-2 border-b border-slate-100/80 bg-gradient-to-r from-rose-50/40 to-transparent">
          <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-600">Competition Level</h5>
          <p className="text-[9px] text-slate-400 mt-0.5">Relative market saturation index</p>
        </div>
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center relative px-4 pb-4">
          <div className="w-full h-[120px] relative mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[{ value: 100 }]}
                  cx="50%"
                  cy="100%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius={48}
                  outerRadius={62}
                  fill="#f1f5f9"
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
                  innerRadius={48}
                  outerRadius={62}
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
          <div className="absolute bottom-8 text-center flex flex-col items-center select-none">
            <span className={`text-3xl font-extrabold ${scoreColor} tracking-tight font-mono`}>{score}%</span>
            <span className="block text-[8px] font-black text-slate-500 uppercase tracking-wider mt-1">{label}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderNearbyPlacesList = () => {
    if (!analysisData || !analysisData.categorized_pois) return null;
    
    // Flatten and collect nearby places from categories based on active filter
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

    // Deduplicate by name + coordinate
    const seen = new Set();
    const deduped: any[] = [];
    list.forEach(p => {
      const k = `${p.name?.toLowerCase()}|${p.latitude?.toFixed(4)}|${p.longitude?.toFixed(4)}`;
      if (!seen.has(k)) {
        seen.add(k);
        deduped.push(p);
      }
    });

    // Sort prioritizing: education (schools/colleges), healthcare, financial, transportation
    const getPoiPriority = (p: any) => {
      const cat = (p.category || "").toLowerCase();
      if (anyMatch(cat, ["school", "college", "university", "academy", "education"])) return 1;
      if (anyMatch(cat, ["hospital", "clinic", "medical", "health"])) return 2;
      if (anyMatch(cat, ["bank", "atm", "finance"])) return 3;
      if (anyMatch(cat, ["station", "stop", "transit", "bus", "railway", "metro"])) return 4;
      return 5;
    };
    
    const anyMatch = (str: string, terms: string[]) => terms.some(t => str.includes(t));

    deduped.sort((a, b) => (getPoiPriority(a) - getPoiPriority(b)) || ((a.distance || 0) - (b.distance || 0)));
    
    // Cap at 5 places
    const topPlaces = deduped.slice(0, 5);

    return (
      <div className="space-y-4">
        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/50 pb-3 no-print">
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
                      : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <span className="text-[9px] bg-indigo-50 px-2.5 py-1 rounded-full font-bold text-indigo-600 border border-indigo-100/50">Found: {topPlaces.length}</span>
        </div>

        {topPlaces.length === 0 ? (
          <div className="py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <MapPin className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-bounce" />
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">No matches in this category nearby</p>
          </div>
        ) : (
          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch">
            <AnimatePresence mode="popLayout">
              {topPlaces.map((poi: any, idx: number) => {
                const cat = (poi.category || "").toLowerCase();
                let IconComponent = MapPin;
                let iconColor = "text-slate-500 bg-slate-50 border-slate-200/50";
                let topBorderColor = "border-t-slate-300";
                
                if (cat.includes("school") || cat.includes("college") || cat.includes("university") || cat.includes("education")) {
                  IconComponent = GraduationCap;
                  iconColor = "text-emerald-600 bg-emerald-50 border-emerald-100";
                  topBorderColor = "border-t-emerald-500";
                } else if (cat.includes("hospital") || cat.includes("clinic") || cat.includes("medical") || cat.includes("health")) {
                  IconComponent = HeartPulse;
                  iconColor = "text-rose-600 bg-rose-50 border-rose-100";
                  topBorderColor = "border-t-rose-500";
                } else if (cat.includes("bank") || cat.includes("atm") || cat.includes("finance")) {
                  IconComponent = Building2;
                  iconColor = "text-amber-600 bg-amber-50 border-amber-100";
                  topBorderColor = "border-t-amber-500";
                } else if (cat.includes("station") || cat.includes("stop") || cat.includes("transit") || cat.includes("bus") || cat.includes("railway")) {
                  IconComponent = Bus;
                  iconColor = "text-blue-600 bg-blue-50 border-blue-100";
                  topBorderColor = "border-t-blue-500";
                } else if (poi.groupKey === 'commercial') {
                  IconComponent = Briefcase;
                  iconColor = "text-indigo-600 bg-indigo-50 border-indigo-100";
                  topBorderColor = "border-t-indigo-500";
                }
                
                return (
                  <motion.div 
                    key={`${poi.name}-${poi.latitude}-${idx}`}
                    layout
                    variants={cardVariants}
                    initial="hidden"
                    animate="show"
                    exit={{ opacity: 0, scale: 0.9, y: 10 }}
                    className="bg-white/80 backdrop-blur-md border border-slate-200/70 rounded-2xl flex flex-col justify-between hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 h-full text-left overflow-hidden group"
                  >
                    <div className="p-4 space-y-2.5 flex-1">
                      <div className="flex justify-between items-start">
                        <motion.div 
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          className={`p-2 rounded-xl border ${iconColor}`}
                        >
                          <IconComponent className="w-4 h-4" />
                        </motion.div>
                        <span className="text-[7px] font-black shrink-0 px-2 py-0.5 bg-slate-100/80 text-slate-500 rounded-full border border-slate-200 uppercase tracking-wider leading-none">
                          {poi.category || "Anchor"}
                        </span>
                      </div>
                      
                      <div className="space-y-1">
                        <h5 className="font-black text-[11px] text-slate-800 line-clamp-2 leading-snug group-hover:text-indigo-600 transition-colors" title={poi.name}>
                          {poi.name}
                        </h5>
                        <p className="text-[8px] text-slate-400 line-clamp-1 mt-0.5">{poi.address || "Address N/A"}</p>
                      </div>
                      
                      <div className="space-y-1.5 text-[10px] text-slate-500 font-semibold bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                        <p className="text-emerald-600 font-black flex items-center gap-1.5">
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
                          document.getElementById('map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className="w-full py-2 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200/50 text-slate-700 font-bold rounded-xl text-[9px] flex items-center justify-center gap-1 active:scale-95 cursor-pointer border border-slate-200/80 transition-all"
                      >
                        <Navigation className="w-2.5 h-2.5 text-[#FFBA00] group-hover:animate-pulse" /> Show on Map
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    );
  };

  const renderFilters = () => (
    <div className="space-y-4 text-left">
      {/* Business Name */}
      <div>
        <label className="block text-[10px] font-black text-slate-500 mb-1.5 uppercase tracking-wider">Business Name</label>
        <input
          type="text"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          className="w-full px-4 py-2.5 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500 transition-all placeholder:text-slate-400 font-bold"
        />
      </div>

      {/* Category */}
      <div>
        <label className="block text-[10px] font-black text-slate-500 mb-1.5 uppercase tracking-wider">Venture Category</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full px-4 py-2.5 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500 transition-all cursor-pointer font-bold"
        >
          {['Restaurant', 'Coffee Shop', 'Bakery', 'Pharmacy', 'Gym', 'EV Charging Station', 'Organic Grocery', 'Hospital', 'Salon', 'Hotel', 'Textile Shop', 'Hardware Store'].map(c => (
            <option key={c} value={c} className="bg-white text-slate-800 text-xs font-semibold">{c}</option>
          ))}
        </select>
      </div>

      {/* Target Customer Profile */}
      <div>
        <label className="block text-[10px] font-black text-slate-500 mb-1.5 uppercase tracking-wider">Target Customer Cohort</label>
        <select
          value={targetCustomer}
          onChange={(e) => setTargetCustomer(e.target.value)}
          className="w-full px-4 py-2.5 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500 transition-all cursor-pointer font-bold"
        >
          <option value="Families" className="bg-white text-slate-800 text-xs font-semibold">Families (Residential Focussed)</option>
          <option value="Students" className="bg-white text-slate-800 text-xs font-semibold">Students & Young Professionals</option>
          <option value="Premium Shoppers" className="bg-white text-slate-800 text-xs font-semibold">Premium High-Income Cohort</option>
          <option value="Industrial Workers" className="bg-white text-slate-800 text-xs font-semibold">Industrial & Manufacturing Workforce</option>
          <option value="General Public" className="bg-white text-slate-800 text-xs font-semibold">General Mass Market</option>
        </select>
      </div>

      {/* Operating Hours */}
      <div>
        <label className="block text-[10px] font-black text-slate-500 mb-1.5 uppercase tracking-wider">Operating Schedule</label>
        <select
          value={operatingHours}
          onChange={(e) => setOperatingHours(e.target.value)}
          className="w-full px-4 py-2.5 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500 transition-all cursor-pointer font-bold"
        >
          <option value="09:00 - 22:00" className="bg-white text-slate-800 text-xs font-semibold">Standard Business Hours (09:00-22:00)</option>
          <option value="24 Hours" className="bg-white text-slate-800 text-xs font-semibold">24 Hours / Shift Operations</option>
          <option value="06:00 - 18:00" className="bg-white text-slate-800 text-xs font-semibold">Early Bird Schedule (06:00-18:00)</option>
          <option value="11:00 - 23:00" className="bg-white text-slate-800 text-xs font-semibold">Late Retail Hours (11:00-23:00)</option>
        </select>
      </div>

      {/* Budget slider bounds (Lakhs) */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Affordability Budget</label>
          <span className="text-xs font-extrabold text-emerald-600">₹{budget} Lakhs</span>
        </div>
        <input
          type="range"
          min="5"
          max="150"
          step="5"
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value))}
          className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#FFBA00]"
        />
      </div>

      {/* Target Footprint Size */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Expected Size</label>
          <span className="text-xs font-extrabold text-emerald-600">{businessSize.toLocaleString()} Sq.Ft</span>
        </div>
        <input
          type="range"
          min="300"
          max="10000"
          step="100"
          value={businessSize}
          onChange={(e) => setBusinessSize(Number(e.target.value))}
          className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#FFBA00]"
        />
      </div>

      {/* Proximity Radius */}
      <div>
        <label className="block text-[10px] font-black text-slate-500 mb-1.5 uppercase tracking-wider">Search Proximity</label>
        <select
          value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
          className="w-full px-4 py-2.5 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500 transition-all cursor-pointer font-bold"
        >
          <option value={1} className="bg-white text-slate-800 text-xs font-semibold">1 km (Walking Proximity)</option>
          <option value={3} className="bg-white text-slate-800 text-xs font-semibold">3 km (Local Proximity)</option>
          <option value={5} className="bg-white text-slate-800 text-xs font-semibold">5 km (Suburban Area)</option>
          <option value={10} className="bg-white text-slate-800 text-xs font-semibold">10 km (Regional Target)</option>
        </select>
      </div>

      {/* Custom Target Location search */}
      <div className="pt-3 border-t border-slate-200 space-y-2">
        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">Target Location (Area / City)</label>
        <form onSubmit={handleSidebarLocationSearch} className="flex gap-2">
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="e.g. RS Puram, Salem..."
              value={sidebarLocationQuery}
              onChange={(e) => setSidebarLocationQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500 transition-all placeholder:text-slate-400 font-bold"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-2 bg-[#FFBA00] hover:bg-[#FF9F00] text-black font-extrabold rounded-xl text-xs transition-all border border-yellow-400 active:scale-95 cursor-pointer flex items-center justify-center shadow-sm shrink-0"
          >
            Search
          </button>
        </form>
        <div className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 border border-emerald-100/50 rounded-lg p-2 flex items-center gap-1.5 leading-tight truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
          <span className="truncate">Active Target: {locationName}</span>
        </div>
      </div>

      {/* Quick Presets grid */}
      <div className="pt-3 border-t border-slate-200 space-y-2">
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Quick presets (TN Hubs)</span>
        <div className="grid grid-cols-2 gap-1.5">
          {TAMIL_NADU_DISTRICTS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => handleLocationPresetSelect(p.name)}
              className="px-2 py-1.5 text-[10px] font-bold border border-slate-200 hover:border-[#FFBA00] bg-white text-slate-600 hover:text-slate-800 rounded-xl active:scale-95 transition-all text-center cursor-pointer truncate"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Preferred Report Language Selector */}
      <div className="space-y-1.5 text-left pt-3 border-t border-slate-200">
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">AI Explanation Language</span>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="w-full py-2 px-2.5 bg-white border border-slate-200 focus:outline-none focus:border-emerald-600 rounded-xl text-xs font-bold text-slate-705 shadow-sm"
        >
          <option value="English">English (Default)</option>
          <option value="Tamil">Tamil (தமிழ்)</option>
          <option value="Hindi">Hindi (हिन्दी)</option>
          <option value="Telugu">Telugu (తెలుగు)</option>
          <option value="Kannada">Kannada (ಕನ್ನಡ)</option>
          <option value="Malayalam">Malayalam (മലയാളம்)</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 text-xs leading-relaxed flex gap-2 text-left items-start animate-fade-in">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-rose-600" />
          <div>
            <strong className="font-extrabold block text-[10px]">Location Error</strong>
            <span className="text-[10px] font-semibold">{error}</span>
          </div>
        </div>
      )}
    </div>
  );

  const renderSearchButton = () => (
    <button
      onClick={() => runMarketAnalysis()}
      disabled={loading}
      className="w-full py-3 bg-[#FFBA00] hover:bg-[#FF9F00] text-black font-extrabold rounded-xl text-sm transition-all shadow-md shadow-emerald-500/10 flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 border border-yellow-400"
    >
      <Activity className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
      {loading ? 'Synthesizing...' : 'Run Viability Check'}
    </button>
  );

  const renderAISummaryCard = () => {
    if (!analysisData?.aiAnalysis) return null;
    return (
      <div className="bg-white border border-slate-200/80 p-5 rounded-3xl shadow-sm text-left space-y-3">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-emerald-600 animate-pulse" /> AI Recommendation Summary
        </span>
        <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
          {analysisData.aiAnalysis.expected_monthly_revenue ? `Expected Revenue: ${analysisData.aiAnalysis.expected_monthly_revenue}` : `ROI payback horizon estimated at ${analysisData.roiMonths} months.`}
        </h4>
        <p className="text-xs text-slate-700 leading-relaxed font-semibold">
          {analysisData.aiAnalysis.executive_summary}
        </p>
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Final Expansion Verdict</span>
          <p className="text-xs text-slate-808 font-bold leading-relaxed">{analysisData.aiAnalysis.final_recommendation}</p>
        </div>
      </div>
    );
  };

  const [expandedCompId, setExpandedCompId] = useState<number | null>(null);

  const renderCompetitorsList = () => {
    if (!analysisData?.competitors) return null;
    const sorted = [...analysisData.competitors].sort((a: any, b: any) => {
      if (bizSortOrder === 'rating') {
        return b.rating - a.rating;
      } else if (bizSortOrder === 'reviews') {
        return b.reviews - a.reviews;
      } else {
        return a.distance - b.distance;
      }
    });

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
        {sorted.slice(0, 10).map((comp: any, idx: number) => {
          const hasPhone = comp.phone && comp.phone !== 'Not Available' && comp.phone !== 'N/A';
          const hasWebsite = comp.website && comp.website !== 'Not Available' && comp.website !== 'N/A';

          return (
            <div 
              key={idx}
              className="p-4 bg-white border border-slate-200 hover:border-[#FFBA00]/45 rounded-2xl shadow-sm hover:shadow-md flex flex-col justify-between text-left transition-all duration-300 hover:-translate-y-0.5 glass-card-hover h-full"
            >
              <div className="space-y-3 flex-grow">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 leading-snug truncate max-w-[200px]" title={comp.name}>{comp.name}</h4>
                    <span className="inline-block text-[9px] font-black uppercase text-emerald-600 tracking-wider mt-0.5">{comp.category}</span>
                  </div>
                  <span className="text-[9px] font-extrabold text-slate-400">{comp.distance.toFixed(2)} km</span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-655 font-medium">
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    <span>{(comp.rating || 0).toFixed(1)} / 5</span>
                    <span className="text-slate-400 font-normal">({comp.reviews || 0} reviews)</span>
                  </div>

                  <div className="flex items-start gap-1 text-slate-500 leading-snug">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="truncate max-w-[220px]" title={comp.address}>{comp.address || "Address N/A"}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-[10px] text-slate-600 space-y-1.5 mt-3">
                  <p className="font-extrabold text-slate-700">Full Details:</p>
                  <p><span className="font-bold text-slate-500">Lat/Lon:</span> {comp.lat ? `${comp.lat.toFixed(5)}, ${comp.lng?.toFixed(5)}` : "N/A"}</p>
                  <p><span className="font-bold text-slate-500">Address:</span> {comp.address || "N/A"}</p>
                  <p><span className="font-bold text-slate-500">Phone Number:</span> {hasPhone ? comp.phone : "Not Available"}</p>
                  <p className="break-all"><span className="font-bold text-slate-500">Website:</span> {hasWebsite ? comp.website : "Not Available"}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 mt-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMapCenter([comp.lat, comp.lng]);
                    setMapZoom(16);
                    setActivePopupPlace(comp);
                    document.getElementById('map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="flex-1 min-w-[70px] py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[9px] font-bold transition-all active:scale-95 cursor-pointer text-center"
                >
                  Show on Map
                </button>
                
                <a
                  href={comp.google_maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(comp.name + " " + (comp.address || ''))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[70px] py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-[9px] font-bold transition-all active:scale-95 cursor-pointer text-center block hover:no-underline"
                >
                  Open Maps
                </a>

                {hasPhone && (
                  <a
                    href={`tel:${comp.phone}`}
                    className="flex-1 min-w-[45px] py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-[9px] font-bold transition-all active:scale-95 cursor-pointer text-center block hover:no-underline"
                  >
                    Call
                  </a>
                )}

                {hasWebsite && (
                  <a
                    href={comp.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[45px] py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-xl text-[9px] font-bold transition-all active:scale-95 cursor-pointer text-center block hover:no-underline"
                  >
                    Website
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderRightSidebarContent = () => (
    <div className="flex flex-col h-full overflow-hidden bg-zinc-50/50">
      {/* Sidebar Header & Tabs */}
      <div className="p-4 border-b border-slate-200/80 bg-white shrink-0 text-left">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-1">
            <Compass className="w-3 h-3 text-emerald-600" /> AI Diagnostic Advisor
          </span>
          <span className={`px-2 py-0.5 text-[8px] font-bold rounded border ${
            backendStatus === 'connected'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-amber-50 border-amber-200 text-amber-700'
          }`}>
            {backendStatus === 'connected' ? 'API Active' : 'Simulated'}
          </span>
        </div>
        <h2 className="text-base font-extrabold text-slate-900 mt-2 truncate">AI Advisor & Logs</h2>
        
        {/* Tabs Switcher */}
        <div className="flex border border-slate-200/80 mt-3 bg-slate-100 p-0.5 rounded-xl">
          <button
            onClick={() => setRightPanelTab('overview')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              rightPanelTab === 'overview'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            AI Analysis
          </button>
          <button
            onClick={() => setRightPanelTab('businesses')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              rightPanelTab === 'businesses'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            History & Logs ({savedSearches.length})
          </button>
        </div>
      </div>

      {/* Independent scrolling area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {rightPanelTab === 'overview' ? (
          analysisData?.aiAnalysis ? (
            <div className="space-y-4 text-left animate-slide-up-fade">
              {/* 1. Executive Summary */}
              <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">1. Executive Summary</span>
                <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                  {analysisData.aiAnalysis.executive_summary || "Not Available"}
                </p>
              </div>

              {/* 2. Business Opportunity */}
              <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">2. Business Opportunity</span>
                <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                  {analysisData.aiAnalysis.population_opportunity || "Not Available"}
                </p>
                {analysisData.aiAnalysis.traffic_opportunity && (
                  <p className="text-xs text-slate-700 leading-relaxed font-medium mt-1">
                    {analysisData.aiAnalysis.traffic_opportunity}
                  </p>
                )}
              </div>

              {/* 3. Competitor Analysis */}
              <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">3. Competitor Analysis</span>
                <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                  {analysisData.aiAnalysis.competitor_analysis || "Not Available"}
                </p>
                {analysisData.aiAnalysis.competitor_overview?.strongest_competitor && (
                  <div className="mt-2 text-[10px] bg-slate-50 p-2.5 rounded-xl text-slate-655 font-bold border border-slate-100/70">
                    <span className="text-slate-500 font-extrabold">Strongest Competitor:</span> {analysisData.aiAnalysis.competitor_overview.strongest_competitor}
                  </div>
                )}
              </div>

              {/* 4. Nearby Place Analysis */}
              {analysisData.aiAnalysis.nearby_place_impact && (
                <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2.5 hover:shadow-md transition-all duration-300">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">4. Nearby Place Analysis</span>
                  <div className="space-y-2 text-xs text-slate-700 font-semibold pt-1">
                    {analysisData.aiAnalysis.nearby_place_impact.schools_colleges_impact && (
                      <div className="flex gap-2 items-start leading-relaxed text-slate-700">
                        <GraduationCap className="w-3.5 h-3.5 mt-0.5 text-indigo-500 shrink-0" />
                        <p><span className="text-slate-500 font-extrabold">Schools/Colleges:</span> {analysisData.aiAnalysis.nearby_place_impact.schools_colleges_impact}</p>
                      </div>
                    )}
                    {analysisData.aiAnalysis.nearby_place_impact.hospitals_impact && (
                      <div className="flex gap-2 items-start leading-relaxed text-slate-700">
                        <HeartPulse className="w-3.5 h-3.5 mt-0.5 text-rose-500 shrink-0" />
                        <p><span className="text-slate-500 font-extrabold">Hospitals:</span> {analysisData.aiAnalysis.nearby_place_impact.hospitals_impact}</p>
                      </div>
                    )}
                    {analysisData.aiAnalysis.nearby_place_impact.banks_impact && (
                      <div className="flex gap-2 items-start leading-relaxed text-slate-700">
                        <Building2 className="w-3.5 h-3.5 mt-0.5 text-amber-500 shrink-0" />
                        <p><span className="text-slate-500 font-extrabold">Banks:</span> {analysisData.aiAnalysis.nearby_place_impact.banks_impact}</p>
                      </div>
                    )}
                    {analysisData.aiAnalysis.nearby_place_impact.transport_facilities_impact && (
                      <div className="flex gap-2 items-start leading-relaxed text-slate-700">
                        <Bus className="w-3.5 h-3.5 mt-0.5 text-blue-500 shrink-0" />
                        <p><span className="text-slate-500 font-extrabold">Transport:</span> {analysisData.aiAnalysis.nearby_place_impact.transport_facilities_impact}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 5. Competition Level */}
              <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">5. Competition Level</span>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 text-xs font-black rounded-lg ${
                    analysisData.aiAnalysis.competitor_overview?.competition_level === 'High'
                      ? 'bg-rose-50 border border-rose-100 text-rose-700'
                      : analysisData.aiAnalysis.competitor_overview?.competition_level === 'Low'
                      ? 'bg-emerald-50 border border-emerald-100 text-emerald-700'
                      : 'bg-amber-50 border border-amber-100 text-amber-700'
                  }`}>
                    {analysisData.aiAnalysis.competitor_overview?.competition_level || "Medium"} Saturation
                  </span>
                  <span className="text-[10px] text-slate-500 font-bold">
                    Avg Rating: {analysisData.aiAnalysis.competitor_overview?.avg_rating || "N/A"} ★
                  </span>
                </div>
              </div>

              {/* 6. Business Strategy */}
              {analysisData.aiAnalysis.recommended_strategy && (
                <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">6. Business Strategy</span>
                  <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                    <span className="text-slate-500 font-extrabold">Differentiation:</span> {analysisData.aiAnalysis.recommended_strategy.business_differentiation}
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed font-semibold mt-1">
                    <span className="text-slate-500 font-extrabold">Pricing:</span> {analysisData.aiAnalysis.recommended_strategy.pricing_strategy}
                  </p>
                </div>
              )}

              {/* 7. SWOT Analysis */}
              {analysisData.aiAnalysis.swot_analysis && (
                <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-3 hover:shadow-md transition-all duration-300">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">7. SWOT Analysis</span>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div className="p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-100/50">
                      <span className="font-extrabold text-emerald-800 block mb-1">Strengths</span>
                      <ul className="list-disc pl-3 text-[9px] text-slate-700 space-y-0.5">
                        {analysisData.aiAnalysis.swot_analysis.strengths.slice(0, 3).map((s: string, i: number) => <li key={i} className="leading-tight font-semibold">{s}</li>)}
                      </ul>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-50/50 border border-rose-100/50">
                      <span className="font-extrabold text-rose-800 block mb-1">Weaknesses</span>
                      <ul className="list-disc pl-3 text-[9px] text-slate-700 space-y-0.5">
                        {analysisData.aiAnalysis.swot_analysis.weaknesses.slice(0, 3).map((w: string, i: number) => <li key={i} className="leading-tight font-semibold">{w}</li>)}
                      </ul>
                    </div>
                    <div className="p-2.5 rounded-xl bg-sky-50/50 border border-sky-100/50">
                      <span className="font-extrabold text-sky-800 block mb-1">Opportunities</span>
                      <ul className="list-disc pl-3 text-[9px] text-slate-700 space-y-0.5">
                        {analysisData.aiAnalysis.swot_analysis.opportunities.slice(0, 3).map((o: string, i: number) => <li key={i} className="leading-tight font-semibold">{o}</li>)}
                      </ul>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50/50 border border-amber-100/50">
                      <span className="font-extrabold text-amber-800 block mb-1">Threats</span>
                      <ul className="list-disc pl-3 text-[9px] text-slate-700 space-y-0.5">
                        {analysisData.aiAnalysis.swot_analysis.threats.slice(0, 3).map((t: string, i: number) => <li key={i} className="leading-tight font-semibold">{t}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* 8. Recommended Opening Hours */}
              {analysisData.aiAnalysis.recommended_strategy && (
                <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">8. Recommended Opening Hours</span>
                  <div className="flex gap-4 text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100/70">
                    <p className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" /> <span className="text-slate-500 font-extrabold">Open:</span> {analysisData.aiAnalysis.recommended_strategy.opening_time || "N/A"}</p>
                    <p className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" /> <span className="text-slate-500 font-extrabold">Close:</span> {analysisData.aiAnalysis.recommended_strategy.closing_time || "N/A"}</p>
                  </div>
                  {analysisData.aiAnalysis.competitor_operating_hours_analysis?.possible_operating_hour_gaps && (
                    <p className="text-[10px] text-slate-500 leading-relaxed font-semibold italic mt-1 bg-slate-50 border border-slate-100 p-2 rounded-lg">
                      {analysisData.aiAnalysis.competitor_operating_hours_analysis.possible_operating_hour_gaps}
                    </p>
                  )}
                </div>
              )}

              {/* 9. Target Customer Suggestions */}
              {analysisData.aiAnalysis.recommended_strategy?.target_customers && (
                <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">9. Target Customer Suggestions</span>
                  <ul className="list-disc pl-4 text-xs text-slate-750 font-bold space-y-1">
                    {analysisData.aiAnalysis.recommended_strategy.target_customers.slice(0, 4).map((c: string, i: number) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 10. Risk Analysis */}
              <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">10. Risk Analysis</span>
                <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                  <span className="text-slate-500 font-extrabold">Competition Risk Level:</span> <span className={`font-black ${analysisData.aiAnalysis.risk_level === 'High' ? 'text-rose-600' : 'text-emerald-600'}`}>{analysisData.aiAnalysis.risk_level}</span>
                </p>
                {analysisData.aiAnalysis.predicted_business_outcome?.competition_risks && (
                  <ul className="list-disc pl-4 text-xs text-slate-750 font-medium space-y-1 mt-1">
                    {analysisData.aiAnalysis.predicted_business_outcome.competition_risks.slice(0, 3).map((r: string, i: number) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* 11. Investment Advice */}
              <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">11. Investment Advice</span>
                <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                  Geospatial POI concentrations indicate this area supports standard launch budgets. Please prioritize site visibility and parking access.
                </p>
              </div>

              {/* 12. Final Verdict */}
              <div className="bg-white border border-slate-200/80 p-4.5 rounded-2xl shadow-sm space-y-2 hover:shadow-md transition-all duration-300">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">12. Final Verdict</span>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 text-xs font-black rounded-lg ${
                    analysisData.aiAnalysis.final_verdict?.suitability === 'High' || analysisData.aiAnalysis.final_verdict?.suitability === 'Recommended'
                      ? 'bg-emerald-50 border border-emerald-100 text-emerald-700'
                      : analysisData.aiAnalysis.final_verdict?.suitability === 'Low' || analysisData.aiAnalysis.final_verdict?.suitability === 'High Risk'
                      ? 'bg-rose-50 border border-rose-100 text-rose-700'
                      : 'bg-amber-50 border border-amber-100 text-amber-700'
                  }`}>
                    {analysisData.aiAnalysis.final_verdict?.suitability || "Medium"} Suitability
                  </span>
                </div>
                {analysisData.aiAnalysis.final_verdict?.explanation && (
                  <p className="text-xs text-slate-755 font-semibold leading-relaxed mt-1">
                    {analysisData.aiAnalysis.final_verdict.explanation}
                  </p>
                )}
              </div>

              {/* 13. Confidence Score */}
              <div className="bg-white border-t-4 border-t-[#FFBA00] border-x border-b border-slate-200 p-4 rounded-2xl shadow-md space-y-2">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">13. Confidence Score</span>
                <div className="flex justify-between items-center text-xs font-black">
                  <span>AI Advisor Confidence rating:</span>
                  <span className="text-[#FFBA00] text-sm font-extrabold">{analysisData.aiAnalysis.final_verdict?.confidence_score || 88}%</span>
                </div>
              </div>

              {/* Action Buttons in sidebar */}
              <div className="space-y-2 pt-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowReportModal(true);
                    setIsRightPanelOpen(false);
                    setIsLeftPanelOpen(false);
                  }}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/10"
                >
                  <Activity className="w-3.5 h-3.5" /> Open Full Printable Sheet
                </button>
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-slate-400">
              <Compass className="w-10 h-10 mx-auto animate-pulse mb-2 opacity-50 text-[#FFBA00]" />
              <p className="text-xs font-bold">No AI Analysis generated yet</p>
              <p className="text-[10px] text-slate-500 mt-1 max-w-[200px] mx-auto">Run a scan configuration first to produce full diagnostic advisor outputs.</p>
            </div>
          )
        ) : (
          /* Logs / History Tab */
          <div className="space-y-3.5 text-left animate-slide-up-fade">
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">Recent Diagnostics Logs</span>
            {savedSearches.length === 0 ? (
              <div className="text-center py-12 text-slate-500 space-y-2">
                <MapPin className="w-8 h-8 mx-auto opacity-30 animate-pulse text-emerald-500" />
                <p className="text-xs font-bold">No logs found</p>
                <p className="text-[10px] leading-relaxed max-w-[200px] mx-auto text-slate-600">
                  Select positions on the map of Tamil Nadu to run diagnostics.
                </p>
              </div>
            ) : (
              savedSearches.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setLatitude(item.lat);
                    setLongitude(item.lng);
                    setCategory(item.category);
                    setBudget(item.budget);
                    setLocationName(item.locationName);
                    runMarketAnalysis(item.category, item.locationName, item.lat, item.lng, radius);
                  }}
                  className="p-3 bg-white border border-slate-200 hover:border-[#FFBA00] rounded-xl hover:shadow-sm transition-all cursor-pointer space-y-1 hover:-translate-y-0.5 active:scale-[0.99]"
                >
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-slate-800 truncate max-w-[150px]">{item.businessName || "Expansion Project"}</span>
                    <span className="text-[9px] text-slate-550">{item.timestamp}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" /> {item.locationName}
                  </p>
                  <div className="flex justify-between items-center pt-1.5 border-t border-slate-100 mt-1.5">
                    <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 font-extrabold border border-emerald-100 uppercase">{item.category}</span>
                    <span className="text-[10px] font-extrabold text-emerald-600">{item.score}% Score</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );

  const renderMap = () => (
    <div className="w-full h-full relative">
      {/* Floating Map Layers Selector Widget */}
      <div className="absolute top-4 left-4 z-[1000] bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/80 p-1.5 shadow-lg flex flex-col gap-1 text-slate-700 animate-fade-in select-none">
        <span className="text-[8px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1 flex items-center gap-1 border-b border-slate-100 mb-0.5 pb-1">
          <Layers className="w-2.5 h-2.5 text-slate-500" /> Visual Layers
        </span>
        <div className="flex flex-col gap-1 w-36">
          {[
            { id: 'default', label: 'Default Cartography' },
            { id: 'population', label: 'Demographics Density' },
            { id: 'traffic', label: 'Traffic Corridors' },
            { id: 'satellite', label: 'Satellite Visuals' }
          ].map((layer) => {
            const isActive = mapLayer === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setMapLayer(layer.id as any)}
                className={`px-3 py-1 rounded-xl text-[10px] font-bold text-left transition-all active:scale-[0.98] ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                    : 'hover:bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                {layer.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Floating Map Search Input */}
      <div className="absolute top-4 right-4 z-[1000] no-print flex items-center gap-2">
        <form onSubmit={handleSearchSubmit} className="flex items-center relative w-48 sm:w-60 shadow-md rounded-xl">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Search area (e.g. RS Puram)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white border border-slate-200/85 focus:outline-none focus:border-emerald-600 transition-all text-slate-800 placeholder:text-slate-400 font-semibold"
          />
        </form>
      </div>

      <MapContainer
        center={[latitude, longitude]}
        zoom={9}
        className="w-full h-full min-h-[250px]"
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

        <MapController 
          center={mapCenter} 
          zoom={mapZoom}
          isLeftPanelOpen={isLeftPanelOpen}
          isRightPanelOpen={isRightPanelOpen}
        />
        <MapEventsHandler onMapClick={handleMapClick} />

        {analysisData && (
          <Circle
            center={[latitude, longitude]}
            radius={radius * 1000}
            pathOptions={{ 
              color: '#10b981', 
              fillColor: '#10b981', 
              fillOpacity: mapLayer === 'population' ? 0.25 : 0.08,
              weight: 2
            }}
          />
        )}

        <Marker position={[latitude, longitude]} icon={L.divIcon({
          className: "pulse-marker",
          html: `<div class="w-5 h-5 rounded-full bg-emerald-600 border-2 border-white shadow-xl flex items-center justify-center"><div class="w-1.5 h-1.5 bg-white rounded-full"></div></div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        })}>
          <Popup>
            <div className="p-1 text-slate-800 font-sans text-xs">
              <h4 className="font-extrabold text-xs text-emerald-600">Scan Center</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">{locationName}</p>
            </div>
          </Popup>
        </Marker>

        {mapLayer === 'population' && (
          <>
            <Circle center={[latitude + 0.015, longitude - 0.01]} radius={1200} pathOptions={{ color: '#0ea5e9', fillColor: '#0ea5e9', fillOpacity: 0.3, stroke: false }} />
            <Circle center={[latitude - 0.02, longitude + 0.015]} radius={1600} pathOptions={{ color: '#0ea5e9', fillColor: '#0ea5e9', fillOpacity: 0.25, stroke: false }} />
            <Circle center={[latitude + 0.005, longitude + 0.025]} radius={900} pathOptions={{ color: '#0ea5e9', fillColor: '#0ea5e9', fillOpacity: 0.4, stroke: false }} />
          </>
        )}

        {analysisData?.competitors?.map((comp: any, idx: number) => (
          <Marker 
            key={idx} 
            position={[comp.latitude || comp.lat, comp.longitude || comp.lng]}
            icon={L.divIcon({
              html: `<div class="w-4.5 h-4.5 rounded-full bg-rose-500 border-2 border-white shadow-md flex items-center justify-center text-[9px] text-white font-extrabold cursor-pointer hover:scale-115 transition-all">C</div>`,
              className: "",
              iconSize: [18, 18],
              iconAnchor: [9, 9]
            })}
          >
            <Popup>
              <div className="p-2 text-slate-900 font-sans min-w-44 space-y-1">
                <h5 className="font-extrabold text-xs text-slate-900 truncate">{comp.name}</h5>
                <p className="text-[10px] text-slate-500 mt-0.5 truncate">{comp.category}</p>
                <div className="flex items-center gap-1 text-[10px]">
                  <span className="flex items-center gap-0.5 text-amber-500 font-bold">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-500" /> {comp.rating}
                  </span>
                  <span className="text-slate-400">({comp.reviews} reviews)</span>
                </div>
                <p className="text-[10px] text-emerald-600 font-semibold">
                  Distance: {comp.distance.toFixed(2)} km
                </p>
              </div>
            </Popup>
          </Marker>
        ))}

        {analysisData?.categorized_pois?.healthcare?.map((poi: any, idx: number) => (
          <Marker 
            key={`h-${idx}`} 
            position={[poi.latitude, poi.longitude]}
            icon={L.divIcon({
              html: `<div class="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md flex items-center justify-center text-[8px] text-white font-extrabold cursor-pointer hover:scale-115 transition-all">H</div>`,
              className: "",
              iconSize: [16, 16],
              iconAnchor: [8, 8]
            })}
          >
            <Popup>
              <div className="p-1.5 text-slate-900 font-sans text-xs">
                <h5 className="font-bold truncate">{poi.name}</h5>
                <p className="text-[9px] text-slate-400">Healthcare Facility</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {analysisData?.categorized_pois?.education?.map((poi: any, idx: number) => (
          <Marker 
            key={`e-${idx}`} 
            position={[poi.latitude, poi.longitude]}
            icon={L.divIcon({
              html: `<div class="w-4 h-4 rounded-full bg-purple-600 border-2 border-white shadow-md flex items-center justify-center text-[8px] text-white font-extrabold cursor-pointer hover:scale-115 transition-all">E</div>`,
              className: "",
              iconSize: [16, 16],
              iconAnchor: [8, 8]
            })}
          >
            <Popup>
              <div className="p-1.5 text-slate-900 font-sans text-xs">
                <h5 className="font-bold truncate">{poi.name}</h5>
                <p className="text-[9px] text-slate-400">Education Center</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {activePopupPlace && (
          <Popup
            className="yellow-popup"
            position={[
              activePopupPlace.latitude || activePopupPlace.lat,
              activePopupPlace.longitude || activePopupPlace.lng
            ]}
            eventHandlers={{ remove: () => setActivePopupPlace(null) }}
          >
            <div className="p-2.5 font-sans min-w-[200px] text-slate-800 bg-amber-50 border-2 border-[#FFBA00] rounded-xl shadow-xl space-y-1 text-left">
              <h4 className="font-extrabold text-xs text-[#FFBA00] leading-tight truncate">{activePopupPlace.name}</h4>
              <div className="text-[10px] space-y-1">
                <div className="flex items-center gap-1 text-amber-500 font-bold">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  <span>{activePopupPlace.rating || '0.0'} / 5</span>
                </div>
                <div className="truncate">{activePopupPlace.address}</div>
              </div>
            </div>
          </Popup>
        )}
      </MapContainer>
    </div>
  );


  return (
    <div className="flex-1 flex flex-col w-full min-h-[calc(100vh-4rem)] overflow-y-auto relative bg-[#FAFAF9] text-slate-800 scroll-smooth smooth-gpu-scroll">
      
      {/* Top Flex Row containing Sidebars and Center Map/KPIs */}
      <div className="flex flex-col lg:flex-row w-full border-b border-slate-200/60 bg-[#FAFAF9]">
        
        {/* 1. LEFT SIDEBAR (Filters Panel) - 320px on desktop */}
        {/* Desktop inline panel */}
        <aside className="hidden lg:flex flex-col w-[320px] shrink-0 border-r border-slate-200/80 bg-zinc-50/50 lg:sticky lg:top-0 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto no-print select-none">
          <div className="p-4 bg-zinc-50 border-b border-slate-200/80 shrink-0 font-bold">
            {renderSearchButton()}
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin">
            {renderFilters()}
          </div>
        </aside>

        {/* Tablet/Mobile Drawer Filters Sidebar */}
        <div className={`fixed inset-y-0 left-0 z-50 w-[320px] max-w-[85vw] bg-zinc-50 flex flex-col border-r border-slate-200 shadow-2xl transform transition-transform duration-300 ${
          isLeftPanelOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:hidden`}>
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
            <span className="text-base font-extrabold text-slate-900">Filters</span>
            <button onClick={() => setIsLeftPanelOpen(false)} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin">
            {renderFilters()}
          </div>
          <div className="p-4 bg-zinc-50 border-t border-slate-200/80 shrink-0 font-bold">
            {renderSearchButton()}
          </div>
        </div>

        {/* 2. CENTER SECTION (Map + KPI/Specs Dashboard) */}
        <main className="flex-1 flex flex-col bg-[#FAFAF9]">
          
          {/* Floating Controls for Mobile/Tablet to toggle Drawers */}
          <div className="lg:hidden p-3 bg-white border-b border-slate-200 flex items-center justify-between no-print gap-2 shrink-0">
            <button
              onClick={() => setIsLeftPanelOpen(true)}
              className="flex-1 py-2.5 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-slate-200 active:scale-95 cursor-pointer transition-all"
            >
              <Sliders className="w-3.5 h-3.5" /> Adjust Filters
            </button>
            
            <button
              onClick={() => setIsRightPanelOpen(true)}
              className="flex-1 py-2.5 px-3.5 bg-[#FFBA00] hover:bg-[#FF9F00] text-black font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-yellow-400 active:scale-95 cursor-pointer transition-all"
            >
              <Activity className="w-3.5 h-3.5 animate-pulse" /> View AI Insights
            </button>
          </div>

          {/* Center Content area: Map + main KPIs & specs */}
          <div className="flex-1 relative">
            
            {/* Leaflet container - 550px Height */}
            <div id="map-section" className="w-full h-[550px] shrink-0 relative border-b border-slate-200/80 bg-white">
              {renderMap()}
            </div>

            {/* Cards & Content - wrapped in padding */}
            {analysisData ? (
              <div className="px-4 md:px-5 py-5 space-y-5 animate-slide-up-fade">
                
                {/* 1. Market Overview & Key Indices (KPI Dashboard) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-l-4 border-[#FFBA00] pl-3">
                    <div className="flex items-center gap-2">
                      <h4 className="text-[11px] font-black text-slate-700 uppercase tracking-wider">Market Overview & Key Indices</h4>
                      <span className="text-[8px] bg-amber-500/10 text-amber-700 border border-amber-500/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider animate-pulse">Live Metrics</span>
                    </div>
                  </div>
                  
                  {/* Responsive 5 KPI Cards Grid with Framer Motion Stagger */}
                  <motion.div 
                    variants={containerVariants} 
                    initial="hidden" 
                    animate="show" 
                    className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4"
                  >
                    {/* Opportunity Score */}
                    <motion.div 
                      variants={cardVariants}
                      className="bg-white border border-slate-200/70 p-4 rounded-2xl shadow-sm hover:shadow-xl hover:border-emerald-500/20 transition-all duration-300 flex items-center justify-between text-left min-h-[120px] relative overflow-hidden group"
                    >
                      <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition-colors duration-300" />
                      <div className="space-y-0.5 relative z-10">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Opportunity Score</span>
                        <span className="text-2xl font-black text-slate-900 block font-mono leading-tight">{analysisData.suitabilityScore}%</span>
                        <span className="text-[8px] font-bold text-emerald-600 uppercase block tracking-wider">Viability Index</span>
                      </div>
                      <div className="shrink-0 relative z-10">
                        <OpportunityRadialGauge score={analysisData.suitabilityScore} size={52} hideText={true} />
                      </div>
                    </motion.div>
                    
                    {/* Competitors */}
                    <motion.div 
                      variants={cardVariants}
                      className="bg-white border border-slate-200/70 p-4 rounded-2xl shadow-sm hover:shadow-xl hover:border-blue-500/20 transition-all duration-300 flex items-center justify-between text-left min-h-[120px] relative overflow-hidden group"
                    >
                      <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-blue-500/5 rounded-full blur-xl group-hover:bg-blue-500/10 transition-colors duration-300" />
                      <div className="space-y-0.5 relative z-10">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Competitors</span>
                        <span className="text-2xl font-black text-slate-900 block font-mono leading-tight">{analysisData.competitors?.length || 0}</span>
                        <span className="text-[8px] font-bold text-blue-600 uppercase block tracking-wider">Active Records</span>
                      </div>
                      <motion.div 
                        whileHover={{ scale: 1.1, rotate: 5 }}
                        className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-100/50 relative z-10 shadow-sm"
                      >
                        <Users className="w-5 h-5" />
                      </motion.div>
                    </motion.div>

                    {/* Average Rating */}
                    <motion.div 
                      variants={cardVariants}
                      className="bg-white border border-slate-200/70 p-4 rounded-2xl shadow-sm hover:shadow-xl hover:border-amber-500/20 transition-all duration-300 flex items-center justify-between text-left min-h-[120px] relative overflow-hidden group"
                    >
                      <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/10 transition-colors duration-300" />
                      <div className="space-y-0.5 relative z-10">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Average Rating</span>
                        <span className="text-2xl font-black text-slate-900 block font-mono leading-tight">{analysisData.aiAnalysis?.competitor_overview?.avg_rating || 3.8} ★</span>
                        <span className="text-[8px] font-bold text-amber-600 uppercase block tracking-wider">Competitor Average</span>
                      </div>
                      <motion.div 
                        whileHover={{ scale: 1.1, rotate: -8 }}
                        className="p-2.5 bg-amber-50 text-amber-500 rounded-xl border border-amber-100/50 relative z-10 shadow-sm"
                      >
                        <Star className="w-5 h-5 fill-amber-400" />
                      </motion.div>
                    </motion.div>

                    {/* Nearby Places */}
                    <motion.div 
                      variants={cardVariants}
                      className="bg-white border border-slate-200/70 p-4 rounded-2xl shadow-sm hover:shadow-xl hover:border-indigo-500/20 transition-all duration-300 flex items-center justify-between text-left min-h-[120px] relative overflow-hidden group"
                    >
                      <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-indigo-500/5 rounded-full blur-xl group-hover:bg-indigo-500/10 transition-colors duration-300" />
                      <div className="space-y-0.5 relative z-10">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Nearby Places</span>
                        <span className="text-2xl font-black text-slate-900 block font-mono leading-tight">
                          {(analysisData.categorized_pois?.education?.length || 0) +
                           (analysisData.categorized_pois?.healthcare?.length || 0) +
                           (analysisData.categorized_pois?.transportation?.length || 0) +
                           (analysisData.categorized_pois?.financial_services?.length || 0) +
                           (analysisData.categorized_pois?.commercial?.length || 0)}
                        </span>
                        <span className="text-[8px] font-bold text-indigo-600 uppercase block tracking-wider">Anchor Infrastructure</span>
                      </div>
                      <motion.div 
                        whileHover={{ scale: 1.1, y: -3 }}
                        className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100/50 relative z-10 shadow-sm"
                      >
                        <Navigation className="w-5 h-5" />
                      </motion.div>
                    </motion.div>

                    {/* Competition Level */}
                    <motion.div 
                      variants={cardVariants}
                      className="bg-white border border-slate-200/70 p-4 rounded-2xl shadow-sm hover:shadow-xl hover:border-rose-500/20 transition-all duration-300 flex items-center justify-between text-left min-h-[120px] relative overflow-hidden group"
                    >
                      <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-rose-500/5 rounded-full blur-xl group-hover:bg-rose-500/10 transition-colors duration-300" />
                      <div className="space-y-0.5 flex-1 min-w-0 pr-2 relative z-10">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Competition Level</span>
                        <span className="text-lg font-black text-slate-900 block leading-tight truncate">{analysisData.aiAnalysis?.competitor_overview?.competition_level || "Medium"}</span>
                        <span className="text-[8px] font-bold text-rose-600 uppercase block tracking-wider">Saturation</span>
                      </div>
                      <motion.div 
                        whileHover={{ scale: 1.1, rotate: 10 }}
                        className="p-2.5 bg-rose-50 text-rose-500 rounded-xl border border-rose-100/50 shrink-0 relative z-10 shadow-sm"
                      >
                        <TrendingUp className="w-5 h-5" />
                      </motion.div>
                    </motion.div>
                  </motion.div>

                  {/* Scan Proximity Specifications panel - spans 100% width */}
                  <motion.div 
                    variants={scanWidgetVariants}
                    initial="hidden"
                    animate="show"
                    className="bg-white border border-slate-200/70 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 text-left w-full overflow-hidden border-t-4 border-t-amber-500/40 relative"
                  >
                    <div className="px-5 py-4 border-b border-slate-100/80 bg-gradient-to-r from-slate-50/80 to-transparent flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FFBA00]"></span>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">Scan Proximity Specifications</span>
                      </div>
                      <span className="text-[8px] font-extrabold text-slate-400 uppercase tracking-widest font-mono">Status: Ready</span>
                    </div>
                    <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold text-slate-700">
                      <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-100/70 hover:bg-slate-50 transition-colors duration-200">
                        <span className="text-[8px] text-slate-400 block mb-1 font-bold uppercase tracking-wider">Venture & Category</span>
                        <span className="font-black text-slate-900 line-clamp-1 text-[11px]">{businessName}</span>
                        <span className="text-[9px] text-slate-500 mt-0.5 block font-normal">{category}</span>
                      </div>
                      <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-100/70 hover:bg-slate-50 transition-colors duration-200 relative group/spec">
                        <span className="text-[8px] text-slate-400 block mb-1 font-bold uppercase tracking-wider">Coordinates</span>
                        <span className="font-black text-slate-900 text-[11px] font-mono block">{latitude.toFixed(5)}, {longitude.toFixed(5)}</span>
                        <span className="text-[7px] text-amber-600 block mt-0.5 font-bold uppercase tracking-wider group-hover/spec:text-amber-700 transition-colors">Target Center</span>
                      </div>
                      <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-100/70 hover:bg-slate-50 transition-colors duration-200">
                        <span className="text-[8px] text-slate-400 block mb-1 font-bold uppercase tracking-wider">Radius Proximity</span>
                        <span className="font-black text-slate-900 text-[11px] block">{radius} km</span>
                        <span className="text-[9px] text-slate-400 block font-normal">Scan Boundary</span>
                      </div>
                      <div className="bg-amber-50/30 p-3.5 rounded-2xl border border-amber-100/40 hover:bg-amber-50/50 transition-colors duration-200">
                        <span className="text-[8px] text-amber-600 block mb-1 font-bold uppercase tracking-wider">Active Competitors</span>
                        <span className="font-black text-amber-700 text-[11px] block">{analysisData.competitors?.length || 0} Records</span>
                        <div className="w-full bg-amber-100 h-1 rounded-full mt-2 overflow-hidden">
                          <div 
                            className="bg-[#FFBA00] h-full transition-all duration-1000 ease-out" 
                            style={{ width: `${Math.min(100, ((analysisData.competitors?.length || 0) / 15) * 100)}%` }} 
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>

                </div>
              </div>
            ) : (
              <div className="py-20 text-center space-y-3 p-5">
                <Search className="w-12 h-12 text-slate-300 mx-auto animate-pulse" />
                <h3 className="text-base font-extrabold text-slate-700 font-black">Geospatial Diagnostic Ready</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">Select configurations or click coordinates on the map of Tamil Nadu to run predictive diagnostics immediately.</p>
              </div>
            )}
          </div>
        </main>

        {/* 3. RIGHT SIDEBAR (AI Summary & logs) - 380px on desktop */}
        {/* Desktop sticky inline panel */}
        <aside className="hidden lg:flex flex-col w-[380px] shrink-0 border-l border-slate-200/80 bg-zinc-50/50 overflow-hidden lg:sticky lg:top-0 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto no-print">
          {renderRightSidebarContent()}
        </aside>
      </div>

      {/* Full-width Area Below sidebars - Diagnostic Charts, statistics, POIs, and competitors list */}
      {analysisData && (
        <div className="w-full border-t border-slate-200/60 bg-[#FAFAF9] px-6 md:px-8 py-8 space-y-8 animate-slide-up-fade">
          
          {/* 2. Diagnostic Business Charts (Full Width Grid) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-blue-500 pl-3">
              <div>
                <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Diagnostic Business Charts</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">Geospatial and competitor diagnostics</p>
              </div>
              <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200/50 self-start no-print">
                {(['all', 'saturation', 'performance'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setChartTab(tab)}
                    className={`px-3 py-1.5 text-[9px] font-extrabold uppercase rounded-lg cursor-pointer transition-all ${
                      chartTab === tab
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {tab === 'all' ? 'All' : tab === 'saturation' ? 'Saturation' : 'Performance'}
                  </button>
                ))}
              </div>
            </div>
            
            <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              <AnimatePresence mode="popLayout">
                {(chartTab === 'all' || chartTab === 'saturation') && (
                  <motion.div 
                    layout 
                    variants={cardVariants} 
                    initial="hidden" 
                    animate="show" 
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    key="comp-level" 
                    className="h-full"
                  >
                    {renderCompetitionLevelChart()}
                  </motion.div>
                )}
                {(chartTab === 'all' || chartTab === 'saturation') && (
                  <motion.div 
                    layout 
                    variants={cardVariants} 
                    initial="hidden" 
                    animate="show" 
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    key="biz-cats" 
                    className="h-full"
                  >
                    {renderBusinessCategoriesChart()}
                  </motion.div>
                )}
                {(chartTab === 'all' || chartTab === 'performance') && (
                  <motion.div 
                    layout 
                    variants={cardVariants} 
                    initial="hidden" 
                    animate="show" 
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    key="comp-ratings" 
                    className="h-full"
                  >
                    {renderCompetitorRatingsChart()}
                  </motion.div>
                )}
                {(chartTab === 'all' || chartTab === 'performance') && (
                  <motion.div 
                    layout 
                    variants={cardVariants} 
                    initial="hidden" 
                    animate="show" 
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    key="rev-count" 
                    className="h-full"
                  >
                    {renderReviewCountChart()}
                  </motion.div>
                )}
                {(chartTab === 'all' || chartTab === 'performance') && (
                  <motion.div 
                    layout 
                    variants={cardVariants} 
                    initial="hidden" 
                    animate="show" 
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    key="comp-dist" 
                    className="h-full"
                  >
                    {renderCompetitorDistanceChart()}
                  </motion.div>
                )}
                {(chartTab === 'all' || chartTab === 'saturation') && (
                  <motion.div 
                    layout 
                    variants={cardVariants} 
                    initial="hidden" 
                    animate="show" 
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    key="nearby-dist" 
                    className="h-full"
                  >
                    {renderNearbyDistributionChart()}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* 3. Business Statistics POI breakdown */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-l-4 border-violet-500 pl-3">
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Business Statistics (POI Breakdown)</h4>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div className="bg-white border border-slate-200/70 p-4 rounded-2xl text-center hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100/50 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                  <GraduationCap className="w-4.5 h-4.5 text-blue-600" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Education</span>
                <span className="text-xl font-black text-slate-900">{analysisData.categorized_pois?.education?.length || 0}</span>
              </div>
              <div className="bg-white border border-slate-200/70 p-4 rounded-2xl text-center hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-100/50 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                  <HeartPulse className="w-4.5 h-4.5 text-rose-600" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Healthcare</span>
                <span className="text-xl font-black text-slate-900">{analysisData.categorized_pois?.healthcare?.length || 0}</span>
              </div>
              <div className="bg-white border border-slate-200/70 p-4 rounded-2xl text-center hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100/50 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                  <Bus className="w-4.5 h-4.5 text-emerald-600" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Transportation</span>
                <span className="text-xl font-black text-slate-900">{analysisData.categorized_pois?.transportation?.length || 0}</span>
              </div>
              <div className="bg-white border border-slate-200/70 p-4 rounded-2xl text-center hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100/50 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                  <Building2 className="w-4.5 h-4.5 text-amber-600" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Financial</span>
                <span className="text-xl font-black text-slate-900">{analysisData.categorized_pois?.financial_services?.length || 0}</span>
              </div>
              <div className="bg-white border border-slate-200/70 p-4 rounded-2xl text-center hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group">
                <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/50 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                  <Briefcase className="w-4.5 h-4.5 text-slate-600" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Commercial</span>
                <span className="text-xl font-black text-slate-900">{analysisData.categorized_pois?.commercial?.length || 0}</span>
              </div>
            </div>
          </div>

          {/* 4. Nearby Important Places */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-l-4 border-indigo-500 pl-3">
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Nearby Important Places</h4>
            </div>
            {renderNearbyPlacesList()}
          </div>

          {/* 5. Top Competitors list */}
          <div className="space-y-4">
            <div className="flex justify-between items-center text-left">
              <div className="flex items-center gap-2 border-l-4 border-rose-500 pl-3">
                <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Top Competitors</h4>
              </div>
              <span className="text-[9px] bg-slate-100 px-2.5 py-1 rounded-full font-bold text-slate-500 border border-slate-200/50">Capped at 10</span>
            </div>
            {renderCompetitorsList()}
          </div>

          {/* 5.5 AI Advanced Location Finder Agent */}
          {analysisData && (
            <AdvancedLocationFinder
              searchId={analysisData.id}
              category={category}
              locationName={locationName}
              latitude={latitude}
              longitude={longitude}
              radiusKm={radius}
              competitors={analysisData.competitors || []}
            />
          )}

          {/* 6. Recent Analysis history */}
          {savedSearches.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-l-4 border-amber-500 pl-3">
                <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Recent Analysis</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {savedSearches.slice(0, 4).map((s: any, i: number) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setCategory(s.category);
                      setLocationName(s.location_name);
                      setLatitude(s.latitude);
                      setLongitude(s.longitude);
                      setRadius(s.radius);
                      setAnalysisData(s.result_data);
                    }}
                    className="p-3 bg-slate-50 hover:bg-slate-105 border border-slate-200 rounded-2xl flex items-center justify-between text-left active:scale-[0.98] transition-all cursor-pointer w-full hover:shadow-sm"
                  >
                    <div className="truncate max-w-[80%]">
                      <span className="font-extrabold text-xs text-slate-900 block truncate">{s.location_name}</span>
                      <span className="text-[10px] text-slate-500 font-semibold">{s.category} ({s.radius}km)</span>
                    </div>
                    <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 shrink-0">
                      {s.result_data?.suitabilityScore || 0}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tablet/Mobile Right Drawer */}
      <div className={`fixed inset-y-0 right-0 z-50 w-[380px] max-w-[85vw] bg-zinc-50 flex flex-col border-l border-slate-200 shadow-2xl transform transition-transform duration-300 ${
        isRightPanelOpen ? 'translate-x-0' : 'translate-x-full'
      } lg:hidden`}>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
          <span className="text-base font-extrabold text-slate-900">AI Viability Insights</span>
          <button onClick={() => setIsRightPanelOpen(false)} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          {renderRightSidebarContent()}
        </div>
      </div>

      {/* Drawer Backdrops */}
      {(isLeftPanelOpen || isRightPanelOpen) && (
        <div 
          onClick={() => { setIsLeftPanelOpen(false); setIsRightPanelOpen(false); }}
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-sm lg:hidden animate-fade-in"
        />
      )}

      {/* 4. PREMIUM REPORT MODAL OVERLAY */}
      {showReportModal && analysisData && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 md:p-6 bg-slate-950/80 backdrop-blur-sm overflow-hidden animate-fade-in select-none">
          <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200/50 flex flex-col overflow-hidden max-h-[90vh] animate-scale-up text-slate-800 font-sans">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between shrink-0 no-print">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#FFBA00] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-black" />
                </div>
                <div className="text-left">
                  <h2 className="text-base font-extrabold text-slate-900 leading-tight">Venture Feasibility Report</h2>
                  <p className="text-[10px] text-slate-500">Venture: {businessName} ({category})</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSaveReport}
                  disabled={saveSuccess}
                  className="px-3 py-1.5 text-xs font-bold border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {saveSuccess ? 'Saved' : 'Save To Hub'}
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 text-xs font-bold border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print PDF
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable contents */}
            <div 
              className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 scrollbar-thin print-content smooth-gpu-scroll"
              style={{ transform: 'translate3d(0,0,0)', willChange: 'transform' }}
            >
              {/* Executive indicators (re-arranged to avoid demographics/heuristics) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between text-left">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Info className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Opportunity Viability</span>
                  </div>
                  <div className="mt-4">
                    <span className="text-xl font-extrabold text-slate-900">
                      {analysisData.suitabilityScore}% Rating
                    </span>
                    <p className="text-xs text-slate-500 mt-1">Based on real business counts & transit anchor indexes.</p>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between text-left">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Activity className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Demand Factor</span>
                  </div>
                  <div className="mt-4">
                    <span className="text-xl font-extrabold text-emerald-600">
                      {analysisData.demandScore}% Score
                    </span>
                    <p className="text-xs text-slate-500 mt-1">Reflects regional activity concentration.</p>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between text-left">
                  <div className="flex items-center gap-2 text-slate-400">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Competition Level</span>
                  </div>
                  <div className="mt-4">
                    <span className="text-xl font-extrabold text-indigo-600">
                      {analysisData.competitionScore}% Index
                    </span>
                    <p className="text-xs text-slate-500 mt-1">Proximity saturation rating.</p>
                  </div>
                </div>
              </div>

              {/* Recharts Charts Grid inside printable report */}
              <div className="space-y-4 text-left">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider font-black">Visual Diagnostic Projections</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {renderCompetitorRatingsChart()}
                  {renderReviewCountChart()}
                  {renderBusinessCategoriesChart()}
                  {renderCompetitorDistanceChart()}
                  {renderNearbyDistributionChart()}
                  {renderCompetitionLevelChart()}
                </div>
              </div>

              {/* Detailed metrics breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                {/* Infrastructure statistics */}
                <div className="p-5 border border-slate-200 rounded-2xl bg-white space-y-4">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-black">Anchor Infrastructure breakdown</h4>
                  <div className="space-y-3.5 text-xs text-slate-700">
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-500">Education Centers (Schools/Colleges):</span>
                      <span className="font-extrabold text-slate-900">{analysisData.categorized_pois?.education?.length || 0}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-500">Healthcare Facilities (Hospitals/Clinics):</span>
                      <span className="font-extrabold text-slate-900">{analysisData.categorized_pois?.healthcare?.length || 0}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-500">Transit & Transport Points:</span>
                      <span className="font-extrabold text-slate-900">{analysisData.categorized_pois?.transportation?.length || 0}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-500">Financial Hubs (Banks/ATMs):</span>
                      <span className="font-extrabold text-slate-900">{analysisData.categorized_pois?.financial_services?.length || 0}</span>
                    </div>
                  </div>
                </div>

                {/* Scan summary list details */}
                <div className="p-5 border border-slate-200 rounded-2xl bg-white space-y-4">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-black">Scan Proximity Specifications</h4>
                  <div className="space-y-3.5 text-xs text-slate-700">
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-500">Target Area Location Name:</span>
                      <span className="font-extrabold text-slate-900 truncate max-w-[200px]" title={locationName}>{locationName}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-500">Scan Center Latitude:</span>
                      <span className="font-extrabold text-slate-900">{latitude.toFixed(5)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-500">Scan Center Longitude:</span>
                      <span className="font-extrabold text-slate-900">{longitude.toFixed(5)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-500">Total Scanned Businesses:</span>
                      <span className="font-extrabold text-slate-900">{analysisData.competitors?.length || 0}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed AI Diagnostic Report */}
              {analysisData.aiAnalysis && (
                <div className="p-6 border border-slate-200 rounded-2xl bg-white space-y-6 text-left">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-black">
                      <Activity className="w-4 h-4 text-emerald-600" /> AI Feasibility Diagnostic Analysis
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="p-4.5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Executive Summary</span>
                        <p className="text-xs text-slate-600 leading-relaxed font-semibold">{analysisData.aiAnalysis.executive_summary}</p>
                      </div>
                    </div>

                    <div className="p-4.5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Competitor Analysis</span>
                        <p className="text-xs text-slate-600 leading-relaxed font-semibold">{analysisData.aiAnalysis.competitor_analysis}</p>
                      </div>
                    </div>

                    <div className="p-4.5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Accessibility & Opportunity</span>
                        <p className="text-xs text-slate-600 leading-relaxed font-semibold">{analysisData.aiAnalysis.population_opportunity}</p>
                      </div>
                    </div>
                  </div>

                  {/* SWOT Matrix */}
                  {analysisData.aiAnalysis.swot_analysis && (
                    <div className="border-t border-slate-100 pt-6">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3 font-black">SWOT Analysis Matrix</span>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 flex flex-col">
                          <span className="font-extrabold text-emerald-800 block text-xs uppercase mb-2 font-black">Strengths</span>
                          <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1 font-semibold">
                            {analysisData.aiAnalysis.swot_analysis.strengths.map((s: string, i: number) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 flex flex-col">
                          <span className="font-extrabold text-rose-800 block text-xs uppercase mb-2 font-black">Weaknesses</span>
                          <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1 font-semibold">
                            {analysisData.aiAnalysis.swot_analysis.weaknesses.map((w: string, i: number) => <li key={i}>{w}</li>)}
                          </ul>
                        </div>
                        <div className="p-4 rounded-2xl bg-sky-50 border border-sky-100 flex flex-col">
                          <span className="font-extrabold text-sky-800 block text-xs uppercase mb-2 font-black">Opportunities</span>
                          <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1 font-semibold">
                            {analysisData.aiAnalysis.swot_analysis.opportunities.map((o: string, i: number) => <li key={i}>{o}</li>)}
                          </ul>
                        </div>
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 flex flex-col">
                          <span className="font-extrabold text-amber-800 block text-xs uppercase mb-2 font-black">Threats</span>
                          <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1 font-semibold">
                            {analysisData.aiAnalysis.swot_analysis.threats.map((t: string, i: number) => <li key={i}>{t}</li>)}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Competitors List Table (Print View) */}
              <div className="space-y-4 text-left border-t border-slate-100 pt-6">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-black">Competitors Proximity List (Top 10)</h4>
                <div className="overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-sm">
                  <table className="w-full text-[10px] text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 font-black text-slate-500 uppercase">
                        <th className="p-2.5">Name</th>
                        <th className="p-2.5">Category</th>
                        <th className="p-2.5">Rating</th>
                        <th className="p-2.5">Reviews</th>
                        <th className="p-2.5">Distance</th>
                        <th className="p-2.5">Address</th>
                        <th className="p-2.5">Phone</th>
                        <th className="p-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {analysisData.competitors?.slice(0, 10).map((c: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50/50">
                          <td className="p-2.5 font-extrabold text-slate-900">{c.name}</td>
                          <td className="p-2.5">{c.category}</td>
                          <td className="p-2.5 font-bold text-amber-500">{c.rating ? `${c.rating.toFixed(1)} ★` : 'N/A'}</td>
                          <td className="p-2.5">{c.reviews || 0}</td>
                          <td className="p-2.5">{c.distance?.toFixed(2)} km</td>
                          <td className="p-2.5 max-w-[150px] truncate" title={c.address}>{c.address || 'N/A'}</td>
                          <td className="p-2.5">{c.phone || 'N/A'}</td>
                          <td className="p-2.5 font-bold">{c.status || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Nearby Important Places Table (Print View) */}
              <div className="space-y-4 text-left border-t border-slate-100 pt-6">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-black">Nearby Important Infrastructure Anchors</h4>
                <div className="overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-sm">
                  <table className="w-full text-[10px] text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 font-black text-slate-500 uppercase">
                        <th className="p-2.5">Name</th>
                        <th className="p-2.5">Category</th>
                        <th className="p-2.5">Distance</th>
                        <th className="p-2.5">Address</th>
                        <th className="p-2.5">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {(() => {
                        const list: any[] = [];
                        const keys = ["education", "healthcare", "transportation", "financial_services", "commercial"];
                        keys.forEach(k => {
                          const items = (analysisData.categorized_pois as any)?.[k];
                          if (Array.isArray(items)) {
                            items.forEach((item: any) => {
                              list.push(item);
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
                          if (cat.includes("school") || cat.includes("college") || cat.includes("university")) return 1;
                          if (cat.includes("hospital") || cat.includes("clinic")) return 2;
                          if (cat.includes("bank") || cat.includes("atm")) return 3;
                          if (cat.includes("station") || cat.includes("stop") || cat.includes("transit")) return 4;
                          return 5;
                        };
                        deduped.sort((a, b) => getPoiPriority(a) - getPoiPriority(b) || (a.distance || 0) - (b.distance || 0));
                        return deduped.slice(0, 5).map((p: any, i: number) => (
                          <tr key={i} className="hover:bg-slate-50/50">
                            <td className="p-2.5 font-extrabold text-slate-900">{p.name}</td>
                            <td className="p-2.5 uppercase text-[9px] text-slate-505 font-extrabold">{p.category || 'Place'}</td>
                            <td className="p-2.5">{p.distance ? `${p.distance.toFixed(2)} km` : 'N/A'}</td>
                            <td className="p-2.5 max-w-[200px] truncate" title={p.address}>{p.address || 'N/A'}</td>
                            <td className="p-2.5 font-bold text-amber-500">{p.rating ? `${p.rating.toFixed(1)} ★` : 'N/A'}</td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* AI Advanced Location Finder Agent Section */}
              {analysisData && (
                <AdvancedLocationFinder
                  searchId={analysisData.id}
                  category={category}
                  locationName={locationName}
                  latitude={latitude}
                  longitude={longitude}
                  radiusKm={radius}
                  competitors={analysisData.competitors || []}
                />
              )}
            </div>

            {/* Modal actions */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end shrink-0 no-print">
              <button
                onClick={() => setShowReportModal(false)}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-md shadow-emerald-500/10 animate-fade-in"
              >
                Close Evaluation Sheet
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Premium Interactive Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center backdrop-blur-md bg-white/30 animate-fade-in no-print">
          <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-slate-200 text-center shadow-2xl flex flex-col items-center space-y-6 animate-scale-up">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" />
              <div className="absolute inset-2 rounded-full bg-emerald-500/20 animate-pulse" />
              <div className="w-12 h-12 rounded-full bg-slate-950 flex items-center justify-center shadow-lg shadow-slate-950/20">
                <Activity className="w-6 h-6 text-[#FFBA00] animate-spin" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-slate-950">Evaluating Market Suitability</h3>
              <p className="text-[9px] text-[#FFBA00] font-black tracking-wider uppercase font-black">GIS Feasibility Calculations</p>
            </div>

            {/* Progress Steps List */}
            <div className="w-full space-y-2.5 text-left border-t border-b border-slate-150 py-4 font-mono text-[10px]">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${loadingStep >= 1 ? 'bg-[#FFBA00] animate-pulse' : 'bg-slate-300'}`} />
                <span className={`font-bold ${loadingStep >= 1 ? 'text-slate-950' : 'text-slate-450'}`}>[SYSTEM] Geocoding search coordinate targets...</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${loadingStep >= 2 ? 'bg-[#FFBA00] animate-pulse' : 'bg-slate-300'}`} />
                <span className={`font-bold ${loadingStep >= 2 ? 'text-slate-950' : 'text-slate-450'}`}>[GEOSPATIAL] Scraping location competitor structures...</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${loadingStep >= 3 ? 'bg-[#FFBA00] animate-pulse' : 'bg-slate-300'}`} />
                <span className={`font-bold ${loadingStep >= 3 ? 'text-slate-950' : 'text-slate-450'}`}>[ANCHOR] Locating nearby schools, colleges & transit nodes...</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${loadingStep >= 4 ? 'bg-[#FFBA00] animate-pulse' : 'bg-slate-300'}`} />
                <span className={`font-bold ${loadingStep >= 4 ? 'text-slate-950' : 'text-slate-450'}`}>[PREDICTIVE] Processing demographic indices (LLM grounding)...</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${loadingStep >= 5 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                <span className={`font-bold ${loadingStep >= 5 ? 'text-emerald-600' : 'text-slate-450'}`}>[INTELLIGENCE] Formatting diagnostic analysis variables...</span>
              </div>
            </div>

            <div className="w-full bg-white/80 border border-slate-200 shadow-inner h-2.5 rounded-full overflow-hidden p-0.5">
              <div className="bg-slate-950 h-full rounded-full transition-all duration-500" style={{ width: `${(loadingStep / 5) * 100}%` }} />
            </div>

            <p className="text-[9px] text-slate-500 font-bold">
              Fetching maps databases and building models. This may take up to 25 seconds.
            </p>
          </div>
        </div>
      )}

    </div>
  );
};

export default MarketSearch;
