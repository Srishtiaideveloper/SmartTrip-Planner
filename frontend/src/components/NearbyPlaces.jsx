import { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '../context/ThemeContext';
import {
  MapPin, Utensils, Coffee, Building2, Heart, Hotel,
  Landmark, ShoppingBag, Search, Loader2, Navigation, ExternalLink, Fuel, Bike
} from 'lucide-react';

// Fix Leaflet default icon issue in bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Category definitions with Overpass API tags
const CATEGORIES = [
  { id: 'restaurant', label: 'Restaurants', icon: Utensils, color: '#EF4444', tag: 'amenity=restaurant' },
  { id: 'cafe', label: 'Cafes', icon: Coffee, color: '#F59E0B', tag: 'amenity=cafe' },
  { id: 'hotel', label: 'Hotels', icon: Hotel, color: '#3B82F6', tag: 'tourism=hotel' },
  { id: 'hospital', label: 'Hospitals', icon: Heart, color: '#EC4899', tag: 'amenity=hospital' },
  { id: 'fuel', label: 'Fuel Stns', icon: Fuel, color: '#10B981', tag: 'amenity=fuel' },
  { id: 'temple', label: 'Temples', icon: Landmark, color: '#8B5CF6', tag: 'amenity=place_of_worship' },
  { id: 'atm', label: 'ATMs', icon: Building2, color: '#6366F1', tag: 'amenity=atm' },
  { id: 'shop', label: 'Shopping', icon: ShoppingBag, color: '#F97316', tag: 'shop=mall|shop=supermarket|shop=department_store' },
];

// Custom colored marker icons
function createIcon(color) {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background:${color};
      width:28px;height:28px;border-radius:50%;
      border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);
      display:flex;align-items:center;justify-content:center;
    "></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

// Recenter map when coordinates change
function MapRecenter({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lon) map.flyTo([lat, lon], 14, { duration: 1.2 });
  }, [lat, lon, map]);
  return null;
}

// Geocode destination to lat/lon using Nominatim (free)
async function geocodeDestination(destination) {
  try {
    const q = encodeURIComponent(destination + ' India');
    const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1`, {
      headers: { 'User-Agent': 'SmartTripPlanner/1.0' },
    });
    const data = await res.json();
    if (data.length > 0) {
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon), display: data[0].display_name };
    }
  } catch (e) {
    console.error('Geocode failed:', e);
  }
  return null;
}

// Fetch nearby places from Overpass API by Category OR Custom Search Query
async function fetchNearbyPlaces(lat, lon, categoryOrQuery) {
  const radius = 6000; // 6km radius

  let tagFilters = '';
  if (typeof categoryOrQuery === 'object' && categoryOrQuery.tag) {
    const tags = categoryOrQuery.tag.split('|');
    tagFilters = tags.map(t => {
      const [key, val] = t.split('=');
      return `node["${key}"="${val}"](around:${radius},${lat},${lon});`;
    }).join('\n');
  } else {
    // Custom Search Keyword query across names or amenity types
    const queryTerm = String(categoryOrQuery).trim();
    tagFilters = `
      node["name"~"${queryTerm}",i](around:${radius},${lat},${lon});
      node["amenity"~"${queryTerm}",i](around:${radius},${lat},${lon});
      node["shop"~"${queryTerm}",i](around:${radius},${lat},${lon});
    `;
  }

  const query = `
    [out:json][timeout:15];
    (
      ${tagFilters}
    );
    out body 35;
  `;

  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: `data=${encodeURIComponent(query)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    const data = await res.json();
    return (data.elements || [])
      .filter(el => el.tags && el.tags.name)
      .map(el => ({
        id: el.id,
        name: el.tags.name,
        lat: el.lat,
        lon: el.lon,
        type: el.tags.amenity || el.tags.tourism || el.tags.shop || 'Facility',
        cuisine: el.tags.cuisine || '',
        phone: el.tags.phone || el.tags['contact:phone'] || '',
        website: el.tags.website || '',
        address: el.tags['addr:full'] || el.tags['addr:street'] || '',
        opening: el.tags.opening_hours || '',
      }));
  } catch (e) {
    console.error('Overpass fetch failed:', e);
    return [];
  }
}

// Calculate distance between two coordinates in km
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function NearbyPlaces({ destination, latitude, longitude }) {
  const { isDark } = useTheme();
  const [coords, setCoords] = useState({ lat: latitude || null, lon: longitude || null });
  const [activeCategory, setActiveCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [mapMode, setMapMode] = useState('leaflet'); // 'leaflet' or 'google'

  // Geocode on mount if no lat/lon provided
  useEffect(() => {
    if (coords.lat && coords.lon) return;
    if (!destination) return;
    setGeocoding(true);
    geocodeDestination(destination).then(result => {
      if (result) setCoords({ lat: result.lat, lon: result.lon });
      setGeocoding(false);
    });
  }, [destination, coords.lat, coords.lon]);

  // Fetch places when category changes
  const handleCategoryClick = useCallback(async (cat) => {
    if (!coords.lat || !coords.lon) return;
    setActiveCategory(cat.id);
    setSearchQuery('');
    setLoading(true);
    setPlaces([]);
    const results = await fetchNearbyPlaces(coords.lat, coords.lon, cat);
    const sorted = results
      .map(p => ({ ...p, distance: getDistance(coords.lat, coords.lon, p.lat, p.lon) }))
      .sort((a, b) => a.distance - b.distance);
    setPlaces(sorted);
    setLoading(false);
  }, [coords]);

  // Custom text search submit handler
  const handleCustomSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim() || !coords.lat || !coords.lon) return;
    setActiveCategory('custom');
    setLoading(true);
    setPlaces([]);
    const results = await fetchNearbyPlaces(coords.lat, coords.lon, searchQuery);
    const sorted = results
      .map(p => ({ ...p, distance: getDistance(coords.lat, coords.lon, p.lat, p.lon) }))
      .sort((a, b) => a.distance - b.distance);
    setPlaces(sorted);
    setLoading(false);
  };

  if (geocoding) {
    return (
      <div className={`glass-card p-6 text-center ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
        <p className="text-sm">Locating {destination} on map...</p>
      </div>
    );
  }

  if (!coords.lat || !coords.lon) return null;

  const activeCat = CATEGORIES.find(c => c.id === activeCategory);
  const tileUrl = isDark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

  const googleEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(destination + ' India')}&t=&z=13&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="glass-card overflow-hidden">
      {/* Header */}
      <div className="p-4 pb-2 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className={`text-base font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <Navigation className="w-5 h-5 text-blue-500" />
            Explore Facilities & Maps — {destination}
          </h3>
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 text-xs">
            <button
              onClick={() => setMapMode('leaflet')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all ${mapMode === 'leaflet' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              Interactive Map
            </button>
            <button
              onClick={() => setMapMode('google')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all ${mapMode === 'google' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              Google Maps
            </button>
          </div>
        </div>

        {/* Custom Location Search Input */}
        <form onSubmit={handleCustomSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search any facility (e.g. Starbucks, Petrol Pump, Hospital, Pharmacy, Bike Rental)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-9 pr-4 py-2 rounded-xl text-xs outline-none border transition-all ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white focus:border-blue-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
              }`}
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            Search
          </button>
        </form>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryClick(cat)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  isActive
                    ? 'text-white shadow-lg scale-105'
                    : isDark
                      ? 'bg-white/5 text-slate-400 hover:bg-white/10 border border-white/10'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
                style={isActive ? { background: cat.color, boxShadow: `0 4px 14px ${cat.color}40` } : {}}
              >
                <Icon className="w-3.5 h-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Map Display */}
      <div className="h-[320px] sm:h-[400px] relative z-0 border-y border-white/10">
        {mapMode === 'google' ? (
          <iframe
            title="Google Maps Location View"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            allowFullScreen
            src={googleEmbedUrl}
          />
        ) : (
          <MapContainer
            center={[coords.lat, coords.lon]}
            zoom={14}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
              url={tileUrl}
            />
            <MapRecenter lat={coords.lat} lon={coords.lon} />

          {/* Destination Center Marker */}
          <Marker position={[coords.lat, coords.lon]}>
            <Popup>
              <b>{destination}</b><br />
              <span style={{ fontSize: 12, color: '#666' }}>City Center</span>
            </Popup>
          </Marker>

          {/* Searched Facility Markers */}
          {places.map(place => (
            <Marker
              key={place.id}
              position={[place.lat, place.lon]}
              icon={createIcon(activeCat?.color || '#3B82F6')}
            >
              <Popup>
                <div style={{ minWidth: 200, padding: 2 }}>
                  <b style={{ fontSize: 14 }}>{place.name}</b><br />
                  <span style={{ color: '#555', fontSize: 12 }}>{place.type}</span><br />
                  {place.cuisine && <span style={{ fontSize: 12 }}>🍽️ {place.cuisine}<br /></span>}
                  {place.address && <span style={{ fontSize: 11, color: '#777' }}>📍 {place.address}<br /></span>}
                  {place.phone && <span style={{ fontSize: 11 }}>📞 {place.phone}<br /></span>}
                  <span style={{ fontSize: 11, color: '#3B82F6', fontWeight: 'bold' }}>📏 {place.distance.toFixed(1)} km away</span><br />
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-block',
                      marginTop: 6,
                      padding: '4px 8px',
                      background: '#1a73e8',
                      color: '#fff',
                      borderRadius: 4,
                      fontSize: 11,
                      textDecoration: 'none',
                      fontWeight: 'bold',
                    }}
                  >
                    Open in Google Maps ➔
                  </a>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
        )}
      </div>

      {/* Facilities Results Sidebar/List */}
      {activeCategory && (
        <div className="p-4 pt-3">
          {loading ? (
            <div className="flex items-center gap-2 py-4 justify-center">
              <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
              <span className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Searching nearby facilities...
              </span>
            </div>
          ) : places.length === 0 ? (
            <p className={`text-sm text-center py-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              No facilities found matching your criteria within 6km. Try typing a specific query like "Hospital", "ATM", or "Cafe".
            </p>
          ) : (
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              <p className={`text-xs font-semibold mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Found {places.length} matching location{places.length > 1 ? 's' : ''} nearby:
              </p>
              {places.slice(0, 15).map(place => (
                <div
                  key={place.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl transition-all ${
                    isDark ? 'bg-white/[0.03] hover:bg-white/[0.06]' : 'bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: `${activeCat?.color || '#3B82F6'}15` }}
                    >
                      {activeCat ? <activeCat.icon className="w-4 h-4" style={{ color: activeCat.color }} /> : <MapPin className="w-4 h-4 text-blue-500" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {place.name}
                      </p>
                      <p className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {place.address || place.type}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className={`text-[11px] font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                      {place.distance.toFixed(1)} km
                    </span>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 text-xs flex items-center gap-1 font-semibold"
                      title="Navigate via Google Maps"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
