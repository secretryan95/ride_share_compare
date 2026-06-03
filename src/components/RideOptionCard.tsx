import React from 'react';
import { Clock, Users, ArrowRight, ShieldCheck, Zap, Info, Leaf, HelpCircle } from 'lucide-react';
import { RideOption, ServiceType } from '../types';

interface RideOptionCardProps {
  option: RideOption;
  isSelected: boolean;
  onSelect: (optionId: string) => void;
  isLowestPrice: boolean;
  isFastestPickup: boolean;
}

const BRAND_COLORS: Record<ServiceType, { bg: string, text: string, border: string, solid: string }> = {
  Uber: {
    bg: 'bg-slate-50',
    text: 'text-slate-900',
    border: 'border-slate-800',
    solid: '#000000'
  },
  Lyft: {
    bg: 'bg-pink-50',
    text: 'text-pink-600',
    border: 'border-pink-300',
    solid: '#FF00BF'
  },
  Bolt: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-300',
    solid: '#2EBF5C'
  },
  Waymo: {
    bg: 'bg-cyan-50',
    text: 'text-cyan-700',
    border: 'border-cyan-300',
    solid: '#00A896'
  },
  Taxi: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-300',
    solid: '#F1A80A'
  },
  Grab: {
    bg: 'bg-green-50',
    text: 'text-green-700',
    border: 'border-green-300',
    solid: '#00B159'
  },
  Cabify: {
    bg: 'bg-violet-50',
    text: 'text-violet-700',
    border: 'border-violet-300',
    solid: '#8000FF'
  }
};

export const RideOptionCard: React.FC<RideOptionCardProps> = ({ 
  option, 
  isSelected, 
  onSelect, 
  isLowestPrice,
  isFastestPickup
}) => {
  const colors = BRAND_COLORS[option.service] || BRAND_COLORS.Uber;

  // Calculate simulated arrival time on standard clocks
  const formatArrivalTime = (etaPickup: number, duration: number) => {
    const totalMinutesToAdd = etaPickup + duration;
    // Current simulated base time: Wednesday 8:40 AM
    const minutes = 40 + totalMinutesToAdd;
    let hour = 8 + Math.floor(minutes / 60);
    const minStr = String(minutes % 60).padStart(2, '0');
    const ampm = hour >= 12 ? 'PM' : 'AM';
    if (hour > 12) hour -= 12;
    return `${hour}:${minStr} ${ampm}`;
  };

  const hasSurge = option.surgeMultiplier > 1.05;

  return (
    <div 
      id={`ride-card-${option.id}`}
      className={`relative rounded-3xl border p-6 transition-all duration-300 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-5 ${
        isSelected 
          ? 'border-indigo-600 bg-indigo-50/20 shadow-md ring-2 ring-indigo-500/10 dark:border-indigo-500 dark:bg-indigo-950/20 dark:ring-indigo-500/20' 
          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900 hover:shadow-md shadow-xs dark:shadow-none'
      }`}
      onClick={() => onSelect(option.id)}
    >
      {/* Category Labels inside Card header */}
      <div className="absolute top-3 right-4 flex items-center gap-1.5 pointer-events-none">
        {isLowestPrice && (
          <span className="text-[10px] px-2.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-600 dark:text-emerald-400 rounded-full font-bold uppercase tracking-wider">
            Lowest price
          </span>
        )}
        {isFastestPickup && (
          <span className="text-[10px] px-2.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/45 text-indigo-600 dark:text-indigo-400 rounded-full font-bold uppercase tracking-wider">
            Fastest pickup
          </span>
        )}
      </div>

      <div className="flex items-start gap-4 flex-1">
        {/* Brand Rounded-2xl Visual Logo */}
        <div 
          className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border uppercase font-black text-sm relative tracking-wider shadow-xs dark:shadow-none"
          style={{ 
            backgroundColor: colors.solid === '#000000' ? '#111827' : colors.solid, 
            color: '#ffffff',
            borderColor: 'transparent'
          }}
        >
          {option.service.slice(0, 1)}
          <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-900 dark:bg-slate-950 border border-slate-800 dark:border-slate-850 flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
            {option.capacity}
          </span>
        </div>

        {/* Option Name & ETA pickup Details */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="text-[14px] font-bold text-slate-800 dark:text-slate-100">{option.name}</h3>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${colors.bg} dark:bg-slate-800 ${colors.text} dark:text-slate-300 border border-slate-100 dark:border-slate-700`}>
              {option.service}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              Pickup in <span className="text-slate-800 dark:text-slate-100 font-semibold">{option.etaPickupMinutes} mins</span>
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span>Duration: {option.durationMinutes} mins</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span>{option.distanceMiles.toFixed(1)} miles</span>
          </div>

          {/* Slogans, Benefits, or Features */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {option.co2SavingsKg && option.co2SavingsKg > 0 ? (
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold bg-emerald-50 dark:bg-emerald-955/20 text-emerald-800 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/40 px-1.5 py-0.5 rounded-md">
                <Leaf className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                -{option.co2SavingsKg.toFixed(1)}kg CO₂
              </span>
            ) : null}

            {option.specialBenefit ? (
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold bg-indigo-50/50 dark:bg-indigo-955/20 text-indigo-800 dark:text-indigo-400 border border-indigo-50 dark:border-indigo-900/40 px-1.5 py-0.5 rounded-md">
                <ShieldCheck className="w-2.5 h-2.5 text-indigo-500" />
                {option.specialBenefit}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Pricing and Action area */}
      <div className="flex flex-row items-center justify-between sm:justify-end gap-6 border-t border-slate-100 dark:border-slate-800 sm:border-0 pt-4 sm:pt-0">
        <div className="sm:text-right space-y-1">
          <div className="flex items-baseline gap-2 sm:justify-end">
            {hasSurge ? (
              <span className="text-sm text-slate-400 dark:text-slate-500 line-through font-medium">
                ${option.basePrice.toFixed(2)}
              </span>
            ) : null}
            <span className="text-3xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
              ${option.price.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 sm:justify-end flex-wrap">
            <span>Arrives: {formatArrivalTime(option.etaPickupMinutes, option.durationMinutes)}</span>
            {hasSurge ? (
              <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 px-1.5 py-0.5 rounded font-bold uppercase text-[9px]">
                <Zap className="w-2.5 h-2.5 fill-current" />
                {option.surgeMultiplier.toFixed(1)}x Surge
              </span>
            ) : (
              <span className="text-slate-400 dark:text-slate-500">Regular Rate</span>
            )}
          </div>
        </div>

        <button 
          id={`btn-select-${option.id}`}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(option.id);
          }}
          className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 shrink-0 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
            isSelected 
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100 dark:shadow-none' 
              : 'bg-slate-100 dark:bg-slate-855 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {isSelected ? 'Selected' : 'Select'}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
