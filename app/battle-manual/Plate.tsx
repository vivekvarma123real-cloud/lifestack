import {memo,useId} from "react";
import {Glyph} from "./Glyph";
import {chapters} from "./chapters";

function Gear({x,y,r}:{x:number;y:number;r:number}){
  return <g transform={`translate(${x} ${y}) scale(${r/40})`} fill="none" stroke="currentColor">
    <circle r="32" strokeWidth="9" strokeDasharray="9 4"/>
    <circle r="26" strokeWidth="2"/><circle r="15" strokeWidth="3"/>
    <circle r="10"/>
    {Array.from({length:8},(_,i)=><path key={i} transform={"rotate("+i*45+")"} d="M0 16V26" strokeWidth="4"/>)}
  </g>;
}

function Sprig(){
  return <g fill="currentColor">
    <path d="M109 253Q42 209 55 133" fill="none" stroke="currentColor" strokeWidth="1.7"/>
    {[0,1,2,3,4,5].map(i=><g key={i} transform={`translate(${54+i*i*1.48} ${145+i*19}) rotate(${i*-8})`}>
      <path d="M0 0Q-14-9 -10-23Q0-15 0 0M0 5Q1-11 14-16Q14-4 0 5"/>
    </g>)}
  </g>;
}

export const Plate=memo(function Plate({chapter}:{chapter:number}){
  const prefix=useId().replace(/:/g,"");
  const id=(s:string)=>prefix+s;
  const url=(s:string)=>"url(#"+id(s)+")";
  const landscape=chapter===0||chapter===3;
  return <svg aria-hidden="true" viewBox="0 0 460 300" fill="none">
    <defs>
      <radialGradient id={id("sky")}>
        <stop stopColor="#ffce72" stopOpacity=".75"/><stop offset=".45" stopColor="#ffc997" stopOpacity=".36"/>
        <stop offset="1" stopColor="#ceabfa" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={id("ridge")} x2="0" y2="1">
        <stop stopColor="#ae8dd9"/><stop offset="1" stopColor="#64409a"/>
      </linearGradient>
      <linearGradient id={id("fog")} x2="0" y2="1">
        <stop stopColor="white"/><stop offset=".72" stopColor="white"/><stop offset="1"/>
      </linearGradient>
      <linearGradient id={id("haze")}>
        <stop/><stop offset=".16" stopColor="white"/><stop offset=".84" stopColor="white"/><stop offset="1"/>
      </linearGradient>
      <linearGradient id={id("gem")} x1="0" y1="0" x2=".7" y2="1">
        <stop stopColor="#bd9bff"/><stop offset=".5" stopColor="#8850ee"/><stop offset="1" stopColor="#552099"/>
      </linearGradient>
      <mask id={id("fade")}><rect width="460" height="300" fill={url("fog")}/></mask>
      <mask id={id("edges")}><rect width="460" height="300" fill={url("haze")}/></mask>
      <g id={id("tree")} fill="#47286f"><path d="M0 0L-3 10H-1L-6 17H-3L-8 24H-1V28H1V24H8L3 17H6L1 10H3Z"/></g>
      <g id={id("star")}><path d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9" fill="#dfa84b"/></g>
    </defs>
    <circle cx="230" cy="155" r="150" fill={url("sky")}/>
    <g stroke="var(--gold)" strokeWidth=".9">
      <circle cx="230" cy="146" r="126"/><circle cx="230" cy="146" r="119" strokeDasharray="1 5"/>
      {Array.from({length:48},(_,i)=><path key={i} transform={"rotate("+i*7.5+" 230 146)"} d={i%3?"M230 31V40":"M230 27V49"}/>)}
      <circle cx="230" cy="146" r="94" opacity=".64"/>
    </g>
    {[[230,20],[124,78],[336,78],[64,115],[396,115],[157,30],[303,30]].map(([x,y])=><use key={x} href={"#"+id("star")} x={x} y={y}/>)}
    {landscape?<g mask={url("fade")}>
      <g mask={url("edges")}>
        <circle cx="230" cy="171" r="45" fill="#ffe398"/><circle cx="230" cy="171" r="38" fill="#fff2c4"/>
        <path fill="#cca9e7" d="M0 200L92 165L114 166L153 140L172 159L186 155L220 180L247 168L266 172L305 134L346 167L370 157L460 208V300H0Z"/>
        <path fill="#ac87cd" d="M0 154L62 144L148 202L211 178L241 198L287 160L320 178L410 132L460 173V300H0Z"/>
        <path fill={url("ridge")} d="M0 173L44 188L113 125L122 143L131 147L168 181L231 217L287 182L341 137L378 164L390 158L460 192V300H0Z"/>
        <path fill="#d2bcf3" d="M113 125L101 162L111 154L96 190L135 164L131 183L171 190L131 147L122 143ZM341 137L327 175L336 168L317 207L369 170Z"/>
        <path fill="#fff1e4" d="M113 125L98 150L112 141L123 158L122 143ZM341 137L321 157L338 150L347 161L346 150L359 151Z"/>
        <path fill="#7250ac" d="M0 150L83 182L122 178L152 201L226 222L285 210L372 179L404 187L460 147V300H0Z"/>
        <path fill="#51367e" d="M0 201Q60 180 147 218T321 218T460 196V300H0Z"/>
        {Array.from({length:54},(_,i)=>{
          const x=i*8.7;
          const k=.25+Math.abs(x-230)/270+(i*7%11)/24;
          return <use key={i} href={"#"+id("tree")} transform={`translate(${x} ${245-Math.abs(x-230)*.21-24*k}) scale(${k})`}/>;
        })}
        {chapter===3?<path d="M242 206C140 225 345 218 243 245S171 276 250 304H126C68 270 145 259 220 241S161 227 242 206" fill="#ffdc9c"/>:
        <path d="M210 210L259 210L221 216L284 218L196 225L242 228L141 233L281 233L193 240L317 242L173 251L300 259L141 265L325 274L194 287" fill="#e8ceff" opacity=".75"/>}
      </g>
      <path d="M139 103q9-1 13 5 3-9 13-10m-7-13q6 0 9 4 2-6 8-7m121 26q7 0 10 5 2-7 11-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </g>:<>
      <Sprig/><g transform="translate(460) scale(-1 1)"><Sprig/></g>
      <g stroke="currentColor" strokeWidth=".9" opacity=".66">
        {[0,30,60,90,120,150].map(angle=><ellipse key={angle} cx="230" cy="146" rx={chapter===1?76:48} ry="108" transform={"rotate("+angle+" 230 146)"}/>)}
      </g>
      {chapter===1?<><Gear x={141} y={208} r={39}/><Gear x={329} y={171} r={29}/><Gear x={285} y={235} r={22}/></>:
        <g fill="currentColor" stroke="currentColor"><path d="M230 219Q180 228 150 192M230 219Q280 228 310 192" fill="none" strokeWidth="2"/>
          <path d="M230 219Q190 221 178 193Q214 193 230 219M230 219Q270 221 282 193Q246 193 230 219"/>
          <circle cx="230" cy="235" r="5"/>
        </g>}
    </>}
    {chapter===0?<g>
      <path d="M239 32L197 96H223L210 145L264 76H235L249 32Z" fill={url("gem")} stroke="#fff4c9" strokeWidth="1.7"/>
      <path d="M239 32L197 96L230 85L210 145L249 32" fill="#dabaff" opacity=".5"/>
      <path d="M230 167C202 133 177 188 212 181Q221 180 230 167C258 133 283 188 248 181Q239 180 230 167" stroke="#7644b4" strokeWidth="5" strokeLinecap="round"/>
    </g>:<g transform={chapter===3?"translate(230 104)":"translate(230 144)"}>
      <circle r="64" fill={url("gem")} stroke="#f0d6a8" strokeWidth="3"/>
      <circle r="57" stroke="#f9db94" strokeDasharray="2 3"/>
      <g color="#fff0d3" transform="translate(-39 -39) scale(3.25)">
        <svg width="24" height="24" viewBox="0 0 24 24"><Glyph name={chapters[chapter].icon}/></svg>
      </g>
    </g>}
  </svg>;
});
