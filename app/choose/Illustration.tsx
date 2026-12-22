import {memo} from "react";

type Scene="battle-manual"|"introspection"|"goal-planner"|"habit-tracker"|"exam-planner";

function Peak({x,y,size=1,flag=false}:{x:number;y:number;size?:number;flag?:boolean}){
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-116 103-53 53-40 47-29 31 0 0 24 24 35 45 45 48 113 103Z" fill="#ad91fb"/>
    <path d="M-116 103-40 47-29 31 0 0-21 47-14 49-42 88Z" fill="#d5c6ff"/>
    <path d="M0 0 24 24 35 45 45 48 113 103 42 85 16 44 11 58-4 32Z" fill="#8356de"/>
    <path d="M-40 47-29 31 0 0 24 24 35 45 18 32 14 35 0 15-16 36-18 29Z" fill="#faf5ff"/>
    <path d="M0 0-2 17 14 35 18 32 35 45 24 24Z" fill="#d8c8ff"/>
    {flag&&<g>
      <path d="M0 0V-33" stroke="#5d32b9" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M1-32C14-40 25-22 41-30L34-21 41-16C24-7 15-26 1-17Z" fill="#7933ed"/>
      <path d="M1-32Q12-37 21-30L20-16Q10-23 1-17Z" fill="#9b64ff"/>
    </g>}
  </g>;
}

function Stillness(){
  return <>
    <path d="M0 114 63 57 72 65 83 60 145 106 217 48 230 63 246 55 296 107V132H0Z" fill="#b69aee" opacity=".58"/>
    <path d="m0 119 36-15 45-18 15 4 20-16 51 40 29-13 42-28 42 13v41H0Z" fill="#9c79e5" opacity=".68"/>
    <path d="M45 128Q150 83 257 122Z" fill="#7551c3"/>
    <g transform="translate(158 0)" fill="#502996">
      <circle cy="41" r="6"/><ellipse cy="54" rx="10" ry="12"/>
      <path d="M-5 61Q-2 67-14 68Q-20 69-24 82L-35 95-43 94Q-48 92-44 98Q-37 102-30 98L-15 84Q-11 98-20 104L-35 99Q-48 97-41 107Q-33 115-9 114L21 115Q41 113 43 105Q45 95 33 100L18 104Q11 98 15 84L30 98Q37 102 44 98Q48 92 43 94L35 95 24 82Q20 69 14 68Q2 67 5 61Z"/>
      <path d="M-33 108Q-12 118 22 104" fill="none" stroke="#a37af9" strokeWidth="1.5"/>
    </g>
    <path d="M61 123H255M103 128H207M137 133H181" stroke="#9665ed" strokeWidth="2" strokeLinecap="round"/>
  </>;
}

function Leaves(){
  return <g fill="#ad8af6">
    <path d="M86 118Q56 91 52 49M210 115Q238 88 250 36" fill="none" stroke="#8860e3" strokeWidth="2"/>
    <path d="M54 69Q33 54 42 26Q61 37 54 69M59 78Q45 58 22 64Q35 82 59 78M61 83Q54 61 75 53Q81 75 61 83M71 98Q44 82 31 92Q45 112 71 98"/>
    <path d="M246 56Q236 32 264 17Q270 40 246 56M245 60Q256 41 278 52Q273 70 245 60M235 79Q213 60 225 42Q244 54 235 79M229 89Q246 68 263 80Q254 99 229 89M223 95Q206 86 214 69Q227 77 223 95" fill="#9571e7"/>
  </g>;
}

function Notebook(){
  return <>
    <Leaves/>
    <g transform="translate(90 22) rotate(-9 62 52)">
      <rect x="7" y="3" width="116" height="107" rx="10" fill="#6131c4"/>
      <rect x="4" y="0" width="116" height="106" rx="9" fill="#b798ff"/>
      <rect x="1" y="-3" width="116" height="105" rx="9" fill="#efebff" stroke="#9165e3" strokeWidth="2"/>
      <rect x="2" y="-5" width="114" height="102" rx="8" fill="#fcf9ff"/>
      <path d="M15-4V97" stroke="#d7c1ff" strokeWidth="2"/>
      {[10,25,40,55,70,85].map(y=><path key={y} d={"M-5 "+y+"h14"} stroke="#6c40ba" strokeWidth="5" strokeLinecap="round"/>)}
      {[12,39,66].map(y=><g key={y} transform={"translate(26 "+y+")"}>
        <rect width="17" height="17" rx="4" fill={y===66?"#eee6ff":"#9760fa"} stroke="#9660ed" strokeWidth="1.5"/>
        {y!==66&&<path d="m4 8 3 3 7-7" fill="none" stroke="white" strokeWidth="2.3" strokeLinecap="round"/>}
        <path d="M26 5H72M26 13H58" stroke="#c3a6fa" strokeWidth="4" strokeLinecap="round"/>
      </g>)}
    </g>
    <g transform="translate(225 33) rotate(22)">
      <rect width="11" height="84" rx="4" fill="#6937d9"/><path fill="#ab83ff" d="M0 9H6V80H0Z"/>
      <path d="M0 80H11L5.5 95Z" fill="#e9d9ff"/><path d="m4 91 1.5 4 1.5-4Z" fill="#5f31ad"/>
    </g>
  </>;
}

function Books(){
  return <>
    {[["#6735c1",78,99],["#a881ef",67,79],["#7143db",82,59]].map(([fill,x,y],i)=><g key={i} transform={`translate(${x} ${y}) rotate(-4)`}>
      <path d="M143 0H10Q-4 0-4 12T10 24H143Z" fill={String(fill)}/>
      <path d="M142 4H24C14 4 14 20 24 20H142Q138 12 142 4Z" fill="#f8f2ff"/>
      <path d="M26 9H139M23 15H139" stroke="#d9c6f7" strokeWidth="1.5"/>
      <path d="M7 4Q0 11 7 20" fill="none" stroke="#ceb1ff" strokeWidth="2"/>
      {i===1&&<path d="M103 10h14v31l-7-6-7 6Z" fill="#8658ed"/>}
    </g>)}
    <g transform="rotate(6 155 35)">
      <path d="M108 30V57Q154 80 201 56V28Z" fill="#6733c9"/>
      <path d="M157 37H201V56Q178 69 157 68Z" fill="#5024a9"/>
      <path d="M67 29 154 3 244 29 156 57Z" fill="#5422b4"/>
      <path d="M67 25 154 0 244 25 156 51Z" fill="#9565f1"/>
      <path d="M67 25 154 0 156 51Z" fill="#ae89fd"/>
      <path d="M156 25L222 30V68" stroke="#e8dbff" strokeWidth="3" fill="none"/>
      <circle cx="156" cy="25" r="5" fill="#6435ca"/>
      <circle cx="222" cy="62" r="4" fill="#a977ff"/>
      <path d="M220 66Q215 79 216 85H228Q228 74 224 66Z" fill="#7542de"/>
    </g>
  </>;
}

export const Illustration=memo(function Illustration({scene}:{scene:Scene}){
  const mountains=scene==="battle-manual"||scene==="goal-planner";
  const goal=scene==="goal-planner";
  const id="system-"+scene;
  return <svg aria-hidden="true" viewBox="0 0 300 148" fill="none">
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="#fff"/><stop offset=".72" stopColor="#fff"/><stop offset="1" stopColor="#000"/>
      </linearGradient>
      <mask id={id+"-fog"}><rect width="300" height="148" fill={"url(#"+id+")"}/></mask>
    </defs>
    <g mask={"url(#"+id+"-fog)"}>
      {mountains||scene==="introspection"?<>
        <circle cx={mountains?130:158} cy="72" r="64" fill="#e4cfff" opacity=".44"/>
        <circle cx={mountains?130:158} cy="72" r="48" fill="#fff1de"/>
        <path d="M19 70Q19 57 33 59C39 38 67 42 69 60Q86 59 87 70ZM215 42Q216 33 226 33C231 20 248 24 250 34Q264 31 266 42Z" fill="#fefaff" opacity=".84"/>
        {mountains?<g>
          <Peak x={goal?120:110} y={goal?58:72} size={.78}/>
          <Peak x={goal?200:173} y={goal?36:43} size={1.1} flag={!goal}/>
          <Peak x={goal?246:239} y={goal?70:78} size={.7}/>
          <path d="M0 137Q59 83 123 107T253 95L300 107V148H0Z" fill="#9673eb"/>
          <path d="M56 144Q175 104 237 118T300 103V148H56Z" fill="#bb9afd"/>
          {goal?<g>
            <path d="M96 126Q198 98 166 85T197 48" stroke="#fff" strokeDasharray="4 5" strokeWidth="3" strokeLinecap="round"/>
            {[[134,114],[163,84],[199,39]].map(([x,y])=><circle key={x} cx={x} cy={y} r="6" fill="#7331d8" stroke="#f8f2ff" strokeWidth="3"/>)}
          </g>:<path d="M175 68C126 85 225 84 150 104S151 126 201 149H143C40 108 113 109 160 98S132 83 175 68" fill="#f7efff"/>}
        </g>:<Stillness/>}
        <path d="M87 26q7-1 11 5 3-8 11-9m4-10q6 0 8 4 2-6 8-6" stroke="#8c67dd" strokeWidth="2" strokeLinecap="round"/>
      </>:<>
        <ellipse cx="160" cy="124" rx="105" ry="13" fill="#8a61df" opacity=".22"/>
        {scene==="habit-tracker"?<Notebook/>:<Books/>}
      </>}
    </g>
    {[[62,31,1],[262,74,.68],[31,97,.52],[222,12,.52]].map(([x,y,k])=>
      <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10" fill="#a77bff"/>)}
  </svg>;
});
