export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Top-left NowTech Tech Blue ambient aura */}
      <div
        className="absolute -top-32 -left-24 w-[480px] h-[480px] sm:w-[680px] sm:h-[680px] rounded-full blur-[110px] sm:blur-[140px] opacity-40 dark:opacity-25 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(circle, rgba(14,107,168,0.42) 0%, rgba(43,149,214,0.16) 48%, rgba(43,149,214,0) 75%)',
        }}
      />

      {/* Top-right Solar Orange ambient aura */}
      <div
        className="absolute -top-24 -right-24 w-[420px] h-[420px] sm:w-[620px] sm:h-[620px] rounded-full blur-[110px] sm:blur-[140px] opacity-35 dark:opacity-22 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(circle, rgba(244,107,30,0.40) 0%, rgba(249,115,22,0.14) 50%, rgba(249,115,22,0) 76%)',
        }}
      />

      {/* Bottom subtle balance aura */}
      <div
        className="absolute -bottom-48 left-1/3 w-[520px] h-[360px] rounded-full blur-[130px] opacity-20 dark:opacity-14 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(circle, rgba(43,149,214,0.28) 0%, rgba(244,107,30,0.10) 55%, rgba(0,0,0,0) 78%)',
        }}
      />
    </div>
  );
}
