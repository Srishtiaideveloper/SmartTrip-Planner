import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { MapPinOff, Home, ArrowLeft } from 'lucide-react';

/**
 * 404 Not Found Page — shown for any unmatched route.
 * Professional design with navigation options.
 */
export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white transition-colors duration-300">
      <Navbar />

      <main className="pt-20 sm:pt-24 pb-12">
        <div className="container-custom flex flex-col items-center justify-center min-h-[65vh] text-center px-4">
          {/* Background glow */}
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-80 h-80 bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />

          {/* 404 Number */}
          <div className="relative z-10 mb-6">
            <span className="text-[120px] sm:text-[160px] font-black leading-none bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent opacity-20 select-none">
              404
            </span>
          </div>

          {/* Icon */}
          <div className="relative z-10 w-16 h-16 -mt-16 mb-6 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/10 flex items-center justify-center">
            <MapPinOff className="w-8 h-8 text-emerald-400" />
          </div>

          {/* Message */}
          <h1 className="relative z-10 text-2xl sm:text-3xl font-bold mb-3 dark:text-white text-slate-900">
            Page Not Found
          </h1>
          <p className="relative z-10 text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-md mb-8 leading-relaxed">
            Looks like this route doesn't exist. The page you're looking for may have been moved
            or the URL might be incorrect.
          </p>

          {/* Action buttons */}
          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-105 transition-all duration-300"
            >
              <Home className="w-4 h-4" />
              Go to Home
            </button>
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-sm font-medium hover:bg-slate-100 dark:hover:bg-white/5 transition-all duration-300"
            >
              <ArrowLeft className="w-4 h-4" />
              Go Back
            </button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
