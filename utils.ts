import { ARASI, SUN_IDX, GSEQ, JSLOTS, GCOL, RNAMES, UCHA_R, NEECHU_R, AATCHI_R, NATPU_MAP, PAGAI_MAP, SAMAM_MAP, KAVIPPU_MAP, VEETHI_RASI, NATPU_RASI, PAGAI_RASI, SAMAM_RASI, AATCHI } from "./constants";
import { CalculationResult } from "./types";

export function tM(t: string): number | null {
  if (!t) return null;
  const p = t.split(":");
  if (p.length < 2) return null;
  return +p[0] * 60 + +p[1];
}

export function tS(m: number): string {
  m = Math.round(m);
  const h = Math.floor(m / 60);
  const mn = m % 60;
  return h + ":" + (mn < 10 ? "0" : "") + mn;
}

export function calculateJamakkol(
  mo: string,
  dt: string,
  dy: string,
  tm: string,
  sr: string,
  ss: string,
  teamA: string,
  teamB: string,
  manualGrahas: Record<string, number | null> = {},
  transitGrahas: any[] = []
): CalculationResult {
  const d = parseInt(dt);
  const srM = tM(sr);
  const ssM = tM(ss);
  const qM = tM(tm);

  // Merge manual and transit grahas (transit takes priority if manual is empty)
  const allGrahas: Record<string, number | null> = { ...manualGrahas };
  transitGrahas.forEach(tg => {
    if (allGrahas[tg.name] === null || allGrahas[tg.name] === undefined) {
      // Calculate absolute degree (0-360)
      const rasiIdx = ARASI.indexOf(tg.rasi);
      if (rasiIdx >= 0) {
        allGrahas[tg.name] = rasiIdx * 30 + tg.deg;
      }
    }
  });

  // 1. AARUDAM
  let aarRasi: string | null = null;
  let aarDeg: number | null = null;
  if (qM !== null) {
    const m = Math.round(qM);
    aarRasi = ARASI[Math.floor((m % 60) / 5)];
    aarDeg = (m % 5) * 6;
  }

  // 2. UDAYAM
  let udaRasi: string | null = null;
  let udaDeg: number | null = null;
  let udaTime = "";
  if (srM !== null && ssM !== null && !isNaN(d)) {
    const isDay = qM !== null && qM >= srM && qM <= ssM;
    const baseIdx = SUN_IDX[mo] ?? 0;
    
    // Time passed from the start of the period (Sunrise for day, Sunset for night)
    const startTime = isDay ? srM : ssM;
    const timePassed = qM !== null 
      ? (qM >= startTime ? qM - startTime : qM + 1440 - startTime)
      : 0;
    
    const sunDeg = (d - 1); // Sun's degree in the current Rasi
    const degPassed = timePassed * 0.5; // 1 min = 0.5 deg (60 min = 30 deg)
    const totalDeg = sunDeg + degPassed;
    const rasiPassed = Math.floor(totalDeg / 30);
    
    udaRasi = ARASI[(baseIdx + rasiPassed) % 12];
    udaDeg = Math.floor(totalDeg % 30);

    const one = 60;
    const slotIdx = Math.floor(timePassed / one);
    const currentStart = startTime + slotIdx * one;
    udaTime = tS(currentStart % 1440) + " – " + tS((currentStart + one) % 1440) + " (60 நி)";
  }

  // 3. KAVIPPU
  let kavippu = "—";
  let kavDeg: number | null = null;
  let kavPalan = "—";
  if (mo && aarRasi && udaRasi && aarDeg !== null) {
    const sunRasi = ARASI[SUN_IDX[mo] ?? 0];
    const veethi = KAVIPPU_MAP[sunRasi];
    const vr = VEETHI_RASI[veethi];
    if (vr) {
      const N = ((ARASI.indexOf(vr) - ARASI.indexOf(aarRasi) + 12) % 12) + 1;
      kavippu = ARASI[(ARASI.indexOf(udaRasi) + N - 1) % 12];
      kavDeg = 30 - aarDeg;

      const udaI = ARASI.indexOf(udaRasi);
      const kavI = ARASI.indexOf(kavippu);
      if (udaI >= 0 && kavI >= 0) {
        const kavHouse = ((kavI - udaI + 12) % 12) + 1;
        if ([2, 12].includes(kavHouse)) kavPalan = "பகை தீராது. நல்ல காரியங்கள் நடக்காது (" + kavHouse + "ஆம் பாவம்)";
        else if ([3, 11].includes(kavHouse)) kavPalan = "கேட்ட கேள்வி நன்மை ஆகும் (" + kavHouse + "ஆம் பாவம்)";
        else if ([5, 9].includes(kavHouse)) kavPalan = "காணாமல் போனவர்கள் / பொருட்கள் கிடைக்கும். நினைத்தது நடக்கும் (" + kavHouse + "ஆம் பாவம்)";
        else if ([6, 8].includes(kavHouse)) kavPalan = "நல்ல காரியங்கள் நடக்காது (" + kavHouse + "ஆம் பாவம்)";
        else kavPalan = kavHouse + "ஆம் பாவம்";
      }
    }
  }

  // 4. JAMAKKOL
  const isDay = qM !== null && srM !== null && ssM !== null && qM >= srM && qM <= ssM;
  const startTime = isDay ? srM : ssM;
  
  let si = dy !== "" ? [0, 6, 1, 3, 2, 4, 5][parseInt(dy)] : null;
  // Note: Standard Jamakkol sometimes uses a night shift, but the user's "Correct Chart" 
  // shows Venus (Friday lord) as active at 18:43 (night), so we'll skip the shift to match.

  let curSlot: number | null = null;
  if (si !== null && qM !== null && startTime !== null) {
    const diff = qM >= startTime ? qM - startTime : qM + 1440 - startTime;
    // Standard Jamakkol uses 90 min slots
    curSlot = Math.floor(diff / 90) % 8;
  }
  const cur = curSlot !== null ? curSlot : 0;

  // Calculate current positions of all 8 Jamakkol planets
  // Planets move anti-clockwise: rasiIdx = JSLOTS[(startIdx + cur) % 8]
  // The Day Lord (si) starts at JSLOTS[0] and moves through the sequence.
  const jamaPlanetPositions: { gn: string; rasiIdx: number; isCur: boolean; color: string }[] = [];
  if (si !== null) {
    for (let p = 0; p < 8; p++) {
      const gn = GSEQ[p];
      // Calculate starting index in JSLOTS relative to the Day Lord
      const startIdx = (p - si + 8) % 8;
      // Move anti-clockwise by 'cur' slots in the JSLOTS array
      const rasiIdx = JSLOTS[(startIdx + cur) % 8];
      // The Day Lord is the primary moving point that follows the Jamakkol table
      const isCur = (p === si);
      jamaPlanetPositions.push({ gn, rasiIdx, isCur, color: GCOL[gn] || "#333" });
    }
  }

  const jamakkol: { gn: string; isCur: boolean; slot: string; color: string }[][] = Array(12).fill(null).map(() => []);
  if (si !== null) {
    jamaPlanetPositions.forEach(p => {
      const slotStartM = (startTime + cur * 90) % 1440;
      const slotEndM = (slotStartM + 90) % 1440;
      jamakkol[p.rasiIdx].push({ 
        gn: p.gn, 
        isCur: p.isCur, 
        slot: `${tS(slotStartM)}-${tS(slotEndM)}`, 
        color: p.color 
      });
    });
  }

  // 5. STRENGTHS (from Jamakkol)
  let uchaList: string[] = [];
  let neechuList: string[] = [];
  let aatchiList: string[] = [];
  if (si !== null) {
    jamaPlanetPositions.forEach(p => {
      const cellRasi = ARASI[p.rasiIdx];
      if ((UCHA_R[p.gn] || []).includes(cellRasi)) uchaList.push(p.gn);
      if ((NEECHU_R[p.gn] || []).includes(cellRasi)) neechuList.push(p.gn);
      if ((AATCHI_R[p.gn] || []).includes(cellRasi)) aatchiList.push(p.gn);
    });
  }

  // Add Manual/Transit Grahas to Strengths
  Object.entries(allGrahas).forEach(([gn, deg]) => {
    if (deg !== null && deg >= 0 && deg <= 360) {
      const r = ARASI[Math.floor(deg / 30) % 12];
      if ((UCHA_R[gn] || []).includes(r)) uchaList.push(gn);
      if ((NEECHU_R[gn] || []).includes(r)) neechuList.push(gn);
      if ((AATCHI_R[gn] || []).includes(r)) aatchiList.push(gn);
    }
  });

  const baseGraha = aarRasi ? AATCHI[aarRasi] : null;
  let natpuList: string[] = [];
  let pagaiList: string[] = [];
  let samamList: string[] = [];
  if (si !== null && baseGraha) {
    for (let r = 0; r < 8; r++) {
      const gn = GSEQ[(si + r) % 8];
      if (gn === baseGraha) continue;
      if ((NATPU_MAP[baseGraha] || []).includes(gn)) natpuList.push(gn);
      else if ((PAGAI_MAP[baseGraha] || []).includes(gn)) pagaiList.push(gn);
      else if ((SAMAM_MAP[baseGraha] || []).includes(gn)) samamList.push(gn);
    }
  }

  // Add Manual/Transit Grahas to Relationship Lists
  if (baseGraha) {
    Object.entries(allGrahas).forEach(([gn, deg]) => {
      if (deg !== null && gn !== baseGraha) {
        if ((NATPU_MAP[baseGraha] || []).includes(gn)) natpuList.push(gn);
        else if ((PAGAI_MAP[baseGraha] || []).includes(gn)) pagaiList.push(gn);
        else if ((SAMAM_MAP[baseGraha] || []).includes(gn)) samamList.push(gn);
      }
    });
  }

  // 6. WINNER PREDICTION
  let winnerInfo = null;
  if (udaRasi && aarRasi) {
    const udaIdx = ARASI.indexOf(udaRasi);
    const A_HOUSES = [1, 2, 3, 6, 10, 11];
    const B_HOUSES = [5, 7, 4, 8, 12, 9];

    const getHouse = (rasi: string) => {
      const ri = ARASI.indexOf(rasi);
      if (ri < 0) return null;
      return ((ri - udaIdx + 12) % 12) + 1;
    };

    const houseTeam = (h: number) => {
      if (A_HOUSES.includes(h)) return "A";
      if (B_HOUSES.includes(h)) return "B";
      return null;
    };

    let scoreA = 0;
    let scoreB = 0;
    const details: any[] = [];

    const addScore = (team: "A" | "B", pts: number, label: string, value: string, degreeFactor: number = 1) => {
      let targetTeam = team;
      let finalPts = pts * degreeFactor;
      
      // If points are negative for one team, they become positive for the opposite team
      if (finalPts < 0) {
        targetTeam = team === "A" ? "B" : "A";
        finalPts = Math.abs(finalPts);
      }
      
      if (targetTeam === "A") scoreA += finalPts; else scoreB += finalPts;
      details.push({ label, value, team: targetTeam, pts: Math.round(finalPts * 10) / 10 });
    };

    // Helper for degree-based strength (0-30 scale)
    // Strongest in middle (10-20), weaker at edges (Sandhi)
    const getDegreeFactor = (deg: number) => {
      if (deg < 2 || deg > 28) return 0.5; // Balya/Mrita Sandhi
      if (deg < 5 || deg > 25) return 0.8;
      if (deg >= 10 && deg <= 20) return 1.2; // Strongest
      return 1.0;
    };

    // 1. Aarudam Position (Base Calculation)
    const aarHouse = getHouse(aarRasi);
    const aarTeam = aarHouse ? houseTeam(aarHouse) : null;
    if (aarTeam && aarDeg !== null) {
      const df = getDegreeFactor(aarDeg);
      addScore(aarTeam, 50, "ஆருடம்", `${aarRasi} (${aarDeg}°) (${aarHouse}ஆம் பாவம்)`, df);
    }

    // 2. Kavippu Position (Penalty -> Opposite Gain)
    if (kavippu !== "—") {
      const h = getHouse(kavippu);
      const t = h ? houseTeam(h) : null;
      if (t) {
        // Kavippu is a major negative factor
        addScore(t, -60, "கவிப்பு (தடை)", `${kavippu} (${h}ஆம் பாவம்)`);
      }
    }

    // 3. Aarudam Athipathi Logic
    if (aarRasi) {
      const aarLord = AATCHI[aarRasi];
      if (aarLord && allGrahas[aarLord] !== null) {
        const deg = Number(allGrahas[aarLord]);
        if (!isNaN(deg)) {
          const rDeg = deg % 30;
          const degRasiIdx = Math.floor(deg / 30) % 12;
          const degRasi = ARASI[degRasiIdx];
          const h = getHouse(degRasi);
          const t = h ? houseTeam(h) : null;
          if (t) {
            let pts = 20; 
            let status = "சமம்";

            const isNeecham = (NEECHU_R[aarLord] || []).includes(degRasi);
            const isPagai = (PAGAI_RASI[degRasi] || []).includes(aarLord);
            const isUchcham = (UCHA_R[aarLord] || []).includes(degRasi);
            const isAatchi = (AATCHI_R[aarLord] || []).includes(degRasi);
            const isNatpu = (NATPU_RASI[degRasi] || []).includes(aarLord);

            if (isNeecham) { pts = -120; status = "நீச்சம்"; }
            else if (isPagai) { pts = -80; status = "பகை"; }
            else if (isUchcham) { pts = 120; status = "உச்சம்"; }
            else if (isAatchi) { pts = 100; status = "ஆட்சி"; }
            else if (isNatpu) { pts = 60; status = "நட்பு"; }

            const df = getDegreeFactor(rDeg);
            addScore(t, pts, `ஆருடம் அதிபதி (${aarLord}) - ${status}`, `${degRasi} (${h}ஆம் பாவம்)`, df);
          }
        }
      }
    }

    // 4. Jamakkol Planets (Outer Planets)
    if (si !== null) {
      jamaPlanetPositions.forEach(p => {
        const gr = ARASI[p.rasiIdx];
        const h = getHouse(gr);
        const t = h ? houseTeam(h) : null;
        if (!t) return;

        let pts = 5; 
        let status = "சமம்";

        if ((UCHA_R[p.gn] || []).includes(gr)) { pts = 15; status = "உச்சம்"; }
        else if ((NEECHU_R[p.gn] || []).includes(gr)) { pts = -15; status = "நீச்சம்"; }
        else if ((AATCHI_R[p.gn] || []).includes(gr)) { pts = 12; status = "ஆட்சி"; }
        else if ((NATPU_RASI[gr] || []).includes(p.gn)) { pts = 8; status = "நட்பு"; }
        else if ((PAGAI_RASI[gr] || []).includes(p.gn)) { pts = -8; status = "பகை"; }

        addScore(t, pts, `ஜாமக்கோள் ${p.gn} (${status})`, `${gr} (${h}ஆம்)`);
      });

      // 5. Kocharam Planets (Inner Planets) with Degree Weighting
      Object.entries(allGrahas).forEach(([gn, deg]) => {
        if (deg !== null && deg >= 0 && deg <= 360) {
          const rDeg = deg % 30;
          const degRasiIdx = Math.floor(deg / 30) % 12;
          const degRasi = ARASI[degRasiIdx];
          const h = getHouse(degRasi);
          const t = h ? houseTeam(h) : null;
          
          if (t) {
            let pts = 10;
            let status = "சமம்";

            const isNeecham = (NEECHU_R[gn] || []).includes(degRasi);
            const isPagai = (PAGAI_RASI[degRasi] || []).includes(gn);
            const isUchcham = (UCHA_R[gn] || []).includes(degRasi);
            const isAatchi = (AATCHI_R[gn] || []).includes(degRasi);
            const isNatpu = (NATPU_RASI[degRasi] || []).includes(gn);

            if (isNeecham) { pts = -30; status = "நீச்சம்"; }
            else if (isPagai) { pts = -20; status = "பகை"; }
            else if (isUchcham) { pts = 40; status = "உச்சம்"; }
            else if (isAatchi) { pts = 35; status = "ஆட்சி"; }
            else if (isNatpu) { pts = 20; status = "நட்பு"; }

            const df = getDegreeFactor(rDeg);
            addScore(t, pts, `கோச்சாரம் ${gn} (${status})`, `${degRasi} (${h}ஆம் பாவம்)`, df);
            
            // 6. Arudam-based House Scoring
            if (aarRasi) {
              const aarIdx = ARASI.indexOf(aarRasi);
              const hAar = ((degRasiIdx - aarIdx + 12) % 12) + 1;
              const tAar = houseTeam(hAar);
              if (tAar) {
                addScore(tAar, 5, `ஆருடம் வழி (${gn})`, `${degRasi} (${hAar}ஆம் பாவம்)`);
              }
            }
          }

          // 6. Aspects (Comprehensive Drishti)
          const aspects = [7]; // All planets have 7th house aspect
          if (gn === "செவ்") aspects.push(4, 8);
          if (gn === "குரு") aspects.push(5, 9);
          if (gn === "சனி") aspects.push(3, 10);

          aspects.forEach(asp => {
            const aspectRasiIdx = (degRasiIdx + asp - 1) % 12;
            const aspectRasi = ARASI[aspectRasiIdx];
            const ah = getHouse(aspectRasi);
            const at = ah ? houseTeam(ah) : null;
            if (at) {
              addScore(at, 5, `பார்வை (${asp}ஆம்) - ${gn}`, `${aspectRasi} (${ah}ஆம்)`);
            }
          });

          // 7. Kavippu Penalty (If planet is in Kavippu Rasi)
          if (kavippu !== "—" && degRasi === kavippu) {
            addScore(t, -40, `கவிப்பு பிடி (${gn})`, `${degRasi} (${h}ஆம் பாவம்)`);
          }
        }
      });
    }

    const totalScoreA = Math.round(scoreA * 10) / 10;
    const totalScoreB = Math.round(scoreB * 10) / 10;
    const totalPoints = totalScoreA + totalScoreB;
    
    let winPctA = 50;
    let winPctB = 50;
    
    if (totalPoints > 0) {
      winPctA = Math.round((totalScoreA / totalPoints) * 100);
      winPctB = 100 - winPctA;
    }
    const isDraw = Math.abs(winPctA - winPctB) < 5;
    const isA = totalScoreA > totalScoreB;

    winnerInfo = {
      winner: isDraw ? "சமன்" : isA ? teamA : teamB,
      winPctA,
      winPctB,
      isDraw,
      isA,
      totalScoreA,
      totalScoreB,
      details,
    };
  }

  return {
    aarRasi,
    aarDeg,
    udaRasi,
    udaDeg,
    udaTime,
    kavippu,
    kavDeg,
    kavPalan,
    jamakkol,
    uchaList,
    neechuList,
    aatchiList,
    natpuList,
    pagaiList,
    samamList,
    allGrahas,
    manualGrahas: allGrahas,
    winnerInfo,
  };
}
