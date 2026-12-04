import { useState } from 'react';
import { X, Share2, Copy, Check, Send, MessageCircle } from 'lucide-react';
import { useToast } from './ui/Toast';
import { useTheme } from '../context/ThemeContext';

export default function ShareTripModal({ isOpen, itinerary, shareParams, onClose }) {
  const toast = useToast();
  const { isDark } = useTheme();
  const [copied, setCopied] = useState(false);

  if (!isOpen || !itinerary) return null;

  const params = new URLSearchParams();
  if (itinerary.destination) params.set('dest', itinerary.destination);
  if (shareParams?.duration) params.set('days', String(shareParams.duration));
  if (shareParams?.budget) params.set('budget', String(shareParams.budget));
  if (shareParams?.travelStyle) params.set('style', shareParams.travelStyle);
  const shareUrl = `${window.location.origin}/plan?${params.toString()}`;
  const shareText = `✈️ Check out my AI Travel Plan for *${itinerary.destination}* on SmartTrip Planner!
📅 Duration: ${itinerary.duration}
💰 Budget: ${itinerary.budget_summary?.total || '₹15,000'}
🌱 Eco-Score: ${itinerary.eco_score}/100

Plan your trip here: ${shareUrl}`;

  const handleWhatsAppShare = () => {
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank');
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    toast.success('Shareable trip summary copied to clipboard!');
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />

      <div className="relative z-10 w-full max-w-sm bg-slate-900 border border-white/10 rounded-2xl shadow-2xl p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">Share Itinerary</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-400 mb-4">
          Share your AI-generated trip to <b>{itinerary.destination}</b> with travel buddies and family.
        </p>

        <div className="space-y-2.5">
          {/* WhatsApp Share Button */}
          <button
            onClick={handleWhatsAppShare}
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
          >
            <MessageCircle className="w-4 h-4 fill-white" />
            Share via WhatsApp
          </button>

          {/* Copy Link Button */}
          <button
            onClick={handleCopyLink}
            className="w-full py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs flex items-center justify-center gap-2"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied to Clipboard!' : 'Copy Share Link'}
          </button>
        </div>
      </div>
    </div>
  );
}
