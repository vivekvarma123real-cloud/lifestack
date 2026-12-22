import { memo } from "react";
import s from "./tracker.module.css";
import { Icon } from "./Icon";

type Point = {label:string; date:string; value:number};

function Plot({points,selected,choose}:{points:Point[];selected?:number;choose?:(i:number)=>void}) {
  const n = points.length;
  return <div className={s.plot}>
    {[100,75,50,25,0].map(value=><div key={value} className={s.gridline} style={{bottom:value+"%"}}><span>{value}%</span></div>)}
    {choose && <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline points={points.map((p,i)=>[(i+.5)*100/n,100-p.value].join(",")).join(" ")}
        stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" fill="none"/>
    </svg>}
    {points.map(({label,date,value},i)=>{
      const content = <>
        {choose ? <i className={s.point} style={{bottom:value+"%"}}/> :
          <i className={s.column}><b style={{transform:"scaleY("+value/100+")"}}/></i>}
        <span className={s.axis}>{label}<small>{date}</small></span>
        <span className={s.tooltip} style={{bottom:value+"%"}}>{value}%</span>
      </>;
      const description = label+" "+date+", "+value+"% complete";
      return choose ? <button key={i} className={s.slot} aria-label={description} aria-pressed={selected===i} onClick={()=>choose(i)}>{content}</button> :
        <div key={i} tabIndex={0} className={s.slot} role="img" aria-label={description}>{content}</div>;
    })}
  </div>;
}

function Analytics({months,days,index,choose,month,range,percent,done,total}:{
  months:Point[];days:Point[];index:number;choose:(i:number)=>void;month:string;range:string;
  percent:number;done:number;total:number;
}) {
  return <section aria-label="Analytics" className={s.analytics}>
    <article><h2><Icon name="ChartNoAxesCombined"/>Monthly Overview <small>{month}</small></h2>
      <Plot points={months} selected={index} choose={choose}/>
    </article>
    <article><h2><Icon name="ChartColumn"/>Weekly Overview <small>{range}</small></h2>
      <Plot points={days}/>
    </article>
    <article className={s.ring}>
      <h2>Week {index+1}</h2>
      <div aria-live="polite">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs><linearGradient id="completion" x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="#aa8aff"/><stop offset="1" stopColor="#6a31ef"/>
          </linearGradient></defs>
          <circle cx="60" cy="60" r="51" stroke="var(--track)"/>
          <circle cx="60" cy="60" r="51" pathLength="100" strokeDasharray="100" stroke="url(#completion)"
            strokeLinecap="round" strokeDashoffset={100-percent} transform="rotate(-90 60 60)" opacity={percent?1:0}/>
        </svg>
        <strong>{percent}%</strong>Completed<small>{done} / {total} habits</small>
      </div>
    </article>
  </section>;
}

export default memo(Analytics);
