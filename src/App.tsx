import React, { useState, useEffect } from 'react';
import { RouteInput } from './components/RouteInput';
import { RideOptionCard } from './components/RideOptionCard';
import { PriceTrends } from './components/PriceTrends';
import { RouteMap } from './components/RouteMap';
import { RideComparisonResult, RideOption } from './types';
import { 
  Car, 
  MapPin, 
  Clock, 
  SlidersHorizontal, 
  CloudRain, 
  Sun, 
  Moon,
  Cloud, 
  Sparkles, 
  ArrowUpDown, 
  ShieldCheck, 
  Info, 
  Leaf, 
  CheckCircle2, 
  X, 
  Navigation,
  Timer,
  ExternalLink,
  ChevronRight,
  TrendingDown,
  AlertCircle
} from 'lucide-react';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem('theme') as 'light' | 'dark') || 'light');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<RideComparisonResult | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string>('');
  const [errorText, setErrorText] = useState<string>('');
  
  // Filtering & Sorting
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'price_asc' | 'eta_asc' | 'duration_asc' | 'co2_desc'>('price_asc');
  
  // Interactive Flows
  const [selectedOption, setSelectedOption] = useState<RideOption | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [showRateBreakdown, setShowRateBreakdown] = useState(false);

  // Synchronize documentElement class list to propagate Tailwind CSS dark state
  useEffect(() => {
    const metaThemeColor = document.getElementById('theme-color-meta');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      if (metaThemeColor) metaThemeColor.setAttribute('content', '#020617'); // slate-950 background
    } else {
      document.documentElement.classList.remove('dark');
      if (metaThemeColor) metaThemeColor.setAttribute('content', '#f8fafc'); // slate-50 background
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Auto-search a preset location on startup for instant sensory feedback
  useEffect(() => {
    handleSearch("San Francisco, CA", "SFO Airport, CA");
  }, []);

  const handleSearch = async (origin: string, destination: string) => {
    setIsLoading(true);
    setErrorText('');
    setResult(null);
    setBookingSuccess(false);
    setSelectedOptionId('');
    setSelectedOption(null);

    try {
      const response = await fetch('/api/compare', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ origin, destination }),
      });

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const data: RideComparisonResult = await response.json();
      setResult(data);

      if (data.options && data.options.length > 0) {
        setSelectedOptionId(data.options[0].id);
        setSelectedOption(data.options[0]);
      }
    } catch (err: any) {
      console.error("Search failed:", err);
      setErrorText("We encountered an issue communicating with the AI dispatch server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Synchronize chosen option structure
  useEffect(() => {
    if (result && selectedOptionId) {
      const option = result.options.find(o => o.id === selectedOptionId);
      if (option) {
        setSelectedOption(option);
      }
    }
  }, [selectedOptionId, result]);

  // Filters match
  const filteredOptions = result 
    ? result.options.filter(opt => {
        if (selectedFilter === 'all') return true;
        return opt.tier.toLowerCase() === selectedFilter.toLowerCase();
      })
    : [];

  // Sorts match
  const sortedOptions = [...filteredOptions].sort((a, b) => {
    if (sortBy === 'price_asc') return a.price - b.price;
    if (sortBy === 'eta_asc') return a.etaPickupMinutes - b.etaPickupMinutes;
    if (sortBy === 'duration_asc') return a.durationMinutes - b.durationMinutes;
    if (sortBy === 'co2_desc') return (b.co2SavingsKg || 0) - (a.co2SavingsKg || 0);
    return 0;
  });

  const lowestPriceOption = result?.options.reduce((prev, curr) => prev.price < curr.price ? prev : curr, result.options[0]);
  const fastestPickupOption = result?.options.reduce((prev, curr) => prev.etaPickupMinutes < curr.etaPickupMinutes ? prev : curr, result.options[0]);

  const handleBookRide = () => {
    setIsBooking(true);
    setTimeout(() => {
      setIsBooking(false);
      setBookingSuccess(true);
    }, 2800);
  };

  const getWeatherIcon = (condition: string) => {
    const c = condition.toLowerCase();
    if (c.includes('rain') || c.includes('shower')) return <CloudRain className="w-5 h-5 text-indigo-400" />;
    if (c.includes('sun') || c.includes('clear')) return <Sun className="w-5 h-5 text-amber-500 animate-spin-slow" />;
    return <Cloud className="w-5 h-5 text-slate-400" />;
  };

  return (
    <div id="main-application-container" className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-indigo-100 dark:selection:bg-indigo-950 selection:text-indigo-900 dark:selection:text-indigo-200 pb-16 transition-colors duration-300">
      {/* Top Navigation Bar in Sleek Theme */}
      <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 shadow-xs dark:shadow-none px-6 sm:px-8 flex items-center justify-between shrink-0 transition-colors duration-300">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <div className="w-4 h-4 bg-white rounded-sm rotate-45"></div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">OmniRide</span>
                <span className="text-[10px] px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold rounded-full uppercase tracking-wider">Live Compare</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 text-xs text-slate-500 font-medium">
            <div className="hidden md:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 rounded-full text-slate-600 dark:text-slate-300">
              <Timer className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span>Wednesday Peak Factor: <strong className="text-slate-800 dark:text-slate-200 font-bold">08:40 AM</strong></span>
            </div>
            
            {/* Theme selector toggle switch */}
            <button
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              id="theme-toggle-button"
              className="p-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-all cursor-pointer flex items-center justify-center"
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4 text-slate-605" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
            </button>

            <div className="h-8 w-8 bg-slate-150 dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[11px] font-bold text-slate-600 dark:text-slate-300">US</div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6 lg:space-y-8">
        
        {/* Core Input Panel */}
        <RouteInput onSearch={handleSearch} isLoading={isLoading} />

        {/* Loading Indicator Spinner */}
        {isLoading && (
          <div id="main-loading-panel" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center shadow-sm flex flex-col items-center justify-center space-y-5">
            <div className="relative">
              <div className="w-14 h-14 border-4 border-slate-100 dark:border-slate-800 border-t-indigo-600 rounded-full animate-spin" />
              <Sparkles className="w-5 h-5 text-indigo-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">Interrogating Regional Networks...</h3>
              <p className="text-xs text-slate-400 dark:text-slate-505 mt-1.5 max-w-sm mx-auto leading-relaxed">Evaluating local traffic density, nearby satellites, and weather surcharges to find the lowest pricing.</p>
            </div>
          </div>
        )}

        {/* Error Flag Alert */}
        {errorText && (
          <div className="bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/50 rounded-xl p-4.5 text-red-800 dark:text-red-400 text-xs flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <p className="font-semibold">{errorText}</p>
          </div>
        )}

        {/* Results layout */}
        {result && !isLoading && (
          <div id="main-results-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT COLUMN: Map & Trends (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Dynamic Interactive SVG Map */}
              <RouteMap 
                origin={result.origin} 
                destination={result.destination} 
                serviceName={selectedOption?.service || 'Uber'} 
                durationMinutes={selectedOption?.durationMinutes || result.durationMinutes}
              />

              {/* Climate Impact and Weather surcharge summary */}
              <div id="weather-card" className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-705 rounded-xl">
                      {getWeatherIcon(result.weather.condition)}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-none">Microclimate Factors</span>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider mt-0.5">Atmospheric Weights</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 bg-amber-50 dark:bg-amber-950/35 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40 rounded-full">
                    +{result.weather.surchargePercent}% Surge Weight
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                  {result.weather.description} Current localized conditions record <b className="text-slate-800 dark:text-slate-200 font-bold">{result.weather.condition} ({result.weather.tempFahrenheit}°F)</b>.
                </div>
              </div>

              {/* Price Predictions Chart and advisor summary */}
              <PriceTrends 
                trends={result.trends} 
                selectedService={selectedOption?.service || 'Uber'} 
              />
            </div>
            {/* RIGHT COLUMN: Available Ride Options List & Sorters */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Toolbar: Category Filters and Sort toggles */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-5">
                {/* Category selectors */}
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-full overflow-x-auto w-full md:w-auto">
                  {['all', 'Economy', 'XL', 'Premium', 'Autonomous'].map((tier) => (
                    <button
                      key={tier}
                      onClick={() => setSelectedFilter(tier)}
                      className={`text-xs px-4 py-2 rounded-full font-bold transition-all cursor-pointer shrink-0 ${
                        selectedFilter === tier
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
                      }`}
                    >
                      {tier === 'all' ? 'All Classes' : tier}
                    </button>
                  ))}
                </div>

                {/* Sorter toggles */}
                <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
                  <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-widest hidden sm:inline">Sort:</span>
                  <div className="relative inline-flex items-center">
                    <span className="absolute left-3 pointer-events-none text-slate-400 dark:text-slate-500">
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="text-xs font-bold pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-slate-700 dark:text-slate-300 outline-none hover:border-slate-300 dark:hover:border-slate-600 focus:border-indigo-500 cursor-pointer appearance-none transition-all"
                    >
                      <option value="price_asc">Lowest Fare</option>
                      <option value="eta_asc">Closest Pickup</option>
                      <option value="duration_asc">Shortest Commute</option>
                      <option value="co2_desc">Carbon Savings</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Ride options stack */}
              <div id="ride-options-container" className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    Compared Rides ({sortedOptions.length} available)
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest text-right">
                    Baseline: {result.distanceMiles.toFixed(1)} miles
                  </span>
                </div>

                {sortedOptions.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center text-slate-450 dark:text-slate-505 text-xs font-medium">
                    No rides match this active category filter. Toggle classes or select and search again.
                  </div>
                ) : (
                  sortedOptions.map((opt) => (
                    <RideOptionCard 
                      key={opt.id}
                      option={opt}
                      isSelected={selectedOptionId === opt.id}
                      onSelect={(id) => setSelectedOptionId(id)}
                      isLowestPrice={opt.id === lowestPriceOption?.id}
                      isFastestPickup={opt.id === fastestPickupOption?.id}
                    />
                  ))
                )}
              </div>
              {/* Booking Checkout Drawer Detail Panel */}
              {selectedOption && (
                <div id="booking-checkout-panel" className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-md space-y-4 transition-all duration-300 relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-600 to-pink-500" />
                  
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Lock selected price</div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-tight mt-1">
                        {selectedOption.service} {selectedOption.name} Details
                      </h3>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] text-slate-450 dark:text-slate-500 font-bold uppercase tracking-widest">Guaranteed Fare</div>
                      <span className="text-2xl font-black text-slate-950 dark:text-slate-50">${selectedOption.price.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="space-y-0.5">
                      <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Driver ETA</div>
                      <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300">{selectedOption.etaPickupMinutes} mins away</div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Trip duration</div>
                      <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300">{selectedOption.durationMinutes} mins</div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Carbon Footprint</div>
                      <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-450 flex items-center gap-0.5">
                        <Leaf className="w-3 h-3 shrink-0 text-emerald-600" />
                        {selectedOption.co2SavingsKg ? `-${selectedOption.co2SavingsKg}kg` : '0kg'}
                      </div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Price Policy</div>
                      <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                        {selectedOption.surgeMultiplier > 1.05 ? `${selectedOption.surgeMultiplier}x Surge` : 'Standard'}
                      </div>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowRateBreakdown(true)}
                      className="flex-1 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-805 hover:border-slate-300 dark:hover:border-slate-705 text-slate-700 dark:text-slate-300 py-3 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Info className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      Fare Structure Breakdown
                    </button>

                    <button
                      type="button"
                      onClick={handleBookRide}
                      disabled={isBooking}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white py-3 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isBooking ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Acquiring Driver...
                        </>
                      ) : (
                        'Request Now'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Feature Overview section (shown when no results or on simple landing layout) */}
        {!result && !isLoading && (
          <div id="app-hero-welcome" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8.5 text-center max-w-4xl mx-auto shadow-sm space-y-6">
            <div className="mx-auto w-16 h-16 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center shadow-inner">
              <Car className="w-8 h-8" />
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-55 sm:text-3xl">Compare All Rides in Real Time</h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
                Skip the hassle of swapping back and forth between multiple ride sharing apps. Get aggregated pricing, ETAs, and surge trends in a single unified cockpit.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left border-t border-slate-150 dark:border-slate-800 pt-6">
              <div className="space-y-1.5">
                <span className="text-xs font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">01. Regional Coverage</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">Auto-switches providers by region. Uber & Lyft in the US, Bolt/Taxi in EU, Grab/Gojek in SE Asia.</p>
              </div>
              <div className="space-y-1.5">
                <span className="text-xs font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">02. Trend Forecast</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">Get a predictive analysis chart over the next 60 minutes. Know exactly when surges taper off to plan savings.</p>
              </div>
              <div className="space-y-1.5">
                <span className="text-xs font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">03. Guaranteed Lock</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">Review accurate rate breakdowns in detail including base mileage, dynamic peak surcharges, and rain parameters.</p>
              </div>
            </div>
          </div>
        )}

        {/* Breakdown Modal Overlay */}
        {showRateBreakdown && selectedOption && (
          <div className="fixed inset-0 bg-slate-950/45 dark:bg-slate-950/65 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6.5 shadow-xl relative animate-in fade-in zoom-in-95 duration-150">
              <button
                type="button"
                onClick={() => setShowRateBreakdown(false)}
                className="absolute top-4.5 right-4.5 text-slate-400 hover:text-slate-605 dark:hover:text-slate-200 p-1 rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
                    <Info className="w-5 h-5 text-indigo-600" />
                  </span>
                  <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">Fare Breakdown</h3>
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                  Detailed rate structure for your ride from <span className="text-slate-800 dark:text-slate-200 font-bold">{result?.origin.address}</span> to <span className="text-slate-800 dark:text-slate-200 font-bold">{result?.destination.address}</span>.
                </div>

                <div className="border-t border-b border-slate-150 dark:border-slate-800 py-4 space-y-3 font-semibold text-xs text-slate-605 dark:text-slate-400">
                  <div className="flex justify-between">
                    <span>Base Booking Fee</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold">$3.50</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Distance Charge ({selectedOption.distanceMiles.toFixed(1)} mi)</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold">${(selectedOption.distanceMiles * 1.80).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Duration Charge ({selectedOption.durationMinutes} mins)</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold">${(selectedOption.durationMinutes * 0.40).toFixed(2)}</span>
                  </div>
                  
                  {selectedOption.surgeMultiplier > 1.05 && (
                    <div className="flex justify-between text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-2 py-1.5 rounded border border-amber-100/50 dark:border-amber-900/50">
                      <span className="flex items-center gap-1 font-bold">
                        <Timer className="w-3.5 h-3.5" />
                        Peak Hour surge ({selectedOption.surgeMultiplier.toFixed(1)}x)
                      </span>
                      <span className="font-bold">
                        +${(selectedOption.basePrice * (selectedOption.surgeMultiplier - 1)).toFixed(2)}
                      </span>
                    </div>
                  )}

                  {result?.weather && result.weather.surchargePercent > 0 && (
                    <div className="flex justify-between text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 rounded border border-slate-100 dark:border-slate-800">
                      <span className="flex items-center gap-1">
                        <CloudRain className="w-3.5 h-3.5 text-indigo-400" />
                        Weather Surcharge ({result.weather.condition})
                      </span>
                      <span className="font-bold">
                         Included (+{result.weather.surchargePercent}%)
                      </span>
                    </div>
                  )}

                  {selectedOption.co2SavingsKg && selectedOption.co2SavingsKg > 0 ? (
                    <div className="flex justify-between text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-1.5 rounded border border-emerald-100/50 dark:border-emerald-900/50">
                      <span className="flex items-center gap-1 font-bold">
                        <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                        Green Incentive Subsidy
                      </span>
                      <span className="font-bold text-emerald-700">Matched Offsets</span>
                    </div>
                  ) : null}
                </div>

                <div className="flex justify-between items-baseline font-black text-sm text-slate-800 dark:text-slate-200">
                  <span>Estimated Total Fare</span>
                  <span className="text-lg text-slate-950 dark:text-slate-50">${selectedOption.price.toFixed(2)}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRateBreakdown(false)}
                  className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Booking success overlay */}
        {bookingSuccess && selectedOption && (
          <div className="fixed inset-0 bg-slate-950/45 dark:bg-slate-950/65 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6.5 shadow-xl relative animate-in fade-in zoom-in-95 duration-150 text-center space-y-5">
              <div className="mx-auto w-14 h-14 bg-emerald-50 dark:bg-emerald-950/20 rounded-full flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-slate-950 dark:text-slate-50">Ride Confirmed!</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">Your driver is moving to the pick-up location.</p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400 dark:text-slate-500">Provider:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{selectedOption.service} ({selectedOption.name})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 dark:text-slate-500">Estimated pickup:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{selectedOption.etaPickupMinutes} minutes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 dark:text-slate-500">Locked Price:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">${selectedOption.price.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-450 dark:text-slate-500 font-bold text-emerald-700 dark:text-emerald-450 flex items-center gap-1">
                    <Leaf className="w-3.5 h-3.5 text-emerald-600" /> Carbon Offset:
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-450">-{selectedOption.co2SavingsKg || 0.4} kg CO₂ saved</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setBookingSuccess(false)}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                >
                  Track progress on map
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
