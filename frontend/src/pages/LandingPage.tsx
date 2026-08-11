import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Map, 
  Bot, 
  TrendingUp, 
  Users, 
  ShieldCheck, 
  ArrowRight,
  HelpCircle,
  ChevronDown,
  Layers,
  Sparkles
} from 'lucide-react';

const Typewriter: React.FC<{ words: string[]; speed?: number; delay?: number }> = ({ words, speed = 100, delay = 2000 }) => {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  React.useEffect(() => {
    let timer: any;
    const word = words[currentWordIndex];
    
    const handleTyping = () => {
      if (!isDeleting) {
        setCurrentText(word.substring(0, currentText.length + 1));
        if (word.substring(0, currentText.length + 1) === word) {
          timer = setTimeout(() => setIsDeleting(true), delay);
          return;
        }
      } else {
        setCurrentText(word.substring(0, currentText.length - 1));
        if (word.substring(0, currentText.length - 1) === '') {
          setIsDeleting(false);
          setCurrentWordIndex((prev) => (prev + 1) % words.length);
          return;
        }
      }
      
      const nextSpeed = isDeleting ? speed / 2 : speed;
      timer = setTimeout(handleTyping, nextSpeed);
    };

    timer = setTimeout(handleTyping, speed);
    return () => clearTimeout(timer);
  }, [currentText, isDeleting, currentWordIndex, words, speed, delay]);

  return (
    <span className="text-[#FFBA00] border-r-3 border-[#FFBA00] pr-1 animate-pulse">
      {currentText}
    </span>
  );
};

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const faqs = [
    {
      q: "How does Market Gap Finder calculate the Opportunity Score?",
      a: "Our algorithm calculates the Opportunity Score on a 0-100 scale by weighing competitor proximity and density against demographic parameters (median household income, population count) and historical search trends. A higher score represents high local demand with low competitor saturation."
    },
    {
      q: "What data sources are used for demographics and competitor tracking?",
      a: "We integrate standard census aggregates (such as median age, household income, employment indexes) and overlay them with live geographical business listings and customer review densities to model current supply-demand structures."
    },
    {
      q: "Can I use this application without a paid subscription?",
      a: "Yes. Market Gap Finder is currently in Demonstration (MVP) mode, allowing users to register accounts, run simulated searches, compare regions, and interact with the AI Business Advisor free of charge."
    },
    {
      q: "How does the AI Business Advisor generate its summaries?",
      a: "Our backend feeds demographic, competitor, and saturation indices to our OpenRouter AI engine. It translates raw data sheets into structured markdown recommendations, suggesting specific business strategies for your selected area."
    }
  ];

  return (
    <div className="min-h-screen bg-grid-effect-light text-slate-900 selection:bg-emerald-500/20 selection:text-emerald-800 overflow-x-hidden">
      
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-500 flex items-center justify-center shadow-md shadow-emerald-500/20 animate-drop-bounce">
              <span className="text-base font-black text-white tracking-wider">M</span>
            </div>
            <span className="text-xl font-black bg-gradient-to-r from-emerald-600 to-emerald-500 bg-clip-text text-transparent">
              Market Gap Finder
            </span>
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all shadow-md shadow-emerald-600/10 cursor-pointer"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4.5 py-2.5 text-sm font-black text-black bg-[#FFBA00] hover:bg-[#FF9F00] rounded-xl transition-all shadow-md shadow-yellow-500/10 flex items-center gap-1.5 cursor-pointer border border-yellow-400"
                >
                  Get Started <ArrowRight className="w-4 h-4 text-black" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-28 pb-20 px-6 overflow-hidden">
        {/* Glow rings */}
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-3xl"></div>
        <div className="absolute top-20 right-10 w-96 h-96 bg-yellow-500/5 rounded-full blur-3xl"></div>

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold mb-8 uppercase tracking-wider animate-drop-bounce">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Next-Generation Geospatial Analytics
          </div>

          <h1 className="text-5xl sm:text-7.5xl font-black tracking-tight leading-[1.1] text-slate-900 animate-slide-up-fade">
            Find the Perfect Location for <br className="hidden sm:inline" />
            Your Next <Typewriter words={['Coffee Shop', 'Gym', 'Restaurant', 'Salon', 'Pharmacy', 'Retail Venture']} />
          </h1>
          
          <p className="text-lg sm:text-xl text-slate-600 mt-8 max-w-2xl mx-auto leading-relaxed animate-slide-up-fade [animation-delay:200ms]">
            Market Gap Finder combines geospatial indexing, demographic insights, and competitor density tracking with generative AI to spot high-yield opportunities before your competition.
          </p>

          <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up-fade [animation-delay:400ms]">
            <Link
              to={isAuthenticated ? "/dashboard" : "/register"}
              className="w-full sm:w-auto px-8 py-4.5 text-base font-black text-black bg-[#FFBA00] hover:bg-[#FF9F00] rounded-2xl transition-all shadow-xl shadow-yellow-500/20 flex items-center justify-center gap-2 cursor-pointer border border-yellow-400 active:scale-98"
            >
              Analyze Your Area Now <ArrowRight className="w-5 h-5 text-black" />
            </Link>
            <a
              href="#features"
              className="w-full sm:w-auto px-8 py-4.5 text-base font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-2xl transition-all border border-slate-200 shadow-sm text-center cursor-pointer"
            >
              Explore Features
            </a>
          </div>
        </div>
      </section>

      {/* Product Preview Mockup */}
      <section className="px-6 py-6 max-w-5xl mx-auto relative">
        <div className="bg-white p-4 rounded-[2.2rem] border border-slate-200 shadow-2xl relative z-10 overflow-hidden animate-fade-in [animation-delay:600ms]">
          <div className="bg-zinc-50 rounded-3xl overflow-hidden aspect-[16/10] border border-slate-100 relative flex items-center justify-center">
            {/* Mock Dashboard Design inside Landing Page */}
            <div className="absolute inset-0 p-6 flex flex-col gap-6 select-none opacity-90">
              <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-400"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                  <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                </div>
                <div className="px-4 py-1.5 rounded-lg bg-white text-[10px] text-slate-500 border border-slate-200">
                  app.marketgapfinder.com/dashboard/search
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4 flex-1">
                <div className="col-span-1 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="text-[10px] text-slate-400 font-extrabold uppercase">Opportunity Score</div>
                    <div className="text-4xl font-extrabold text-emerald-600 mt-2">87.5%</div>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 w-[87%]"></div>
                  </div>
                </div>
                <div className="col-span-2 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-sm">
                  <div className="text-[10px] text-slate-400 font-extrabold uppercase">Competitor Proximity Index</div>
                  <div className="flex items-center justify-between text-xs mt-3 border-b border-slate-100 pb-2">
                    <span className="text-slate-600 font-medium">Coffee Roast & Co.</span>
                    <span className="font-extrabold text-rose-500">0.4 km away</span>
                  </div>
                  <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                    <span className="text-slate-600 font-medium">The Daily Grind</span>
                    <span className="font-extrabold text-amber-500">1.2 km away</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Bean Counter</span>
                    <span className="font-extrabold text-emerald-600">2.8 km away</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="relative z-10 px-8 py-7 bg-white rounded-[2rem] border border-slate-200 text-center max-w-sm shadow-xl">
              <h4 className="text-xl font-black text-slate-900 mb-2">Interactive Dashboard</h4>
              <p className="text-sm text-slate-500 leading-relaxed mb-5">
                Explore our fully interactive analysis dashboard, radar chart visualization, and leaf maps inside the app.
              </p>
              <Link to="/register" className="inline-flex items-center gap-1.5 px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white rounded-xl shadow-lg shadow-emerald-600/20 transition-all cursor-pointer">
                Enter App <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 max-w-7xl mx-auto px-6 relative">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4.5xl font-black tracking-tight text-slate-900">
            Enterprise-Grade Market Intelligence
          </h2>
          <p className="text-slate-500 mt-3.5 text-base max-w-lg mx-auto">
            Everything you need to perform high-fidelity physical location planning in seconds.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Feature 1 */}
          <div className="bg-white p-8 rounded-[2rem] border border-slate-200 hover:border-emerald-500/30 hover:shadow-xl transition-all duration-300 group text-left">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-6 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
              <Map className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-3 text-slate-900">Geospatial Radius Queries</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Visualize competitor clustering, identify gaps, and inspect recommended growth zones using our responsive maps.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-white p-8 rounded-[2rem] border border-slate-200 hover:border-emerald-500/30 hover:shadow-xl transition-all duration-300 group text-left">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-6 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-3 text-slate-900">Demographic Profiling</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Understand buying power with comprehensive charts tracking population, median age, income, and local employment rates.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-white p-8 rounded-[2rem] border border-slate-200 hover:border-emerald-500/30 hover:shadow-xl transition-all duration-300 group text-left">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-6 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
              <Bot className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-3 text-slate-900">Generative AI Advisor</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Talk directly with a chatbot grounded in real calculations to ask for differentiators and assess regional risks.
            </p>
          </div>

        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="py-20 max-w-4xl mx-auto px-6 border-t border-slate-200">
        <h2 className="text-3xl font-black text-center mb-12 text-slate-900">
          Frequently Asked Questions
        </h2>

        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm transition-all duration-200"
            >
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none"
              >
                <span className="font-extrabold text-slate-800">{faq.q}</span>
                <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              
              {openFaq === idx && (
                <div className="px-6 pb-6 text-sm text-slate-500 leading-relaxed border-t border-slate-100 pt-4 bg-slate-50">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-12 px-6 bg-slate-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-emerald-600 to-emerald-500 flex items-center justify-center">
              <span className="text-[10px] font-bold text-white tracking-wider">M</span>
            </div>
            <span className="font-extrabold text-slate-600">Market Gap Finder</span>
          </div>

          <div className="flex items-center gap-6 font-semibold">
            <span className="hover:text-slate-900 transition-colors cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-900 transition-colors cursor-pointer">Privacy Policy</span>
          </div>

          <p>© 2026 Market Gap Finder Inc. All rights reserved.</p>
        </div>
      </footer>

    </div>
  );
};
