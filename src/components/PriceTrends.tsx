import React, { useState } from 'react';
import { TrendSummary, PriceTrendPoint } from '../types';
import { Clock, TrendingDown, TrendingUp, HelpCircle, Check, Sparkles, ChevronRight, AlertCircle } from 'lucide-react';

interface PriceTrendsProps {
  trends: TrendSummary[];
  selectedService: string;
}

export const PriceTrends: React.FC<PriceTrendsProps> = ({ trends, selectedService }) => {
  // Find trend for specifically currently selected service, or fall back to the first available service trend
  const currentTrend = trends.find(t => t.serviceName.toLowerCase() === selectedService.toLowerCase()) || trends[0];
  const [activeService, setActiveService] = useState<string>(currentTrend ? currentTrend.serviceName : '');

  // Update active trend if selectedService changes or search changes active options
  const displayedTrend = trends.find(t => t.serviceName === (activeService || selectedService)) || currentTrend;

  if (!displayedTrend || !displayedTrend.points || displayedTrend.points.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 text-center">
        <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-500">No price trends data available for this market segment.</p>
      </div>
    );
  }

  const { serviceName, idealWaitMinutes, potentialSavings, adviceText, trendDirection, points } = displayedTrend;

  // Chart coordinate calculations for high fidelity SVG line graph
  const padding = 40;
  const chartHeight = 150;
  const chartWidth = 500;

  const prices = points.map(p => p.predictedPrice);
  const minPrice = Math.min(...prices) * 0.95; // give 5% padding under
  const maxPrice = Math.max(...prices) * 1.05; // give 5% padding above
  const priceRange = maxPrice - minPrice || 1;

  // Map data points [time, price] to [x, y] coordinates
  const svgPoints = points.map((pt, index) => {
    // Distribute X evenly across standard index
    const x = padding + (index / (points.length - 1)) * (chartWidth - padding * 2);
    // Y is inverted (0 is top of screen)
    const y = chartHeight - padding - ((pt.predictedPrice - minPrice) / priceRange) * (chartHeight - padding * 2);
    return { x, y, pt };
  });

  // Create SVG path string (cubic bezier smooth path if elements are more than 2, or standard lines)
  const pathString = svgPoints.reduce((acc, curr, index) => {
    if (index === 0) return `M ${curr.x} ${curr.y}`;
    // Simple line
    return `${acc} L ${curr.x} ${curr.y}`;
  }, '');

  // Fill area under the line path
  const areaPathString = `${pathString} L ${svgPoints[svgPoints.length - 1].x} ${chartHeight - padding} L ${svgPoints[0].x} ${chartHeight - padding} Z`;

  return (
    <div id="price-predictions-panel" className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 tracking-tight">Surge Pricing Forecast</h2>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">AI-predicted pricing based on nearby commuters and historical curves</p>
        </div>

        {/* Tab switcher across generated services */}
        <div className="flex flex-wrap gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-full border border-slate-200 dark:border-slate-700">
          {trends.map(t => (
            <button
              key={t.serviceName}
              onClick={() => setActiveService(t.serviceName)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                (activeService || selectedService) === t.serviceName
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
              }`}
            >
              {t.serviceName}
            </button>
          ))}
        </div>
      </div>

      {/* Advisory recommendations header */}
      <div className="p-5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-start gap-3.5">
        <div className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
          trendDirection === 'down' 
            ? 'bg-emerald-100/60 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400' 
            : trendDirection === 'up' 
            ? 'bg-rose-100/60 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400' 
            : 'bg-slate-200/60 dark:bg-slate-750 text-slate-600 dark:text-slate-400'
        }`}>
          {trendDirection === 'down' ? (
            <TrendingDown className="w-5 h-5 animate-bounce-short" />
          ) : trendDirection === 'up' ? (
            <TrendingUp className="w-5 h-5" />
          ) : (
            <Clock className="w-5 h-5" />
          )}
        </div>

        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2">
            <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
              {trendDirection === 'down' && idealWaitMinutes > 0 ? (
                `Smart advice: Wait ${idealWaitMinutes} minutes to save $${potentialSavings.toFixed(2)}!`
              ) : trendDirection === 'up' ? (
                `Surge alert: Prices are rising. Book immediately!`
              ) : (
                `Prices are stable. Book at your convenience.`
              )}
            </span>
            {trendDirection === 'down' && idealWaitMinutes > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded font-bold uppercase">
                Save {Math.round((potentialSavings / points[0].predictedPrice) * 100)}%
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-405 leading-relaxed font-medium">
            {adviceText}
          </p>
        </div>
      </div>

      {/* Interactive responsive SVG chart */}
      <div className="relative mt-2 border border-slate-100/50 dark:border-slate-800/80 rounded-xl p-4.5 bg-slate-50/20 dark:bg-slate-800/20">
        <div className="absolute top-2.5 right-3 flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse" />
          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Predictive Trend Chart ({displayedTrend.serviceName})</span>
        </div>

        <div className="w-full">
          {/* Responsive container hack */}
          <svg 
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-auto overflow-visible select-none rounded-lg"
          >
            {/* Grid references lines */}
            <line x1={padding} y1={padding} x2={chartWidth - padding} y2={padding} className="stroke-slate-100 dark:stroke-slate-800" strokeWidth="1" strokeDasharray="3,3" />
            <line x1={padding} y1={(chartHeight) / 2} x2={chartWidth - padding} y2={(chartHeight) / 2} className="stroke-slate-100 dark:stroke-slate-800" strokeWidth="1" strokeDasharray="3,3" />
            <line x1={padding} y1={chartHeight - padding} x2={chartWidth - padding} y2={chartHeight - padding} className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />

            {/* Infill area under price curve */}
            <path 
              d={areaPathString} 
              fill="url(#indigo-grad)" 
              opacity="0.1" 
            />

            {/* The Price Curve */}
            <path 
              d={pathString} 
              fill="none" 
              stroke="#4f46e5" 
              strokeWidth="2.5" 
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Gradient definition */}
            <defs>
              <linearGradient id="indigo-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" />
                <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* SVG Data node circles and labels */}
            {svgPoints.map((node, idx) => (
              <g key={idx} className="cursor-pointer group">
                <circle 
                  cx={node.x} 
                  cy={node.y} 
                  r="4.5" 
                  fill="#ffffff" 
                  stroke="#4f46e5" 
                  strokeWidth="2.5" 
                />
                
                {/* Micro Price badge over dots */}
                <text 
                  x={node.x} 
                  y={node.y - 12} 
                  textAnchor="middle" 
                  className="text-[10px] font-extrabold fill-slate-800 dark:fill-slate-200"
                >
                  ${node.pt.predictedPrice.toFixed(1)}
                </text>

                {/* X Axis coordinate flags */}
                <text 
                  x={node.x} 
                  y={chartHeight - padding + 18} 
                  textAnchor="middle" 
                  className="text-[10px] font-semibold fill-slate-500 dark:fill-slate-400"
                >
                  {node.pt.timeOffsetMinutes === 0 ? 'Now' : `+${node.pt.timeOffsetMinutes}m`}
                </text>

                {/* Surge Factor overlay text */}
                <text 
                  x={node.x} 
                  y={chartHeight - padding + 30} 
                  textAnchor="middle" 
                  className={`text-[8px] font-bold uppercase ${node.pt.surgeFactor > 1.05 ? 'fill-amber-600' : 'fill-slate-400 dark:fill-slate-500'}`}
                >
                  {node.pt.surgeFactor > 1.05 ? `${node.pt.surgeFactor}x` : '1.0x'}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
        <div className="p-3 bg-indigo-50/30 dark:bg-indigo-950/15 border border-indigo-100/50 dark:border-indigo-900/30 rounded-xl">
          <div className="text-[11px] font-bold text-indigo-800 dark:text-indigo-400 uppercase tracking-wide">Historical Baseline</div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Normal non-surge pricing is standardly 25-35% lower during off-peak slots (10:00 AM - 4:00 PM).</p>
        </div>
        <div className="p-3 bg-emerald-50/30 dark:bg-emerald-950/15 border border-emerald-100/50 dark:border-emerald-900/30 rounded-xl">
          <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wide">Congestion Markups</div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Surge multiplies dynamically based on nearby device density and weather delays in real time.</p>
        </div>
        <div className="p-3 bg-amber-50/30 dark:bg-amber-950/15 border border-amber-100/50 dark:border-amber-900/30 rounded-xl">
          <div className="text-[11px] font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wide">Guarantee Policy</div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Prices are locked for up to 5 minutes after selection. Drivers are matched from closest zones.</p>
        </div>
      </div>
    </div>
  );
};
