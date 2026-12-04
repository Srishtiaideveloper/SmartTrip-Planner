import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { Loader } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, Eye, EyeOff, Globe, ArrowRight, Github, Chrome, User, Shield, AlertTriangle } from 'lucide-react';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '334229874026-v7d7ri61ibvub3tievkqtkqdnmcj54e5.apps.googleusercontent.com';

function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLimitError, setRateLimitError] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { login, register, googleLogin, isAuthenticated } = useAuth();
  const googleBtnRef = useRef(null);

  const redirectTarget = location.state?.from
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/dashboard';

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTarget]);

  // Initialize Google Identity Services
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleResponse,
        });
        googleBtnRef.current.innerHTML = '';
        const buttonWidth = Math.min(googleBtnRef.current.offsetWidth || 320, 400);
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'filled_black',
          size: 'large',
          width: buttonWidth,
          text: isLogin ? 'signin_with' : 'signup_with',
          shape: 'pill',
        });
      } catch (e) {
        console.warn('Google button render warning:', e);
      }
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    let script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onerror = () => {
        setGoogleError('Could not load Google Sign-In. Please use email and password.');
      };
      document.head.appendChild(script);
    }
    script.addEventListener('load', initGoogle);
    return () => script.removeEventListener('load', initGoogle);
  }, [isLogin]);

  const handleGoogleResponse = async (response) => {
    if (!response?.credential) {
      setGoogleError('Google Sign-In did not return a credential. Please try again.');
      return;
    }
    setIsSubmitting(true);
    setRateLimitError('');
    setGoogleError('');
    try {
      const timeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Sign-in timed out. Please try again.')), 15000)
      );
      await Promise.race([googleLogin(response.credential), timeout]);
      toast.success('Signed in with Google successfully! 🎉');
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const msg = err?.message || 'Google Sign-In failed. Please try email and password.';
      setGoogleError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setRateLimitError('');
  };

  // Auto-clear rate limit lockout after 60 seconds (matches backend 5/minute limiter)
  useEffect(() => {
    if (!rateLimitError) return;
    const timer = setTimeout(() => setRateLimitError(''), 60000);
    return () => clearTimeout(timer);
  }, [rateLimitError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setRateLimitError('');

    try {
      if (isLogin) {
        // ── Login ──
        await login(formData.email, formData.password);
        toast.success('Welcome back! Redirecting to dashboard...');
      } else {
        // ── Register ──
        if (!formData.name.trim()) {
          toast.error('Please enter your full name');
          setIsSubmitting(false);
          return;
        }
        await register(formData.name, formData.email, formData.password);
        toast.success('Account created successfully! Welcome aboard 🎉');
      }
      // Redirect to intended page (or dashboard) after short delay for toast visibility
      setTimeout(() => navigate(redirectTarget, { replace: true }), 800);
    } catch (err) {
      const message = err.message || 'Something went wrong. Please try again.';
      // Check for rate limit error (429) — backend allows 5 requests per minute
      if (err.status === 429) {
        setRateLimitError('Too many attempts. Please wait 1 minute before trying again.');
        toast.error('Rate limit exceeded — try again in 1 minute');
      } else {
        toast.error(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center relative overflow-hidden pt-20 pb-10">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-hero-gradient" />
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-[100px] animate-float" />
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-teal-500/8 rounded-full blur-[100px] animate-float animate-delay-500" />

        <div className="container-custom relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center max-w-6xl mx-auto">
            {/* Left: Branding */}
            <div className="hidden lg:block">
              <Link to="/" className="flex items-center gap-3 mb-8 group">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <Globe className="w-7 h-7 text-white" />
                </div>
                <span className="text-2xl font-bold">
                  Smart<span className="gradient-text">Trip</span>
                </span>
              </Link>

              <h1 className="text-4xl xl:text-5xl font-bold tracking-tight mb-6 leading-tight">
                Your Sustainable{' '}
                <span className="gradient-text">Travel Journey</span>{' '}
                Starts Here
              </h1>

              <p className="text-lg text-slate-400 leading-relaxed mb-8">
                Join thousands of conscious travelers who plan smarter and explore responsibly 
                with AI-powered itineraries.
              </p>

              <div className="space-y-4">
                {[
                  { icon: Shield, text: 'Secure JWT authentication with bcrypt hashing' },
                  { icon: Chrome, text: 'One-click Google OAuth sign-in' },
                  { icon: Globe, text: 'AI-powered eco-friendly itineraries' },
                  { icon: Shield, text: 'Rate-limited endpoints for security' },
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-4 h-4 text-emerald-400" />
                    </div>
                    <span className="text-sm text-slate-300">{feature.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Form */}
            <div className="w-full max-w-md mx-auto lg:mx-0">
              <div className="glass-card p-6 sm:p-8">
                {/* Form Toggle */}
                <div className="flex bg-white/5 rounded-xl p-1 mb-8">
                  <button
                    onClick={() => setIsLogin(true)}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                      isLogin
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => setIsLogin(false)}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                      !isLogin
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                {/* Heading */}
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-white mb-1">
                    {isLogin ? 'Welcome back' : 'Create your account'}
                  </h2>
                  <p className="text-sm text-slate-400">
                    {isLogin
                      ? 'Sign in to access your travel dashboard'
                      : 'Start your sustainable travel journey today'}
                  </p>
                </div>

                {/* Rate Limit / Google Auth Warning */}
                {(rateLimitError || googleError) && (
                  <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-red-500/10 border border-red-500/20">
                    <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
                    <p className="text-xs text-red-400">{rateLimitError || googleError}</p>
                  </div>
                )}

                {/* Google OAuth Button */}
                {GOOGLE_CLIENT_ID ? (
                  <div className="mb-6">
                    <div ref={googleBtnRef} className="w-full flex justify-center" />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <button
                      onClick={() => toast.info('Google OAuth: Set VITE_GOOGLE_CLIENT_ID in .env to enable')}
                      className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-all duration-300"
                    >
                      <Chrome className="w-4 h-4" />
                      Google
                    </button>
                    <button
                      onClick={() => toast.info('GitHub OAuth coming soon!')}
                      className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-all duration-300"
                    >
                      <Github className="w-4 h-4" />
                      GitHub
                    </button>
                  </div>
                )}

                {/* Divider */}
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex-1 h-px bg-white/10" />
                  <span className="text-xs text-slate-500 font-medium">OR CONTINUE WITH EMAIL</span>
                  <div className="flex-1 h-px bg-white/10" />
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Name Field (Sign Up only) */}
                  {!isLogin && (
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-slate-300 mb-2">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          id="name"
                          name="name"
                          type="text"
                          placeholder="Your full name"
                          value={formData.name}
                          onChange={handleChange}
                          className="input-field pl-11"
                          disabled={isSubmitting}
                        />
                      </div>
                    </div>
                  )}

                  {/* Email Field */}
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        className="input-field pl-11"
                        required
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  {/* Password Field */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label htmlFor="password" className="block text-sm font-medium text-slate-300">
                        Password
                      </label>
                      {isLogin && (
                        <button type="button" className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors">
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={handleChange}
                        className="input-field pl-11 pr-11"
                        required
                        minLength={6}
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {/* Password Strength Hint (Sign Up only) */}
                    {!isLogin && (
                      <p className="text-[11px] text-slate-500 mt-1.5">
                        Must be 6+ characters with at least one uppercase letter and one number.
                      </p>
                    )}
                  </div>

                  {/* Remember Me (Login only) */}
                  {isLogin && (
                    <div className="flex items-center gap-2">
                      <input
                        id="remember"
                        type="checkbox"
                        className="w-4 h-4 rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-emerald-500/20 focus:ring-offset-0"
                      />
                      <label htmlFor="remember" className="text-sm text-slate-400">
                        Remember me for 30 days
                      </label>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting || !!rateLimitError}
                    className="group w-full btn-primary flex items-center justify-center gap-2 py-3.5 text-base disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader variant="spinner" size="sm" color="text-white" />
                        <span>{isLogin ? 'Signing in...' : 'Creating account...'}</span>
                      </>
                    ) : (
                      <>
                        {isLogin ? 'Sign In' : 'Create Account'}
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
                      </>
                    )}
                  </button>
                </form>

                {/* Security Badge */}
                <div className="flex items-center justify-center gap-2 mt-4 p-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  <p className="text-[11px] text-slate-400">
                    Protected by JWT + bcrypt • Rate limited • HTTPS ready
                  </p>
                </div>

                {/* Optional Demo Credentials Hint (only when VITE_ENABLE_DEMO_LOGIN=true) */}
                {import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true' && (
                  <div className="mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-emerald-400 font-semibold">Demo Account</p>
                        <p className="text-[11px] text-slate-400">Use your configured local demo account</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            name: 'Demo User',
                            email: import.meta.env.VITE_DEMO_EMAIL || 'srishti@example.com',
                            password: import.meta.env.VITE_DEMO_PASSWORD || '',
                          });
                          toast.info('Demo email filled! Enter password and click Sign In.');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold transition-all border border-emerald-500/30 shadow-sm"
                      >
                        ⚡ Fill Email
                      </button>
                    </div>
                  </div>
                )}

                {/* Footer Text */}
                <p className="text-center text-xs text-slate-500 mt-6">
                  By continuing, you agree to our{' '}
                  <a href="#" className="text-emerald-400 hover:underline">Terms of Service</a>{' '}
                  and{' '}
                  <a href="#" className="text-emerald-400 hover:underline">Privacy Policy</a>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Login;
