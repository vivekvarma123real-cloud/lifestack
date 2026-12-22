import {useRouter} from "next/navigation";
import type {ReactNode} from "react";
import {Dropdown} from "../../components/Dropdown";
import {supabase} from "../../lib/supabase";
import {Icon} from "../habit-tracker/Icon";
import type {useSystemSidebar} from "../habit-tracker/useSystemSidebar";
import shell from "../habit-tracker/tracker.module.css";
import {ThemeButton} from "./ExamTheme";
import ui from "./exam.module.css";

type SetupProps = {
  sidebar: ReturnType<typeof useSystemSidebar>;
  theme: "light" | "dark";
  toggleTheme: () => void;
  username: string;
  children: ReactNode;
};

export function PlannerSetup({sidebar,theme,toggleTheme,username,children}: SetupProps) {
  const router = useRouter();
  return (
    <div className={[shell.shell,ui.theme,ui.exam,ui.entry].join(" ")} data-compact={sidebar.collapsed} data-scheme={theme}>
      {sidebar.rail}
      <div className={ui.workspace}>
        <header className={ui.entryBar}>
          {sidebar.mobile}
          <div className={ui.actions}>
            <ThemeButton toggle={toggleTheme}/>
            <Dropdown label="Profile" title={username||"LifeStack"} className={ui.profile} scheme={theme}
              trigger={<><i>{username.charAt(0).toUpperCase()||<Icon name="User"/>}</i><span>Hi, {username||"there"}</span></>}
              actions={[
                {label:"Choose system",href:"/choose"},
                username ? {label:"Sign out",onSelect:async()=>{await supabase.auth.signOut();router.push("/login")}}
                  : {label:"Log in",href:"/login"}
              ]}/>
          </div>
        </header>
        <main className={ui.entryContent} aria-label="Exam & Job Planner" tabIndex={0}>{children}</main>
      </div>
    </div>
  );
}
