/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { SD, ARASI, RNAMES, GCOL } from "./constants";
import { calculateJamakkol } from "./utils";
import { CalculationResult } from "./types";
import { getTodayKocharam } from "./services/astronomyService";
import { Trophy, Sun, Moon, MapPin, Clock, Calendar, Info } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [month, setMonth] = useState("");
  const [date, setDate] = useState("");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [sunrise, setSunrise] = useState("");
  const [sunset, setSunset] = useState("");
  const [teamA, setTeamA] = useState("Team A");
  const [teamB, setTeamB] = useState("Team B");
  const [kocharamData, setKocharamData] = useState<any>(null);
  const [loadingKocharam, setLoadingKocharam] = useState(false);
  const [kocharamDate, setKocharamDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const loadKocharam = () => {
      setLoadingKocharam(true);
      try {
        const data = getTodayKocharam(new Date(kocharamDate));
        if (data) setKocharamData(data);
      } catch (error) {
        console.error("Error loading Kocharam:", error);
      }
      setLoadingKocharam(false);
    };
    loadKocharam();
  }, [kocharamDate]);

  const [manualGrahas, setManualGrahas] = useState<Record<string, string>>({
    "சூரி": "",
    "செவ்": "",
    "சந்": "",
    "புத": "",
    "குரு": "",
    "சுக்": "",
    "சனி": "",
    "பாம்பு": ""
  });
  const [result, setResult] = useState<CalculationResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (month && date) {
      const d = parseInt(date);
      const st = SD.find((x) => x.m === month && d >= x.f && d <= x.t);
      if (st) {
        setSunrise(st.sr);
        setSunset(st.ss);
      }
    }
  }, [month, date]);

  useEffect(() => {
    if (kocharamData && kocharamData.grahas) {
      const newManual: Record<string, string> = { ...manualGrahas };
      kocharamData.grahas.forEach((g: any) => {
        const rasiIdx = ARASI.indexOf(g.rasi);
        if (rasiIdx >= 0) {
          const absDeg = rasiIdx * 30 + g.deg;
          // Use Math.floor as requested by user ("Ex 265 na Athu Mattum")
          newManual[g.name] = Math.floor(absDeg).toString();
        }
      });
      setManualGrahas(newManual);
    }
  }, [kocharamData]);

  useEffect(() => {
    const mGrahas: Record<string, number | null> = {};
    Object.entries(manualGrahas).forEach(([k, v]) => {
      const val = v as string;
      mGrahas[k] = val === "" ? null : parseFloat(val);
    });
    const res = calculateJamakkol(
      month, 
      date, 
      day, 
      time, 
      sunrise, 
      sunset, 
      teamA, 
      teamB, 
      mGrahas,
      kocharamData?.grahas || []
    );
    setResult(res);
  }, [month, date, day, time, sunrise, sunset, teamA, teamB, manualGrahas, kocharamData]);

  useEffect(() => {
    if (result) {
      drawWheel(result);
    }
  }, [result]);

  const drawWheel = (res: CalculationResult) => {
    const canvas = canvasRef.current;
    if (!canvas || !res) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 280, cx = W / 2, cy = W / 2, R = 120, rInner = 60;
    ctx.clearRect(0, 0, W, W);

    const rasi = ARASI;
    const cols = ["#e74c3c", "#e67e22", "#f1c40f", "#2ecc71", "#1abc9c", "#3498db", "#9b59b6", "#e91e63", "#ff5722", "#795548", "#607d8b", "#00bcd4"];

    const udaRasi = res.udaRasi || "";
    const udaIdx = rasi.indexOf(udaRasi);
    const baseAngle = (udaIdx >= 0 ? -udaIdx * (360 / 12) : 0) * (Math.PI / 180);
    const slice = (2 * Math.PI) / 12;

    for (let i = 0; i < 12; i++) {
      const startAngle = -Math.PI / 2 + i * slice + baseAngle;
      const endAngle = startAngle + slice;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = cols[i] + "33";
      ctx.fill();
      ctx.strokeStyle = cols[i];
      ctx.lineWidth = 1;
      ctx.stroke();

      const midAngle = startAngle + slice / 2;
      const tx = cx + Math.cos(midAngle) * (R * 0.72);
      const ty = cy + Math.sin(midAngle) * (R * 0.72);
      ctx.fillStyle = "#1f2937";
      ctx.font = "bold 10px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(rasi[i].substring(0, 3), tx, ty);

      const deg = i * 30;
      const dx = cx + Math.cos(midAngle) * (R * 0.92);
      const dy = cy + Math.sin(midAngle) * (R * 0.92);
      ctx.fillStyle = "#6b7280";
      ctx.font = "9px Arial";
      ctx.fillText(deg + "°", dx, dy);
    }

    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, 2 * Math.PI);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#d1d5db";
    ctx.lineWidth = 1;
    ctx.stroke();

    const aarRasi = res.aarRasi || "";
    const aarIdx = rasi.indexOf(aarRasi);
    if (aarIdx >= 0) {
      const sa = -Math.PI / 2 + aarIdx * slice + baseAngle;
      const ea = sa + slice;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, sa, ea);
      ctx.closePath();
      ctx.fillStyle = "#10b98133";
      ctx.fill();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(cx, cy - rInner + 8);
    ctx.lineTo(cx - 6, cy - rInner + 18);
    ctx.lineTo(cx + 6, cy - rInner + 18);
    ctx.closePath();
    ctx.fillStyle = "#7c3aed";
    ctx.fill();

    ctx.fillStyle = "#7c3aed";
    ctx.font = "bold 11px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(udaRasi || "உதயம்", cx, cy - 8);
    ctx.fillStyle = "#10b981";
    ctx.font = "bold 10px Arial";
    ctx.fillText(aarRasi || "ஆருடம்", cx, cy + 8);

    // Draw Manual Graha Markers
    if (res.manualGrahas) {
      Object.entries(res.manualGrahas).forEach(([gn, deg]) => {
        if (deg !== null && deg >= 0 && deg <= 360) {
          const degAngle = (-90 + deg + (udaIdx >= 0 ? -udaIdx * 30 : 0)) * (Math.PI / 180);
          const mx = cx + Math.cos(degAngle) * (R * 1.12);
          const my = cy + Math.sin(degAngle) * (R * 1.12);
          
          const color = GCOL[gn] || "#f59e0b";
          
          ctx.beginPath();
          ctx.arc(mx, my, 4, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.font = "bold 8px Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(gn, mx, my + 10);
        }
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <header className="text-center space-y-2">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-4xl font-black tracking-widest text-violet-700 uppercase"
          >
            ✦ JAMAKKOL ✦
          </motion.h1>
          <p className="text-slate-500 text-sm font-medium">Astrological Prediction & Analysis</p>
        </header>

        {/* Inputs */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                <Calendar size={12} /> மாதம்
              </label>
              <select 
                value={month} 
                onChange={(e) => setMonth(e.target.value)}
                className="w-full border-2 border-slate-200 rounded-lg p-2 text-sm focus:border-violet-500 outline-none transition-colors"
              >
                <option value="">தேர்வு</option>
                {Object.keys(SD.reduce((acc, curr) => ({ ...acc, [curr.m]: true }), {})).map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                <Calendar size={12} /> தேதி
              </label>
              <input 
                type="number" 
                min="1" max="31" 
                value={date} 
                onChange={(e) => setDate(e.target.value)}
                placeholder="1-31"
                className="w-full border-2 border-slate-200 rounded-lg p-2 text-sm focus:border-violet-500 outline-none transition-colors"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                <Clock size={12} /> கிழமை
              </label>
              <select 
                value={day} 
                onChange={(e) => setDay(e.target.value)}
                className="w-full border-2 border-slate-200 rounded-lg p-2 text-sm focus:border-violet-500 outline-none transition-colors"
              >
                <option value="">தேர்வு</option>
                <option value="0">ஞாயிறு</option>
                <option value="1">திங்கள்</option>
                <option value="2">செவ்வாய்</option>
                <option value="3">புதன்</option>
                <option value="4">வியாழன்</option>
                <option value="5">வெள்ளி</option>
                <option value="6">சனி</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                <Clock size={12} /> நேரம்
              </label>
              <input 
                type="time" 
                value={time} 
                onChange={(e) => setTime(e.target.value)}
                className="w-full border-2 border-slate-200 rounded-lg p-2 text-sm focus:border-violet-500 outline-none transition-colors"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                <Sun size={12} /> உதயம்
              </label>
              <input 
                type="text" 
                value={sunrise} 
                onChange={(e) => setSunrise(e.target.value)}
                placeholder="6:41"
                className="w-full border-2 border-slate-200 rounded-lg p-2 text-sm focus:border-violet-500 outline-none transition-colors"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                <Moon size={12} /> அஸ்தமனம்
              </label>
              <input 
                type="text" 
                value={sunset} 
                onChange={(e) => setSunset(e.target.value)}
                placeholder="18:09"
                className="w-full border-2 border-slate-200 rounded-lg p-2 text-sm focus:border-violet-500 outline-none transition-colors"
              />
            </div>
          </div>
        </section>

        {/* Manual Graha Inputs */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
            <MapPin size={16} className="text-violet-600" /> கிரகங்களின் பாகை (Manual Degrees)
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            {[
              { id: "சூரி", label: "சூரியன்" },
              { id: "செவ்", label: "செவ்வாய்" },
              { id: "சந்", label: "சந்திரன்" },
              { id: "புத", label: "புதன்" },
              { id: "குரு", label: "குரு" },
              { id: "சுக்", label: "சுக்கிரன்" },
              { id: "சனி", label: "சனி" },
              { id: "பாம்பு", label: "பாம்பு" },
            ].map((g) => (
              <div key={g.id} className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  {g.label}
                </label>
                <input 
                  type="number" 
                  min="0" max="360" step="0.01"
                  value={manualGrahas[g.id]} 
                  onChange={(e) => setManualGrahas(prev => ({ ...prev, [g.id]: e.target.value }))}
                  placeholder="0-360"
                  className="w-full border-2 border-slate-200 rounded-lg p-2 text-sm focus:border-violet-500 outline-none transition-colors"
                />
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Chart */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-[40px] shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-slate-100 p-6 overflow-hidden">
              <div className="grid grid-cols-4 grid-rows-4 gap-3 aspect-square">
                {RNAMES.map((name, i) => {
                  const isArudam = result?.aarRasi === name;
                  const isUdayam = result?.udaRasi === name;
                  const isKavippu = result?.kavippu === name;
                  const rasiIdx = ARASI.indexOf(name);
                  const jamakkolItems = result?.jamakkol[rasiIdx] || [];
                  const isCurrent = jamakkolItems.some(j => j.isCur);

                  return (
                    <div 
                      key={i} 
                      style={{
                        gridArea: i === 0 ? "1/1" : i === 1 ? "1/2" : i === 2 ? "1/3" : i === 3 ? "1/4" :
                                  i === 4 ? "2/1" : i === 5 ? "2/4" : i === 6 ? "3/1" : i === 7 ? "3/4" :
                                  i === 8 ? "4/1" : i === 9 ? "4/2" : i === 10 ? "4/3" : "4/4"
                      }}
                      className={`
                        relative flex flex-col items-center justify-center p-1.5 gap-1.5 text-center transition-all duration-300
                        ${isCurrent ? 'bg-red-50/40 border-red-300' : 
                          isArudam ? 'bg-emerald-50/40 border-emerald-300' : 
                          isUdayam ? 'bg-blue-50/40 border-blue-300' : 
                          isKavippu ? 'bg-orange-50/40 border-orange-300' : 
                          'bg-white border-slate-200 shadow-[0_4px_12px_rgba(0,0,0,0.03)]'}
                        border-2 rounded-[28px]
                      `}
                    >
                      <span className="text-[11px] font-bold text-slate-400 tracking-tight">{name}</span>
                      <div className="flex flex-wrap justify-center gap-1">
                        {jamakkolItems.map((item, idx) => (
                          <div 
                            key={idx}
                            style={{ 
                              borderColor: item.color, 
                              backgroundColor: item.isCur ? item.color : 'transparent', 
                              color: item.isCur ? 'white' : item.color 
                            }}
                            className={`
                              text-[11px] font-black border-2 px-2.5 py-0.5 rounded-full leading-tight shadow-sm
                              ${item.isCur ? 'scale-105' : ''}
                            `}
                          >
                            {item.gn}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {/* Center Content */}
                <div className="col-start-2 col-end-4 row-start-2 row-end-4 bg-white flex flex-col items-center justify-center p-4 text-center border-2 border-slate-50 rounded-[32px] shadow-inner">
                  <span className="text-lg font-black text-slate-700 mb-1">{month} {date}</span>
                  <span className="text-4xl font-black text-violet-600 tracking-tight">{time || "—"}</span>
                </div>
              </div>
            </div>

            {/* Summary List */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
              <h3 className="text-lg font-black text-violet-700 flex items-center gap-2">
                <Info size={20} /> விவரங்கள்
              </h3>
              <div className="divide-y divide-slate-100">
                {[
                  { 
                    label: "உதயம்", 
                    value: result?.udaRasi ? `${result.udaRasi} (${result.udaDeg}°)` : null, 
                    color: "text-blue-600", 
                    extra: result?.udaTime 
                  },
                  { 
                    label: "ஆருடம்", 
                    value: result?.aarRasi ? `${result.aarRasi} (${result.aarDeg}°)` : null, 
                    color: "text-emerald-600" 
                  },
                  { 
                    label: "கவிப்பு", 
                    value: result?.kavippu ? `${result.kavippu} (${result.kavDeg}°)` : null, 
                    color: "text-orange-600" 
                  },
                  { label: "உச்சம்", value: result?.uchaList.join(", "), color: "text-red-600" },
                  { label: "நீச்சம்", value: result?.neechuList.join(", "), color: "text-amber-600" },
                  { label: "ஆட்சி", value: result?.aatchiList.join(", "), color: "text-purple-600" },
                  { label: "நட்பு", value: result?.natpuList.join(", "), color: "text-emerald-600" },
                  { label: "பகை", value: result?.pagaiList.join(", "), color: "text-red-600" },
                  { label: "சமம்", value: result?.samamList.join(", "), color: "text-slate-600" },
                  { 
                    label: "Manual Grahas", 
                    value: result?.allGrahas && Object.entries(result.allGrahas).some(([_, d]) => d !== null) 
                      ? Object.entries(result.allGrahas)
                          .filter(([_, d]) => d !== null)
                          .map(([gn, deg]) => `${gn}: ${Math.round(deg as number)}°`)
                          .join(", ")
                      : null, 
                    color: "text-amber-500" 
                  },
                ].map((item, i) => (
                  <div key={i} className="py-3 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-500">{item.label}</span>
                    <div className="text-right">
                      <span className={`text-base font-black ${item.color}`}>{item.value || "—"}</span>
                      {item.extra && <p className="text-[10px] text-slate-400 font-medium">{item.extra}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-5 space-y-8">
            {/* Wheel */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col items-center gap-4">
              <h3 className="text-lg font-black text-violet-700 flex items-center gap-2">
                <MapPin size={20} /> 360° ராசி சக்கரம்
              </h3>
              <div className="relative w-[280px] h-[280px]">
                <canvas ref={canvasRef} width="280" height="280" className="rounded-full" />
              </div>
            </div>

            {/* Planet Strength */}
            {result?.allGrahas && (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                <h3 className="text-lg font-black text-violet-700 flex items-center gap-2">
                  <Info size={20} /> Planet Strength (பாகை பலம்)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(result.allGrahas)
                    .filter(([_, deg]) => deg !== null)
                    .map(([gn, deg]) => {
                      const rDeg = (deg as number) % 30;
                      const isStrong = rDeg >= 10 && rDeg <= 20;
                      const isSandhi = rDeg < 2 || rDeg > 28;
                      return (
                        <div key={gn} className="p-2 rounded-lg border border-slate-100 bg-slate-50 flex flex-col gap-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-black" style={{ color: GCOL[gn] }}>{gn}</span>
                            <span className="text-[10px] font-bold text-slate-500">{Math.round(rDeg)}°</span>
                          </div>
                          <div className="flex gap-1">
                            {isStrong ? (
                              <span className="text-[8px] px-1 bg-emerald-100 text-emerald-700 rounded font-bold uppercase">Strong</span>
                            ) : isSandhi ? (
                              <span className="text-[8px] px-1 bg-amber-100 text-amber-700 rounded font-bold uppercase">Sandhi</span>
                            ) : (
                              <span className="text-[8px] px-1 bg-slate-200 text-slate-600 rounded font-bold uppercase">Normal</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Winner Prediction */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
              <h3 className="text-lg font-black text-violet-700 flex items-center gap-2">
                <Trophy size={20} /> Winner Prediction
              </h3>
              
              <div className="flex items-center gap-4">
                <div className="flex-1 space-y-1">
                  <label className="text-[10px] font-bold text-violet-600 uppercase text-center block">Team A</label>
                  <input 
                    type="text" 
                    value={teamA} 
                    onChange={(e) => setTeamA(e.target.value)}
                    placeholder="Team A பெயர்"
                    className="w-full border-2 border-slate-200 rounded-lg p-2 text-sm font-bold text-center focus:border-violet-500 outline-none"
                  />
                  <p className="text-[9px] text-slate-400 text-center">பாவம்: 1,2,3,6,10,11</p>
                </div>
                <span className="text-xl font-black text-violet-300">VS</span>
                <div className="flex-1 space-y-1">
                  <label className="text-[10px] font-bold text-violet-600 uppercase text-center block">Team B</label>
                  <input 
                    type="text" 
                    value={teamB} 
                    onChange={(e) => setTeamB(e.target.value)}
                    placeholder="Team B பெயர்"
                    className="w-full border-2 border-slate-200 rounded-lg p-2 text-sm font-bold text-center focus:border-violet-500 outline-none"
                  />
                  <p className="text-[9px] text-slate-400 text-center">பாவம்: 5,7,4,8,12,9</p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {result?.winnerInfo ? (
                  <motion.div 
                    key="winner"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`rounded-xl p-6 text-center border-2 ${result.winnerInfo.isDraw ? 'bg-amber-50 border-amber-200' : result.winnerInfo.isA ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}
                  >
                    <div className="text-xl font-black mb-4">
                      🏆 <span className={result.winnerInfo.isDraw ? 'text-amber-700' : result.winnerInfo.isA ? 'text-emerald-700' : 'text-red-700'}>
                        {result.winnerInfo.winner}
                      </span> வெற்றி!
                    </div>
                    
                    <div className="flex justify-center items-center gap-8 mb-6">
                      <div className="text-center">
                        <div className="text-3xl font-black text-emerald-700">{result.winnerInfo.winPctA}%</div>
                        <div className="text-[10px] font-bold text-slate-600 uppercase">{teamA}</div>
                      </div>
                      <div className="text-2xl font-black text-slate-300">VS</div>
                      <div className="text-center">
                        <div className="text-3xl font-black text-red-700">{result.winnerInfo.winPctB}%</div>
                        <div className="text-[10px] font-bold text-slate-600 uppercase">{teamB}</div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[10px]">
                        <thead>
                          <tr className="bg-slate-100">
                            <th className="p-2 rounded-l-md">காரணி</th>
                            <th className="p-2">நிலை</th>
                            <th className="p-2 text-emerald-700 text-center">{teamA}</th>
                            <th className="p-2 rounded-r-md text-red-700 text-center">{teamB}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {result.winnerInfo.details.map((d, i) => (
                            <tr key={i}>
                              <td className="p-2 font-bold">{d.label}</td>
                              <td className="p-2 text-slate-500">{d.value}</td>
                              <td className="p-2 text-center font-black text-emerald-600">{d.team === 'A' ? (d.pts > 0 ? `+${d.pts}` : d.pts) : '—'}</td>
                              <td className="p-2 text-center font-black text-red-600">{d.team === 'B' ? (d.pts > 0 ? `+${d.pts}` : d.pts) : '—'}</td>
                            </tr>
                          ))}
                          <tr className="bg-slate-200 font-black border-t-2 border-slate-300">
                            <td colSpan={2} className="p-2 text-right uppercase tracking-wider text-slate-700">மொத்த புள்ளிகள் (Total Points)</td>
                            <td className="p-2 text-center text-emerald-800 bg-emerald-100">{result.winnerInfo.totalScoreA}</td>
                            <td className="p-2 text-center text-red-800 bg-red-100">{result.winnerInfo.totalScoreB}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                ) : (
                  <div className="bg-slate-50 rounded-xl p-8 text-center border-2 border-dashed border-slate-200">
                    <p className="text-sm font-bold text-slate-400">மாதம், தேதி, நேரம் போட்டால் winner தெரியும்</p>
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Today's Kocharam Section */}
            <div className="mt-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                  <span className="w-2 h-8 bg-amber-500 rounded-full"></span>
                  இன்றைய கோச்சாரம் (Today's Transits)
                </h2>
                <div className="flex items-center gap-3 bg-white p-2 rounded-xl border-2 border-slate-100 shadow-sm">
                  <Calendar className="w-4 h-4 text-amber-500" />
                  <input 
                    type="date" 
                    value={kocharamDate}
                    onChange={(e) => setKocharamDate(e.target.value)}
                    className="text-xs font-bold text-slate-600 outline-none bg-transparent cursor-pointer"
                  />
                </div>
              </div>

              {loadingKocharam && (
                <div className="flex items-center gap-2 text-[10px] font-bold text-amber-600 animate-pulse mb-4">
                  <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                  கிரக நிலைகள் கணக்கிடப்படுகிறது...
                </div>
              )}

              {kocharamData ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Kocharam Rasi Chart */}
                  <div className="bg-white rounded-xl p-4 border-2 border-slate-100 shadow-sm">
                    <div className="grid grid-cols-4 aspect-square border-2 border-slate-800 relative bg-amber-50/30">
                      {ARASI.map((r, i) => {
                        const planets = kocharamData.grahas.filter((g: any) => g.rasi === r);
                        return (
                          <div key={r} className={`border border-slate-300 p-1 flex flex-col items-center justify-center relative ${
                            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].includes(i) ? "" : "invisible"
                          }`} style={{
                            gridArea: i === 0 ? "1/2" : i === 1 ? "1/3" : i === 2 ? "1/4" : i === 3 ? "2/4" :
                                      i === 4 ? "3/4" : i === 5 ? "4/4" : i === 6 ? "4/3" : i === 7 ? "4/2" :
                                      i === 8 ? "4/1" : i === 9 ? "3/1" : i === 10 ? "2/1" : "1/1"
                          }}>
                            <span className="text-[8px] font-bold text-slate-400 absolute top-0.5 left-0.5">{r}</span>
                            <div className="flex flex-wrap justify-center gap-0.5 mt-1">
                              {planets.map((p: any, idx: number) => (
                                <span key={idx} className="text-[9px] font-black px-1 rounded bg-white border border-slate-200 shadow-sm" style={{ color: GCOL[p.name] || '#000' }}>
                                  {p.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                      <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 pointer-events-none">
                        <div className="col-start-2 row-start-2 border-l border-t border-slate-300"></div>
                      </div>
                      <div className="absolute inset-[25%] border-2 border-slate-800 flex items-center justify-center bg-white z-10 shadow-inner">
                        <div className="text-center">
                          <div className="text-[10px] font-black text-amber-600 uppercase tracking-widest">KOCHARAM</div>
                          <div className="text-[8px] font-bold text-slate-400">{kocharamData.date}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Kocharam Details List */}
                  <div className="bg-white rounded-xl p-4 border-2 border-slate-100 shadow-sm overflow-hidden">
                    <div className="text-[10px] font-bold text-slate-400 uppercase mb-3 tracking-wider">கிரக நிலைகள் (Planetary Positions)</div>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                      {kocharamData.grahas.map((g: any, i: number) => (
                        <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                          <div className="flex items-center gap-3">
                            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: GCOL[g.name] || '#000' }}></div>
                            <span className="text-xs font-black text-slate-700">{g.name}</span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-[10px] font-bold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full">{g.rasi}</span>
                            <span className="text-[10px] font-mono font-bold text-slate-400">{g.deg.toFixed(1)}°</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : !loadingKocharam && (
                <div className="bg-slate-50 rounded-xl p-8 text-center border-2 border-dashed border-slate-200">
                  <p className="text-sm font-bold text-slate-400">கோச்சாரம் தரவு கிடைக்கவில்லை. மீண்டும் முயற்சிக்கவும்.</p>
                  <button 
                    onClick={() => {
                      setLoadingKocharam(true);
                      const data = getTodayKocharam();
                      if (data) setKocharamData(data);
                      setLoadingKocharam(false);
                    }}
                    className="mt-4 px-4 py-2 bg-amber-500 text-white text-xs font-bold rounded-lg hover:bg-amber-600 transition-colors"
                  >
                    தரவை புதுப்பிக்கவும் (Refresh Data)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
