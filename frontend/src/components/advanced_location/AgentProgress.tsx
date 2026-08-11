import React from 'react';
import { CheckCircle2, Circle, Loader2, Bot, Sparkles } from 'lucide-react';

interface AgentProgressProps {
  currentStepIndex: number;
  steps: string[];
}

export const AgentProgress: React.FC<AgentProgressProps> = ({ currentStepIndex, steps }) => {
  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-md my-8 text-left">
      <div className="flex items-center gap-3 mb-5 border-b border-slate-200 pb-4">
        <div className="p-2.5 rounded-2xl bg-[#FFBA00] text-slate-950 border border-amber-400 shadow-sm">
          <Bot className="w-6 h-6 text-slate-950 animate-bounce" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-black text-slate-950">AI Location Finder Agent Running</h3>
            <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FFBA00] text-slate-950 border border-amber-400 shadow-sm">
              <Sparkles className="w-3 h-3 text-slate-950 animate-spin" /> Autonomous Geospatial Pipeline
            </span>
          </div>
          <p className="text-xs text-slate-700 font-semibold mt-0.5">Evaluating commercial rental properties, road network OSRM routes, competitor separation & Groq AI verdict</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {steps.map((label, idx) => {
          const isDone = idx < currentStepIndex;
          const isCurrent = idx === currentStepIndex;

          return (
            <div
              key={idx}
              className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-all duration-300 ${
                isDone
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                  : isCurrent
                  ? 'bg-amber-50 border-2 border-amber-400 text-slate-950 font-black shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-400 font-medium'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-amber-600 animate-spin shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-slate-300 shrink-0" />
              )}
              <span className="text-xs truncate">
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
