"use client";

import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {ModuleLink,useModuleReady} from "../../components/ModuleLink";
import {Dropdown} from "../../components/Dropdown";
import {supabase} from "@/lib/supabase";
import {useSystemSidebar} from "../habit-tracker/useSystemSidebar";
import {ThemeButton,usePlannerTheme} from "../exam-planner/ExamTheme";
import shell from "../habit-tracker/tracker.module.css";
import ui from "../exam-planner/exam.module.css";
import {useReflections} from "./useReflections";
import {dayKey} from "./model";
import {Mark} from "./Mark";
import {Notebook,Reflection} from "./Notebook";
import {Settings,History} from "./Manage";
import s from "./mirror.module.css";

const sections=[
  ["read","BookOpen","Read Daily"],["write","NotebookPen","Write / Edit"],
  ["history","History","Reading History"],["settings","Settings","Settings"]
] as const;
type View=typeof sections[number][0] | "done";

function Sunrise(){
  return <svg className={s.sunrise} viewBox="0 0 540 150" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="mist"><stop stopColor="#b591fc" stopOpacity="0"/><stop offset="1" stopColor="#9268ed"/></linearGradient>
      <radialGradient id="halo"><stop stopColor="#fff5ce"/><stop offset="1" stopColor="#fff3db" stopOpacity="0"/></radialGradient>
    </defs>
    <circle cx="342" cy="88" r="103" fill="url(#halo)"/>
    <circle cx="342" cy="88" r="39" fill="#fffae8"/>
    <path fill="url(#mist)" opacity=".46" d="M0 120Q91 116 155 87T270 89Q344 120 400 80T540 49V150H0Z"/>
    <path fill="url(#mist)" opacity=".68" d="M0 129Q112 124 219 82Q249 68 280 85L354 118Q411 89 432 95T540 68V150H0Z"/>
    <path fill="url(#mist)" d="M0 148Q113 139 170 116T293 121Q348 135 395 115T477 102T540 87V150H0Z"/>
    <path fill="url(#mist)" stroke="#faf5ff75" d="M0 151Q165 127 270 142T464 126L540 104V160H0Z"/>
    <path fill="none" stroke="#6945b8" strokeWidth="1.8" strokeLinecap="round" d="M235 43q8 0 11 5 2-7 10-9m6-11q5 0 7 4 3-5 8-6m-66 31q5 0 7 3 2-4 6-4"/>
  </svg>;
}

export default function IntrospectionPage(){
  const router=useRouter();
  const data=useReflections();
  const {account,blocks,prefs,dirty,ready,failed}=data;
  const {theme,toggleTheme}=usePlannerTheme();
  const [view,setView]=useState<View>("read");
  const [selected,pick]=useState<string>();
  const [editing,edit]=useState<string>();
  const [seen,visit]=useState<string[]>([]);
  const [completed,finish]=useState({count:0,date:""});
  const [clock,tick]=useState<Date>();
  const main=useRef<HTMLElement>(null);
  const body=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const refresh=()=>tick(new Date());
    refresh();
    const time=setInterval(refresh,60000);
    window.addEventListener("focus",refresh);
    return ()=>{clearInterval(time);window.removeEventListener("focus",refresh)};
  },[]);
  // Crossfade once the local clock and theme are mounted, independent of network latency.
  useModuleReady("/introspection",!!clock);
  const reading=blocks.filter(b=>b.enabled&&(prefs.empty||b.content.trim()));
  const start=prefs.start==="Last viewed"?prefs.last:"";
  const index=Math.max(0,reading.findIndex(b=>b.id===(selected??start)));
  const block=reading[index];
  const date=clock?.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"});
  const hour=clock?.getHours()??0;
  const greeting=hour<12?"Good morning":hour<18?"Good afternoon":"Good evening";
  const sub=hour<12?"Start your day with clarity and purpose.":hour<18?"Take a moment to return to what matters.":"Close your day with a moment of reflection.";
  const fresh=account.id&&!failed&&!ready&&!blocks.length;

  function leave(){
    if(!dirty)return true;
    if(!confirm("You have unsaved changes. Save them and continue?"))return false;
    void data.save();
    return true;
  }
  function go(next:View){
    if(view===next){setDrawer(false);return}
    if(!leave())return;
    if(next==="write")edit(block?.id);
    if(next==="read"&&view!=="read"){
      visit([]);pick(view==="done"?reading[0]?.id:editing??block?.id);
    }
    setView(next);setDrawer(false);
    main.current?.scrollTo(0,0);
  }
  function move(i:number){
    const next=reading[i];
    if(!next||!block)return;
    visit(ids=>ids.includes(block.id)?ids:[...ids,block.id]);
    pick(next.id);
    if(prefs.start==="Last viewed")data.prefer({last:next.id});
    body.current?.scrollTo(0,0);
  }
  useEffect(()=>{
    if(view!=="read"||!block)return;
    function key(e:KeyboardEvent){
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('[role="dialog"],[data-state="open"]'))return;
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();move(index+(e.key==="ArrowLeft"?-1:1));
      }
    }
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  });
  const nav=<nav aria-label="Daily Introspection" className={ui.sections}>
    <span>Daily Introspection</span>
    {sections.map(([id,icon,title])=><button key={id} title={title} aria-label={title}
      aria-current={view===id?"page":undefined} onClick={()=>go(id)}><Mark name={icon}/><span>{title}</span></button>)}
  </nav>;
  const {rail,mobile,collapsed,setDrawer}=useSystemSidebar("/introspection",nav,true);
  const missing=reading.findIndex(b=>b!==block&&!seen.includes(b.id));
  const last=index===reading.length-1;
  function next(){
    if(!last)return move(index+1);
    if(missing>=0)return move(missing);
    if(!ready||!confirm("Finish reading and record this session?"))return;
    const now=new Date();
    tick(now);
    if(prefs.start==="Last viewed")data.prefer({last:reading[0].id});
    data.complete(dayKey(now));
    finish({count:reading.length,date:now.toLocaleDateString("en-US",{dateStyle:"full"})});
    setView("done");main.current?.scrollTo(0,0);
  }
  return <div className={[shell.shell,ui.theme,ui.exam,s.mirror].join(" ")} data-scheme={theme} data-compact={collapsed}>
    {rail}
    <svg className={ui.waves} viewBox="0 0 1500 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 30Q200 130 460 65T960 78T1500 30V120H0Z"/><path d="M0 70Q200 30 470 90T960 60T1500 80V120H0Z"/>
    </svg>
    <div className={ui.workspace}>
      <header className={ui.top+" "+s.heading}>
        {mobile}
        <div className={ui.cap+" "+s.lotus}><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 25Q4 17 16 4Q28 17 16 25ZM16 25Q4 26 3 11Q8 12 11 15M16 25Q28 26 29 11Q24 12 21 15M3 24Q8 28 16 25Q24 28 29 24"/>
        </svg></div>
        <div className={ui.brand}><h1>Daily <span>Introspection</span></h1><p>DAILY MIRROR • KNOW THYSELF</p></div>
        <div className={s.segment}>
          <button aria-pressed={view==="read"} onClick={()=>go("read")}><Mark name="BookOpen"/>Read</button>
          <button aria-pressed={view==="write"} onClick={()=>go("write")}><Mark name="NotebookPen"/>Write</button>
        </div>
        <div className={ui.actions}>
          <ThemeButton toggle={toggleTheme}/>
          <Dropdown label="Profile" title={account.name||"LifeStack"} className={ui.profile} scheme={theme}
            trigger={<><i>{account.name.charAt(0).toUpperCase()||"L"}</i><span>Hi, {account.name}</span></>}
            actions={[{label:"Choose system",href:"/choose"},{label:"Sign out",onSelect:async()=>{
              if(dirty){alert("Please save your changes before signing out.");return}
              await supabase.auth.signOut();router.push("/login");
            }}]}/>
        </div>
      </header>
      <main ref={main} className={ui.content}>
        {failed&&<div className={s.message} role="alert">Couldn’t sync your reflections. <button onClick={data.retry}>Retry</button></div>}
        {data.sync==="failed"&&<div className={s.message} role="alert">Reading history or preferences haven’t synced yet. <button onClick={data.retryReading}>Retry sync</button></div>}
        {data.recovery&&<div className={s.message}>There’s an unsaved draft on this device.
          <button onClick={()=>{data.recover(true);go("write")}}>Restore draft</button>
          <button onClick={()=>{if(confirm("Discard the unsaved local draft?"))data.recover(false)}}>Discard</button>
        </div>}
        {view==="read"&&<div className={s.reader}>
          <div className={s.welcome}>
            <Sunrise/>
            <time><Mark name="CalendarDays"/>{date}</time>
            <h2>{prefs.greeting?greeting+(account.name?", "+account.name:"")+".":"Reflect. Understand. Grow."}</h2>
            <p>{sub}</p>
          </div>
          {block?<section className={s.glass+" "+s.book}>
            <div className={s.line}>
              <strong>Module {index+1} of {reading.length}</strong>
              {prefs.progress&&<><progress aria-label="Reading progress" value={index+1} max={reading.length}/><b>{Math.round((index+1)/reading.length*100)}%</b></>}
            </div>
            <div className={s.head} aria-live="polite">
              <i className={s.emblem}><Mark name={block.icon}/></i>
              <h2>{block.title||"Untitled"}</h2>
            </div>
            <div className={s.quote} data-font={prefs.font} ref={body} tabIndex={0}>
              {block.content.trim()?<Reflection block={block}/>:<p>{block.description||"This reflection is empty."}</p>}
            </div>
            <div className={s.controls}>
              <button className={s.secondary} disabled={!index} onClick={()=>move(index-1)}><Mark name="ArrowLeft"/>Previous</button>
              <div className={s.dots}>{reading.map((b,i)=><button key={b.id} aria-label={"Read "+b.title} title={b.title} aria-current={i===index?"step":undefined} onClick={()=>move(i)}/>)}</div>
              <button className={s.primary} disabled={last&&missing<0&&!ready} onClick={next}>{last&&missing<0?"Finish":"Next"}<Mark name={last&&missing<0?"Check":"ArrowRight"}/></button>
            </div>
          </section>:<div className={s.glass+" "+s.empty}>
            <i className={s.emblem}><Mark name="BookOpen"/></i>
            <h2>{fresh||!account.id?"A moment for yourself":failed?"Your reflections are unavailable":"Your reflections start here."}</h2>
            <p>{ready?"Write a reflection or enable a saved module in Settings.":"Take a breath. What matters most to you today?"}</p>
          </div>}
          <button className={s.edit} onClick={()=>go("write")}><Mark name="Pencil"/>Edit Today’s Introspection</button>
        </div>}
        {view==="write"&&<Notebook theme={theme} data={data} id={editing} select={edit}/>}
        {view==="settings"&&<Settings data={data} theme={theme}/>}
        {view==="history"&&clock&&<History days={data.days} today={clock}/>}
        {view==="done"&&<section className={s.glass+" "+s.done}>
          <Sunrise/><i className={s.emblem}><Mark name="Check"/></i>
          <h2>Clarity for today.</h2>
          <p>You’ve taken a moment to reconnect with what matters. Carry that intention into your day.</p>
          <strong>{completed.count} {completed.count===1?"module":"modules"} read</strong><time>{completed.date}</time>
          <div className={s.line}>
            <ModuleLink className={s.secondary} href="/choose">Back to Home</ModuleLink>
            <button className={s.primary} onClick={()=>go("read")}><Mark name="RotateCcw"/>Read Again</button>
            <button className={s.secondary} onClick={()=>go("write")}>Edit Reflections</button>
          </div>
        </section>}
      </main>
    </div>
  </div>;
}
