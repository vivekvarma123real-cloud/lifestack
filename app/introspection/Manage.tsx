import {useState} from "react";
import {Select} from "../../components/Dropdown";
import {Block,createBlock,dayKey,Days,kinds,Kind,symbols,templates} from "./model";
import {Mark} from "./Mark";
import type {Reflections} from "./useReflections";
import {Save} from "./Notebook";
import s from "./mirror.module.css";

function Switch({label,on,toggle}:{label:string;on:boolean;toggle:()=>void}){
  return <button role="switch" className={s.switch} aria-label={label} aria-checked={on} onClick={toggle}/>;
}
export function Settings({data,theme}:{data:Reflections;theme:"light"|"dark"}){
  const {blocks,prefs,prefer,change,ready}=data;
  const [type,setType]=useState<Kind>("custom");
  const [opened,open]=useState("");
  function patch(id:string,value:Partial<Block>){
    change(blocks.map(b=>b.id===id?{...b,...value}:b));
  }
  function move(index:number,by:number){
    const next=[...blocks];
    next.splice(index+by,0,...next.splice(index,1));
    change(next);
  }
  return <div className={s.manage}>
    <section className={s.glass}>
      <h2>Reading preferences</h2>
      <p>Read Daily opens first. Choose where to start.</p>
      <div className={s.option}>Start reading
        <Select scheme={theme} label="Start reading" value={prefs.start} options={["First module","Last viewed"]} onValueChange={start=>prefer({start})}/>
      </div>
      <div className={s.option}>Font size
        <Select scheme={theme} label="Font size" value={prefs.font} options={["Compact","Comfortable","Large"]} onValueChange={font=>prefer({font})}/>
      </div>
      {([["greeting","Personalized greeting"],["empty","Show empty modules"],["progress","Reading progress"]] as const).map(([k,label])=>
        <div key={k} className={s.option}>{label}<Switch label={label} on={prefs[k]} toggle={()=>prefer({[k]:!prefs[k]})}/></div>)}
      <small>{data.sync==="saving"?"Syncing…":data.sync==="failed"||data.failed?"Sync paused.":"Preferences and reading history sync across devices."}</small>
    </section>
    <section className={s.glass}>
      <h2>Reflection modules</h2>
      <p>Choose what appears in Read Daily. Hidden reflections stay in your notebook.</p>
      <fieldset disabled={!ready}>
      {blocks.map((b,i)=>{
        const title=b.title||"Untitled";
        return <div key={b.id} className={s.setting}>
          <div className={s.line}><Mark name={b.icon}/><strong>{title}</strong>
            <button className={s.square} aria-label={"Move "+title+" up"} disabled={!i} onClick={()=>move(i,-1)}><Mark name="ArrowUp"/></button>
            <button className={s.square} aria-label={"Move "+title+" down"} disabled={i===blocks.length-1} onClick={()=>move(i,1)}><Mark name="ArrowDown"/></button>
            <button className={s.square} aria-label={"Edit "+title} aria-expanded={opened===b.id} onClick={()=>open(opened===b.id?"":b.id)}><Mark name="Pencil"/></button>
            <Switch label={"Enable "+title} on={b.enabled} toggle={()=>patch(b.id,{enabled:!b.enabled})}/>
          </div>
          {opened===b.id&&<div className={s.fields}>
            <label>Title<input value={b.title} onChange={e=>patch(b.id,{title:e.target.value})}/></label>
            <label>Description<input value={b.description} onChange={e=>patch(b.id,{description:e.target.value})}/></label>
            <div className={s.icons}>{symbols.map(icon=><button key={icon} aria-label={icon} title={icon} aria-pressed={b.icon===icon} className={s.square} onClick={()=>patch(b.id,{icon})}><Mark name={icon}/></button>)}</div>
            {b.custom&&<button className={s.error} onClick={()=>{if(confirm("Delete "+title+" and its reflection?"))change(blocks.filter(other=>other!==b))}}>Delete module</button>}
          </div>}
        </div>;
      })}
      <div className={s.option}>
        <Select label="Module template" scheme={theme} value={type} options={kinds.map(value=>({value,label:value==="custom"?"Custom":templates[value][0]}))} onValueChange={v=>setType(v as Kind)}/>
        <button className={s.secondary} onClick={()=>{
          const fresh=createBlock(type,crypto.randomUUID(),true);
          change([...blocks,fresh]);open(fresh.id);
        }}><Mark name="Plus"/>Add module</button>
      </div>
      </fieldset>
      <Save data={data}/>
    </section>
  </div>;
}

export function History({days,today}:{days:Days;today:Date}){
  const [offset,shift]=useState(0);
  const month=new Date(today.getFullYear(),today.getMonth()+offset,1);
  const count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const dates=Array.from({length:count},(_,i)=>dayKey(new Date(month.getFullYear(),month.getMonth(),i+1)));
  const active=dates.filter(key=>days[key]).length;
  let previous=-Infinity,run=0,longest=0;
  for(const key of Object.keys(days).sort()){
    const day=Date.parse(key)/86400000;
    run=day===previous+1?run+1:1;
    longest=Math.max(longest,run);previous=day;
  }
  const streak=Date.parse(dayKey(today))/86400000-previous<=1?run:0;
  const title=month.toLocaleDateString("en",{month:"long",year:"numeric"});
  return <section className={s.glass+" "+s.history}>
    <h2>Reading History</h2>
    <div className={s.numbers}>
      <div>Sessions<strong>{Object.values(days).reduce((a,b)=>a+b,0)}</strong></div>
      <div>Current streak<strong>{streak}d</strong></div>
      <div>Longest streak<strong>{longest}d</strong></div>
      <div>Consistency<strong>{Math.round(100*active/(offset===0?today.getDate():count))}%</strong></div>
    </div>
    <div className={s.month}>
      <button className={s.square} aria-label="Previous month" onClick={()=>shift(offset-1)}><Mark name="ChevronLeft"/></button>
      <h3 aria-live="polite">{title}</h3>
      <button className={s.square} disabled={!offset} aria-label="Next month" onClick={()=>shift(offset+1)}><Mark name="ChevronRight"/></button>
    </div>
    <div className={s.calendar}>
      {"Mon Tue Wed Thu Fri Sat Sun".split(" ").map(d=><small key={d}>{d}</small>)}
      {dates.map((key,i)=>{
        const n=days[key]||0;
        const label=key+" · "+n+" completed session"+(n===1?"":"s");
        return <time key={key} dateTime={key} aria-label={label} title={label} data-level={Math.min(n,3)} aria-current={key===dayKey(today)?"date":undefined} style={{gridColumnStart:i?undefined:(month.getDay()+6)%7+1}}>{i+1}</time>
      })}
    </div>
    <p>{active} reading {active===1?"day":"days"} in {title}. Each day counts once toward a streak.</p>
  </section>;
}
