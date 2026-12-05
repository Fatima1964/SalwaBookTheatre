"use client";

import {useEffect, useRef, useState} from "react";
import {pages} from "./book";
import {ForestScene, SceneControl, type ForestMotion} from "./forest-scene";
import {BookDownload} from "./book-download";
import {Icon} from "./icons";
import "./flipbook.css";

const lastPage = pages[pages.length - 1].number;
const flipUrl = (page: number) => page === 1 ? "#flipbook" : "#flipbook/" + page;
type Side = "left" | "right" | "single";
type Turn = {from: number; to: number};

function Cover({motion}: {motion?: ForestMotion}) {
  return <div className="fb-hardcover">
    {motion ? <ForestScene art="cover" className="fb-cover-art" alt="A bear walks beside a forest stream under the golden moon." motion={motion}/> :
      <img className="fb-cover-art" src="/art/cover.webp" alt="A bear walks beside a forest stream under the golden moon."/>}
    <div className="fb-cover-frame" aria-hidden="true"/>
    <h1 className="fb-cover-title">The Dangerous <em>Forest</em></h1>
    <div className="fb-credit">
      <img src="/art/salwa-salla-monogram.svg" width="35" height="35" alt=""/>
      <span><i>by</i> Salwa Salla</span>
    </div>
  </div>;
}

function PageFace({page, side, motion}: {page: number; side: Side; motion?: ForestMotion}) {
  if (page === 1) return side === "left" ? null : <Cover motion={motion}/>;
  const scene = pages.find(p => p.number === page)!;
  return <div className={"fb-paper fb-" + side}>
    <div className="fb-running" aria-hidden="true"><span>{side === "left" ? "Salwa Salla" : "The Dangerous Forest"}</span></div>
    {side !== "right" && <div className="fb-plate">
      {motion ? <ForestScene key={scene.art} art={scene.art} alt={scene.alt} motion={motion}/> :
        <img src={"/art/" + scene.art + ".webp"} alt={scene.alt} draggable={false}/>}
    </div>}
    {side !== "left" && <div className="fb-story">
      <h2>{scene.title}</h2>
      <div className="fb-title-rule" aria-hidden="true"><i/></div>
      {scene.paragraphs.map(p => <p key={p}>{p}</p>)}
      {page === lastPage && <div className="fb-ending">The End</div>}
    </div>}
    <div className="fb-folio" aria-hidden="true">
      {side === "left" ? <Icon name="leaf" size={16}/> : <span>{page}</span>}
    </div>
  </div>;
}

export function Flipbook({page, tracks, motion}: {page: number; tracks: Record<number,string>; motion: ForestMotion}) {
  const root = useRef<HTMLElement>(null);
  const swipe = useRef<{x: number; y: number} | null>(null);
  const cancelClick = useRef(false);
  const desk = useRef<HTMLDivElement>(null);
  const [single, setSingle] = useState(false);
  const [full, setFull] = useState(false);
  const [supportsFull, setSupportsFull] = useState(false);
  const [fullError, setFullError] = useState("");
  const [turn, setTurn] = useState<Turn | null>(null);
  const [shown, setShown] = useState(page);
  if (page !== shown) {
    setShown(page);
    setTurn({from: shown, to: page});
  }

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 759px)");
    function resize() { setSingle(mq.matches); setTurn(null); }
    function onFullscreen() { setFull(document.fullscreenElement === root.current); }
    resize();
    setSupportsFull(Boolean(document.fullscreenEnabled && root.current?.requestFullscreen));
    root.current?.focus({preventScroll:true});
    mq.addEventListener("change", resize);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      mq.removeEventListener("change", resize);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, []);

  useEffect(() => {
    if (!turn) return;
    const table = desk.current;
    if (table && window.matchMedia("(max-width: 759px)").matches && table.getBoundingClientRect().top < -40) {
      table.scrollIntoView({block:"start", behavior:"instant"});
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTurn(null); return;
    }
    const timer = window.setTimeout(() => setTurn(null), 850);
    return () => window.clearTimeout(timer);
  }, [turn]);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
          (e.target instanceof Element && e.target.closest("input,textarea,select,audio,[contenteditable=true]"))) return;
      const hash = location.hash.match(/^#flipbook(?:\/(\d+))?$/);
      if (!hash) return;
      const current = Number(hash[1] || 1);
      const target = e.key === "ArrowRight" ? current + 1 : e.key === "ArrowLeft" ? current - 1 : undefined;
      if (target && target >= 1 && target <= lastPage) {
        e.preventDefault(); location.hash = flipUrl(target);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    for (const neighbor of pages.filter(scene => Math.abs(scene.number - page) === 1)) {
      const image = new Image();
      image.src = "/art/" + neighbor.art + ".webp";
    }
  }, [page]);

  async function toggleFull() {
    try {
      setFullError("");
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.current?.requestFullscreen();
    } catch { setFullError("Full screen is unavailable in this window."); }
  }

  const forward = Boolean(turn && turn.to > turn.from);
  const left = turn && forward ? turn.from : page;
  const right = turn && !forward ? turn.from : page;
  const side = forward ? "right" : "left";
  const scene = pages.find(p => p.number === page);
  const name = scene ? "Page " + page + " · " + scene.title : "Front cover";
  function corner(destination: number, back = false) {
    return <a href={flipUrl(destination)} className={"fb-corner" + (back ? " fb-corner-left" : "")}
      aria-label={back ? "Turn back one page" : "Turn the page"}><span/></a>;
  }

  return <main ref={root} className="fb-room" id="main" tabIndex={-1} aria-label="The Dangerous Forest flipbook">
    <header className="fb-toolbar">
      <a href={page === 1 ? "#cover" : "#read/" + page}><Icon name="back" size={17}/>Standard view</a>
      <span className="fb-toolbar-title">The Dangerous Forest</span>
      <div className="fb-actions"><SceneControl motion={motion} disabled={!!turn}/>
      {supportsFull && <button type="button" aria-pressed={full} onClick={toggleFull}>
        <Icon name={full ? "close" : "expand"} size={17}/>{full ? "Exit full screen" : "Full screen"}
      </button>}</div>
    </header>
    {fullError && <p role="status" className="fb-status">{fullError}</p>}
    <div ref={desk} className="fb-desk">
      <div className={"fb-volume" + (page === 1 ? " fb-closed" : "") + (single ? " fb-mobile" : "")}
        onPointerDown={e => {
          cancelClick.current = false;
          if (e.isPrimary && e.button === 0) swipe.current = {x:e.clientX, y:e.clientY};
        }}
        onClickCapture={e => {
          if (cancelClick.current && e.detail > 0) { e.preventDefault(); cancelClick.current = false; }
        }}
        onPointerCancel={() => {swipe.current = null;}}
        onPointerUp={e => {
          const start = swipe.current; swipe.current = null;
          if (!start || !e.isPrimary) return;
          const dx = e.clientX - start.x, dy = e.clientY - start.y;
          if (Math.abs(dx) < 52 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
          const dest = page + (dx < 0 ? 1 : -1);
          if (dest >= 1 && dest <= lastPage) { cancelClick.current = true; location.hash = flipUrl(dest); }
        }}>
        {turn && !single && <div className="fb-sizing" aria-hidden="true"><PageFace page={Math.max(page, pages[0].number)} side="right"/></div>}
        {!single && <div className={"fb-base fb-base-left" + (left === 1 ? " fb-empty" : "")}
          aria-hidden={!!turn}><PageFace page={left} side="left" motion={turn ? undefined : motion}/></div>}
        <div className={"fb-base fb-base-right" + (page === 1 && !turn ? " fb-front" : "")} aria-hidden={!!turn}>
          <PageFace page={single ? page : right} side={single ? "single" : "right"} motion={turn ? undefined : motion}/>
        </div>
        {turn && <div key={turn.from + "-" + turn.to} className={"fb-leaf " + (forward ? "fb-forward" : "fb-backward")}
          aria-hidden="true" onAnimationEnd={e => {if (e.target === e.currentTarget) setTurn(null);}}>
          <div className="fb-surface fb-obverse"><PageFace page={turn.from} side={single ? "single" : side}/></div>
          {!single && <div className="fb-surface fb-reverse"><PageFace page={turn.to} side={forward ? "left" : "right"}/></div>}
        </div>}
        {page === 1 ? <a className="fb-open-cover" href={flipUrl(2)} aria-label="Open the front cover"/> : <>
          {corner(page - 1, true)}{page < lastPage && corner(page + 1)}
        </>}
      </div>
    </div>
    <div className="fb-controls">
      <nav className="fb-turns" aria-label="Turn book pages">
        {page > 1 ? <a href={flipUrl(page - 1)}><Icon name="back" size={17}/>Previous</a> : <span/>}
        <span className="fb-progress" role="status" aria-label={name}>{page === 1 ? "Front cover" : "Page " + page + " of " + lastPage}</span>
        {page < lastPage ? <a className="fb-next" href={flipUrl(page + 1)}>{page === 1 ? "Open book" : "Next"}<Icon name="next" size={17}/></a> :
          <a className="fb-next" href={flipUrl(1)}>Front cover<Icon name="book" size={17}/></a>}
      </nav>
      {tracks[page] && <div className="fb-audio"><label htmlFor="fb-narration"><Icon name="headphones" size={17}/>Salwa’s narration</label>
        <audio key={page + "-" + tracks[page]} id="fb-narration" controls preload="metadata" src={"/api/narration/" + page + "?v=" + encodeURIComponent(tracks[page])}/></div>}
      {page === lastPage && <BookDownload/>}
    </div>
  </main>;
}
