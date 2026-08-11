export interface DemographicsData {
  population: number;
  populationDensity: number; // per sq km
  households: number;
  literacyRate: number; // percentage
  maleFemaleRatio: string;
  urbanPercent: number; // percentage
  growthRate: number; // percentage
  employmentRate: number; // percentage
  avgHouseholdSize: number;
}

export interface Competitor {
  name: string;
  category: string;
  rating: number;
  reviews: number;
  distance: number; // km
  lat: number;
  lng: number;
  isOpenNow: boolean;
  busyness: "Low" | "Medium" | "High" | "Peak";
}

export interface RoadNetwork {
  widthMeters: number;
  nearestHighwayKm: number;
  busConnectivity: number; // 0-100
  railwayAccessKm: number;
  parkingScore: number; // 0-100
  walkability: number; // 0-100
  footfallEstimate: number; // people/hour
  trafficDensity: "Low" | "Medium" | "High" | "Extreme";
}

export interface EconomicIndicators {
  medianIncome: number; // INR/month
  commercialRentSqFt: number; // INR/sqft/month
  propertyPriceSqFt: number; // INR/sqft
  spendingCapacity: number; // 0-100
}

export interface EnvironmentalData {
  floodRisk: number; // 0-100
  airQualityIndex: number; // AQI
  disasterRisk: number; // 0-100
  averageRainfallMm: number;
}

export interface FinancialBreakdown {
  rentAdvance: number;
  interiorDesign: number;
  licenses: number;
  staffSalaries: number;
  marketing: number;
  workingCapital: number;
  totalInvestment: number;
}

export interface PredictionResult {
  suitabilityScore: number; // 0-100
  demandScore: number; // 0-100
  competitionScore: number; // 0-100
  predictedRevenueLakhs: number; // INR Lakhs / month
  riskScore: number; // 0-100
  confidence: number; // 0-100
  feasibilityLabel: "Excellent" | "Very Good" | "Average" | "Risky" | "Unsuitable";
  investmentBreakdown: FinancialBreakdown;
  roiMonths: number;
  demographics: DemographicsData;
  competitors: Competitor[];
  roadNetwork: RoadNetwork;
  economics: EconomicIndicators;
  environmental: EnvironmentalData;
  locationName: string;
  district: string;
  taluk: string;
  weightsApplied?: Record<string, number>;
  intermediateScores?: Record<string, number>;
  deductionText?: string;
  poiSummary?: Record<string, number>;  // e.g. { "Restaurant": 14, "Pharmacy": 3, "Bank": 5 }
  aiAnalysis?: {
    suitability_score?: number;
    competitor_analysis?: string;
    market_saturation?: string;
    population_opportunity?: string;
    traffic_opportunity?: string;
    accessibility_score?: number;
    swot_analysis?: {
      strengths: string[];
      weaknesses: string[];
      opportunities: string[];
      threats: string[];
    };
    expected_monthly_revenue?: string;
    estimated_initial_investment?: string;
    break_even_period?: string;
    risk_level?: string;
    top_5_business_recommendations?: string[];
    growth_potential?: number;
    final_recommendation?: string;
    executive_summary?: string;
    [key: string]: any;
  };
  categorized_pois?: Record<string, any[]>;
}

// Coordinate configurations for major Tamil Nadu cities to simulate realistic data
interface CityProfile {
  name: string;
  lat: number;
  lng: number;
  basePopulationDensity: number;
  baseIncome: number;
  baseRent: number;
  literacy: number;
  employment: number;
  floodBase: number;
}

const TAMIL_NADU_CITIES: CityProfile[] = [
  { name: "Chennai", lat: 13.0827, lng: 80.2707, basePopulationDensity: 26550, baseIncome: 45000, baseRent: 120, literacy: 90.1, employment: 78, floodBase: 65 },
  { name: "Coimbatore", lat: 11.0168, lng: 76.9558, basePopulationDensity: 10050, baseIncome: 38000, baseRent: 75, literacy: 89.2, employment: 82, floodBase: 15 },
  { name: "Madurai", lat: 9.9252, lng: 78.1198, basePopulationDensity: 8200, baseIncome: 28000, baseRent: 50, literacy: 83.5, employment: 72, floodBase: 35 },
  { name: "Trichy", lat: 10.7905, lng: 78.7047, basePopulationDensity: 6500, baseIncome: 26000, baseRent: 45, literacy: 85.1, employment: 75, floodBase: 40 },
  { name: "Salem", lat: 11.6643, lng: 78.1460, basePopulationDensity: 7100, baseIncome: 27000, baseRent: 40, literacy: 80.2, employment: 79, floodBase: 20 },
  { name: "Tirunelveli", lat: 8.7139, lng: 77.7567, basePopulationDensity: 5200, baseIncome: 22000, baseRent: 30, literacy: 82.4, employment: 70, floodBase: 45 },
  { name: "Vellore", lat: 12.9165, lng: 79.1325, basePopulationDensity: 6100, baseIncome: 25000, baseRent: 35, literacy: 79.8, employment: 74, floodBase: 30 },
  { name: "Hosur", lat: 12.7409, lng: 77.8253, basePopulationDensity: 4800, baseIncome: 32000, baseRent: 55, literacy: 81.5, employment: 84, floodBase: 10 },
  { name: "Erode", lat: 11.3410, lng: 77.7172, basePopulationDensity: 5500, baseIncome: 28000, baseRent: 40, literacy: 82.1, employment: 81, floodBase: 25 },
  { name: "Tiruppur", lat: 11.1085, lng: 77.3411, basePopulationDensity: 7800, baseIncome: 34000, baseRent: 60, literacy: 84.6, employment: 86, floodBase: 15 }
];

export interface AreaProfile {
  name: string;
  pincode: string;
  lat: number;
  lng: number;
  district: string;
  populationClass: "High" | "Medium" | "Low";
  populationCount: number;
  competitorBaseCount: number;
  baseRent: number;
  spendingCapacity: number;
  description: string;
}

export const TAMIL_NADU_AREAS: AreaProfile[] = [
  { name: "Gandhipuram", pincode: "641012", lat: 11.0183, lng: 76.9686, district: "Coimbatore", populationClass: "High", populationCount: 145000, competitorBaseCount: 12, baseRent: 95, spendingCapacity: 75, description: "Dense transit and commercial hub. Heavy footfall with high density of retail outlets." },
  { name: "RS Puram", pincode: "641002", lat: 11.0115, lng: 76.9443, district: "Coimbatore", populationClass: "High", populationCount: 92000, competitorBaseCount: 7, baseRent: 110, spendingCapacity: 85, description: "Premium residential and shopping district. High consumer spending power." },
  { name: "Adyar", pincode: "600020", lat: 13.0012, lng: 80.2565, district: "Chennai", populationClass: "High", populationCount: 180000, competitorBaseCount: 9, baseRent: 130, spendingCapacity: 90, description: "Highly affluent residential locality with strong commercial density and high walkability." },
  { name: "T. Nagar", pincode: "600017", lat: 13.0418, lng: 80.2341, district: "Chennai", populationClass: "High", populationCount: 250000, competitorBaseCount: 20, baseRent: 170, spendingCapacity: 80, description: "The commercial heart of Chennai. Extreme traffic density, massive retail footfall, high competitor saturation." },
  { name: "KK Nagar", pincode: "625020", lat: 9.9272, lng: 78.1483, district: "Madurai", populationClass: "Medium", populationCount: 78000, competitorBaseCount: 4, baseRent: 50, spendingCapacity: 65, description: "Well-planned residential area. Moderate competition with steady local customer base." },
  { name: "Simmakkal", pincode: "625001", lat: 9.9214, lng: 78.1235, district: "Madurai", populationClass: "High", populationCount: 110000, competitorBaseCount: 10, baseRent: 60, spendingCapacity: 55, description: "Traditional market center. Dense population with high demand for daily retail and hardware." },
  { name: "Thillai Nagar", pincode: "620018", lat: 10.8285, lng: 78.6853, district: "Trichy", populationClass: "High", populationCount: 95000, competitorBaseCount: 8, baseRent: 70, spendingCapacity: 75, description: "Key commercial and upscale residential zone. Very high demand for pharmacies, salons, and supermarkets." },
  { name: "Fairlands", pincode: "636016", lat: 11.6738, lng: 78.1396, district: "Salem", populationClass: "Medium", populationCount: 65000, competitorBaseCount: 3, baseRent: 45, spendingCapacity: 70, description: "Emerging retail and residential corridor. Excellent parking availability and low competitive pressure." },
  { name: "Peelamedu", pincode: "641004", lat: 11.0267, lng: 77.0102, district: "Coimbatore", populationClass: "High", populationCount: 120000, competitorBaseCount: 9, baseRent: 75, spendingCapacity: 80, description: "Educational and IT hub. Massive student and young professional population drives cafes, gyms, and pharmacies." },
  { name: "Velachery", pincode: "600042", lat: 12.9815, lng: 80.2185, district: "Chennai", populationClass: "High", populationCount: 210000, competitorBaseCount: 13, baseRent: 120, spendingCapacity: 85, description: "Rapidly growing residential-commercial mix. Strong demand from tech professionals, moderate flood risk." }
];

// Helper to calculate distance in km using Haversine formula
export function getHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Generate competitor business names
const COMPETITOR_NAMES: Record<string, string[]> = {
  "Restaurant": ["A2B Adyar Ananda Bhavan", "Thalappakatti Biriyani", "Hotel Saravana Bhavan", "Junior Kuppanna", "Sree Annapoorna", "Dindigul Thalappakatti", "SS Hyderabad Biryani", "Anjappar Chettinad"],
  "Pharmacy": ["Apollo Pharmacy", "MedPlus Pharmacy", "Thulasi Pharmacy", "Wellness Pharmacy", "Kovai Medicals", "Sree Balaji Chemist", "Netmeds Store", "Bharath Medicals"],
  "Salon": ["Naturals Salon", "Green Trends", "Toni & Guy", "Limelite Salon", "Loreal Professional", "Bounce Salon", "Essensuals", "Trends Hair & Beauty"],
  "Supermarket": ["Reliance Smart", "More Supermarket", "D-Mart", "Pazhamudir Nilayam", "Nilgiri's", "Heritage Fresh", "Kovai Pazhamudir", "Nilgiris 1905"],
  "Gym": ["Gold's Gym", "Anytime Fitness", "Talwalkars", "Slam Fitness", "Snap Fitness", "Cult.fit Center", "Power House Gym", "Oxygen Fitness"],
  "Bakery": ["Iyengar Bakery", "Cake Bee", "French Loaf", "CK's Bakery", "Wangs Kitchen Bakery", "Sri Krishna Sweets", "Adyar Bakery", "Warm Oven"],
  "Hospital": ["Apollo Hospitals", "Fortis Malar", "MIOT Hospitals", "KG Hospital", "Ganga Hospital", "KMCH", "Kauvery Hospital", "SIMS Hospital"],
  "Textile Shop": ["Pothys", "The Chennai Silks", "RMKV", "Nalli Silks", "Saravana Stores", "Kalyan Silks", "Sree Kumaran Thangamaligai Textiles", "Sri Ganapathy Silks"],
  "Hardware Store": ["Asian Paints Dealer", "Ultratech Cement Agency", "Supreme Pipes Hardware", "Sri Balaji Hardware", "Kovai Hardwares", "Royal Tools & Hardware", "Jindal Steel Depot", "Classic Electricals & Hardware"],
  "Coffee Shop": ["Cafe Coffee Day", "Starbucks Coffee", "The Coffee Bean", "Kumbakonam Degree Coffee", "Leo Coffee", "Narasu's Coffee", "Madras Coffee House", "Leo Coffee Outlet"],
  "EV Charging Station": ["Tata Power EZ Charge", "Zeon Charging Station", "Jio-bp Pulse", "Ather Grid Station", "Scharge Station", "Shell Recharge", "Relux EV Station", "Plugin Charging"]
};

// Main function to run geospatial simulation and predict local business potential
export function predictLocation(
  lat: number,
  lng: number,
  category: string,
  budgetINR: number
): PredictionResult {
  // 1. Find the closest city profile in Tamil Nadu
  let closestCity = TAMIL_NADU_CITIES[0];
  let minDistance = getHaversineDistance(lat, lng, closestCity.lat, closestCity.lng);

  for (let i = 1; i < TAMIL_NADU_CITIES.length; i++) {
    const dist = getHaversineDistance(lat, lng, TAMIL_NADU_CITIES[i].lat, TAMIL_NADU_CITIES[i].lng);
    if (dist < minDistance) {
      minDistance = dist;
      closestCity = TAMIL_NADU_CITIES[i];
    }
  }

  // Find if there is a matching specific area profile within 1.5km
  let matchedArea: AreaProfile | null = null;
  let minAreaDist = 9999;
  for (const area of TAMIL_NADU_AREAS) {
    const dist = getHaversineDistance(lat, lng, area.lat, area.lng);
    if (dist < 1.5 && dist < minAreaDist) {
      minAreaDist = dist;
      matchedArea = area;
    }
  }

  // 2. Adjust characteristics based on distance (closer to city center = denser, more expensive, higher income)
  const decayFactor = Math.max(0.05, Math.exp(-minDistance / 15)); 
  const isRural = decayFactor < 0.2;

  // Demographics Generation
  const populationDensity = matchedArea 
    ? Math.round(matchedArea.populationCount / 12.5)
    : Math.round(closestCity.basePopulationDensity * (0.3 + 0.7 * decayFactor));
    
  const population = matchedArea
    ? matchedArea.populationCount
    : Math.round(populationDensity * 3.14 * 4); // population in a 2km radius (~12.5 sq.km)
    
  const avgHouseholdSize = +(4.0 + (1.0 - decayFactor) * 0.8).toFixed(1);
  const households = Math.round(population / avgHouseholdSize);
  const literacyRate = +(closestCity.literacy - (1.0 - decayFactor) * 8).toFixed(1);
  const employmentRate = +(closestCity.employment - (1.0 - decayFactor) * 6).toFixed(1);
  const maleFemaleRatio = "982/1000";
  const urbanPercent = Math.round(decayFactor * 100);
  const growthRate = +(1.2 + decayFactor * 1.8).toFixed(1);

  const demographics: DemographicsData = {
    population,
    populationDensity,
    households,
    literacyRate,
    maleFemaleRatio,
    urbanPercent,
    growthRate,
    employmentRate,
    avgHouseholdSize
  };

  // Economic Indicators
  const medianIncome = matchedArea
    ? Math.round(closestCity.baseIncome * (matchedArea.spendingCapacity / 80))
    : Math.round(closestCity.baseIncome * (0.4 + 0.6 * decayFactor));
    
  const commercialRentSqFt = matchedArea
    ? matchedArea.baseRent
    : Math.round(closestCity.baseRent * (0.3 + 0.7 * decayFactor));
    
  const propertyPriceSqFt = Math.round(commercialRentSqFt * 120 * (0.9 + Math.random() * 0.2));
  
  const spendingCapacity = matchedArea
    ? matchedArea.spendingCapacity
    : Math.round(decayFactor * 60 + 30 + (Math.random() * 10 - 5));

  const economics: EconomicIndicators = {
    medianIncome,
    commercialRentSqFt,
    propertyPriceSqFt,
    spendingCapacity: Math.min(100, Math.max(10, spendingCapacity))
  };

  // Environmental Data
  const floodRisk = Math.round(closestCity.floodBase + (Math.random() * 20 - 10));
  const airQualityIndex = Math.round(45 + (1.0 - Math.exp(-populationDensity/8000)) * 120 + Math.random() * 15);
  const disasterRisk = Math.round(15 + decayFactor * 15 + Math.random() * 10);
  const averageRainfallMm = Math.round(950 + (Math.random() * 200 - 100));

  const environmental: EnvironmentalData = {
    floodRisk: Math.min(100, Math.max(0, floodRisk)),
    airQualityIndex,
    disasterRisk: Math.min(100, Math.max(0, disasterRisk)),
    averageRainfallMm
  };

  // Road Network / Accessibility
  const nearestHighwayKm = +(0.2 + (1 - decayFactor) * 12 + Math.random() * 1.5).toFixed(1);
  const busConnectivity = Math.round(decayFactor * 70 + 25 + Math.random() * 5);
  const railwayAccessKm = +(1.5 + (1 - decayFactor) * 35 + Math.random() * 5).toFixed(1);
  const parkingScore = Math.round(40 + (1 - decayFactor) * 45 + Math.random() * 15);
  const walkability = Math.round(45 + decayFactor * 45 + Math.random() * 10);
  
  let trafficDensity: "Low" | "Medium" | "High" | "Extreme" = "Medium";
  if (decayFactor > 0.8) trafficDensity = "Extreme";
  else if (decayFactor > 0.5) trafficDensity = "High";
  else if (decayFactor < 0.2) trafficDensity = "Low";

  const footfallEst = Math.round((populationDensity * 0.05) + (trafficDensity === "Extreme" ? 800 : trafficDensity === "High" ? 450 : 180));

  const roadNetwork: RoadNetwork = {
    widthMeters: Math.round(6 + decayFactor * 18 + Math.random() * 4),
    nearestHighwayKm,
    busConnectivity: Math.min(100, busConnectivity),
    railwayAccessKm,
    parkingScore: Math.min(100, parkingScore),
    walkability: Math.min(100, walkability),
    footfallEstimate: footfallEst,
    trafficDensity
  };

  // Competitor Simulation (Dynamic DBScan / Proximity Simulation)
  const competitorBaseCount = matchedArea
    ? matchedArea.competitorBaseCount
    : isRural ? 1 : Math.round(3 + decayFactor * 7);
    
  const competitors: Competitor[] = [];
  const namesPool = COMPETITOR_NAMES[category] || ["Local Merchant", "Standard Shop", "Market Express"];
  
  for (let i = 0; i < competitorBaseCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = +(0.1 + Math.random() * 2.4 * (1.2 - decayFactor)).toFixed(2);
    
    // Calculate simulated lat/lng offset
    const latOffset = (distance / 111) * Math.sin(angle);
    const lngOffset = (distance / (111 * Math.cos(lat * Math.PI / 180))) * Math.cos(angle);
    
    const compName = namesPool[i % namesPool.length] + (i >= namesPool.length ? ` (Branch ${Math.floor(i / namesPool.length) + 1})` : "");
    const rating = +(3.8 + Math.random() * 1.1).toFixed(1);
    const reviews = Math.round(Math.pow(10, 1 + Math.random() * 2.5));
    const busynessPool: ("Low" | "Medium" | "High" | "Peak")[] = ["Low", "Medium", "High", "Peak"];
    const busyness = busynessPool[Math.floor(Math.random() * busynessPool.length)];

    competitors.push({
      name: compName,
      category,
      rating: Math.min(5.0, rating),
      reviews,
      distance,
      lat: +(lat + latOffset).toFixed(6),
      lng: +(lng + lngOffset).toFixed(6),
      isOpenNow: Math.random() > 0.15,
      busyness
    });
  }

  // AI Inference & Mathematical Modeling
  
  // 1. Demand Score Calculation
  const demandBase = (populationDensity / 25000) * 40 + (spendingCapacity * 0.4) + (walkability * 0.2);
  const demandScore = Math.round(Math.min(100, Math.max(15, demandBase + (Math.random() * 10 - 5))));

  // 2. Competition Score Calculation
  let competitionScore = 0;
  if (competitors.length > 0) {
    const avgRating = competitors.reduce((acc, curr) => acc + curr.rating, 0) / competitors.length;
    const proximityWeight = competitors.reduce((acc, curr) => acc + (1.0 / (curr.distance + 0.1)), 0);
    const rawComp = (competitors.length * 8) + (avgRating * 5) + (proximityWeight * 4);
    competitionScore = Math.round(Math.min(100, Math.max(10, rawComp)));
  } else {
    competitionScore = 15; // default low competition
  }

  // 3. Risk Score Calculation
  const rentAffordabilityRisk = Math.max(0, (commercialRentSqFt * 1500) - (budgetINR * 0.03)) / 1000; // Rent is too high for budget
  const environmentalRisk = floodRisk * 0.3 + airQualityIndex * 0.1;
  const competitionRisk = competitionScore * 0.3;
  const demandRisk = (100 - demandScore) * 0.3;
  
  const riskScore = Math.round(Math.min(95, Math.max(5, environmentalRisk + competitionRisk + demandRisk + rentAffordabilityRisk + (Math.random() * 10 - 5))));

  // 4. Monthly Revenue Prediction (in Lakhs INR)
  let businessMultiplier = 1.0;
  if (category === "Supermarket") businessMultiplier = 4.5;
  else if (category === "Hospital") businessMultiplier = 8.0;
  else if (category === "Textile Shop") businessMultiplier = 3.5;
  else if (category === "Pharmacy") businessMultiplier = 2.0;
  else if (category === "Restaurant") businessMultiplier = 2.8;
  else if (category === "Gym") businessMultiplier = 1.5;
  else if (category === "Salon") businessMultiplier = 1.2;
  else if (category === "Bakery") businessMultiplier = 1.0;
  else if (category === "Hardware Store") businessMultiplier = 2.5;
  else if (category === "Coffee Shop") businessMultiplier = 1.8;
  else if (category === "EV Charging Station") businessMultiplier = 1.6;

  const baseRevenue = (footfallEst * 0.05) * (spendingCapacity / 100) * (medianIncome / 30000) * businessMultiplier;
  const competitionPenalty = 1.0 - (competitionScore / 250); // competition reduces revenue
  const predictedRevenueLakhs = +(Math.max(0.5, baseRevenue * competitionPenalty * (0.85 + Math.random() * 0.3))).toFixed(2);

  // 5. Financial Investment Breakdown
  const storeSizeSqFt = category === "Supermarket" ? 3000 : category === "Hospital" ? 5000 : category === "Textile Shop" ? 2500 : 1200;
  const monthlyRent = Math.round(storeSizeSqFt * commercialRentSqFt);
  
  const rentAdvance = monthlyRent * 6; // 6 months deposit
  const interiorDesign = Math.round(storeSizeSqFt * (category === "Hospital" ? 250 : category === "Salon" ? 200 : 150));
  const licenses = category === "Hospital" ? 150000 : category === "Pharmacy" ? 60000 : 30000;
  const staffSalaries = Math.round(monthlyRent * 0.8);
  const marketing = Math.round(budgetINR * 0.05);
  const workingCapital = Math.round(monthlyRent * 3); // 3 months operating cash

  const totalInvestment = rentAdvance + interiorDesign + licenses + staffSalaries + marketing + workingCapital;
  
  const investmentBreakdown: FinancialBreakdown = {
    rentAdvance,
    interiorDesign,
    licenses,
    staffSalaries,
    marketing,
    workingCapital,
    totalInvestment
  };

  // 6. ROI / Break-even Period (Months)
  let profitMargin = 0.15; // standard 15%
  if (category === "Salon" || category === "Gym") profitMargin = 0.35; // high service margins
  else if (category === "Pharmacy" || category === "Bakery" || category === "Coffee Shop") profitMargin = 0.25;
  else if (category === "Supermarket") profitMargin = 0.08;

  const monthlyNetProfit = (predictedRevenueLakhs * 100000) * profitMargin;
  let roiMonths = 0;
  if (monthlyNetProfit > 0) {
    roiMonths = +(totalInvestment / monthlyNetProfit).toFixed(1);
  } else {
    roiMonths = 99; // infinite
  }

  // Adjust ROI to a realistic range
  roiMonths = Math.min(60, Math.max(6, roiMonths));

  // 7. Weighted Location Suitability Score (0-100)
  const targetBudgetScore = budgetINR >= totalInvestment ? 100 : Math.round((budgetINR / totalInvestment) * 100);
  
  const suitabilityBase = 
    (demandScore * 0.30) + 
    ((100 - competitionScore) * 0.20) + 
    ((populationDensity / 15000) * 15 * 10) + // capped population density weight
    (roadNetwork.walkability * 0.10) + 
    (economics.spendingCapacity * 0.10) + 
    ((100 - riskScore) * 0.10) +
    (targetBudgetScore * 0.05);

  const suitabilityScore = Math.round(Math.min(98, Math.max(10, suitabilityBase)));

  // Confidence of the AI prediction (depends on distance to closest city hub where data is reliable)
  const confidence = Math.round(98 - (minDistance / 50) * 15);

  // Feasibility labels
  let feasibilityLabel: "Excellent" | "Very Good" | "Average" | "Risky" | "Unsuitable" = "Average";
  if (suitabilityScore >= 85) feasibilityLabel = "Excellent";
  else if (suitabilityScore >= 70) feasibilityLabel = "Very Good";
  else if (suitabilityScore >= 50) feasibilityLabel = "Average";
  else if (suitabilityScore >= 35) feasibilityLabel = "Risky";
  else feasibilityLabel = "Unsuitable";

  // Simulate Location names based on Tamil Nadu grid
  const locationName = matchedArea
    ? `${matchedArea.name} (Pincode: ${matchedArea.pincode})`
    : minDistance < 1.0 
      ? `${closestCity.name} City Center`
      : minDistance < 5.0 
        ? `Urban Extension, ${closestCity.name}`
        : `${closestCity.name} District Rural Hub`;

  const mockAiAnalysis = {
    suitability_score: suitabilityScore,
    competitor_analysis: competitors.length > 0
      ? `There are ${competitors.length} competitors within the target radius. The competitor density is moderate.`
      : `Zero direct competitors detected in the immediate area. This presents a blue ocean market entry opportunity.`,
    market_saturation: competitors.length > 5 ? "High Saturation" : competitors.length > 0 ? "Medium Saturation" : "Low Saturation",
    population_opportunity: `Strong demographic footprint scan near coordinates. Local population is estimated at ${demographics.population.toLocaleString()} with decent purchasing capacity.`,
    traffic_opportunity: `Commuter flow is supported by local transit nodes. Pedestrian density is estimated at ${roadNetwork.footfallEstimate} per hour.`,
    accessibility_score: suitabilityScore - 5,
    swot_analysis: {
      strengths: [
        `Strong consumer demand for ${category} in the local market.`,
        "Optimal foot traffic location with favorable access.",
        "High literacy and demographic stability."
      ],
      weaknesses: [
        "Initial customer acquisition overhead.",
        "Sensitivity to local rental premium rates.",
        "Vulnerability to seasonal pedestrian flow changes."
      ],
      opportunities: [
        "Untapped market gaps in local service delivery.",
        "Digital marketing expansion and loyalty programs.",
        "Partnerships with surrounding local hubs and offices."
      ],
      threats: [
        "Potential new entrants in the same commercial zone.",
        "Economic adjustments impacting discretionary spends.",
        "Shifts in local transport or pedestrian corridors."
      ]
    },
    expected_monthly_revenue: `₹${predictedRevenueLakhs.toFixed(1)}L /mo`,
    estimated_initial_investment: `₹${(totalInvestment / 100000).toFixed(1)}L`,
    break_even_period: `${Math.round(roiMonths)} months`,
    risk_level: suitabilityScore >= 70 ? "Low" : suitabilityScore >= 42 ? "Medium" : "High",
    top_5_business_recommendations: [
      `Launch premium ${category} services to establish brand presence.`,
      "Optimize pricing strategy to appeal to the local demographic.",
      "Implement geofenced digital advertising to capture local customers.",
      "Establish corporate partnerships with nearby offices and institutions.",
      "Create a customer feedback loop to align service standards."
    ],
    growth_potential: suitabilityScore + 3,
    final_recommendation: `Establishing a ${category} at this location is highly viable. Focus on strategic branding and marketing.`,
    executive_summary: `Feasibility check indicates high viability for establishing a ${category}. The local market exhibits strong target indicators.`
  };

  return {
    suitabilityScore,
    demandScore,
    competitionScore,
    predictedRevenueLakhs,
    riskScore,
    confidence: Math.max(65, confidence),
    feasibilityLabel,
    investmentBreakdown,
    roiMonths,
    demographics,
    competitors,
    roadNetwork,
    economics,
    environmental,
    locationName,
    district: matchedArea ? matchedArea.district : closestCity.name,
    taluk: matchedArea ? `${matchedArea.name} Area` : `${closestCity.name} Taluk`,
    aiAnalysis: mockAiAnalysis
  };
}
