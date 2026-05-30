/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BookOpen,
  Volume2,
  VolumeX,
  History,
  Sparkles,
  HelpCircle,
  X,
  Trash2,
  Bookmark,
  BookmarkCheck,
  Send,
  ArrowRight,
  Search,
  Share2,
  ListFilter,
  Eye,
  Info
} from "lucide-react";
import { ZenAudio } from "./audio";
import { RevelationData, ArchiveEntry } from "./types";
import { PRESET_QUOTES } from "./presets";
import AbstractBook from "./components/AbstractBook";

// Default golden color accent matching the Elegant Dark theme
const THEME_GOLD = "#D4AF37";

export default function App() {
  // Step workflow tracker
  const [step, setStep] = useState<"entrance" | "flipping" | "revelation">("entrance");
  
  // Input queries
  const [queryText, setQueryText] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  
  // Master volume and wind controls
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [windEnabled, setWindEnabled] = useState(false);
  
  // Real-time API or Preset result state
  const [revealed, setRevealed] = useState<RevelationData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Track recently viewed revelation sentences to prevent repetition or duplicate outputs
  const [recentTexts, setRecentTexts] = useState<string[]>([]);
  
  // Archive Sidebar
  const [showArchive, setShowArchive] = useState(false);
  const [archiveList, setArchiveList] = useState<ArchiveEntry[]>([]);
  const [archiveSearch, setArchiveSearch] = useState("");
  const [selectedArchiveViewLabel, setSelectedArchiveViewLabel] = useState<string | null>(null);
  
  // Dynamic design accent: Slowly moving background noise or colored gradients
  const [currentBgGlow, setCurrentBgGlow] = useState("rgba(212, 175, 55, 0.04)");

  // Share overlay
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState("");

  // Instruction Modal state
  const [showIntro, setShowIntro] = useState(false);

  // Load Archive from local storage upon initial boot
  useEffect(() => {
    try {
      const cached = localStorage.getItem("universal_book_archive");
      if (cached) {
        setArchiveList(JSON.parse(cached));
      }
    } catch (e) {
      console.warn("Could not retrieve local archive items:", e);
    }
  }, []);

  // Save changes to Archive
  const saveArchiveToLocal = (updated: ArchiveEntry[]) => {
    setArchiveList(updated);
    try {
      localStorage.setItem("universal_book_archive", JSON.stringify(updated));
    } catch (e) {
      console.error("Local storage transaction failed:", e);
    }
  };

  // Sound Engine syncs with Sound Enabled
  useEffect(() => {
    if (soundEnabled && windEnabled) {
      ZenAudio.toggleWind(true);
    } else {
      ZenAudio.toggleWind(false);
    }
  }, [soundEnabled, windEnabled]);

  // Fast trigger sound when enabling sound
  const handleToggleSound = () => {
    const nextState = !soundEnabled;
    setSoundEnabled(nextState);
    if (nextState) {
      // Warm gong to signal audio activated
      setTimeout(() => {
        ZenAudio.playTibetanBowl();
      }, 50);
    }
  };

  const handleToggleWind = () => {
    if (!soundEnabled) {
      // Force sound on if wind is toggled
      setSoundEnabled(true);
      setWindEnabled(true);
      setTimeout(() => {
        ZenAudio.playTibetanBowl();
      }, 50);
    } else {
      setWindEnabled(!windEnabled);
    }
  };

  // Submit trigger to request answer from Gemini API (with absolute offline fallback guarantee)
  const queryTheUniversalBook = async (customQuery?: string) => {
    if (isGenerating) return;
    setIsGenerating(true);
    setStep("flipping");
    
    const isRandom = !customQuery;
    const resolvedQueryText = customQuery || "";
    setActiveQuery(resolvedQueryText);

    // Play tactile page flip
    if (soundEnabled) {
      ZenAudio.playPageFlip();
    }

    try {
      const response = await fetch("/api/revelation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: resolvedQueryText,
          method: isRandom ? "random" : "query",
          recent: recentTexts // Pass recent outputs to avoid duplicates
        })
      });

      if (!response.ok) {
        throw new Error("API call returned standard error status");
      }

      const resJson = await response.json();
      if (resJson.success && resJson.data) {
        const payload: RevelationData = resJson.data;
        
        // Timeout to allow beautiful spinning book flip animation
        setTimeout(() => {
          setRevealed(payload);
          setCurrentBgGlow(payload.colorTheme);
          setStep("revelation");
          setIsGenerating(false);

          // Update recent queue helper, keeping maximum 7 items to prevent repetition
          setRecentTexts(prev => {
            const nextHistory = [payload.revelation, ...prev.filter(t => t !== payload.revelation)];
            return nextHistory.slice(0, 7);
          });

          if (soundEnabled) {
            ZenAudio.playTibetanBowl();
          }
        }, 1800);
      } else {
        throw new Error("Payload format error");
      }
    } catch (err) {
      console.warn("Backend or network unavailable. Summoning historical sacred prophecy...");
      
      // Select the best matches based on keyword filters when offline, or serve purely random Preset truths
      setTimeout(() => {
        // Exclude recent items from eligible presets to avoid duplication offline
        let eligiblePresets = PRESET_QUOTES.filter(p => !recentTexts.includes(p.revelation));
        if (eligiblePresets.length === 0) {
          eligiblePresets = PRESET_QUOTES; // reset pool if all have been exhausted
        }

        let selectedPreset = eligiblePresets[Math.floor(Math.random() * eligiblePresets.length)];
        
        if (resolvedQueryText) {
          const lower = resolvedQueryText.toLowerCase();
          let filteredBySentiment = eligiblePresets;
          if (lower.includes("压力") || lower.includes("累") || lower.includes("考研") || lower.includes("高考") || lower.includes("工作") || lower.includes("急") || lower.includes("慌")) {
            filteredBySentiment = eligiblePresets.filter(q => q.sentiment === "anxiety");
          } else if (lower.includes("哭") || lower.includes("伤心") || lower.includes("难过") || lower.includes("失恋") || lower.includes("孤独") || lower.includes("悲伤")) {
            filteredBySentiment = eligiblePresets.filter(q => q.sentiment === "sadness");
          } else if (lower.includes("怒") || lower.includes("气") || lower.includes("恨") || lower.includes("烦") || lower.includes("暴躁")) {
            filteredBySentiment = eligiblePresets.filter(q => q.sentiment === "anger");
          } else if (lower.includes("迷茫") || lower.includes("虚无") || lower.includes("不懂") || lower.includes("选择") || lower.includes("去哪")) {
            filteredBySentiment = eligiblePresets.filter(q => q.sentiment === "confusion");
          }
          if (filteredBySentiment.length > 0) {
            selectedPreset = filteredBySentiment[Math.floor(Math.random() * filteredBySentiment.length)];
          }
        }

        setRevealed({
          revelation: selectedPreset.revelation,
          sentiment: selectedPreset.sentiment,
          sentimentChinese: selectedPreset.sentimentChinese,
          colorTheme: selectedPreset.colorTheme
        });
        setCurrentBgGlow(selectedPreset.colorTheme);
        setStep("revelation");
        setIsGenerating(false);

        // Update recent queue helper
        setRecentTexts(prev => {
          const nextHistory = [selectedPreset.revelation, ...prev.filter(t => t !== selectedPreset.revelation)];
          return nextHistory.slice(0, 7);
        });

        if (soundEnabled) {
          ZenAudio.playTibetanBowl();
        }
      }, 1600);
    }
  };

  // Add current revelation to local Archive Cupboard
  const handleToggleArchiveSave = () => {
    if (!revealed) return;
    
    const existingIndex = archiveList.findIndex(x => x.revelation === revealed.revelation);
    if (existingIndex >= 0) {
      // Remove it (Toggle off)
      const filtered = archiveList.filter((_, i) => i !== existingIndex);
      saveArchiveToLocal(filtered);
      showFeedback("已将此页从‘答案之匣’中移除");
    } else {
      // Add it
      const newEntry: ArchiveEntry = {
        id: "arch_" + Date.now(),
        revelation: revealed.revelation,
        query: activeQuery ? `“${activeQuery}”` : "缘分翻页",
        sentiment: revealed.sentiment,
        sentimentChinese: revealed.sentimentChinese,
        colorTheme: revealed.colorTheme,
        timestamp: new Date().toLocaleString("zh-CN", {
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit"
        })
      };
      saveArchiveToLocal([newEntry, ...archiveList]);
      showFeedback("已将启示珍藏于‘答案之匣’");
    }
  };

  // Delete specific archive relic
  const handleDeleteArchivedItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = archiveList.filter(x => x.id !== id);
    saveArchiveToLocal(updated);
    showFeedback("已抹去该项收藏");
  };

  // Helper notice notification
  const showFeedback = (text: string) => {
    setFeedbackMsg(text);
    setTimeout(() => {
      setFeedbackMsg("");
    }, 2500);
  };

  // Share text builder
  const handleShareRevelation = (text: string, index?: number) => {
    const shareMessage = `《万能之书》赠我的命运谶言：\n“${text}”\n闭上双眼，轻扣心扉，翻开属于你的人生解答。`;
    navigator.clipboard.writeText(shareMessage)
      .then(() => {
        if (index !== undefined) {
          setCopiedIndex(index);
          setTimeout(() => setCopiedIndex(null), 2000);
        } else {
          showFeedback("启示已写在剪贴板中，去分享吧");
        }
      })
      .catch(() => {
        showFeedback("无法复制到剪贴板，请手动圈选");
      });
  };

  // Back to entrance cover
  const handleReturnToCover = () => {
    if (soundEnabled) {
      ZenAudio.playPageFlip();
    }
    setStep("entrance");
    setQueryText("");
    setActiveQuery("");
    setCurrentBgGlow("rgba(212, 175, 55, 0.04)");
  };

  // Search filtered Archive lists
  const filteredArchive = archiveList.filter(item => {
    const searchLow = archiveSearch.toLowerCase();
    return (
      item.revelation.toLowerCase().includes(searchLow) ||
      item.query.toLowerCase().includes(searchLow) ||
      item.sentimentChinese.toLowerCase().includes(searchLow)
    );
  });

  const isCurrentRevealedArchived = revealed
    ? archiveList.some(item => item.revelation === revealed.revelation)
    : false;

  return (
    <div className="w-full h-full bg-pure-black text-[#F5F5F0] flex flex-col items-center justify-between p-6 sm:p-12 md:p-16 font-sans relative overflow-hidden transition-all duration-1000" id="main-skyline">
      
      {/* Background Micro Particle Field and Pulsing Radial Portal matching the active state */}
      <div 
        className="absolute inset-0 transition-all duration-[2000ms] ease-out pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${currentBgGlow} 0%, rgba(0, 0, 0, 0) 75%)`
        }} 
      />
      
      {/* Absolute faint celestial starry particles */}
      <div className="absolute inset-0 z-0 opacity-15 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

      {/* Dynamic Glow Strip under-lighting */}
      <div className="absolute bottom-0 left-12 right-12 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/15 to-transparent pointer-events-none" />

      {/* Decorative Side Rails from 'Elegant Dark' spec */}
      <div className="hidden md:block absolute left-8 top-1/2 -translate-y-1/2 opacity-25 select-none pointer-events-none">
        <div className="[writing-mode:vertical-rl] rotate-180 text-[10px] tracking-[0.6em] text-neutral-500 font-light uppercase">
          FRAGMENT LXXII • {revealed?.sentimentChinese || "THE UNIVERSE"}
        </div>
      </div>
      <div className="hidden md:block absolute right-8 top-1/2 -translate-y-1/2 opacity-25 select-none pointer-events-none">
        <div className="[writing-mode:vertical-rl] text-[10px] tracking-[0.6em] text-neutral-500 font-light uppercase">
          SEQUENCE 09.21 • BOOK OF ANSWERS
        </div>
      </div>

      {/* TOP HEADER: Branding & Control Deck */}
      <div className="z-20 w-full flex justify-between items-center opacity-85" id="header_nav">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full border border-[#D4AF37]/35 flex items-center justify-center bg-black">
            <span className="text-[#D4AF37] font-serif font-light text-sm italic">书</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-[0.4em] text-[#E5E4E2] font-semibold">万能之书</span>
            <span className="text-[9px] tracking-widest text-[#D4AF37]/60 font-light uppercase">The Universal Book</span>
          </div>
        </div>

        {/* Ambient Settings & Audio Controller */}
        <div className="flex items-center gap-4 sm:gap-6 text-xs tracking-widest uppercase text-neutral-400">
          {/* Sounds Deck with responsive volume symbols */}
          <button
            onClick={handleToggleSound}
            className="flex items-center gap-2 hover:text-white transition-colors duration-300 py-1 px-2.5 rounded-full border border-neutral-800 bg-neutral-950/40 text-[10px]"
            title={soundEnabled ? "音效已开启" : "音效已静音"}
            id="toggle_sound_btn"
          >
            {soundEnabled ? (
              <>
                <Volume2 size={13} className="text-[#D4AF37] animate-pulse" />
                <span className="text-neutral-200">古典音效</span>
              </>
            ) : (
              <>
                <VolumeX size={13} className="text-neutral-500" />
                <span className="opacity-60 text-neutral-500">已静音</span>
              </>
            )}
          </button>

          {/* Wind Ambient Synth toggle */}
          <button
            onClick={handleToggleWind}
            className={`flex items-center gap-2 hover:text-white transition-colors duration-300 py-1 px-2.5 rounded-full border text-[10px] ${
              windEnabled && soundEnabled
                ? "border-[#D4AF37]/40 bg-neutral-900/60 text-white"
                : "border-neutral-800 bg-neutral-950/40 text-neutral-500"
            }`}
            title="开启/关闭空灵背景呼吸声"
            id="toggle_wind_btn"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 opacity-65 inline-block animate-ping" style={{ display: windEnabled && soundEnabled ? "block" : "none" }}></span>
            <span>空灵白噪</span>
          </button>

          {/* Guidelines info */}
          <button
            onClick={() => setShowIntro(true)}
            className="p-1 hover:text-[#D4AF37] transition-colors"
            title="查看心悟指南"
            id="open_guide_btn"
          >
            <HelpCircle size={15} />
          </button>
        </div>
      </div>

      {/* MAIN SCREEN ROUTER */}
      <div className="z-10 flex-grow flex flex-col items-center justify-center w-full max-w-4xl px-4 md:px-8 text-center py-6">
        <AnimatePresence mode="wait">
          
          {/* STEP A: ENTRANCE COVER (仪式感交互中心) */}
          {step === "entrance" && (
            <motion.div
              key="entrance"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.8 }}
              className="flex flex-col items-center space-y-12 w-full max-w-xl"
              id="entrance_screen"
            >
              {/* Decorative thin alignment golden line */}
              <div className="w-px h-12 bg-gradient-to-b from-transparent via-[#D4AF37]/50 to-transparent opacity-60"></div>
              
              <div className="space-y-4">
                <span className="text-[10px] sm:text-xs tracking-[0.5em] font-light text-[#D4AF37] opacity-80 uppercase block">
                  — 闭上眼，默诵你此时的烦忧 —
                </span>
                <p className="text-neutral-400 text-xs max-w-sm mx-auto leading-relaxed">
                  向万能之书倾诉或随意翻开一页，即可在微光中浮现指引人生的安宁之辞。
                </p>
              </div>

              {/* Central Abstract Book Sacred Geometry Component */}
              <div className="py-2">
                <AbstractBook
                  glowColor={THEME_GOLD}
                  isGenerating={isGenerating}
                  onClick={() => queryTheUniversalBook()}
                />
              </div>

              {/* Directed Query Custom Drawer-less Minimal Input Panel */}
              <div className="w-full bg-neutral-900/40 border border-white/5 rounded-2xl p-4 sm:p-6 backdrop-blur-md shadow-2xl space-y-4 max-w-md">
                <div className="flex items-center gap-2 opacity-50 justify-center">
                  <Sparkles size={11} className="text-[#D4AF37]" />
                  <span className="text-[9px] uppercase tracking-widest text-[#D4AF37]">写下或倾诉当下的困惑 (定向答案)</span>
                </div>

                <div className="relative flex items-center justify-between border-b border-neutral-800/80 focus-within:border-[#D4AF37]/50 transition-colors py-1.5">
                  <input
                    type="text"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    placeholder="输入不解... 例如: 考研压力太大，想过要放弃"
                    className="w-full bg-transparent text-sm text-[#F5F5F0] placeholder-neutral-600 focus:outline-none pr-10 font-sans tracking-wide"
                    id="user_query_input"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && queryText.trim()) {
                        queryTheUniversalBook(queryText.trim());
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      if (queryText.trim()) {
                        queryTheUniversalBook(queryText.trim());
                      }
                    }}
                    disabled={!queryText.trim()}
                    className={`p-1.5 rounded-full transition-all ${
                      queryText.trim()
                        ? "text-[#D4AF37] hover:bg-neutral-800"
                        : "text-neutral-700 cursor-not-allowed"
                    }`}
                    title="投递求答"
                    id="submit_query_btn"
                  >
                    <Send size={15} />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 justify-center pt-1.5">
                  <span className="text-[9px] text-neutral-600 self-center">试一试:</span>
                  <button
                    onClick={() => {
                      setQueryText("考研压力太大，想放弃怎么办");
                      queryTheUniversalBook("考研压力太大，想放弃怎么办");
                    }}
                    className="text-[9px] px-2.5 py-1 rounded-full border border-neutral-800 bg-neutral-950/40 hover:border-[#D4AF37]/30 hover:text-neutral-200 text-neutral-500 transition-all font-sans"
                  >
                    “考研压力大想放弃”
                  </button>
                  <button
                    onClick={() => {
                      setQueryText("不知去向何处，对工作和前途感到迷茫");
                      queryTheUniversalBook("不知去向何处，对工作和前途感到迷茫");
                    }}
                    className="text-[9px] px-2.5 py-1 rounded-full border border-neutral-800 bg-neutral-950/40 hover:border-[#D4AF37]/30 hover:text-neutral-200 text-neutral-500 transition-all font-sans"
                  >
                    “前途迷茫，工作不知何去”
                  </button>
                </div>
              </div>

              {/* Decorative subtle element */}
              <div className="w-px h-12 bg-gradient-to-t from-transparent via-[#D4AF37]/50 to-transparent opacity-60"></div>
            </motion.div>
          )}

          {/* STEP B: FLIPPING TRANSITION (默念翻页与能量聚拢页) */}
          {step === "flipping" && (
            <motion.div
              key="flipping"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-center justify-center space-y-12 py-12"
              id="flipping_portal"
            >
              {/* Dynamic Aura Ring */}
              <div className="relative w-36 h-36 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-dashed border-[#D4AF37]/25 animate-spin duration-1000" style={{ animationDuration: '4s' }} />
                <div className="absolute inset-3 rounded-full border border-neutral-800 animate-pulse duration-1000" />
                <BookOpen size={42} className="text-[#D4AF37] animate-bounce duration-1000 opacity-80" />
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-serif italic text-neutral-300 tracking-[0.4em]">万能之书 正在为你开启扉页</h3>
                <p className="text-[10px] text-neutral-500 tracking-[0.2em] font-sans">
                  {activeQuery ? `寻答：“${activeQuery}”` : "凭藉此生缘分，凝聚世间谶言..."}
                </p>
              </div>

              {/* Fake Audio spectrum mimic sound loading */}
              {soundEnabled && (
                <div className="flex items-center gap-1.5 h-4 justify-center">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="w-0.5 bg-[#D4AF37] rounded-full visualizer-bar"
                      style={{
                        height: "100%",
                        animationDelay: `${i * 0.15}s`,
                        animationDuration: `${0.6 + i * 0.1}s`
                      }}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* STEP C: THE REVELATION DISPLAY (终极真理显现页) */}
          {step === "revelation" && revealed && (
            <motion.div
              key="revelation"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 1.2 }}
              className="flex flex-col items-center space-y-12 w-full max-w-2xl py-6"
              id="revelation_display"
            >
              {/* Top aesthetic index ornament line */}
              <div className="w-px h-16 bg-gradient-to-b from-transparent via-[#D4AF37] to-transparent opacity-80"></div>

              <div className="space-y-8 relative">
                {/* Sentiment Stamp Badge */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.8 }}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#D4AF37]/30 bg-black/80 shadow-lg text-[10px] tracking-[0.25em] text-[#D4AF37] uppercase font-sans mx-auto"
                >
                  <span className="w-1.5 h-1.5 rounded-full inline-block animate-ping" style={{ backgroundColor: revealed.colorTheme }} />
                  <span>{revealed.sentimentChinese}</span>
                </motion.div>

                {/* Main Prophet Revelation text layout */}
                <motion.h1
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6, duration: 2.0 }}
                  className="text-2xl sm:text-3xl md:text-4xl leading-relaxed sm:leading-loose font-serif italic text-neutral-100 px-6 sm:px-12 stroke-neutral-900 font-medium select-text tracking-wide whitespace-pre-wrap ink-text"
                >
                  “{revealed.revelation}”
                </motion.h1>

                {/* Subtitle query trace indicator */}
                {activeQuery ? (
                  <p className="text-xs tracking-widest text-[#D4AF37]/60 uppercase font-sans">
                    — 解你困局: {`“${activeQuery}”`}
                  </p>
                ) : (
                  <p className="text-xs tracking-[0.2em] text-[#D4AF37]/60 uppercase font-sans">
                    — 缘由深处 · 万物生长有定
                  </p>
                )}
              </div>

              {/* Action utilities bar */}
              <div className="flex items-center gap-4 pt-4">
                {/* Archive collector button */}
                <button
                  onClick={handleToggleArchiveSave}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs tracking-widest uppercase transition-all duration-300 border ${
                    isCurrentRevealedArchived
                      ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]"
                      : "border-neutral-800 bg-neutral-950 hover:border-neutral-700 text-neutral-300"
                  }`}
                  title="存入 答案之匣"
                  id="archive_toggle_btn"
                >
                  {isCurrentRevealedArchived ? (
                    <>
                      <BookmarkCheck size={13} />
                      <span>已珍藏</span>
                    </>
                  ) : (
                    <>
                      <Bookmark size={13} />
                      <span>珍藏此页</span>
                    </>
                  )}
                </button>

                {/* Copy / Share button */}
                <button
                  onClick={() => handleShareRevelation(revealed.revelation)}
                  className="flex items-center gap-2 px-4 py-2 rounded-full text-xs tracking-widest uppercase transition-all duration-300 border border-neutral-800 bg-neutral-950 hover:border-neutral-700 hover:text-white text-neutral-300"
                  title="复制命运句签"
                  id="share_btn"
                >
                  <Share2 size={13} />
                  <span>复制分享</span>
                </button>
              </div>

              {/* Bottom return and retry selectors */}
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8 pt-8 z-10 w-full justify-center">
                <button
                  onClick={handleReturnToCover}
                  className="text-xs text-neutral-500 hover:text-neutral-200 transition-colors tracking-widest uppercase border-b border-transparent hover:border-neutral-500 py-1"
                  id="return_cover_btn"
                >
                  ← 合上万能之书 (返回书扉)
                </button>

                <div className="hidden sm:block text-neutral-800">|</div>

                <button
                  onClick={() => {
                    if (activeQuery) {
                      queryTheUniversalBook(activeQuery);
                    } else {
                      queryTheUniversalBook();
                    }
                  }}
                  className="inline-flex items-center gap-2 text-xs text-[#D4AF37] hover:text-[#f3d368] transition-colors tracking-widest uppercase border-b border-transparent hover:border-[#D4AF37] py-1"
                  id="reload_revelation_btn"
                >
                  <span>再次叩求神谕</span>
                  <ArrowRight size={13} />
                </button>
              </div>

              {/* Ornament line */}
              <div className="w-px h-16 bg-gradient-to-t from-transparent via-[#D4AF37] to-transparent opacity-80"></div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* FOOTER INTERACTION LAYER */}
      <div className="z-10 w-full pt-6 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center sm:items-end gap-4" id="footer_actions">
        {/* Current status display */}
        <div className="flex flex-col items-center sm:items-start text-center sm:text-left space-y-1">
          <span className="text-[10px] uppercase tracking-wider text-[#D4AF37]/80">万能之书 · 状态印迹</span>
          <span className="text-[11px] font-serif text-neutral-400 italic">
            {step === "entrance" && "书扉半掩，静待有缘之人"}
            {step === "flipping" && "命运之轮正在轻盈流转"}
            {step === "revelation" && `谶言结成：${revealed?.sentimentChinese || "安顿心灵"}`}
          </span>
        </div>

        {/* Bottom micro interaction: Double Click hint/ guidance */}
        <div className="text-[9px] uppercase tracking-widest text-neutral-600 font-sans hidden md:block">
          {step === "revelation" ? "💡 点击“珍藏此页”可将金句沉淀于“答案之匣”" : "💡 多次点击浮动书脊，亦可以随机获得启示"}
        </div>

        {/* Collected Archive drawer entry button with precise counter */}
        <button
          onClick={() => setShowArchive(true)}
          className="group flex items-center gap-3 hover:text-white transition-colors py-1.5 px-4 rounded-full border border-neutral-800 bg-neutral-900/60"
          title="翻开 答案之匣/收藏页"
          id="open_archive_drawer_btn"
        >
          <div className="flex flex-col items-end">
            <span className="text-[9px] uppercase tracking-tighter text-[#D4AF37]">答案之匣 (收藏)</span>
            <span className="text-[11px] font-serif text-neutral-400">{archiveList.length} 段Collected Truths</span>
          </div>
          <div className="w-6 h-6 flex flex-col justify-between items-center py-1.5 border-l border-neutral-800 pl-3">
            <History size={15} className="text-[#D4AF37] group-hover:rotate-12 transition-transform" />
          </div>
        </button>
      </div>

      {/* SIDEBAR: ANSWERS CUPBOARD SLIDER (收藏夹 - 答案之匣) */}
      <AnimatePresence>
        {showArchive && (
          <>
            {/* Dark Mask overlay behind */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowArchive(false);
                setSelectedArchiveViewLabel(null);
              }}
              className="absolute inset-0 bg-black z-30 pointer-events-auto"
            />

            {/* Main drawer slider */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 180 }}
              className="absolute right-0 top-0 bottom-0 w-full sm:w-[450px] bg-pure-black border-l border-neutral-800 z-40 p-6 sm:p-8 flex flex-col justify-between"
              id="archive_drawer"
            >
              {/* Drawer Top Header Area */}
              <div className="space-y-6">
                <div className="flex justify-between items-center pb-4 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <History className="text-[#D4AF37]" size={18} />
                    <div>
                      <h2 className="text-sm tracking-widest font-serif text-neutral-100">答案之匣 • 收集的历史</h2>
                      <p className="text-[9px] text-[#D4AF37] font-sans tracking-wider uppercase">ARCHIVED REVELATIONS</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setShowArchive(false);
                      setSelectedArchiveViewLabel(null);
                    }}
                    className="p-1.5 hover:bg-neutral-900 rounded-full text-neutral-400 hover:text-white transition-colors"
                    id="close_archive_relic_btn"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Filter and search tools inside drawer */}
                <div className="relative flex items-center bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-1.5">
                  <Search size={14} className="text-neutral-500 mr-2" />
                  <input
                    type="text"
                    value={archiveSearch}
                    onChange={(e) => setArchiveSearch(e.target.value)}
                    placeholder="在积攒的谶言中寻找解药..."
                    className="w-full bg-transparent text-xs focus:outline-none placeholder-neutral-700 text-[#F5F5F0]"
                    id="search_archive_input"
                  />
                  {archiveSearch && (
                    <button onClick={() => setArchiveSearch("")} className="text-neutral-500 hover:text-white">
                      <X size={12} />
                    </button>
                  )}
                </div>

                {/* Relic count summary header */}
                <div className="flex justify-between items-center text-[10px] text-neutral-500 font-sans tracking-wide px-1">
                  <span>共收集了 {filteredArchive.length} 条启迪金句</span>
                  <button
                    onClick={() => {
                      if (confirm("确定要格式化‘答案之匣’，抹去所有记忆吗？")) {
                        saveArchiveToLocal([]);
                        setSelectedArchiveViewLabel(null);
                        showFeedback("尘封的所有记忆均已烟消云散");
                      }
                    }}
                    className="hover:text-red-400 transition-colors flex items-center gap-1 text-[10px]"
                    title="清空所有珍宝"
                    id="clear_all_archive_btn"
                  >
                    <Trash2 size={11} />
                    <span>清空所有</span>
                  </button>
                </div>
              </div>

              {/* LIST BODY (Scrollable contents container) */}
              <div className="flex-grow my-6 overflow-y-auto pr-1 space-y-4 no-scrollbar" id="archive_list_scroll">
                {filteredArchive.length === 0 ? (
                  <div className="h-48 flex flex-col items-center justify-center text-center space-y-3 opacity-60">
                    <BookOpen size={24} className="text-neutral-700" />
                    <p className="text-xs text-neutral-500 font-nan">
                      {archiveSearch ? "在这片思绪里未寻得相符的真相" : "答案之匣空空如也。\n在翻开启示页时，点击“珍藏此页”即可收纳于此。"}
                    </p>
                  </div>
                ) : (
                  filteredArchive.map((relic, index) => {
                    const isCopied = copiedIndex === index;
                    return (
                      <div
                        key={relic.id}
                        onClick={() => {
                          // Preview the selected relic immediately in the main screen!
                          setSelectedArchiveViewLabel(relic.revelation);
                          setRevealed({
                            revelation: relic.revelation,
                            sentiment: relic.sentiment as any,
                            sentimentChinese: relic.sentimentChinese,
                            colorTheme: relic.colorTheme
                          });
                          // Fetch actual query
                          setActiveQuery(relic.query.replace(/[“”]/g, "") === "缘分翻页" ? "" : relic.query.replace(/[“”]/g, ""));
                          setCurrentBgGlow(relic.colorTheme);
                          setStep("revelation");
                          setShowArchive(false);
                        }}
                        className={`group/item border text-left p-4 rounded-xl transition-all duration-300 relative overflow-hidden cursor-pointer ${
                          selectedArchiveViewLabel === relic.revelation
                            ? "border-[#D4AF37] bg-[#D4AF37]/5"
                            : "border-neutral-800 bg-neutral-950/70 hover:border-neutral-700 hover:bg-neutral-900/60"
                        }`}
                      >
                        {/* Sentiment strip badge */}
                        <div className="absolute top-0 left-0 bottom-0 w-1 transition-all" style={{ backgroundColor: relic.colorTheme }} />
                        
                        <div className="flex justify-between items-start pl-1 text-[10px] text-neutral-500 mb-2 font-sans">
                          <span className="text-[#D4AF37]/80 tracking-widest">{relic.sentimentChinese}</span>
                          <span className="opacity-70 text-[9px]">{relic.timestamp}</span>
                        </div>

                        <p className="font-serif italic text-xs leading-relaxed text-neutral-200 pl-1 mb-3 text-justify">
                          “{relic.revelation}”
                        </p>

                        <div className="flex justify-between items-center pl-1 pt-2 border-t border-white/5 text-[9px] text-neutral-600">
                          <span className="truncate max-w-[190px]">源于: {relic.query}</span>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleShareRevelation(relic.revelation, index);
                              }}
                              className="hover:text-[#D4AF37] transition-colors p-1"
                              title="点击复制此段"
                            >
                              <span className="text-[9px] text-[#D4AF37] opacity-80">{isCopied ? "已复制" : "复制"}</span>
                            </button>
                            <button
                              onClick={(e) => handleDeleteArchivedItem(relic.id, e)}
                              className="hover:text-red-400 text-neutral-700 transition-colors p-1"
                              title="遗忘此启示"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom footer inside drawer */}
              <div className="pt-4 border-t border-white/5 text-center text-[10px] text-neutral-600 space-y-1 font-sans">
                <p>《万能之书》• 一页一尘，一纸一境界</p>
                <p className="text-[9px] font-serif italic text-neutral-700">The Book of Answers will guide you through the darkness.</p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* OVERLAY POPUP: INSTRUCTION MODAL (心悟指南) */}
      <AnimatePresence>
        {showIntro && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4" id="guide_modal">
            {/* Shaded backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.7 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowIntro(false)}
              className="absolute inset-0 bg-black"
            />

            {/* Modal Body Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative bg-neutral-950 border border-neutral-800 rounded-3xl p-6 sm:p-8 max-w-md w-full text-left space-y-6 shadow-2xl z-10 font-sans"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <Info className="text-[#D4AF37]" size={18} />
                  <h3 className="text-sm font-serif tracking-widest text-[#F5F5F0]">《万能之书》心悟指南</h3>
                </div>
                <button
                  onClick={() => setShowIntro(false)}
                  className="p-1 hover:bg-neutral-800 rounded-full text-neutral-400 transition-colors"
                  id="close_guide_btn"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="space-y-4 text-xs text-neutral-400 leading-relaxed font-sans">
                <div className="space-y-1">
                  <p className="text-neutral-200 font-medium tracking-wide">什么是《万能之书》？</p>
                  <p>这是一份极简的情感解压与哲学启示盒。无论您当下身处何种情绪泥淖（悲伤、焦虑、迷茫、执念），在这里通过深呼吸即可卸下前行重负。</p>
                </div>

                <div className="space-y-1">
                  <p className="text-neutral-200 font-medium tracking-wide">两种启迪获取途径：</p>
                  <p>• <strong className="text-[#D4AF37]/90 font-normal">缘分轻拂：</strong> 直接合拢心弦，轻按“浮动书脊”，万能之书在几千行诗作古训中，自动翻开最为灵通的一页赠予你。</p>
                  <p>• <strong className="text-[#D4AF37]/90 font-normal">倾心而书：</strong> 在框内留下当下的具体难关，万能之书通过人工智能理解情感基调，定向匹配直击心灵的最柔和答复和色彩。</p>
                </div>

                <div className="space-y-1">
                  <p className="text-neutral-200 font-medium tracking-wide">深层空灵声效：</p>
                  <p>上方导航处可自由开启“空灵白噪”；它使用了基于 Web Audio 合成原理所特制的风谷林籁呼吸声，帮助您在深夜快速放松，破除各种尘世烦忧。</p>
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 flex justify-end">
                <button
                  onClick={() => setShowIntro(false)}
                  className="px-4 py-1.5 rounded-full bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#D4AF37] text-[10px] tracking-wider uppercase transition-colors"
                  id="guide_confirm_btn"
                >
                  已了然于心
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FLOATING BANNER NOTIFICATION COURIER */}
      <AnimatePresence>
        {feedbackMsg && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full border border-[#D4AF37]/40 bg-black/90 text-[10px] text-[#D4AF37] tracking-[0.2em] uppercase font-sans shadow-2xl flex items-center gap-2"
            id="toast-notification"
          >
            <Sparkles size={11} className="animate-spin duration-1000" />
            <span>{feedbackMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
