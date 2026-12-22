"use client";

import {useModuleReady} from "../../components/ModuleLink";
import React, { useState, useLayoutEffect } from "react";
import { useRouter } from "next/navigation";
import {usePlannerTheme,ThemeButton} from "./ExamTheme";
import ui from "./exam.module.css";
import dynamic from "next/dynamic";
const JobPrepPlanner = dynamic(() => import("./job-prep"), { ssr: false, loading: () => <div style={{height:'100vh',background:'var(--bg)',display:'flex',alignItems:'center',justifyContent:'center',color:'#94A3B8',fontFamily:"'Poppins',sans-serif"}}>Loading Job Prep Planner...</div> });
const PLANNER_MODE_KEY = "lifestack-planner-mode";
import CompetitiveExamPlanner from "./CompetitiveExamPlanner";

function PlannerModeChooser({ onSelect }: { onSelect: (m: "competitive" | "jobprep") => void }) {
  const router = useRouter();
  const {theme,toggleTheme}=usePlannerTheme();
  useModuleReady("/exam-planner");
  return (
    <div className="exam-planner-theme" style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "var(--font)" }}>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        .mode-card{cursor:pointer;transition:all 0.25s ease;border:1px solid var(--border)}
        .mode-card:hover{transform:translateY(-6px);border-color:rgba(var(--color-teal-rgb),0.5);box-shadow:0 20px 60px rgba(var(--color-teal-rgb),0.15)}
      `}</style>
      <div style={{ maxWidth: 720, width: "100%", animation: "fadeUp 0.5s ease both" }}>
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <div style={{ width: 72, height: 72, borderRadius: 20, background: "var(--gradient)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px", boxShadow: "0 8px 32px rgba(var(--color-teal-rgb),0.3)" }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg>
          </div>
          <h1 style={{ fontWeight: 900, fontSize: "2.2rem", color: "var(--text)", margin: "0 0 10px", letterSpacing: "-0.02em" }}>Choose Your Path</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", maxWidth: 460, margin: "0 auto" }}>Select the type of preparation you want to track</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 20 }}>
          {/* Competitive Exam Card */}
          <div role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.currentTarget.click()}}} className="mode-card" onClick={() => onSelect("competitive")} style={{ background: "var(--bg-card)", borderRadius: 20, padding: 32, position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: "linear-gradient(90deg,var(--color-teal),#4A90FF)" }}/>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: "rgba(var(--color-teal-rgb),0.12)", border: "1px solid rgba(var(--color-teal-rgb),0.25)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--color-teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
            </div>
            <h2 style={{ fontWeight: 800, fontSize: "1.25rem", color: "var(--text)", marginBottom: 8 }}>Competitive Exam</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", lineHeight: 1.6, marginBottom: 16 }}>Track syllabus, daily study hours, test scores, and chapter-wise progress for competitive exams.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {["GATE","JEE","NEET","UPSC","CAT"].map(e => <span key={e} style={{ fontSize: "0.68rem", padding: "4px 10px", borderRadius: 100, background: "rgba(var(--color-teal-rgb),0.1)", color: "var(--color-teal)", fontWeight: 700, border: "1px solid rgba(var(--color-teal-rgb),0.2)" }}>{e}</span>)}
            </div>
            <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, color: "var(--color-teal)", fontWeight: 700, fontSize: "0.85rem" }}>
              Get Started <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </div>
          </div>
          {/* Job Prep Card */}
          <div role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.currentTarget.click()}}} className="mode-card" onClick={() => onSelect("jobprep")} style={{ background: "var(--bg-card)", borderRadius: 20, padding: 32, position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: "linear-gradient(90deg,#3B82F6,#10B981)" }}/>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.25)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>
            </div>
            <h2 style={{ fontWeight: 800, fontSize: "1.25rem", color: "var(--text)", marginBottom: 8 }}>Tech Job Prep</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", lineHeight: 1.6, marginBottom: 16 }}>DSA practice, projects, interview prep, study planning, and resources for landing your dream tech job.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {["DSA","Web Dev","System Design","Projects","Interviews"].map(e => <span key={e} style={{ fontSize: "0.68rem", padding: "4px 10px", borderRadius: 100, background: "rgba(59,130,246,0.1)", color: "#3B82F6", fontWeight: 700, border: "1px solid rgba(59,130,246,0.2)" }}>{e}</span>)}
            </div>
            <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, color: "#3B82F6", fontWeight: 700, fontSize: "0.85rem" }}>
              Get Started <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </div>
          </div>
        </div>
        <div style={{ textAlign: "center", marginTop: 32 }}>
          <button onClick={() => router.push("/choose")} style={{ background: "none", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text-muted)", padding: "8px 18px", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 600, fontSize: "0.82rem" }}>← Back to Home</button>
        </div>
      </div>
    </div>
  );
}

// ─── Page Wrapper ─────────────────────────────────────────────────────────────
export default function ExamPlannerPage() {
  const [mode, setMode] = useState<"competitive" | "jobprep" | null>(null);
  const [loaded, setLoaded] = useState(false);

  useLayoutEffect(() => {
    const saved = localStorage.getItem(PLANNER_MODE_KEY);
    if (saved === "competitive" || saved === "jobprep") setMode(saved);
    setLoaded(true);
  }, []);

  const selectMode = (m: "competitive" | "jobprep") => {
    localStorage.setItem(PLANNER_MODE_KEY, m);
    setMode(m);
  };
  const resetMode = () => {
    localStorage.removeItem(PLANNER_MODE_KEY);
    setMode(null);
  };

  if (!loaded) return <div style={{ height: "100vh", background: "var(--bg)" }}/>;
  if (!mode) return <PlannerModeChooser onSelect={selectMode} />;
  if (mode === "jobprep") return <JobPrepPlanner onSwitchMode={resetMode} />;
  return <CompetitiveExamPlanner onSwitchMode={resetMode} />;
}












