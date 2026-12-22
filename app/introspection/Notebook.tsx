import {useLayoutEffect,useRef,useState} from "react";
import {Block,templates} from "./model";
import {Select} from "../../components/Dropdown";
import {Mark} from "./Mark";
import type {Reflections} from "./useReflections";
import s from "./mirror.module.css";

// Only reconstruct text and supported formatting. Never insert stored attributes or legacy HTML.
const allowed=new Set(["B","STRONG","I","EM","U","BR","DIV","P","UL","OL","LI"]);
function fill(node:HTMLElement,block:Block){
  if(!block.rich){node.textContent=block.content;return}
  const template=document.createElement("template");
  template.innerHTML=block.rich;
  function append(parent:HTMLElement,source:Node){
    if(source.nodeType===Node.TEXT_NODE){parent.append(source.textContent||"");return}
    if(["SCRIPT","STYLE","IFRAME","OBJECT","SVG","MATH"].includes(source.nodeName))return;
    const dest=allowed.has(source.nodeName)?document.createElement(source.nodeName):parent;
    if(dest!==parent)parent.append(dest);
    source.childNodes.forEach(child=>append(dest,child));
  }
  node.replaceChildren();
  append(node,template.content);
}

export function Reflection({block}:{block:Block}){
  const text=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{if(text.current)fill(text.current,block)},[block]);
  return <div dir="auto" className={s.prose} ref={text}/>;
}

const tools=[
  ["bold","Bold","Bold"],["italic","Italic","Italic"],["underline","Underline","Underline"],
  ["insertUnorderedList","Bullets","List"],["insertOrderedList","Numbered list","ListOrdered"],["formatBlock","Paragraph","Pilcrow"]
] as const;
function Editor({block,patch}:{block:Block;patch:(next:Partial<Block>)=>void}){
  const ref=useRef<HTMLDivElement>(null);
  const initial=useRef(block);
  useLayoutEffect(()=>{if(ref.current)fill(ref.current,initial.current)},[]);
  return <div className={s.paper}>
    <div role="group" aria-label="Formatting" className={s.tools}>
      {tools.map(([cmd,label,icon])=><button key={cmd} aria-label={label} title={label}
        onMouseDown={e=>e.preventDefault()} onClick={()=>{
          ref.current?.focus();
          document.execCommand(cmd,false,cmd==="formatBlock"?"p":undefined);
        }}><Mark name={icon}/></button>)}
    </div>
    <div ref={ref} className={s.prose} role="textbox" aria-label="Reflection" aria-multiline="true"
      data-placeholder="Write what you want to remember…" contentEditable suppressContentEditableWarning
      onPaste={e=>{e.preventDefault();document.execCommand("insertText",false,e.clipboardData.getData("text/plain"))}}
      onDrop={e=>e.preventDefault()}
      onInput={e=>{
        const node=e.currentTarget;
        patch({content:node.innerText,rich:node.innerHTML});
      }}/>
    <small>{block.content.length.toLocaleString()} characters</small>
  </div>;
}

export function Save({data}:{data:Reflections}){
  const {status,save,ready}=data;
  return <div className={s.save}>
    <span role="status" className={status==="failed"?s.error:""}>
      {{idle:"",editing:"Unsaved changes",saving:"Saving…",saved:"Changes saved",failed:"Save failed. Please retry."}[status]}
    </span>
    <button className={s.primary} disabled={!ready||status==="saving"} onClick={save}><Mark name="Save"/>Save Changes</button>
  </div>;
}

export function Notebook({data,id,select,theme}:{data:Reflections;theme:"light"|"dark";id?:string;select:(id:string)=>void}){
  const [wide,expand]=useState(false);
  const {blocks,change,ready}=data;
  const current=blocks.find(b=>b.id===id)||blocks[0];
  if(!current)return <div className={s.glass}><h2>Write a reflection</h2><p>What do you want to remember today?</p></div>;
  return <div className={s.notebook} data-wide={wide} onKeyDown={e=>{if(e.key==="Escape")expand(false)}}>
    <section className={s.glass}>
      <div className={s.line}>
        <i className={s.tile}><Mark name={current.icon}/></i>
        <h2>{current.title||"Untitled"}</h2>
        <button className={s.square} aria-label={wide?"Restore editor":"Expand editor"} title={wide?"Restore editor":"Expand editor"} onClick={()=>expand(!wide)}>
          <Mark name={wide?"Minimize2":"Maximize2"}/></button>
      </div>
      <p>{templates[current.type][3]}</p>
      {ready?<Editor key={current.id} block={current} patch={patch=>change(blocks.map(b=>b===current?{...b,...patch}:b))}/>:<><p role="status">Editing will be available after sync.</p><Reflection block={current}/></>}
      {wide&&<Save data={data}/>}
    </section>
    <aside className={s.glass} hidden={wide}>
      <h3>Reflection modules</h3>
      <div className={s.compactPicker}>
        <Select scheme={theme} label="Reflection module" icon={<Mark name={current.icon}/>} value={current.id}
          options={blocks.map(b=>({value:b.id,label:b.title||"Untitled"}))} onValueChange={select}/>
      </div>
      {blocks.map(b=><button key={b.id} className={s.pick} aria-current={current===b?"true":undefined}
        onClick={()=>select(b.id)}>
        <Mark name={b.icon}/>
        <span><strong>{b.title||"Untitled"}</strong><small>{b.description}</small></span>
        {b.content.trim()&&<i title="Contains reflection"><Mark name="CheckCheck" /></i>}
        <Mark name="ChevronRight"/>
      </button>)}
      <Save data={data}/>
    </aside>
  </div>;
}
