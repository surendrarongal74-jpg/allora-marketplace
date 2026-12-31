"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, RotateCcw, Trophy } from "lucide-react";

type Question = { prompt: string; options: string[]; answerIndex: number; explanation: string };
type HtmlGame = { format: "allora-html-game-v1"; html: string };
type Game = { title: string; topic: string; subject: string; description: string; language: string; questions: Question[] | HtmlGame };

export default function StudyGamePlayer() {
  const { slug } = useParams<{ slug: string }>();
  const [game,setGame]=useState<Game|null>(null);
  const [error,setError]=useState("");
  const [index,setIndex]=useState(0);
  const [choice,setChoice]=useState<number|null>(null);
  const [score,setScore]=useState(0);
  const [done,setDone]=useState(false);
  useEffect(()=>{fetch(`/api/study-games/${encodeURIComponent(slug)}`).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load this game.");return d.game as Game;}).then(setGame).catch(e=>setError(e instanceof Error?e.message:"Could not load this game."));},[slug]);
  function next(){if(!game||choice===null)return;const nextScore=score+(choice===game.questions[index].answerIndex?1:0);setScore(nextScore);if(index===game.questions.length-1)setDone(true);else{setIndex(i=>i+1);setChoice(null);}}
  function reset(){setIndex(0);setChoice(null);setScore(0);setDone(false);}
  return <main className="min-h-screen px-5 py-8"><div className="mx-auto max-w-2xl"><a href="/study-games" className="inline-flex items-center gap-2 text-sm text-white/55"><ArrowLeft size={16}/> Back to Game Studio</a>{error?<div className="glass mt-8 rounded-3xl p-8 text-center"><h1 className="font-display text-2xl font-semibold">Game unavailable</h1><p className="mt-3 text-sm text-white/50">{error}</p></div>:!game?<div className="glass mt-8 rounded-3xl p-8 text-sm text-white/50">Loading study game…</div>:!Array.isArray(game.questions)?<div className="glass mt-8 rounded-3xl p-6 md:p-9"><p className="text-xs uppercase tracking-[.18em] text-orange-300">{game.subject} · {game.language}</p><h1 className="font-display mt-3 text-3xl font-semibold">{game.title}</h1><p className="mt-2 text-sm text-white/45">{game.description}</p><iframe title="Published AI learning game" sandbox="allow-scripts" referrerPolicy="no-referrer" className="mt-6 h-[720px] w-full rounded-xl border border-white/10 bg-white" srcDoc={(game.questions as HtmlGame).html}/></div>:<div className="glass mt-8 rounded-3xl p-6 md:p-9">{done?<div className="py-10 text-center"><Trophy size={44} className="mx-auto text-orange-200"/><h1 className="font-display mt-5 text-3xl font-semibold">Challenge complete</h1><p className="mt-3 text-white/55">You scored {score} out of {game.questions.length}.</p><button onClick={reset} className="mt-7 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black"><RotateCcw className="mr-2 inline" size={15}/> Play again</button></div>:<><p className="text-xs uppercase tracking-[.18em] text-orange-300">{game.subject} · {game.language}</p><h1 className="font-display mt-3 text-3xl font-semibold">{game.title}</h1><p className="mt-2 text-sm text-white/45">{game.description}</p><div className="mt-8 flex items-center justify-between text-xs text-white/45"><span>{game.topic}</span><span>{index+1} / {game.questions.length}</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-orange-300" style={{width:`${((index+1)/game.questions.length)*100}%`}}/></div><h2 className="font-display mt-8 text-xl font-semibold leading-8">{game.questions[index].prompt}</h2><div className="mt-5 space-y-3">{game.questions[index].options.map((option,i)=><button key={i} onClick={()=>choice===null&&setChoice(i)} className={`w-full rounded-xl border p-4 text-left text-sm ${choice===i?"border-orange-300/50 bg-orange-300/10":"border-white/10 bg-white/[.025]"}`}>{String.fromCharCode(65+i)}. {option}</button>)}</div>{choice!==null&&<div className="mt-5 rounded-xl border border-white/10 bg-white/[.04] p-4 text-sm leading-6 text-white/65"><strong className="text-orange-200">{choice===game.questions[index].answerIndex?"Correct!":"Not quite."}</strong> {game.questions[index].explanation}</div>}<button disabled={choice===null} onClick={next} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-semibold text-black disabled:opacity-30">{index===game.questions.length-1?"Finish game":"Next question"} <ArrowRight size={16}/></button></>}</div>}</div></main>;
}
