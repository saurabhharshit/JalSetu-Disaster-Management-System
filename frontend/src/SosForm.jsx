import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShieldAlert, MapPin, Send, CheckCircle2, Navigation } from 'lucide-react';

function SosForm({ onReturnToDashboard }) {
  const [formData, setFormData] = useState({
    reporterName: '',
    contactNumber: '',
    message: '',
    latitude: '',
    longitude: ''
  });

  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Auto-capture GPS coordinates on component mount
  useEffect(() => {
    captureLocation();
  }, []);

  const captureLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setLocationError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData(prev => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6)
        }));
        setIsLocating(false);
      },
      (error) => {
        console.error('Error fetching position:', error);
        setLocationError('Unable to auto-detect position. Standard coordinates applied.');
        // Fallback default coordinates (North Bihar flood zone center)
        setFormData(prev => ({
          ...prev,
          latitude: '26.1542',
          longitude: '85.8918'
        }));
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await axios.post('http://localhost:5000/api/sos', formData);
      setSubmitted(true);
    } catch (err) {
      console.error('Failed to transmit SOS:', err);
      alert('Network transmission failed. Please try calling emergency services directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
      {/* Header Banner */}
      <div className="w-full max-w-md text-center mb-6">
        <div className="inline-flex items-center justify-center bg-red-950/80 p-3 rounded-full border border-red-800 mb-3 animate-pulse">
          <ShieldAlert className="w-8 h-8 text-red-500" />
        </div>
        <h1 className="text-2xl font-black tracking-tight text-white">JalSetu - SOS Portal</h1>
        <p className="text-xs text-slate-400 mt-1">Emergency Flood Rescue & Disaster Response</p>
      </div>

      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
        {submitted ? (
          <div className="text-center py-6 space-y-4">
            <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto animate-bounce" />
            <h2 className="text-xl font-bold text-white">SOS Signal Dispatched!</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Your GPS coordinates and alert have been transmitted to the <strong>Darbhanga Disaster Control Room</strong>. Emergency teams have logged your request.
            </p>
            <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg text-left text-xs space-y-1 font-mono text-slate-400">
              <div>Name: <span className="text-slate-200">{formData.reporterName}</span></div>
              <div>Contact: <span className="text-slate-200">{formData.contactNumber}</span></div>
              <div>GPS: <span className="text-emerald-400">{formData.latitude}, {formData.longitude}</span></div>
            </div>
            <button
              onClick={() => {
                setSubmitted(false);
                setFormData({ reporterName: '', contactNumber: '', message: '', latitude: '', longitude: '' });
                captureLocation();
              }}
              className="w-full mt-4 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold py-2.5 rounded-lg border border-slate-700 transition"
            >
              Submit Another Report
            </button>
            {onReturnToDashboard && (
              <button
                onClick={onReturnToDashboard}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-2.5 rounded-lg transition"
              >
                Return to Control Dashboard
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Your Full Name / Identification</label>
              <input
                type="text"
                required
                placeholder="e.g. Ramesh Kumar"
                value={formData.reporterName}
                onChange={(e) => setFormData({ ...formData, reporterName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 text-sm rounded-lg p-3 text-white placeholder-slate-600 focus:border-red-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Contact Phone Number</label>
              <input
                type="tel"
                required
                placeholder="e.g. 9876543210"
                value={formData.contactNumber}
                onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 text-sm rounded-lg p-3 text-white placeholder-slate-600 focus:border-red-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Emergency Details / Needs</label>
              <textarea
                required
                rows={3}
                placeholder="e.g. Water entering home, 4 family members trapped on rooftop..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 text-sm rounded-lg p-3 text-white placeholder-slate-600 focus:border-red-500 focus:outline-none"
              />
            </div>

            {/* GPS Location Capture Container */}
            <div className="bg-slate-950 border border-slate-850 p-3 rounded-lg space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-red-400" /> Geolocation Coordinates
                </span>
                <button
                  type="button"
                  onClick={captureLocation}
                  className="text-cyan-400 hover:underline text-[11px] flex items-center gap-1"
                >
                  <Navigation className="w-3 h-3" /> Refresh GPS
                </button>
              </div>

              {isLocating ? (
                <div className="text-xs text-amber-400 animate-pulse font-mono">Fetching satellite position...</div>
              ) : (
                <div className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-300">
                  <div className="bg-slate-900 p-2 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">LAT</span>
                    {formData.latitude || 'N/A'}
                  </div>
                  <div className="bg-slate-900 p-2 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">LNG</span>
                    {formData.longitude || 'N/A'}
                  </div>
                </div>
              )}
              {locationError && <p className="text-[10px] text-amber-500 italic">{locationError}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isLocating}
              className="w-full bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-sm py-3 px-4 rounded-xl shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 transition-all mt-2"
            >
              {isSubmitting ? (
                "Broadcasting SOS Signal..."
              ) : (
                <>
                  <Send className="w-4 h-4" /> TRANSMIT DISTRESS ALERT
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {onReturnToDashboard && (
        <button
          onClick={onReturnToDashboard}
          className="mt-6 text-xs text-slate-500 hover:text-slate-300 transition underline"
        >
          Switch to Control Room View
        </button>
      )}
    </div>
  );
}

export default SosForm;