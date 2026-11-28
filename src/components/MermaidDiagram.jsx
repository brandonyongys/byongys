import { useEffect, useRef, useState } from 'react';

let mermaidPromise = null;
let queue = Promise.resolve();
let counter = 0;

// Reads the site's CSS custom properties and maps them to mermaid theme variables (real colour strings only).
function readThemeVariables() {
  const style = getComputedStyle(document.documentElement);
  const v = (name) => style.getPropertyValue(name).trim();
  const surfaceBase = v('--surface-base');
  const surfaceRaised = v('--surface-raised');
  const textPrimary = v('--text-primary');
  const borderMedium = v('--border-medium');
  const accent = v('--accent');
  return {
    background: surfaceBase,
    mainBkg: surfaceBase,
    primaryColor: surfaceBase,
    secondaryColor: surfaceRaised,
    clusterBkg: surfaceRaised,
    tertiaryColor: v('--surface-hover'),
    primaryTextColor: textPrimary,
    textColor: textPrimary,
    nodeTextColor: textPrimary,
    primaryBorderColor: borderMedium,
    nodeBorder: borderMedium,
    clusterBorder: borderMedium,
    lineColor: v('--text-secondary'),
    activationBorderColor: accent,
    noteBorderColor: accent,
    noteBkgColor: v('--accent-subtle'),
    fontFamily: v('--font-body'),
  };
}

// Lazily imports and initializes mermaid once; resets the cache on failure so a later render can retry.
function loadMermaid() {
  if (!mermaidPromise) {
    const start = performance.now();
    mermaidPromise = import('mermaid')
      .then((mod) => {
        const mermaid = mod.default;
        const themeVariables = readThemeVariables();
        mermaid.initialize({
          startOnLoad: false,
          // Mermaid 12 defaults to the elk layout (~1.5MB); dagre is ~47KB. A diagram can still opt in to elk via frontmatter config.
          layout: 'dagre',
          securityLevel: 'strict',
          theme: 'base',
          themeVariables,
          fontFamily: themeVariables.fontFamily,
          suppressErrorRendering: true,
        });
        console.debug('[mermaid] loaded', { ms: Math.round(performance.now() - start) });
        return mermaid;
      })
      .catch((err) => {
        mermaidPromise = null;
        console.error('[mermaid] load failed', { message: err?.message });
        throw err;
      });
  }
  return mermaidPromise;
}

// Chains a task onto the global queue so mermaid renders never overlap; a failed task does not jam the queue.
function enqueue(task) {
  const result = queue.then(task, task);
  queue = result.catch(() => {});
  return result;
}

// Renders a mermaid source string as an SVG diagram, falling back to the source as a code block on failure.
export function MermaidDiagram({ source }) {
  const svgRef = useRef(null);
  const [state, setState] = useState({ status: 'pending', source });

  // Treat a status from a previous source as pending until the effect resets it.
  const status = state.source === source ? state.status : 'pending';

  useEffect(() => {
    let cancelled = false;
    const el = svgRef.current;
    setState({ status: 'pending', source });
    if (el) el.innerHTML = '';
    if (!source.trim()) return undefined;

    const id = `mermaid-${++counter}`;
    loadMermaid()
      .then((mermaid) =>
        enqueue(async () => {
          // Skip superseded renders (StrictMode double effect, fast navigation) before doing layout work.
          if (cancelled) return;
          const start = performance.now();
          try {
            await document.fonts.ready;
            await mermaid.parse(source);
            const { svg, bindFunctions } = await mermaid.render(id, source);
            if (cancelled) return;
            // Documented exception to the no-innerHTML rule: mermaid output with securityLevel 'strict'.
            el.innerHTML = svg;
            bindFunctions?.(el);
            setState({ status: 'ok', source });
            console.debug('[mermaid] rendered', { id, ms: Math.round(performance.now() - start) });
          } catch (err) {
            document.getElementById('d' + id)?.remove();
            console.warn('[mermaid] render failed', { id, message: err?.message });
            if (!cancelled) setState({ status: 'error', source });
          }
        })
      )
      .catch(() => {
        // load failure already logged in loadMermaid
        if (!cancelled) setState({ status: 'error', source });
      });

    return () => {
      cancelled = true;
    };
  }, [source]);

  return (
    <>
      <div
        ref={svgRef}
        className={`not-prose my-6 overflow-x-auto [&_svg]:max-w-full${status === 'ok' ? '' : ' hidden'}`}
      />
      {status !== 'ok' && (
        <pre>
          <code>{source}</code>
        </pre>
      )}
      {status === 'error' && <p className="text-xs text-text-muted">Diagram failed to render.</p>}
    </>
  );
}

// Overrides markdown `pre`: routes single `language-mermaid` code blocks to MermaidDiagram, else a plain pre.
export function MarkdownPre({ node, ...props }) {
  const elements = (node?.children ?? []).filter((c) => c.type === 'element');
  const code = elements.length === 1 ? elements[0] : null;
  if (code?.tagName === 'code' && code.properties?.className?.includes('language-mermaid')) {
    const text = code.children
      .filter((c) => c.type === 'text')
      .map((c) => c.value)
      .join('')
      .trimEnd();
    return <MermaidDiagram source={text} />;
  }
  return <pre {...props} />;
}
