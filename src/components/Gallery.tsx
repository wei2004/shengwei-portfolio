import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Figure } from "../data";
import { ArrowIcon } from "./Icons";

/** A single image, clickable when it has `onOpen`. Wide slides and tall pages get a class so they are never cropped. */
export function Shot({ figure, onOpen, eager, label = "放大圖片：", current, copy }: {
  figure: Figure;
  onOpen?: () => void;
  eager?: boolean;
  label?: string;
  /** The thumbnail whose image is showing large. */
  current?: boolean;
  /** A repeat that keyboards and screen readers skip. */
  copy?: boolean;
}) {
  const image = (
    <img src={figure.src} alt={figure.alt} width={figure.width} height={figure.height} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} />
  );
  const shape = figure.height > figure.width ? " shot-tall" : figure.width / figure.height >= 1.7 ? " shot-slide" : "";
  return (
    <figure className={"shot" + shape} aria-hidden={copy || undefined}>
      {onOpen ? (
        <button type="button" className="shot-button" tabIndex={copy ? -1 : undefined} aria-current={current || undefined} onClick={onOpen} aria-label={label + figure.caption}>
          {image}
        </button>
      ) : image}
      {figure.caption && <figcaption>{figure.caption}</figcaption>}
    </figure>
  );
}

const NARROW = "(max-width: 760px)";
function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => {
    const query = window.matchMedia(NARROW);
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return narrow;
}

/**
 * One row of thumbnails that slides sideways (swipe, mouse drag or the two arrows) and loops.
 * The row is drawn three times; once it stops outside the middle set it jumps to the same spot inside it.
 */
function LoopingThumbs({ figures, shown, onPick }: { figures: Figure[]; shown: number; onPick: (i: number) => void }) {
  const n = figures.length;
  const row = useRef<HTMLDivElement>(null);
  const position = useRef(n); // index of the leftmost thumbnail, 0 to 3n - 1
  const touching = useRef(false);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const dragged = useRef(false);
  const timer = useRef(0);

  const left = (i: number) => {
    const items = row.current!.children;
    const first = items[0].getBoundingClientRect().left;
    return i * ((items[n].getBoundingClientRect().left - first) / n);
  };
  const scrollTo = (x: number, behavior: ScrollBehavior) => row.current!.scrollTo({ left: x, behavior });
  /** Back into the middle set without a visible change. */
  const recentre = () => {
    const shift = position.current < n ? n : position.current >= 2 * n ? -n : 0;
    if (!shift) return;
    position.current += shift;
    scrollTo(row.current!.scrollLeft + left(shift), "instant");
  };
  const settleSoon = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (!row.current || touching.current || drag.current) return;
      row.current.classList.remove("is-dragging");
      position.current = Math.round(row.current.scrollLeft / left(1));
      recentre();
    }, 140);
  };
  const go = (to: number) => {
    position.current = to;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo(left(to), calm ? "instant" : "smooth");
    settleSoon();
  };
  const step = (delta: number) => { recentre(); go(position.current + delta); };

  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => scrollTo(left(position.current), "instant"));
    observer.observe(row.current!);
    scrollTo(left(position.current), "instant");
    return () => { observer.disconnect(); window.clearTimeout(timer.current); };
  }, []);

  // Whatever is showing large stays in view in the row, also when the full-size viewer moved on.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const box = row.current!.getBoundingClientRect();
    const repeats = [...row.current!.children].map((el, i) => ({ i, at: el.getBoundingClientRect() })).filter(({ i }) => i % n === shown);
    if (repeats.some(({ at }) => at.left >= box.left - 2 && at.right <= box.right + 2)) return;
    const near = repeats.sort((a, b) => Math.abs(a.at.left - box.left) - Math.abs(b.at.left - box.left))[0];
    const back = near.at.right > box.right ? Math.max(0, Math.floor(box.width / near.at.width) - 1) : 0;
    go(near.i - back);
  }, [shown]);

  const release = () => {
    if (!drag.current) return;
    drag.current = null;
    if (dragged.current) go(Math.round(row.current!.scrollLeft / left(1)));
  };

  return (
    <div className="thumb-loop" role="group" aria-label="更多圖片，可左右滑動">
      <div
        ref={row}
        className="thumb-row"
        onScroll={settleSoon}
        onTouchStart={() => { touching.current = true; }}
        onTouchEnd={() => { touching.current = false; settleSoon(); }}
        onTouchCancel={() => { touching.current = false; settleSoon(); }}
        onPointerDown={e => {
          dragged.current = false;
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          recentre();
          drag.current = { x: e.clientX, left: row.current!.scrollLeft };
        }}
        onPointerMove={e => {
          if (!drag.current) return;
          const dx = e.clientX - drag.current.x;
          if (!dragged.current) {
            if (Math.abs(dx) < 6) return;
            dragged.current = true;
            row.current!.classList.add("is-dragging");
            row.current!.setPointerCapture(e.pointerId);
          }
          row.current!.scrollLeft = drag.current.left - dx;
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        onClickCapture={e => {
          // The end of a drag is not a click on the picture under the mouse.
          if (dragged.current) { e.preventDefault(); e.stopPropagation(); dragged.current = false; }
        }}
      >
        {[0, 1, 2].flatMap(set => figures.map((f, i) => (
          <Shot key={set + f.src} figure={f} copy={set !== 1} current={i === shown} label="看大圖：" onOpen={() => onPick(i)} />
        )))}
      </div>
      <button type="button" className="thumb-prev" onClick={() => step(-1)} aria-label="往左滑"><ArrowIcon /></button>
      <button type="button" className="thumb-next" onClick={() => step(1)} aria-label="往右滑"><ArrowIcon /></button>
    </div>
  );
}

/** One large image with every image as a small one below. A small image swaps the large one; the large one opens the full-size viewer. */
export function Gallery({ figures: source }: { figures: Figure[] }) {
  // Wide figures are slides; the first slide (or the one marked `lead`) shows first, photos follow.
  const ordered = [...source.filter(f => f.width / f.height >= 1.7), ...source.filter(f => f.width / f.height < 1.7)];
  const lead = source.find(f => f.lead) ?? ordered[0];
  const figures = [lead, ...ordered.filter(f => f !== lead)];

  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  const fits = useNarrow() ? 2 : 5; // thumbnails visible at once, as in .thumb-row
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const step = (delta: number) => setShown(i => (i + delta + figures.length) % figures.length);
  const current = figures[shown];
  const single = figures.length === 1;

  return (
    <>
      <div className={"gallery-lead" + (single ? "" : " gallery-stage")} aria-live={single ? undefined : "polite"}>
        <Shot figure={current} onOpen={() => setOpen(true)} />
      </div>
      {!single && (figures.length > fits
        ? <LoopingThumbs key={fits} figures={figures} shown={shown} onPick={setShown} />
        : (
          <div className="gallery-thumbs">
            {figures.map((f, i) => <Shot key={f.src} figure={f} current={i === shown} label="看大圖：" onOpen={() => setShown(i)} />)}
          </div>
        ))}
      <dialog
        ref={dialog}
        className="viewer"
        aria-label="圖片檢視"
        onClose={() => setOpen(false)}
        onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
        onKeyDown={e => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        {open && (
          <div className="viewer-body">
            <img src={current.src} alt={current.alt} width={current.width} height={current.height} />
            <div className="viewer-bar">
              <p>{current.caption}<span>{shown + 1} / {figures.length}</span></p>
              <div className="viewer-actions">
                {!single && (
                  <>
                    <button type="button" onClick={() => step(-1)}>上一張</button>
                    <button type="button" onClick={() => step(1)}>下一張</button>
                  </>
                )}
                <button type="button" onClick={() => setOpen(false)} autoFocus>關閉</button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
