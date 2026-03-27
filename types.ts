export interface SunriseSunsetData {
  m: string;
  f: number;
  t: number;
  sr: string;
  ss: string;
}

export interface CalculationResult {
  aarRasi: string | null;
  aarDeg: number | null;
  udaRasi: string | null;
  udaDeg: number | null;
  udaTime: string;
  kavippu: string;
  kavDeg: number | null;
  kavPalan: string;
  jamakkol: { gn: string; isCur: boolean; slot: string; color: string }[][];
  uchaList: string[];
  neechuList: string[];
  aatchiList: string[];
  natpuList: string[];
  pagaiList: string[];
  samamList: string[];
  allGrahas: Record<string, number | null>;
  manualGrahas: Record<string, number | null>;
  winnerInfo: {
    winner: string;
    winPctA: number;
    winPctB: number;
    isDraw: boolean;
    isA: boolean;
    totalScoreA: number;
    totalScoreB: number;
    details: any[];
  } | null;
  kocharamInfo?: {
    date: string;
    grahas: { name: string; rasi: string; deg: number }[];
  } | null;
}
