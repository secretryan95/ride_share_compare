import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize the server-side Gemini client
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey || 'MOCK_KEY_FOR_DEV_OR_TEST',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// JSON Response Schema for ride comparisons that strictly matches /src/types.ts
const rideSchema = {
  type: Type.OBJECT,
  properties: {
    origin: {
      type: Type.OBJECT,
      properties: {
        address: { type: Type.STRING },
        lat: { type: Type.NUMBER },
        lng: { type: Type.NUMBER }
      },
      required: ["address", "lat", "lng"]
    },
    destination: {
      type: Type.OBJECT,
      properties: {
        address: { type: Type.STRING },
        lat: { type: Type.NUMBER },
        lng: { type: Type.NUMBER }
      },
      required: ["address", "lat", "lng"]
    },
    distanceMiles: { type: Type.NUMBER },
    durationMinutes: { type: Type.NUMBER },
    options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          service: { type: Type.STRING, description: "Must be: Uber, Lyft, Bolt, Waymo, Taxi, Grab, Cabify" },
          name: { type: Type.STRING },
          tier: { type: Type.STRING, description: "Must be: Economy, Premium, XL, Luxury, Autonomous" },
          price: { type: Type.NUMBER },
          basePrice: { type: Type.NUMBER },
          surgeMultiplier: { type: Type.NUMBER },
          etaPickupMinutes: { type: Type.NUMBER },
          durationMinutes: { type: Type.NUMBER },
          distanceMiles: { type: Type.NUMBER },
          capacity: { type: Type.INTEGER },
          co2SavingsKg: { type: Type.NUMBER },
          specialBenefit: { type: Type.STRING }
        },
        required: ["id", "service", "name", "tier", "price", "basePrice", "surgeMultiplier", "etaPickupMinutes", "durationMinutes", "distanceMiles", "capacity"]
      }
    },
    trends: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          serviceName: { type: Type.STRING },
          idealWaitMinutes: { type: Type.INTEGER },
          potentialSavings: { type: Type.NUMBER },
          adviceText: { type: Type.STRING },
          trendDirection: { type: Type.STRING, description: "Must be: up, down, stable" },
          points: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                timeOffsetMinutes: { type: Type.INTEGER },
                predictedPrice: { type: Type.NUMBER },
                surgeFactor: { type: Type.NUMBER }
              },
              required: ["timeOffsetMinutes", "predictedPrice", "surgeFactor"]
            }
          }
        },
        required: ["serviceName", "idealWaitMinutes", "potentialSavings", "adviceText", "trendDirection", "points"]
      }
    },
    weather: {
      type: Type.OBJECT,
      properties: {
        condition: { type: Type.STRING },
        tempFahrenheit: { type: Type.NUMBER },
        surchargePercent: { type: Type.NUMBER },
        description: { type: Type.STRING }
      },
      required: ["condition", "tempFahrenheit", "surchargePercent", "description"]
    },
    localTimeContext: { type: Type.STRING }
  },
  required: ["origin", "destination", "distanceMiles", "durationMinutes", "options", "trends", "weather", "localTimeContext"]
};

// POST Endpoint for Compare
app.post('/api/compare', async (req, res): Promise<any> => {
  const { origin, destination } = req.body;

  if (!origin || !destination) {
    return res.status(400).json({ error: 'Origin and destination are required' });
  }

  // Fallback to offline prediction if no API key is set
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
    console.warn("Using offline simulated estimations as GEMINI_API_KEY is not configured.");
    const fallbackData = generateSimulatedResponse(origin, destination);
    return res.json(fallbackData);
  }

  try {
    const systemPrompt = `You are a hyper-local transit advisor and real-time ride-share price predictor engine.
Your goal is to parse origin and destination queries, determine their geographical details of the route, and predict highly accurate ride pricing, ETA, and trend forecast.

Key Directives:
1. Local Time & Surge: Current date/time is Wednesday, June 3rd, 2026, 8:40 AM standard local time (morning commute peak hours!). Price estimations must realistically incorporate Wednesday rush-hour surge multipliers (typically 1.3x - 1.8x) for high-occupancy and standard tiers.
2. Regional Service Providers:
   - If the locations are in the USA (e.g., NY, SF, Austin): Compare standard and premium tiers for Uber, Lyft, and standard Yellow Taxi. Include 'Waymo' (Robotaxi Autonomous category) only if the city is San Francisco, Phoenix, Austin, or Los Angeles!
   - If Europe (e.g., London, Paris): Show Uber, Bolt, and standard Taxi/Cabs. If Paris or Madrid, show Cabify as well.
   - If Southeast Asia (e.g., Singapore, Indonesia): Show Grab, local metered taxi, etc.
   - Default fallback: Uber, Lyft, and Local Taxi.
3. Reasonable Math:
   - Economy: Base $3.00 + $1.80/mile + $0.40/minute * surge.
   - XL: Base $5.00 + $2.80/mile + $0.60/minute * surge. Capacity: 5-6 pax.
   - Premium: Base $7.50 + $3.80/mile + $0.80/minute * surge.
   - Autonomous: Waymo is generally $2.50 base + $1.70/mile + $0.35/minute, no surge or very low surge multiplier (e.g. 1.05x).
   - Taxi: Base $4.50 + $2.50/mile + $0.55/minute, flat regulated price with NO surge.
4. Trend Predictions points: Produce coordinates for time offset 0 (now), 15 mins, 30 mins, 45 mins, 60 mins. Since it is currently 8:40 AM peak, the prices will peak in 10-15 minutes and then systematically decline by 9:30 AM (50-60 mins offset). Provide an accurate 'idealWaitMinutes' recommendation to save money.
5. Location geocoding: Return legitimate latitude and longitude coordinates for both start/end positions based on standard maps database.
`;

    const userPrompt = `Compare rides from "${origin}" to "${destination}".
Analyze local conditions, distance, travel time, and Wednesday 8:40 AM commute activity. Calculate regional service providers. Determine a realistic local weather condition (e.g., soft rain, sunny, cloudy) and its surcharge impact on ETAs and price surge.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: rideSchema,
        temperature: 0.2, // low temperature for precise data matching
      }
    });

    if (!response.text) {
      throw new Error("Empty response from Gemini API");
    }

    const resultData = JSON.parse(response.text.trim());
    return res.json(resultData);

  } catch (error: any) {
    console.error("Gemini pricing generation error:", error);
    // Graceful fallback simulation in case of failure
    const fallbackData = generateSimulatedResponse(origin, destination);
    return res.json({
      ...fallbackData,
      _debug: "API error. Used high-fidelity fallback solver.",
      _error: error.message
    });
  }
});

// A high-fidelity fall-back mock function that simulates extremely authentic localized ride data
function generateSimulatedResponse(originStr: string, destStr: string): any {
  const isWaymoSF = originStr.toLowerCase().includes("sf") || originStr.toLowerCase().includes("san francisco") || destStr.toLowerCase().includes("sf") || destStr.toLowerCase().includes("san francisco");
  const isEurope = originStr.toLowerCase().includes("london") || originStr.toLowerCase().includes("paris") || destStr.toLowerCase().includes("london") || destStr.toLowerCase().includes("paris");
  const isAsia = originStr.toLowerCase().includes("singapore") || originStr.toLowerCase().includes("changi") || destStr.toLowerCase().includes("singapore");

  // Approximate lat longs based on search query or fallback to NY Centric
  let startLat = 40.7128, startLng = -74.0060;
  let endLat = 40.7829, endLng = -73.9654;
  let distanceMap = 6.4;
  let baseDuration = 18;

  if (isWaymoSF) {
    startLat = 37.7749; startLng = -122.4194;
    endLat = 37.6213; endLng = -122.3790; // SFO
    distanceMap = 14.2;
    baseDuration = 25;
  } else if (isEurope) {
    startLat = 51.5074; startLng = -0.1278; // London Piccadilly Circus
    endLat = 51.4700; endLng = -0.4543; // Heathrow Airport
    distanceMap = 17.5;
    baseDuration = 45;
  } else if (isAsia) {
    startLat = 1.3521; startLng = 103.8198;
    endLat = 1.3644; endLng = 103.9915; // Changi
    distanceMap = 21.0;
    baseDuration = 28;
  }

  // Base list of services
  const options = [];
  const weather = {
    condition: "Soft Rain",
    tempFahrenheit: 64,
    surchargePercent: 15,
    description: "Light showers are impacting the traffic speed by 8% and driving up ride demand by 15%."
  };

  const surge = 1.35; // Peak 8:40 AM commute surge factor

  if (isAsia) {
    // Grab & Local Taxi
    options.push(
      {
        id: "grab_share",
        service: "Grab" as const,
        name: "Grab Share",
        tier: "Economy" as const,
        price: Number(( (3.0 + distanceMap * 1.5 + baseDuration * 0.35) * surge * 1.15 ).toFixed(2)),
        basePrice: Number((3.0 + distanceMap * 1.5 + baseDuration * 0.35).toFixed(2)),
        surgeMultiplier: surge,
        etaPickupMinutes: 3,
        durationMinutes: baseDuration + 3,
        distanceMiles: distanceMap,
        capacity: 4,
        co2SavingsKg: 0.9,
        specialBenefit: "Shared Ride, Economical"
      },
      {
        id: "grab_car",
        service: "Grab" as const,
        name: "GrabCar Premium",
        tier: "Premium" as const,
        price: Number(( (6.0 + distanceMap * 2.8 + baseDuration * 0.50) * surge * 1.15 ).toFixed(2)),
        basePrice: Number((6.0 + distanceMap * 2.8 + baseDuration * 0.50).toFixed(2)),
        surgeMultiplier: surge,
        etaPickupMinutes: 5,
        durationMinutes: baseDuration,
        distanceMiles: distanceMap,
        capacity: 4,
        co2SavingsKg: 0,
        specialBenefit: "Top Premium Sedans"
      },
      {
        id: "local_metered",
        service: "Taxi" as const,
        name: "ComfortDelGro Taxi",
        tier: "Economy" as const,
        price: Number(( 4.5 + distanceMap * 2.0 + baseDuration * 0.45 + 3.5 /* Peak hour flat surcharge */ ).toFixed(2)),
        basePrice: Number((4.5 + distanceMap * 2.0 + baseDuration * 0.45).toFixed(2)),
        surgeMultiplier: 1.0,
        etaPickupMinutes: 4,
        durationMinutes: baseDuration,
        distanceMiles: distanceMap,
        capacity: 4,
        co2SavingsKg: 0.2,
        specialBenefit: "No Surge Pricing, Metered"
      }
    );
  } else if (isEurope) {
    // Uber, Bolt & Black Cab
    options.push(
      {
        id: "bolt_eco",
        service: "Bolt" as const,
        name: "Bolt Lite",
        tier: "Economy" as const,
        price: Number(( (2.5 + distanceMap * 1.6 + baseDuration * 0.35) * surge * 1.15 ).toFixed(2)),
        basePrice: Number((2.5 + distanceMap * 1.6 + baseDuration * 0.35).toFixed(2)),
        surgeMultiplier: surge,
        etaPickupMinutes: 2,
        durationMinutes: baseDuration,
        distanceMiles: distanceMap,
        capacity: 4,
        co2SavingsKg: 0.6,
        specialBenefit: "Affordable Hybrid Ride"
      },
      {
        id: "uber_x",
        service: "Uber" as const,
        name: "UberX Direct",
        tier: "Economy" as const,
        price: Number(( (3.0 + distanceMap * 1.8 + baseDuration * 0.40) * surge * 1.15 ).toFixed(2)),
        basePrice: Number((3.0 + distanceMap * 1.8 + baseDuration * 0.40).toFixed(2)),
        surgeMultiplier: surge,
        etaPickupMinutes: 4,
        durationMinutes: baseDuration,
        distanceMiles: distanceMap,
        capacity: 4,
        co2SavingsKg: 0.5,
        specialBenefit: "Clean Electric Vehicle"
      },
      {
        id: "london_black_cab",
        service: "Taxi" as const,
        name: "London Black Cab",
        tier: "Premium" as const,
        price: Number(( 6.0 + distanceMap * 2.8 + baseDuration * 0.60 ).toFixed(2)),
        basePrice: Number((6.0 + distanceMap * 2.8 + baseDuration * 0.60).toFixed(2)),
        surgeMultiplier: 1.0,
        etaPickupMinutes: 1,
        durationMinutes: baseDuration - 3, // Bus lanes permissions!
        distanceMiles: distanceMap,
        capacity: 6,
        co2SavingsKg: 0.3,
        specialBenefit: "Access to Bus Lanes, Quick Transit"
      }
    );
  } else {
    // Normal US default: Uber, Lyft, Waymo (optional), Taxi
    options.push(
      {
        id: "uber_x",
        service: "Uber" as const,
        name: "UberX Comfort",
        tier: "Economy" as const,
        price: Number(( (3.0 + distanceMap * 1.8 + baseDuration * 0.40) * surge * 1.15 ).toFixed(2)),
        basePrice: Number((3.0 + distanceMap * 1.8 + baseDuration * 0.40).toFixed(2)),
        surgeMultiplier: surge,
        etaPickupMinutes: 3,
        durationMinutes: baseDuration,
        distanceMiles: distanceMap,
        capacity: 4,
        co2SavingsKg: 0.4,
        specialBenefit: "Preferred Drivers"
      },
      {
        id: "lyft_standard",
        service: "Lyft" as const,
        name: "Lyft Standard",
        tier: "Economy" as const,
        price: Number(( (2.8 + distanceMap * 1.7 + baseDuration * 0.38) * (surge - 0.05) * 1.15 ).toFixed(2)),
        basePrice: Number((2.8 + distanceMap * 1.7 + baseDuration * 0.38).toFixed(2)),
        surgeMultiplier: surge - 0.05,
        etaPickupMinutes: 5,
        durationMinutes: baseDuration,
        distanceMiles: distanceMap,
        capacity: 4,
        co2SavingsKg: 0.4,
        specialBenefit: "Lyft Rewards Eligible"
      },
      {
        id: "uber_xl",
        service: "Uber" as const,
        name: "UberXL SUV",
        tier: "XL" as const,
        price: Number(( (5.0 + distanceMap * 2.8 + baseDuration * 0.60) * surge * 1.15 ).toFixed(2)),
        basePrice: Number((5.0 + distanceMap * 2.8 + baseDuration * 0.60).toFixed(2)),
        surgeMultiplier: surge,
        etaPickupMinutes: 6,
        durationMinutes: baseDuration,
        distanceMiles: distanceMap,
        capacity: 6,
        co2SavingsKg: 0,
        specialBenefit: "Large Spacious Luggage Capacity"
      }
    );

    if (isWaymoSF) {
      options.push({
        id: "waymo_rover",
        service: "Waymo" as const,
        name: "Waymo Autonomous",
        tier: "Autonomous" as const,
        price: Number(( (2.5 + distanceMap * 1.9 + baseDuration * 0.35) * 1.05 * 1.15 ).toFixed(2)),
        basePrice: Number((2.5 + distanceMap * 1.9 + baseDuration * 0.35).toFixed(2)),
        surgeMultiplier: 1.05,
        etaPickupMinutes: 7,
        durationMinutes: baseDuration + 2, // cautious driver programming
        distanceMiles: distanceMap,
        capacity: 4,
        co2SavingsKg: 1.2,
        specialBenefit: "100% Autonomous, All-Electric SUV"
      });
    }

    options.push({
      id: "yellow_meter_cab",
      service: "Taxi" as const,
      name: "City Yellow Cab",
      tier: "Economy" as const,
      price: Number(( 4.5 + distanceMap * 2.4 + baseDuration * 0.50 ).toFixed(2)),
      basePrice: Number((4.5 + distanceMap * 2.4 + baseDuration * 0.50).toFixed(2)),
      surgeMultiplier: 1.0,
      etaPickupMinutes: 4,
      durationMinutes: baseDuration,
      distanceMiles: distanceMap,
      capacity: 4,
      co2SavingsKg: 0.1,
      specialBenefit: "Flat Regulated Fare, Professional Driver"
    });
  }

  // Generate trends
  const trends = (["Uber", "Lyft", "Bolt", "Waymo", "Taxi", "Grab"] as any[]).map(serviceName => {
    const isRegulated = serviceName === "Taxi";
    const direction = isRegulated ? "stable" : ("down" as const);
    const idealWait = isRegulated ? 0 : 30;
    const baseP = 20.0 + distanceMap * 1.5;

    return {
      serviceName,
      idealWaitMinutes: idealWait,
      potentialSavings: isRegulated ? 0 : Number((baseP * (surge - 1.0)).toFixed(2)),
      adviceText: isRegulated 
        ? "Regulated metered taxi fares are fully stable right now. No wait required."
        : "Surge multipliers are at the morning commute peak. Starting 9:10 AM, demand and prices are predicted to decrease by 20%.",
      trendDirection: direction,
      points: [
        { timeOffsetMinutes: 0, predictedPrice: Number((baseP * (isRegulated ? 1.0 : surge)).toFixed(2)), surgeFactor: isRegulated ? 1.0 : surge },
        { timeOffsetMinutes: 15, predictedPrice: Number((baseP * (isRegulated ? 1.0 : surge - 0.08)).toFixed(2)), surgeFactor: isRegulated ? 1.0 : surge - 0.08 },
        { timeOffsetMinutes: 30, predictedPrice: Number((baseP * (isRegulated ? 1.0 : 1.05)).toFixed(2)), surgeFactor: isRegulated ? 1.0 : 1.05 },
        { timeOffsetMinutes: 45, predictedPrice: Number((baseP * (isRegulated ? 1.0 : 1.0)).toFixed(2)), surgeFactor: isRegulated ? 1.0 : 1.0 },
        { timeOffsetMinutes: 60, predictedPrice: Number((baseP * (isRegulated ? 1.0 : 1.0)).toFixed(2)), surgeFactor: isRegulated ? 1.0 : 1.0 },
      ]
    };
  });

  return {
    origin: { address: originStr, lat: startLat, lng: startLng },
    destination: { address: destStr, lat: endLat, lng: endLng },
    distanceMiles: distanceMap,
    durationMinutes: baseDuration,
    options: options.sort((a, b) => a.price - b.price),
    trends: trends.filter(t => options.some(o => o.service === t.serviceName)),
    weather,
    localTimeContext: "Wednesday 8:40 AM Commute"
  };
}

// Config for setting up the development Vite frontend server middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
