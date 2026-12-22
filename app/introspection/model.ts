export const templates = {
  purpose: ["My Purpose","Target","Remember why you started.","Why are you doing all of this? What truly matters to you?"],
  visualization: ["Visualization","Eye","Visualize the future you want to build.","What does your ideal future look like, and what steps can you take towards it?"],
  rules: ["Read Everyday","BookOpen","Principles and reminders to live by.","What important lessons and principles do you want to remember every day?"],
  datadrop: ["Data Drop","Brain","Capture everything worth remembering.","What ideas, observations or lessons do you want to keep?"],
  manifestation: ["Manifestation","Sparkles","Turn positive intentions into meaningful actions.","What do you hope to achieve, and what actions will help you get there?"],
  gratitude: ["Gratitude","Heart","Appreciate what you already have.","What are you grateful for today?"],
  intention: ["Daily Intention","Compass","Give your day a clear direction.","What matters most today?"],
  custom: ["New reflection","Feather","A space for your own thoughts.","What would you like to remember?"]
} as const;
export type Kind = keyof typeof templates;
export type SymbolName = typeof templates[Kind][1];
export type Block = {
  id:string; type:Kind; title:string; content:string; rich?:string; enabled:boolean;
  description:string; icon:SymbolName; custom:boolean;
};
export const kinds = Object.keys(templates) as Kind[];
export const symbols = kinds.map(k=>templates[k][1]);
export function createBlock(type:Kind,id:string,custom=false):Block {
  const [title,icon,description]=templates[type];
  return {type,id,title,icon,description,custom,content:"",enabled:custom||!["gratitude","intention"].includes(type)};
}

// Extend existing records in place in the ordering, keeping legacy fields and IDs.
export function upgrade(input:Partial<Block>[]) {
  const seen = new Set<Kind>();
  const items = input.map((item,i)=>{
    const type=item.type && kinds.includes(item.type)?item.type:"custom";
    const custom=item.custom ?? (type==="custom" || seen.has(type));
    if(!custom)seen.add(type);
    const base=createBlock(type,item.id||"old-"+i,custom);
    return {...base,...item,type,custom,icon:item.icon&&symbols.includes(item.icon)?item.icon:base.icon};
  });
  for(const kind of kinds) if(kind!=="custom"&&!seen.has(kind)) items.push(createBlock(kind,"daily-"+kind));
  return items;
}

export function dayKey(date:Date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
}
export const defaults={font:"Comfortable",greeting:true,empty:false,progress:true,start:"First module",last:""};
export type Preferences=typeof defaults;
export type Days=Record<string,number>;
export function readLocal<T>(key:string,fallback:T):T {
  try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch{return fallback}
}
export function writeLocal(key:string,data:unknown) {
  try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}
}
