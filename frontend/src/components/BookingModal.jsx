import { useState, useEffect } from 'react';
import {
  X, CheckCircle2, Calendar, Users, IndianRupee, MapPin, Sparkles, ShieldCheck,
  CreditCard, Smartphone, Building2, Download, Tag, Check, ArrowRight
} from 'lucide-react';
import { useToast } from './ui/Toast';
import { useTheme } from '../context/ThemeContext';
import { apiPost, apiPut } from '../services/api';
import { getDestinationImages } from '../services/destinationImages';

function getDefaultFutureDate(daysAhead = 14) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
}

/**
 * Interactive Demo Booking & Simulated Checkout Modal — Supports UPI, Cards, NetBanking, Coupon Codes & Receipt.
 */
export default function BookingModal({ isOpen, trip, onClose, onBookingSuccess }) {
  const toast = useToast();
  const { isDark } = useTheme();

  // Booking details
  const [passengers, setPassengers] = useState(2);
  const [travelDate, setTravelDate] = useState(() => getDefaultFutureDate(14));
  const [step, setStep] = useState(1); // 1: Details, 2: Payment, 3: Receipt

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState('upi'); // upi, card, netbanking
  const [upiId, setUpiId] = useState('user@okaxis');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8892');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('•••');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  // Coupon code
  const [coupon, setCoupon] = useState('');
  const [discountLabel, setDiscountLabel] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponApplied, setCouponApplied] = useState(false);

  // Processing state
  const [loading, setLoading] = useState(false);
  const [bookingRef, setBookingRef] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setCoupon('');
    setDiscountLabel('');
    setDiscountAmount(0);
    setCouponApplied(false);
    setTravelDate(trip?.travelDate || getDefaultFutureDate(14));
    setPassengers(trip?.passengers || 2);
    setBookingRef('STP-' + Math.floor(100000 + Math.random() * 900000));
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !trip) return null;

  // Calculate pricing
  const baseBudget = parseInt(String(trip.budget || '15000').replace(/[^0-9]/g, '')) || 15000;
  const totalPrice = baseBudget * (passengers / 2);
  const appliedDiscount = couponApplied ? Math.min(discountAmount, totalPrice) : 0;
  const finalPrice = Math.max(0, totalPrice - appliedDiscount);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const code = coupon.trim().toUpperCase();
    if (code === 'SMARTTRIP10' || code === 'WELCOME10') {
      setDiscountAmount(Math.round(totalPrice * 0.1));
      setDiscountLabel('10% OFF APPLIED');
      setCouponApplied(true);
      toast.success('🎉 Coupon Applied! 10% Discount added.');
    } else if (code === 'FIRSTTRIP') {
      if (totalPrice < 10000) {
        toast.error('FIRSTTRIP is valid on trips of ₹10,000 or more.');
        return;
      }
      setDiscountAmount(1500);
      setDiscountLabel('₹1,500 OFF APPLIED');
      setCouponApplied(true);
      toast.success('🎉 FIRSTTRIP Applied! ₹1,500 Discount added.');
    } else if (code === 'MONSOON20') {
      setDiscountAmount(Math.round(totalPrice * 0.2));
      setDiscountLabel('20% OFF APPLIED');
      setCouponApplied(true);
      toast.success('🎉 MONSOON20 Applied! 20% Discount added.');
    } else {
      toast.error('Invalid code. Try SMARTTRIP10, FIRSTTRIP, or MONSOON20');
    }
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Simulate checkout confirmation latency
      await new Promise(res => setTimeout(res, 1500));

      let resultTrip = trip;
      if (trip.id) {
        resultTrip = await apiPut(`/trips/${trip.id}`, { status: 'confirmed' });
      } else {
        // Save the trip only once payment is actually confirmed
        resultTrip = await apiPost('/trips', { ...trip, status: 'confirmed' });
      }

      setStep(3); // Receipt step
      toast.success(`Demo Booking Confirmed! Ref: ${bookingRef}`);
      onBookingSuccess?.(resultTrip);
    } catch (err) {
      toast.error(err.message || 'Payment processing failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">
              {step === 3 ? <CheckCircle2 className="w-6 h-6" /> : step === 2 ? '₹' : <Sparkles className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {step === 3 ? 'Demo Booking Receipt' : step === 2 ? 'Demo Checkout (Simulated)' : 'Book Trip & Stays'}
              </h3>
              <p className="text-xs text-slate-400">
                {step === 3 ? `Ref: ${bookingRef}` : step === 2 ? 'Simulated payment — no real charge' : 'Instant eco-friendly demo booking'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real Destination Banner Image */}
        {step !== 3 && (
          <div className="h-28 w-full rounded-xl overflow-hidden mb-4 border border-white/10 bg-slate-950">
            <img
              src={getDestinationImages(trip.destination)[0]}
              alt={trip.destination}
              className="w-full h-full object-cover brightness-90"
            />
          </div>
        )}

        {/* STEP 1: Trip & Passenger Details */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" /> Destination
                </span>
                <span className="text-sm font-bold text-white">{trip.destination}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Base Price (2 travelers)</span>
                <span className="text-sm font-bold text-emerald-400">₹{totalPrice.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  <Calendar className="w-3.5 h-3.5 inline mr-1 text-emerald-400" /> Date
                </label>
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  <Users className="w-3.5 h-3.5 inline mr-1 text-emerald-400" /> Travelers
                </label>
                <select
                  value={passengers}
                  onChange={(e) => setPassengers(parseInt(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs outline-none focus:border-emerald-500"
                >
                  {[1, 2, 3, 4, 5, 6].map(n => (
                    <option key={n} value={n}>{n} Person{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Promo Code Input */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Promo Code (e.g. SMARTTRIP10)"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                disabled={couponApplied}
                className="flex-1 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs outline-none uppercase"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={couponApplied || !coupon.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30 hover:bg-emerald-500/30 disabled:opacity-50"
              >
                {couponApplied ? 'Applied ✓' : 'Apply'}
              </button>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
              <span>Includes 100% Carbon Offset + Free Cancellation up to 24h</span>
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full btn-primary py-3 flex items-center justify-center gap-2 text-sm font-semibold shadow-lg shadow-emerald-500/25"
            >
              Proceed to Payment (₹{finalPrice.toLocaleString('en-IN')})
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 2: Interactive Demo Payment Gateway */}
        {step === 2 && (
          <form onSubmit={handleProcessPayment} className="space-y-4">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
              Demo checkout only — no real payment is processed. Do not enter real card or bank details.
            </div>
            {/* Amount Banner */}
            <div className="p-3 rounded-xl bg-gradient-to-r from-blue-600/20 to-emerald-600/20 border border-blue-500/30 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase text-slate-400 font-bold">Total Amount Payable</p>
                <p className="text-xl font-extrabold text-white">₹{finalPrice.toLocaleString('en-IN')}</p>
              </div>
              {couponApplied && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[11px] font-bold text-emerald-400">
                  {discountLabel}
                </span>
              )}
            </div>

            {/* Payment Methods */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">Select Payment Method</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'upi', label: 'UPI / GPay', icon: Smartphone },
                  { id: 'card', label: 'Card', icon: CreditCard },
                  { id: 'netbanking', label: 'Net Banking', icon: Building2 },
                ].map(m => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all text-xs font-medium ${
                        active
                          ? 'bg-blue-500/20 border-blue-500 text-blue-400 shadow-lg shadow-blue-500/10'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Inputs per payment method */}
            {paymentMethod === 'upi' && (
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
                <label className="block text-xs text-slate-300">Enter VPA / UPI ID</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. mobile@upi or name@okaxis"
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs outline-none focus:border-blue-500"
                  required
                />
                <div className="flex gap-2 pt-1">
                  {['GPay', 'PhonePe', 'Paytm', 'BHIM'].map(app => (
                    <span key={app} className="px-2 py-1 rounded bg-white/5 text-[10px] text-slate-400 border border-white/5">
                      {app}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {paymentMethod === 'card' && (
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">CVV</label>
                    <input
                      type="password"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs outline-none focus:border-blue-500"
                      maxLength={4}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'netbanking' && (
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
                <label className="block text-xs text-slate-300">Select Bank</label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs outline-none focus:border-blue-500"
                >
                  {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra'].map(b => (
                    <option key={b} value={b} className="bg-slate-900 text-white">{b}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl bg-white/5 text-slate-300 text-xs font-semibold hover:bg-white/10"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Processing Payment...
                  </>
                ) : (
                  <>
                    Pay ₹{finalPrice.toLocaleString('en-IN')} Now
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Instant Booking Receipt */}
        {step === 3 && (
          <div className="space-y-4 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <h4 className="text-xl font-extrabold text-white">Demo Booking Confirmed!</h4>
              <p className="text-xs text-slate-400 mt-1">Simulated checkout complete — your trip to {trip.destination} is saved.</p>
            </div>

            {/* Receipt Summary */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 text-left space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Booking Reference</span>
                <span className="font-mono text-emerald-400 font-bold">{bookingRef}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Travel Date</span>
                <span className="text-white">{travelDate}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Travelers</span>
                <span className="text-white">{passengers} Passengers</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Payment Method</span>
                <span className="text-white uppercase">{paymentMethod}</span>
              </div>
              <div className="border-t border-white/10 pt-2 flex justify-between font-bold text-sm text-white">
                <span>Total Paid</span>
                <span className="text-emerald-400">₹{finalPrice.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-3 rounded-xl bg-white/10 text-white font-semibold text-xs flex items-center justify-center gap-2 hover:bg-white/20"
              >
                <Download className="w-4 h-4" /> Download Receipt PDF
              </button>
              <button
                onClick={onClose}
                className="flex-1 btn-primary py-3 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
