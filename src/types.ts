export type ServiceType = 'Uber' | 'Lyft' | 'Bolt' | 'Waymo' | 'Taxi' | 'Grab' | 'Cabify';

export interface LocationInfo {
  address: string;
  lat: number;
  lng: number;
}

export interface RideOption {
  id: string;
  service: ServiceType;
  name: string; // e.g., "UberX", "Lyft XL", "Bolt Comfort"
  tier: 'Economy' | 'Premium' | 'XL' | 'Luxury' | 'Autonomous';
  price: number;
  basePrice: number;
  surgeMultiplier: number; // e.g., 1.2
  etaPickupMinutes: number; // minutes for driver to arrive
  durationMinutes: number; // travel time
  distanceMiles: number;    // trip distance
  capacity: number;         // pax capacity
  co2SavingsKg?: number;    // CO2 savings vs combustion or solo
  specialBenefit?: string;  // e.g. "Free Wifi", "Top Rated Driver", "EV Select"
}

export interface PriceTrendPoint {
  timeOffsetMinutes: number; // 0, 15, 30, 45, 60
  predictedPrice: number;
  surgeFactor: number;
}

export interface TrendSummary {
  serviceName: ServiceType;
  idealWaitMinutes: number;
  potentialSavings: number;
  adviceText: string;
  trendDirection: 'up' | 'down' | 'stable';
  points: PriceTrendPoint[];
}

export interface WeatherImpact {
  condition: string; // e.g. "Rainy", "Sunny", "Cloudy", "Snowing"
  tempFahrenheit: number;
  surchargePercent: number; // e.g. 15 for 15% increase
  description: string;
}

export interface RideComparisonResult {
  origin: LocationInfo;
  destination: LocationInfo;
  distanceMiles: number;
  durationMinutes: number;
  options: RideOption[];
  trends: TrendSummary[];
  weather: WeatherImpact;
  localTimeContext: string;
}
