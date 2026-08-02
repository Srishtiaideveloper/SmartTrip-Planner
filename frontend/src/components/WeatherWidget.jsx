import { useState, useEffect } from 'react';
import { Sun, Cloud, CloudRain, Wind, Droplets, Thermometer, Calendar } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/**
 * Live Weather & Packing Forecast Assistant (using Open-Meteo free API).
 */
export default function WeatherWidget({ destination, latitude, longitude }) {
  const { isDark } = useTheme();
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function fetchWeather() {
      try {
        let lat = latitude;
        let lon = longitude;

        // If lat/lon not provided, geocode destination
        if (!lat || !lon) {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(destination + ' India')}&format=json&limit=1`,
            { headers: { 'User-Agent': 'SmartTripPlanner/1.0' } }
          );
          const geoData = await geoRes.json();
          if (geoData.length > 0) {
            lat = parseFloat(geoData[0].lat);
            lon = parseFloat(geoData[0].lon);
          } else {
            // Default Delhi coords
            lat = 28.6139;
            lon = 77.2090;
          }
        }

        // Fetch live weather & 5-day forecast from Open-Meteo
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=Asia%2FKolkata`;
        const res = await fetch(url);
        const data = await res.json();

        if (isMounted && data.current_weather) {
          setWeather({
            temp: Math.round(data.current_weather.temperature),
            wind: Math.round(data.current_weather.windspeed),
            code: data.current_weather.weathercode,
            daily: data.daily || null,
          });
        }
      } catch (e) {
        console.error('Weather fetch error:', e);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (destination) fetchWeather();
    return () => { isMounted = false; };
  }, [destination, latitude, longitude]);

  if (loading || !weather) return null;

  const getWeatherIcon = (code) => {
    if (code <= 3) return <Sun className="w-8 h-8 text-amber-400" />;
    if (code <= 65) return <CloudRain className="w-8 h-8 text-blue-400" />;
    return <Cloud className="w-8 h-8 text-slate-400" />;
  };

  const getWeatherText = (code) => {
    if (code === 0) return 'Clear Sky & Sunny';
    if (code <= 3) return 'Partly Cloudy & Pleasant';
    if (code <= 65) return 'Light Rain / Showers';
    return 'Overcast / Mild Breezy';
  };

  const getPackingRecommendation = (temp, code) => {
    if (code > 50) return '🌧️ Pack umbrellas, waterproof jackets & quick-dry wear.';
    if (temp > 28) return '☀️ High temperature! Pack lightweight cottons, sunglasses & sunscreen.';
    if (temp < 15) return '❄️ Chilly weather! Pack woollens, thermals & warm jackets.';
    return '🎒 Pleasant weather! Comfortable walking shoes & light layers recommended.';
  };

  return (
    <div className={`glass-card p-4 border rounded-2xl ${isDark ? 'bg-white/[0.02]' : 'bg-slate-50'}`}>
      <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          {getWeatherIcon(weather.code)}
          <div>
            <h4 className={`text-base font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {weather.temp}°C — {getWeatherText(weather.code)}
            </h4>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Live Weather Forecast for {destination}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <Wind className="w-3.5 h-3.5 text-blue-400" /> {weather.wind} km/h
          </span>
        </div>
      </div>

      {/* Packing Recommendation */}
      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400 font-semibold mb-3">
        {getPackingRecommendation(weather.temp, weather.code)}
      </div>

      {/* 5-Day Temperature Forecast */}
      {weather.daily && weather.daily.time && (
        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {weather.daily.time.slice(0, 5).map((date, idx) => (
            <div
              key={date}
              className={`p-2 rounded-xl text-center border ${
                isDark ? 'bg-white/5 border-white/5' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <p className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Day {idx + 1}
              </p>
              <p className={`text-xs font-extrabold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {Math.round(weather.daily.temperature_2m_max[idx])}°C
              </p>
              <p className={`text-[9px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {Math.round(weather.daily.temperature_2m_min[idx])}° Min
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
