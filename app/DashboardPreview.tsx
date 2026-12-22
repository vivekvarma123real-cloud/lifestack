import { LifeStackLogo } from "./LifeStackLogo";
import { useState } from "react";
import s from "./landing.module.css";

const paths = {
  check: "M5 12l4 4L19 6",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
  flame: "M12 2c2 6-4 6-3 11-2-1-2-3-2-4-7 10 5 17 11 10 4-5 0-12-6-17Z",
  tasks: "M20 12v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h8M8 11l4 4 9-11",
  goal: "M19 10a8 8 0 1 1-5-5m1 7a3 3 0 1 1-3-3m0 3 6-6m0 0V3l3-1-1 4z",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  chart: "M4 20v-6m5 6V9m6 11V4m5 16V8",
  spark: "M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  menu: "M3 6h18M3 12h18M3 18h18",
  play: "M8 5l11 7-11 7Z",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}

const tasks = [
  ["Morning workout", "7:00 AM"], ["Study for the exam", "10:00 AM"],
  ["Read 20 pages", "8:00 PM"], ["Review weekly goals", "8:30 PM"],
  ["Write a journal entry", "9:00 PM"]
];

const views = [
  ["grid", "Overview"], ["tasks", "My tasks"], ["goal", "Goals"],
  ["flame", "Habits"], ["chart", "Analytics"]
] as const;

function ActivityChart() {
  const [weekly, setWeekly] = useState(true);
  const path = weekly
    ? "M0 69 C25 69 28 42 54 46 S95 68 123 44 S170 10 199 29 S241 43 263 26 S303 4 330 9"
    : "M0 72 C38 63 51 70 84 49 S141 32 165 42 S216 54 245 31 S295 35 330 12";
  return <div className={s.panel}>
    <div className={s.row}>Activity
      <button onClick={() => setWeekly(!weekly)} title="Switch activity period">{weekly ? "This week" : "This month"} ⇄</button>
    </div>
    <svg className={s.plot} viewBox="0 0 330 86" role="img" aria-label={weekly ? "Weekly activity trending upward, with dips midweek and on Saturday" : "Monthly activity trending upward over four weeks"} preserveAspectRatio="none">
      <defs><linearGradient id="activityFill" x2="0" y2="1">
        <stop stopColor="#9266ff" stopOpacity=".4"/><stop offset="1" stopColor="#9069ff" stopOpacity=".02"/>
      </linearGradient></defs>
      <path stroke="#e1dcef" strokeDasharray="3 4" d="M0 12H330M0 44H330M0 76H330"/>
      <path d={path+" L330 86H0Z"} fill="url(#activityFill)"/>
      <path d={path} fill="none" stroke="#794df5" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
    </svg>
    <div className={s.axis}>{(weekly ? ["M","T","W","T","F","S","S"] : ["W1","W2","W3","W4"]).map((day,i) => <span key={i}>{day}</span>)}</div>
  </div>;
}

function HabitMap() {
  const levels = ["#efeafa","#dfd6ff","#bea8ff","#9a7afa","#7145ed"];
  return <div className={s.panel}>
    <div className={s.row}>Habit tracker</div>
    <div className={s.heat} role="img" aria-label="Habit completions over the last twelve weeks. Darker squares mean more habits completed.">
      {Array.from({length:84},(_,i) => <span key={i} style={{background:levels[(i*17 + Math.floor(i*i/13) + Math.floor(i/7)) % 5]}}/>)}
    </div>
    <div className={s.legend}>Less {levels.map(color => <i key={color} style={{background:color}}/>)} More</div>
  </div>;
}

export default function DashboardPreview({view, setView}: {view:number; setView:(index:number)=>void}) {
  const [done, setDone] = useState([true, false, false, false, false]);
  const [expanded, setExpanded] = useState(false);
  const count = 11 + done.filter(Boolean).length;
  const progress = Math.round(count / 16 * 100);
  const goals = [
    ["book","Read 24 books", "18 of 24 books",75],
    ["flame","Run 100 km","60 of 100 km",60],
    ["goal","Learn Spanish","16 of 20 lessons",80],
    ["clock","Study 50 hours","20 of 50 hours",40]
  ] as const;
  return <section id="preview" aria-label="Interactive sample dashboard" className={s.dashboard}>
    <div className={s.sidebar}>
      <strong data-scheme="light"><LifeStackLogo/></strong>
      {views.map(([icon,label],i) => <button key={label} title={label} aria-label={label} aria-pressed={i===view}
        onClick={()=>setView(i)}><Icon name={icon}/><span>{label}</span></button>)}
    </div>
    <div className={s.work}>
      <div className={s.welcome}>
        <div><h2>{view === 0 ? "Good morning, Alex 👋" : views[view][1]}</h2>
          <small>{count} tasks done · 6h 24m focus time</small>
        </div>
      </div>
      {(view===0 || view===2) && <div className={s.goals}>
        {goals.slice(0,view===0 ? 2 : 4).map(([icon,title,detail,value]) =>
          <div className={s.panel} key={title}>
            <div className={s.goalTitle}><i><Icon name={icon}/></i>{title}</div>
            <div className={s.row}><small>{detail}</small>{value}%</div>
            <div className={s.track}><div style={{transform:"scaleX("+value/100+")"}}/></div>
          </div>)}
      </div>}
      {view===0 && <div className={s.stats}><ActivityChart/><HabitMap/></div>}
      {view===4 && <div className={s.detail}><ActivityChart/></div>}
      {view===3 && <div className={s.detail}><HabitMap/></div>}
      {view===1 && <div className={s.list}>
        <div className={s.row}><span aria-live="polite">Today’s goal · {progress}%</span>
          <button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded ? "Show less" : "View all"} ›</button>
        </div>
        <div className={s.track}><div style={{transform:"scaleX("+progress/100+")"}}/></div>
        {tasks.slice(0,expanded ? tasks.length : 3).map(([title,time],i) =>
          <button key={title} className={s.task} aria-pressed={done[i]}
            onClick={()=>setDone(done.map((value,index)=>index===i ? !value : value))}>
            <i>{done[i] && <Icon name="check"/>}</i><span>{title}</span><small>{time}</small>
          </button>)}
      </div>}
    </div>
    <div className={s.floating}><span className={s.ring} style={{"--progress":progress+"%"} as React.CSSProperties}>{progress}%</span><div>Daily goal<small>{count} of 16 tasks</small></div></div>
    <div className={s.floating}><i><Icon name="flame"/></i><div>14 days<small>Habit streak</small></div></div>
  </section>;
}
