const paths = {
  book: <><path d="M3 4.5c3-1 6-.8 9 1.2 3-2 6-2.2 9-1.2v14c-3-1-6-.8-9 1.2-3-2-6-2.2-9-1.2z"/><path d="M12 6v13"/></>,
  mic: <><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 18v3.5M9 21.5h6"/></>,
  pages: <><rect x="3" y="3" width="7.5" height="7.5" rx="1.3"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.3"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.3"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.3"/></>,
  headphones: <><path d="M3 15v-3a9 9 0 0 1 18 0v3"/><rect x="3" y="12" width="4.5" height="8" rx="2"/><rect x="16.5" y="12" width="4.5" height="8" rx="2"/></>,
  leaf: <><path d="M4 20C2 11 7 4 20 3c2 12-6 17-13 15M4 21 15 9"/></>,
  layers: <><rect x="7" y="3" width="13" height="15" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h11"/></>,
  check: <path d="m4 12 5 5L20 6"/>,
  play: <path d="m8 4 12 8-12 8z"/>,
  pause: <path d="M8 5v14M16 5v14" strokeWidth="3"/>,
  replay: <><path d="M3 4v5h5"/><path d="M3.5 9a8.5 8.5 0 1 1-.1 6"/></>,
  stop: <rect x="5" y="5" width="14" height="14" rx="1" fill="currentColor"/>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></>,
  expand: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>,
  close: <path d="m5 5 14 14M19 5 5 19"/>,
  back: <path d="m15 5-7 7 7 7"/>,
  next: <path d="m9 5 7 7-7 7"/>
};
export function Icon({name, size=20}: {name:keyof typeof paths, size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
