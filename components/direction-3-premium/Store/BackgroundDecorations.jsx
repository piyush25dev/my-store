export function BackgroundDecorations() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] overflow-hidden">
      <div className="absolute -right-32 top-40 size-[28rem] rounded-full bg-rose-200/30 blur-3xl" />
      <div className="absolute -left-32 top-[600px] size-[26rem] rounded-full bg-amber-200/30 blur-3xl" />
    </div>
  );
}
