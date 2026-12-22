"use client";

import {useEffect, useLayoutEffect, useState} from "react";
import {useModuleReady} from "../../components/ModuleLink";
import {supabase} from "../../lib/supabase";
import {Icon} from "../habit-tracker/Icon";
import {Icon as ActionIcon} from "../login/Icon";
import {useSystemSidebar} from "../habit-tracker/useSystemSidebar";
import {usePlannerTheme} from "./ExamTheme";
import {PlannerSetup} from "./PlannerSetup";
import CompetitiveExamPlanner from "./CompetitiveExamPlanner";
import ui from "./exam.module.css";

const PLANNER_MODE_KEY = "lifestack-planner-mode";

function PlannerModeChooser({onStart}: {onStart: () => void}) {
  const sidebar = useSystemSidebar("/exam-planner");
  const {theme,toggleTheme} = usePlannerTheme();
  const [username,setUsername] = useState("");
  useModuleReady("/exam-planner");

  useEffect(() => {
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_,session) => {
      setUsername(session?.user.user_metadata?.username || session?.user.email?.split("@")[0] || "");
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <PlannerSetup sidebar={sidebar} theme={theme} toggleTheme={toggleTheme} username={username}>
      <section className={ui.chooser} aria-labelledby="path-heading">
        <header>
          <div className={ui.pathBook}><Icon name="BookOpen"/></div>
          <h1 id="path-heading">Choose Your <span>Path</span></h1>
          <p>Choose how you want to prepare for your next milestone.</p>
        </header>
        <div className={ui.paths}>
          <article className={ui.modeCard}>
            <div className={ui.pathIcon}><Icon name="GraduationCap"/></div>
            <h2>Competitive Exam</h2>
            <p id="exam-description">Organize your syllabus, track study hours, practice PYQs, monitor test scores, and manage your exam preparation.</p>
            <ul>{["GATE","JEE","NEET","UPSC","CAT","Custom Exams"].map(tag=><li key={tag}>{tag}</li>)}</ul>
            <button type="button" aria-describedby="exam-description" onClick={onStart}>
              Start Preparing <ActionIcon name="ArrowRight"/>
            </button>
          </article>
          <article className={ui.modeCard}>
            <div className={ui.pathIcon}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
              </svg>
            </div>
            <span className={ui.soon}>Coming Soon</span>
            <h2>Tech Job Prep</h2>
            <p>Your dedicated workspace for coding practice, skill development, projects, and technical interview preparation.</p>
            <ul>{["DSA","Web Development","System Design","Projects","Interviews"].map(tag=><li key={tag}>{tag}</li>)}</ul>
            <button type="button" disabled><ActionIcon name="LockKeyhole"/> Coming Soon</button>
          </article>
        </div>
      </section>
    </PlannerSetup>
  );
}

export default function ExamPlannerPage() {
  const [competitive,setCompetitive] = useState<boolean | null>(null);

  useLayoutEffect(() => {
    // A previously saved jobprep choice must also return to the chooser.
    setCompetitive(localStorage.getItem(PLANNER_MODE_KEY) === "competitive");
  }, []);

  if (competitive === null) return <div className={ui.setup+" "+ui.theme} aria-busy="true"/>;
  if (!competitive) return <PlannerModeChooser onStart={() => {
    localStorage.setItem(PLANNER_MODE_KEY,"competitive");
    setCompetitive(true);
  }}/>;
  return <CompetitiveExamPlanner onSwitchMode={() => {
    localStorage.removeItem(PLANNER_MODE_KEY);
    setCompetitive(false);
  }}/>;
}
