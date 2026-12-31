import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type Dispatch,
    type PointerEvent,
    type SetStateAction
} from 'react';
import {type Point, type Stroke} from '../drawing/raster';
import {extend, PAD_SIDE} from '../drawing/strokes';

const LINE_WIDTH = PAD_SIDE / 40; // 11 px on a full-size, 440 px canvas

interface Props {
    strokes: readonly Stroke[];
    setStrokes: Dispatch<SetStateAction<readonly Stroke[]>>;
}

/** The canvas, with its Undo and Clear buttons. */
export function DrawingPad({strokes, setStrokes}: Props) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const pointer = useRef<number | null>(null); // the finger or pen drawing now
    const last = useRef<Point>([0, 0]); // where it was, possibly outside the canvas
    const [side, setSide] = useState(0); // canvas size in device pixels

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setSide(Math.round(entry.contentRect.width * devicePixelRatio)));
        observer.observe(canvas.current!);
        return () => observer.disconnect();
    }, []);

    useLayoutEffect(() => paint(canvas.current!, strokes), [strokes, side]);

    const undo = () => {
        if (pointer.current === null) setStrokes((all) => all.slice(0, -1));
    };
    const clear = () => {
        if (pointer.current === null) setStrokes([]);
    };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
            e.preventDefault();
            if (pointer.current === null) setStrokes((all) => all.slice(0, -1));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [setStrokes]);

    const start = (e: PointerEvent<HTMLCanvasElement>) => {
        if (pointer.current !== null || e.button !== 0) return;
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        const point = locate(e.currentTarget, e);
        last.current = point;
        setStrokes((all) => [...all, [point]]);
    };
    const move = (e: PointerEvent<HTMLCanvasElement>) => {
        if (e.pointerId !== pointer.current) return;
        // Browsers merge fast movements into one event; this gets every point back.
        const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
        const path = [last.current, ...(events.length ? events : [e]).map((event) => locate(e.currentTarget, event))];
        last.current = path[path.length - 1];
        setStrokes((all) => extend(all, path));
    };
    const end = (e: PointerEvent<HTMLCanvasElement>) => {
        if (e.pointerId === pointer.current) pointer.current = null;
    };

    const empty = strokes.length === 0;
    return (
        <>
            <div className="paper">
                <canvas
                    ref={canvas}
                    width={side}
                    height={side}
                    aria-label="Drawing area. Draw with a mouse, pen or finger."
                    onPointerDown={start}
                    onPointerMove={move}
                    onPointerUp={end}
                    onPointerCancel={end}
                />
                {empty && <p className="hint">Draw here</p>}
            </div>
            <div className="tools">
                <button type="button" onClick={undo} disabled={empty}>Undo</button>
                <button type="button" onClick={clear} disabled={empty}>Clear</button>
            </div>
        </>
    );
}

function locate(canvas: HTMLCanvasElement, {clientX, clientY}: { clientX: number; clientY: number }): Point {
    const box = canvas.getBoundingClientRect();
    return [((clientX - box.left) / box.width) * PAD_SIDE, ((clientY - box.top) / box.height) * PAD_SIDE];
}

function paint(canvas: HTMLCanvasElement, strokes: readonly Stroke[]): void {
    const ctx = canvas.getContext('2d')!;
    const zoom = canvas.width / PAD_SIDE;
    ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
    ctx.clearRect(0, 0, PAD_SIDE, PAD_SIDE);
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d1e20';
    for (const stroke of strokes) {
        ctx.beginPath();
        ctx.moveTo(...stroke[0]);
        for (const point of stroke) ctx.lineTo(...point);
        if (stroke.length === 1) ctx.lineTo(stroke[0][0] + 0.01, stroke[0][1]); // browsers skip zero-length lines, so a tap needs this
        ctx.stroke();
    }
}
