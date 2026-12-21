export function LoadingState({ label = 'Preparing your space…' }: { label?: string }) {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-5 px-6">
      <div className="relative w-14 h-14 flex items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-accent-beige/15" />
        <span className="absolute inset-0 rounded-full border-t border-accent-beige animate-spin" />
        <span className="font-editorial text-lg text-accent-beige">R</span>
      </div>
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.22em] text-accent-beige/90">RE:SET</p>
        <p className="text-xs text-text-muted mt-1.5">{label}</p>
      </div>
    </div>
  );
}
