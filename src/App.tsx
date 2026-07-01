import { useState, useEffect, useMemo, FormEvent, MouseEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Stethoscope,
  Activity,
  HeartPulse,
  Plus,
  Trash2,
  History,
  Sparkles,
  Clock,
  ArrowRight,
  Check,
  Info,
  AlertTriangle,
  User,
  Calendar,
  X,
  AlertCircle,
  ShieldAlert,
  ArrowLeft,
  Copy,
  RotateCcw,
  FileText,
  ChevronRight,
  ClipboardCheck,
  ChevronDown,
  UserCheck
} from "lucide-react";
import {
  Demographics,
  Condition,
  MedicationSuggestion,
  RecommendedSpecialist,
  AssessmentInfo,
  AnalysisResponse,
  SavedAssessment
} from "./types";

// Predefined medical symptoms grouped by category
const SYMPTOM_CATEGORIES = [
  {
    name: "General & Vitality",
    symptoms: ["Fever", "Fatigue", "Chills", "Body aches", "Night sweats", "Unexplained weight loss", "Loss of appetite"]
  },
  {
    name: "Head, Cognitive & ENT",
    symptoms: ["Headache", "Dizziness", "Brain fog", "Sore throat", "Runny nose", "Nasal congestion", "Earache", "Stiff neck", "Sinus pressure"]
  },
  {
    name: "Cardiorespiratory",
    symptoms: ["Cough", "Shortness of breath", "Chest tightness", "Heart palpitations", "Wheezing"]
  },
  {
    name: "Digestive & Gastrointestinal",
    symptoms: ["Nausea", "Stomach cramps", "Bloating", "Heartburn", "Diarrhea", "Vomiting", "Constipation", "Acid reflux"]
  },
  {
    name: "Musculoskeletal",
    symptoms: ["Joint pain", "Muscle stiffness", "Lower back pain", "Muscle cramps", "Neck stiffness"]
  },
  {
    name: "Dermatological (Skin)",
    symptoms: ["Skin rash", "Itching", "Hives", "Swelling", "Dry / flaking skin", "Red patches"]
  }
];

// Reassuring medical evaluation messages displayed during analysis
const DIAGNOSTIC_MESSAGES = [
  "Correlating neurological and systemic signals...",
  "Analyzing respiratory pathway markers...",
  "Evaluating potential gastrointestinal correlations...",
  "Cross-referencing symptoms with recommended specialists...",
  "Synthesizing safe over-the-counter medication profiles...",
  "Formulating patient clinical checklist questions...",
  "Applying standard emergency clinical safeguards..."
];

export default function App() {
  // App state
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [customSymptomInput, setCustomSymptomInput] = useState("");
  const [addedCustomSymptoms, setAddedCustomSymptoms] = useState<string[]>([]);
  const [demographics, setDemographics] = useState<Demographics>({
    age: "",
    gender: "",
    duration: ""
  });
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [diagnosticMsgIndex, setDiagnosticMsgIndex] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedAssessments, setSavedAssessments] = useState<SavedAssessment[]>([]);
  const [viewingSavedId, setViewingSavedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"analyze" | "history">("analyze");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Load saved assessments from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("medoctor_assessments");
      if (stored) {
        setSavedAssessments(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load assessments from localStorage:", e);
    }
  }, []);

  // Save assessments to localStorage
  const saveAssessmentsToLocal = (newAssessments: SavedAssessment[]) => {
    try {
      localStorage.setItem("medoctor_assessments", JSON.stringify(newAssessments));
      setSavedAssessments(newAssessments);
    } catch (e) {
      console.error("Failed to save assessments to localStorage:", e);
    }
  };

  // Cycle reassuring clinical messages during analysis
  useEffect(() => {
    let interval: any;
    if (isAnalyzing) {
      interval = setInterval(() => {
        setDiagnosticMsgIndex((prev) => (prev + 1) % DIAGNOSTIC_MESSAGES.length);
      }, 2500);
    } else {
      setDiagnosticMsgIndex(0);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  // Handle symptom toggling
  const handleToggleSymptom = (symptom: string) => {
    if (selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms(selectedSymptoms.filter((s) => s !== symptom));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
  };

  // Add custom symptom text to custom symptoms list
  const handleAddCustomSymptom = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customSymptomInput.trim();
    if (trimmed) {
      if (!addedCustomSymptoms.includes(trimmed)) {
        setAddedCustomSymptoms([...addedCustomSymptoms, trimmed]);
      }
      setCustomSymptomInput("");
    }
  };

  // Remove added custom symptom
  const handleRemoveCustomSymptom = (symptom: string) => {
    setAddedCustomSymptoms(addedCustomSymptoms.filter((s) => s !== symptom));
  };

  // Gather all symptoms (predefined + custom)
  const allSymptoms = useMemo(() => {
    return [...selectedSymptoms, ...addedCustomSymptoms];
  }, [selectedSymptoms, addedCustomSymptoms]);

  // Submit symptoms to backend for LLM evaluation
  const handleAnalyzeSymptoms = async () => {
    if (allSymptoms.length === 0) {
      setError("Please select at least one symptom or describe custom symptoms before continuing.");
      return;
    }

    if (!demographics.duration) {
      setError("Please specify the duration of your symptoms in Step 03 before continuing.");
      return;
    }

    if (!demographics.age || !demographics.age.trim()) {
      setError("Please specify your age in Step 04 before continuing.");
      return;
    }

    const ageNum = parseInt(demographics.age.trim(), 10);
    if (isNaN(ageNum) || ageNum < 0 || ageNum > 125) {
      setError("Please specify a valid age (0-125) in Step 04 before continuing.");
      return;
    }

    if (!demographics.gender) {
      setError("Please select your biological gender in Step 04 before continuing.");
      return;
    }

    setError(null);
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          symptoms: selectedSymptoms,
          customSymptoms: addedCustomSymptoms.join(", "),
          demographics: {
            age: demographics.age,
            gender: demographics.gender,
            duration: demographics.duration
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to analyze symptoms.");
      }

      const data: AnalysisResponse = await response.json();
      setAnalysisResult(data);
      
      // Auto-save to local history
      const newSaved: SavedAssessment = {
        id: "assessment_" + Date.now(),
        date: new Date().toLocaleString(),
        symptoms: selectedSymptoms,
        customSymptoms: addedCustomSymptoms.join(", "),
        demographics: { ...demographics },
        result: data
      };
      
      const updatedHistory = [newSaved, ...savedAssessments];
      saveAssessmentsToLocal(updatedHistory);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during symptom analysis. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Reset current form state to start over
  const handleReset = () => {
    setSelectedSymptoms([]);
    setCustomSymptomInput("");
    setAddedCustomSymptoms([]);
    setDemographics({ age: "", gender: "", duration: "" });
    setAnalysisResult(null);
    setViewingSavedId(null);
    setError(null);
  };

  // View historical report
  const handleViewSaved = (id: string) => {
    const found = savedAssessments.find((a) => a.id === id);
    if (found) {
      setViewingSavedId(id);
      setAnalysisResult(found.result);
      setSelectedSymptoms(found.symptoms);
      setAddedCustomSymptoms(found.customSymptoms ? found.customSymptoms.split(", ").filter(Boolean) : []);
      setDemographics(found.demographics);
      setActiveTab("analyze");
      setMobileMenuOpen(false);
    }
  };

  // Delete historical report
  const handleDeleteSaved = (id: string, e: MouseEvent) => {
    e.stopPropagation();
    const updated = savedAssessments.filter((a) => a.id !== id);
    saveAssessmentsToLocal(updated);
    if (viewingSavedId === id) {
      handleReset();
    }
  };

  // Copy prescription/remedy directions to clipboard
  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Categorize colors based on severity
  const getSeverityStyles = (severity: string) => {
    const s = (severity || "").toLowerCase();
    if (s.includes("high") || s.includes("severe")) {
      return {
        bg: "bg-red-500/10 border-red-500/30 text-red-200",
        badge: "bg-red-600 text-white shadow-xs shadow-red-500/20",
        icon: "text-red-400",
        glow: "shadow-[0_0_15px_rgba(239,68,68,0.15)]",
        border: "border-red-500/40"
      };
    } else if (s.includes("medium") || s.includes("moderate")) {
      return {
        bg: "bg-amber-500/10 border-amber-500/30 text-amber-200",
        badge: "bg-amber-500 text-white shadow-xs shadow-amber-500/20",
        icon: "text-amber-400",
        glow: "shadow-[0_0_15px_rgba(245,158,11,0.15)]",
        border: "border-amber-500/40"
      };
    } else {
      return {
        bg: "bg-cyan-500/10 border-cyan-500/30 text-cyan-200",
        badge: "bg-cyan-500 text-slate-950 shadow-xs shadow-cyan-500/20",
        icon: "text-cyan-400",
        glow: "shadow-[0_0_15px_rgba(34,211,238,0.15)]",
        border: "border-cyan-500/40"
      };
    }
  };

  // Helper to load a mock case for demonstrations
  const handleLoadMockSymptoms = () => {
    setSelectedSymptoms(["Headache", "Fever", "Fatigue", "Sore throat"]);
    setAddedCustomSymptoms(["Pain behind eyes when moving them", "Slight body shivering"]);
    setDemographics({
      age: "28",
      gender: "Female",
      duration: "1 - 3 days"
    });
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#05070a] text-slate-200 font-sans flex flex-col md:flex-row relative overflow-hidden">
      
      {/* Immersive UI Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-950/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-cyan-950/15 rounded-full blur-[120px] pointer-events-none" />

      {/* MOBILE HEADER (Displays when screen is small) */}
      <div className="md:hidden w-full flex items-center justify-between p-4 bg-black/40 border-b border-white/5 z-40 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
            <Stethoscope className="w-4 h-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">MeDoctor</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all focus:outline-hidden"
        >
          <Activity className="w-5 h-5" />
        </button>
      </div>

      {/* MOBILE DRAWER NAVIGATION */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden w-full bg-[#05070a]/95 border-b border-white/10 flex flex-col z-30 px-6 py-4 space-y-4"
          >
            <div className="text-xs uppercase tracking-widest text-slate-500 font-semibold">Health Portal Navigation</div>
            <button
              onClick={() => {
                setActiveTab("analyze");
                setViewingSavedId(null);
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 p-3 rounded-xl border text-sm text-left transition-all ${
                activeTab === "analyze"
                  ? "text-cyan-400 bg-cyan-400/5 border-cyan-400/10 font-medium"
                  : "text-slate-400 border-transparent hover:bg-white/5"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${activeTab === "analyze" ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" : "bg-slate-600"}`}></span>
              New Diagnosis & Analyzer
            </button>
            <button
              onClick={() => {
                setActiveTab("history");
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 p-3 rounded-xl border text-sm text-left transition-all ${
                activeTab === "history"
                  ? "text-cyan-400 bg-cyan-400/5 border-cyan-400/10 font-medium"
                  : "text-slate-400 border-transparent hover:bg-white/5"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${activeTab === "history" ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" : "bg-slate-600"}`}></span>
              Medical History Logs ({savedAssessments.length})
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LEFT SIDEBAR: App Branding & Navigation (Desktop Only) */}
      <div className="hidden md:flex w-64 border-r border-white/5 bg-black/20 flex-col z-10 shrink-0">
        <div className="p-8 flex flex-col h-full justify-between">
          <div>
            {/* Branding Logo */}
            <div className="flex items-center gap-2.5 mb-10">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white leading-none">MeDoctor</h1>
                <span className="text-[9px] text-cyan-400 uppercase tracking-widest font-mono">Clinical AI</span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="space-y-6">
              <div className="space-y-1 text-[10px] uppercase tracking-widest text-slate-500 font-bold">Health Portal</div>
              
              <button
                onClick={() => {
                  setActiveTab("analyze");
                  setViewingSavedId(null);
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-xs tracking-wide transition-all border ${
                  activeTab === "analyze"
                    ? "text-cyan-400 bg-cyan-400/5 border-cyan-400/10 font-semibold"
                    : "text-slate-400 border-transparent hover:bg-white/5 hover:text-slate-200"
                }`}
              >
                <span className={`w-2 h-2 rounded-full transition-all ${
                  activeTab === "analyze"
                    ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                    : "bg-slate-600"
                }`} />
                New Analysis
              </button>

              <button
                onClick={() => setActiveTab("history")}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-xs tracking-wide transition-all border relative ${
                  activeTab === "history"
                    ? "text-cyan-400 bg-cyan-400/5 border-cyan-400/10 font-semibold"
                    : "text-slate-400 border-transparent hover:bg-white/5 hover:text-slate-200"
                }`}
              >
                <span className={`w-2 h-2 rounded-full transition-all ${
                  activeTab === "history"
                    ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                    : "bg-slate-600"
                }`} />
                Medical History
                {savedAssessments.length > 0 && (
                  <span className="absolute right-3 bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-[9px] px-2 py-0.5 rounded-full font-bold">
                    {savedAssessments.length}
                  </span>
                )}
              </button>
            </nav>
          </div>

          {/* User profile spotlight bottom segment */}
          <div className="pt-6 border-t border-white/5">
            <div className="flex items-center gap-3 bg-white/[0.02] border border-white/5 rounded-2xl p-3.5">
              <div className="w-9 h-9 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-cyan-400 text-xs font-mono font-bold">
                AD
              </div>
              <div>
                <div className="text-xs text-white font-medium">Assistant Demo</div>
                <div className="text-[9px] text-cyan-400/80 font-mono">MeDoctor Client</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT PORTAL */}
      <div className="flex-1 flex flex-col p-6 md:p-10 relative z-10 overflow-y-auto max-w-7xl w-full mx-auto">
        
        {/* Dynamic Warning Alert banner for clinical compliance */}
        <div className="mb-6 p-3.5 bg-yellow-500/5 border border-yellow-500/20 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
          <p className="text-[10.5px] text-slate-400 leading-relaxed">
            <span className="text-yellow-400 font-semibold">Important Clinical Warning:</span> MeDoctor provides simulated potential scenarios and is not a replacement for a physical medical exam or doctor's prescription. If you are experiencing sudden acute symptoms (e.g., severe breathlessness, chest pain, stroke-like weakness), please contact your local emergency number instantly.
          </p>
        </div>

        {/* Dynamic header display */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-light text-white mb-2">
              What are your <span className="font-semibold text-cyan-400">symptoms</span> today?
            </h2>
            <p className="text-slate-400 text-sm">
              Highlight the symptom buttons or type custom descriptions to trigger an AI clinical diagnostic prediction.
            </p>
          </div>
          <div className="px-4 py-2 bg-white/5 rounded-full border border-white/10 text-[10px] font-mono text-cyan-300 shadow-sm shrink-0">
            AI ENGINE: v4.2 CLINICAL CORE
          </div>
        </div>

        <AnimatePresence mode="wait">
          
          {/* HISTORY VIEW PANEL */}
          {activeTab === "history" && (
            <motion.div
              key="history-panel-immersive"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Saved Evaluation Reports</h3>
                  <p className="text-xs text-slate-400">Review, load, or delete previous diagnosis summaries.</p>
                </div>
                {savedAssessments.length > 0 && (
                  <button
                    onClick={() => {
                      if (window.confirm("Are you sure you want to permanently clear your history?")) {
                        saveAssessmentsToLocal([]);
                        handleReset();
                      }
                    }}
                    className="flex items-center gap-1.5 text-xs text-red-400 font-medium hover:text-red-300 hover:bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-lg transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear History
                  </button>
                )}
              </div>

              {savedAssessments.length === 0 ? (
                <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-12 text-center max-w-lg mx-auto shadow-sm">
                  <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
                    <FileText className="w-5 h-5 text-slate-400" />
                  </div>
                  <h4 className="text-base font-semibold text-white mb-1">No reports logged yet</h4>
                  <p className="text-xs text-slate-500 mb-6">Your compiled evaluations will automatically show up here once analyzed.</p>
                  <button
                    onClick={() => setActiveTab("analyze")}
                    className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md shadow-cyan-500/10 cursor-pointer"
                  >
                    Run New Analysis
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {savedAssessments.map((item) => {
                    const sevStyles = getSeverityStyles(item.result?.assessment?.severity);
                    const allSymptomNames = [
                      ...item.symptoms,
                      ...(item.customSymptoms ? item.customSymptoms.split(", ").filter(Boolean) : [])
                    ];
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleViewSaved(item.id)}
                        className="bg-white/[0.03] backdrop-blur-md border border-white/10 rounded-2xl p-5 hover:border-cyan-500/50 hover:shadow-lg hover:shadow-cyan-500/5 cursor-pointer transition-all duration-200 flex flex-col justify-between group"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-cyan-400" />
                              {item.date}
                            </span>
                            <span className={`text-[9px] px-2 py-0.5 rounded-sm font-bold uppercase tracking-wider ${sevStyles.badge}`}>
                              {item.result?.assessment?.severity || "Low"}
                            </span>
                          </div>

                          <h4 className="font-semibold text-white line-clamp-1 mb-1 group-hover:text-cyan-400 transition-colors text-sm">
                            {item.result?.possibleConditions?.[0]?.name || "Symptoms Evaluation"}
                          </h4>
                          
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                            {item.result?.possibleConditions?.[0]?.explanation || "Evaluated by MeDoctor."}
                          </p>

                          {/* Symptom small previews */}
                          <div className="flex flex-wrap gap-1 mb-4">
                            {allSymptomNames.slice(0, 3).map((sym, idx) => (
                              <span key={idx} className="bg-white/5 text-slate-300 text-[9px] px-2 py-0.5 rounded-md border border-white/5">
                                {sym}
                              </span>
                            ))}
                            {allSymptomNames.length > 3 && (
                              <span className="text-[9px] font-semibold text-slate-500 px-1 py-0.5">
                                +{allSymptomNames.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-white/5">
                          <span className="text-xs font-semibold text-cyan-400 flex items-center gap-1">
                            Load Report
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                          <button
                            onClick={(e) => handleDeleteSaved(item.id, e)}
                            className="p-1.5 text-slate-500 hover:text-red-400 rounded-md hover:bg-red-500/10 transition-all"
                            title="Delete report"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* ANALYZE / SYMPTOMS COMPILER PANEL */}
          {activeTab === "analyze" && (
            <motion.div
              key="analyze-panel-immersive"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              {/* IF IS ANALYZING - SPINNER SCREEN */}
              {isAnalyzing && (
                <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-12 text-center max-w-2xl mx-auto my-12 relative overflow-hidden backdrop-blur-md">
                  <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600 animate-pulse" />
                  
                  {/* Glowing core indicator */}
                  <div className="relative w-20 h-20 mx-auto mb-6 flex items-center justify-center">
                    <div className="absolute inset-0 bg-cyan-500/15 rounded-full animate-ping opacity-60" />
                    <div className="absolute inset-2 bg-blue-500/10 rounded-full animate-pulse" />
                    <div className="relative w-14 h-14 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-cyan-500/30">
                      <HeartPulse className="w-6 h-6 animate-pulse" />
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-white mb-2">Analyzing Symptoms Pathways</h3>
                  <p className="text-slate-400 text-xs max-w-sm mx-auto mb-8 leading-relaxed">
                    Connecting to MeDoctor's clinical inference layers. Cross-referencing symptoms with medical specialty vectors...
                  </p>

                  {/* Reassuring Rotating Progress Ticker */}
                  <div className="bg-white/[0.03] border border-white/5 rounded-xl py-3 px-5 max-w-sm mx-auto flex items-center justify-center gap-2.5">
                    <Activity className="w-4 h-4 text-cyan-400 animate-pulse shrink-0" />
                    <span className="text-[11px] font-mono font-medium text-cyan-300">{DIAGNOSTIC_MESSAGES[diagnosticMsgIndex]}</span>
                  </div>
                </div>
              )}

              {/* IF REPORT COMPLETED - DIAGNOSIS SCREEN */}
              {!isAnalyzing && analysisResult && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-8"
                >
                  {/* Action Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <button
                      onClick={handleReset}
                      className="inline-flex items-center gap-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 font-semibold text-xs px-4 py-2.5 rounded-xl transition-all"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back to Symptom Compiler
                    </button>

                    {viewingSavedId && (
                      <div className="text-xs text-slate-400 font-mono flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
                        <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                        Historical Assessment Saved: {savedAssessments.find(a => a.id === viewingSavedId)?.date}
                      </div>
                    )}
                  </div>

                  {/* RESULT PANELS GRID */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* LEFT PANEL: Conditions & Remedies */}
                    <div className="lg:col-span-2 space-y-6">
                      
                      {/* Severity & Urgency Glow Card */}
                      {(() => {
                        const style = getSeverityStyles(analysisResult.assessment.severity);
                        return (
                          <div className={`p-6 rounded-2xl border ${style.bg} ${style.border} ${style.glow} relative overflow-hidden`}>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div>
                                <div className="flex items-center gap-2 mb-3">
                                  <span className={`text-[10px] px-2.5 py-0.5 rounded-md font-bold tracking-wider uppercase font-mono ${style.badge}`}>
                                    {analysisResult.assessment.severity} Severity
                                  </span>
                                  <span className="bg-slate-900 border border-white/10 text-[10px] text-cyan-300 px-2.5 py-0.5 rounded-md font-bold font-mono tracking-wide">
                                    {analysisResult.assessment.urgency}
                                  </span>
                                </div>
                                <h3 className="text-lg font-bold text-white mb-1.5">MeDoctor Clinical Assessment Summary</h3>
                                <p className="text-xs text-slate-300 leading-relaxed font-sans">{analysisResult.assessment.guideline}</p>
                              </div>
                              <div className="shrink-0 flex items-center justify-center p-3.5 bg-black/40 rounded-xl border border-white/10">
                                <AlertTriangle className={`w-7 h-7 ${style.icon}`} />
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Potential Suspected Conditions */}
                      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-4 border-b border-white/5 pb-3">
                          <Sparkles className="w-4.5 h-4.5 text-cyan-400" />
                          <h3 className="text-base font-bold text-white">Predicted Medical Condition Scenarios</h3>
                        </div>

                        <div className="space-y-4">
                          {analysisResult.possibleConditions.map((cond, idx) => {
                            const isHigh = cond.probability.toLowerCase().includes("high");
                            const isMod = cond.probability.toLowerCase().includes("mod");
                            return (
                              <div key={idx} className="bg-white/[0.01] border border-white/5 hover:bg-white/[0.03] hover:border-white/10 p-4 rounded-xl transition-all">
                                <div className="flex items-center justify-between gap-3 mb-2">
                                  <h4 className="font-bold text-white text-sm">{cond.name}</h4>
                                  <span className={`text-[9px] px-2 py-0.5 rounded-sm font-bold font-mono uppercase tracking-widest ${
                                    isHigh
                                      ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                      : isMod
                                      ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                      : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                                  }`}>
                                    {cond.probability} Probability
                                  </span>
                                </div>
                                <p className="text-xs text-slate-400 leading-relaxed font-sans">{cond.explanation}</p>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Over-the-counter and general remedies suggestions */}
                      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-3 border-b border-white/5 pb-3">
                          <HeartPulse className="w-4.5 h-4.5 text-cyan-400" />
                          <h3 className="text-base font-bold text-white">Simple Medication Suggestions & Remedies</h3>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-relaxed mb-4">
                          *These standard options serve for temporary discomfort alleviation. They are not absolute prescriptions. Always consult a pharmacist or local physician before ingestion.
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {analysisResult.medicationSuggestions.map((med, idx) => (
                            <div key={idx} className="bg-cyan-500/[0.02] border border-white/5 rounded-xl p-4 flex flex-col justify-between hover:border-cyan-500/10 transition-all">
                              <div>
                                <div className="flex items-center justify-between mb-1.5">
                                  <h4 className="font-bold text-white text-xs">{med.name}</h4>
                                  <button
                                    onClick={() => copyToClipboard(`${med.name} - ${med.purpose}. Guidance: ${med.instructions}`, idx)}
                                    className="p-1 hover:bg-white/5 rounded text-cyan-400 hover:text-cyan-300 transition-all"
                                    title="Copy details to clipboard"
                                  >
                                    {copiedIndex === idx ? (
                                      <span className="text-[9px] text-emerald-400 flex items-center gap-0.5 font-mono">
                                        <Check className="w-3 h-3" />
                                        Copied
                                      </span>
                                    ) : (
                                      <Copy className="w-3 h-3 text-slate-500" />
                                    )}
                                  </button>
                                </div>
                                <span className="inline-block text-[9px] bg-cyan-400/10 text-cyan-300 border border-cyan-400/20 px-2 py-0.5 rounded-sm font-semibold mb-2">
                                  {med.purpose}
                                </span>
                                <p className="text-[11px] text-slate-400 leading-relaxed font-sans">{med.instructions}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Specialists & Next actions */}
                    <div className="space-y-6">
                      
                      {/* Specialist Spotlight recommendation block */}
                      <div className="bg-gradient-to-br from-[#0c0e17] to-[#121626] border border-indigo-500/20 rounded-3xl p-6 relative overflow-hidden shadow-lg shadow-indigo-950/20">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
                        
                        <div className="relative">
                          <span className="text-[9px] bg-indigo-500/20 text-indigo-300 font-mono font-bold uppercase tracking-widest border border-indigo-500/30 px-2.5 py-1 rounded-full">
                            Recommended Consultant Specialty
                          </span>
                          
                          <h3 className="text-xl font-bold text-white mt-4 mb-2 tracking-tight">
                            {analysisResult.recommendedSpecialist.specialty}
                          </h3>
                          
                          <p className="text-slate-300 text-xs leading-relaxed mb-6 font-sans">
                            {analysisResult.recommendedSpecialist.reason}
                          </p>

                          {analysisResult.recommendedSpecialist.alternative && (
                            <div className="border-t border-white/5 pt-4">
                              <span className="text-[10px] text-slate-500 block mb-1">Alternative Consultation Path:</span>
                              <p className="text-xs text-indigo-200 font-medium font-sans">
                                {analysisResult.recommendedSpecialist.alternative}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Consulting checklist items */}
                      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-5">
                        <h4 className="font-bold text-white text-xs mb-3 flex items-center gap-1.5 border-b border-white/5 pb-2">
                          <Info className="w-3.5 h-3.5 text-cyan-400" />
                          Consultation Checklist Questions
                        </h4>
                        <p className="text-[10.5px] text-slate-500 leading-relaxed mb-3">
                          Ask these specific, clinical follow-up questions to clarify this assessment during your doctor's visit:
                        </p>
                        <ul className="space-y-3">
                          {analysisResult.followUpQuestions.map((q, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
                              <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                              <span className="font-sans italic">"{q}"</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Compiled Report metadata summary */}
                      <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4.5 text-xs text-slate-400 space-y-3.5">
                        <span className="text-slate-500 block text-[9px] uppercase tracking-wider font-mono">Original Compile Context</span>
                        
                        {demographics && (demographics.age || demographics.gender || demographics.duration) && (
                          <div className="grid grid-cols-3 gap-2 bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
                            <div>
                              <span className="text-[9px] text-slate-500 block font-mono">AGE</span>
                              <strong className="text-white text-xs font-sans">{demographics.age || "N/A"}</strong>
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-500 block font-mono">GENDER</span>
                              <strong className="text-white text-xs font-sans">{demographics.gender || "N/A"}</strong>
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-500 block font-mono">DURATION</span>
                              <strong className="text-white text-[11px] font-sans leading-none">{demographics.duration || "N/A"}</strong>
                            </div>
                          </div>
                        )}

                        <div className="space-y-1">
                          <span className="text-slate-500 block text-[9px] uppercase font-mono">Symptom Inputs</span>
                          <p className="font-medium text-slate-200 text-xs leading-relaxed font-sans">
                            {allSymptoms.join(", ")}
                          </p>
                        </div>
                      </div>

                      {/* Technical medical disclaimer text */}
                      <div className="p-4 bg-black/20 border border-white/5 rounded-xl flex items-start gap-2.5">
                        <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        <span className="text-[9px] text-slate-500 leading-relaxed font-mono font-sans">
                          <strong>Legal Disclaimer:</strong> {analysisResult.disclaimer}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Reset/Start Over Buttons */}
                  <div className="flex justify-center pt-6 border-t border-white/5">
                    <button
                      onClick={handleReset}
                      className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 text-white font-bold text-sm px-6 py-3.5 rounded-2xl transition-all shadow-md shadow-cyan-500/20 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Run New Diagnostic Simulation
                    </button>
                  </div>
                </motion.div>
              )}

              {/* IF NOT ANALYZING AND NO ACTIVE ANALYSIS COMPLETED - FORM STAGE */}
              {!isAnalyzing && !analysisResult && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  
                  {/* LEFT PANELS: Symptoms selection pills and custom symptom description box */}
                  <div className="lg:col-span-2 space-y-6">
                    
                    {/* Pre-defined quick buttons checklist category by category */}
                    <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 bg-cyan-500/10 rounded-md flex items-center justify-center text-cyan-400 font-bold text-xs font-mono">01</span>
                          <h3 className="text-sm uppercase tracking-wider font-bold text-slate-300">Quick Selection Pills</h3>
                        </div>
                        {selectedSymptoms.length > 0 && (
                          <button
                            onClick={() => setSelectedSymptoms([])}
                            className="text-[10px] text-slate-500 hover:text-slate-300 font-semibold"
                          >
                            Deselect All Predefined
                          </button>
                        )}
                      </div>

                      <p className="text-xs text-slate-400 mb-6 font-sans">
                        Click to select predefined common clinical indicators below. Selected symptoms will highlight in cyan.
                      </p>

                      {/* Render category blocks */}
                      <div className="space-y-5">
                        {SYMPTOM_CATEGORIES.map((category, catIdx) => (
                          <div key={catIdx} className="space-y-1.5">
                            <h4 className="text-[9px] font-bold text-slate-500 tracking-widest uppercase font-mono">{category.name}</h4>
                            <div className="flex flex-wrap gap-1.5">
                              {category.symptoms.map((symptom, symIdx) => {
                                const isSelected = selectedSymptoms.includes(symptom);
                                return (
                                  <button
                                    key={symIdx}
                                    onClick={() => handleToggleSymptom(symptom)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border cursor-pointer ${
                                      isSelected
                                        ? "bg-cyan-500/10 border-cyan-400/40 text-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.1)]"
                                        : "bg-white/[0.02] border-white/5 text-slate-300 hover:bg-white/5 hover:border-white/10"
                                    }`}
                                  >
                                    {isSelected && <Check className="w-3 h-3 text-cyan-400" />}
                                    {symptom}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Custom text entry & description adding block */}
                    <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/5">
                        <span className="w-6 h-6 bg-cyan-500/10 rounded-md flex items-center justify-center text-cyan-400 font-bold text-xs font-mono">02</span>
                        <h3 className="text-sm uppercase tracking-wider font-bold text-slate-300">Custom Condition Details</h3>
                      </div>

                      <p className="text-xs text-slate-400 mb-4 leading-relaxed font-sans">
                        Type any custom symptoms or specific pain levels to improve modeling accuracy. Click Add to queue them.
                      </p>

                      <form onSubmit={handleAddCustomSymptom} className="flex gap-2 mb-4">
                        <input
                          type="text"
                          value={customSymptomInput}
                          onChange={(e) => setCustomSymptomInput(e.target.value)}
                          placeholder="e.g. Sharp pain in lower abdomen, metallic taste in mouth..."
                          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-hidden focus:border-cyan-500/50 transition-all font-sans"
                        />
                        <button
                          type="submit"
                          className="bg-white/10 hover:bg-white/15 border border-white/10 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Plus className="w-4 h-4 text-cyan-400" />
                          Add Symptom
                        </button>
                      </form>

                      {/* Display custom queued tokens */}
                      {addedCustomSymptoms.length > 0 ? (
                        <div className="space-y-2">
                          <h5 className="text-[9px] font-bold text-slate-500 tracking-wider uppercase font-mono">Queued Custom Indicators:</h5>
                          <div className="flex flex-wrap gap-1.5">
                            {addedCustomSymptoms.map((customSym, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 bg-cyan-500/[0.04] border border-cyan-500/20 text-cyan-300 text-xs px-2.5 py-1 rounded-lg font-medium font-sans"
                              >
                                {customSym}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomSymptom(customSym)}
                                  className="text-slate-500 hover:text-red-400 transition-colors shrink-0 cursor-pointer ml-1"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic font-sans">No additional custom symptoms queued.</p>
                      )}
                    </div>

                    {/* Step 3: Symptom Duration */}
                    <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 bg-cyan-500/10 rounded-md flex items-center justify-center text-cyan-400 font-bold text-xs font-mono">03</span>
                          <h3 className="text-sm uppercase tracking-wider font-bold text-slate-300">Symptom Duration</h3>
                        </div>
                        <span className="text-[10px] bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded-md font-mono uppercase tracking-wide">
                          Required
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 mb-4 font-sans">
                        How long have you been experiencing these health concerns? Select one duration timeframe:
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {[
                          { value: "Less than 24 hours", label: "< 24 Hours", desc: "Sudden onset" },
                          { value: "1 - 3 days", label: "1 - 3 Days", desc: "Acute phase" },
                          { value: "4 - 7 days", label: "4 - 7 Days", desc: "Persistent" },
                          { value: "1 - 2 weeks", label: "1 - 2 Weeks", desc: "Prolonged" },
                          { value: "More than 2 weeks", label: "2+ Weeks", desc: "Sub-acute" },
                          { value: "Chronic (Months/Years)", label: "Chronic", desc: "Long-standing" }
                        ].map((item) => {
                          const isSelected = demographics.duration === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => setDemographics({ ...demographics, duration: item.value })}
                              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between h-20 ${
                                isSelected
                                  ? "bg-cyan-500/10 border-cyan-400/50 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.12)]"
                                  : "bg-white/[0.02] border-white/5 text-slate-300 hover:bg-white/5 hover:border-white/10"
                              }`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="text-xs font-bold font-sans">{item.label}</span>
                                <Clock className={`w-3.5 h-3.5 ${isSelected ? "text-cyan-400" : "text-slate-500"}`} />
                              </div>
                              <span className="text-[10px] text-slate-400 block truncate leading-none mt-1">
                                {item.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* RIGHT PANEL: Patient profile context fields and diagnostic trigger */}
                  <div className="space-y-6">
                    
                    {/* Patient Context fields */}
                    <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 bg-cyan-500/10 rounded-md flex items-center justify-center text-cyan-400 font-bold text-xs font-mono">04</span>
                          <h3 className="text-sm uppercase tracking-wider font-bold text-slate-300">Patient Profile</h3>
                        </div>
                        <span className="text-[10px] bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded-md font-mono uppercase tracking-wide">
                          Required
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 mb-4 font-sans">
                        Physiological context is required to tailor OTC medications and specific condition guidelines.
                      </p>

                      <div className="space-y-4">
                        <div>
                          <label className="text-[9px] font-bold text-slate-500 tracking-widest uppercase block mb-1.5 font-mono">
                            Age Profile <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="125"
                            value={demographics.age}
                            onChange={(e) => setDemographics({ ...demographics, age: e.target.value })}
                            placeholder="e.g. 34"
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-hidden focus:border-cyan-500/50 transition-all font-sans"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] font-bold text-slate-500 tracking-widest uppercase block mb-1.5 font-mono">
                            Biological Gender <span className="text-red-400">*</span>
                          </label>
                          <select
                            value={demographics.gender}
                            onChange={(e) => setDemographics({ ...demographics, gender: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-hidden focus:border-cyan-500/50 transition-all cursor-pointer font-sans"
                          >
                            <option value="" className="bg-slate-950">Select Gender...</option>
                            <option value="Male" className="bg-slate-950">Male</option>
                            <option value="Female" className="bg-slate-950">Female</option>
                            <option value="Other" className="bg-slate-950">Other</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Giant diagnostic trigger button panel */}
                    <div className="bg-gradient-to-br from-[#0a0f18] to-[#0d1624] border border-cyan-500/20 p-6 rounded-3xl relative overflow-hidden shadow-lg shadow-cyan-950/20">
                      <div className="absolute top-[-10%] right-[-10%] w-[30%] h-[30%] bg-cyan-500/10 rounded-full blur-xl pointer-events-none" />

                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-cyan-400 shrink-0" />
                          <h4 className="font-bold text-sm tracking-wide text-white uppercase font-mono">Diagnostic Trigger</h4>
                        </div>

                        <p className="text-slate-400 text-xs leading-relaxed font-sans">
                          MeDoctor will formulate symptom correlations to deliver condition predictions, safe remedy guides, and specialty spotlight suggestions.
                        </p>

                        <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex items-center justify-between text-xs font-mono">
                          <span className="text-slate-500">Symptoms Compiled:</span>
                          <span className="text-cyan-400 font-bold text-sm">{allSymptoms.length}</span>
                        </div>

                        {error && (
                          <div className="p-3 bg-red-500/10 border border-red-500/25 text-red-200 text-xs rounded-xl flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                            <span className="font-sans">{error}</span>
                          </div>
                        )}

                        <button
                          onClick={handleAnalyzeSymptoms}
                          disabled={allSymptoms.length === 0}
                          className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 disabled:opacity-40 rounded-2xl text-white font-bold text-xs tracking-widest uppercase shadow-lg shadow-cyan-500/20 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          RUN AI DIAGNOSIS
                        </button>

                        <div className="pt-2 text-center">
                          <button
                            type="button"
                            onClick={handleLoadMockSymptoms}
                            className="text-[10px] text-cyan-400/80 hover:text-cyan-300 font-mono transition-colors"
                          >
                            ⚡ Load Demonstration Case (Fever/Flu symptoms)
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* BOTTOM STANDARD FOOTER */}
        <footer className="mt-auto pt-10 text-center border-t border-white/5">
          <p className="text-[9px] text-slate-600 uppercase tracking-[0.25em] font-mono leading-relaxed">
            MeDoctor Virtual Clinical Core. Powered by Gemini Core Reasoning Matrix. Always verify clinical outputs with professional medical authorities.
          </p>
        </footer>
      </div>
    </div>
  );
}
