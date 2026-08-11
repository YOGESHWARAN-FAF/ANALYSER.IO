import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { 
  User, 
  Mail, 
  Calendar, 
  Activity, 
  FileSpreadsheet, 
  Check, 
  Edit3,
  Bot
} from 'lucide-react';

export const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [name, setName] = useState(user?.name || '');
  const [avatarSeed, setAvatarSeed] = useState(user?.id || 'seed');
  const [stats, setStats] = useState<any>({ search_count: 0, saved_reports_count: 0 });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const loadProfileStats = async () => {
      try {
        const data = await userService.getProfile();
        setStats({
          search_count: data.search_count,
          saved_reports_count: data.saved_reports_count
        });
      } catch (err) {
        console.error("Failed to load profile details:", err);
      }
    };
    loadProfileStats();
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setSuccess(false);
    
    // Generate new Dicebear avatar URL based on custom seed
    const newAvatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(avatarSeed)}`;

    try {
      await userService.updateProfile({
        name: name,
        avatar_url: newAvatar
      });
      updateUser(name, newAvatar);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRandomizeAvatar = () => {
    const randomStr = Math.random().toString(36).substring(7);
    setAvatarSeed(randomStr);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">User Profile</h1>
        <p className={`text-sm mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          View your search aggregates, profile settings, and details.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Card: Stats & Summary */}
        <div className={`p-6 rounded-2xl border text-center flex flex-col items-center justify-center ${
          isDark ? 'glass-panel border-white/5 bg-slate-900/20' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <img
            src={`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(avatarSeed)}`}
            alt={user?.name}
            className="w-24 h-24 rounded-2xl border-2 border-indigo-500/20 object-cover mb-4"
          />
          <h2 className="text-xl font-bold text-slate-200">{user?.name}</h2>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {user?.email}</p>
          
          <button
            onClick={handleRandomizeAvatar}
            className="mt-3 px-3 py-1.5 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 font-semibold rounded-xl text-[10px] uppercase tracking-wider transition-all"
          >
            Randomize Avatar
          </button>

          <div className="w-full grid grid-cols-2 gap-4 mt-8 border-t border-white/5 pt-6">
            <div className="p-3 rounded-xl bg-slate-950/40 border border-white/5">
              <Activity className="w-4 h-4 text-indigo-400 mx-auto" />
              <span className="text-[10px] text-slate-500 font-semibold block mt-1.5 uppercase">Searches</span>
              <div className="text-lg font-bold mt-0.5 text-slate-200">{stats.search_count}</div>
            </div>
            
            <div className="p-3 rounded-xl bg-slate-950/40 border border-white/5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400 mx-auto" />
              <span className="text-[10px] text-slate-500 font-semibold block mt-1.5 uppercase">Saved Reports</span>
              <div className="text-lg font-bold mt-0.5 text-slate-200">{stats.saved_reports_count}</div>
            </div>
          </div>
        </div>

        {/* Right Panel: Edit profile details */}
        <div className={`lg:col-span-2 p-6 rounded-2xl border ${
          isDark ? 'glass-panel border-white/5' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <h3 className="font-bold text-base mb-6">Profile Settings</h3>

          <form onSubmit={handleUpdate} className="space-y-4">
            
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Email (Read Only)</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-600" />
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm text-slate-500 focus:outline-none ${
                    isDark ? 'bg-slate-950/20 border-white/5' : 'bg-slate-100 border-slate-200'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Display Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm text-slate-200 focus:outline-none transition-all ${
                    isDark ? 'bg-slate-950/40 border-white/5 focus:border-indigo-500/50' : 'bg-slate-50 border-slate-200 focus:border-indigo-600'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Avatar Custom Seed</label>
              <div className="relative">
                <Edit3 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="text"
                  value={avatarSeed}
                  onChange={(e) => setAvatarSeed(e.target.value)}
                  placeholder="avatar-seed-custom"
                  className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm text-slate-200 focus:outline-none transition-all ${
                    isDark ? 'bg-slate-950/40 border-white/5 focus:border-indigo-500/50' : 'bg-slate-50 border-slate-200 focus:border-indigo-600'
                  }`}
                />
              </div>
            </div>

            <div className="pt-4 flex items-center gap-4">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
              >
                {loading ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
              
              {success && (
                <div className="text-xs text-emerald-400 font-bold flex items-center gap-1 animate-fade-in">
                  <Check className="w-4 h-4" />
                  Profile updated successfully!
                </div>
              )}
            </div>

          </form>
        </div>

      </div>

    </div>
  );
};
