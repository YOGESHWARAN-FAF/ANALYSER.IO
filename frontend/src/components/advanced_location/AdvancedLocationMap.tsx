import React, { useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Route as RouteIcon, Building2, Store } from 'lucide-react';

const createCustomIcon = (color: string, label: string = '', iconType: string = 'pin') => {
  const iconHtml = `
    <div style="
      background-color: ${color};
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #020617;
      font-weight: 900;
      font-size: 12px;
    ">
      ${label || (iconType === 'crown' ? '👑' : iconType === 'shop' ? '🏬' : '📍')}
    </div>
  `;
  return L.divIcon({
    html: iconHtml,
    className: 'custom-leaflet-marker',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
};

const centerIcon = createCustomIcon('#FFBA00', '🎯');
const competitorIcon = createCustomIcon('#ef4444', '⚔️');
const bestLocationIcon = createCustomIcon('#FFBA00', '👑', 'crown');
const recommendedIcon = createCustomIcon('#10b981', '🏬', 'shop');
const considerIcon = createCustomIcon('#f59e0b', '🏬', 'shop');
const rejectedIcon = createCustomIcon('#94a3b8', '✖', 'shop');

interface AdvancedLocationMapProps {
  marketCenter: [number, number];
  radiusKm: number;
  competitors: any[];
  properties: any[];
  selectedProperty: any | null;
  onSelectProperty: (property: any) => void;
}

function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  React.useEffect(() => {
    if (center && typeof center[0] === 'number' && typeof center[1] === 'number' && !isNaN(center[0]) && !isNaN(center[1])) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

export const AdvancedLocationMap: React.FC<AdvancedLocationMapProps> = ({
  marketCenter,
  radiusKm,
  competitors = [],
  properties = [],
  selectedProperty,
  onSelectProperty,
}) => {
  const [showCompetitors, setShowCompetitors] = useState(true);
  const [showProperties, setShowProperties] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);

  const safeCenter: [number, number] = useMemo(() => {
    const lat = marketCenter && typeof marketCenter[0] === 'number' && !isNaN(marketCenter[0]) ? marketCenter[0] : 11.6643;
    const lon = marketCenter && typeof marketCenter[1] === 'number' && !isNaN(marketCenter[1]) ? marketCenter[1] : 78.1460;
    return [lat, lon];
  }, [marketCenter]);

  const activeRoutes = React.useMemo(() => {
    if (!selectedProperty || !selectedProperty.competitor_distances) return [];
    return selectedProperty.competitor_distances.map((cd: any, idx: number) => ({
      name: cd.competitor_name,
      distance: cd.road_distance,
      time: cd.travel_time,
      geometry: cd.route_geometry || [],
      color: idx % 2 === 0 ? '#d97706' : '#4f46e5',
    }));
  }, [selectedProperty]);

  const selectedPos: [number, number] | null = React.useMemo(() => {
    if (!selectedProperty) return null;
    const lat = selectedProperty.latitude ?? selectedProperty.lat;
    const lon = selectedProperty.longitude ?? selectedProperty.lng;
    if (typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon)) {
      return [lat, lon];
    }
    return null;
  }, [selectedProperty]);

  return (
    <div className="relative w-full h-[500px] rounded-3xl overflow-hidden border-2 border-slate-200 shadow-md">
      {/* Map Control Toolbar Overlay - White BG & Yellow Buttons */}
      <div className="absolute top-4 right-4 z-[1000] bg-white border-2 border-slate-200 backdrop-blur-md rounded-2xl p-2 shadow-md text-xs flex flex-wrap gap-2 text-slate-950">
        <button
          onClick={() => setShowProperties(!showProperties)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition font-black cursor-pointer ${
            showProperties ? 'bg-[#FFBA00] text-slate-950 border border-amber-400 shadow-sm' : 'bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Store className="w-3.5 h-3.5 text-slate-950" /> Rentals ({properties.length})
        </button>

        <button
          onClick={() => setShowCompetitors(!showCompetitors)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition font-black cursor-pointer ${
            showCompetitors ? 'bg-rose-100 text-rose-900 border border-rose-300 shadow-sm' : 'bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Building2 className="w-3.5 h-3.5 text-rose-700" /> Competitors ({competitors.length})
        </button>

        <button
          onClick={() => setShowRoutes(!showRoutes)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition font-black cursor-pointer ${
            showRoutes ? 'bg-[#FFBA00] text-slate-950 border border-amber-400 shadow-sm' : 'bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <RouteIcon className="w-3.5 h-3.5 text-slate-950" /> OSRM Routes ({activeRoutes.length})
        </button>
      </div>

      <MapContainer
        center={safeCenter}
        zoom={13}
        scrollWheelZoom={true}
        style={{ width: '100%', height: '100%', backgroundColor: '#f8fafc' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        <MapRecenter center={selectedPos || safeCenter} />

        {/* Search Radius Circle */}
        <Circle
          center={safeCenter}
          radius={(radiusKm || 2) * 1000}
          pathOptions={{ color: '#d97706', fillColor: '#FFBA00', fillOpacity: 0.1, dashArray: '6, 6' }}
        />

        {/* Market Center Marker */}
        <Marker position={safeCenter} icon={centerIcon}>
          <Popup>
            <div className="p-1 text-slate-950 text-xs font-semibold">
              <strong className="text-slate-950 font-black block text-sm">Target Market Center</strong>
              <p className="text-slate-700">Radius: {radiusKm} km</p>
            </div>
          </Popup>
        </Marker>

        {/* Competitor Markers */}
        {showCompetitors &&
          competitors.map((c: any, idx: number) => {
            const cLat = c.latitude ?? c.lat;
            const cLon = c.longitude ?? c.lng;
            if (typeof cLat !== 'number' || typeof cLon !== 'number' || isNaN(cLat) || isNaN(cLon)) return null;

            return (
              <Marker key={`comp-${idx}`} position={[cLat, cLon]} icon={competitorIcon}>
                <Popup>
                  <div className="p-1 text-slate-950 text-xs font-semibold">
                    <strong className="text-rose-700 font-black block text-sm">⚔️ Competitor: {c.name}</strong>
                    <p className="text-slate-700 mt-1">{c.address || 'Address not listed'}</p>
                    <p className="text-amber-700 font-bold mt-1">Rating: ⭐ {c.rating || 'N/A'} ({c.user_ratings_total || c.reviews || 0} reviews)</p>
                  </div>
                </Popup>
              </Marker>
            );
          })}

        {/* Rental Property Markers */}
        {showProperties &&
          properties.map((p: any) => {
            const pLat = p.latitude ?? p.lat;
            const pLon = p.longitude ?? p.lng;
            if (typeof pLat !== 'number' || typeof pLon !== 'number' || isNaN(pLat) || isNaN(pLon)) return null;

            const isBest = p.score_breakdown?.recommendation_tier === 'Best Location';
            const isHighlyRec = p.score_breakdown?.recommendation_tier === 'Highly Recommended';
            const isConsider = p.score_breakdown?.recommendation_tier === 'Consider';
            const isRejected = p.score_breakdown?.recommendation_tier === 'Rejected';

            const icon = isBest
              ? bestLocationIcon
              : isHighlyRec
              ? recommendedIcon
              : isConsider
              ? considerIcon
              : isRejected
              ? rejectedIcon
              : recommendedIcon;

            return (
              <Marker
                key={`prop-${p.id}`}
                position={[pLat, pLon]}
                icon={icon}
                eventHandlers={{
                  click: () => onSelectProperty(p),
                }}
              >
                <Popup>
                  <div className="p-2 text-slate-950 text-xs max-w-[220px] font-semibold">
                    {isBest && (
                      <span className="inline-block bg-[#FFBA00] text-slate-950 font-black px-2 py-0.5 rounded text-[10px] mb-1 border border-amber-400">
                        🏆 #1 BEST LOCATION
                      </span>
                    )}
                    <h4 className="font-black text-slate-950 text-sm leading-tight">{p.name}</h4>
                    <p className="text-slate-700 mt-1 leading-snug">{p.address}</p>
                    <div className="mt-2 pt-2 border-t border-slate-200 flex justify-between items-center">
                      <span className="font-black text-emerald-700">
                        {p.monthly_rent ? `₹${p.monthly_rent.toLocaleString()}/mo` : 'Rent not disclosed'}
                      </span>
                      <span className="font-black bg-[#FFBA00] text-slate-950 px-2 py-0.5 rounded border border-amber-400">
                        Score: {p.score_breakdown?.final_location_score}/100
                      </span>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

        {/* OSRM Route Polylines */}
        {showRoutes &&
          activeRoutes.map((route: any, idx: number) => {
            if (!route.geometry || !Array.isArray(route.geometry) || route.geometry.length < 2) return null;

            const validCoords = route.geometry.filter((coord: any) =>
              Array.isArray(coord) && coord.length >= 2 && typeof coord[0] === 'number' && typeof coord[1] === 'number' && !isNaN(coord[0]) && !isNaN(coord[1])
            );

            if (validCoords.length < 2) return null;

            return (
              <Polyline
                key={`route-${idx}`}
                positions={validCoords}
                pathOptions={{ color: route.color, weight: 4, opacity: 0.8 }}
              >
                <Popup>
                  <div className="p-1 text-slate-950 text-xs font-semibold">
                    <strong className="text-slate-950 font-black block">OSRM Road Route to {route.name}</strong>
                    <p className="text-indigo-700 font-bold">Road Distance: {route.distance} km</p>
                    <p className="text-slate-700">Est. Travel Time: {route.time} mins</p>
                  </div>
                </Popup>
              </Polyline>
            );
          })}
      </MapContainer>
    </div>
  );
};
