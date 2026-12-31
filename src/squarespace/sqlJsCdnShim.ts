export type Database = any;

type SqlJsFactory = (config?: { locateFile?: (file: string) => string }) => Promise<any>;

declare global {
  interface Window {
    initSqlJs?: SqlJsFactory;
  }
}

const CDNJS_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.12.0';
const SQLJS_ORG_BASE = 'https://sql.js.org/dist';

let scriptLoadPromise: Promise<SqlJsFactory> | null = null;

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-naci-sqljs="${src}"]`) as HTMLScriptElement | null;
    if (existing) {
      if (typeof window.initSqlJs === 'function') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.naciSqljs = src;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(script);
  });
}

async function ensureSqlJsLoaded(): Promise<SqlJsFactory> {
  if (typeof window.initSqlJs === 'function') {
    return window.initSqlJs;
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = (async () => {
    try {
      await injectScript(`${CDNJS_BASE}/sql-wasm.js`);
    } catch {
      await injectScript(`${SQLJS_ORG_BASE}/sql-wasm.js`);
    }
    if (typeof window.initSqlJs !== 'function') {
      throw new Error('sql.js loaded but window.initSqlJs is unavailable');
    }
    return window.initSqlJs;
  })();

  try {
    return await scriptLoadPromise;
  } catch (err) {
    scriptLoadPromise = null;
    throw err;
  }
}

export default async function initSqlJsCdn(config?: {
  locateFile?: (file: string) => string;
}): Promise<any> {
  const factory = await ensureSqlJsLoaded();
  try {
    return await factory({
      ...config,
      locateFile: (file: string) => `${CDNJS_BASE}/${file}`,
    });
  } catch {
    return await factory({
      ...config,
      locateFile: (file: string) => `${SQLJS_ORG_BASE}/${file}`,
    });
  }
}
