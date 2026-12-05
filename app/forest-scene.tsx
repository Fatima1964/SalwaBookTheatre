"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {Icon} from "./icons";

type Phase = "ready" | "playing" | "ended" | "blocked" | "error";
const preferenceKey = "forest-scene-motion";

export function useForestMotion() {
  const player = useRef<HTMLVideoElement>(null);
  const bookmark = useRef<{clip: string; time: number} | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [phase, setPhase] = useState<Phase>("ready");
  const preference = useRef<boolean | null>(null);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    try {
      const saved = localStorage.getItem(preferenceKey);
      if (saved === "on" || saved === "off") preference.current = saved === "on";
    } catch {}
    const apply = () => setEnabled(preference.current ?? !media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  const report = useCallback((video: HTMLVideoElement, value: Phase) => {
    if (player.current === video) setPhase(value);
  }, []);

  function toggle() {
    const video = player.current;
    if (!video) return;
    const play = !enabled || video.ended || phase === "blocked" || phase === "error";
    preference.current = play;
    setEnabled(play);
    try { localStorage.setItem(preferenceKey, play ? "on" : "off"); } catch {}
    if (!play) {
      video.pause();
      return;
    }
    if (!video.hasAttribute("src")) video.src = video.dataset.clip!;
    if (video.error) video.load();
    if (video.ended) video.currentTime = 0;
    setPhase("ready");
    video.play().catch(error => {
      if (error.name !== "AbortError") report(video, "blocked");
    });
  }
  return {player, bookmark, enabled, phase, report, toggle};
}

export type ForestMotion = ReturnType<typeof useForestMotion>;
export function SceneControl({motion, disabled = false}: {motion: ForestMotion; disabled?: boolean}) {
  const {enabled, phase} = motion;
  const replay = enabled && phase === "ended";
  const pause = enabled && (phase === "ready" || phase === "playing");
  const label = phase === "error" ? "Retry scene" : replay ? "Replay scene" : pause ? "Pause scene" : "Play scene";
  return <button type="button" className="scene-control" onClick={motion.toggle} disabled={disabled}>
    <Icon name={replay ? "replay" : pause ? "pause" : "play"} size={16}/>{label}
  </button>;
}

type SceneProps = {art: string; alt: string; motion: ForestMotion; className?: string; priority?: boolean};
export function ForestScene({art, alt, motion, className = "", priority = false}: SceneProps) {
  const {player, bookmark, enabled, report} = motion;
  const restoring = useRef(false);
  const [showFilm, setShowFilm] = useState(false);
  const clip = "/motion/" + art + ".mp4";

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    setShowFilm(false);
    report(video, "ready");
    const saved = bookmark.current;
    bookmark.current = null;
    restoring.current = saved?.clip === clip && saved.time > 0;
    function seek() {
      if (video && saved) video.currentTime = Math.min(saved.time, video.duration);
    }
    function restored() {
      restoring.current = false;
      setShowFilm(true);
      if (video?.ended) report(video, "ended");
    }
    if (restoring.current) {
      video.addEventListener("loadedmetadata", seek, {once:true});
      video.addEventListener("seeked", restored, {once:true});
      video.src = clip;
      video.preload = "auto";
    }
    return () => {
      video.removeEventListener("loadedmetadata", seek);
      video.removeEventListener("seeked", restored);
      if (!video.error && video.currentTime > 0) bookmark.current = {clip, time:video.currentTime};
      restoring.current = false;
    };
  }, [bookmark, clip, player, report]);

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    let visible = false;
    let watching = true;
    function sync() {
      if (!video) return;
      if (!enabled || !visible || document.hidden) { video.pause(); return; }
      if (restoring.current || video.ended || video.error) return;
      if (!video.hasAttribute("src")) video.src = clip;
      video.play().catch(error => {
        if (watching && error.name !== "AbortError") report(video, "blocked");
      });
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(video);
    video.addEventListener("seeked", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      watching = false;
      observer.disconnect();
      video.removeEventListener("seeked", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [clip, enabled, player, report]);

  return <span className={"forest-scene " + className}>
    <img src={"/art/" + art + ".webp"} alt={alt} draggable={false} fetchPriority={priority ? "high" : undefined}/>
    <video key={clip} ref={player} data-clip={clip} data-visible={showFilm} muted playsInline
      preload="none" aria-hidden="true"
      onPlaying={e => { setShowFilm(true); report(e.currentTarget, "playing"); }}
      onEnded={e => report(e.currentTarget, "ended")}
      onError={e => { setShowFilm(false); report(e.currentTarget, "error"); }}/>
  </span>;
}

export function ChapterPreview({art}: {art: string}) {
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 220);
    return () => window.clearTimeout(timer);
  }, []);
  if (!ready) return null;
  return <video className="chapter-preview" src={"/motion/" + art + ".mp4"} data-visible={playing}
    autoPlay muted playsInline preload="none" aria-hidden="true" onPlaying={() => setPlaying(true)}
    onError={() => setPlaying(false)}/>;
}
