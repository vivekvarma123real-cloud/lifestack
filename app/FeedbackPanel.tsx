"use client";

import { useEffect, useState, useRef } from "react";
import { Select } from "@/components/Dropdown";
import { submitFeedback, fetchFeedback, type Feedback } from "@/lib/feedbackDb";
import s from './landing.module.css';

export default function FeedbackPanel() {
  const [feedbackList, setFeedbackList] = useState<Feedback[]>([]);
  const [fbName, setFbName] = useState("");
  const [fbMessage, setFbMessage] = useState("");
  const [fbRating, setFbRating] = useState(5);
  const [fbFeature, setFbFeature] = useState("General");
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbSuccess, setFbSuccess] = useState(false);
  const [fbError, setFbError] = useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>{
    let active=true;
    fetchFeedback(10).then(data=>{if(active)setFeedbackList(data)});
    return ()=>{active=false;if(timer.current)clearTimeout(timer.current)};
  },[]);
  const submitFb = async () => {
    if (!fbName.trim() || !fbMessage.trim()) return;
    setFbSubmitting(true);
    const { error } = await submitFeedback({ name: fbName.trim(), message: fbMessage.trim(), rating: fbRating, feature: fbFeature });
    setFbSubmitting(false); setFbError(!!error);
    if (!error) {
      setFbSuccess(true);
      setFbName(""); setFbMessage(""); setFbRating(5); setFbFeature("General");
      fetchFeedback(10).then(setFeedbackList);
      if(timer.current)clearTimeout(timer.current);
      timer.current=setTimeout(() => setFbSuccess(false), 3000);
    }
  };
  return (
      <div className={s.systems}>
        <form onSubmit={e => {e.preventDefault(); submitFb();}}>
          <input required aria-label="Your name" placeholder="Your name" value={fbName} onChange={e => setFbName(e.target.value)}/>
          <Select label="Feature" value={fbFeature} onValueChange={setFbFeature} options={["General","Goal Planner","Habit Tracker","Battle Manual","UI/Design","Performance"]}/>
          <div>{[1,2,3,4,5].map(n => <button type="button" key={n} aria-label={n+" stars"} aria-pressed={n===fbRating}
            onClick={() => setFbRating(n)}>{n<=fbRating ? "★" : "☆"}</button>)}</div>
          <textarea required aria-label="Feedback" placeholder="What could we improve?" value={fbMessage} onChange={e => setFbMessage(e.target.value)}/>
          <button className={s.primary} disabled={fbSubmitting || !fbName.trim() || !fbMessage.trim()}>{fbSubmitting ? "Sending…" : "Post public feedback"}</button>
          <div role="status">{fbSuccess ? "Thanks for sharing!" : fbError ? "Couldn’t post feedback. Try again." : ""}</div>
        </form>
        <div className={s.reviews}>
          <h3>Recent feedback</h3>
          {!feedbackList.length && <p>No feedback to show yet.</p>}
          {feedbackList.map(fb => <article key={fb.id}>
            <strong>{fb.name}</strong> · {fb.rating}/5
            <p>{fb.message}</p><small>{fb.feature} · {new Date(fb.created_at).toLocaleDateString("en-IN")}</small>
          </article>)}
        </div>
      </div>
  );
}
