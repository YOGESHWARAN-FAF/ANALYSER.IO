import React from 'react';
import { createPortal } from 'react-dom';
import { X, Building, Phone, Globe } from 'lucide-react';
import { LocationScoreBreakdown } from './LocationScoreBreakdown';

interface RentalPropertyDetailsModalProps {
  property: any | null;
  onClose: () => void;
}

export const RentalPropertyDetailsModal: React.FC<RentalPropertyDetailsModalProps> = ({
  property,
  onClose,
}) => {
  if (!property) return null;

  const score = property.score_breakdown?.final_location_score || 0;
  const rentDisplay = property.monthly_rent ? `₹${property.monthly_rent.toLocaleString()}` : 'Rent not disclosed';
  const depositDisplay = property.deposit ? `₹${property.deposit.toLocaleString()}` : 'Not available';
  const areaDisplay = property.area_sqft ? `${property.area_sqft.toLocaleString()} sq.ft` : 'Not available';

  return createPortal(
    <div className="fixed inset-0 z-[9999] w-screen h-screen bg-slate-950/70 backdrop-blur-md flex flex-col justify-between overflow-hidden p-0 text-slate-950">
      <div className="relative w-full h-full bg-white flex flex-col overflow-hidden text-left shadow-2xl">
        {/* Modal Header - Pure White BG, Yellow Badges & Black Text */}
        <div className="flex items-center justify-between px-6 py-4 bg-white text-slate-950 border-b-2 border-slate-200 shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#FFBA00] text-slate-950 rounded-2xl font-black shadow-sm border border-amber-400">
              <Building className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[10px] uppercase font-black tracking-widest bg-[#FFBA00] text-slate-950 px-2.5 py-0.5 rounded border border-amber-400">
                  FULL SCREEN PROPERTY SPECIFICATIONS
                </span>
                <span className="text-xs text-amber-700 font-extrabold uppercase">Real-Time Commercial Intelligence</span>
              </div>
              <h3 className="text-xl md:text-2xl font-black text-slate-950">{property.name}</h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#FFBA00] hover:bg-[#e6a800] text-slate-950 font-black rounded-xl text-xs transition cursor-pointer shadow-md border border-amber-400 active:scale-95 shrink-0"
          >
            <X className="w-5 h-5 text-slate-950" /> Close Full Screen
          </button>
        </div>

        {/* Modal Body - White Background */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-white">
          {/* Top Overview Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
            <div>
              <span className="text-[10px] text-slate-600 uppercase block font-extrabold">Location Score</span>
              <span className="text-2xl font-black text-slate-950">{score} <span className="text-xs text-slate-500">/ 100</span></span>
            </div>
            <div>
              <span className="text-[10px] text-slate-600 uppercase block font-extrabold">Monthly Rent</span>
              <span className="text-xl font-black text-emerald-700">{rentDisplay}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-600 uppercase block font-extrabold">Usable Area</span>
              <span className="text-lg font-black text-slate-900">{areaDisplay}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-600 uppercase block font-extrabold">Nearest Competitor (Road)</span>
              <span className="text-lg font-black text-indigo-700">{property.road_nearest_competitor || 'N/A'} km</span>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic & Financial Information */}
            <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
              <h4 className="text-xs font-black text-slate-950 uppercase tracking-wider border-b border-slate-200 pb-2">
                Property Specifications & Financials
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-600 block font-extrabold">Property Type</span>
                  <span className="font-black text-slate-950">{property.property_type || 'Commercial Shop'}</span>
                </div>
                <div>
                  <span className="text-slate-600 block font-extrabold">Security Deposit</span>
                  <span className="font-black text-slate-950">{depositDisplay}</span>
                </div>
                <div>
                  <span className="text-slate-600 block font-extrabold">Availability Status</span>
                  <span className="font-black text-emerald-700">{property.availability || 'Available'}</span>
                </div>
                <div>
                  <span className="text-slate-600 block font-extrabold">Data Source</span>
                  <span className="font-bold text-slate-800">{property.source || 'Public Commercial Listing'}</span>
                </div>
                <div>
                  <span className="text-slate-600 block font-extrabold">Reputation / Rating</span>
                  <span className="font-black text-amber-700">⭐ {property.rating || '4.5'} ({property.reviews_count || 10} reviews)</span>
                </div>
                <div>
                  <span className="text-slate-600 block font-extrabold">Distance from Market Center</span>
                  <span className="font-black text-slate-950">{property.distance_from_center || '0.8'} km</span>
                </div>
              </div>

              {/* Contact & Booking Information */}
              <div className="pt-3 border-t border-slate-200 space-y-3 text-xs">
                <span className="text-[10px] uppercase font-black text-slate-600 block">Listing Contact & Direct Booking</span>
                <div className="flex items-center gap-2 text-slate-950 font-bold">
                  <Phone className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{property.phone || 'Not available'}</span>
                </div>

                <a
                  href={property.website && property.website !== 'Not Available' ? property.website : (property.listing_url || `https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 bg-[#FFBA00] hover:bg-[#e6a800] text-slate-950 font-black px-4 py-3 rounded-xl text-xs shadow-md border border-amber-400 transition active:scale-95 cursor-pointer w-full text-center"
                >
                  <Globe className="w-4 h-4 text-slate-950" /> Book / Visit Property Listing Website
                </a>
              </div>
            </div>

            {/* Score Factors Breakdown */}
            <div className="bg-slate-50 p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
              <h4 className="text-xs font-black text-slate-950 uppercase tracking-wider border-b border-slate-200 pb-2 mb-4">
                7-Factor Location Score Breakdown
              </h4>
              <LocationScoreBreakdown breakdown={property.score_breakdown} />
            </div>
          </div>

          {/* OSRM Competitor Separation Distance Matrix Table */}
          <div className="bg-slate-50 p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
            <h4 className="text-xs font-black text-slate-950 uppercase tracking-wider mb-3">
              OSRM Road-Network Competitor Distance Matrix
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b-2 border-slate-200 bg-slate-100 text-slate-950 font-black uppercase">
                    <th className="py-2.5 px-3">Competitor Name</th>
                    <th className="py-2.5 px-3 text-right">Straight Distance</th>
                    <th className="py-2.5 px-3 text-right">OSRM Road Distance</th>
                    <th className="py-2.5 px-3 text-right">Est. Travel Time</th>
                    <th className="py-2.5 px-3 text-center">Separation Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800 font-semibold">
                  {(property.competitor_distances || []).map((cd: any, idx: number) => (
                    <tr key={idx} className="hover:bg-amber-50/50">
                      <td className="py-2.5 px-3 font-black text-slate-950">{cd.competitor_name}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-600">{cd.straight_distance} km</td>
                      <td className="py-2.5 px-3 text-right font-mono font-black text-indigo-700">{cd.road_distance} km</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-950">{cd.travel_time} mins</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`px-2.5 py-0.5 rounded text-[10px] font-black ${
                          cd.risk_level === 'Very Low' || cd.risk_level === 'Low'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-amber-100 text-amber-900 border border-amber-300'
                        }`}>
                          {cd.risk_level} Risk
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Footer - Pure White BG, Yellow & Light Buttons */}
        <div className="px-6 py-4 bg-white border-t-2 border-slate-200 shrink-0 flex items-center justify-between gap-4 shadow-sm">
          <a
            href={property.website && property.website !== 'Not Available' ? property.website : (property.listing_url || `https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 bg-[#FFBA00] hover:bg-[#e6a800] text-slate-950 font-black px-6 py-3 rounded-xl text-xs shadow-md border border-amber-400 transition active:scale-95 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-slate-950" /> Book / Visit Property Listing Website
          </a>

          <button
            onClick={onClose}
            className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-950 font-black rounded-xl text-xs transition cursor-pointer active:scale-95 border border-slate-300"
          >
            Close Full Screen View
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
