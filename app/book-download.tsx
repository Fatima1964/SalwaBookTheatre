import {pages} from "./book";
import {Icon} from "./icons";

export function BookDownload() {
  return <div className="book-download">
    <a className="button green" href="/downloads/the-dangerous-forest-a4.pdf"
      download="The-Dangerous-Forest-Salwa-Salla-A4.pdf" aria-describedby="download-details">
      <Icon name="download" size={18}/>Download storybook PDF
    </a>
    <span id="download-details">A4 portrait · {pages.length + 1} pages</span>
  </div>;
}
