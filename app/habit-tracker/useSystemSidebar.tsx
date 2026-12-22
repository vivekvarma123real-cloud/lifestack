"use client";

import {ModuleLink} from "../../components/ModuleLink";
import {useEffect,useState,useSyncExternalStore} from "react";
import * as Drawer from "@radix-ui/react-dialog";
import { LifeStackLogo } from "../LifeStackLogo";
import { Icon } from "./Icon";
import s from "./tracker.module.css";

// The sidebar remounts with each route. Share its width within the current tab.
let compact=false;
const listeners=new Set<()=>void>();
function subscribe(listener:()=>void){
  listeners.add(listener);
  return ()=>{listeners.delete(listener)};
}
function toggleSidebar(){
  compact=!compact;
  listeners.forEach(listener=>listener());
}
const getCompact=()=>compact;
const serverCompact=()=>false;

export function useSystemSidebar(active:string, extra?:React.ReactNode, keepCompact=false) {
  const collapsed=useSyncExternalStore(subscribe,getCompact,serverCompact);
  const [drawerHost,setDrawerHost]=useState<HTMLDivElement|null>(null);
  const [drawer,setDrawer]=useState(false);
  useEffect(()=>{
    const desktop=window.matchMedia("(min-width:1101px)");
    const closeDrawer=()=>{if(desktop.matches)setDrawer(false)};
    desktop.addEventListener("change",closeDrawer);
    return ()=>{
      desktop.removeEventListener("change",closeDrawer);
    };
  },[]);
  const nav=<>
    <nav aria-label="LifeStack">
      {([
        ["/choose","House","Home"],["/battle-manual","BookOpen","Battle Manual"],
        ["/introspection","NotebookPen","Daily Introspection"],["/goal-planner","Target","Goal Planner"],
        ["/habit-tracker","ListChecks","Habit Tracker"],["/exam-planner","GraduationCap","Exam & Job Planner"]
      ] as const).map(([href,icon,name])=><ModuleLink onVisit={()=>setDrawer(false)} key={href} href={href} title={name} aria-label={name}
        aria-current={href===active?"page":undefined}><Icon name={icon}/><span>{name}</span></ModuleLink>)}
    </nav>
  </>;
  const rail=<>
    <div ref={setDrawerHost} className={s.drawerHost}/>
    <aside className={s.rail}>
      <header className={s.railHeader}>
        <div className={s.brand}><LifeStackLogo variant={collapsed?"icon":"wordmark"}/></div>
        <button className={s.collapse} aria-expanded={!collapsed}
          aria-label={collapsed?"Expand Sidebar":"Collapse Sidebar"}
          title={collapsed?"Expand sidebar":"Collapse sidebar"} onClick={toggleSidebar}>
          <Icon name={collapsed?"PanelLeftOpen":"PanelLeftClose"}/>
        </button>
      </header>
      <div className={s.railScroll}>{nav}{(!collapsed||keepCompact)&&extra}</div>
    </aside>
  </>;
  const mobile=(
        <Drawer.Root open={drawer} onOpenChange={setDrawer}>
          <Drawer.Trigger className={s.mobile} aria-label="Open navigation"><Icon name="Menu"/></Drawer.Trigger>
          <Drawer.Portal container={drawerHost}>
            <Drawer.Overlay className={s.scrim}/>
            <Drawer.Content className={s.drawer} aria-describedby={undefined}>
              <Drawer.Title className={s.visuallyHidden}>Navigation</Drawer.Title>
              <Drawer.Close className={s.close} aria-label="Close navigation"><Icon name="X"/></Drawer.Close>
              <div className={s.brand}><LifeStackLogo/></div>
              {nav}
              {extra}
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
  );
  return {rail,mobile,collapsed,setDrawer};
}
