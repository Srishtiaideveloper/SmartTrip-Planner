import { useState, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Route, Clock, MapPin, CheckCircle2 } from 'lucide-react';

function createNumberedIcon(num, verified) {
  const bg = verified ? '#10B981' : '#0EA5E9';
  return L.divIcon({
    className: 'itinerary-stop-marker',
    html: `<div style="
      background:${bg};color:white;font-weight:700;font-size:11px;
      width:24px;height:24px;border-radius:50%;
      border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.35);
      display:flex;align-items:center;justify-content:center;
    ">${num}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length === 1) {
      map.setView(positions[0], 13);
    } else if (positions.length > 1) {
      map.fitBounds(positions, { padding: [30, 30], maxZoom: 14 });
    }
  }, [positions, map]);
  return null;
}

export default function ItineraryRouteMap({ itinerary, isDark }) {
  const days = itinerary?.daily_plan || [];
  const [selectedDay, setSelectedDay] = useState(0);

  const stops = useMemo(() => {
    const day = days[selectedDay];
    if (!day || !Array.isArray(day.route_stops)) return [];
    return day.route_stops.filter((s) => typeof s.lat === 'number' && typeof s.lon === 'number');
  }, [days, selectedDay]);

  if (!days.length || !stops.length) return null;

  const polylinePositions = stops.map((s) => [s.lat, s.lon]);
  const center = polylinePositions[0] || [itinerary.latitude || 20.5937, itinerary.longitude || 78.9629];
  const dayTotalKm = days[selectedDay]?.total_route_km || 0;

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className={`text-sm font-bold flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <Route className="w-4 h-4 text-emerald-400" />
            Clustered Day Route & Stop Travel Time
          </h4>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {dayTotalKm > 0 ? `Day ${selectedDay + 1} local loop: ${dayTotalKm} km` : `Day ${selectedDay + 1} stops`}
            {itinerary.verified_places_count > 0 && ` • Grounded in ${itinerary.verified_places_count} OpenStreetMap places`}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {days.map((d, idx) => (
            <button
              key={d.day || idx}
              type="button"
              onClick={() => setSelectedDay(idx)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                selectedDay === idx
                  ? 'bg-emerald-500 text-white'
                  : isDark
                    ? 'bg-white/5 text-slate-400 hover:bg-white/10'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Day {d.day || idx + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="h-60 rounded-xl overflow-hidden border border-white/10">
        <MapContainer center={center} zoom={13} className="h-full w-full" scrollWheelZoom={false}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBounds positions={polylinePositions} />
          {polylinePositions.length > 1 && (
            <Polyline
              positions={polylinePositions}
              pathOptions={{ color: '#10B981', weight: 4, opacity: 0.85, dashArray: '8 6' }}
            />
          )}
          {stops.map((stop, idx) => (
            <Marker
              key={`${stop.name}-${idx}`}
              position={[stop.lat, stop.lon]}
              icon={createNumberedIcon(stop.order || idx + 1, stop.verified_osm)}
            >
              <Popup>
                <div className="text-xs font-medium text-slate-900">
                  <p className="font-bold">{stop.order || idx + 1}. {stop.name}</p>
                  {stop.time && <p>{stop.time}</p>}
                  {stop.distance_from_prev_km > 0 && (
                    <p className="text-emerald-700">+{stop.distance_from_prev_km} km (~{stop.travel_time_min} min)</p>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Stop-to-stop breakdown */}
      <div className="grid sm:grid-cols-2 gap-2">
        {stops.map((stop, idx) => (
          <div
            key={`${stop.name}-list-${idx}`}
            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs ${
              isDark ? 'bg-white/[0.03] text-slate-300' : 'bg-slate-50 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center flex-shrink-0 text-[11px]">
                {stop.order || idx + 1}
              </span>
              <span className="truncate font-medium">{stop.name}</span>
              {stop.verified_osm && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" title="Verified via OpenStreetMap" />
              )}
            </div>
            {stop.distance_from_prev_km > 0 ? (
              <span className={`flex items-center gap-1 whitespace-nowrap text-[11px] ${isDark ? 'text-cyan-400' : 'text-cyan-700'}`}>
                <Clock className="w-3 h-3" /> {stop.distance_from_prev_km} km · ~{stop.travel_time_min}m
              </span>
            ) : (
              <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-emerald-400">
                <MapPin className="w-3 h-3" /> Start
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
