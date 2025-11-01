import { NodeEditor } from "@/components/node-editor/NodeEditor";

export default function Home() {
  return (
    <div className="relative flex min-h-screen w-full items-stretch justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 px-6 py-10 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.15),_transparent_55%),_radial-gradient(circle_at_bottom,_rgba(34,197,94,0.12),_transparent_45%)]" />
      <main className="relative z-10 flex w-full max-w-[1400px] flex-1 flex-col gap-6">
        <header className="flex flex-col gap-2 rounded-3xl border border-white/10 bg-white/5 px-8 py-6 backdrop-blur">
          <span className="text-xs font-semibold uppercase tracking-[0.4em] text-white/60">
            Atlas Vision Studio
          </span>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="text-3xl font-semibold tracking-tight text-white">
              Node Graph Playground
            </h1>
            <div className="flex items-center gap-2 text-xs text-white/60">
              <span className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5">
                <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                Realtime Sync Enabled
              </span>
              <span className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5">
                ⌘ + Drag to select
              </span>
            </div>
          </div>
        </header>
        <section className="flex flex-1">
          <NodeEditor />
        </section>
      </main>
    </div>
  );
}
