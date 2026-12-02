const PIECES = ["🎉", "✨", "🥳", "⭐", "💥"];

export default function Confetti({ count = 18 }: { count?: number }) {
  const pieces = Array.from({ length: count }, (_, i) => {
    const left = (i * 97) % 100;
    const delay = ((i * 73) % 600) / 1000;
    const duration = 1.4 + ((i * 53) % 700) / 1000;
    const emoji = PIECES[i % PIECES.length];
    return { left, delay, duration, emoji, key: i };
  });

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.key}
          className="confetti-piece absolute top-0 text-xl"
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        >
          {p.emoji}
        </span>
      ))}
    </div>
  );
}
