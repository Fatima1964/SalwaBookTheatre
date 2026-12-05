"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

type Draft = {blob:Blob, url:string};
type Phase = "idle"|"permission"|"recording"|"saving";
export function Recorder({page, revision, saved, lock, refresh}: {page:number, revision?:string, saved:(revision:string)=>void, lock:(locked:boolean)=>void, refresh:()=>Promise<void>}) {
  const [phase,setPhase] = useState<Phase>("idle");
  const [draft,setDraft] = useState<Draft|null>(null);
  const [seconds,setSeconds] = useState(0);
  const [message,setMessage] = useState("");
  const active = useRef<MediaRecorder|null>(null);
  const stream = useRef<MediaStream|null>(null);
  const mounted = useRef(true);
  const startTime=useRef(0);
  const playback=useRef<HTMLAudioElement>(null);
  function release() {stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;}
  useEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false; if(active.current?.state==="recording")active.current.stop();release();lock(false);};
  },[lock]);
  useEffect(()=>()=>{if(draft) URL.revokeObjectURL(draft.url);},[draft]);
  useEffect(()=>{lock(phase!=="idle" || Boolean(draft));},[phase,draft,lock]);
  useEffect(()=>{
    if(phase!=="recording")return;
    const id=setInterval(()=>setSeconds(Math.floor((Date.now()-startTime.current)/1000)),250);
    return ()=>clearInterval(id);
  },[phase]);

  async function start() {
    if(phase!=="idle")return;
    if(!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder==="undefined") {
      setMessage("Open the website in a new browser tab to use the microphone. You can also import an audio file.");return;
    }
    playback.current?.pause();setMessage("");setPhase("permission");lock(true);
    try{
      const mic=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!mounted.current){mic.getTracks().forEach(t=>t.stop());return;}
      stream.current=mic;
      const mime=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus"].find(m=>MediaRecorder.isTypeSupported(m));
      const recorder=new MediaRecorder(mic,mime?{mimeType:mime}:undefined);
      active.current=recorder;
      const chunks:BlobPart[]=[];
      recorder.ondataavailable=e=>{if(e.data.size) chunks.push(e.data);};
      recorder.onstop=()=>{
        release();active.current=null;
        if(!mounted.current)return;
        const clip=new Blob(chunks,{type:recorder.mimeType || mime || "audio/webm"});
        if(clip.size){setDraft({blob:clip,url:URL.createObjectURL(clip)});setMessage("Listen to your take, then save it to this page.");}
        else setMessage("No sound file was captured. Please try again.");
        setPhase("idle");
      };
      recorder.onerror=()=>{release();if(mounted.current){setPhase("idle");setMessage("The microphone disconnected. Please try again.");}};
      setSeconds(0);startTime.current=Date.now();recorder.start(500);setPhase("recording");
    }catch(err){
      release();if(!mounted.current)return;setPhase("idle");
      const code=(err as DOMException).name;
      setMessage(code==="NotAllowedError"?"Microphone access was blocked. Allow the microphone in your browser’s site settings and try again, or import an audio file.":code==="NotFoundError"?"No microphone was found. Connect one or import an audio file.":"The microphone is unavailable. Try again or import an audio file.");
    }
  }
  async function save() {
    if(!draft || phase!=="idle")return;
    playback.current?.pause();setPhase("saving");setMessage("");
    try {
      const response=await fetch("/api/narration/"+page,{method:"PUT", headers:{"Content-Type":draft.blob.type || "audio/webm",...(revision?{"X-Recording-Revision":revision}:{})},body:draft.blob});
      const data=await response.json() as {error?:string, revision?:string};
      if(!response.ok){
        if(response.status===409)await refresh();
        throw Error(data.error || "Please try saving again.");
      }
      if(!data.revision)throw Error("The save could not be verified.");
      saved(data.revision);setDraft(null);setMessage("Narration saved to this page.");
    } catch(err) {setMessage((err as Error).message+" Your take is still here.");}
    finally {setPhase("idle");}
  }
  return <section className="recorder" aria-label="Page recording">
    <div className="rec-title"><Icon name="mic" size={20}/><h3>Page narration</h3></div>
    <p className="help">{draft?"Your new take":revision?"Saved author recording":"Read the story text aloud after pressing Record."}</p>
    {(draft||revision)&&<audio key={draft?.url||revision} ref={playback} controls preload="metadata" aria-label="Listen to page narration" src={draft?.url||("/api/narration/"+page+"?v="+revision)} />}
    <div className="rec-actions">
      {phase==="recording"?<button className="button green" onClick={()=>{if(active.current?.state==="recording")active.current.stop();}}><Icon name="stop" size={14}/>Stop recording <span>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,"0")}</span></button>
      :<button className="button green" onClick={start} disabled={phase!=="idle"}><Icon name="mic" size={17}/>{phase==="permission"?"Waiting for microphone…":draft||revision?"Record again":"Record"}</button>}
      {draft && phase==="idle" && <><button className="button pale" onClick={save}><Icon name="check" size={17}/>Save narration</button><button className="text-button" onClick={()=>{setDraft(null);setMessage("Take discarded.");}}>Discard take</button></>}
      {phase==="saving"&&<span role="status">Saving…</span>}
      {phase==="idle"&&!draft && <label className="import">Import audio<input type="file" accept="audio/*,.m4a" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(!f)return;if(f.size>15*1024*1024){setMessage("Choose an audio file smaller than 15 MB.");return;}const t=f.type||(/\.m4a$/i.test(f.name)?"audio/mp4":"");if(!t){setMessage("Choose an MP3, M4A, WAV, Ogg, or WebM audio file.");return;}const b=new Blob([f],{type:t});setDraft({blob:b,url:URL.createObjectURL(b)});setMessage("Listen to your take, then save it to this page.");}}/></label>}
    </div>
    {message&&<p className="feedback" role="status">{message}</p>}
  </section>;
}
