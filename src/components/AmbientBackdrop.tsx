import { useEffect, useRef } from 'react';

interface AmbientBackdropProps {
  accentRgb: string;
  secondaryHex?: string;
  reduced?: boolean;
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '167,139,250';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return '167,139,250';
  return `${r},${g},${b}`;
}

export function AmbientBackdrop({
  accentRgb,
  secondaryHex = '#A78BFA',
  reduced = false,
}: AmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rgbRef = useRef(accentRgb);
  const secondaryRgb = hexToRgb(secondaryHex);

  useEffect(() => {
    rgbRef.current = accentRgb;
  }, [accentRgb]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced =
      reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
    }

    let particles: Particle[] = [];

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const count = width < 640 ? 22 : 42;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.4 + 0.6,
      }));
    };

    resize();
    window.addEventListener('resize', resize);

    let lastFrame = 0;
    const draw = (ts: number) => {
      rafId = requestAnimationFrame(draw);
      if (document.hidden || ts - lastFrame < 33) return;
      lastFrame = ts;

      ctx.clearRect(0, 0, width, height);
      const [r, g, b] = rgbRef.current.split(',').map((n) => Number(n.trim()) || 124);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.44)`;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 13500) {
            const alpha = (1 - Math.sqrt(distSq) / 116) * 0.14;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      <div
        className="absolute inset-0 accent-transition"
        style={{
          background: `radial-gradient(ellipse 62% 48% at 12% 10%, rgba(${accentRgb}, 0.16) 0%, transparent 72%), radial-gradient(ellipse 52% 54% at 88% 84%, rgba(${secondaryRgb}, 0.12) 0%, transparent 70%), radial-gradient(ellipse 40% 35% at 52% 50%, rgba(${accentRgb}, 0.05) 0%, transparent 70%)`,
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 opacity-65" />
    </div>
  );
}
