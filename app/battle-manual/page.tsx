"use client";

import {useEffect,useState,useRef} from "react";
import {useRouter} from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {Dropdown} from "../../components/Dropdown";
import {useModuleReady} from "../../components/ModuleLink";
import {supabase} from "@/lib/supabase";
import {useSystemSidebar} from "../habit-tracker/useSystemSidebar";
import {ThemeButton,usePlannerTheme} from "../exam-planner/ExamTheme";
import shell from "../habit-tracker/tracker.module.css";
import ui from "../exam-planner/exam.module.css";
import {chapters} from "./chapters";
import {Glyph} from "./Glyph";
import {Plate} from "./Plate";
import {useManual} from "./useManual";
import s from "./manual.module.css";

const actions=[
  ["Sun","Principle of the Day"],["Bookmark","Bookmarks"],
  ["NotebookPen","Notes"],["ListTree","Contents"]
] as const;
type Panel=typeof actions[number][1];
const principles=chapters.flatMap((chapter,c)=>chapter.pages.map((item,p)=>({
  ...item,c,p,key:chapter.id+"-"+item.num,label:chapter.label
})));
type Principle=typeof principles[number];
function daily(){
  const date=new Date();
  const day=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
  return principles[day%principles.length];
}

function Divider(){
  return <div className={s.divider} aria-hidden="true"><i/></div>;
}
function Frame(){
  return <div className={s.frame} aria-hidden="true">
    {[0,1,2,3].map(i=><svg key={i} viewBox="0 0 44 44" stroke="currentColor" fill="none">
      <path d="M0 42V0H42M5 27V5H27M1 18Q18 18 18 1M3 3Q9 20 20 20Q20 9 3 3Z"/>
      <path d="M6 30Q17 20 7 15Q0 28 6 30M30 6Q20 17 15 7Q28 0 30 6" fill="currentColor"/>
      <circle cx="24" cy="24" r="1.6" fill="currentColor"/>
    </svg>)}
  </div>;
}
function Text({item}:{item:Principle}){
  return <div className={s.text}>
    <h2>{item.title}</h2>
    <blockquote>“{item.quote}”</blockquote>
    <p>{item.desc}</p>
    <Divider/>
    <cite>{item.source}</cite>
  </div>;
}

export default function BattleManualPage(){
  const router=useRouter();
  const {theme,toggleTheme}=usePlannerTheme();
  const {account,entries,status,save,retry}=useManual();
  const [section,setSection]=useState(0);
  const [positions,setPositions]=useState(()=>chapters.map(()=>0));
  const [panel,setPanel]=useState<Panel>();
  const [today,setToday]=useState(principles[0]);
  const [draft,setDraft]=useState<string>();
  const [saved,setSaved]=useState(false);
  const [turn,setTurn]=useState<{item:Principle;forward:boolean}>();
  const [host,setHost]=useState<HTMLDivElement|null>(null);
  const touch=useRef<{x:number;y:number}|null>(null);
  const lastTrigger=useRef<HTMLButtonElement|null>(null);
  const main=useRef<HTMLElement>(null);
  const chapter=chapters[section];
  const page=positions[section];
  const count=chapter.pages.length;
  const item=principles.find(i=>i.c===section&&i.p===page)!;
  const marked=!!entries[item.key]?.bookmark;
  const note=entries[item.key]?.note||"";
  const progress=Math.round((page+1)*100/count);
  const bookmarks=principles.filter(i=>entries[i.key]?.bookmark);
  const notes=principles.filter(i=>entries[i.key]?.note?.trim());
  const dirty=panel==="Notes"&&draft!==undefined&&draft!==note;
  useModuleReady("/battle-manual",!!host);

  function close(){
    if(dirty&&!confirm("Discard unsaved changes to this note?"))return false;
    setDraft(undefined);setSaved(false);setPanel(undefined);return true;
  }
  function go(c:number,p:number){
    if(p<0||p>=chapters[c].pages.length||!close())return;
    setDrawer(false);
    if(c===section&&p===page)return;
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&!document.documentElement.dataset.lowPower){
      setTurn({item,forward:c===section?p>page:c>section});
    }
    setSection(c);setPositions(old=>old.map((n,index)=>index===c?p:n));
    main.current?.scrollTo(0,0);
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(panel||document.querySelector('[role="dialog"],[data-state="open"]')||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();go(section,page+(e.key==="ArrowLeft"?-1:1));
      }
    }
    function warn(e:BeforeUnloadEvent){if(dirty){e.preventDefault();e.returnValue=true}}
    window.addEventListener("keydown",key);
    window.addEventListener("beforeunload",warn);
    return ()=>{window.removeEventListener("keydown",key);window.removeEventListener("beforeunload",warn)};
  });
  const nav=<nav className={ui.sections+" "+s.sections} aria-label="Battle Manual chapters">
    <span>Battle Manual</span>
    {chapters.map((ch,c)=><button key={ch.id} aria-current={section===c?"page":undefined}
      title={ch.label+" · "+(positions[c]+1)+" / "+ch.pages.length} aria-label={"Chapter "+ch.label} onClick={()=>go(c,positions[c])}>
      <Glyph name={ch.icon}/><span>{ch.label}</span><span>{positions[c]+1}/{ch.pages.length}</span>
    </button>)}
  </nav>;
  const {rail,mobile,collapsed,setDrawer}=useSystemSidebar("/battle-manual",nav,true);
  const offline=status==="offline"||status==="failed";
  return <div className={[shell.shell,ui.theme,ui.exam,s.manual].join(" ")} data-compact={collapsed} data-scheme={theme}>
    {rail}
    <div ref={setHost} className={s.portal}/>
    <svg className={ui.waves} viewBox="0 0 1500 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 30Q200 130 460 65T960 78T1500 30V120H0Z"/><path d="M0 70Q200 30 470 90T960 60T1500 80V120H0Z"/>
    </svg>
    <div className={ui.workspace}>
      <header className={ui.top+" "+s.top}>
        {mobile}
        <div className={ui.cap+" "+s.cap}><Glyph name="BookOpen"/></div>
        <div className={ui.brand+" "+s.brand}>
          <h1>Battle <span>Manual</span></h1><p>THINK CLEARLY • ACT WISELY • GROW DAILY</p>
        </div>
        <div className={s.actions}>
          {actions.map(([icon,label])=><button key={label} aria-label={label} title={label} aria-haspopup="dialog" onClick={e=>{
            lastTrigger.current=e.currentTarget;setToday(daily());setPanel(label);
          }}><Glyph name={icon}/><span>{label}</span></button>)}
        </div>
        <div className={ui.actions}>
          <ThemeButton toggle={toggleTheme}/>
          <Dropdown label="Profile" title={account.name||"LifeStack"} scheme={theme} className={ui.profile+" "+s.profile}
            trigger={<><i>{account.name.charAt(0).toUpperCase()||"L"}</i><span>{account.name?"Hi, "+account.name:"Profile"}</span></>}
            actions={[{label:"Choose system",href:"/choose"},account.id?
              {label:"Sign out",onSelect:async()=>{await supabase.auth.signOut();router.push("/login")}}:
              {label:"Log in",href:"/login"}]}/>
        </div>
      </header>
      <main className={ui.content+" "+s.main} ref={main}>
        <div className={s.layout}>
          <div className={s.tabs} role="group" aria-label="Chapters">
            {chapters.map((ch,c)=><button key={ch.id} aria-pressed={section===c} onClick={()=>go(c,positions[c])}>
              <Glyph name={ch.icon}/>{ch.label}
              <span aria-hidden="true">{ch.pages.map((p,i)=><i key={p.num} data-here={i===positions[c]}/>)}</span>
            </button>)}
          </div>
          <div className={s.progress}>
            <strong>{chapter.label}</strong><span>Principle {page+1} of {count}</span>
            <div role="progressbar" aria-label="Chapter progress" aria-valuenow={progress}>
              <i style={{transform:"scaleX("+((page+1)/count)+")"}}/>
            </div><b>{progress}%</b>
          </div>
          <div className={s.cover} onTouchStart={e=>{
            const t=e.touches[0];touch.current=e.touches.length===1?{x:t.clientX,y:t.clientY}:null;
          }} onTouchCancel={()=>touch.current=null} onTouchEnd={e=>{
            if(!touch.current)return;
            const t=e.changedTouches[0],dx=touch.current.x-t.clientX,dy=touch.current.y-t.clientY;
            touch.current=null;
            if(Math.abs(dx)>Math.max(40,Math.abs(dy)*1.4))go(section,page+(dx>0?1:-1));
          }}>
            <div className={s.spread}>
              <section className={s.left}>
                <Frame/>
                <h2>{chapter.label}</h2><Divider/>
                <div className={s.art}><Plate chapter={section}/></div>
                <div className={s.roman}>{item.num}</div>
                <p>{chapter.caption}</p>
              </section>
              <article className={s.right} aria-live="polite">
                <Frame/>
                <div className={s.label}><Glyph name={chapter.icon}/>{chapter.label} <i/> Principle {item.num}</div>
                <button className={s.ribbon} title={account.id?marked?"Remove bookmark":"Bookmark principle":"Log in to bookmark"}
                  aria-label="Bookmark principle" aria-pressed={marked} onClick={()=>{
                    if(account.id)save(item.key,{bookmark:!marked});else router.push("/login");
                  }}><Glyph name="Bookmark"/></button>
                <Text item={item}/>
                <footer>LifeStack <span>—</span> Battle Manual <b>{principles.indexOf(item)+1}</b></footer>
              </article>
              {turn&&<div key={item.key} className={s.leaf} data-forward={turn.forward} aria-hidden="true"
                onAnimationEnd={()=>setTurn(undefined)}><Frame/><Text item={turn.forward?turn.item:item}/></div>}
            </div>
          </div>
          <div className={s.bottom}>
            <button onClick={()=>go(section,page-1)} disabled={!page}><Glyph name="ChevronLeft"/>Previous</button>
            <div className={s.center}>
              <strong>{chapter.label}</strong>
              <div>{chapter.pages.map((p,i)=><button aria-label={"Principle "+(i+1)} title={p.title} aria-current={page===i?"step":undefined} key={p.num} onClick={()=>go(section,i)}/>)}</div>
            </div>
            <button className={s.primary} disabled={page===count-1} onClick={()=>go(section,page+1)}>Next<Glyph name="ChevronRight"/></button>
          </div>
          {offline&&<div className={s.status} role="status">{status==="failed"?"Couldn’t save your changes.":"Offline · Changes are stored on this device."} <button onClick={retry}>Retry sync</button></div>}
        </div>
      </main>
    </div>
    <Dialog.Root open={!!panel} onOpenChange={value=>{if(!value)close()}}>
      <Dialog.Portal container={host}>
        <Dialog.Overlay className={s.overlay}/>
        <Dialog.Content aria-describedby={undefined} className={s.drawer} onCloseAutoFocus={e=>{e.preventDefault();lastTrigger.current?.focus()}}>
          <header><Dialog.Title>{panel}</Dialog.Title><Dialog.Close aria-label="Close"><Glyph name="X"/></Dialog.Close></header>
          {panel==="Principle of the Day"&&<>
            <div className={s.label}><Glyph name={chapters[today.c].icon}/>{today.label} · {today.num}</div>
            <Text item={today}/>
            <button className={s.primary} onClick={()=>go(today.c,today.p)}>Open in Book<Glyph name="ArrowRight"/></button>
          </>}
          {panel==="Contents"&&chapters.map((ch,c)=><section key={ch.id}>
            <h3><Glyph name={ch.icon}/>{ch.label}</h3>
            {principles.filter(p=>p.c===c).map(p=><button key={p.key} className={s.row} aria-current={item===p?"page":undefined} onClick={()=>go(p.c,p.p)}>
              <b>{p.num}</b>{p.title.replace("\n"," ")}<Glyph name="ChevronRight"/></button>)}
          </section>)}
          {panel==="Bookmarks"&&<>
            {!bookmarks.length&&<p>Use the bookmark on a page to keep a principle here.</p>}
            {bookmarks.map(p=><div key={p.key} className={s.bookmark}>
              <button className={s.row} onClick={()=>go(p.c,p.p)}><span><small>{p.label} · {p.num}</small>{p.title.replace("\n"," ")}</span></button>
              <button aria-label={"Remove bookmark for "+p.title.replace("\n"," ")} onClick={()=>save(p.key,{bookmark:false})}><Glyph name="Trash2"/></button>
            </div>)}
          </>}
          {panel==="Notes"&&<>
            <h3>{item.title.replace("\n"," ")}</h3>
            <textarea aria-label="Personal notes" disabled={!account.id||status==="idle"} placeholder="How will you apply this principle?" value={draft??note} onChange={e=>{setSaved(false);setDraft(e.target.value)}}/>
            <button className={s.primary} disabled={!dirty} onClick={()=>{
              save(item.key,{note:draft||""});setDraft(undefined);setSaved(true);
            }}><Glyph name="Save"/>Save Notes</button>
            <div role="status" className={s.status}>{saved&&!offline&&(status==="saving"?"Saving…":"Notes saved")}</div>
            {!!notes.length&&<h3>Saved notes</h3>}
            {notes.map(p=><button key={p.key} className={s.row} onClick={()=>go(p.c,p.p)}>
              <span>{p.title.replace("\n"," ")}<small>{entries[p.key].note}</small></span>
            </button>)}
          </>}
          {(panel==="Bookmarks"||panel==="Notes")&&(!account.id?<button className={s.row} onClick={()=>router.push("/login")}>Log in to save personal notes and bookmarks.</button>:
            offline&&<button className={s.row} onClick={retry}>{status==="failed"?"Save failed":"Saved locally"} · Retry sync</button>)}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </div>;
}
