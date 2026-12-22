import {supabase} from "@/lib/supabase";
import {useEffect,useRef,useState} from "react";
import {loadIntrospection} from "@/lib/introspectionDb";
import {Block,readLocal,upgrade,writeLocal} from "../introspection/model";

type Entry={bookmark?:boolean;note?:string};
type Entries=Record<string,Entry>;
type Cache={entries:Entries;pending:Entries};
function merge(entries:Entries,changes:Entries){
  const next={...entries};
  for(const [id,change] of Object.entries(changes))next[id]={...next[id],...change};
  return next;
}

export function useManual(){
  const [account,setAccount]=useState({name:"",id:""});
  const [entries,setEntries]=useState<Entries>({});
  const [status,setStatus]=useState<"idle"|"saving"|"saved"|"offline"|"failed">("idle");
  const update=useRef<(id:string,patch:Entry)=>void>(()=>{});
  const retry=useRef<()=>void>(()=>{});
  useEffect(()=>{
    let active=true;
    let busy=false;
    let flush=()=>{};
    const sync=()=>flush();
    window.addEventListener("online",sync);
    async function open(){
      const {data:{session}}=await supabase.auth.getSession();
      if(!active||!session)return;
      const {id,user_metadata,email}=session.user;
      const key="lifestack-manual-v1-"+id;
      const cache=readLocal<Cache>(key,{entries:{},pending:{}});
      setAccount({name:user_metadata?.username||email?.split("@")[0]||"",id});
      setEntries(cache.entries);
      let db:Awaited<ReturnType<typeof loadIntrospection>>|undefined;
      function publish(){
        const cached=writeLocal(key,cache);
        if(active)setEntries(cache.entries);
        return cached;
      }
      // Keep edits made during the initial read, and retry only the changed fields.
      flush=async()=>{
        if(busy)return;
        busy=true;
        try{
          if(!db){
            db=await loadIntrospection(id);
            cache.entries=merge(db.reading.manual||{},cache.pending);
            if(active)publish();
          }
          while(Object.keys(cache.pending).length){
            if(active)setStatus("saving");
            const pending=cache.pending;
            const fallback=db.blocks.length?db.blocks:upgrade(readLocal<Block[]>("lifestack-introspection-v1-"+id,[]));
            const result=await db.commit(fallback,current=>({...current,manual:merge(current.manual||{},pending)}));
            const queued={...cache.pending};
            for(const [k,value] of Object.entries(pending))if(queued[k]===value)delete queued[k];
            cache.pending=queued;
            cache.entries=merge(result.manual||{},queued);
            if(active)publish();
          }
          if(active)setStatus("saved");
        }catch{
          if(active)setStatus(publish()?"offline":"failed");
        }finally{busy=false}
      };
      update.current=(k,patch)=>{
        cache.pending=merge(cache.pending,{[k]:patch});
        cache.entries=merge(cache.entries,{[k]:patch});
        publish();setStatus("saving");flush();
      };
      retry.current=sync;
      flush();
    }
    open().catch(()=>{if(active)setStatus("failed")});
    return ()=>{active=false;window.removeEventListener("online",sync)};
  },[]);
  return {account,entries,status,save:(key:string,patch:Entry)=>update.current(key,patch),retry:()=>retry.current()};
}

