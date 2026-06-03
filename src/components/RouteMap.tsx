import React, { useEffect, useState } from 'react';
import { LocationInfo, ServiceType } from '../types';
import { Navigation, Compass, MapPin, Compass as CompassIcon, Radio } from 'lucide-react';

interface DriverMarker {
  id: string;
  x: number;
  y: number;
  rating: number;
  distance: number;
}

interface RouteMapProps {
  origin: LocationInfo;
  destination: LocationInfo;
  serviceName: ServiceType;
  durationMinutes: number;
}

export const RouteMap: React.FC<RouteMapProps> = ({ origin, destination, serviceName, durationMinutes }) => {
  // Animate the car along the road segment
  const [percent, setPercent] = useState(0);
  const [hoveredDriver, setHoveredDriver] = useState<DriverMarker | null>(null);
  const [drivers, setDrivers] = useState<DriverMarker[]>([]);

  // Coordinates on our 400x250 SVG viewport
  const padding = 50;
  const startX = padding;
  const startY = 200;
  const endX = 400 - padding;
  const endY = 50;

  useEffect(() => {
    // Generate mock drivers around origin for the selected service
    const mockDrivers: DriverMarker[] = [];
    const charCodeSum = serviceName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const numDrivers = (charCodeSum % 4) + 2; // 2 to 5 dynamic drivers 
    
    for (let i = 0; i < numDrivers; i++) {
        const seed = charCodeSum + i * 37;
        const angle = (seed * 13) % (Math.PI * 2);
        const radius = 25 + ((seed * 7) % 65); 
        
        const x = Math.max(20, Math.min(380, startX + Math.cos(angle) * radius));
        const y = Math.max(60, Math.min(230, startY + Math.sin(angle) * radius));
        
        mockDrivers.push({
            id: `${serviceName}-dr-${i}`,
            x,
            y,
            rating: 4.6 + ((seed % 40) / 100),
            distance: 1 + (seed % 7)
        });
    }
    setDrivers(mockDrivers);
    setHoveredDriver(null);
  }, [serviceName, startX, startY]);

  useEffect(() => {
    // Smooth looping animation for vehicle
    let frameId: number;
    let startTimestamp: number;
    // Speed varies slightly based on trip duration to show differences!
    const cycleDuration = Math.max(4000, Math.min(10000, durationMinutes * 250)); 

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = (timestamp - startTimestamp) % cycleDuration;
      setPercent(progress / cycleDuration);
      frameId = requestAnimationFrame(step);
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [durationMinutes, serviceName]);

  // Draw a curved path from left-bottom (S) to right-top (E)
  const pathD = `M ${startX} ${startY} C 150 210, 200 120, 220 90 C 240 60, 300 45, ${endX} ${endY}`;

  // Helper to find a point on a cubic bezier curve to animate the car
  // Standard Bezier formulation: B(t) = (1-t)^3*P0 + 3(1-t)^2*t*P1 + 3(1-t)*t^2*P2 + t^3*P3
  const getBezierPoint = (t: number) => {
    const p0 = { x: startX, y: startY };
    const p1 = { x: 150, y: 210 };
    const p2 = { x: 200, y: 120 };
    // coordinate intermediate step
    const p3 = { x: 220, y: 90 };
    const p4 = { x: 240, y: 60 };
    const p5 = { x: 300, y: 45 };
    const p6 = { x: endX, y: endY };

    // Simply interpolate along three main control nodes for a simplified curve
    if (t < 0.5) {
      const u = t * 2;
      const x = (1-u)*(1-u)*p0.x + 2*(1-u)*u*p1.x + u*u*p3.x;
      const y = (1-u)*(1-u)*p0.y + 2*(1-u)*u*p1.y + u*u*p3.y;
      return { x, y };
    } else {
      const u = (t - 0.5) * 2;
      const x = (1-u)*(1-u)*p3.x + 2*(1-u)*u*p5.x + u*u*p6.x;
      const y = (1-u)*(1-u)*p3.y + 2*(1-u)*u*p5.y + u*u*p6.y;
      return { x, y };
    }
  };

  const carPos = getBezierPoint(percent);

  // Get service color
  const getServiceHex = (service: ServiceType) => {
    switch (service) {
      case 'Uber': return '#000000';
      case 'Lyft': return '#FF00BF';
      case 'Bolt': return '#2EBF5C';
      case 'Waymo': return '#00A896';
      case 'Taxi': return '#F1A80A';
      case 'Grab': return '#00B159';
      case 'Cabify': return '#8000FF';
      default: return '#4F46E5';
    }
  };

  const serviceColor = getServiceHex(serviceName);

  // Determine traffic level based on time of day (mock logic)
  const currentHour = new Date().getHours();
  // Simulate high traffic during 7-9 and 16-18
  const isRushHour = (currentHour >= 7 && currentHour <= 9) || (currentHour >= 16 && currentHour <= 18);
  const trafficIntensity = isRushHour ? 0.6 : 0.2;

  return (
    <div id="visual-route-map-panel" className="bg-slate-900 rounded-3xl border border-slate-800 p-5 text-white flex flex-col justify-between h-[340px] relative overflow-hidden group shadow-md shadow-slate-950/25">
      {/* HUD display overlays */}
      <div className="absolute top-4 left-4 z-10 bg-slate-950/80 backdrop-blur-md rounded-xl p-3 border border-slate-800 text-left">
        <div className="flex items-center gap-1 text-[9px] font-black tracking-wider text-teal-400 uppercase">
          <Radio className="w-3.5 h-3.5 animate-pulse text-teal-400" />
          Active Route Radar
        </div>
        <div className="mt-1">
          <div className="text-xs font-bold text-slate-100 max-w-[170px] truncate">{origin.address}</div>
          <span className="text-[10px] text-slate-400">({origin.lat.toFixed(4)}, {origin.lng.toFixed(4)})</span>
        </div>
      </div>

      <div className="absolute top-4 right-4 z-10 bg-slate-950/80 backdrop-blur-md rounded-xl p-3 border border-slate-800 text-right">
        <span className="text-[9px] font-black tracking-wider text-rose-400 uppercase">Destination</span>
        <div className="mt-1">
          <div className="text-xs font-bold text-slate-100 max-w-[170px] truncate">{destination.address}</div>
          <span className="text-[10px] text-slate-400">({destination.lat.toFixed(4)}, {destination.lng.toFixed(4)})</span>
        </div>
      </div>

      {/* Grid Canvas backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-45 pointer-events-none" />

      {/* SVG Map Graphics */}
      <svg className="w-full h-full z-0 overflow-visible transition-colors" viewBox="0 0 400 250">
        {/* Gradients and Filters for Heatmap */}
        <defs>
          <radialGradient id="traffic-heat" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity={trafficIntensity} />
            <stop offset="50%" stopColor="#f59e0b" stopOpacity={trafficIntensity * 0.5} />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="traffic-moderate" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity={trafficIntensity * 0.7} />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Traffic Heatmap Overlays */}
        {isRushHour ? (
          <>
            <circle cx="150" cy="200" r="45" fill="url(#traffic-heat)" className="animate-pulse-slow" />
            <circle cx="210" cy="100" r="50" fill="url(#traffic-heat)" className="animate-pulse-slow" style={{ animationDelay: '1s' }} />
            <circle cx="300" cy="65" r="40" fill="url(#traffic-moderate)" className="animate-pulse-slow" style={{ animationDelay: '0.5s' }} />
          </>
        ) : (
          <>
            <circle cx="150" cy="200" r="30" fill="url(#traffic-moderate)" className="animate-pulse-slow" />
            <circle cx="210" cy="100" r="35" fill="url(#traffic-moderate)" className="animate-pulse-slow" style={{ animationDelay: '1s' }} />
          </>
        )}

        {/* Water River curves */}
        <path d="M -20 100 Q 100 80, 200 130 T 420 180" fill="none" stroke="#0f172a" strokeWidth="25" strokeLinecap="round" opacity="0.3" />
        <path d="M -20 100 Q 100 80, 200 130 T 420 180" fill="none" stroke="#1d4ed8" strokeWidth="8" strokeLinecap="round" opacity="0.15" />

        {/* Green Parks */}
        <rect x="250" y="80" width="80" height="40" rx="6" fill="#065f46" opacity="0.12" />
        <rect x="30" y="30" width="90" height="50" rx="8" fill="#065f46" opacity="0.08" />

        {/* Grid city streets */}
        {Array.from({ length: 6 }).map((_, i) => (
          <line key={`v-${i}`} x1={i * 70 + 20} y1={-20} x2={i * 70 + 40} y2={280} stroke="#334155" strokeWidth="0.5" opacity="0.15" />
        ))}
        {Array.from({ length: 5 }).map((_, i) => (
          <line key={`h-${i}`} x1={-20} y1={i * 50 + 25} x2={420} y2={i * 50 + 35} stroke="#334155" strokeWidth="0.5" opacity="0.15" />
        ))}

        {/* Shadow under main route curve */}
        <path d={pathD} fill="none" stroke="#020617" strokeWidth="7" strokeLinecap="round" opacity="0.5" />
        {/* Glow behind main route curve */}
        <path d={pathD} fill="none" stroke={serviceColor} strokeWidth="5" strokeLinecap="round" opacity="0.2" />
        {/* The main route curve line */}
        <path d={pathD} fill="none" stroke={serviceColor} strokeWidth="3" strokeLinecap="round" strokeDasharray="3,3" />

        {/* Pulsing origin background */}
        <circle cx={startX} cy={startY} r="18" fill={serviceColor} opacity="0.1" className="animate-pulse-slow" />
        <circle cx={startX} cy={startY} r="8" fill="#10b981" opacity="0.3" />
        <circle cx={startX} cy={startY} r="3" fill="#ffffff" />
        
        {/* Pulsing destination background */}
        <circle cx={endX} cy={endY} r="18" fill="#f43f5e" opacity="0.1" className="animate-pulse-slow" />
        <circle cx={endX} cy={endY} r="8" fill="#f43f5e" opacity="0.3" />
        <circle cx={endX} cy={endY} r="3" fill="#ffffff" />

        {/* Animated vehicle along road curve */}
        <g transform={`translate(${carPos.x}, ${carPos.y})`}>
          {/* Pulsing halo */}
          <circle cx="0" cy="0" r="12" fill={serviceColor} opacity="0.2" />
          {/* Vehicle Node */}
          <circle cx="0" cy="0" r="6" fill="#ffffff" stroke={serviceColor} strokeWidth="2.5" />
          {/* Moving arrow Direction */}
          <polygon points="-3,-1 3,-1 0,-5" fill={serviceColor} transform="rotate(35)" />
        </g>

        {/* Nearby Drivers Interactive Markers */}
        {drivers.map(driver => (
          <g 
            key={driver.id} 
            transform={`translate(${driver.x}, ${driver.y})`}
            onMouseEnter={() => setHoveredDriver(driver)}
            onMouseLeave={() => setHoveredDriver(null)}
            onClick={() => setHoveredDriver(hoveredDriver?.id === driver.id ? null : driver)}
            className="cursor-pointer transition-transform hover:scale-110"
          >
            {/* Transparent larger circle for easier touch/hover hitbox */}
            <circle cx="0" cy="0" r="16" fill="transparent" />
            <circle cx="0" cy="0" r="7" fill="#1e293b" />
            <circle cx="0" cy="0" r="4.5" fill={serviceColor} />
            <circle cx="0" cy="0" r="1.5" fill="#ffffff" />
          </g>
        ))}

        {/* Hover Tooltip Overlay for Driver */}
        {hoveredDriver && (
          <g transform={`translate(${hoveredDriver.x}, ${hoveredDriver.y - 12})`} className="pointer-events-none transition-all duration-200">
            {/* Tooltip Background with shadow */}
            <rect x="-42" y="-36" width="84" height="30" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="1" />
            
            {/* Tooltip pointer tail */}
            <path d="M -6 -7 L 6 -7 L 0 0 Z" fill="#0f172a" />
            <path d="M -6 -7 L 0 0 L 6 -7" fill="none" stroke="#334155" strokeWidth="1" />
            
            {/* Text content */}
            <text x="0" y="-22" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="bold">★ {hoveredDriver.rating.toFixed(2)}</text>
            <text x="0" y="-11" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="bold">{hoveredDriver.distance} min away</text>
          </g>
        )}
      </svg>

      {/* Compass metadata bottom overlays */}
      <div className="flex items-center justify-between z-10 mt-auto bg-slate-950/60 backdrop-blur-md rounded-xl p-3 border border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-slate-800 rounded-lg text-slate-300">
            <CompassIcon className="w-4 h-4 text-indigo-400 animate-spin-slow" />
          </div>
          <div className="text-left">
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tracking Vehicle</div>
            <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
              <span>{serviceName} Option Active</span>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: serviceColor }} />
            </div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Live ETA Factor</div>
          <div className="text-xs font-bold text-teal-400">
            {durationMinutes} min commute duration
          </div>
        </div>
      </div>
    </div>
  );
};
