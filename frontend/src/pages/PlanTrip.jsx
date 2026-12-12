import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { getDestinationImages } from '../services/destinationImages';
import BookingModal from '../components/BookingModal';
import NearbyPlaces from '../components/NearbyPlaces';
import LocationImageGallery from '../components/LocationImageGallery';
import WeatherWidget from '../components/WeatherWidget';
import ShareTripModal from '../components/ShareTripModal';
import ItineraryRouteMap from '../components/ItineraryRouteMap';
import { Loader } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { useTheme } from '../context/ThemeContext';
import { apiPost } from '../services/api';
import {
  Sparkles, MapPin, Calendar, IndianRupee, Compass, Leaf, ChevronRight,
  Sun, Moon as MoonIcon, Utensils, Hotel, Lightbulb, ArrowRight, Save,
  RefreshCw, Mountain, Palmtree, Users, Heart, Backpack, Landmark,
  Clock, CheckCircle, AlertTriangle, ChevronDown, ChevronUp, Download, Ticket,
  ShoppingBag, Star, Coffee, Info, Share2, MessageCircle,
} from 'lucide-react';

const TRAVEL_STYLES = [
  { id: 'Adventure', icon: Mountain, label: 'Adventure', desc: 'Trekking, rafting, wildlife' },
  { id: 'Cultural', icon: Landmark, label: 'Cultural', desc: 'Heritage, temples, history' },
  { id: 'Relaxation', icon: Palmtree, label: 'Relaxation', desc: 'Beaches, spa, scenic stays' },
  { id: 'Family', icon: Users, label: 'Family', desc: 'Kid-friendly, safe, fun' },
  { id: 'Balanced', icon: Compass, label: 'Balanced', desc: 'Mix of everything' },
];

const POPULAR_DESTINATIONS = [
  'Manali', 'Goa', 'Jaipur', 'Kerala', 'Rishikesh',
  'Udaipur', 'Darjeeling', 'Hampi', 'Varanasi', 'Coorg',
];

export default function PlanTrip() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const { isDark } = useTheme();

  // Form state — pre-fill from URL (?dest=, ?days=, ?budget=, ?style=, ?date=, ?guests=)
  const urlDestination = searchParams.get('dest') || searchParams.get('destination') || '';
  const urlDays = parseInt(searchParams.get('days') || '', 10);
  const urlBudget = parseInt(searchParams.get('budget') || '', 10);
  const urlStyle = searchParams.get('style') || '';
  const urlDate = searchParams.get('date') || '';
  const urlGuests = searchParams.get('guests') || '';

  const [destination, setDestination] = useState(urlDestination);
  const [duration, setDuration] = useState(!Number.isNaN(urlDays) && urlDays >= 1 && urlDays <= 14 ? urlDays : 3);
  const [budget, setBudget] = useState(!Number.isNaN(urlBudget) && urlBudget >= 1000 ? urlBudget : 15000);
  const [travelStyle, setTravelStyle] = useState(
    TRAVEL_STYLES.some((s) => s.id === urlStyle) ? urlStyle : 'Balanced'
  );
  const [ecoFocus, setEcoFocus] = useState(true);
  const [preferences, setPreferences] = useState(() => {
    const parts = [];
    if (urlDate) parts.push(`Preferred date: ${urlDate}`);
    if (urlGuests) parts.push(`Group: ${urlGuests}`);
    return parts.join(', ');
  });

  useEffect(() => {
    if (urlDestination) {
      setDestination(urlDestination);
    }
  }, [urlDestination]);

  // AI state
  const [loading, setLoading] = useState(false);
  const [itinerary, setItinerary] = useState(null);
  const [aiModel, setAiModel] = useState('');
  const [expandedDay, setExpandedDay] = useState(0);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedTrip, setSavedTrip] = useState(null);
  const [bookingTrip, setBookingTrip] = useState(null);

  useEffect(() => {
    const onBeforePrint = () => setIsPrinting(true);
    const onAfterPrint = () => setIsPrinting(false);
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, []);

  const handleExportPdf = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
    }, 50);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!destination.trim()) {
      toast.error('Please enter a destination');
      return;
    }

    setLoading(true);
    setItinerary(null);
    setAiModel('');
    setSavedTrip(null);

    try {
      const res = await apiPost('/ai/generate-itinerary', {
        destination: destination.trim(),
        duration,
        budget,
        travel_style: travelStyle,
        eco_focus: ecoFocus,
        preferences,
      });
      setItinerary(res.itinerary);
      setAiModel(res.ai_model || '');
      setExpandedDay(0);
      toast.success('AI itinerary generated! 🎉');
    } catch (err) {
      toast.error(err.message || 'AI generation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const buildTripPayload = () => {
    const highlights = Array.isArray(itinerary.highlights)
      ? itinerary.highlights.map(h => typeof h === 'string' ? h : (h?.name || h?.title || String(h)))
      : [];
    const tags = Array.isArray(itinerary.tags)
      ? itinerary.tags.map(t => typeof t === 'string' ? t : String(t)).slice(0, 5)
      : highlights.slice(0, 3);
    const budgetStr = itinerary.budget_summary?.total
      ? String(itinerary.budget_summary.total)
      : `₹${budget.toLocaleString('en-IN')}`;
    const durationStr = typeof itinerary.duration === 'string'
      ? itinerary.duration
      : `${duration} days`;

    return {
      destination: itinerary.destination || destination.trim(),
      duration: durationStr,
      budget: budgetStr,
      eco_score: Math.min(100, Math.max(0, parseInt(itinerary.eco_score) || 75)),
      status: 'planning',
      date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      tags,
      activities: highlights.slice(0, 6),
      image: '🌍',
      state: itinerary.state || '',
      rating: 0,
    };
  };

  const handleSaveTrip = async () => {
    if (!itinerary) return;
    if (savedTrip?.id) {
      toast.info('This trip is already saved to your dashboard!');
      return;
    }
    setSaving(true);

    try {
      const created = await apiPost('/trips', buildTripPayload());
      setSavedTrip(created);
      toast.success('Trip saved to your dashboard! 🗺️');
      setTimeout(() => navigate('/dashboard'), 1000);
    } catch (err) {
      toast.error('Failed to save trip: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Open BookingModal without creating a DB record prematurely;
  // BookingModal saves/confirms the trip only after payment completes.
  const handleBookTrip = () => {
    if (!itinerary) return;
    const guestCount = parseInt(String(urlGuests || '').replace(/[^0-9]/g, ''), 10);
    const baseTrip = savedTrip?.id ? savedTrip : buildTripPayload();
    setBookingTrip({
      ...baseTrip,
      ...(urlDate ? { travelDate: urlDate } : {}),
      ...(!Number.isNaN(guestCount) && guestCount >= 1 && guestCount <= 6 ? { passengers: guestCount } : {}),
    });
    setIsBookingOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="print:hidden"><Navbar /></div>

      <main className="flex-1 pt-24 pb-16 relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-hero-gradient" />
        <div className="absolute inset-0 bg-grid opacity-20" />
        <div className="absolute top-20 right-10 w-96 h-96 bg-emerald-500/8 rounded-full blur-[120px] animate-float" />
        <div className="absolute bottom-20 left-10 w-80 h-80 bg-teal-500/6 rounded-full blur-[100px] animate-float animate-delay-500" />

        <div className="container-custom relative z-10">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-4">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium text-emerald-400">Powered by Google Gemini AI</span>
            </div>
            <h1 className={`text-3xl md:text-4xl lg:text-5xl font-bold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              AI Trip <span className="gradient-text">Planner</span>
            </h1>
            <p className={`text-base md:text-lg max-w-2xl mx-auto ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Tell us where you want to go, and our AI will craft a personalized, eco-friendly itinerary in seconds.
            </p>
          </div>

          <div className="grid lg:grid-cols-5 gap-8 max-w-7xl mx-auto">
            {/* LEFT: Input Form */}
            <div className="lg:col-span-2 print:hidden">
              <form onSubmit={handleGenerate} className="glass-card p-6 space-y-5 sticky top-28">
                <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Plan Your Trip
                </h2>

                {/* Destination */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <MapPin className="w-4 h-4 inline mr-1.5 text-emerald-500" /> Destination
                  </label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g., Manali, Himachal Pradesh"
                    className="input-field"
                    required
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {POPULAR_DESTINATIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDestination(d)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                          destination === d
                            ? 'bg-emerald-500 text-white'
                            : isDark
                              ? 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <Calendar className="w-4 h-4 inline mr-1.5 text-emerald-500" /> Duration: {duration} {duration === 1 ? 'day' : 'days'}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="14"
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                  <div className={`flex justify-between text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    <span>1 day</span><span>7 days</span><span>14 days</span>
                  </div>
                </div>

                {/* Budget */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <IndianRupee className="w-4 h-4 inline mr-1.5 text-emerald-500" /> Budget: ₹{budget.toLocaleString('en-IN')}
                  </label>
                  <input
                    type="range"
                    min="1000"
                    max="200000"
                    step="1000"
                    value={budget}
                    onChange={(e) => setBudget(parseInt(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                  <div className={`flex justify-between text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    <span>₹1K</span><span>₹1L</span><span>₹2L</span>
                  </div>
                </div>

                {/* Travel Style */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <Compass className="w-4 h-4 inline mr-1.5 text-emerald-500" /> Travel Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {TRAVEL_STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setTravelStyle(style.id)}
                        className={`flex items-center gap-2 p-2.5 rounded-xl text-left text-xs font-medium transition-all border ${
                          travelStyle === style.id
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                            : isDark
                              ? 'bg-white/[0.03] border-white/5 text-slate-400 hover:bg-white/[0.06]'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <style.icon className="w-4 h-4 flex-shrink-0" />
                        <div>
                          <div className="font-semibold">{style.label}</div>
                          <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{style.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Eco Toggle */}
                <div className={`flex items-center justify-between p-3 rounded-xl ${isDark ? 'bg-emerald-500/5 border border-emerald-500/10' : 'bg-emerald-50 border border-emerald-200'}`}>
                  <div className="flex items-center gap-2">
                    <Leaf className="w-4 h-4 text-emerald-500" />
                    <span className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Eco-Friendly Focus</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEcoFocus(!ecoFocus)}
                    className={`relative w-11 h-6 rounded-full transition-all ${ecoFocus ? 'bg-emerald-500' : isDark ? 'bg-slate-600' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-0.5 ${ecoFocus ? 'left-5.5' : 'left-0.5'} w-5 h-5 rounded-full bg-white shadow-md transition-all`} style={{ left: ecoFocus ? '22px' : '2px' }} />
                  </button>
                </div>

                {/* Extra Preferences */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Additional Preferences (optional)
                  </label>
                  <textarea
                    value={preferences}
                    onChange={(e) => setPreferences(e.target.value)}
                    placeholder="e.g., vegetarian food, wheelchair accessible, photography spots..."
                    rows={2}
                    maxLength={500}
                    className="input-field resize-none"
                  />
                </div>

                {/* Generate Button */}
                <button
                  type="submit"
                  disabled={loading || !destination.trim()}
                  className="w-full btn-primary flex items-center justify-center gap-2 py-3.5 text-base disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader variant="spinner" size="sm" color="text-white" />
                      <span>AI is crafting your itinerary...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Generate AI Itinerary
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* RIGHT: AI Output */}
            <div className="lg:col-span-3">
              {/* Initial State */}
              {!loading && !itinerary && (
                <div className="glass-card p-12 text-center">
                  <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center">
                    <Sparkles className="w-10 h-10 text-emerald-400 animate-pulse-slow" />
                  </div>
                  <h3 className={`text-xl font-bold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Your AI Itinerary Awaits
                  </h3>
                  <p className={`text-sm max-w-md mx-auto ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Fill in your travel details and click "Generate AI Itinerary" to get a personalized, 
                    eco-friendly travel plan crafted by Google Gemini AI.
                  </p>
                  <div className={`mt-6 grid grid-cols-3 gap-3 max-w-sm mx-auto`}>
                    {[
                      { icon: MapPin, text: 'Day-by-day plan' },
                      { icon: Utensils, text: 'Local food tips' },
                      { icon: Leaf, text: 'Eco scores' },
                    ].map((item, i) => (
                      <div key={i} className={`p-3 rounded-xl text-center ${isDark ? 'bg-white/[0.03]' : 'bg-slate-50'}`}>
                        <item.icon className="w-5 h-5 mx-auto mb-1 text-emerald-500" />
                        <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{item.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Loading State */}
              {loading && (
                <div className="glass-card p-12 text-center">
                  <div className="relative w-24 h-24 mx-auto mb-6">
                    <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 animate-ping" />
                    <div className="absolute inset-2 rounded-full border-4 border-t-emerald-500 border-emerald-500/10 animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className="w-8 h-8 text-emerald-400" />
                    </div>
                  </div>
                  <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Crafting Your Itinerary...
                  </h3>
                  <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Google Gemini AI is designing a personalized, sustainable travel plan for {destination}
                  </p>
                  <div className="mt-4 flex justify-center gap-1">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: `${i * 0.2}s` }} />
                    ))}
                  </div>
                </div>
              )}

              {/* AI Result */}
              {itinerary && !loading && (
                <div className="space-y-4">
                  {/* Header Card */}
                  <div className="glass-card p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            {itinerary.destination || destination}
                          </h2>
                          {(aiModel || itinerary._ai_provider) && (
                            <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold flex items-center gap-1 ${
                              (aiModel || itinerary._ai_provider).toLowerCase().includes('template')
                                ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                                : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
                            }`}>
                              <Sparkles className="w-3 h-3" />
                              {aiModel || itinerary._ai_provider}
                            </span>
                          )}
                        </div>
                        <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          {itinerary.duration} • {itinerary.budget_summary?.total || `₹${budget}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                        <Leaf className="w-4 h-4 text-emerald-400" />
                        <span className="text-sm font-bold text-emerald-400">{itinerary.eco_score}/100</span>
                      </div>
                    </div>

                    {/* Verified Carbon & Eco-Score Formula Card */}
                    {itinerary.carbon_analysis && (
                      <div className={`mb-4 p-4 rounded-xl border ${isDark ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-emerald-50 border-emerald-200'}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                            Verified Carbon Calculator ({itinerary.carbon_analysis.distance_km} km)
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            itinerary.carbon_analysis.within_budget
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}>
                            Budget: {itinerary.carbon_analysis.chosen_emissions_kg} / {itinerary.carbon_analysis.carbon_budget_kg} kg CO₂
                          </span>
                        </div>
                        <p className={`text-sm font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {itinerary.carbon_analysis.headline}
                        </p>
                        <p className={`text-[11px] font-mono mb-3 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          Formula: {itinerary.carbon_analysis.formula}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          {[
                            { label: 'Train', kg: itinerary.carbon_analysis.emissions_kg?.train, best: true },
                            { label: 'Bus', kg: itinerary.carbon_analysis.emissions_kg?.bus },
                            { label: 'Car', kg: itinerary.carbon_analysis.emissions_kg?.car },
                            { label: 'Flight', kg: itinerary.carbon_analysis.emissions_kg?.flight },
                          ].map((m) => (
                            <div
                              key={m.label}
                              className={`p-2 rounded-lg border ${
                                m.best
                                  ? 'border-emerald-500/40 bg-emerald-500/10'
                                  : isDark ? 'border-white/5 bg-white/[0.02]' : 'border-slate-200 bg-white'
                              }`}
                            >
                              <p className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{m.label}</p>
                              <p className={`font-bold ${m.best ? 'text-emerald-400' : isDark ? 'text-white' : 'text-slate-900'}`}>
                                {m.kg} kg CO₂
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Highlights */}
                    {itinerary.highlights && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {itinerary.highlights.map((h, i) => (
                          <span key={i} className={`px-3 py-1 rounded-full text-xs font-medium ${isDark ? 'bg-white/5 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                            {h}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Budget Breakdown */}
                    {itinerary.budget_summary && (
                      <div className={`grid grid-cols-4 gap-2 p-3 rounded-xl ${isDark ? 'bg-white/[0.03]' : 'bg-slate-50'}`}>
                        {Object.entries(itinerary.budget_summary).filter(([k]) => k !== 'total').map(([key, val]) => (
                          <div key={key} className="text-center">
                            <p className={`text-[10px] uppercase tracking-wider mb-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{key}</p>
                            <p className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{val}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Clustered Day Route Map */}
                  <ItineraryRouteMap itinerary={itinerary} isDark={isDark} />

                  {/* ☀️ Live Weather & Packing Assistant */}
                    <div className="mt-4">
                      <WeatherWidget
                        destination={itinerary.destination || destination}
                        latitude={itinerary.latitude}
                        longitude={itinerary.longitude}
                      />
                    </div>

                    {/* Real Destination Photo Gallery */}
                    <div className="mt-5 pt-4 border-t border-white/5 space-y-2">
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Real Destination Gallery
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {getDestinationImages(itinerary.destination || destination).map((img, i) => (
                          <div key={i} className="h-16 sm:h-20 rounded-lg overflow-hidden border border-white/5 bg-slate-950">
                            <img src={img} alt="Destination landmark" className="w-full h-full object-cover hover:scale-110 transition-transform duration-300" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Day-by-Day Plan */}
                  {itinerary.daily_plan && itinerary.daily_plan.map((day, idx) => (
                    <div key={idx} className="glass-card overflow-hidden">
                      <button
                        onClick={() => setExpandedDay(expandedDay === idx ? null : idx)}
                        className={`w-full flex items-center justify-between p-4 transition-colors ${isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50'}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-bold text-sm">
                            D{day.day}
                          </div>
                          <div className="text-left">
                            <p className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{day.title}</p>
                            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{day.daily_cost}</p>
                          </div>
                        </div>
                        {expandedDay === idx ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                      </button>

                      {(expandedDay === idx || isPrinting) && (
                        <div className={`px-4 pb-4 space-y-3 border-t ${isDark ? 'border-white/5' : 'border-slate-100'}`}>
                          {/* Activities */}
                          {day.activities && day.activities.map((act, aIdx) => (
                            <div key={aIdx} className={`flex items-start gap-3 p-3 rounded-xl ${isDark ? 'bg-white/[0.02]' : 'bg-slate-50'}`}>
                              <div className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                act.time?.toLowerCase().includes('morning') ? 'bg-amber-500/10 text-amber-400' :
                                act.time?.toLowerCase().includes('afternoon') ? 'bg-blue-500/10 text-blue-400' :
                                'bg-purple-500/10 text-purple-400'
                              }`}>
                                {act.time?.toLowerCase().includes('morning') ? <Sun className="w-3.5 h-3.5" /> :
                                 act.time?.toLowerCase().includes('afternoon') ? <Clock className="w-3.5 h-3.5" /> :
                                 <MoonIcon className="w-3.5 h-3.5" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{act.time}</span>
                                  {act.cost && <span className={`text-xs font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{act.cost}</span>}
                                </div>
                                <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{act.activity}</p>
                                {act.location && <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>📍 {act.location}</p>}
                                <LocationImageGallery placeName={act.location || act.activity} title="Real Web Photos" />
                              </div>
                            </div>
                          ))}

                          {/* Meals */}
                          {day.meals && (
                            <div className={`p-3 rounded-xl ${isDark ? 'bg-amber-500/5 border border-amber-500/10' : 'bg-amber-50 border border-amber-200'}`}>
                              <p className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                                <Utensils className="w-3.5 h-3.5" /> Local Food Guide
                              </p>
                              {Object.entries(day.meals).map(([meal, desc]) => (
                                <p key={meal} className={`text-xs mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                  <span className="font-medium capitalize">{meal}:</span> {desc}
                                </p>
                              ))}
                            </div>
                          )}

                          {/* Accommodation */}
                          {day.accommodation && (
                            <div className={`flex items-center gap-2 p-2.5 rounded-lg text-xs ${isDark ? 'bg-blue-500/5 text-blue-300' : 'bg-blue-50 text-blue-700'}`}>
                              <Hotel className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>{day.accommodation}</span>
                            </div>
                          )}

                          {/* Eco Tip */}
                          {day.eco_tip && (
                            <div className={`flex items-center gap-2 p-2.5 rounded-lg text-xs ${isDark ? 'bg-emerald-500/5 text-emerald-300' : 'bg-emerald-50 text-emerald-700'}`}>
                              <Leaf className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>{day.eco_tip}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Tips Cards */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    {itinerary.packing_tips && (
                      <div className="glass-card p-4">
                        <h4 className={`text-sm font-bold mb-2 flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          <Backpack className="w-4 h-4 text-emerald-500" /> Packing Tips
                        </h4>
                        <ul className="space-y-1">
                          {itinerary.packing_tips.map((tip, i) => (
                            <li key={i} className={`text-xs flex items-start gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                              <CheckCircle className="w-3 h-3 text-emerald-500 mt-0.5 flex-shrink-0" />
                              {tip}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {itinerary.sustainability_tips && (
                      <div className="glass-card p-4">
                        <h4 className={`text-sm font-bold mb-2 flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          <Leaf className="w-4 h-4 text-emerald-500" /> Sustainability Tips
                        </h4>
                        <ul className="space-y-1">
                          {itinerary.sustainability_tips.map((tip, i) => (
                            <li key={i} className={`text-xs flex items-start gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                              <CheckCircle className="w-3 h-3 text-emerald-500 mt-0.5 flex-shrink-0" />
                              {tip}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* ═══ Famous Places to Visit ═══ */}
                  {itinerary.famous_places && itinerary.famous_places.length > 0 && (
                    <div className="glass-card p-4">
                      <h4 className={`text-sm font-bold mb-3 flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <Landmark className="w-4 h-4 text-purple-500" /> Famous Places to Visit
                      </h4>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {itinerary.famous_places.map((place, i) => (
                          <div key={i} className={`p-3 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-100'}`}>
                            <div className="flex items-start gap-2">
                              <span className="text-lg">🏛️</span>
                              <div className="flex-1 min-w-0">
                                <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{place.name}</p>
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${isDark ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                                  {place.type}
                                </span>
                                <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{place.description}</p>
                                <div className="flex items-center gap-3 mt-2">
                                  {place.entry_fee && (
                                    <span className={`text-[11px] flex items-center gap-1 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                                      <IndianRupee className="w-3 h-3" /> {place.entry_fee}
                                    </span>
                                  )}
                                  {place.best_time && (
                                    <span className={`text-[11px] flex items-center gap-1 ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                                      <Clock className="w-3 h-3" /> {place.best_time}
                                    </span>
                                  )}
                                </div>
                                <LocationImageGallery placeName={place.name} title="Location Photos" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ═══ Must-Try Local Food ═══ */}
                  {itinerary.famous_food && itinerary.famous_food.length > 0 && (
                    <div className="glass-card p-4">
                      <h4 className={`text-sm font-bold mb-3 flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <Utensils className="w-4 h-4 text-orange-500" /> Must-Try Local Food
                      </h4>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {itinerary.famous_food.map((food, i) => (
                          <div key={i} className={`p-3 rounded-xl border ${isDark ? 'bg-orange-500/[0.03] border-orange-500/10' : 'bg-orange-50 border-orange-100'}`}>
                            <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>🍛 {food.dish}</p>
                            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{food.description}</p>
                            <div className="flex items-center gap-3 mt-2">
                              <span className={`text-[11px] flex items-center gap-1 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
                                <MapPin className="w-3 h-3" /> {food.where_to_eat}
                              </span>
                              {food.price_range && (
                                <span className={`text-[11px] flex items-center gap-1 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                                  <IndianRupee className="w-3 h-3" /> {food.price_range}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ═══ Shopping & Markets ═══ */}
                  {itinerary.shopping && itinerary.shopping.length > 0 && (
                    <div className="glass-card p-4">
                      <h4 className={`text-sm font-bold mb-3 flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <ShoppingBag className="w-4 h-4 text-pink-500" /> Shopping & Markets
                      </h4>
                      <div className="space-y-2">
                        {itinerary.shopping.map((shop, i) => (
                          <div key={i} className={`flex items-start gap-3 p-3 rounded-xl ${isDark ? 'bg-white/[0.02]' : 'bg-slate-50'}`}>
                            <span className="text-lg">🛍️</span>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{shop.market}</p>
                              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Buy: {shop.what_to_buy}</p>
                              <div className="flex items-center gap-3 mt-1.5">
                                {shop.price_range && (
                                  <span className={`text-[11px] ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{shop.price_range}</span>
                                )}
                                {shop.tip && (
                                  <span className={`text-[11px] ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>💡 {shop.tip}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ═══ Local Tips ═══ */}
                  {itinerary.local_tips && itinerary.local_tips.length > 0 && (
                    <div className="glass-card p-4">
                      <h4 className={`text-sm font-bold mb-2 flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <Info className="w-4 h-4 text-blue-500" /> Local Tips & Advice
                      </h4>
                      <ul className="space-y-1">
                        {itinerary.local_tips.map((tip, i) => (
                          <li key={i} className={`text-xs flex items-start gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            <Lightbulb className="w-3 h-3 text-amber-500 mt-0.5 flex-shrink-0" />
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* ═══ Interactive Map — Nearby Places ═══ */}
                  <NearbyPlaces
                    destination={itinerary.destination || destination}
                    latitude={itinerary.latitude}
                    longitude={itinerary.longitude}
                  />

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-3 print:hidden">
                    <button
                      onClick={handleSaveTrip}
                      disabled={saving || !!savedTrip?.id}
                      className="flex-1 btn-primary flex items-center justify-center gap-2 py-3 text-sm font-semibold"
                    >
                      {saving ? (
                        <><Loader variant="spinner" size="sm" color="text-white" /> Saving...</>
                      ) : savedTrip?.id ? (
                        <><CheckCircle className="w-4 h-4" /> Saved to Dashboard</>
                      ) : (
                        <><Save className="w-4 h-4" /> Save to Dashboard</>
                      )}
                    </button>
                    <button
                      onClick={handleBookTrip}
                      disabled={saving}
                      className="flex-1 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white flex items-center justify-center gap-2 text-sm font-bold shadow-lg shadow-blue-500/25"
                    >
                      <Ticket className="w-4 h-4" />
                      Book Trip Now
                    </button>
                    <div className="flex gap-2">
                      <button
                        onClick={handleExportPdf}
                        className={`flex-1 px-4 py-3 rounded-xl font-medium text-sm transition-all border flex items-center justify-center gap-2 ${
                          isDark
                            ? 'border-white/10 text-slate-300 hover:bg-white/5'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                        title="Export or Print Itinerary"
                      >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Export PDF</span>
                      </button>
                      <button
                        onClick={() => setIsShareOpen(true)}
                        className="px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20"
                        title="Share on WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span className="hidden sm:inline">Share</span>
                      </button>
                      <button
                        onClick={handleGenerate}
                        disabled={loading}
                        className={`px-4 py-3 rounded-xl font-medium text-sm transition-all border flex items-center justify-center ${
                          isDark
                            ? 'border-white/10 text-slate-300 hover:bg-white/5'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                        title="Regenerate Itinerary"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <BookingModal
        isOpen={isBookingOpen}
        trip={bookingTrip || savedTrip}
        onClose={() => {
          setIsBookingOpen(false);
          if (savedTrip?.status === 'confirmed') {
            navigate('/dashboard');
          }
        }}
        onBookingSuccess={(confirmedTrip) => {
          if (confirmedTrip) {
            setSavedTrip(confirmedTrip);
            setBookingTrip(confirmedTrip);
          }
        }}
      />

      <ShareTripModal
        isOpen={isShareOpen}
        itinerary={itinerary}
        shareParams={{ duration, budget, travelStyle }}
        onClose={() => setIsShareOpen(false)}
      />

      <div className="print:hidden"><Footer /></div>
    </div>
  );
}
