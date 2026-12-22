import {supabase} from "./supabase";
import type {Block,Days,Preferences} from "@/app/introspection/model";

export type ReadingState = {
  manual?:Record<string,{bookmark?:boolean;note?:string}>;
  preferences?:Partial<Preferences>;
  // Each installation owns only its counts. Retrying an import cannot add it twice.
  devices?:Record<string,Days>;
};
type StoredBlock = Block & {readingState?:ReadingState};
type RecordData = {blocks:StoredBlock[];updated_at:string|null};

async function fetchRecord(userId:string):Promise<RecordData|null>{
  const {data,error}=await supabase.from("introspection").select("blocks,updated_at")
    .eq("user_id",userId).maybeSingle();
  if(error)throw error;
  if(data && !Array.isArray(data.blocks))throw new Error("Invalid reflection record");
  return data;
}

// Keep the existing array format and strip metadata before giving blocks to the editor.
// On reorder or deletion the metadata moves to the first remaining block.
function unpack(row:RecordData|null){
  const blocks=row?.blocks.slice()??[];
  const reading=blocks[0]?.readingState??{};
  if(blocks[0]){
    const {readingState,...block}=blocks[0];
    blocks[0]=block;
  }
  return {blocks,reading};
}

// Postgres JSONB can reorder object keys on readback.
function fingerprint(blocks:Block[]){
  return JSON.stringify(blocks,(_,value)=>value && typeof value==="object" && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])) : value);
}

export async function loadIntrospection(userId:string){
  let row=await fetchRecord(userId);
  const original=unpack(row);
  let baseline=fingerprint(original.blocks);
  let queue=Promise.resolve();
  function commit(fallback:Block[],merge?:(value:ReadingState)=>ReadingState){
    const write=async()=>{
      for(let attempt=0;attempt<4;attempt++){
        const {blocks,reading}=unpack(row);
        if(!merge && fingerprint(blocks)!==baseline){
          throw new Error("Another device edited these reflections. Reload before saving.");
        }
        const next=merge?merge(reading):reading;
        const content=merge&&blocks.length?blocks:fallback;
        if(!content.length)throw new Error("No reflection modules");
        const packed=[{...content[0],readingState:next},...content.slice(1)];
        // Compare the version in the database, including on the very first insert.
        const updated_at=new Date(Math.max(Date.now(),(Date.parse(row?.updated_at||"")||0)+1)).toISOString();
        const table=supabase.from("introspection");
        const update=row?table.update({blocks:packed,updated_at}).eq("user_id",userId):null;
        const query=update
          ? row?.updated_at ? update.eq("updated_at",row.updated_at) : update.is("updated_at",null)
          : table.insert({user_id:userId,blocks:packed,updated_at});
        const {data,error}=await query.select("updated_at");
        if(error && error.code!=="23505")throw error;
        if(data?.length===1){
          row={blocks:packed,updated_at:data[0].updated_at};
          if(!merge||!blocks.length)baseline=fingerprint(content);
          return next;
        }
        row=await fetchRecord(userId);
        if(!row)throw new Error("Reflection record unavailable");
      }
      throw new Error("Changes are still syncing. Please retry.");
    };
    const result=queue.then(write);
    queue=result.then(()=>{},()=>{});
    return result;
  }
  return {...original,commit};
}
export type ReflectionStore=Awaited<ReturnType<typeof loadIntrospection>>;
