"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

import { LifeStackLogo } from "./LifeStackLogo";
import { Icon } from './habit-tracker/Icon';
import { ThemeButton, usePlannerTheme } from './exam-planner/ExamTheme';
import ui from './exam-planner/exam.module.css';
const DashboardPreview = dynamic(() => import('./DashboardPreview'));
import s from './landing.module.css';

const FeedbackPanel=dynamic(()=>import("./FeedbackPanel"));


const systems = [
  {id:"goal-planner", name:"Goal Planner", tab:"Goals", icon:"Target", text:"Break ambitious goals into achievable milestones and track your progress."},
  {id:"habit-tracker", name:"Habit Tracker", tab:"Habits", icon:"ListChecks", text:"Organize daily routines, build consistency and visualize your progress."},
  {id:"exam-planner", name:"Exam & Job Planner", tab:"Exams & jobs", icon:"GraduationCap", text:"Prepare for competitive exams, develop skills and organize your career journey."},
  {id:"introspection", name:"Daily Introspection", tab:"Journal", icon:"NotebookPen", text:"Reflect on your purpose, visualize your future and stay aligned with your values."},
  {id:"battle-manual", name:"Battle Manual", tab:"Manual", icon:"BookOpen", text:"Explore timeless wisdom, practical principles and mindset strategies."},
] as const;

const faq = [
  ["What is LifeStack?", "LifeStack is a personal workspace for planning goals, tracking habits, preparing for exams and jobs, and reflecting on your progress."],
  ["Is LifeStack currently free?", "Yes. All five systems are free during early access. You don’t need a credit card."],
  ["Who is LifeStack designed for?", "Students, professionals and anyone who wants to organize their routines and work toward longer-term goals."],
  ["Can I use all five systems?", "Yes. Confirm your free plan and choose any system from your workspace. Switch between them using the sidebar."],
  ["Is LifeStack available on mobile?", "Yes. Open LifeStack in your phone’s browser. Where supported, you can also add it to your home screen."],
  ["How is my data stored?", "LifeStack uses Supabase for authentication and cloud storage. Some data and preferences are also saved in your browser. Feedback you post here is public."]
];

function Arrow(){
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>;
}

function Screenshot({index,theme}:{index:number;theme:"light"|"dark"}){
  const system=systems[index];
  const src=`/showcase/${system.id}${theme==="dark"?"-dark":""}.webp`;
  return <a className={s.frame} href={src} target="_blank" rel="noopener"
    aria-label={"Open full-size "+system.name+" screenshot in a new tab"}>
    <span><i aria-hidden="true"/>{system.name}
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>
    </span>
    <img src={src} width="1440" height="960"
      alt={system.name+" with example data"} fetchPriority="high"/>
  </a>;
}

function Showcase({theme,selected,select}:{theme:"light"|"dark";selected:number;select:(index:number)=>void}){
  return <div className={s.showcase} id="showcase">
    <div role="group" aria-label="Product screenshots" className={s.tabs}>
      {systems.map(({id,name,tab,icon},i)=><button key={id} aria-label={name} title={name} aria-pressed={selected===i} onClick={()=>select(i)}>
        <Icon name={icon}/>{tab}
      </button>)}
    </div>
    <Screenshot index={selected} theme={theme}/>
  </div>;
}

function Demo(){
  const dialog=useRef<HTMLDialogElement>(null);
  const [view,setView]=useState(1);
  const [started,start]=useState(false);
  return <>
    <button className={s.demoButton} onClick={()=>{start(true);dialog.current?.showModal()}}>Try the interactive demo <Arrow/></button>
    <dialog className={s.demo} ref={dialog} aria-label="Interactive demo">
      <button aria-label="Close demo" onClick={()=>dialog.current?.close()}><Icon name="X"/></button>
      <h3>Interactive demo</h3><p>Check off a task to update Alex’s progress. Changes stay on this page.</p>
      {started && <DashboardPreview view={view} setView={setView}/>}
    </dialog>
  </>;
}

function LandingNav({open,close}: {open:boolean; close:()=>void}) {
  const nav = useRef<HTMLElement>(null);
  const [current,setCurrent] = useState("home");

  useEffect(() => {
    const bar = nav.current;
    if (!bar) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("#pricing,#systems,#feedback"));
    function update() {
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const active = sections.reduce((id,section) =>
        section && section.getBoundingClientRect().top <= 130 ? section.id : id,"home");
      setCurrent(atEnd ? "feedback" : active);
    }
    update();
    window.addEventListener("scroll",update,{passive:true});
    window.addEventListener("resize",update);
    return () => {
      window.removeEventListener("scroll",update);
      window.removeEventListener("resize",update);
    };
  },[]);

  useEffect(() => {
    const bar = nav.current;
    const link = bar?.querySelector<HTMLAnchorElement>("[aria-current]");
    const marker = bar?.querySelector<HTMLElement>("i");
    if (!bar || !link || !marker) return;
    function position() {
      if (!marker || !link) return;
      marker.style.width = link.offsetWidth+"px";
      marker.style.transform = "translateX("+link.offsetLeft+"px)";
    }
    const observer = new ResizeObserver(position);
    observer.observe(bar);
    position();
    return () => observer.disconnect();
  },[current]);

  return <nav ref={nav} aria-label="Page sections" className={open ? s.open : undefined} onClick={close}>
    {["Home","Pricing","Systems","Feedback"].map(label => {
      const id = label.toLowerCase();
      return <a key={id} href={"#"+id} aria-current={current===id ? "location" : undefined}>{label}</a>;
    })}
    <i aria-hidden="true" className={s.indicator}/>
  </nav>;
}

export default function LandingPage() {
  const {theme,toggleTheme}=usePlannerTheme();
  const router = useRouter();
  const [access,setAccess] = useState<"checking"|"guest"|"pending"|"active">("checking");
  const isLoggedIn = access === "active" || access === "pending";
  const activated = access === "active";
  const [showFeedback,setShowFeedback]=useState(false);
  useEffect(()=>{
    const section=document.getElementById("feedback");
    if(!section)return;
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setShowFeedback(true);observer.disconnect()}
    },{rootMargin:"480px"});
    observer.observe(section);
    return ()=>observer.disconnect();
  },[]);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [deviceType, setDeviceType] = useState<"ios" | "android" | "desktop">("desktop");
  const [isDevMode, setIsDevMode] = useState(false);
  const [isStandaloneSplash, setIsStandaloneSplash] = useState(false);
  const [splashFade, setSplashFade] = useState(false);
  const [selected,select] = useState(0);

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) {
      setDeviceType("ios");
    } else if (/android/.test(ua)) {
      setDeviceType("android");
    } else {
      setDeviceType("desktop");
    }
  }, []);

  useEffect(() => {
    // Detect standalone / app display mode
    if (typeof window !== "undefined") {
      const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
                           (window as any).Capacitor !== undefined ||
                           (navigator as any).standalone === true;

      if (isStandalone) {
        setIsStandaloneSplash(true);
        let timer=setTimeout(() => {
          setSplashFade(true);
          timer=setTimeout(() => {
            setIsStandaloneSplash(false);
            supabase.auth.getSession().then(({ data: { session } }) => {
              router.push(session ? "/choose" : "/login");
            });
          }, 600); // Wait for opacity transition to finish
        }, 1800); // Premium loading duration for smooth splash pulse
        return ()=>clearTimeout(timer);
      }
    }
  }, []);

  useEffect(() => {
    // Dev mode check for PWA buttons
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const pwaBetaParam = params.get("pwa") === "true" || params.get("dev") === "true";
      const pwaBetaLocal = localStorage.getItem("lifestack_pwa_beta") === "true";
      const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

      if (pwaBetaParam) {
        localStorage.setItem("lifestack_pwa_beta", "true");
        setIsDevMode(true);
      } else if (pwaBetaLocal || isLocal) {
        setIsDevMode(true);
      }
    }
  }, []);


  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    const installed=()=>{
      setDeferredPrompt(null);
      setShowInstallBtn(false);
      console.log("LifeStack PWA successfully installed!");
    };
    window.addEventListener("appinstalled",installed);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled",installed);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`PWA install prompt outcome: ${outcome}`);
      setDeferredPrompt(null);
      setShowInstallBtn(false);
    } else {
      setIsInstallModalOpen(true);
    }
  };

  useEffect(() => {
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
      // Accounts created before free checkout have no flag and already have access.
      setAccess(!session ? "guest" : session.user.user_metadata?.early_access_pro === false ? "pending" : "active");
    });
    return ()=>subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => { await supabase.auth.signOut(); };
  const goTo = () => router.push(activated ? "/choose" : "/login?checkout=pro");

  const [menuOpen, setMenuOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (isInstallModalOpen) dialog.current?.showModal();
  }, [isInstallModalOpen]);

  const brand = <a className={s.brand} href="#home"><LifeStackLogo compactOnMobile/></a>;


  const cta=<button className={s.primary} disabled={access==="checking"} onClick={goTo}>
    {activated?"Open app":access==="guest"?"Buy for ₹0":access==="pending"?"Finish setup":"Continue"} <Arrow/>
  </button>;
  return <main className={s.page+" "+ui.theme} id="home" data-scheme={theme}>
    <header className={s.header} onKeyDown={e=>{if(e.key==="Escape")setMenuOpen(false)}}>
      <div className={s.wrap}>
        {brand}
        <LandingNav open={menuOpen} close={()=>setMenuOpen(false)}/>
        <div className={s.actions}>
          <ThemeButton toggle={toggleTheme}/>
          <button disabled={access==="checking"} onClick={isLoggedIn?handleSignOut:()=>router.push("/login?mode=login")}>{isLoggedIn?"Sign out":"Log in"}</button>
          <button className={s.primary} disabled={access==="checking"} onClick={goTo}>{activated?"Open app":"Get started"}</button>
          <button className={s.menu} aria-expanded={menuOpen} aria-label="Navigation" onClick={()=>setMenuOpen(!menuOpen)}><Icon name={menuOpen?"X":"Menu"}/></button>
        </div>
      </div>
    </header>
    {isStandaloneSplash && <div className={s.splash} style={{opacity:splashFade ? 0 : 1}}><LifeStackLogo variant="full"/></div>}
    <div className={s.intro}>
      <section className={s.wrap+" "+s.hero}>
        <div className={s.copy}>
          <div className={s.badge}><span/>Your personal productivity workspace</div>
          <h1>Plan. Track. Build.<br/><span>All in one place.</span></h1>
          <p>A focused workspace to manage your goals, build better habits, prepare for your future and track your personal growth.</p>
          <article id="pricing" className={s.plan} aria-label="Early access pricing">
            <div><h3>LifeStack Pro</h3><small>All five systems included</small></div>
            {activated ? <span className={s.badge}>Active</span> : <div className={s.price}><del>₹599</del> <strong>₹0</strong> / month</div>}
            <div className={s.actions}>{cta}<a className={s.secondary} href="#systems">Explore LifeStack</a></div>
            {!activated && <small>Free during early access · No credit card required</small>}
          </article>
        </div>
        <Showcase theme={theme} selected={selected} select={select}/>
      </section>
    </div>
    <section className={s.section} id="systems">
      <h2>Five systems. One workspace.</h2>
      <p>Everything you need to organize your life and work towards meaningful goals.</p>
      <div className={s.cards}>
        {[4,3,0,1,2].map(i=>{
          const {id,icon,name,text}=systems[i];
          return <a key={id} href="#showcase" onClick={()=>select(i)}><Icon name={icon}/><h3>{name}</h3><p>{text}</p></a>
        })}
      </div>
      <Demo/>
    </section>
    <section className={s.section+" "+s.faq}>
      <h2>Frequently asked questions</h2>
      {faq.map(([q,a])=><details key={q}><summary>{q}<Icon name="ChevronDown"/></summary><p>{a}</p></details>)}
    </section>
    <section className={s.section} id="feedback">
      <h2>Share your feedback</h2>
      <div className={s.feedbackSpace}>{showFeedback && <FeedbackPanel/>}</div>
    </section>
    <section className={s.tinted}><div className={s.section}>
      <h2>Make progress your everyday habit.</h2>
      <p>Bring your goals, habits and future plans together in one workspace.</p>{cta}
    </div></section>
    <footer className={s.wrap}>
      <div><a className={s.brand} href="#home"><LifeStackLogo variant="full"/></a><p>A personal workspace for goals, habits and growth.</p>
        <p>Founded by <strong>Vivek Verma</strong></p>
        <a className={s.instagram} href="https://www.instagram.com/lifestack_4/" target="_blank" rel="noopener noreferrer" aria-label="LifeStack on Instagram, @lifestack_4 (opens in a new tab)">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="2" width="20" height="20" rx="6"/>
            <circle cx="12" cy="12" r="4.5"/>
            <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>
          </svg>
          @lifestack_4
        </a>
        {(showInstallBtn||isDevMode)&&<button onClick={handleInstallClick}>Install LifeStack</button>}
      </div>
      <div>{["Pricing","Systems","Feedback"].map(name=><a key={name} href={"#"+name.toLowerCase()}>{name}</a>)}</div>
      <div>
        <details><summary>Contact</summary><p>Use the <a href="#feedback">public feedback form</a> to reach LifeStack. Please leave out personal information.</p></details>
        <details><summary>Privacy Policy</summary><p>{faq[5][1]} Your feedback name, rating, feature and message can appear on this page.</p></details>
        <details><summary>Terms of Service</summary><p>LifeStack is currently free during early access. Keep your login details private and only post feedback you are comfortable sharing publicly.</p></details>
      </div>
    </footer>
    <dialog ref={dialog} onClose={() => setIsInstallModalOpen(false)}>
      <h3>Install LifeStack</h3>
      <p>{deviceType === "ios" ? "In Safari, tap Share, then Add to Home Screen and Add." :
        deviceType === "android" ? "In Chrome’s menu, select Install app or Add to Home screen." :
        "Select the install icon in the address bar or look for Install LifeStack in your browser menu."}</p>
      <button className={s.primary} onClick={() => dialog.current?.close()}>Got it</button>
    </dialog>
  </main>;
}
