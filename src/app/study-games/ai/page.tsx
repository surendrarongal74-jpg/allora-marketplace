"use client";

import { useState } from "react";
import { ArrowLeft, Download, Gamepad2, Rocket, Sparkles } from "lucide-react";

declare global { interface Window { ALLORA?: { auth?: { getAccessToken?: () => Promise<string | null> } } } }

export default function AIGameStudioPage() {
  const [title,setTitle]=useState("My AI study game");
  const [subject,setSubject]=useState("Science");
  const [language,setLanguage]=useState("English");
  const [prompt,setPrompt]=useState("");
  const [html,setHtml]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [saving,setSaving]=useState(false);
  async function token(){return await window.ALLORA?.auth?.getAccessToken?.() || null;}
  async function generate(){
    if(prompt.trim().length<12){setNotice("Describe the game and what it should teach (at least 12 characters).");return;}
    setBusy(true);setNotice("");
    try{
      const access=await token();
      if(!access){setNotice("Sign in through ALLORA first. The host app must expose its access token through window.ALLORA.auth.getAccessToken().");return;}
      const response=await fetch("/api/study-games/generate",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+access},body:JSON.stringify({prompt,title,subject,language,slug:title.toLowerCase().replace(/[^a-z0-9]+/g,"-")})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"The AI game agent could not finish.");
      setHtml(data.html);setTitle(data.title||title);setNotice("Game generated. Game-Anything verification passed. Try the preview before publishing.");
    }catch(error){setNotice(error instanceof Error?error.message:"Generation failed.");}
    finally{setBusy(false);}
  }
  async function publish(){
    if(!html)return;
    setSaving(true);setNotice("");
    try{
      const access=await token();
      if(!access){setNotice("Sign in through ALLORA before publishing.");return;}
      const response=await fetch("/api/study-games",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+access},body:JSON.stringify({title,topic:prompt.slice(0,100),subject,description:"AI-generated interactive learning game.",language,questions:{format:"allora-html-game-v1",html}})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Could not submit this game.");
      setNotice("Submitted for moderation. It will be listed in the community library after approval.");
    }catch(error){setNotice(error instanceof Error?error.message:"Publishing failed.");}
    finally{setSaving(false);}
  }
  function exportGame(){
    const blob=new Blob([JSON.stringify({format:"allora-html-game-v1",engine:"HKUDS/Game-Anything",title,subject,language,prompt,html},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download=(title.toLowerCase().replace(/[^a-z0-9]+/g,"-")||"study-game")+".json";anchor.click();URL.revokeObjectURL(url);
  }
  return <main className="min-h-screen px-5 pb-20">
    <header className="mx-auto flex h-[72px] max-w-7xl items-center justify-between border-b border-white/10">
      <a href="/study-games" className="inline-flex items-center gap-2 text-sm text-white/55"><ArrowLeft size={16}/> Game Studio</a>
      <div className="flex items-center gap-2 font-semibold"><span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-orange-300 to-orange-600 text-black">A</span> ALLORA <span className="text-orange-300">AI Game Creator</span></div>
      <a href="https://github.com/HKUDS/Game-Anything" target="_blank" rel="noreferrer" className="text-xs text-white/45 hover:text-orange-200">Game-Anything ↗</a>
    </header>
    <section className="grid-bg mx-auto max-w-7xl py-12">
      <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-300/20 bg-orange-300/[.07] px-4 py-2 text-xs text-orange-200"><Sparkles size={14}/> AI-POWERED GAME GENERATION</p>
      <h1 className="font-display max-w-4xl text-4xl font-semibold tracking-[-.05em] md:text-6xl">Describe what you want to learn. <span className="gradient-text">Play what AI builds.</span></h1>
      <p className="mt-5 max-w-2xl text-sm leading-7 text-white/50">An AI coding agent uses the Game-Anything harness to create an original playable learning game, run its verification workflow and return a preview. This is more than a question template.</p>
    </section>
    <section className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[.85fr_1.15fr]">
      <div className="glass h-fit rounded-3xl p-5 md:p-7">
        <h2 className="font-display text-2xl font-semibold">Your game brief</h2>
        <p className="mt-2 text-xs leading-5 text-white/45">Describe the learner's goal, game mechanics, challenge and feedback. The agent will make design decisions and build the first playable version.</p>
        <label className="mb-2 mt-6 block text-xs text-white/50">Game title</label>
        <input value={title} onChange={e=>setTitle(e.target.value)} maxLength={90} className="w-full rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm outline-none"/>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div><label className="mb-2 block text-xs text-white/50">Subject</label><select value={subject} onChange={e=>setSubject(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#15151c] px-3 py-3 text-sm"><option>Science</option><option>Mathematics</option><option>Computer Science</option><option>History</option><option>Languages</option><option>Economics</option><option>Other</option></select></div>
          <div><label className="mb-2 block text-xs text-white/50">Language</label><select value={language} onChange={e=>setLanguage(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#15151c] px-3 py-3 text-sm">{["English","తెలుగు","हिन्दी","தமிழ்","ಕನ್ನಡ","বাংলা","मराठी"].map(x=><option key={x}>{x}</option>)}</select></div>
        </div>
        <label className="mb-2 mt-4 block text-xs text-white/50">What should the game teach?</label>
        <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} rows={9} maxLength={1800} placeholder="Example: Build a 2D space mission that teaches the phases of the Moon. The learner pilots a spacecraft around Earth, observes how sunlight illuminates the Moon, predicts the phase at different positions, and gets visual explanations. Include a few levels, clear controls, scoring and a replay mode." className="w-full rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm leading-6 outline-none focus:border-orange-300/50"/>
        <button onClick={generate} disabled={busy||prompt.trim().length<12} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-300 py-3.5 text-sm font-semibold text-black disabled:opacity-40">{busy?<><span className="animate-spin">◌</span> AI is building and verifying…</>:<><Rocket size={16}/> Generate playable game</>}</button>
        {notice&&<p role="status" className="mt-4 rounded-xl border border-white/10 bg-white/[.04] p-3 text-xs leading-5 text-white/70">{notice}</p>}
        {html&&<div className="mt-4 grid grid-cols-2 gap-2"><button onClick={exportGame} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-3 text-xs text-white/75"><Download size={14}/> Export game</button><button onClick={publish} disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl border border-orange-300/30 px-3 py-3 text-xs text-orange-200 disabled:opacity-40">{saving?"Submitting…":"Submit for review"}</button></div>}
      </div>
      <div className="glass rounded-3xl p-5 md:p-7">
        <div className="mb-4 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[.18em] text-orange-300">Playable preview</p><h2 className="font-display mt-2 text-2xl font-semibold">{html?title:"Your game will appear here"}</h2></div><Gamepad2 className="text-orange-200" size={24}/></div>
        {html?<iframe title="AI-generated learning game" sandbox="allow-scripts" referrerPolicy="no-referrer" className="h-[680px] w-full rounded-2xl border border-white/10 bg-white" srcDoc={html}/>:<div className="grid min-h-[420px] place-items-center rounded-2xl border border-dashed border-white/15 bg-white/[.02] p-8 text-center"><div><Gamepad2 className="mx-auto text-white/25" size={42}/><p className="mt-4 text-sm text-white/55">Your interactive game preview will load here.</p><p className="mt-2 text-xs text-white/30">Game generation may take a few minutes while the agent builds and verifies the project.</p></div></div>}
        <p className="mt-4 text-[11px] leading-5 text-white/35">Preview runs in a sandboxed iframe without same-origin access. Generated games are not published automatically; community submissions require ALLORA sign-in and moderator approval.</p>
      </div>
    </section>
  </main>;
}
