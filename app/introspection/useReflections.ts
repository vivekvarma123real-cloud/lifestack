import {useCallback,useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {supabase} from "@/lib/supabase";
import {readingSync} from "./readingSync";
import {loadIntrospection,type ReflectionStore} from "@/lib/introspectionDb";
import {Block,Days,Preferences,defaults,readLocal,upgrade,writeLocal} from "./model";

const base="lifestack-introspection-v1-";
type Status="idle"|"editing"|"saving"|"saved"|"failed";

export function useReflections(){
  const router=useRouter();
  const [account,setAccount]=useState({id:"",name:""});
  const [blocks,setBlocks]=useState<Block[]>([]);
  const [prefs,setPrefs]=useState(defaults);
  const [days,setDays]=useState<Days>({});
  const [ready,setReady]=useState(false);
  const [failed,setFailed]=useState(false);
  const [status,setStatus]=useState<Status>("idle");
  const db=useRef<ReflectionStore|null>(null);
  const reading=useRef<ReturnType<typeof readingSync>|null>(null);
  const [sync,setSync]=useState<"saved"|"saving"|"failed">("saved");
  const [attempt,retry]=useState(0);
  const [recovery,setRecovery]=useState<Block[]>();
  const latest=useRef<Block[]>([]);
  const dirty=useRef(false);
  const saving=useRef(false);
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const key=base+account.id;

  useEffect(()=>{
    let active=true;
    const flush=()=>{void reading.current?.flush()};
    window.addEventListener("online",flush);
    window.addEventListener("pagehide",flush);
    async function open(){
      setFailed(false);
      const {data:{session}}=await supabase.auth.getSession();
      if(!active)return;
      if(!session){router.replace("/login");return}
      const {id,user_metadata,email}=session.user;
      const storage=base+id;
      setAccount({id,name:user_metadata?.username||user_metadata?.full_name||email?.split("@")[0]||""});
      const sessionReading=readingSync(storage,id,({prefs,days,sync})=>{
        if(!active)return;
        setDays(days);setPrefs(prefs);setSync(sync);
      });
      reading.current=sessionReading;
      const cached=readLocal<Block[]>(storage,[]);
      if(cached.length)setBlocks(upgrade(cached));
      const connection=await loadIntrospection(id);
      if(!active)return;
      db.current=connection;
      const remote=connection.blocks;
      const source=remote?.length?remote:cached;
      const next=upgrade(source);
      latest.current=next;
      setBlocks(next);
      if(remote?.length)writeLocal(storage,remote);
      const draft=readLocal<Block[]>(storage+"-draft",[]);
      if(draft.length)setRecovery(upgrade(draft));
      if(!remote?.length && cached.length && !draft.length){
        // Keep the previous migration for accounts with only local reflections.
        await connection.commit(next);
      }
      if(active){
        sessionReading.connect(connection,next);
        setReady(!draft.length);
      }
    }
    open().catch(()=>{if(active)setFailed(true)});
    return ()=>{
      active=false;
      window.removeEventListener("online",flush);
      window.removeEventListener("pagehide",flush);
      flush();
      reading.current=null;
    };
  },[router,attempt]);

  // A write replaces the entire array. Serialize writes and coalesce edits made in flight.
  const save=useCallback(async()=>{
    if(!ready||saving.current||!db.current)return;
    clearTimeout(timer.current);
    saving.current=true;
    setStatus("saving");
    try{
      do {
        const snapshot=latest.current;
        writeLocal(key+"-draft",snapshot);
        await db.current.commit(snapshot);
        writeLocal(key,snapshot);
        if(snapshot===latest.current){
          dirty.current=false;
          try{localStorage.removeItem(key+"-draft")}catch{}
          setStatus("saved");
          break;
        }
      }while(true);
    }catch{setStatus("failed")}finally{saving.current=false}
  },[ready,key]);

  function change(next:Block[]){
    if(!ready)return;
    setBlocks(next);
    latest.current=next;
    dirty.current=true;
    setStatus("editing");
    clearTimeout(timer.current);
    timer.current=setTimeout(save,1600);
  }
  useEffect(()=>{
    if(!ready)return;
    const preserve=()=>{if(dirty.current)writeLocal(key+"-draft",latest.current)};
    function warn(e:BeforeUnloadEvent){
      if(!dirty.current)return;
      preserve();e.preventDefault();e.returnValue=true;
    }
    function link(e:MouseEvent){
      if(dirty.current && !e.ctrlKey&&!e.metaKey&&!e.shiftKey && (e.target as Element)?.closest("a[href]") &&
         !window.confirm("Changes are still unsaved. Leave this page and keep a local draft?")){
        e.preventDefault();e.stopPropagation();
      }
    }
    window.addEventListener("beforeunload",warn);
    document.addEventListener("click",link,true);
    document.addEventListener("visibilitychange",preserve);
    return ()=>{
      clearTimeout(timer.current);preserve();
      window.removeEventListener("beforeunload",warn);
      document.removeEventListener("click",link,true);
      document.removeEventListener("visibilitychange",preserve);
    };
  },[key,ready]);

  function prefer(patch:Partial<Preferences>){reading.current?.prefer(patch)}
  function complete(day:string){reading.current?.complete(day)}
  function retryReading(){void reading.current?.flush()}
  function recover(restore:boolean){
    setReady(true);
    if(restore&&recovery){
      latest.current=recovery;setBlocks(recovery);dirty.current=true;setStatus("editing");
    }
    if(!restore)try{localStorage.removeItem(key+"-draft")}catch{}
    setRecovery(undefined);
  }
  return {account,blocks,days,prefs,prefer,complete,change,save,status,ready,failed,retry:()=>retry(i=>i+1),
    dirty:status==="editing"||status==="saving"||status==="failed",sync,retryReading,recovery,recover};
}
export type Reflections=ReturnType<typeof useReflections>;
