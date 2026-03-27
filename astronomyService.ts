import { 
  Body, 
  SunPosition,
  GeoVector,
  Ecliptic,
  MakeTime
} from 'astronomy-engine';

const ARASI_NAMES = ["மேஷம்", "ரிஷபம்", "மிதுனம்", "கடகம்", "சிம்மம்", "கன்னி", "துலாம்", "விருச்சிகம்", "தனுசு", "மகரம்", "கும்பம்", "மீனம்"];
const GRAHA_NAMES: Record<string, string> = {
  Sun: "சூரி",
  Moon: "சந்",
  Mercury: "புத",
  Venus: "சுக்",
  Mars: "செவ்",
  Jupiter: "குரு",
  Saturn: "சனி"
};

export function getTodayKocharam(selectedDate?: Date) {
  const now = selectedDate || new Date();
  const time = MakeTime(now);
  
  // More precise Lahiri Ayanamsa (Chitra Paksha)
  // Reference: 23.85 degrees at J2000.0, rate of 50.27" per year
  const j2000 = new Date('2000-01-01T12:00:00Z');
  const diffDays = (now.getTime() - j2000.getTime()) / (1000 * 60 * 60 * 24);
  const ayanamsa = 23.850611 + (diffDays * 0.0001396); // 50.27" / 3600 / 365.25 per day

  const bodies = [
    { body: Body.Sun, name: "Sun" },
    { body: Body.Moon, name: "Moon" },
    { body: Body.Mercury, name: "Mercury" },
    { body: Body.Venus, name: "Venus" },
    { body: Body.Mars, name: "Mars" },
    { body: Body.Jupiter, name: "Jupiter" },
    { body: Body.Saturn, name: "Saturn" }
  ];

  const grahas = bodies.map(item => {
    let lon_tropical = 0;
    
    if (item.body === Body.Sun) {
      lon_tropical = SunPosition(time).elon;
    } else {
      // For Moon and planets, get geocentric ecliptic longitude
      // GeoVector(body, time, aberration)
      const vec = GeoVector(item.body, time, true);
      const ecl = Ecliptic(vec);
      lon_tropical = ecl.elon;
    }

    let lon = lon_tropical - ayanamsa;
    if (lon < 0) lon += 360;
    
    const rasiIdx = Math.floor(lon / 30) % 12;
    const deg = lon % 30;
    
    return {
      name: GRAHA_NAMES[item.name] || item.name,
      rasi: ARASI_NAMES[rasiIdx],
      deg: deg
    };
  });

  // Rahu and Ketu (Moon's Nodes)
  // Simplified Rahu (Mean Node) calculation
  const d = (now.getTime() - new Date('2000-01-01T12:00:00Z').getTime()) / (1000 * 60 * 60 * 24);
  let rahuLon = (300.466456 - 0.0529537222 * d) % 360;
  if (rahuLon < 0) rahuLon += 360;
  rahuLon -= ayanamsa;
  if (rahuLon < 0) rahuLon += 360;
  
  const rahuRasiIdx = Math.floor(rahuLon / 30) % 12;
  const rahuDeg = rahuLon % 30;
  
  grahas.push({
    name: "பாம்பு",
    rasi: ARASI_NAMES[rahuRasiIdx],
    deg: rahuDeg
  });

  // Ketu is exactly 180 degrees from Rahu
  let ketuLon = (rahuLon + 180) % 360;
  const ketuRasiIdx = Math.floor(ketuLon / 30) % 12;
  const ketuDeg = ketuLon % 30;
  
  grahas.push({
    name: "பாம்பு", // Both Rahu and Ketu are often called 'Paambu' in Jamakkol
    rasi: ARASI_NAMES[ketuRasiIdx],
    deg: ketuDeg
  });

  return {
    date: now.toLocaleDateString('ta-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    grahas
  };
}
