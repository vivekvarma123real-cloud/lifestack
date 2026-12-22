"use client";

import {ModuleLink} from "./ModuleLink";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as R from "@radix-ui/react-select";
import * as P from "@radix-ui/react-popover";
import s from "./Dropdown.module.css";

type Scheme = "dark" | "light";
type Option = string | number | { value:string; label:string };

function Chevron() {
  return <svg className={s.chevron} viewBox="0 0 20 20" aria-hidden="true" width="16" height="16">
    <path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

type SelectProps = {
  label:string;
  options:readonly Option[];
  value?:string | number;
  defaultValue?:string;
  onValueChange?:(value:string)=>void;
  name?:string;
  required?:boolean;
  compact?:boolean;
  scheme?:Scheme;
  className?:string;
  icon?:ReactNode;
};

export function Select({label,options,value,defaultValue,onValueChange,name,required,compact,scheme,className="",icon}:SelectProps) {
  const items=options.map(option=>typeof option==="object" ? option : {value:String(option),label:String(option)});
  const initial=defaultValue ?? items[0]?.value;
  const [local,setLocal]=useState<string>();
  const selected=value!==undefined ? String(value) : items.some(item=>item.value===local) ? local : initial;
  const trigger=useRef<HTMLButtonElement>(null);
  const [container,setContainer]=useState<HTMLDialogElement|null>(null);

  useEffect(()=>{
    // A native dialog is above document.body in the top layer.
    setContainer(trigger.current?.closest("dialog") ?? null);
    const form=trigger.current?.form;
    const reset=()=>setLocal(undefined);
    form?.addEventListener("reset",reset);
    return ()=>form?.removeEventListener("reset",reset);
  },[]);

  // Radix reserves the empty string for its placeholder. Encode item values
  // internally and submit the original value, including "no specific track".
  return <>
    {name && selected!==undefined && <input type="hidden" name={name} value={selected}/>}
    <R.Root value={selected===undefined ? "" : ":"+selected} required={required} disabled={!items.length}
      onValueChange={key=>{
        const next=key.slice(1);
        if(value===undefined)setLocal(next);
        onValueChange?.(next);
      }}>
      <R.Trigger ref={trigger} aria-label={label} className={s.trigger+" "+className} data-compact={compact} data-scheme={scheme}>
        {icon}<span className={s.text}><R.Value placeholder="No options"/></span><Chevron/>
      </R.Trigger>
      <R.Portal container={container}>
        <R.Content position="popper" sideOffset={6} collisionPadding={10} data-scheme={scheme}
          className={s.panel} aria-label={label}>
          <R.Viewport className={s.list}>
            {items.map(item=><R.Item key={item.value} value={":"+item.value} textValue={item.label} className={s.item}>
              <R.ItemText>{item.label}</R.ItemText>
              <R.ItemIndicator className={s.check}>
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </R.ItemIndicator>
            </R.Item>)}
          </R.Viewport>
        </R.Content>
      </R.Portal>
    </R.Root>
  </>;
}

type Action = {label:string;href:string} | {label:string;onSelect:()=>void};
export function Dropdown({label,title,trigger,actions,scheme,className=""}:{
  label:string;title:string;trigger:ReactNode;actions:Action[];scheme?:Scheme;className?:string;
}) {
  const [open,setOpen]=useState(false);
  return <P.Root open={open} onOpenChange={setOpen}>
    <P.Trigger className={s.trigger+" "+className} aria-label={label} data-scheme={scheme}>
      {trigger}<Chevron/>
    </P.Trigger>
    <P.Portal>
      <P.Content className={s.panel+" "+s.actions} align="end" sideOffset={8} collisionPadding={10}
        data-scheme={scheme} aria-label={label} onKeyDown={event=>{
          const items=Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a,button"));
          const index=items.indexOf(document.activeElement as HTMLElement);
          const next:Record<string,number>={ArrowDown:(index+1)%items.length,ArrowUp:(index+items.length-1)%items.length,Home:0,End:items.length-1};
          if(Object.hasOwn(next,event.key)){event.preventDefault();items[next[event.key]].focus()}
        }}>
        <strong>{title}</strong>
        {actions.map(action=>"href" in action ?
          action.href==="/choose"
            ? <ModuleLink className={s.item} key={action.label} href={action.href} onVisit={()=>setOpen(false)}>{action.label}</ModuleLink>
            : <Link className={s.item} key={action.label} href={action.href}>{action.label}</Link> :
          <button className={s.item} key={action.label} onClick={()=>{setOpen(false);action.onSelect()}}>{action.label}</button>
        )}
      </P.Content>
    </P.Portal>
  </P.Root>;
}
