// Lazy loader for the real Qt for WebAssembly runner (qml-runner/, served from /runner/).
// There is one Qt instance per page. It lives in a single host element, which a pane
// borrows when it wants to show real QML.

import { url } from './url';

export type LogLevel = 'log' | 'info' | 'warning' | 'error' | 'fatal';

export interface RunnerHooks {
  onLog?: (level: LogLevel, message: string) => void;
  onStatus?: (status: 'ready' | 'loaded' | 'error', detail: string) => void;
}

interface Instance {
  setQml(source: string): void;
  setStyle(name: string): void;
  currentStyle(): string;
}

declare global {
  interface Window {
    qtLoad?: (config: unknown) => Promise<Instance>;
    qmlrunner_entry?: unknown;
    qmlRunner?: RunnerHooks;
  }
}

const dir = url('/runner/');
let available: Promise<boolean> | undefined;
let instance: Promise<Instance> | undefined;
let host: HTMLDivElement | undefined;
let hooks: RunnerHooks = {};

/** Whether this build of the site ships the runner (CI may have skipped it). */
export function isAvailable(): Promise<boolean> {
  available ??= fetch(dir + 'qtloader.js', { method: 'HEAD' })
    .then((r) => r.ok)
    .catch(() => false);
  return available;
}

function script(src: string) {
  return new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Failed to load ' + src));
    document.head.appendChild(s);
  });
}

/** Send runner logs and status to whoever is showing it now. */
export function setHooks(h: RunnerHooks) {
  hooks = h;
}

/** The element Qt renders into. Move it into the pane that should show it. */
export function hostElement(): HTMLDivElement {
  if (!host) {
    host = document.createElement('div');
    host.className = 'qml-runner-host';
    host.style.cssText = 'width:100%;height:100%;position:relative;';
  }
  return host;
}

export function load(style: string): Promise<Instance> {
  instance ??= (async () => {
    window.qmlRunner = {
      onLog: (level, message) => hooks.onLog?.(level, message),
      onStatus: (status, detail) => hooks.onStatus?.(status, detail),
    };
    await script(dir + 'qtloader.js');
    await script(dir + 'qmlrunner.js');
    if (!window.qtLoad) throw new Error('qtloader.js did not define qtLoad');
    return window.qtLoad({
      locateFile: (file: string) => dir + file,
      arguments: ['--style', style],
      qt: { containerElements: [hostElement()], entryFunction: window.qmlrunner_entry },
    });
  })();
  instance.catch(() => (instance = undefined));
  return instance;
}

/** Turn a snippet into a complete QML document. */
export function asDocument(imports: string, snippet: string) {
  return `${imports}\n\n${snippet}\n`;
}
