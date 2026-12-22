import type {ReadingState,ReflectionStore} from "@/lib/introspectionDb";
import {Block,Days,Preferences,defaults,readLocal,writeLocal} from "./model";

type Local = {
  device:string;
  counts:Days;
  pending:Partial<Preferences>;
  legacy:Partial<Preferences>;
  cloud:ReadingState;
};
type Snapshot = {prefs:Preferences;days:Days;sync:"saved"|"saving"|"failed"};

// Store only this browser's contributions in counts, never the combined cloud totals.
export function readingSync(key:string,userId:string,publish:(state:Snapshot)=>void){
  const cacheKey=key+"-reading-v2";
  let state=readLocal<Local|null>(cacheKey,null);
  if(!state){
    const legacy=readLocal<Partial<Preferences>>(key+"-preferences",{});
    const place=readLocal("daily-place-"+userId,"");
    if(place)legacy.last=place;
    state={device:crypto.randomUUID(),counts:readLocal<Days>(key+"-sessions",{}),legacy,pending:{},cloud:{}};
  }
  const local=state;
  let store:ReflectionStore|undefined;
  let fallback:Block[]=[];
  let busy=false;
  let timer:ReturnType<typeof setTimeout>|undefined;

  function snapshot(sync:Snapshot["sync"]){
    const days:Days={};
    for(const device of Object.values({...local.cloud.devices,[local.device]:local.counts})){
      for(const [date,count] of Object.entries(device))days[date]=(days[date]||0)+count;
    }
    const prefs={...defaults,...local.legacy,...local.cloud.preferences,...local.pending};
    publish({prefs,days,sync});
  }

  function needsSave(){
    const saved=local.cloud.devices?.[local.device]??{};
    return Object.keys(local.pending).length>0 ||
      Object.keys(local.legacy).length>0 ||
      Object.keys(local.counts).some(day=>local.counts[day]>(saved[day]||0));
  }
  async function flush(){
    clearTimeout(timer);
    if(!store||busy||!needsSave())return;
    busy=true;
    try{
      while(needsSave()){
        const counts={...local.counts};
        const patch={...local.pending};
        const legacy={...local.legacy};
        const cloud=await store.commit(fallback,current=>{
          const own={...current.devices?.[local.device]};
          for(const [date,n] of Object.entries(counts))own[date]=Math.max(own[date]||0,n);
          return {...current,preferences:{...legacy,...current.preferences,...patch},
            devices:{...current.devices,[local.device]:own}};
        });
        local.cloud=cloud;
        local.legacy={};
        for(const field of Object.keys(patch) as (keyof Preferences)[]){
          if(local.pending[field]===patch[field])delete local.pending[field];
        }
        writeLocal(cacheKey,local);
      }
      snapshot("saved");
    }catch{snapshot("failed")}finally{busy=false}
  }
  function schedule(delay=0){
    writeLocal(cacheKey,local);
    snapshot("saving");
    clearTimeout(timer);
    if(delay)timer=setTimeout(flush,delay);
    else void flush();
  }
  snapshot("saved");
  return {
    connect(db:ReflectionStore,blocks:Block[]){
      store=db;
      fallback=blocks;
      local.cloud=db.reading;
      for(const [date,n] of Object.entries(db.reading.devices?.[local.device]??{})){
        local.counts[date]=Math.max(n,local.counts[date]||0);
      }
      // Persist the installation ID before migration, even if the request is interrupted.
      const persisted=writeLocal(cacheKey,local);
      if(!persisted && Object.keys(local.counts).length){snapshot("failed");return}
      snapshot(needsSave()?"saving":"saved");
      void flush();
    },
    prefer(patch:Partial<Preferences>){
      Object.assign(local.pending,patch);
      schedule(patch.last!==undefined?700:150);
    },
    complete(day:string){
      local.counts[day]=(local.counts[day]||0)+1;
      schedule();
    },
    flush
  };
}
