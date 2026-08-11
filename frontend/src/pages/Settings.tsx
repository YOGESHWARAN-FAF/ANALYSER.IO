import React, { useEffect, useState } from 'react';
import { userService } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { 
  Settings, 
  Globe, 
  Map, 
  Bell, 
  Check, 
  Palette,
  CheckCircle2
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';

  const [language, setLanguage] = useState('en');
  const [distanceUnit, setDistanceUnit] = useState('km');
  const [notifications, setNotifications] = useState(true);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await userService.getSettings();
        setLanguage(data.language);
        setDistanceUnit(data.distance_unit);
        setNotifications(data.notifications_enabled);
        if (data.theme === 'light' || data.theme === 'dark') {
          setTheme(data.theme);
        }
      } catch (err) {
        console.error("Failed to fetch settings:", err);
      }
    };
    loadSettings();
  }, [setTheme]);

  const handleSave = async () => {
    setLoading(true);
    setSuccess(false);
    try {
      await userService.updateSettings({
        theme: theme,
        language: language,
        distance_unit: distanceUnit,
        notifications_enabled: notifications
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Settings</h1>
        <p className={`text-sm mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Configure theme properties, local language, geospatial distances, and alerting options.
        </p>
      </div>

      <div className={`max-w-3xl p-6 rounded-2xl border ${
        isDark ? 'glass-panel border-white/5 bg-slate-900/20' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <h3 className="font-bold text-base mb-6 flex items-center gap-1.5"><Settings className="w-5 h-5 text-indigo-400" /> Preferences</h3>

        <div className="space-y-6">
          
          {/* Language Selection */}
          <div className="flex items-center justify-between py-3 border-b border-white/5">
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-indigo-400" />
              <div>
                <h4 className="text-sm font-semibold text-slate-200">System Language</h4>
                <p className="text-xs text-slate-500">Configure visual dictionary dialects</p>
              </div>
            </div>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl border focus:outline-none transition-all cursor-pointer ${
                isDark ? 'bg-slate-950/40 border-white/5 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="en">English (US)</option>
              <option value="es">Español (ES)</option>
              <option value="de">Deutsch (DE)</option>
              <option value="fr">Français (FR)</option>
            </select>
          </div>

          {/* Distance Unit */}
          <div className="flex items-center justify-between py-3 border-b border-white/5">
            <div className="flex items-center gap-3">
              <Map className="w-5 h-5 text-indigo-400" />
              <div>
                <h4 className="text-sm font-semibold text-slate-200">Measurement Metric</h4>
                <p className="text-xs text-slate-500">Distance radius calculation metric</p>
              </div>
            </div>

            <select
              value={distanceUnit}
              onChange={(e) => setDistanceUnit(e.target.value)}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl border focus:outline-none transition-all cursor-pointer ${
                isDark ? 'bg-slate-950/40 border-white/5 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="km">Kilometers (Metric)</option>
              <option value="mi">Miles (Imperial)</option>
            </select>
          </div>

          {/* Notifications switch */}
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-indigo-400" />
              <div>
                <h4 className="text-sm font-semibold text-slate-200">Push Notifications</h4>
                <p className="text-xs text-slate-500">Subscribe to automated gap alerts</p>
              </div>
            </div>

            <button
              onClick={() => setNotifications(!notifications)}
              className={`w-12 h-6.5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none cursor-pointer ${
                notifications ? 'bg-indigo-600' : isDark ? 'bg-slate-900' : 'bg-slate-300'
              }`}
            >
              <div className={`w-5.5 h-5.5 bg-white rounded-full shadow-md transform duration-200 ${
                notifications ? 'translate-x-5.5' : 'translate-x-0'
              }`}></div>
            </button>
          </div>

        </div>

        <div className="mt-8 pt-6 border-t border-white/5 flex items-center gap-4">
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/10 cursor-pointer"
          >
            {loading ? 'Saving...' : 'Save Settings'}
          </button>
          
          {success && (
            <div className="text-xs text-emerald-400 font-bold flex items-center gap-1.5 animate-fade-in">
              <CheckCircle2 className="w-4.5 h-4.5" />
              Settings updated successfully!
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
export default SettingsPage;
