import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { userService, marketService } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import welcomeImg from '../assets/analyser_welcome.png';
import featureDemographics from '../assets/feature_demographics.png';
import featureAiAdvisor from '../assets/feature_ai_advisor.png';
import featureMatrixReports from '../assets/feature_matrix_reports.png';
import { 
  Search, 
  FileSpreadsheet, 
  MapPin, 
  History, 
  TrendingUp, 
  Bot, 
  ArrowRight,
  Sparkles,
  ChevronRight,
  Zap,
  Clock
} from 'lucide-react';

const featureSlides = [
  {
    image: welcomeImg,
    title: "Analyser.io AI Platform",
    desc: "Scan locations, analyze gaps, and find ideal growth opportunities."
  },
  {
    image: featureDemographics,
    title: "Demographic Analytics & Heatmaps",
    desc: "Examine detailed visual demographic metrics and commercial potential heatmaps."
  },
  {
    image: featureAiAdvisor,
    title: "Interactive AI Advisor Insights",
    desc: "Gain deep conversational reasoning and score locations with our AI Advisor."
  },
  {
    image: featureMatrixReports,
    title: "Multi-Criteria Decision Sheets",
    desc: "Generate comprehensive site-selection matrices with weighted comparisons."
  }
];

export const Dashboard: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [fetchingHistoryId, setFetchingHistoryId] = useState<number | null>(null);

  useEffect(() => {
    const slideTimer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % featureSlides.length);
    }, 5000);
    return () => clearInterval(slideTimer);
  }, []);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const profData = await userService.getProfile();
        setProfile(profData);
        
        const histData = await marketService.getHistory();
        setHistory(histData.slice(0, 5));
        
        const reptData = await marketService.getReports();
        setReports(reptData.slice(0, 4));
      } catch (err) {
        console.error("Error loading dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardData();
  }, []);

  const seededScenarios = [
    { city: "Salem, Tamil Nadu", category: "Coffee Shop", lat: 11.6643, lon: 78.1460, radius: 3, color: "from-orange-500/20 to-amber-500/20 border-amber-500/30" },
    { city: "Bengaluru, Karnataka", category: "Restaurant", lat: 12.9716, lon: 77.5946, radius: 5, color: "from-indigo-500/20 to-violet-500/20 border-indigo-500/30" },
    { city: "Hosur, Tamil Nadu", category: "Bakery", lat: 12.7409, lon: 77.8253, radius: 3, color: "from-emerald-500/20 to-teal-500/20 border-emerald-500/30" }
  ];

  const handleSeededRun = (scen: any) => {
    navigate('/dashboard/search', {
      state: {
        category: scen.category,
        location_name: scen.city,
        latitude: scen.lat,
        longitude: scen.lon,
        radius: scen.radius,
        autoRun: false
      }
    });
  };

  const handleHistoryRun = async (h: any) => {
    if (fetchingHistoryId) return;
    try {
      setFetchingHistoryId(h.id);
      const detailData = await marketService.getHistoryDetail(h.id);
      navigate('/dashboard/search', {
        state: {
          category: h.category,
          location_name: h.location_name,
          latitude: h.latitude,
          longitude: h.longitude,
          radius: h.radius,
          autoRun: false,
          analysisData: detailData
        }
      });
    } catch (err) {
      console.error("Failed to load cached history search details:", err);
      // Fallback: run scan if fetching details failed
      navigate('/dashboard/search', {
        state: {
          category: h.category,
          location_name: h.location_name,
          latitude: h.latitude,
          longitude: h.longitude,
          radius: h.radius,
          autoRun: true
        }
      });
    } finally {
      setFetchingHistoryId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-64 bg-slate-900/10 dark:bg-white/5 rounded-3xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-28 bg-slate-900/10 dark:bg-white/5 rounded-2xl"></div>
          <div className="h-28 bg-slate-900/10 dark:bg-white/5 rounded-2xl"></div>
          <div className="h-28 bg-slate-900/10 dark:bg-white/5 rounded-2xl"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-64 bg-slate-900/10 dark:bg-white/5 rounded-2xl"></div>
          <div className="h-64 bg-slate-900/10 dark:bg-white/5 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const isDark = theme === 'dark';

  return (
    <div className="space-y-10 pb-10">
      
      {/* Premium Welcome Hero Section / Advertisement Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white p-8 md:p-12 shadow-xl shadow-slate-950/10">
        {/* Subtle dynamic grid backgrounds */}
        <div className="absolute inset-0 bg-grid-effect-dark opacity-10 pointer-events-none"></div>
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-gradient-to-tr from-amber-500/20 to-indigo-500/20 blur-3xl opacity-50 pointer-events-none animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-gradient-to-br from-indigo-500/10 to-violet-500/20 blur-3xl opacity-30 pointer-events-none"></div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Hero Left Content */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-inner">
              <Zap className="w-3.5 h-3.5 animate-bounce" />
              <span>POWERED BY ANALYSER.IO AI</span>
            </div>
            
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight">
              Welcome back, <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 bg-clip-text text-transparent drop-shadow-sm">{profile?.name || 'Yogi Faf'}</span>
            </h1>
            
            <p className="text-slate-300 text-sm md:text-base leading-relaxed font-medium max-w-xl">
              Uncover hidden market opportunities, examine precise demographics, and perform predictive site analysis. Your next successful expansion is just a scan away.
            </p>
            
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/dashboard/search"
                className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-xl transition-all duration-300 shadow-lg shadow-amber-500/20 hover:scale-[1.02] active:scale-98"
              >
                <Search className="w-4 h-4 transition-transform group-hover:scale-110" />
                Start Location Search
              </Link>
              
              <Link
                to="/dashboard/advisor"
                className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-98"
              >
                <Bot className="w-4 h-4 text-amber-400" />
                Talk to AI Advisor
              </Link>
            </div>
          </div>

          {/* Hero Right Banner Image with Automatic Feature Carousel */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative flex items-center justify-center w-full max-w-[420px]">
              {/* Golden circular backdrop glow to draw focus */}
              <div className="absolute w-72 h-72 bg-amber-500/10 rounded-full blur-3xl opacity-40 animate-pulse pointer-events-none"></div>
              
              <div className="relative w-full aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 backdrop-blur-md shadow-2xl transition-all duration-500 hover:border-amber-500/30">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSlide}
                    initial={{ opacity: 0, x: 25 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -25 }}
                    transition={{ duration: 0.4, ease: "easeInOut" }}
                    className="absolute inset-0 w-full h-full flex flex-col justify-end"
                  >
                    <img 
                      src={featureSlides[currentSlide].image} 
                      alt={featureSlides[currentSlide].title} 
                      className="w-full h-full object-cover select-none"
                    />
                    
                    {/* Micro shine effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full hover:animate-[shine_1.5s_ease-in-out_infinite]"></div>

                    {/* Gradient & text overlay */}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent p-4 pb-5 text-left z-10">
                      <div className="inline-flex items-center gap-1 text-[9px] font-extrabold text-amber-400 tracking-widest uppercase mb-1 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                        <Sparkles className="w-2.5 h-2.5 animate-spin" style={{ animationDuration: '3s' }} />
                        Platform Update
                      </div>
                      <h4 className="text-xs font-bold text-white tracking-tight">{featureSlides[currentSlide].title}</h4>
                      <p className="text-[10px] text-slate-300 font-medium line-clamp-1 mt-0.5">{featureSlides[currentSlide].desc}</p>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Dot Indicators */}
                <div className="absolute bottom-3 right-4 flex gap-1 z-20">
                  {featureSlides.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentSlide(i)}
                      className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                        currentSlide === i ? 'bg-amber-400 w-3.5 shadow-sm shadow-amber-500/30' : 'bg-white/35 hover:bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* KPI Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Card 1: Queries Run */}
        <motion.div 
          whileHover={{ y: -5 }}
          className={`p-6 rounded-2xl border transition-all duration-300 relative overflow-hidden group ${
            isDark 
              ? 'bg-slate-900/50 border-white/5 hover:border-amber-500/30 shadow-2xl' 
              : 'bg-white border-slate-200 hover:border-amber-500/30 hover:shadow-xl shadow-sm'
          }`}
        >
          {/* Card background blob */}
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-gradient-to-tr from-amber-500/10 to-transparent rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500"></div>
          
          <div className="flex items-center justify-between relative z-10">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Search Queries Run
            </span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors group-hover:scale-110 duration-300 ${
              isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-600'
            }`}>
              <Search className="w-5 h-5" />
            </div>
          </div>
          
          <div className="mt-4 relative z-10 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold tracking-tight">{profile?.search_count || 0}</span>
            <span className="text-xs text-emerald-500 font-bold flex items-center gap-0.5">
              <TrendingUp className="w-3.5 h-3.5" />
              +12% this wk
            </span>
          </div>
          
          <div className={`text-xs mt-2 font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Active queries saved in database
          </div>
        </motion.div>

        {/* Card 2: Saved Reports */}
        <motion.div 
          whileHover={{ y: -5 }}
          className={`p-6 rounded-2xl border transition-all duration-300 relative overflow-hidden group ${
            isDark 
              ? 'bg-slate-900/50 border-white/5 hover:border-emerald-500/30 shadow-2xl' 
              : 'bg-white border-slate-200 hover:border-emerald-500/30 hover:shadow-xl shadow-sm'
          }`}
        >
          {/* Card background blob */}
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-gradient-to-tr from-emerald-500/10 to-transparent rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500"></div>
          
          <div className="flex items-center justify-between relative z-10">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Saved Reports
            </span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors group-hover:scale-110 duration-300 ${
              isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
            }`}>
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </div>
          
          <div className="mt-4 relative z-10 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold tracking-tight">{profile?.saved_reports_count || 0}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/10 font-bold">
              PDF-ready
            </span>
          </div>
          
          <div className={`text-xs mt-2 font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Exportable multi-criteria sheets
          </div>
        </motion.div>

        {/* Card 3: AI Advisor Consultations */}
        <motion.div 
          whileHover={{ y: -5 }}
          className={`p-6 rounded-2xl border transition-all duration-300 relative overflow-hidden group ${
            isDark 
              ? 'bg-slate-900/50 border-white/5 hover:border-indigo-500/30 shadow-2xl' 
              : 'bg-white border-slate-200 hover:border-indigo-500/30 hover:shadow-xl shadow-sm'
          }`}
        >
          {/* Card background blob */}
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-gradient-to-tr from-indigo-500/10 to-transparent rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500"></div>
          
          <div className="flex items-center justify-between relative z-10">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              AI Consultation
            </span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors group-hover:scale-110 duration-300 ${
              isDark ? 'bg-indigo-500/10 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
            }`}>
              <Bot className="w-5 h-5" />
            </div>
          </div>
          
          <div className="mt-4 relative z-10 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold tracking-tight text-amber-500">Active</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse self-center mb-1"></span>
          </div>
          
          <div className={`text-xs mt-2 font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Multi-turn LLM reasoning enabled
          </div>
        </motion.div>

      </div>

      {/* Recommended Demo Scenarios */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
          <h2 className="text-xl font-bold tracking-tight">Recommended Demo Scenarios</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {seededScenarios.map((scen, idx) => (
            <motion.div
              key={idx}
              whileHover={{ y: -4, scale: 1.01 }}
              onClick={() => handleSeededRun(scen)}
              className={`p-6 rounded-2xl border bg-gradient-to-br cursor-pointer transition-all duration-300 group relative overflow-hidden ${
                isDark 
                  ? 'border-white/5 bg-slate-900/30 hover:bg-slate-900/50 hover:border-amber-500/30 shadow-lg shadow-black/10' 
                  : 'border-slate-200/80 bg-white hover:bg-slate-50 hover:border-amber-500/30 shadow-sm'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className={`inline-flex items-center gap-1 text-[9px] font-extrabold uppercase px-2.5 py-1 rounded-md tracking-wider transition-all duration-300 ${
                  isDark 
                    ? 'bg-amber-500/5 text-amber-400 border border-amber-500/10 group-hover:bg-amber-500/10 group-hover:text-amber-300' 
                    : 'bg-amber-50 text-amber-700 border border-amber-200/40 group-hover:bg-amber-100/60'
                }`}>
                  <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                  Category Study
                </span>
                <span className="text-xs font-bold text-amber-500/90 flex items-center gap-0.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {scen.city.split(',')[0]}
                </span>
              </div>
              
              <div className="mt-4">
                <h3 className="text-xl font-extrabold tracking-tight group-hover:text-amber-400 transition-colors">
                  {scen.category}
                </h3>
                <p className={`text-xs mt-1.5 font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Demographics & competition study around {scen.city} within {scen.radius} km
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs">
                <span className={`font-semibold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  Scope: {scen.radius} km radius
                </span>
                <span className="text-amber-500 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-all duration-300">
                  Explore Preset 
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Bottom Grid: Saved Reports & Search History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Recent Saved Reports */}
        <div className={`lg:col-span-2 p-6 rounded-2xl border relative overflow-hidden ${
          isDark ? 'bg-slate-900/40 border-white/5 shadow-2xl' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-bold tracking-tight">Recent Saved Reports</h2>
            </div>
            
            <Link 
              to="/dashboard/reports" 
              className="group text-xs text-amber-500 hover:text-amber-400 font-bold transition-colors flex items-center gap-1"
            >
              View All Reports
              <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          
          {reports.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 border border-dashed border-slate-200 dark:border-white/5 rounded-2xl text-center p-6 bg-slate-50/50 dark:bg-slate-950/20">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-3">
                <FileSpreadsheet className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-300">No saved reports found</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">Run a location analysis and save the results as a report sheet to view them here.</p>
              <Link 
                to="/dashboard/search" 
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-md shadow-amber-500/10"
              >
                <Search className="w-3.5 h-3.5" />
                Analyze New Location
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => {
                const score = report.metrics?.scores?.opportunity_score || 50;
                // Determine color classes based on score
                let badgeClass = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                if (score >= 70) badgeClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                else if (score < 40) badgeClass = "bg-rose-500/10 text-rose-400 border-rose-500/20";

                return (
                  <motion.div
                    key={report.id}
                    whileHover={{ scale: 1.005, x: 2 }}
                    onClick={() => navigate(`/dashboard/reports`, { state: { selectedReportId: report.id } })}
                    className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      isDark 
                        ? 'border-white/5 bg-slate-950/40 hover:bg-slate-900/50 hover:border-amber-500/20' 
                        : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100/90'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-600'
                      }`}>
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold">{report.category}</h4>
                        <p className="text-xs text-slate-500 font-medium">{report.location_name}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <span className={`text-xs px-2.5 py-1 rounded-md border font-bold ${badgeClass}`}>
                        Score: {score}
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-400 transition-transform group-hover:translate-x-1" />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Search History */}
        <div className={`p-6 rounded-2xl border relative overflow-hidden ${
          isDark ? 'bg-slate-900/40 border-white/5 shadow-2xl' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex items-center gap-2 mb-6">
            <History className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold tracking-tight">Search History</h2>
          </div>

          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 border border-dashed border-slate-200 dark:border-white/5 rounded-2xl text-center p-6 bg-slate-50/50 dark:bg-slate-950/20">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-3">
                <History className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-300">History empty</p>
              <p className="text-xs text-slate-500 mt-1">Queries you perform will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((h, idx) => (
                <motion.div
                  key={idx}
                  whileHover={{ scale: fetchingHistoryId === h.id ? 1 : 1.015, x: fetchingHistoryId === h.id ? 0 : 2 }}
                  onClick={() => handleHistoryRun(h)}
                  className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-300 group relative ${
                    fetchingHistoryId === h.id ? 'opacity-70 pointer-events-none' : ''
                  } ${
                    isDark 
                      ? 'border-white/5 bg-slate-950/30 hover:bg-slate-900/40 hover:border-amber-500/20 shadow-md shadow-black/5' 
                      : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-amber-500/20 shadow-sm'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-300 ${
                      isDark 
                        ? 'bg-amber-500/10 text-amber-400 group-hover:bg-amber-500/20 group-hover:text-amber-300' 
                        : 'bg-amber-50 text-amber-600 group-hover:bg-amber-100 group-hover:text-amber-700'
                    }`}>
                      <MapPin className="w-4 h-4 group-hover:scale-110 transition-transform duration-350" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-extrabold truncate group-hover:text-amber-500 transition-colors">
                        {h.category}
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate font-semibold mt-0.5">
                        {h.location_name}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-200/50 dark:bg-white/5 text-slate-500 dark:text-slate-400 border border-slate-200/20 dark:border-white/5">
                      {h.radius}km
                    </span>
                    {fetchingHistoryId === h.id ? (
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-amber-500 border-t-transparent animate-spin"></div>
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-300" />
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default Dashboard;
