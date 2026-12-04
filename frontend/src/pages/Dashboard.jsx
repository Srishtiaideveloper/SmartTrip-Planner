import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { Loader } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import NewTripModal from '../components/NewTripModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EditTripModal from '../components/EditTripModal';
import TripDetailsModal from '../components/TripDetailsModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getDestinationImages } from '../services/destinationImages';
import { apiGet, apiPost, apiDelete } from '../services/api';
import {
  MapPin,
  Globe,
  Leaf,
  Award,
  TrendingUp,
  TrendingDown,
  Calendar,
  Clock,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Search,
  Settings,
  BarChart3,
  Map,
  Compass,
  Star,
  Plane,
  Hotel,
  Utensils,
  Activity,
  ChevronRight,
  Filter,
  Download,
  Bell,
  Sparkles,
  Zap,
  TreePine,
  Waves,
  Mountain,
  Trash2,
  Pencil,
  IndianRupee,
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

/* ─── Icon Map (Indian destinations) ─── */
const iconMap = {
  '🏖️': Waves,
  '🏔️': Mountain,
  '🏰': Star,
  '🌴': TreePine,
  '🛕': Sparkles,
  '🌿': Leaf,
  '🏝️': Waves,
  '🧘': Leaf,
  '🍵': TreePine,
  '🏛️': Globe,
  '🌍': Globe,
  '🐅': Zap,
  '🌾': Leaf,
  '🌉': Globe,
  '🌆': Globe,
};

/* ─── Stat Icon Map ─── */
const statIconMap = {
  'Total Trips': { icon: MapPin, color: 'emerald', bgGradient: 'from-emerald-500/20 to-teal-500/20', iconBg: 'from-emerald-500 to-teal-500' },
  'Destinations': { icon: Globe, color: 'blue', bgGradient: 'from-blue-500/20 to-cyan-500/20', iconBg: 'from-blue-500 to-cyan-500' },
  'CO₂ Saved': { icon: Leaf, color: 'green', bgGradient: 'from-green-500/20 to-emerald-500/20', iconBg: 'from-green-500 to-emerald-500' },
  'Eco Score': { icon: Award, color: 'amber', bgGradient: 'from-amber-500/20 to-yellow-500/20', iconBg: 'from-amber-500 to-yellow-500' },
};

/* ─── Custom Tooltip ─── */
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card p-3 shadow-xl" style={{ background: 'rgba(15,23,42,0.95)' }}>
        <p className="text-xs font-semibold text-white mb-1">{label}</p>
        {payload.map((entry, i) => (
          <p key={i} className="text-xs text-slate-300">
            <span style={{ color: entry.color }}>●</span>{' '}
            {entry.name}: <span className="font-medium text-white">{entry.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

/* ─── Eco Score Ring ─── */
function EcoScoreRing({ score, size = 120, isDark }) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}
          strokeWidth="8"
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#ecoGradient)"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
        />
        <defs>
          <linearGradient id="ecoGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{score}</span>
        <span className={`text-[10px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>/ 100</span>
      </div>
    </div>
  );
}

/* ─── Dashboard Page ─── */
function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const toast = useToast();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { isDark } = useTheme();
  
  const [isNewTripModalOpen, setIsNewTripModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [deletingTrip, setDeletingTrip] = useState(null);
  const [selectedTripDetails, setSelectedTripDetails] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── API Data State ──
  const [statsData, setStatsData] = useState(null);
  const [activityData, setActivityData] = useState(null);
  const [sustainabilityData, setSustainabilityData] = useState(null);
  const [trips, setTrips] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);


  // Auth redirect is handled by <ProtectedRoute> in App.jsx

  // ── Fetch all dashboard data from backend ──
  const fetchDashboardData = useCallback(async (showSpinner = true) => {
    if (!isAuthenticated) return;
    if (showSpinner) setLoadingData(true);
    setError(null);
    try {
      const [statsRes, activityRes, tripsRes] = await Promise.all([
        apiGet('/dashboard/stats'),
        apiGet('/dashboard/activity'),
        apiGet('/trips'),
      ]);

      setStatsData(statsRes);
      setActivityData(activityRes.activity);
      setSustainabilityData(activityRes.sustainability);
      setTrips(tripsRes);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      if (showSpinner) setError(err.message);
      toast.error('Failed to load dashboard data. Please try again.');
    } finally {
      if (showSpinner) setLoadingData(false);
    }
  }, [isAuthenticated, toast]);

  useEffect(() => {
    fetchDashboardData(true);
  }, [fetchDashboardData]);

  // ── Delete a trip (with confirmation dialog) ──
  const handleDeleteConfirm = useCallback(async () => {
    if (!deletingTrip) return;
    setDeleteLoading(true);
    try {
      await apiDelete(`/trips/${deletingTrip.id}`);
      setTrips((prev) => prev.filter((t) => t.id !== deletingTrip.id));
      toast.success('Trip deleted successfully');
      await fetchDashboardData(false);
    } catch (err) {
      toast.error('Failed to delete trip');
    } finally {
      setDeleteLoading(false);
      setDeletingTrip(null);
    }
  }, [deletingTrip, toast, fetchDashboardData]);

  // ── Handle trip updated / created / booked (refresh stats & activity chart) ──
  const handleTripUpdated = useCallback(async (updatedTrip) => {
    setTrips((prev) =>
      prev.map((t) => (t.id === updatedTrip.id ? updatedTrip : t))
    );
    await fetchDashboardData(false);
  }, [fetchDashboardData]);

  const handleTripCreated = useCallback(async (newTrip) => {
    setTrips((prev) => [newTrip, ...prev]);
    await fetchDashboardData(false);
  }, [fetchDashboardData]);

  // ── Quick Actions handlers ──
  const quickActions = [
    { label: 'New Trip', icon: Plus, gradient: 'from-emerald-500 to-teal-500', action: () => setIsNewTripModalOpen(true) },
    { label: 'Explore', icon: Compass, gradient: 'from-blue-500 to-cyan-500', action: () => setActiveTab('trips') },
    { label: 'Reports', icon: BarChart3, gradient: 'from-violet-500 to-purple-500', action: () => setActiveTab('analytics') },
    { label: 'Settings', icon: Settings, gradient: 'from-slate-500 to-slate-600', action: () => toast.info('Settings coming soon!') },
  ];

  // ── Derived data (memoized for performance) ──
  const completedTrips = useMemo(() => trips.filter((t) => t.status === 'completed'), [trips]);
  const upcomingTrips = useMemo(() => trips.filter((t) => t.status === 'confirmed' || t.status === 'planning'), [trips]);

  const displayTrips = useMemo(() => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return trips.filter(
        (t) =>
          t.destination.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }
    if (activeTab === 'trips') return trips;
    if (activeTab === 'sustainability') return trips.filter(t => t.eco_score >= 90);
    return completedTrips;
  }, [trips, searchQuery, activeTab, completedTrips]);

  const ecoStatusLabel = useMemo(() => {
    const score = statsData?.eco_score || 0;
    if (!trips.length || score === 0) return 'No data';
    if (score >= 85) return 'Excellent';
    if (score >= 70) return 'Good';
    return 'Moderate';
  }, [statsData, trips.length]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'trips', label: 'My Trips', icon: Map },
    { id: 'sustainability', label: 'Eco Impact', icon: Leaf },
    { id: 'analytics', label: 'Analytics', icon: Activity },
  ];

  // ── Theme-aware color helpers ──
  const tc = {
    heading: isDark ? 'text-white' : 'text-slate-900',
    subtext: isDark ? 'text-slate-400' : 'text-slate-500',
    body: isDark ? 'text-slate-300' : 'text-slate-600',
    muted: isDark ? 'text-slate-500' : 'text-slate-400',
    pageBg: isDark ? 'bg-slate-950' : 'bg-slate-50',
    cardBg: isDark ? 'bg-white/[0.02]' : 'bg-white/60',
    cardBorder: isDark ? 'border-white/5' : 'border-slate-200/60',
    cardHoverBg: isDark ? 'hover:bg-white/[0.05]' : 'hover:bg-white/80',
    cardHoverBorder: isDark ? 'hover:border-white/10' : 'hover:border-slate-300',
  };

  // ── Loading State ──
  if (authLoading || loadingData) {
    return (
      <div className={`min-h-screen ${tc.pageBg}`}>
        <Navbar />
        <main className="pt-20 sm:pt-24 pb-12">
          <div className="container-custom flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <Loader variant="spinner" size="lg" />
            <p className={`text-sm animate-pulse ${tc.subtext}`}>Loading your travel dashboard...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // ── Error State ──
  if (error) {
    return (
      <div className={`min-h-screen ${tc.pageBg}`}>
        <Navbar />
        <main className="pt-20 sm:pt-24 pb-12">
          <div className="container-custom flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
              <Globe className="w-8 h-8 text-red-400" />
            </div>
            <h2 className={`text-xl font-bold ${tc.heading}`}>Failed to load dashboard</h2>
            <p className={`text-sm text-center max-w-md ${tc.subtext}`}>{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="btn-primary mt-2 text-sm"
            >
              Try Again
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // ── Stats Cards Data (merge backend data with icon config) ──
  const statCards = (statsData?.stats_cards || []).map((card) => ({
    ...card,
    ...(statIconMap[card.label] || statIconMap['Total Trips']),
  }));

  return (
    <div className={`min-h-screen overflow-x-hidden ${tc.pageBg}`}>
      <Navbar />

      <main className="pt-20 sm:pt-24 pb-12 overflow-x-hidden">
        <div className="container-custom">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className={`text-2xl sm:text-3xl font-bold mb-1 ${tc.heading}`}>
                Welcome back, <span className="gradient-text">{user?.name || 'Traveler'}</span> 👋
              </h1>
              <p className={`text-sm sm:text-base ${tc.subtext}`}>
                Here's your travel overview for {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Search */}
              <div className="relative hidden sm:block">
                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${tc.subtext}`} />
                <input
                  type="text"
                  placeholder="Search trips..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field pl-10 w-56 text-sm py-2.5"
                />
              </div>
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifications((prev) => !prev)}
                  aria-label="Notifications"
                  className={`relative p-2.5 rounded-xl glass transition-all duration-300 ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
                >
                  <Bell className={`w-5 h-5 ${tc.body}`} />
                  {trips.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-400 rounded-full" />
                  )}
                </button>
                {showNotifications && (
                  <div className={`absolute right-0 mt-2 w-72 rounded-2xl border shadow-2xl p-4 z-50 ${
                    isDark ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Trip Notifications</span>
                      <button type="button" onClick={() => setShowNotifications(false)} className={`text-xs ${tc.subtext}`}>Close</button>
                    </div>
                    {trips.length === 0 ? (
                      <p className={`text-xs ${tc.subtext}`}>No new notifications — create a trip to get started.</p>
                    ) : (
                      <ul className="space-y-2 max-h-48 overflow-y-auto">
                        {trips.slice(0, 3).map((t) => (
                          <li key={t.id} className={`text-xs p-2 rounded-lg ${isDark ? 'bg-white/5' : 'bg-slate-50'}`}>
                            <p className="font-semibold">{t.destination}</p>
                            <p className={tc.subtext}>{t.status} · {t.date}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              {/* New Trip */}
              <button 
                onClick={() => setIsNewTripModalOpen(true)}
                className="btn-primary flex items-center gap-2 py-2.5 text-sm"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Trip</span>
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 mb-8 overflow-x-auto pb-1 scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-300 ${
                  activeTab === tab.id
                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                    : `${tc.subtext} ${isDark ? 'hover:text-white hover:bg-white/5' : 'hover:text-slate-900 hover:bg-slate-100'}`
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-8">
            {statCards.map((stat, i) => {
              const StatIcon = stat.icon;
              return (
                <div
                  key={i}
                  className={`min-w-0 glass-card p-3.5 sm:p-6 transition-all duration-500 group cursor-default bg-gradient-to-br ${stat.bgGradient} ${isDark ? 'hover:bg-white/[0.08]' : 'hover:shadow-md'}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3 sm:mb-4">
                    <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br ${stat.iconBg} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300 flex-shrink-0`}>
                      <StatIcon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </div>
                    <div className={`flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-lg text-[10px] sm:text-xs font-medium max-w-full truncate ${
                      stat.trend === 'up'
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : stat.trend === 'down'
                          ? 'bg-rose-500/10 text-rose-500'
                          : isDark ? 'bg-white/5 text-slate-400' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {stat.trend === 'up' && <TrendingUp className="w-3 h-3 flex-shrink-0" />}
                      {stat.trend === 'down' && <TrendingDown className="w-3 h-3 flex-shrink-0" />}
                      <span className="truncate">{stat.change}</span>
                    </div>
                  </div>
                  <div className={`text-xl sm:text-3xl font-bold mb-1 ${tc.heading}`}>{stat.value}</div>
                  <div className={`text-xs sm:text-sm ${tc.body}`}>{stat.label}</div>
                </div>
              );
            })}
          </div>

          {/* ═══════════════ Overview & Analytics Tab: Charts ═══════════════ */}
          {(activeTab === 'overview' || activeTab === 'analytics') && (
            <div className="grid lg:grid-cols-3 gap-5 mb-8">
              {/* Activity Chart */}
              <div className="lg:col-span-2 min-w-0 overflow-hidden glass-card p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                  <div>
                    <h3 className={`text-lg font-bold ${tc.heading}`}>Trip Activity</h3>
                    <p className={`text-xs mt-0.5 ${tc.subtext}`}>Monthly trips & eco score trends</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      <span className={tc.subtext}>Trips</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                      <span className={tc.subtext}>Eco Score</span>
                    </div>
                  </div>
                </div>
                <div className="h-64 sm:h-72">
                  {activityData ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={activityData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="tripGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="ecoGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'} />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: isDark ? '#94a3b8' : '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: isDark ? '#94a3b8' : '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="trips"
                          name="Trips"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          fill="url(#tripGradient)"
                          dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }}
                          activeDot={{ r: 5, fill: '#10b981', stroke: '#10b981', strokeWidth: 2, strokeOpacity: 0.3 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="eco"
                          name="Eco Score"
                          stroke="#06b6d4"
                          strokeWidth={2}
                          fill="url(#ecoGrad)"
                          dot={false}
                          strokeDasharray="4 4"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Loader variant="dots" size="md" />
                    </div>
                  )}
                </div>
              </div>

              {/* Sustainability Score */}
              <div className="min-w-0 glass-card p-4 sm:p-6">
                <div className="flex items-center justify-between gap-2 mb-6">
                  <div>
                    <h3 className={`text-lg font-bold ${tc.heading}`}>Eco Impact</h3>
                    <p className={`text-xs mt-0.5 ${tc.subtext}`}>Sustainability breakdown</p>
                  </div>
                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-medium flex-shrink-0">
                    <Leaf className="w-3 h-3" />
                    {ecoStatusLabel}
                  </div>
                </div>

                {/* Score Ring */}
                <div className="flex justify-center mb-6">
                  <EcoScoreRing score={statsData?.eco_score || 0} size={140} isDark={isDark} />
                </div>

                {/* Breakdown */}
                <div className="space-y-3">
                  {(sustainabilityData || []).map((item, i) => (
                    <div key={i}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className={tc.body}>{item.name}</span>
                        <span className={`font-medium ${tc.heading}`}>{item.value}%</span>
                      </div>
                      <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/5' : 'bg-slate-200'}`}>
                        <div
                          className="h-full rounded-full transition-all duration-1000 ease-out"
                          style={{
                            width: `${item.value}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Dynamic Calculation Formula Breakdown Card */}
          {activeTab === 'sustainability' && (
            <div className="glass-card p-5 sm:p-6 mb-8 border border-emerald-500/20 bg-emerald-500/5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <h3 className={`text-base font-bold ${tc.heading}`}>How CO₂ & Eco Scores Are Calculated</h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                  <p className="font-semibold text-emerald-400 mb-1">🌿 Estimated CO₂ Saved</p>
                  <p className={tc.subtext}>
                    <code className="text-emerald-300 break-words">CO₂ Saved = Eco Score × 0.025 tonnes / trip</code>
                  </p>
                  <p className={`mt-1 text-[11px] ${tc.muted}`}>
                    Estimated emissions offset per trip based on sustainable transit and stay choices.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                  <p className="font-semibold text-teal-400 mb-1">⭐ Eco Score Breakdown</p>
                  <p className={tc.subtext}>
                    <code className="text-teal-300 break-words">Weighted from Transport, Stays, Activities & Food</code>
                  </p>
                  <p className={`mt-1 text-[11px] ${tc.muted}`}>
                    Updates dynamically from your saved trips, tags, and planned activities.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════ Trip List Section (Overview, My Trips, Eco Impact) ═══════════════ */}
          {(activeTab === 'overview' || activeTab === 'trips' || activeTab === 'sustainability') && (
            <div className="grid lg:grid-cols-3 gap-5 mb-8">
              {/* Recent / All Itineraries */}
              <div className="lg:col-span-2 min-w-0 glass-card p-4 sm:p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className={`text-lg font-bold ${tc.heading}`}>
                      {activeTab === 'trips' ? 'All Itineraries' : activeTab === 'sustainability' ? 'Top Eco Trips' : 'Recent Itineraries'}
                    </h3>
                    <p className={`text-xs mt-0.5 ${tc.subtext}`}>
                      {activeTab === 'sustainability' ? 'Trips with eco score ≥ 90' : 'Your travel plans'}
                    </p>
                  </div>
                  {activeTab === 'overview' && (
                    <button 
                      onClick={() => setActiveTab('trips')}
                      className="flex items-center gap-1.5 text-xs text-emerald-500 hover:text-emerald-400 font-medium transition-colors duration-300"
                    >
                      View All
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {displayTrips.length === 0 ? (
                    <div className="text-center py-8">
                      <Map className={`w-10 h-10 mx-auto mb-3 ${tc.muted}`} />
                      <p className={`text-sm ${tc.subtext}`}>
                        {searchQuery ? 'No trips match your search' : 'No trips yet — create your first trip!'}
                      </p>
                      {!searchQuery && (
                        <button onClick={() => setIsNewTripModalOpen(true)} className="btn-primary mt-4 text-sm">
                          <Plus className="w-4 h-4 inline mr-1" /> Create Trip
                        </button>
                      )}
                    </div>
                  ) : (
                    displayTrips.map((trip) => {
                      const TripIcon = iconMap[trip.image] || Globe;
                      return (
                        <div
                          key={trip.id}
                          onClick={() => setSelectedTripDetails(trip)}
                          className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl border transition-all duration-300 group cursor-pointer ${tc.cardBg} ${tc.cardBorder} ${tc.cardHoverBg} ${tc.cardHoverBorder}`}
                        >
                          <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                            {/* Real Destination Photo Thumbnail */}
                            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden flex-shrink-0 relative shadow-md group-hover:shadow-lg transition-all duration-300 border border-white/10">
                              <img
                                src={getDestinationImages(trip.destination)[0]}
                                alt={trip.destination}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                <h4 className={`text-sm font-semibold truncate max-w-full ${tc.heading}`}>{trip.destination}</h4>
                                {trip.state && (
                                  <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-600'}`}>
                                    {trip.state}
                                  </span>
                                )}
                                <div className="hidden sm:flex gap-1.5">
                                  {trip.tags.map((tag, i) => (
                                    <span key={i} className={`px-2 py-0.5 text-[10px] font-medium rounded-full ${isDark ? 'bg-white/5 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                                <span className={`flex items-center gap-1 text-xs ${tc.subtext}`}>
                                  <Clock className="w-3 h-3" />
                                  {trip.duration}
                                </span>
                                <span className={`text-xs ${tc.muted}`}>•</span>
                                <span className={`text-xs ${tc.subtext}`}>{trip.budget}</span>
                                <span className={`text-xs ${tc.muted}`}>•</span>
                                <span className={`text-xs ${tc.muted}`}>{trip.date}</span>
                                {trip.rating > 0 && (
                                  <>
                                    <span className={`text-xs ${tc.muted}`}>•</span>
                                    <span className="flex items-center gap-0.5 text-xs text-amber-500">
                                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                      {trip.rating}/5
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Eco Score + Actions */}
                          <div className="flex items-center justify-end gap-2 flex-shrink-0">
                            <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              trip.eco_score >= 95
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : trip.eco_score >= 90
                                ? 'bg-teal-500/10 text-teal-500'
                                : 'bg-cyan-500/10 text-cyan-500'
                            }`}>
                              <Leaf className="w-3 h-3" />
                              {trip.eco_score}
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingTrip(trip);
                              }}
                              className={`p-1.5 rounded-lg transition-all duration-200 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 ${isDark ? 'text-slate-400 sm:text-slate-600 hover:text-emerald-400 hover:bg-emerald-500/10' : 'text-slate-500 sm:text-slate-400 hover:text-emerald-500 hover:bg-emerald-50'}`}
                              title="Edit trip"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingTrip(trip);
                              }}
                              className={`p-1.5 rounded-lg transition-all duration-200 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 ${isDark ? 'text-slate-400 sm:text-slate-600 hover:text-red-400 hover:bg-red-500/10' : 'text-slate-500 sm:text-slate-400 hover:text-red-500 hover:bg-red-50'}`}
                              title="Delete trip"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <ArrowUpRight className={`w-4 h-4 group-hover:text-emerald-500 transition-colors duration-300 ${tc.muted}`} />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Upcoming Trips */}
              <div className="min-w-0 glass-card p-4 sm:p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className={`text-lg font-bold ${tc.heading}`}>Upcoming</h3>
                    <p className={`text-xs mt-0.5 ${tc.subtext}`}>Next adventures</p>
                  </div>
                  <Calendar className={`w-5 h-5 ${tc.subtext}`} />
                </div>

                <div className="space-y-4">
                  {upcomingTrips.length === 0 ? (
                    <div className="text-center py-8">
                      <Compass className={`w-10 h-10 mx-auto mb-3 ${tc.muted}`} />
                      <p className={`text-sm ${tc.subtext}`}>No upcoming trips planned</p>
                      <button onClick={() => setIsNewTripModalOpen(true)} className="btn-primary mt-4 text-sm">
                        <Plus className="w-4 h-4 inline mr-1" /> Plan One
                      </button>
                    </div>
                  ) : (
                    upcomingTrips.map((trip) => (
                      <div
                        key={trip.id}
                        onClick={() => setSelectedTripDetails(trip)}
                        className={`p-4 rounded-xl border transition-all duration-300 group cursor-pointer ${tc.cardBg} ${tc.cardBorder} hover:border-emerald-500/20 ${tc.cardHoverBg}`}
                      >
                        {/* Header with Photo Thumbnail */}
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 border border-white/10 shadow-sm">
                              <img
                                src={getDestinationImages(trip.destination)[0]}
                                alt={trip.destination}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className={`text-sm font-semibold truncate ${tc.heading}`}>{trip.destination}</h4>
                              <p className={`text-xs mt-0.5 ${tc.subtext}`}>{trip.date}</p>
                            </div>
                          </div>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider flex-shrink-0 ${
                            trip.status === 'confirmed'
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : 'bg-amber-500/10 text-amber-500'
                          }`}>
                            {trip.status}
                          </span>
                        </div>

                        {/* Details */}
                        <div className={`flex items-center gap-3 text-xs mb-3 ${tc.subtext}`}>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {trip.duration}
                          </span>
                          <span>{trip.budget}</span>
                          <span className="flex items-center gap-1 text-emerald-500">
                            <Leaf className="w-3 h-3" />
                            {trip.eco_score}
                          </span>
                        </div>

                        {/* Activities */}
                        <div className="flex flex-wrap gap-1.5">
                          {trip.activities.map((activity, j) => (
                            <span
                              key={j}
                              className={`px-2 py-0.5 text-[10px] font-medium rounded-full border ${isDark ? 'bg-white/5 text-slate-400 border-white/5' : 'bg-slate-50 text-slate-500 border-slate-200'}`}
                            >
                              {activity}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════ Quick Actions (Overview only) ═══════════════ */}
          {activeTab === 'overview' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {quickActions.map((action, i) => (
                <button
                  key={i}
                  onClick={action.action}
                  className={`glass-card p-5 transition-all duration-500 group text-left bg-gradient-to-br ${action.gradient} ${isDark ? 'hover:bg-white/[0.08]' : 'hover:shadow-lg'}`}
                >
                  <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                    <action.icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white drop-shadow-md">{action.label}</span>
                    <ArrowRight className="w-4 h-4 text-white/80 group-hover:text-white group-hover:translate-x-1 transition-all duration-300" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* ═══════════════ AI Insights Banner (Overview & Analytics) ═══════════════ */}
          {(activeTab === 'overview' || activeTab === 'analytics') && (
            <div className="glass-card p-6 sm:p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-60 h-60 bg-emerald-500/10 rounded-full blur-[80px]" />
              <div className="absolute bottom-0 left-10 w-40 h-40 bg-cyan-500/8 rounded-full blur-[60px]" />
              
              <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center shadow-lg flex-shrink-0">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className={`text-lg font-bold mb-1 ${tc.heading}`}>AI Travel Insight</h3>
                    <p className={`text-sm leading-relaxed max-w-lg ${tc.body}`}>
                      Based on your travel history, we recommend <span className="text-emerald-500 font-medium">Kerala, India</span> for 
                      your next trip — it aligns with your preference for eco-tourism and cultural experiences, 
                      with an estimated eco-score of <span className="text-emerald-500 font-medium">96</span>.
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => toast.info('AI recommendations coming soon!')}
                  className="btn-primary flex items-center gap-2 text-sm whitespace-nowrap flex-shrink-0"
                >
                  <Zap className="w-4 h-4" />
                  Explore This
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
      
      <NewTripModal 
        isOpen={isNewTripModalOpen} 
        onClose={() => setIsNewTripModalOpen(false)} 
        onTripCreated={handleTripCreated} 
      />

      <EditTripModal
        isOpen={!!editingTrip}
        trip={editingTrip}
        onClose={() => setEditingTrip(null)}
        onTripUpdated={handleTripUpdated}
      />

      <TripDetailsModal
        isOpen={!!selectedTripDetails}
        trip={selectedTripDetails}
        onClose={() => setSelectedTripDetails(null)}
        onBookingSuccess={handleTripUpdated}
      />

      <ConfirmDialog
        isOpen={!!deletingTrip}
        title="Delete Trip"
        message={`Are you sure you want to delete your trip to ${deletingTrip?.destination || 'this destination'}? This action cannot be undone.`}
        confirmLabel="Delete Trip"
        variant="danger"
        loading={deleteLoading}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingTrip(null)}
      />
    </div>
  );
}

export default Dashboard;
