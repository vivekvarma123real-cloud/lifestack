"use client";

import {createContext,useState,useEffect} from "react";
import {flushSync} from "react-dom";
import {Icon} from "../habit-tracker/Icon";
import ui from "./exam.module.css";

export const Scheme=createContext<"light"|"dark">("light");

export function usePlannerTheme(){
  const [theme,setTheme]=useState<"light"|"dark">("light");
  useEffect(()=>{
    try{
      if((localStorage.getItem("ht-theme")||localStorage.getItem("lifestack-theme"))==="dark")setTheme("dark");
    }catch{}
  },[]);
  function toggleTheme(){
    const next=theme==="light"?"dark":"light";
    const apply=()=>{
      setTheme(next);
      try{localStorage.setItem("ht-theme",next)}catch{}
    };
    if(document.startViewTransition&&!document.documentElement.dataset.lowPower&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
      document.startViewTransition(()=>flushSync(apply));
    }else apply();
  }
  return {theme,toggleTheme};
}

export function ThemeButton({toggle}:{toggle:()=>void}){
  return <button type="button" aria-label="Toggle theme" title="Toggle theme" className={ui.switcher} onClick={toggle}>
    <Icon name="Sun"/><Icon name="Moon"/>
  </button>;
}
