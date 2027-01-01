import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function ReadmeMarkdown({ source }: { source: string }) {
  return (
    <div className="min-w-0 break-words text-sm leading-relaxed text-zinc-300">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h1 className="mb-4 mt-8 text-2xl font-bold tracking-tight text-white first:mt-0">{children}</h1>,
          h2: ({ children }) => <h2 className="mb-3 mt-7 border-b border-zinc-800 pb-2 text-xl font-bold tracking-tight text-white first:mt-0">{children}</h2>,
          h3: ({ children }) => <h3 className="mb-2 mt-6 text-lg font-semibold text-white first:mt-0">{children}</h3>,
          h4: ({ children }) => <h4 className="mb-2 mt-5 text-base font-semibold text-zinc-100 first:mt-0">{children}</h4>,
          h5: ({ children }) => <h5 className="mb-2 mt-4 text-sm font-semibold text-zinc-100 first:mt-0">{children}</h5>,
          h6: ({ children }) => <h6 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-400 first:mt-0">{children}</h6>,
          p: ({ children }) => <p className="my-3 first:mt-0 last:mb-0">{children}</p>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer noopener"
              className="break-words text-ember-400 underline decoration-ember-500/40 underline-offset-2 hover:text-ember-300"
            >
              {children}
            </a>
          ),
          strong: ({ children }) => <strong className="font-semibold text-zinc-100">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          del: ({ children }) => <del className="text-zinc-500 line-through">{children}</del>,
          ul: ({ children }) => <ul className="my-3 list-disc space-y-1 pl-6 marker:text-zinc-500 first:mt-0 last:mb-0">{children}</ul>,
          ol: ({ children }) => <ol className="my-3 list-decimal space-y-1 pl-6 marker:text-zinc-500 first:mt-0 last:mb-0">{children}</ol>,
          li: ({ children }) => <li className="pl-1">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-2 border-ember-500/50 bg-zinc-900/60 py-1 pl-4 text-zinc-400">{children}</blockquote>
          ),
          hr: () => <hr className="my-6 border-zinc-800" />,
          pre: ({ children }) => (
            <pre className="my-4 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950/80 p-4 font-mono text-xs leading-relaxed text-zinc-200 first:mt-0 last:mb-0">
              {children}
            </pre>
          ),
          code: ({ children }) => (
            <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[0.85em] text-ember-300 [pre_&]:bg-transparent [pre_&]:p-0 [pre_&]:text-inherit">
              {children}
            </code>
          ),
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-lg border border-zinc-800">
              <table className="w-full text-left text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-zinc-900/80 text-xs uppercase tracking-wider text-zinc-400">{children}</thead>,
          tbody: ({ children }) => <tbody className="divide-y divide-zinc-800/80">{children}</tbody>,
          tr: ({ children }) => <tr className="divide-x divide-zinc-800/80">{children}</tr>,
          th: ({ children }) => <th className="px-3 py-2 font-semibold">{children}</th>,
          td: ({ children }) => <td className="px-3 py-2 align-top">{children}</td>,
          img: ({ src, alt }) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={typeof src === 'string' ? src : undefined} alt={alt || ''} className="my-4 max-w-full rounded-lg border border-zinc-800" />
          ),
          input: ({ checked, type }) =>
            type === 'checkbox' ? (
              <input type="checkbox" checked={Boolean(checked)} readOnly className="mr-1.5 accent-ember-500" />
            ) : null,
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
