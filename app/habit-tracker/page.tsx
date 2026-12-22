"use client";

import {useModuleReady} from "../../components/ModuleLink";
import { Select, Dropdown } from "@/components/Dropdown";
import { useSystemSidebar } from "./useSystemSidebar";
import { flushSync } from "react-dom";
import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { loadHabits, saveHabits } from "@/lib/habitsDb";

import { Icon } from "./Icon";
import Analytics from "./Analytics";
import s from "./tracker.module.css";
// ─── Types ────────────────────────────────────────────────────────────────────
type Habit    = { id: string; label: string; done: boolean };
type Category = { id: string; name: string; icon: string; collapsed: boolean; habits: Habit[] };
type DayEntry = { dayName: string; date: Date; dateStr: string; categories: Category[]; done:number; total:number };

const ICON_OPTIONS: { key: string; node: React.ReactNode }[] = [
  { key:"rich",        node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v2m0 8v2M9.5 9.5C9.5 8.12 10.62 7 12 7s2.5 1.12 2.5 2.5c0 1.5-1.5 2-2.5 2.5-1 .5-2.5 1-2.5 2.5C9.5 15.88 10.62 17 12 17s2.5-1.12 2.5-2.5"/></svg> },
  { key:"muscular",    node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 0 0 5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 1 0 5H18"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg> },
  { key:"intelligent", node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg> },
  { key:"career",      node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg> },
  { key:"spiritual",   node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 8v8M8 12h8"/></svg> },
  { key:"heart",       node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg> },
  { key:"star",        node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> },
  { key:"target",      node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> },
  { key:"lightning",   node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> },
  { key:"globe",       node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> },
  { key:"default",     node:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg> },
];
const ALL_ICONS: Record<string,React.ReactNode> = Object.fromEntries(ICON_OPTIONS.map(o=>[o.key,o.node]));

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const YEARS  = [2026, 2027, 2028];

const JS_DAY_TO_NAME = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const STORAGE_KEY = "lifestack-habits-v2";

const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;

function getWeeksInMonth(year: number, monthIdx: number): Date[][] {
  const weeks: Date[][] = [];
  const firstDay = new Date(year, monthIdx, 1);
  const lastDay  = new Date(year, monthIdx + 1, 0);
  let cursor = new Date(firstDay), week: Date[] = [];
  while (cursor <= lastDay) {
    week.push(new Date(cursor));
    if (cursor.getDay() === 0) { weeks.push(week); week = []; }
    cursor.setDate(cursor.getDate() + 1);
  }
  if (week.length > 0) weeks.push(week);
  return weeks;
}

function getWeekIndexForDate(weeks: Date[][], target: Date): number {
  const targetDateKey = dateKey(target);
  const idx = weeks.findIndex((week) => week.some((d) => dateKey(d) === targetDateKey));
  return idx >= 0 ? idx : 0;
}

const getCatIconKey = (id: string) => {
  if (id.includes("rich"))        return "rich";
  if (id.includes("muscular"))    return "muscular";
  if (id.includes("intelligent")) return "intelligent";
  return "default";
};

const DEFAULT_CATS = (ds: string): Category[] => [
  { id:`${ds}-rich`,        icon:"rich",        name:"BECOME INCREDIBLY RICH",        collapsed:false, habits:[
    { id:`${ds}-rich-1`, label:"Study", done:false },
  ]},
  { id:`${ds}-muscular`,    icon:"muscular",    name:"BECOME INCREDIBLY MUSCULAR",    collapsed:false, habits:[
    { id:`${ds}-mus-1`, label:"Workout", done:false },
  ]},
  { id:`${ds}-intelligent`, icon:"intelligent", name:"BECOME INCREDIBLY INTELLIGENT", collapsed:false, habits:[
    { id:`${ds}-int-1`, label:"Book (20 min)", done:false },
  ]},
];

const uid = () => Math.random().toString(36).slice(2,9);
function percentage(done:number,total:number) {
  return total ? Math.round(done/total*100) : 0;
}

// Keep retired challenge records in storage, outside daily totals and week copies.
function archived(c:Category) {
  return c.id.endsWith("-winterarc") || c.name === "❄️ WINTER ARC CHALLENGE";
}
function dailyCategories(ds:string, saved:Category[] = []) {
  const visible = saved.filter(c=>!archived(c));
  return visible.length ? visible : DEFAULT_CATS(ds);
}
function preserveHistory(saved:Category[] = [], visible:Category[]) {
  return [...visible, ...saved.filter(archived)];
}

function buildDay(date:Date,saved:Category[]|undefined): DayEntry {
  const ds=dateKey(date), name=JS_DAY_TO_NAME[date.getDay()];
  const cats=dailyCategories(ds,saved);
  let done=0, total=0;
  for(const category of cats) {
    total+=category.habits.length;
    for(const habit of category.habits) if(habit.done)done++;
  }
  return {dayName:name,date,dateStr:ds,categories:cats,done,total};
}

// Keep one derived entry per visible date. Store updates replace only edited arrays.
function monthSelector(weeks:Date[][]) {
  const days=weeks.map(week=>week.map(date=>{
    const key=dateKey(date);
    let previous:Category[]|undefined;
    let entry:DayEntry|undefined;
    return (store:Record<string,{categories:Category[]}>)=>{
      const categories=store[key]?.categories;
      if(!entry || categories!==previous) {
        previous=categories;
        entry=buildDay(date,categories);
      }
      return entry;
    };
  }));
  return (store:Record<string,{categories:Category[]}>)=>days.map(week=>{
    const entries=week.map(select=>select(store));
    const done=entries.reduce((count,d)=>count+d.done,0);
    const total=entries.reduce((count,d)=>count+d.total,0);
    return {entries,done,total,percent:percentage(done,total)};
  });
}

function Modal({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} className={s.modal} aria-label={title} onCancel={close}>
    <header><h2>{title}</h2><button aria-label="Close" onClick={close}><Icon name="X"/></button></header>
    {children}
  </dialog>;
}

type Editor = {mode:"habit"|"category";cat?:Category;habit?:Habit};
// The portalled category picker needs the current scheme. Day cards inherit CSS.
const EditorTheme=React.createContext<"dark"|"light">("light");
type DayProps = {
  entry:DayEntry; onToggleHabit:(ds:string,c:string,h:string)=>void;
  onToggleCollapse:(ds:string,c:string)=>void;
  onCheckAll:(ds:string,c:string)=>void;
  onDeleteHabit:(ds:string,c:string,h:string)=>void;
  onEditHabit:(ds:string,c:string,h:string,value:string)=>void;
  onEditCat:(ds:string,c:string,name:string,icon:string)=>void;
  onDeleteCat:(ds:string,c:string)=>void;
  onAddHabit:(ds:string,c:string,value:string)=>void;
  onAddHabitToWeek:(ds:string,c:string,value:string)=>void;
  onAddCategory:(ds:string,name:string,icon:string)=>void;
  onCopyToWeek:(ds:string)=>void;
  notify:(message:string)=>void;
};

function EditEntry({day,editor,close}:{day:DayProps;editor:Editor;close:()=>void}) {
  const scheme=React.useContext(EditorTheme);
  const {dateStr:ds,categories}=day.entry;
  const [mode,setMode]=useState(editor.mode);
  const [catId,setCatId]=useState(editor.cat?.id ?? categories[0]?.id ?? "");
  const [icon,setIcon]=useState(editor.cat?.icon ?? "default");
  const [name,setName]=useState(editor.cat?.name ?? "");
  const [label,setLabel]=useState(editor.habit?.label ?? "");
  const editing=!!editor.cat;
  const habit=mode==="habit";
  const value=(habit?label:name).trim();
  const disabled=!value || (habit && !catId);

  function submit(week:boolean) {
    if(disabled) return;
    if(habit) {
      if(editor.habit) day.onEditHabit(ds,catId,editor.habit.id,value);
      else if(week) day.onAddHabitToWeek(ds,catId,value);
      else day.onAddHabit(ds,catId,value);
    } else if(editing) day.onEditCat(ds,catId,value.toUpperCase(),icon);
    else day.onAddCategory(ds,value,icon);
    day.notify((habit?"Habit":"Category")+(editing?" updated":week?" added to week":" added"));
    close();
  }
  return <Modal title={editing?(habit?"Edit habit":"Edit category"):"Add Habit / Category"} close={close}>
    {!editing && <div className={s.tabs}>
      <button aria-pressed={habit} disabled={!categories.length} onClick={()=>setMode("habit")}>New Habit</button>
      <button aria-pressed={!habit} onClick={()=>setMode("category")}>New Category</button>
    </div>}
    <form onSubmit={e=>{e.preventDefault();submit(false)}}>
      {habit && !editing && <label>Category<Select label="Category" value={catId} onValueChange={setCatId} scheme={scheme} options={categories.map(cat=>({value:cat.id,label:cat.name}))}/></label>}
      <label>{habit?"Habit name":"Category name"}
        <input autoFocus value={habit?label:name} onChange={e=>habit?setLabel(e.target.value):setName(e.target.value)}/>
      </label>
      {!habit && <div className={s.icons}>{ICON_OPTIONS.map(opt=>
        <button type="button" key={opt.key} aria-label={opt.key} aria-pressed={opt.key===icon} onClick={()=>setIcon(opt.key)}>{opt.node}</button>
      )}</div>}
      <footer>
        <button className={s.primary} disabled={disabled}>{editing?"Save":"Add"}</button>
        {habit && !editing && <button disabled={disabled} type="button" onClick={()=>submit(true)}>Add to All Week</button>}
      </footer>
    </form>
  </Modal>;
}

const DayCard=React.memo(function DayCard(props:DayProps) {
  const {entry,notify}=props;
  const {dateStr:ds,categories,date,dayName}=entry;
  const [editor,setEditor]=useState<Editor|null>(null);
  const [remove,setRemove]=useState<{cat:Category;habit?:Habit}|null>(null);
  return <article className={s.day} aria-label={dayName}>
    <header>
      <Icon name="CalendarDays"/>
      <div><h2>{dayName}</h2><time dateTime={ds}>{date.getDate()} {MONTHS[date.getMonth()]} {date.getFullYear()}</time></div>
      <strong>{entry.done} / {entry.total}</strong>
      <div className={s.progress}><div style={{transform:"scaleX("+(entry.total?entry.done/entry.total:0)+")"}}/></div>
    </header>
    <div className={s.groups}>
      {categories.map(cat=>{
        const all=!!cat.habits.length && cat.habits.every(h=>h.done);
        return <section key={cat.id} className={s.group}>
          <div className={s.catRow}>
            <button className={s.catName} aria-expanded={!cat.collapsed} onClick={()=>props.onToggleCollapse(ds,cat.id)}>
              <i>{ALL_ICONS[cat.icon]??ALL_ICONS[getCatIconKey(cat.id)]}</i>
              <span>{cat.name}</span><Icon name="ChevronDown"/>
            </button>
            <button disabled={!cat.habits.length} className={s.mark} onClick={()=>{props.onCheckAll(ds,cat.id);notify(all?"Category cleared":"Category completed")}}>{all?"Clear All":"Mark All"}</button>
            <button title="Edit category" onClick={()=>setEditor({mode:"category",cat})}><Icon name="Pencil"/></button>
            <button title="Delete category" onClick={()=>setRemove({cat})}><Icon name="Trash2"/></button>
          </div>
          {!cat.collapsed && cat.habits.map(h=><div className={s.habit} key={h.id}>
            <label><input type="checkbox" checked={h.done} onChange={()=>props.onToggleHabit(ds,cat.id,h.id)}/>
              <span>{h.label}</span><i><Icon name="Check"/></i>
            </label>
            <button aria-label={"Edit "+h.label} onClick={()=>setEditor({mode:"habit",cat,habit:h})}><Icon name="Pencil"/></button>
            <button aria-label={"Delete "+h.label} onClick={()=>setRemove({cat,habit:h})}><Icon name="X"/></button>
          </div>)}
          {!cat.collapsed && !cat.habits.length && <small>No habits yet</small>}
        </section>
      })}
    </div>
    <footer>
      <button onClick={()=>setEditor({mode:categories.length?"habit":"category"})}><Icon name="Plus"/>Add Habit / Category</button>
      <button onClick={()=>props.onCopyToWeek(ds)}><Icon name="Copy"/>Copy to whole week</button>
    </footer>
    {editor && <EditEntry day={props} editor={editor} close={()=>setEditor(null)}/>}
    {remove && <Modal title={remove.habit?"Delete habit?":"Delete category?"} close={()=>setRemove(null)}>
      <p>Remove “{remove.habit?.label??remove.cat.name}”{!remove.habit && " and its habits"} from {dayName}?</p>
      <footer><button onClick={()=>setRemove(null)}>Cancel</button>
        <button className={s.primary} onClick={()=>{
          if(remove.habit) props.onDeleteHabit(ds,remove.cat.id,remove.habit.id);
          else props.onDeleteCat(ds,remove.cat.id);
          notify(remove.habit?"Habit deleted":"Category deleted");
          setRemove(null);
        }}>Delete</button>
      </footer>
    </Modal>}
  </article>;
});

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function HabitTrackerPage() {
  const router = useRouter();
  const now = new Date();
  const [selYear,setSelYear]=useState(()=>Math.max(2026,now.getFullYear()));
  const [selMonth,setSelMonth]=useState(()=>now.getMonth());
  const [selWeek,setSelWeek]=useState(()=>getWeekIndexForDate(getWeeksInMonth(selYear,selMonth),now));
  const [store,    setStore]    = useState<Record<string,{categories:Category[]}>>({});
  const [theme,    setTheme]    = useState<"dark"|"light">("light");
  const [userId,   setUserId]   = useState<string|null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const userIdRef = useRef<string|null>(null);
  const [username,setUsername]=useState("");
  const [copyConfirmDs, setCopyConfirmDs] = useState<string | null>(null);
  const [showAnalytics, setShowAnalytics] = useState(true);

  // ── Load + realtime sync ──
  useEffect(()=>{
    try {
      const savedTheme = (localStorage.getItem("ht-theme") || localStorage.getItem("lifestack-theme") || "light") as "dark"|"light";
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);

      }
    } catch (e) {}

    let disposed=false;
    let channel: any = null;

    // Clear old shared localStorage key (was causing cross-user data leak)
    try { localStorage.removeItem(STORAGE_KEY); } catch(e) {}
    // Always start with empty store until we know who is logged in
    setStore({});

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (disposed || !session) return;
      const uid = session.user.id;
      setUserId(uid);
      setUsername(session.user.user_metadata?.username || session.user.email?.split("@")[0] || "");
      userIdRef.current = uid;

      const userKey = STORAGE_KEY + "-" + uid;

      // ALWAYS load from Supabase first — it's the source of truth
      loadHabits(uid).then(dbStore => {
        if(disposed) return;
        if (dbStore !== null) {
          // Use Supabase data
          setStore(dbStore);
          try { localStorage.setItem(userKey, JSON.stringify(dbStore)); } catch(e) {}
        } else {
          // New user — check if they have local data under their key
          try {
            const raw = localStorage.getItem(userKey);
            if (raw) {
              const localStore = JSON.parse(raw);
              setStore(localStore);
              saveHabits(uid, localStore);
            }
            // else: brand new user, store stays empty {}
          } catch(e) {}
        }
      }).catch(error => {
        if (disposed) return;
        console.warn("Habit sync failed", error.code ?? error.message);
        setLoadFailed(true);
      });

      // Realtime subscription — listen for changes from other devices
      channel = supabase
        .channel('habits-sync')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'habits_store',
          filter: `user_id=eq.${uid}`,
        }, (payload: any) => {
          if (payload.new?.store) {
            setLoadFailed(false);
            setStore(payload.new.store);
            const k = STORAGE_KEY+'-'+uid; try { localStorage.setItem(k, JSON.stringify(payload.new.store)); } catch(e) {}
          }
        })
        .subscribe();
    });

    return () => { disposed=true; if (channel) supabase.removeChannel(channel); };
  },[]);

  const weeksInMonth     = useMemo(()=>getWeeksInMonth(selYear,selMonth),[selYear,selMonth]);
  const safeWeek         = Math.min(selWeek, weeksInMonth.length-1);
  const currentWeekDates = weeksInMonth[safeWeek]??[];

  const selectMonth=useMemo(()=>monthSelector(weeksInMonth),[weeksInMonth]);
  const weeks=useMemo(()=>selectMonth(store),[selectMonth,store]);
  const {entries:dayEntries,done:totalDone,total:totalHabits,percent:weekPct}=weeks[safeWeek];

  const updateDay = useCallback((ds:string,fn:(c:Category[])=>Category[])=>{
    setStore(p=>{
      const existing = p[ds]?.categories;
      const newCats = preserveHistory(existing,fn(dailyCategories(ds,existing)));
      const newStore = { ...p,[ds]:{ categories:newCats } };
      const uid = userIdRef.current;
      const userKey = uid ? STORAGE_KEY + "-" + uid : STORAGE_KEY;
      try { localStorage.setItem(userKey, JSON.stringify(newStore)); } catch(e){}
      if (uid) {
        saveHabits(uid, newStore).then(r => {
          if (r.error) console.error("Supabase save failed:", r.error.message);
          else console.log("Saved to Supabase ok");
        });
      } else {
        console.warn("No userId - not saving to Supabase");
      }
      return newStore;
    });
  },[]);

  const toggleHabit    = useCallback((ds:string,catId:string,hId:string)=>{ updateDay(ds,cats=>cats.map(c=>c.id!==catId?c:{...c,habits:c.habits.map(h=>h.id!==hId?h:{...h,done:!h.done})})); },[updateDay]);
  const toggleCollapse = useCallback((ds:string,catId:string)=>{ updateDay(ds,cats=>cats.map(c=>c.id!==catId?c:{...c,collapsed:!c.collapsed})); },[updateDay]);
  const addHabit       = useCallback((ds:string,catId:string,label:string)=>{ updateDay(ds,cats=>cats.map(c=>c.id!==catId?c:{...c,habits:[...c.habits,{id:uid(),label,done:false}]})); },[updateDay]);
  const deleteHabit    = useCallback((ds:string,catId:string,hId:string)=>{ updateDay(ds,cats=>cats.map(c=>c.id!==catId?c:{...c,habits:c.habits.filter(h=>h.id!==hId)})); },[updateDay]);
  const checkAll       = useCallback((ds:string,catId:string)=>{ updateDay(ds,cats=>cats.map(c=>{ if(c.id!==catId)return c; const a=c.habits.every(h=>h.done); return {...c,habits:c.habits.map(h=>({...h,done:!a}))}; })); },[updateDay]);
  const editCat        = useCallback((ds:string,catId:string,name:string,icon:string)=>{ updateDay(ds,cats=>cats.map(c=>c.id!==catId?c:{...c,name,icon})); },[updateDay]);
  const deleteCat      = useCallback((ds:string,catId:string)=>{ updateDay(ds,cats=>cats.filter(c=>c.id!==catId)); },[updateDay]);
  const addCategory    = useCallback((ds:string,name:string,icon:string)=>{ updateDay(ds,cats=>[...cats,{id:`${ds}-${uid()}`,name:name.toUpperCase(),icon,collapsed:false,habits:[]}]); },[updateDay]);
  const addHabitToAllWeek = useCallback((fromDs:string,catId:string,label:string)=>{
    // find category name from source day to match across all days
    setStore(p=>{
      const fromCats = dailyCategories(fromDs,p[fromDs]?.categories);
      const srcCat = fromCats.find(c=>c.id===catId);
      if(!srcCat) return p;
      const catName = srcCat.name;
      const newStore = {...p};
      currentWeekDates.forEach(date=>{
        const ds = dateKey(date);
        const saved = newStore[ds]?.categories;
        const existing = dailyCategories(ds,saved);
        // find matching category by name, or use first category
        const targetCat = existing.find(c=>c.name===catName) || existing[0];
        if(!targetCat) return;
        newStore[ds] = { categories: preserveHistory(saved,existing.map(c=>c.id===targetCat.id ? {...c, habits:[...c.habits,{id:uid(),label,done:false}]} : c)) };
      });
      const uid_str = userIdRef.current;
      const userKey = uid_str ? STORAGE_KEY+"-"+uid_str : STORAGE_KEY;
      try { localStorage.setItem(userKey, JSON.stringify(newStore)); } catch(e){}
      if(uid_str) saveHabits(uid_str, newStore);
      return newStore;
    });
  },[currentWeekDates, updateDay]);
  const copyDayToWeek  = useCallback((fromDs:string)=>{
    setStore(p=>{
      const fromCats = dailyCategories(fromDs,p[fromDs]?.categories);
      if(!fromCats.length) return p;
      const newStore = { ...p };
      currentWeekDates.forEach(date=>{
        const targetDs = dateKey(date);
        if(targetDs===fromDs) return;
        newStore[targetDs] = { categories: preserveHistory(p[targetDs]?.categories,fromCats.map(c=>({...c, id:`${targetDs}-${uid()}`, habits:c.habits.map(h=>({...h, id:uid(), done:false}))}))) };
      });
      const uid_str = userIdRef.current;
      const userKey = uid_str ? STORAGE_KEY + "-" + uid_str : STORAGE_KEY;
      try { localStorage.setItem(userKey, JSON.stringify(newStore)); } catch(e){}
      if(uid_str) saveHabits(uid_str, newStore);
      return newStore;
    });
  },[currentWeekDates]);

  function toggleTheme(){
    const next=theme==="dark"?"light":"dark";
    const apply=()=>{
      setTheme(next);
      try {localStorage.setItem("ht-theme",next)} catch {}
    };
    if(document.startViewTransition && !document.documentElement.dataset.lowPower &&
       !window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      document.startViewTransition(()=>flushSync(apply));
    }else{
      apply();
    }
  }

  const editHabit=useCallback((ds:string,catId:string,id:string,label:string)=>updateDay(ds,cats=>cats.map(c=>
    c.id===catId?{...c,habits:c.habits.map(h=>h.id===id?{...h,label}:h)}:c)),[updateDay]);

  const {rail,mobile,collapsed}=useSystemSidebar("/habit-tracker");
  const [toast,setToast]=useState("");
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const calendar=useRef<HTMLDivElement>(null);
  const [mounted,setMounted]=useState(false);
  useEffect(()=>{
    setMounted(true);
    return ()=>{
      if(timer.current)clearTimeout(timer.current);
    };
  },[]);
  useEffect(()=>{
    const bar=calendar.current;
    if(!bar)return;
    const center=()=>bar.querySelectorAll<HTMLElement>('[aria-pressed="true"]').forEach(button=>{
      const parent=button.parentElement!;
      parent.scrollLeft=button.offsetLeft-(parent.clientWidth-button.offsetWidth)/2;
    });
    const observer=new ResizeObserver(center);
    observer.observe(bar);
    center();
    return ()=>observer.disconnect();
  },[selMonth,safeWeek,selYear,mounted]);

  const notify=useCallback((message:string)=>{
    if(timer.current)clearTimeout(timer.current);
    setToast(message);
    timer.current=setTimeout(()=>setToast(""),2200);
  },[]);
  const monthly=useMemo(()=>weeksInMonth.map((dates,i)=>({
    label:"W"+(i+1),date:dates[0].getDate()+"–"+dates[dates.length-1].getDate(),
    value:weeks[i].percent
  })),[weeksInMonth,weeks]);
  const daily=useMemo(()=>dayEntries.map(e=>({label:e.dayName.slice(0,3),date:e.date.getDate()+" "+MONTHS[selMonth],value:percentage(e.done,e.total)})),[dayEntries,selMonth]);
  const range=daily[0].date+" – "+daily[daily.length-1].date;
  const streak=useMemo(()=>{
    const cursor=new Date();
    const completed=()=>{const saved=store[dateKey(cursor)];return saved && buildDay(cursor,saved.categories).done>0};
    if(!completed())cursor.setDate(cursor.getDate()-1);
    let length=0;
    while(completed()){length++;cursor.setDate(cursor.getDate()-1)}
    return length;
  },[store,dateKey(now)]);

  useModuleReady("/habit-tracker",mounted);
  if(!mounted)return <div className={s.shell} aria-busy="true"/>;
  return <div className={s.shell+" "+s.tracker} data-compact={collapsed} data-scheme={theme}>
    {rail}
    <main className={s.content} tabIndex={0} aria-label="Habit Tracker">
      <header className={s.top}>
        {mobile}
        <div className={s.titleIcon}><Icon name="ListChecks"/></div>
        <div><h1>Habit <span>Tracker</span></h1><p>Build consistency. Track progress. Grow daily.</p></div>
        <div className={s.tools}>
          {streak>0 && <span title="Consecutive days with at least one completed habit, through today or yesterday"><Icon name="Flame"/>{streak} day{streak===1?"":"s"} streak</span>}
          <time dateTime={dateKey(now)}><Icon name="CalendarDays"/>{now.toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</time>
          <button title="Toggle theme" aria-label="Toggle theme" onClick={toggleTheme}><Icon name={theme==="light"?"Moon":"Sun"}/></button>
          <Dropdown label="Profile" title={username||"LifeStack"} scheme={theme} className={s.profile}
            trigger={<><i>{username.charAt(0).toUpperCase()||<Icon name="User"/>}</i><span>{username||"Profile"}</span></>}
            actions={[
              {label:"Choose system",href:"/choose"},
              userId?{label:"Sign out",onSelect:async()=>{await supabase.auth.signOut();router.push("/login")}}:{label:"Log in",href:"/login"}
            ]}/>
        </div>
      </header>

      <div ref={calendar} className={s.calendar}>
        <Select className={s.year} label="Year" value={selYear} options={YEARS} scheme={theme} icon={<Icon name="CalendarDays"/>} onValueChange={value=>{setSelYear(Number(value));setSelWeek(0)}}/>
        <div role="group" aria-label="Month">
          {MONTHS.map((m,i)=><button key={m} aria-current={selYear===now.getFullYear()&&i===now.getMonth()?"date":undefined}
            aria-pressed={selMonth===i} onClick={()=>{setSelMonth(i);setSelWeek(0)}}>{m}</button>)}
        </div>
        <div role="group" aria-label="Week">
          {monthly.map((w,i)=><button key={w.label} aria-pressed={i===safeWeek} title={w.date+" "+MONTHS[selMonth]}
            aria-current={weeksInMonth[i].some(d=>dateKey(d)===dateKey(now))?"date":undefined}
            onClick={()=>setSelWeek(i)}>{w.label}</button>)}
        </div>
        <button title="Toggle analytics" aria-label="Toggle analytics" aria-expanded={showAnalytics} onClick={()=>setShowAnalytics(v=>!v)}><Icon name="ChartColumn"/></button>
      </div>

      {showAnalytics && <Analytics months={monthly} days={daily} index={safeWeek} choose={setSelWeek}
        month={MONTHS[selMonth]+" "+selYear} range={range} percent={weekPct} done={totalDone} total={totalHabits}/>}
      <EditorTheme.Provider value={theme}>
      {loadFailed ? <div className={s.loadError} role="alert">
        Couldn’t load your saved habits. Editing is paused to protect your data.
        <button onClick={()=>window.location.reload()}>Retry</button>
      </div> : <section className={s.days} aria-label={"Week "+(safeWeek+1)}>
        {dayEntries.map(entry=><DayCard key={entry.dateStr} entry={entry} onToggleHabit={toggleHabit}
          onToggleCollapse={toggleCollapse} onAddHabit={addHabit} onAddHabitToWeek={addHabitToAllWeek}
          onDeleteHabit={deleteHabit} onEditHabit={editHabit} onCheckAll={checkAll} onEditCat={editCat}
          onDeleteCat={deleteCat} onAddCategory={addCategory} onCopyToWeek={setCopyConfirmDs} notify={notify}/>)}
      </section>}
      </EditorTheme.Provider>
      <p className={s.summary}>{MONTHS[selMonth]} {selYear} · Week {safeWeek+1} · {range} · {weekPct}% complete · {totalDone}/{totalHabits} done</p>
    </main>
    {copyConfirmDs && <Modal title="Copy habits to week?" close={()=>setCopyConfirmDs(null)}>
      <p>Copy {dayEntries.find(e=>e.dateStr===copyConfirmDs)?.dayName}’s habits to every other day in {range}? This replaces those days’ categories and habits and resets their checkmarks.</p>
      <footer><button onClick={()=>setCopyConfirmDs(null)}>Cancel</button><button className={s.primary} onClick={()=>{
        copyDayToWeek(copyConfirmDs);setCopyConfirmDs(null);notify("Habits copied to week");
      }}>Overwrite &amp; Copy</button></footer>
    </Modal>}
    <div role="status" className={s.toast}>{toast}</div>
  </div>;
}
