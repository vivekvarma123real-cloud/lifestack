"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

import { LifeStackLogo } from "../LifeStackLogo";
import { Icon } from "./Icon";
import { Landscape, Mountain } from "./Landscape";
import s from "./auth.module.css";

const toEmail = (u: string) => `${u.toLowerCase().trim()}@lifestack.app`;

// Local guidance only. Submission rules remain in handleSignup.
function passwordHint(value: string) {
  if (value.length < 6) return { level: 0, text: "Min. 6 characters" };
  const unique = new Set(value.toLowerCase()).size;
  if (value.length < 10 || unique < 5) return { level: 1, text: "Weak" };
  if (value.length < 15 || unique < 9) return { level: 2, text: "Fair" };
  return { level: 3, text: "Strong" };
}

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab]           = useState<"signup"|"login">("signup");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [done, setDone]         = useState(false); // signup success

  const [checkout,setCheckout] = useState(false);
  const [order,setOrder] = useState<"confirm"|"success"|null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "login") setTab("login");
    if (params.get("checkout") !== "pro") return;
    setCheckout(true);
    let active = true;
    supabase.auth.getSession().then(({data:{session}}) => {
      if (!active || !session) return;
      if (session.user.user_metadata?.early_access_pro === false) setOrder("confirm");
      else router.replace("/choose");
    });
    return () => { active = false; };
  }, [router]);

  // Free onboarding preference only. Never use editable metadata for paid access.
  async function activate() {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const { data, error } = await supabase.auth.updateUser({data:{early_access_pro:true}});
      if (error || data.user?.user_metadata?.early_access_pro !== true) {
        setError("Couldn’t activate your plan. Please try again or sign in again.");
        return;
      }
      setOrder("success");
    } catch {
      setError("Couldn’t connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const handleSignup = async () => {
    setError("");
    const u = username.toLowerCase().trim();
    if (!u || u.length < 3)          { setError("Username must be at least 3 characters."); return; }
    if (!/^[a-zA-Z0-9_]+$/.test(u)) { setError("Only letters, numbers, underscores allowed."); return; }
    if (!password || password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);

    // Check if taken
    const { data: taken } = await supabase.from("profiles").select("username").eq("username", u).single();
    if (taken) { setError("Username already taken. Choose another."); setLoading(false); return; }

    // Create account
    const { data, error: err } = await supabase.auth.signUp({
      email: toEmail(u), password, options: { data: { early_access_pro: false } }
    });
    if (err)         { setError(err.message); setLoading(false); return; }
    if (!data.user)  { setError("Something went wrong. Try again."); setLoading(false); return; }

    // Save profile
    await supabase.from("profiles").insert({ id: data.user.id, username: u });

    setLoading(false);
    setCheckout(true);
    setPassword("");
    if (data.session) setOrder("confirm");
    else setDone(true);
  };

  const handleLogin = async () => {
    setError("");
    const u = username.toLowerCase().trim();
    if (!u)       { setError("Enter your username."); return; }
    if (!password){ setError("Enter your password."); return; }
    setLoading(true);

    const { data, error: err } = await supabase.auth.signInWithPassword({ email: toEmail(u), password });
    if (err || !data.session) {
      const { data: profile } = await supabase.from("profiles").select("username").eq("username", u).single();
      setError(!profile ? "Username not found." : "Wrong password.");
      setLoading(false); return;
    }

    if (data.session.user.user_metadata?.early_access_pro === false) {
      setPassword("");
      setLoading(false);
      setOrder("confirm");
    } else {
      router.replace("/choose");
    }
  };

  const [visible, setVisible] = useState(false);
  const signup = tab === "signup";

  const strength = signup ? passwordHint(password) : null;

  function switchMode(next: typeof tab) {
    if (tab === next || loading) return;
    setTab(next);
    setError("");
    setUsername("");
    setPassword("");
    setVisible(false);
  }

  const lightingFrame=useRef(0);
  useEffect(()=>()=>cancelAnimationFrame(lightingFrame.current),[]);

  return (
    <main className={s.page} onPointerMove={event => {
      if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const page = event.currentTarget;
      if(lightingFrame.current)return;
      const {clientX,clientY}=event;
      lightingFrame.current=requestAnimationFrame(()=>{
        lightingFrame.current=0;
        page.style.setProperty("--pan-x", (clientX / window.innerWidth - .5) * 12 + "px");
        page.style.setProperty("--pan-y", (clientY / window.innerHeight - .5) * 8 + "px");
        page.style.setProperty("--x", clientX + "px");
        page.style.setProperty("--y", clientY + "px");
      });
    }} onPointerLeave={event => {
      cancelAnimationFrame(lightingFrame.current);
      lightingFrame.current=0;
      event.currentTarget.style.removeProperty("--pan-x");
      event.currentTarget.style.removeProperty("--pan-y");
    }}>
      <a className={s.back} href="/"><Icon name="ArrowLeft"/> Back to Home</a>
      <Landscape/>
      <div className={s.layout}>
        <aside className={s.intro}>
          <h2>Plan. Build. <span>Grow.</span></h2>
          <p>Big ambitions begin with small actions. Build the habits that move you forward.</p>
          <Mountain/>
        </aside>

        <section className={s.card} aria-labelledby="auth-title">
          <a href="/" className={s.brand}><LifeStackLogo variant="full"/></a>
          {order ? (
            <div className={s.success} aria-live="polite">
              <Icon name="CircleCheck"/>
              <h1 id="auth-title">{order==="success" ? "LifeStack Pro is active!" : "Confirm your free plan"}</h1>
              <p>{order==="success" ? "Purchase successful. You paid ₹0." : "LifeStack Pro includes all five systems. Free during early access, with no card or automatic charges."}</p>
              {error && <p role="alert">{error}</p>}
              {order==="success" ?
                <button className={s.submit} onClick={()=>router.replace("/choose")}>Enter LifeStack <Icon name="ArrowRight"/></button> :
                <button className={s.submit} disabled={loading} onClick={activate}>{loading?"Activating…":"Confirm purchase · ₹0"}</button>}
            </div>
          ) : done ? (
            <div className={s.success} role="status">
              <Icon name="CircleCheck"/>
              <h1 id="auth-title">Registered Successfully!</h1>
              <p>Your account <strong>@{username}</strong> is ready.</p>
              <button className={s.submit} onClick={() => {
                setDone(false); setTab("login"); setPassword(""); setError(""); setVisible(false);
              }}>Log In Now <Icon name="ArrowRight"/></button>
            </div>
          ) : <>
            <div className={s.heading} key={tab} data-mode={tab} aria-live="polite">
              <h1 id="auth-title">{signup ? "Your journey starts here." : "Welcome back."}</h1>
              <p>{checkout ? "Continue to LifeStack Pro · ₹0 during early access" : signup ? "One account. Endless possibilities." : "Continue building the life you envision."}</p>
            </div>
            <div className={s.tabs} role="group" aria-label="Account access" data-mode={tab}>
              <button disabled={loading} aria-pressed={signup} onClick={()=>switchMode("signup")}>Sign Up</button>
              <button disabled={loading} aria-pressed={!signup} onClick={()=>switchMode("login")}>Log In</button>
            </div>

            <form noValidate onSubmit={event=>{
              event.preventDefault();
              if (!loading) void (signup ? handleSignup() : handleLogin());
            }}>
              <div>
                <label htmlFor="username">Username</label>
                <div className={s.field}>
                  <Icon name="User"/>
                  <input id="username" name="username" autoComplete="username" autoCapitalize="none"
                    spellCheck={false} placeholder="e.g. vivek_verma" value={username} required
                    aria-describedby={error ? "auth-error" : undefined}
                    onChange={e=>{setUsername(e.target.value);setError("");}}/>
                </div>
              </div>
              <div>
                <div className={s.passwordLabel}>
                  <label htmlFor="password">Password</label>
                  {strength && <span id="strength" role="status" className={s.strength} data-level={strength.level}>
                    {strength.level > 0 && <i aria-hidden="true"/>}
                    {strength.text}
                  </span>}
                </div>
                <div className={s.field}>
                  <Icon name="LockKeyhole"/>
                  <input id="password" name="password" type={visible ? "text" : "password"} required
                    autoComplete={signup ? "new-password" : "current-password"} placeholder="••••••••"
                    aria-describedby={error ? "auth-error" : signup ? "strength" : undefined}
                    value={password} onChange={e=>{setPassword(e.target.value);setError("");}}/>
                  <button type="button" aria-label={visible ? "Hide password" : "Show password"}
                    onClick={()=>setVisible(!visible)}><Icon name={visible ? "EyeOff" : "Eye"}/></button>
                </div>
              </div>
              {error && <p id="auth-error" className={s.error} role="alert">{error}</p>}
              <button className={s.submit} disabled={loading} aria-busy={loading}>
                {loading ? <><i/>{signup ? "Creating account…" : "Logging in…"}</> :
                  <>{signup ? "Create My Account" : "Log In"} <Icon name="ArrowRight"/></>}
              </button>
            </form>
            <p className={s.footer}>
              {signup ? "Already have an account? " : "New to LifeStack? "}
              <button disabled={loading} onClick={()=>switchMode(signup ? "login" : "signup")}>
                {signup ? "Log in" : "Create an account"}
              </button>
            </p>
          </>}
        </section>

        <aside className={s.features} aria-label="LifeStack features">
          {([
            ["Target","Set Goals","Find your direction."],
            ["SquareCheckBig","Build Habits","Make progress daily."],
            ["ChartColumnIncreasing","Track Growth","See how far you’ve come."]
          ] as const).map(([icon,title,text])=>(
            <article key={title}>
              <Icon name={icon}/>
              <div><h2>{title}</h2><p>{text}</p></div>
            </article>
          ))}
        </aside>
      </div>
    </main>
  );
}
