"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import {useLayoutEffect, type ComponentProps} from "react";

let pending: {href:string; finish:()=>void} | undefined;

// Resolve after React commits the destination, including client-only dashboards.
export function useModuleReady(href:string, ready=true) {
  useLayoutEffect(()=>{
    if(ready && pending?.href===href) pending.finish();
  },[href,ready]);
}

type Props = Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href:string;
  onVisit?:()=>void;
};

export function ModuleLink({href,onVisit,...props}:Props) {
  const router=useRouter();
  return <Link {...props} href={href} onNavigate={event=>{
    onVisit?.();
    if(location.pathname===href){
      event.preventDefault();
      return;
    }
    if(!document.startViewTransition || document.documentElement.dataset.lowPower ||
       window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    event.preventDefault();
    document.startViewTransition(()=>new Promise<void>(resolve=>{
      pending?.finish();
      function finish(){
        clearTimeout(timeout);
        if(pending?.finish===finish) pending=undefined;
        resolve();
      }
      // A slow network must never keep the old page frozen.
      const timeout=setTimeout(finish,450);
      pending={href,finish};
      router.push(href);
    }));
  }}/>;
}
