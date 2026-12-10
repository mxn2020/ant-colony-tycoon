/**
 * Crash guard: uncaught errors, unhandled promise rejections, a lost WebGL context, a boot that never reaches the menu, a missing first frame and a
 * render loop that stops are reported with the boot stage reached (html, assets, webgl, sdk, menu, play), the game, its version, the device (memory, pixel ratio, GPU, a short browser name) and the stack.
 * Reports go to the admin analytics only in the test build (`__CRASH_URL__`); the CrazyGames package logs them to the console and sends nothing.
 * Errors are never swallowed (the browser still logs them). A crash before the menu, a stall or a lost context shows a full "Retry" card;
 * a later error shows a small Retry banner at the top that the player can dismiss.
 */
declare const __CRASH_URL__: string;

export type BootStage = "html" | "assets" | "webgl" | "sdk" | "menu" | "play";
const FATAL_BEFORE: BootStage[] = ["html", "assets", "webgl", "sdk"];
const STALL_MS = 25000, MAX_REPORTS = 5, PROPS_MAX = 500;

let game = "game", version = "0", stage: BootStage = "html", reports = 0, shown: HTMLElement | null = null, gpuName: string | null = null, lostOnce = false;

/** Marks how far the boot got (kept for the next report). */
export function bootStage(s: BootStage): void { stage = s; }

/** First frame and render stalls: the game calls `frameDone` once per drawn frame. */
const FIRST_FRAME_MS = 10000, STALL_FRAME_MS = 6000;
let frames = 0, lastFrame = 0, stalled = false;

/** The game drew a frame (call once per frame from its loop). */
export function frameDone(): void {
  frames++; lastFrame = performance.now(); stalled = false;
}

/**
 * Once the game is up (menu or play) and the page is in view: no first frame within 10 s, or no frame for 6 s, is reported once per stall
 * (with the stage reached). A hidden page draws nothing and is not counted.
 */
function watchFrames(): void {
  let since = 0;
  setInterval(() => {
    if (document.visibilityState !== "visible" || (stage !== "menu" && stage !== "play")) { since = 0; return; }
    const now = performance.now();
    if (!since) since = now;
    if (stalled) return;
    if (frames === 0 && now - since > FIRST_FRAME_MS) { stalled = true; report("first_frame", `no frame ${Math.round((now - since) / 1000)} s after the ${stage}`); }
    else if (frames > 0 && now - Math.max(lastFrame, since) > STALL_FRAME_MS) { stalled = true; report("render_stall", `no frame for ${Math.round((now - lastFrame) / 1000)} s at ${stage}`); }
  }, 1000);
}

/** Installs the handlers; call first thing in main. A boot still short of the menu after 25 s is reported as a stall. */
export function installCrashGuard(id: string, v: string): void {
  game = id; version = v;
  addEventListener("error", (e) => {
    if (!e.error && /^(Script error\.?|ResizeObserver loop)/.test(e.message ?? "")) return; // cross-origin noise and a harmless layout warning
    crash("error", e.error ?? e.message);
  });
  addEventListener("unhandledrejection", (e) => crash("unhandled", e.reason));
  setTimeout(() => { if (FATAL_BEFORE.includes(stage)) crash("stall", `boot stopped at ${stage}`); }, STALL_MS);
  watchFrames();
}

/** Watches a WebGL canvas: a lost context is reported and offers a reload (the scene cannot be rebuilt in place). */
export function watchContext(canvas: HTMLCanvasElement): void {
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); crash("webgl_lost", "WebGL context lost"); });
}

/** Reports a caught failure that still breaks the game (e.g. a failed asset load), with the same retry; `message` replaces the card's default words. */
export function crash(kind: string, err: unknown, message?: string): void {
  report(kind, err);
  offerRetry(kind === "webgl_lost" || kind === "stall" || FATAL_BEFORE.includes(stage), message);
}

/** Reports a failure the game already shows its own way (its own retry card): no second notice. */
export function report(kind: string, err: unknown): void {
  if (reports++ < MAX_REPORTS) send(kind, err);
}

function send(kind: string, err: unknown): void {
  if (kind === "webgl_lost") lostOnce = true;
  const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err ?? "");
  const stack = err instanceof Error && err.stack ? compactStack(err.stack) : "";
  const props: Record<string, string | number> = {
    kind, stage, v: version, reason: msg.slice(0, 100),
    mem: (navigator as { deviceMemory?: number }).deviceMemory ?? 0, dpr: Math.round(devicePixelRatio * 10) / 10,
    gpu: gpu().slice(0, 48), ua: shortUa(), stack: "",
  };
  props.stack = stack.slice(0, Math.max(0, PROPS_MAX - JSON.stringify(props).length)); // the analytics keep 512 characters of props: the stack fills what is left
  console.error(`[crash] ${game} ${version} ${kind} at ${stage}`, props);
  if (!__CRASH_URL__) return;
  const body = JSON.stringify([{ type: "crash", ts: Date.now(), game, build: "cg", device: device(), props }]);
  try { if (!navigator.sendBeacon?.(__CRASH_URL__, new Blob([body], { type: "text/plain" }))) void fetch(__CRASH_URL__, { method: "POST", body, keepalive: true, mode: "no-cors" }).catch(() => {}); }
  catch { /* reporting must never cause a second crash */ }
}

/** "at f (https://x/assets/index-abc.js:1:234)" -> "f@index-abc.js:1:234", frames joined by " < ". */
function compactStack(stack: string): string {
  return stack.split("\n").slice(1, 8).map((l) => l.trim().replace(/^at\s+/, "").replace(/\(?(?:https?:\/\/[^/]+)?\/(?:[^/\s)]*\/)*([^/\s)]+)\)?$/, "@$1").replace(/\s+@/, "@")).join(" < ");
}

/** Notes the GPU from the game's own context, so a report never has to open a probe context of its own. */
export function noteGpu(gl: WebGLRenderingContext | WebGL2RenderingContext): void {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    gpuName = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch { /* the name is only for the report */ }
}

function gpu(): string {
  if (gpuName !== null) return gpuName;
  // After a lost context the browser may be resetting the GPU: no probe context then (it could make things worse), and none is needed to say so.
  if (lostOnce) return "lost";
  gpuName = "none";
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    if (gl) {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      gpuName = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      gl.getExtension("WEBGL_lose_context")?.loseContext(); // give the probe context back at once (phones allow only a few)
    }
  } catch { /* no WebGL at all */ }
  return gpuName;
}

function shortUa(): string {
  const ua = navigator.userAgent;
  const os = [/Android [\d.]+/, /iPhone OS [\d_]+/, /iPad/, /CrOS/, /Mac OS X [\d_]+/, /Windows NT [\d.]+/, /Linux/].map((r) => r.exec(ua)?.[0]).find(Boolean) ?? "?"; // most specific first ("Linux" also sits in Android agents)
  const br = /(Edg|SamsungBrowser|OPR|CriOS|FxiOS|Firefox|Chrome)\/(\d+)/.exec(ua) ?? /Version\/(\d+).*(Safari)/.exec(ua);
  const name = !br ? "?" : br[2] === "Safari" ? `Safari ${br[1]}` : `${br[1]} ${br[2]}`;
  return `${os.replace(/_/g, ".")} ${name}`.slice(0, 40);
}

function device(): "phone" | "tablet" | "desktop" {
  if (!matchMedia("(pointer: coarse)").matches) return "desktop";
  return Math.min(screen.width, screen.height) < 600 ? "phone" : "tablet";
}

/** A full card (fatal) or a top banner (the game may still run) with a Retry that reloads the page. Shown once. */
function offerRetry(fatal: boolean, message?: string): void {
  if (shown && (!fatal || shown.dataset.fatal)) return;
  shown?.remove();
  const box = document.createElement("div");
  if (fatal) box.dataset.fatal = "1";
  box.setAttribute("role", "alert");
  box.style.cssText = fatal
    ? "position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(20,24,40,.92);color:#fff;font:600 18px/1.4 system-ui,sans-serif;text-align:center;padding:24px"
    : "position:fixed;top:max(10px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:10px;background:rgba(20,24,40,.9);color:#fff;font:600 14px/1.3 system-ui,sans-serif;padding:8px 10px 8px 14px;border-radius:999px;box-shadow:0 4px 16px rgba(0,0,0,.3)";
  const text = document.createElement("span");
  text.textContent = message ?? (fatal ? "Oops, the game hit a snag." : "Something went wrong.");
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "Retry";
  retry.style.cssText = `font:700 ${fatal ? 18 : 14}px system-ui,sans-serif;padding:${fatal ? "12px 32px" : "6px 14px"};border:0;border-radius:999px;background:#FFC933;color:#1d2340;cursor:pointer`;
  const stop = (e: Event) => e.stopPropagation(); // a tap here never reaches the game
  for (const ev of ["pointerdown", "touchstart", "mousedown"]) box.addEventListener(ev, stop);
  retry.addEventListener("click", () => location.reload());
  box.append(text, retry);
  if (!fatal) {
    const close = document.createElement("button");
    close.type = "button"; close.textContent = "✕"; close.setAttribute("aria-label", "Dismiss");
    close.style.cssText = "border:0;background:none;color:#fff;font:600 14px system-ui;padding:4px 6px;cursor:pointer";
    close.addEventListener("click", () => box.remove());
    box.append(close);
  }
  document.body.append(box);
  shown = box;
}
