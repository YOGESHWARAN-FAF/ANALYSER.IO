import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const AuthLayout: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="relative w-16 h-16">
          <div className="absolute top-0 left-0 w-full h-full border-4 border-yellow-500/10 rounded-full"></div>
          <div className="absolute top-0 left-0 w-full h-full border-4 border-[#FFBA00] border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-grid-effect-light text-slate-900 flex items-center justify-center px-4 py-12">
      {/* Decorative gradients */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-yellow-500/5 rounded-full blur-3xl"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-3xl"></div>

      <div className="relative z-10 w-full max-w-lg">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/20 mb-4 animate-drop-bounce">
            <span className="text-2xl font-black text-white tracking-wider">M</span>
          </div>
          <div className="flex flex-col items-center animate-slide-up-fade">
            <h2 className="text-3xl font-black tracking-tight bg-gradient-to-r from-slate-900 via-slate-700 to-slate-500 bg-clip-text text-transparent">
              Market Gap Finder
            </h2>
            <p className="text-sm text-slate-500 mt-1.5 font-medium">Geo-Spatial Intelligence Platform</p>
          </div>
        </div>
        
        <div className="bg-white border border-slate-200/80 rounded-[2.2rem] shadow-2xl p-10 animate-fade-in relative z-20">
          <Outlet />
        </div>
      </div>
    </div>
  );
};
