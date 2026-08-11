import React from 'react';
import { Sparkles, CheckCircle2, AlertTriangle, Lightbulb } from 'lucide-react';

interface AIVerdictCardProps {
  verdict: any;
}

export const AIVerdictCard: React.FC<AIVerdictCardProps> = ({ verdict }) => {
  if (!verdict || !verdict.recommendation_verdict) return null;

  const advantages = verdict.major_advantages || [];
  const risks = verdict.major_risks || [];

  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 md:p-8 my-8 text-slate-950 shadow-md space-y-6 text-left">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#FFBA00] text-slate-950 rounded-2xl shadow-sm border border-amber-400">
            <Sparkles className="w-6 h-6 text-slate-950 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 block">GROQ LLaMA AI STRATEGIC AGENT</span>
            <h3 className="text-xl md:text-2xl font-black text-slate-950">AI Investment Location Verdict</h3>
          </div>
        </div>

        <span className="px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-sm">
          {verdict.recommendation_verdict}
        </span>
      </div>

      {/* Main Rationale Paragraph */}
      <p className="text-xs md:text-sm text-slate-800 leading-relaxed font-semibold bg-amber-50/60 p-4 rounded-2xl border border-amber-200">
        {verdict.reason}
      </p>

      {/* Advantages vs Risks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Major Advantages */}
        <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-5 space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" /> Major Location Advantages
          </h4>
          <ul className="space-y-2 text-xs text-slate-800 font-semibold">
            {advantages.map((adv: string, idx: number) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-emerald-700 font-black">•</span>
                <span>{adv}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Major Risks */}
        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700" /> Key Considerations & Risks
          </h4>
          <ul className="space-y-2 text-xs text-slate-800 font-semibold">
            {risks.map((risk: string, idx: number) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-amber-700 font-black">•</span>
                <span>{risk}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Suggested Positioning Strategy */}
      {verdict.suggested_strategy && (
        <div className="bg-amber-100/50 border border-amber-300 rounded-2xl p-5 space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-950 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-600" /> Recommended Launch & Positioning Strategy
          </h4>
          <p className="text-xs text-slate-900 font-semibold leading-relaxed">
            {verdict.suggested_strategy}
          </p>
        </div>
      )}
    </div>
  );
};
