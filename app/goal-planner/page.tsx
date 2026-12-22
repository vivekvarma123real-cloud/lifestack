"use client";

import {useModuleReady} from "../../components/ModuleLink";
import { Select, Dropdown } from "@/components/Dropdown";
import { useSystemSidebar } from "../habit-tracker/useSystemSidebar";
import { Icon } from "../habit-tracker/Icon";
import s from "../habit-tracker/tracker.module.css";
import p from "./planner.module.css";
import React from "react";
import { flushSync } from "react-dom";
import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { fetchGoals, upsertGoal, deleteGoalDb, upsertMilestones, upsertLog, deleteLogDb } from "@/lib/goalsDb";
import { supabase } from "@/lib/supabase";

// ─── Types ────────────────────────────────────────────────────────────────────
type Milestone = { id: string; text: string; done: boolean; doneAt?: string };
type DailyLog = {
  id: string;
  date: string;       // "YYYY-MM-DD"
  dateLabel: string;  // "15 Mar"
  hours?: number;
  topic: string;
  mood: "great" | "okay" | "tough";
};
type Goal = {
  id: string; title: string; category: string; deadline: string;
  why: string; milestones: Milestone[]; collapsed: boolean;
  priority: boolean; createdAt: string;
  logs: DailyLog[];
};

// Categories that support hour-based daily tracking
const HOUR_CATS = ["Career","Learning","Finance","Health"];
const REFLECTION_CATS = ["Spiritual","Relationship","Personal","Other"];
const logType = (cat: string) => HOUR_CATS.includes(cat) ? "hours" : "reflection";

// ─── Constants ────────────────────────────────────────────────────────────────
// SVG icons matching the dark circular style
const CAT_ICONS: Record<string,React.ReactNode> = {
  Finance: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v2m0 8v2M9.5 9.5C9.5 8.12 10.62 7 12 7s2.5 1.12 2.5 2.5c0 1.5-1.5 2-2.5 2.5-1 .5-2.5 1-2.5 2.5C9.5 15.88 10.62 17 12 17s2.5-1.12 2.5-2.5"/></svg>,
  Health: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 0 0 5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 1 0 5H18"/><path d="M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>,
  Learning: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
  Career: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
  Spiritual: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 8v8M8 12h8"/></svg>,
  Relationship: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>,
  Personal: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  Other: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
};

const CATEGORIES = [
  { label:"Finance"      },
  { label:"Health"       },
  { label:"Learning"     },
  { label:"Career"       },
  { label:"Spiritual"    },
  { label:"Relationship" },
  { label:"Personal"     },
  { label:"Other"        },
];
const uid = () => Math.random().toString(36).slice(2,9);
const goalPct = (g: Goal) => !g.milestones.length ? 0 : Math.round(g.milestones.filter(m=>m.done).length/g.milestones.length*100);

// Deadline helpers
const daysLeft = (deadline: string) => {
  if (!deadline) return null;
  const diff = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
  return diff;
};
const deadlineLabel = (d: number | null) => {
  if (d === null) return null;
  if (d < 0)  return { text:`${Math.abs(d)}d overdue`, color:"#ff4444" };
  if (d === 0) return { text:"Due today!", color:"#ff4444" };
  if (d <= 3)  return { text:`${d}d left`, color:"#ff4444" };
  if (d <= 7)  return { text:`${d}d left`, color:"#FF6A00" };
  return { text:`${d}d left`, color:"#888" };
};

function Confetti({ onDone }: { onDone: ()=>void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas = ref.current; if (!canvas) return;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){onDone();return;}
    const ctx = canvas.getContext("2d")!;
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const pieces = Array.from({length:120},()=>({
      x: Math.random()*canvas.width, y: Math.random()*canvas.height-canvas.height,
      r: Math.random()*6+3, d: Math.random()*120,
      color: ["#773cff","#a78bfa","#fff","#9874fa","#ddd6fe"][Math.floor(Math.random()*5)],
      tilt: Math.random()*10-10, tiltAngle:0, tiltSpeed: Math.random()*0.1+0.05,
    }));
    let frame = 0;
    let animation=0;
    const draw = () => {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      pieces.forEach(p=>{
        p.tiltAngle += p.tiltSpeed; p.y += (Math.cos(p.d)+3+p.r/2)/2; p.tilt = Math.sin(p.tiltAngle)*15;
        ctx.beginPath(); ctx.lineWidth=p.r; ctx.strokeStyle=p.color;
        ctx.moveTo(p.x+p.tilt+p.r/4, p.y); ctx.lineTo(p.x+p.tilt, p.y+p.tilt+p.r/4);
        ctx.stroke();
      });
      frame++;
      if (frame < 200) animation=requestAnimationFrame(draw); else onDone();
    };
    draw();
    return ()=>cancelAnimationFrame(animation);
  },[onDone]);
  return <canvas ref={ref} style={{ position:"fixed",inset:0,zIndex:999,pointerEvents:"none" }}/>;
}

type Scheme="light"|"dark";
const SchemeContext=React.createContext<Scheme>("light");
const Confirm=React.createContext<(item:string,action:()=>void)=>void>(()=>{});
const Notify=React.createContext<(text:string)=>void>(()=>{});

function Dialog({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  const id=React.useId();
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    el.querySelector<HTMLElement>("[data-first]")?.focus();
    return ()=>el.close();
  },[]);
  return <dialog className={p.dialog} ref={ref} aria-labelledby={id} onCancel={close}
    onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div>
      <header><h2 id={id}>{title}</h2><button aria-label="Close" onClick={close}><Icon name="X"/></button></header>
      {children}
    </div>
  </dialog>;
}

function Ring({value}:{value:number}){
  return <span className={p.ring}>
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="20" stroke="var(--track)"/>
      <circle cx="24" cy="24" r="20" stroke="currentColor" pathLength="100" strokeDasharray="100"
        strokeLinecap="round" strokeDashoffset={100-value} opacity={value?1:0}/>
    </svg>
    {value}%
  </span>;
}

function Bar({value}:{value:number}){
  return <div className={p.bar}><div style={{transform:"scaleX("+value/100+")"}}/></div>;
}

const Areas=React.memo(function Areas({goals,filter,select}:{goals:Goal[];filter:string;select:(label:string)=>void}){
  const [hover,setHover]=useState<number|null>(null);
  const data=React.useMemo(()=>CATEGORIES.map(({label})=>{
    const values=goals.filter(g=>g.category===label).map(goalPct);
    const pct=values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length):0;
    return {label,pct,total:values.length,done:values.filter(v=>v===100).length};
  }),[goals]);
  const point=(i:number,r:number)=>[123+Math.sin(i*Math.PI/4)*r,86-Math.cos(i*Math.PI/4)*r];
  const polygon=(r:number)=>data.map((_,i)=>point(i,r).join(",")).join(" ");
  const active=hover===null?null:data[hover];
  return <section className={p.areas} aria-label="Life Areas">
    <div className={p.radar}>
      <h2><Icon name="ChartColumn"/>Life Areas</h2>
      <svg viewBox="0 0 246 172" role="img" aria-label="Average goal completion by life area">
        {[14,28,42,56].map(r=><polygon key={r} points={polygon(r)} stroke="var(--line)" fill="none"/>)}
        {data.map(({label},i)=><line key={label} x1="123" y1="86" x2={point(i,56)[0]} y2={point(i,56)[1]} stroke="var(--line)"/>)}
        <polygon points={data.map(({pct},i)=>point(i,pct*.56).join(",")).join(" ")} fill="#9762ff50" stroke="var(--accent)" strokeWidth="2"/>
        {data.map(({label,pct},i)=>{
          const [x,y]=point(i,71);
          const [cx,cy]=point(i,pct*.56);
          return <g key={label} onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)} onClick={()=>select(label)}>
            <circle cx={cx} cy={cy} r={hover===i?5:3} fill="var(--accent)"/>
            <path d={"M123 86 L"+point(i-.5,64).join(" ")+" L"+point(i+.5,64).join(" ")+" Z"} fill="transparent"/>
            <text x={x} y={y+4} fill={filter===label||hover===i?"var(--accent)":"var(--soft)"} textAnchor="middle">{label}</text>
          </g>;
        })}
      </svg>
      {active&&<output>{active.label} · {active.pct}%</output>}
    </div>
    <button className={p.all} aria-pressed={filter==="All"} onClick={()=>select("All")}>
      <Icon name="Target"/>All Goals <b>{goals.length}</b><Icon name="ChevronRight"/>
    </button>
      <div className={p.filters}>{data.map(({label,pct,done,total},i)=>
        <button key={label} aria-pressed={filter===label} onClick={()=>select(label)}
          onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)} onFocus={()=>setHover(i)} onBlur={()=>setHover(null)}>
          {CAT_ICONS[label]}<span>{label}</span><small title={done+" of "+total+" completed · "+pct+"% progress"}>{total}</small>
        </button>)}</div>
  </section>;
});

function useLogIndex(entries:DailyLog[]|undefined) {
  return React.useMemo(()=>{
    const byDate=new Map<string,DailyLog>();
    const byMonth=new Map<string,DailyLog[]>();
    for(const log of entries??[]) {
      if(!byDate.has(log.date))byDate.set(log.date,log);
      const month=log.date.slice(0,7);
      const group=byMonth.get(month);
      if(group)group.push(log);else byMonth.set(month,[log]);
    }
    return {byDate,byMonth};
  },[entries]);
}

function DailyLogPanel({ goal, onUpdate }: { goal: Goal; onUpdate:(g:Goal)=>void }) {
  const isHours = logType(goal.category) === "hours";
  const logs = goal.logs || [];
  const {byDate}=useLogIndex(goal.logs);
  const todayKey = new Date().toISOString().slice(0,10);
  const todayLabel = new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short"});
  const todayLog = byDate.get(todayKey);

  const [hours, setHours] = useState(todayLog?.hours?.toString()||"");
  const [topic, setTopic] = useState(todayLog?.topic||"");
  const [mood, setMood] = useState<"great"|"okay"|"tough">(todayLog?.mood||"okay");
  const [saved, setSaved] = useState(false);
  const savedTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>()=>{if(savedTimer.current)clearTimeout(savedTimer.current)},[]);

  const ask=React.useContext(Confirm);
  const notify=React.useContext(Notify);
  const saveLog = () => {
    if (!topic.trim()) return;
    const newLog: DailyLog = {
      id: todayLog?.id || uid(),
      date: todayKey, dateLabel: todayLabel,
      hours: isHours ? parseFloat(hours)||0 : undefined,
      topic: topic.trim(), mood,
    };
    const updatedLogs = todayLog
      ? logs.map(l=>l.id===todayLog.id?newLog:l)
      : [newLog, ...logs];
    onUpdate({...goal, logs: updatedLogs});
    notify("Journal entry saved");
    setSaved(true); if(savedTimer.current)clearTimeout(savedTimer.current); savedTimer.current=setTimeout(()=>setSaved(false),1800);
  };
  // Stats
  const totalHours = logs.reduce((s,l)=>s+(l.hours||0),0);
  const streak = (()=>{
    let s=0; const today=new Date();
    for(let i=0;i<30;i++){
      const d=new Date(today); d.setDate(d.getDate()-i);
      const key=d.toISOString().slice(0,10);
      if(byDate.get(key)) s++; else break;
    }
    return s;
  })();

  // Current week Mon→Sun
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today); monday.setDate(today.getDate() + mondayOffset);
  const weekDays = Array.from({length:7},(_,i)=>{
    const d = new Date(monday); d.setDate(monday.getDate()+i);
    const key = d.toISOString().slice(0,10);
    const log = byDate.get(key);
    return {
      key, date:d.getDate(),
      label:d.toLocaleDateString("en-GB",{weekday:"short"}).slice(0,2),
      fullLabel:d.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"short"}),
      hours:log?.hours||0, log, isToday:key===todayKey,
    };
  });
  return <div className={p.panel}>
    <div className={p.metrics}>
      {isHours&&<span><b>{totalHours}h</b> Total</span>}
      <span><b>{streak}</b> Streak</span><span><b>{logs.length}</b> Entries</span>
    </div>
    {isHours&&<Trend title="This week" points={weekDays.map(d=>({label:d.label,detail:d.fullLabel,value:d.hours}))} unit="h"/>}
    <form onSubmit={e=>{e.preventDefault();saveLog()}}>
      <header><strong>Today · {todayLabel}</strong>{isHours&&<label>Hours <input type="number" value={hours} onChange={e=>setHours(e.target.value)} min={0} max={24} step="any" placeholder="0"/></label>}</header>
      <textarea required aria-label="Journal entry" value={topic} onChange={e=>setTopic(e.target.value)}
        placeholder={isHours?"What did you work on?":"Write your reflection for today…"}/>
      <footer>{(["great","okay","tough"] as const).map(m=><button key={m} type="button" aria-pressed={mood===m} onClick={()=>setMood(m)}>{m}</button>)}
        <button className={p.primary} disabled={!topic.trim()}>{saved?"Saved":"Save"}</button></footer>
    </form>
    <div className={p.history}>{logs.filter(l=>l.date!==todayKey).map(log=><div key={log.id}>
      <header><strong>{log.dateLabel||log.date} · {log.mood}{isHours?" · "+(log.hours||0)+"h":""}</strong>
      <button aria-label={"Delete entry "+log.date} onClick={()=>ask("journal entry",()=>onUpdate({...goal,logs:logs.filter(l=>l.id!==log.id)}))}><Icon name="Trash2"/></button></header>
      <p>{log.topic}</p></div>)}</div>
  </div>;
}

function Trend({title,points,unit}:{title:string;points:{label:string;detail:string;value:number}[];unit:string}){
  const [hover,setHover]=useState<number|null>(null);
  const tip=hover===null?null:points[hover];
  const peak=points.reduce((max,d)=>Math.max(max,d.value),1);
  const x=(i:number)=>points.length===1?160:20+i*280/(points.length-1);
  const y=(v:number)=>88-v*70/peak;
  const id=React.useId();
  if(!points.length)return <p>No entries in this date range.</p>;
  const line=points.map((d,i)=>x(i)+","+y(d.value)).join(" ");
  return <div className={p.trend}>
    <header><strong>{title}</strong><output>{tip?tip.detail+" · "+tip.value+unit:""}</output></header>
    <svg viewBox="0 0 320 112" aria-label={title}>
      <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#985aff" stopOpacity=".3"/><stop offset="1" stopColor="#985aff" stopOpacity="0"/></linearGradient></defs>
      {[18,53,88].map(v=><line key={v} x1="12" x2="308" y1={v} y2={v} stroke="var(--line)" strokeDasharray="4 3"/>)}
      <polygon points={x(0)+",88 "+line+" "+x(points.length-1)+",88"} fill={"url(#"+id+")"}/>
      <polyline points={line} stroke="var(--accent)" strokeWidth="2.5" fill="none" strokeLinejoin="round"/>
      {points.map((d,i)=><g key={i} tabIndex={0} role="img" aria-label={d.detail+" "+d.value+unit}
        onFocus={()=>setHover(i)} onBlur={()=>setHover(null)} onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)} onClick={()=>setHover(i)}>
        <circle cx={x(i)} cy={y(d.value)} r={hover===i?5:3} fill="var(--accent)"/>
        {i%Math.ceil(points.length/7)===0&&<text x={x(i)} y="105" textAnchor="middle" fill="var(--soft)">{d.label}</text>}
        <rect x={x(i)-140/points.length} width={280/points.length} height="100" fill="transparent"/>
      </g>)}
    </svg>
  </div>;
}

function DailyGraphPanel({ goal }: { goal: Goal }) {
  const logs = goal.logs || [];
  const {byDate,byMonth}=useLogIndex(goal.logs);
  const isHours = HOUR_CATS.includes(goal.category);
  const tk = new Date().toISOString().slice(0,10);

  const totalH = logs.reduce((s,l)=>s+(l.hours||0),0);
  const streak = (()=>{let s=0;const t=new Date();for(let i=0;i<60;i++){const d=new Date(t);d.setDate(d.getDate()-i);if(byDate.get(d.toISOString().slice(0,10)))s++;else break;}return s;})();
  const bestDay = Math.max(...logs.map(l=>l.hours||0),0);

  // Monthly hours from goal start to deadline
  const startDate = goal.createdAt ? goal.createdAt.slice(0,10) : new Date(Date.now()-30*86400000).toISOString().slice(0,10);
  const endDate = goal.deadline || new Date(Date.now()+180*86400000).toISOString().slice(0,10);
  const MNAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  const monthlyData: {key:string;label:string;hours:number;days:number}[] = [];
  let mc = new Date(new Date(startDate).getFullYear(), new Date(startDate).getMonth(), 1);
  const me = new Date(endDate);
  while(mc<=me){
    const y=mc.getFullYear(), m=mc.getMonth();
    const prefix=`${y}-${String(m+1).padStart(2,"0")}`;
    const mLogs=byMonth.get(prefix)??[];
    monthlyData.push({
      key:prefix,
      label:`${MNAMES[m]} ${y===new Date().getFullYear()?"":y}`.trim(),
      hours:mLogs.reduce((s,l)=>s+(l.hours||0),0),
      days:mLogs.length,
    });
    mc.setMonth(mc.getMonth()+1);
  }

  if(!logs.length)return <p>Save your first daily log to see your graph.</p>;
  const values=monthlyData.map(m=>isHours?m.hours:m.days);
  const peak=values.reduce((a,b)=>Math.max(a,b),1);
  return <div className={p.panel}>
    <div className={p.metrics}><span><b>{isHours?totalH+"h":logs.length}</b>Total</span><span><b>{streak}</b>Streak</span>
      <span><b>{isHours?bestDay+"h":logs.filter(l=>l.mood==="great").length}</b>{isHours?"Best day":"Great days"}</span></div>
    <Trend title={isHours?"Monthly hours":"Active days"} unit={isHours?"h":" days"}
      points={monthlyData.map((m,i)=>({label:m.label.slice(0,3),detail:m.label+(isHours?" · "+m.days+" days":""),value:values[i]}))}/>
    <div className={p.history}>{monthlyData.map((m,i)=>m.days>0&&<div key={m.key}>
      <header>{m.label}<small>{isHours?m.hours+"h · ":""}{m.days} days</small></header><Bar value={values[i]/peak*100}/>
    </div>)}</div>
  </div>;
}

function DailyHeatmapPanel({ goal }: { goal: Goal }) {
  const [hoveredDate,setHoveredDate]=useState<string|null>(null);
  const logs = goal.logs || [];
  const {byDate}=useLogIndex(goal.logs);
  const tk = new Date().toISOString().slice(0,10);
  const startDate = goal.createdAt ? goal.createdAt.slice(0,10) : new Date(Date.now()-60*86400000).toISOString().slice(0,10);
  const endDate = goal.deadline || new Date(Date.now()+180*86400000).toISOString().slice(0,10);
  const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const months=React.useMemo(()=>{
  const heatMonths:{y:number;m:number;fd:number;days:{date:string;log:DailyLog|undefined}[]}[]=[];
  let mc=new Date(new Date(startDate).getFullYear(),new Date(startDate).getMonth(),1);
  const me=new Date(endDate);
  while(mc<=me){
    const y=mc.getFullYear(),m=mc.getMonth();
    const dim=new Date(y,m+1,0).getDate(),fd=new Date(y,m,1).getDay();
    heatMonths.push({y,m,fd,days:Array.from({length:dim},(_,i)=>{
      const ds=`${y}-${String(m+1).padStart(2,"0")}-${String(i+1).padStart(2,"0")}`;
      return {date:ds,log:byDate.get(ds)};
    })});
    mc.setMonth(mc.getMonth()+1);
  }
    return heatMonths;
  },[byDate,startDate,endDate]);
  if(!logs.length)return <p>Save your first daily log to see activity.</p>;
  const entry=hoveredDate?byDate.get(hoveredDate):undefined;
  return <div className={p.panel}>
    <div className={p.heat}>{months.map(({y,m,fd,days})=><div key={y+"-"+m}>
      <strong>{MONTHS[m]} {y}</strong>
      <div>{Array.from("SMTWTFS",(day,i)=><span key={i}>{day}</span>)}
        {Array.from({length:fd},(_,i)=><i key={i}/>)}
        {days.map(d=>{
                  const intensity=d.log?.hours?Math.min(d.log.hours/6,1):(d.log?0.5:0);
                  const isToday=d.date===tk;
                  const isFuture=d.date>tk;
          return <button key={d.date} tabIndex={d.log?0:-1} aria-label={d.date+" "+(d.log?.topic||"No activity")}
            style={{background:isFuture?"var(--line)":d.log?"rgba(126,65,242,"+(.12+intensity*.88)+")":"var(--track)",outline:isToday?"1px solid var(--accent)":undefined}}
            onMouseEnter={()=>setHoveredDate(d.date)} onMouseLeave={()=>setHoveredDate(null)}
            onFocus={()=>setHoveredDate(d.date)} onBlur={()=>setHoveredDate(null)} onClick={()=>setHoveredDate(d.date)}/>;
        })}
      </div></div>)}</div>
    <small>Less <span className={p.legend}/> More</small>
    <output>{hoveredDate&&hoveredDate+" · "+(entry?(entry.hours?entry.hours+"h · ":"")+entry.topic:"No activity")}</output>
  </div>;
}

const tabs=["Steps","Daily Log","Graph","Heatmap"] as const;
// Only the portalled menu needs a React theme subscription. Cards inherit CSS variables.
function GoalMenu(props:Omit<React.ComponentProps<typeof Dropdown>,"scheme">){
  return <Dropdown {...props} scheme={React.useContext(SchemeContext)}/>;
}

function GoalCard({goal,onUpdate:save,onDelete,onComplete}:{
  goal:Goal; onUpdate:(g:Goal,previous:Goal)=>void; onDelete:(id:string)=>void; onComplete:()=>void;
}){
  const onUpdate=(next:Goal)=>save(next,goal);
  const [newMs, setNewMs] = useState("");
  const [activeTab, setActiveTab] = useState<"Steps"|"Daily Log"|"Graph"|"Heatmap">("Steps");
  const pct=goalPct(goal);

  const ask=React.useContext(Confirm);
  const notify=React.useContext(Notify);
  const [edit,setEdit]=useState<Milestone|null>(null);
  const remaining=daysLeft(goal.deadline);
  const deadline=deadlineLabel(remaining);
  const wasDone=useRef(pct===100);
  useEffect(()=>{
    if(pct===100&&!wasDone.current)onComplete();
    wasDone.current=pct===100;
  },[pct,onComplete]);
  const toggleMs = (mId:string) => onUpdate({...goal, milestones:goal.milestones.map(m=>m.id!==mId?m:{
    ...m, done:!m.done, doneAt:!m.done ? new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short"}) : undefined
  })});
  const deleteMs = (mId:string) => onUpdate({...goal,milestones:goal.milestones.filter(m=>m.id!==mId)});
  const addMs    = () => { if(!newMs.trim())return; onUpdate({...goal,milestones:[...goal.milestones,{id:uid(),text:newMs.trim(),done:false}]}); setNewMs(""); };
  const collapse=()=>onUpdate({...goal,collapsed:!goal.collapsed});
  const focus=()=>onUpdate({...goal,priority:!goal.priority});
  return <article className={p.card} data-priority={goal.priority} aria-label={goal.title}>
    <header>
      <span className={p.category}><i>{goal.priority?<Icon name="Target"/>:CAT_ICONS[goal.category]}</i>
        {goal.priority?"Main Focus":goal.category}
      </span>
      <button className={p.focus} aria-label={goal.priority?"Main Focus":"Focus"} aria-pressed={goal.priority} onClick={focus}>
        {goal.priority?<><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 6l5 4 5-7 5 7 5-4-3 12H5zM5 20h14v2H5z"/></svg>Top Priority</>:<><Icon name="Target"/>Focus</>}
      </button>
      <GoalMenu label="Goal actions" title={goal.title} className={p.more} trigger={<span>•••</span>}
        actions={[{label:goal.collapsed?"Expand goal":"Collapse goal",onSelect:collapse},
          {label:goal.priority?"Remove focus":"Set main focus",onSelect:focus},
          {label:"Delete goal",onSelect:()=>ask("goal “"+goal.title+"”",()=>onDelete(goal.id))}]}/>
    </header>
    <button className={p.summary} aria-expanded={!goal.collapsed} onClick={collapse}>
      {goal.priority&&<i>{CAT_ICONS[goal.category]}</i>}
      <span>{goal.priority&&<small>{goal.category}</small>}<strong>{goal.title}</strong>{goal.why&&<em>{goal.why}</em>}</span>
      <Ring value={pct}/>
    </button>
    <div className={p.due}>
      <span data-urgent={remaining!==null&&remaining<=3}><Icon name="CalendarDays"/>
      {deadline?<time dateTime={goal.deadline}>{new Date(goal.deadline+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})} · {deadline.text}</time>:"No deadline"}</span>
      <small>{goal.milestones.filter(m=>m.done).length}/{goal.milestones.length} {pct===100?"complete":"done"}</small>
    </div>
    <Bar value={pct}/>
    {!goal.collapsed&&<>
      <div className={p.tabs} role="group" aria-label="Goal view">
        <i style={{transform:"translateX("+tabs.indexOf(activeTab)*100+"%)"}}/>
        {tabs.map(tab=><button key={tab} aria-pressed={tab===activeTab} onClick={()=>setActiveTab(tab)}>{tab}</button>)}
      </div>
      <div className={p.view} key={activeTab}>
        {activeTab==="Steps"&&<>
          <ol>{goal.milestones.map((m,i)=><li key={m.id}>
            <button role="checkbox" aria-checked={m.done} aria-label={m.text} onClick={()=>toggleMs(m.id)}>{m.done?<Icon name="Check"/>:null}</button>
            {edit?.id===m.id?<form onSubmit={e=>{
              e.preventDefault();
              if(!edit.text.trim())return;
              onUpdate({...goal,milestones:goal.milestones.map(v=>v.id===m.id?{...v,text:edit.text.trim()}:v)});
              setEdit(null);notify("Step updated");
            }}>
              <input autoFocus aria-label="Edit step" value={edit.text} onChange={e=>setEdit({...edit,text:e.target.value})} onKeyDown={e=>{if(e.key==="Escape")setEdit(null)}}/>
              <button aria-label="Save step"><Icon name="Check"/></button><button type="button" aria-label="Cancel edit" onClick={()=>setEdit(null)}><Icon name="X"/></button>
            </form>:<>
              <span>{m.text}</span>{m.done&&m.doneAt&&<small>{m.doneAt}</small>}
              <button aria-label={"Edit "+m.text} onClick={()=>setEdit(m)}><Icon name="Pencil"/></button>
              <button aria-label={"Delete "+m.text} onClick={()=>ask("step “"+m.text+"”",()=>deleteMs(m.id))}><Icon name="Trash2"/></button>
            </>}
          </li>)}</ol>
          <form className={p.add} onSubmit={e=>{e.preventDefault();if(newMs.trim()){addMs();notify("Step added")}}}>
            <input value={newMs} aria-label="New step" onChange={e=>setNewMs(e.target.value)} placeholder="Add a step… (Press Enter)"/>
            <button aria-label="Add step" disabled={!newMs.trim()} className={p.primary}><Icon name="Plus"/></button>
          </form>
        </>}
        {activeTab==="Daily Log"&&<DailyLogPanel goal={goal} onUpdate={onUpdate}/>}
        {activeTab==="Graph"&&<DailyGraphPanel goal={goal}/>}
        {activeTab==="Heatmap"&&<DailyHeatmapPanel goal={goal}/>}
      </div>
    </>}
  </article>;
}

function DatePicker({value,change}:{value:string;change:(v:string)=>void}){
  const [open,setOpen]=useState(false);
  const [date,setDate]=useState(()=>new Date());
  const month=date.getMonth(), year=date.getFullYear();
  const trigger=useRef<HTMLButtonElement>(null);
  function choose(day:number){
    change(day?[year,String(month+1).padStart(2,"0"),String(day).padStart(2,"0")].join("-"):"");
    setOpen(false);
    trigger.current?.focus();
  }
  return <div onKeyDown={e=>{if(open&&e.key==="Escape"){e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus()}}}>
    <button type="button" className={p.date} ref={trigger} aria-label="Deadline" aria-expanded={open} onClick={()=>setOpen(!open)}>
      <Icon name="CalendarDays"/>{value||"Choose a date"}</button>
    {open&&<div className={p.calendar}>
      <header><button type="button" aria-label="Previous month" onClick={()=>setDate(new Date(year,month-1,1))}>‹</button>
        {date.toLocaleDateString("en-US",{month:"long",year:"numeric"})}
        <button type="button" aria-label="Next month" onClick={()=>setDate(new Date(year,month+1,1))}>›</button></header>
      <div>{Array.from("SMTWTFS",(v,i)=><span key={i}>{v}</span>)}
        {Array.from({length:new Date(year,month,1).getDay()},(_,i)=><i key={i}/>)}
        {Array.from({length:new Date(year,month+1,0).getDate()},(_,i)=>
          <button type="button" key={i} aria-pressed={!!value&&new Date(value+"T00:00:00").getTime()===new Date(year,month,i+1).getTime()} onClick={()=>choose(i+1)}>{i+1}</button>)}
      </div>
      <button type="button" onClick={()=>choose(0)}>Clear date</button>
    </div>}
  </div>;
}

function AddGoalModal({ onAdd, onClose }: { onAdd:(g:Goal)=>void; onClose:()=>void }) {
  const [title,setTitle]=useState(""); const [category,setCategory]=useState("Personal");
  const [deadline,setDeadline]=useState(""); const [why,setWhy]=useState("");
  const [error,setError]=useState("");
  const scheme=React.useContext(SchemeContext);
  const submit=()=>{
    const t=title.trim();
    if(!t){setError("Enter a goal title.");return}
    const newGoal: Goal = {
      id: uid(),
      title: t,
      category,
      deadline,
      why: why.trim(),
      milestones: [],
      collapsed: false,
      priority: false,
      createdAt: "",
      logs: [],
    };
    onAdd(newGoal);
    onClose();
  };
  return <Dialog title="New Goal" close={onClose}>
    <form onSubmit={e=>{e.preventDefault();submit()}}>
      <label>Goal title<input data-first aria-required="true" aria-invalid={!!error} value={title} onChange={e=>{setTitle(e.target.value);setError("")}} placeholder="What would you like to achieve?"/></label>
      {error&&<p role="alert">{error}</p>}
      <div>Category<Select label="Category" scheme={scheme} value={category} onValueChange={setCategory} options={CATEGORIES.map(c=>c.label)}/></div>
      <div>Deadline<DatePicker value={deadline} change={setDeadline}/></div>
      <label>Why this goal?<textarea value={why} onChange={e=>setWhy(e.target.value)} placeholder="Your motivation…"/></label>
      {title.trim()&&<div className={p.preview}><small>{category} · {deadline||"No deadline"}</small><strong>{title}</strong>{why}</div>}
      <button className={p.primary}>Create Goal</button>
    </form>
  </Dialog>;
}

const MemoGoalCard=React.memo(GoalCard);
export default function GoalPlannerPage() {
  const celebrate=useCallback(()=>setConfetti(true),[]);
  const finish=useCallback(()=>setConfetti(false),[]);
  const router = useRouter();
  const [userId, setUserId] = useState<string|null>(null);
  const [goals,setGoals]         = useState<Goal[]>([]);
  const [showModal,setShowModal] = useState(false);
  const [filterCat,setFilterCat] = useState("All");
  const [confetti,setConfetti]   = useState(false);
  const [loading,setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const chooseArea=useCallback((label:string)=>{
    setFilterCat(label);
    setDrawer(false);
    workspace.current?.scrollTo({top:0});
  },[]);
  const workspace=useRef<HTMLElement>(null);
  const {rail,mobile,collapsed,setDrawer}=useSystemSidebar("/goal-planner",
    <Areas goals={goals} filter={filterCat} select={chooseArea}/>
  );
  const [username,setUsername]=useState("");
  const [theme,setTheme]=useState<Scheme>("light");
  const [pending,setPending]=useState<{item:string;action:()=>void}|null>(null);
  const ask=useCallback((item:string,action:()=>void)=>setPending({item,action}),[]);
  const [message,setMessage]=useState("");
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const notify=useCallback((text:string)=>{
    if(timer.current)clearTimeout(timer.current);
    setMessage(text);
    timer.current=setTimeout(()=>setMessage(""),2200);
  },[]);
  useEffect(()=>{
    try{setTheme((localStorage.getItem("ht-theme")||localStorage.getItem("lifestack-theme"))==="dark"?"dark":"light")}catch{}
    return ()=>{if(timer.current)clearTimeout(timer.current)};
  },[]);
  function toggleTheme(){
    const next=theme==="dark"?"light":"dark";
    const apply=()=>{
      setTheme(next);
      try{localStorage.setItem("ht-theme",next)}catch{}
    };
    // Crossfade a single snapshot instead of interpolating every control's paint.
    if(document.startViewTransition && !document.documentElement.dataset.lowPower &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      document.startViewTransition(()=>flushSync(apply));
    }else{
      apply();
    }
  }
  useEffect(()=>{
    let disposed=false;
    setMounted(true);

    // Show cached goals instantly from localStorage
    try {
      const cached = localStorage.getItem("lifestack-goals-cache");
      if (cached) { setGoals(JSON.parse(cached)); setLoading(false); }
    } catch(e) {}

    // Then fetch fresh from Supabase in background
    supabase.auth.getSession().then(({ data: { session } }) => {
      if(disposed)return;
      if (!session) { router.push("/login"); return; }
      const uid = session.user.id;
      setUsername(session.user.user_metadata?.username||session.user.email?.split("@")[0]||"");
      setUserId(uid);
      fetchGoals(uid).then(data => {
        if(disposed)return;
        setGoals(data as Goal[]);
        setLoading(false);
        // Update cache
        try { localStorage.setItem("lifestack-goals-cache", JSON.stringify(data)); } catch(e) {}
      });
    });
    return ()=>{disposed=true};
  },[]);

  const addGoal = useCallback(async (g:Goal)=>{
    if (!userId) return;
    setGoals(p=>{ const n=[g,...p]; try{localStorage.setItem("lifestack-goals-cache",JSON.stringify(n));}catch(e){} return n; });
    await upsertGoal(g, userId);
    notify("Goal created");
  },[userId,notify]);

  const updateGoal = useCallback(async (g:Goal,previous:Goal)=>{
    if (!userId) return;
    setGoals(p=>{ const n=p.map(x=>x.id!==g.id?x:g); try{localStorage.setItem("lifestack-goals-cache",JSON.stringify(n));}catch(e){} return n; });
    await upsertGoal(g, userId);
    if(g.milestones!==previous.milestones)await upsertMilestones(g.id,g.milestones,userId);
    if(g.logs!==previous.logs){
      const before=new Map(previous.logs.map(log=>[log.id,log]));
      for(const log of g.logs){
        if(before.get(log.id)!==log)await upsertLog(g.id,log,userId);
        before.delete(log.id);
      }
      for(const id of before.keys())await deleteLogDb(id);
    }
  },[userId]);

  const deleteGoal = useCallback(async (id:string)=>{
    if (!userId) return;
    setGoals(p=>{ const n=p.filter(g=>g.id!==id); try{localStorage.setItem("lifestack-goals-cache",JSON.stringify(n));}catch(e){} return n; });
    await deleteGoalDb(id);
  },[userId]);

  // Sort: priority first, then incomplete, then complete
  const sortedGoals = React.useMemo(()=>[...goals].sort((a,b)=>{
    if(a.priority&&!b.priority) return -1;
    if(!a.priority&&b.priority) return 1;
    const pa=goalPct(a),pb=goalPct(b);
    if(pa===100&&pb!==100) return 1;
    if(pa!==100&&pb===100) return -1;
    return 0;
  }),[goals]);
  const filtered = filterCat==="All" ? sortedGoals : sortedGoals.filter(g=>g.category===filterCat);

  const totalGoals=goals.length, completedGoals=goals.filter(g=>goalPct(g)===100).length;
  const inProgress=goals.filter(g=>goalPct(g)>0&&goalPct(g)<100).length;
  const overallPct=goals.length?Math.round(goals.reduce((s,g)=>s+goalPct(g),0)/goals.length):0;
  useModuleReady("/goal-planner",mounted);
  if(!mounted)return <div className={s.shell} aria-busy="true"/>;
  return <SchemeContext.Provider value={theme}><Confirm.Provider value={ask}><Notify.Provider value={notify}>
    <div className={s.shell+" "+p.workspace} data-compact={collapsed} data-scheme={theme}>
      <svg className={p.waves} viewBox="0 0 1500 165" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 32 C280 -30 349 183 671 120 S1060 150 1260 55 S1500 10 1550 25 V165 H0Z"/>
        <path d="M0 68 C245 75 186 166 485 84 S950 178 1200 77 S1470 61 1550 65 V165 H0Z"/>
        <path d="M0 135 Q225 40 480 130 T970 118 T1500 92 V165 H0Z"/>
      </svg>
      {rail}
      {confetti&&<Confetti onDone={finish}/>}
      <main ref={workspace} className={s.content+" "+p.page} tabIndex={0} aria-label="Goal Planner">
        <header className={s.top+" "+p.top}>
          {mobile}
          <div className={s.titleIcon}><Icon name="Target"/></div>
          <div className={p.title}><h1>Goal <span>Planner</span></h1><p>PLAN • EXECUTE • TRACK • ACHIEVE</p></div>
          <section className={p.stats} aria-label="Goal statistics">
            {["Total Goals","Completed","In Progress"].map((label,i)=>
              <div key={label}>
                {i===2?<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M14 2 3 14h8l-1 8 11-12h-8z"/></svg>:<Icon name={i===0?"Target":"CircleCheck"}/>}
                <span><strong>{[totalGoals,completedGoals,inProgress][i]}</strong>{label}</span>
              </div>)}
            <div aria-label={"Overall Progress "+overallPct+"%"} title="Overall Progress"><Ring value={overallPct}/></div>
          </section>
          <div className={s.tools+" "+p.tools}>
            <button className={p.scheme} title="Toggle theme" aria-label="Toggle theme" onClick={toggleTheme}><Icon name="Sun"/><Icon name="Moon"/></button>
          <Dropdown label="Profile" title={username||"LifeStack"} scheme={theme} className={s.profile}
            trigger={<><i>{username.charAt(0).toUpperCase()||<Icon name="User"/>}</i><span>{username?"Hi, "+username:"Profile"}</span></>}
            actions={[
              {label:"Choose system",href:"/choose"},
              userId?{label:"Sign out",onSelect:async()=>{await supabase.auth.signOut();router.push("/login")}}:{label:"Log in",href:"/login"}
            ]}/>
          </div>
        </header>
        <div className={p.banner}>
          <blockquote><span aria-hidden="true">“</span>“Progress is progress, no matter how small.”</blockquote>
            <button disabled={!userId} className={p.primary} onClick={()=>setShowModal(true)}><Icon name="Plus"/>New Goal</button>
        </div>
        {filterCat!=="All"&&<button className={p.reset} onClick={()=>setFilterCat("All")}>{filterCat} · {filtered.length}<Icon name="X"/></button>}
        <section className={p.grid} aria-label="Goals" aria-busy={loading} inert={!userId||loading}>
          {filtered.map(g=><MemoGoalCard key={g.id} goal={g} onUpdate={updateGoal} onDelete={deleteGoal} onComplete={celebrate}/>)}
        </section>
        {!filtered.length&&<div className={p.empty}>{loading?"Loading goals…":<>
          <h2>{filterCat==="All"?"No goals yet":"No "+filterCat+" goals yet"}</h2>
          <button className={p.primary} onClick={()=>setShowModal(true)}>Create Goal</button></>}</div>}
        <div role="status" className={p.toast}>{message}</div>
        {showModal&&<AddGoalModal onAdd={addGoal} onClose={()=>setShowModal(false)}/>}
        {pending&&<Dialog title="Confirm deletion" close={()=>setPending(null)}>
          <p>Delete {pending.item}? This cannot be undone.</p>
          <footer><button data-first onClick={()=>setPending(null)}>Cancel</button>
            <button className={p.primary} onClick={()=>{pending.action();setPending(null);notify("Deleted")}}>Delete</button></footer>
        </Dialog>}
      </main>
    </div>
  </Notify.Provider></Confirm.Provider></SchemeContext.Provider>;
}
