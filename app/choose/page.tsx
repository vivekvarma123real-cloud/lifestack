"use client";

import Link from "next/link";
import {ModuleLink,useModuleReady} from "../../components/ModuleLink";
import {LifeStackLogo} from "../LifeStackLogo";
import {Icon} from "../habit-tracker/Icon";
import {ThemeButton,usePlannerTheme} from "../exam-planner/ExamTheme";
import themeStyles from "../exam-planner/exam.module.css";
import {Illustration} from "./Illustration";
import s from "./choose.module.css";

const systems=[
  {
    route:"battle-manual",icon:"BookOpen",title:"Battle Manual",
    description:"Your personal operating system. Explore timeless wisdom, practical principles and mindset strategies for everyday life.",
    tags:["Core OS","Practical Wisdom","Mindset","Life Principles"],action:"Open Manual"
  },
  {
    route:"introspection",icon:"NotebookPen",title:"Daily Introspection",
    description:"Reconnect with your purpose, visualize your future and reflect on what truly matters.",
    tags:["My Purpose","Visualization","Read Everyday","Manifestation","Data Drop"],action:"Open Journal"
  },
  {
    route:"goal-planner",icon:"Target",title:"Goal Planner",
    description:"Turn your ambitions into achievable milestones. Plan with purpose and track your progress.",
    tags:["Goals & Milestones","Life Areas","Deadline Tracking","Priority Focus"],action:"Open Planner"
  },
  {
    route:"habit-tracker",icon:"SquareCheck",title:"Habit Tracker",
    description:"Build better habits, track your daily routines and create lasting consistency.",
    tags:["Daily Habits","Weekly View","Progress Charts","Consistency"],action:"Open Tracker"
  },
  {
    route:"exam-planner",icon:"GraduationCap",title:"Exam & Job Planner",
    description:"Your career planning workspace. Prepare for competitive exams, develop skills and track your career journey.",
    tags:["GATE / JEE / UPSC","Tech Interviews","Project Portfolio","Test Scores"],action:"Open Planner"
  }
] as const;

function Arrow(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 12h16m-7-7 7 7-7 7"/>
  </svg>;
}

function chooseExamPath(){
  localStorage.removeItem("lifestack-planner-mode");
}

export default function ChoosePage(){
  const {theme,toggleTheme}=usePlannerTheme();
  useModuleReady("/choose");
  return <main className={s.page+" "+themeStyles.theme} data-scheme={theme}>
    <svg className={s.waves} viewBox="0 0 1600 300" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 36C287 72 331 289 677 197S1073 84 1288 137Q1460 183 1600 35V300H0Z"/>
      <path d="M0 149C184 100 374 178 573 235S972 310 1232 176Q1460 54 1600 108V300H0Z"/>
      <path d="M0 91C292 87 410 337 794 251S1108 207 1281 215S1481 170 1600 137V300H0Z"/>
    </svg>
    <div className={s.controls}>
      <Link href="/" className={s.back}><Arrow/>Back</Link>
      <ThemeButton toggle={toggleTheme}/>
    </div>
    <header className={s.header}>
      <div className={s.brand}><LifeStackLogo compactOnMobile/></div>
      <h1>Choose your <span>system</span></h1>
      <p>Five systems. One mission — become who you’re meant to be.</p>
    </header>
    <nav className={s.grid} aria-label="LifeStack systems">
      {systems.map(({route,title,icon,description,tags,action})=>(
        <ModuleLink key={route} href={"/"+route} className={s.card} aria-labelledby={route+"-title"} aria-describedby={route+"-desc"}
          onVisit={route==="exam-planner"?chooseExamPath:undefined}>
          <div className={s.scene}>
            <i className={s.tile}>{icon==="SquareCheck"?
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 6-6"/>
              </svg>:<Icon name={icon}/>}</i>
            <Illustration scene={route}/>
          </div>
          <h2 id={route+"-title"}>{title}</h2>
          <p id={route+"-desc"}>{description}</p>
          <ul>{tags.map(tag=><li key={tag}>{tag}</li>)}</ul>
          <span className={s.action}>{action}<Arrow/></span>
        </ModuleLink>
      ))}
    </nav>
  </main>;
}
