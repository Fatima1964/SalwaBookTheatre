"use client";
import {useState,useRef,useEffect,useCallback} from "react";
import {isStoryPage, pages} from "./book";
import {Icon} from "./icons";
import {ChapterPreview,ForestScene,SceneControl,useForestMotion} from "./forest-scene";
import {Flipbook} from "./flipbook";
import {BookDownload} from "./book-download";
import {Recorder} from "./recorder";
import {AuthorAccess} from "./author-access";

type Tracks = Record<number,string>;
type Mode = "cover"|"read"|"studio"|"listen"|"flipbook";
type View = {mode:Mode,page:number};
function fromHash():View {
  if(location.hash==="#flipbook") return {mode:"flipbook",page:1};
  const match=location.hash.match(/^#(read|studio|listen|flipbook)\/([0-9]+)$/);
  return match && isStoryPage(match[2]) ? {mode:match[1] as Mode,page:Number(match[2])}:{mode:"cover",page:2};
}
function Brand(){return <><span className="mark"><Icon name="book" size={23}/></span><span className="brand-text">Storybook <i>Reciter</i></span></>;}
export default function Home(){
  const motion = useForestMotion();
  const [enlarged,setEnlarged] = useState(false);
  const [preview,setPreview] = useState<string|null>(null);
  const [view,setView]=useState<View>({mode:"cover",page:2});
  const [tracks,setTracks]=useState<Tracks>({});
  const [editable,setEditable]=useState<boolean|null>(null);
  const [codeAccess,setCodeAccess]=useState(false);
  const [loadError,setLoadError]=useState(false);
  const [large,setLarge]=useState(false);
  const [locked,setLocked]=useState(false);
  const [alert,setAlert]=useState("");
  const lockedRef=useRef(false);
  const currentHash=useRef("");
  const titleRef=useRef<HTMLHeadingElement>(null);
  const illustration=useRef<HTMLDialogElement>(null);
  const setLock=useCallback((value:boolean)=>{lockedRef.current=value;setLocked(value);if(!value)setAlert("");},[]);
  const refresh=useCallback(async ()=>{
    try{const response=await fetch("/api/narration",{cache:"no-store"}); if(!response.ok)throw Error();
      const info=await response.json() as {tracks:Tracks,editable:boolean,authorAccess?:string};setCodeAccess(info.authorAccess==="code");setTracks(info.tracks);setEditable(info.editable);setLoadError(false);
    }catch{setLoadError(true);}
  },[]);
  useEffect(()=>{
    let initial=true;
    function apply(){
      if(lockedRef.current&&location.hash!==currentHash.current){
        history.replaceState(null,"",currentHash.current||location.pathname);
        setAlert("Finish your recording, then save or discard your take before turning the page.");return;
      }
      const withinFlipbook=currentHash.current.startsWith("#flipbook") && location.hash.startsWith("#flipbook");
      currentHash.current=location.hash;
      illustration.current?.close();setEnlarged(false);setPreview(null);
      const route=fromHash();setView(route);setAlert("");
      const anchor=location.hash==="#pages";
      if(anchor)requestAnimationFrame(()=>document.getElementById("pages")?.scrollIntoView());
      else if(!initial && !withinFlipbook){window.scrollTo(0,0);requestAnimationFrame(()=>titleRef.current?.focus({preventScroll:true}));}
      initial=false;
    }
    apply();refresh();
    try{setLarge(localStorage.getItem("forest-large-type")==="true");}catch{}
    const unload=(e:BeforeUnloadEvent)=>{if(lockedRef.current){e.preventDefault();e.returnValue="";}};
    window.addEventListener("hashchange",apply);window.addEventListener("beforeunload",unload);
    return ()=>{window.removeEventListener("hashchange",apply);window.removeEventListener("beforeunload",unload);};
  },[refresh]);
  const {mode,page}=view;
  const pageIndex = pages.findIndex(scene => scene.number === page);
  const scene = pages[pageIndex];
  const previousPage = pages[pageIndex - 1];
  const nextPage = pages[pageIndex + 1];
  const firstMissing=pages.find(p=>!tracks[p.number])?.number||2;
  const allRecorded=pages.every(p=>tracks[p.number]);
  const studio=mode==="studio";
  const pageUrl=(n:number)=>"#"+(studio?"studio":"read")+"/"+n;
  function toggleText(){setLarge(!large);try{localStorage.setItem("forest-large-type",String(!large));}catch{}}
  function stopNavigation(e:React.MouseEvent<HTMLElement>){
    if(lockedRef.current && (e.target as HTMLElement).closest("a[href^='#']")){e.preventDefault();setAlert("Finish your recording, then save or discard your take before turning the page.");}
  }
  if(mode==="flipbook") return <Flipbook page={page} tracks={tracks} motion={motion}/>;
  return <div className="site" onClickCapture={stopNavigation}>
    <a className="skip" href="#main" onClick={e=>{e.preventDefault();document.getElementById("main")?.focus();}}>Skip to story</a>
    <header className="mast"><div className="shell mast-inner">
      <a className="brand" href="#cover" aria-label="Storybook Reciter home"><Brand/></a>
      <nav aria-label="Main navigation"><a href="#pages" className="nav-pages"><Icon name="pages" size={16}/><span>Story pages</span></a><a className={"studio-link"+(studio?" selected":"")} href={"#studio/"+(mode==="cover"?firstMissing:page)}><Icon name="mic" size={17}/><span>Author studio</span></a></nav>
    </div></header>
    <main className="shell" id="main" tabIndex={-1}>
    {mode==="cover"?<>
      <section className="hero" aria-labelledby="book-title">
        <ForestScene key="cover" art="cover" className="cover-art" alt="A brown bear walks by a forest stream beneath a golden moon." motion={motion} priority/>
        <div className="hero-shade"></div>
        <div className="cover-playback"><SceneControl motion={motion}/></div>
        <div className="hero-copy"><div className="eyebrow hero-kicker"><span className="kicker-rule"></span>Illustrated storybook</div>
          <h1 id="book-title" ref={titleRef} tabIndex={-1}>The Dangerous<br/><em>Forest</em></h1>
          <div className="cover-byline">
            <img src="/art/salwa-salla-monogram.svg" width="38" height="38" alt="" />
            <span><i>by</i> Salwa Salla</span>
          </div>
          <p>A soccer ball rolls into the woods. Alex follows it, and a game with friends turns into a forest adventure.</p>
          <div className="hero-actions"><a className="button gold" href="#read/2"><Icon name="book"/>Open storybook</a>
            <a className="button flipbook-option" href="#flipbook"><Icon name="layers"/>Open as a flipbook</a>
            {allRecorded?<a className="hero-secondary" href="#listen/2"><Icon name="headphones" size={18}/>Listen to story</a>:<a className="hero-secondary" href={"#studio/"+firstMissing}><Icon name="mic" size={18}/>Record narration</a>}</div>
        </div>
      </section>
      <section id="pages" className="contents" aria-labelledby="contents-title">
        <div className="contents-header"><div><p className="section-kicker"><span></span>Contents</p><h2 id="contents-title">Inside the book</h2></div>
        <span className="count"><Icon name="layers" size={17}/>{pages.length} story pages</span></div>
        <div className="card-grid">{pages.map(s=><a className="scene-card" href={"#read/"+s.number} key={s.number}
          onPointerEnter={e=>{if(e.pointerType==="mouse") setPreview(s.art);}} onPointerLeave={()=>setPreview(null)}
          onFocus={()=>setPreview(s.art)} onBlur={()=>setPreview(null)}>
          <div className="card-art"><img src={"/art/"+s.art+".webp"} alt={s.alt}/>
            {motion.enabled && preview===s.art && <ChapterPreview key={s.art} art={s.art}/>}</div>
          <div className="card-copy"><span>Page {s.number}</span><h3>{s.title}</h3></div>
        </a>)}</div>
      </section>
    </>:<>
      <div className="reader-tools"><a className="return-link" href="#cover"><Icon name="book" size={17}/>Book cover</a>
        {!studio && <a className="return-link flipbook-switch" href={"#flipbook/"+page}><Icon name="layers" size={17}/>Flipbook view</a>}
        <button className="text-size" aria-pressed={large} onClick={toggleText}><span aria-hidden="true">Aa</span>{large?"Standard text":"Larger text"}</button></div>
      <section className="spread" aria-labelledby="scene-title">
        <div className="spread-art">{studio || enlarged ? <img src={"/art/"+scene.art+".webp"} alt={scene.alt}/> :
          <ForestScene key={scene.art} art={scene.art} alt={scene.alt} motion={motion}/>}
          {!studio && !enlarged && <div className="spread-playback"><SceneControl motion={motion}/></div>}
          <button className="enlarge" aria-label="Enlarge illustration" onClick={()=>{illustration.current?.showModal();setEnlarged(true);}}><Icon name="expand" size={18}/></button></div>
        <article className="paper">
          <p className="section-kicker"><span></span>{studio?"Author studio":"The Dangerous Forest"}<b>·</b>Page {page}</p>
          <h1 id="scene-title" ref={titleRef} tabIndex={-1}>{scene.title}</h1>
          <div className={"prose"+(large?" large":"")}>{scene.paragraphs.map(p=><p key={p}>{p}</p>)}</div>
          {!studio && <div className="reader-audio">{tracks[page]?<><div className="audio-label"><Icon name="headphones" size={18}/>Author’s narration</div>
            <audio key={page+"-"+tracks[page]} aria-label={"Listen to page "+page} controls preload="metadata" autoPlay={mode==="listen"} src={"/api/narration/"+page+"?v="+tracks[page]} onEnded={()=>{if(mode==="listen" && nextPage && tracks[nextPage.number]) location.hash="listen/"+nextPage.number;}}/></>:editable!==false&&<a className="record-page" href={"#studio/"+page}><Icon name="mic" size={17}/>Record this page</a>}</div>}
          {studio && (editable===false && codeAccess ? <AuthorAccess refresh={refresh}/> : editable===false?<p className="feedback">Sign in with the author’s account to record this book.</p>:<Recorder key={page} page={page} revision={tracks[page]} saved={rev=>setTracks(prev=>({...prev,[page]:rev}))} lock={setLock} refresh={refresh}/>)}
          {loadError&&<div className="feedback">Saved narration could not be loaded. <button className="text-button" onClick={refresh}>Try again</button></div>}
          {alert&&<p className="feedback" role="status">{alert}</p>}
          {!nextPage && <BookDownload/>}
        </article>
      </section>
      <div className="turns">
        <a href={previousPage ? pageUrl(previousPage.number) : "#cover"} className="button outline"><Icon name="back" size={17}/>{previousPage ? "Previous page" : "Cover"}</a>
        <div className="page-dots" aria-label="Choose a story page">{pages.map(p=><a key={p.number} href={pageUrl(p.number)} aria-current={p.number===page?"page":undefined} aria-label={"Page "+p.number}><span/></a>)}</div>
        <a href={nextPage ? pageUrl(nextPage.number) : "#pages"} className="button green">{nextPage ? "Next page" : "Book contents"}<Icon name={nextPage ? "next" : "pages"} size={17}/></a>
      </div>
      {studio&&<p className="progress-note">{pages.filter(p => tracks[p.number]).length} of {pages.length} pages recorded</p>}
      <dialog ref={illustration} className="lightbox" aria-label="Enlarged illustration" onClose={()=>setEnlarged(false)} onClick={e=>{if(e.target===illustration.current)illustration.current.close();}}>
        <div>{enlarged && !studio ? <ForestScene key={scene.art} art={scene.art} alt={scene.alt} motion={motion}/> :
          <img src={"/art/"+scene.art+".webp"} alt={scene.alt}/>}
          {enlarged && !studio && <div className="lightbox-playback"><SceneControl motion={motion}/></div>}
          <button aria-label="Close illustration" onClick={()=>illustration.current?.close()}><Icon name="close"/></button></div></dialog>
    </>}
    </main>
    <footer className="shell"><span><Icon name="book" size={16}/>Storybook Reciter</span><span>The Dangerous Forest</span></footer>
    {locked&&alert&&<div className="live-alert" role="status">{alert}</div>}
  </div>;
}
