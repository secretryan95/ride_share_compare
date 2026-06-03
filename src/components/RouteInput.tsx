import React, { useState } from 'react';
import { Search, MapPin, Navigation, Compass, Sparkles } from 'lucide-react';

interface RouteInputProps {
  onSearch: (origin: string, destination: string) => void;
  isLoading: boolean;
}

const POPULAR_PRESETS = [
  {
    city: "San Francisco",
    id: "sf",
    origin: "Downtown San Francisco, CA",
    destination: "SFO Airport Terminal 2, CA",
    badge: "Waymo Active",
    desc: "Autonomous comparison"
  },
  {
    city: "London",
    id: "london",
    origin: "Piccadilly Circus, London",
    destination: "Heathrow Airport Terminal 5",
    badge: "Bus Lanes",
    desc: "Black Cab comparison"
  },
  {
    city: "Singapore",
    id: "singapore",
    origin: "Marina Bay Sands, Singapore",
    destination: "Changi Airport Jewel, Singapore",
    badge: "Grab SuperApp",
    desc: "SE Asia specialized market"
  },
  {
    city: "New York",
    id: "ny",
    origin: "Times Square, New York, NY",
    destination: "JFK International Airport, NY",
    badge: "Peak Surge",
    desc: "Classic NY Commute"
  }
];

export const RouteInput: React.FC<RouteInputProps> = ({ onSearch, isLoading }) => {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (origin.trim() && destination.trim()) {
      onSearch(origin.trim(), destination.trim());
    }
  };

  const handlePresetSelect = (preset: typeof POPULAR_PRESETS[0]) => {
    setOrigin(preset.origin);
    setDestination(preset.destination);
    onSearch(preset.origin, preset.destination);
  };

  const handleGetCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setOrigin(`${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`);
          // Notify user
        },
        (error) => {
          console.error("Geolocation failed:", error);
          // Set a default high profile NY starting state
          setOrigin("40.7580, -73.9855 (My Location - New York)");
        }
      );
    } else {
      setOrigin("40.7580, -73.9855 (My Location - New York)");
    }
  };

  return (
    <div id="route-input-panel" className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <Compass className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 tracking-tight">Trip Details & Route</h2>
            <p className="text-xs text-slate-400 dark:text-slate-500">Plan comparisons with active regional congestion rates</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleGetCurrentLocation}
          className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 px-3 py-1.8 rounded-xl transition-all border border-indigo-100/40 dark:border-indigo-900/30 cursor-pointer"
        >
          <Navigation className="w-3.5 h-3.5" />
          My Location
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative flex flex-col lg:flex-row lg:items-center gap-4.5">
          
          {/* Unified vertical path connection effect container */}
          <div className="flex-1 relative flex flex-col md:flex-row gap-4">
            {/* Visual connecting line indicator for desktop screens */}
            <div className="hidden md:block absolute left-[5%] right-[5%] top-1/2 -translate-y-1/2 h-0.5 bg-dashed bg-slate-200 dark:bg-slate-800 pointer-events-none z-0" />
            
            {/* Pick up Input with beautiful locator node */}
            <div className="relative flex-1 z-10">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                <span className="w-2.5 h-2.5 rounded-full border-2 border-emerald-500 bg-white dark:bg-slate-900" />
              </span>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="Pickup reference or address..."
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold placeholder-slate-400 dark:placeholder-slate-500 text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 transition-all focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
                required
              />
            </div>

            {/* Destination Input with gorgeous destination node */}
            <div className="relative flex-1 z-10">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                <span className="w-2.5 h-2.5 rounded bg-rose-500" />
              </span>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Dropoff drop point or airport..."
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold placeholder-slate-400 dark:placeholder-slate-500 text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 transition-all focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
                required
              />
            </div>
          </div>

          {/* Compare Button */}
          <button
            type="submit"
            disabled={isLoading || !origin.trim() || !destination.trim()}
            className="w-full lg:w-auto bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white px-8 py-3.5 rounded-xl font-bold text-sm transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-60 flex items-center justify-center gap-2 shadow-sm shadow-indigo-100 dark:shadow-none cursor-pointer"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Compare Now
          </button>
        </div>
      </form>

      {/* Preset locations style tweaks */}
      <div className="mt-6 border-t border-slate-150 dark:border-slate-800 pt-5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Compare Core Test Sites (Different Regional Networks)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {POPULAR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetSelect(preset)}
              className="flex flex-col text-left p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-indigo-455 hover:bg-indigo-50/10 dark:hover:bg-indigo-950/20 hover:shadow-xs transition-all cursor-pointer group bg-white dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-1 mb-1.5 w-full">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {preset.city}
                </span>
                <span className="text-[9px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded font-bold uppercase tracking-wider">
                  {preset.badge}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 leading-normal line-clamp-2">{preset.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
