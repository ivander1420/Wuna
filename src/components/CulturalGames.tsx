import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Delete,
  Eye,
  Heart,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {FALLBACK_IMAGES} from '../types/wuna.ts';
import {gameAudio} from '../lib/gameAudio.ts';
import {loadGameStats, updateBestMoves, updateHighScore} from '../lib/gameStats.ts';
import {type FoodId, FoodSprite} from './GameArtwork.tsx';

type GamePhase = 'title' | 'playing' | 'paused' | 'ended';

interface CommonGameProps {
  onScoreMsg?: (msg: string) => void;
  onStatsChange?: () => void;
}

const GameShellHeader: React.FC<{
  title: string;
  subtitle: string;
  stats: Array<{label: string; value: string | number; accent?: boolean}>;
  muted: boolean;
  onToggleMute: () => void;
}> = ({title, subtitle, stats, muted, onToggleMute}) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-black/8 dark:border-white/10">
    <div className="min-w-0 space-y-0.5">
      <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#1E1916] dark:text-[#FFF6EB]">
        {title}
      </h2>
      <p className="text-xs sm:text-[13px] font-semibold text-[#5E524A] dark:text-[#D5BEAD] leading-snug">
        {subtitle}
      </p>
    </div>

    <div className="flex items-center gap-3 sm:gap-4 shrink-0 flex-wrap">
      <div className="flex items-center gap-3 text-xs font-bold text-[#4A3F38] dark:text-[#EDE0D4]">
        {stats.map((st, idx) => (
          <React.Fragment key={st.label}>
            {idx > 0 && <span className="text-black/20 dark:text-white/20" aria-hidden="true">·</span>}
            <span className="whitespace-nowrap">
              <span className="text-[#7A6B61] dark:text-[#C4AE9D] font-semibold">{st.label}: </span>
              <span className={`font-mono-tabular font-extrabold ${st.accent ? 'text-[#2D6E26] dark:text-[#9BE08E]' : ''}`}>
                {st.value}
              </span>
            </span>
          </React.Fragment>
        ))}
      </div>
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Nyalakan suara efek' : 'Matikan suara efek'}
        title={muted ? 'Nyalakan suara' : 'Matikan suara'}
        className="w-10 h-10 rounded-xl liquid-glass-chip flex items-center justify-center text-[#3D3129] dark:text-[#FFF6EB] cursor-pointer hover:scale-105 active:scale-95 transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5FA052]"
      >
        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
    </div>
  </div>
);

function useMuteState() {
  const [muted, setMuted] = useState<boolean>(() => gameAudio.isMuted());
  const toggleMute = useCallback(() => {
    setMuted(gameAudio.toggleMute());
  }, []);
  return {muted, toggleMute};
}

/* ============================================================================
 * 1. TERBANGKAN KAGHATI — High-DPI Delta-Time Canvas Arcade
 * ============================================================================ */
interface KaghatiPillar {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
}
interface KaghatiStar {
  x: number;
  y: number;
  taken: boolean;
  pulse: number;
}
interface KaghatiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const KAGHATI_W = 640;
const KAGHATI_H = 360;
const KAGHATI_X = 128;

export const KaghatiFlightGame: React.FC<CommonGameProps> = ({onScoreMsg, onStatsChange}) => {
  const {muted, toggleMute} = useMuteState();
  const [phase, setPhase] = useState<GamePhase>('title');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => loadGameStats().kaghatiBest);
  const [newRecord, setNewRecord] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<GamePhase>('title');
  const lastEndAtRef = useRef<number>(0);

  const stateRef = useRef({
    kiteY: 165,
    velY: 0,
    dist: 0,
    score: 0,
    pillars: [
      {x: 470, gapY: 165, gapH: 122, passed: false},
      {x: 740, gapY: 145, gapH: 120, passed: false},
    ] as KaghatiPillar[],
    stars: [
      {x: 496, y: 165, taken: false, pulse: 0},
      {x: 766, y: 145, taken: false, pulse: 1.4},
    ] as KaghatiStar[],
    particles: [] as KaghatiParticle[],
    clouds: [
      {x: 90, y: 66, s: 1.0, spd: 0.25},
      {x: 340, y: 48, s: 0.78, spd: 0.18},
      {x: 560, y: 88, s: 1.15, spd: 0.3},
    ],
  });

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const spawnBurst = (x: number, y: number, color: string, count: number) => {
    const st = stateRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.4 + Math.random() * 2.6;
      st.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 24 + Math.floor(Math.random() * 14),
        maxLife: 38,
        color,
        size: 2.5 + Math.random() * 2.5,
      });
    }
  };

  const startGame = useCallback(() => {
    stateRef.current = {
      kiteY: 165,
      velY: -3.1,
      dist: 0,
      score: 0,
      pillars: [
        {x: 500, gapY: 160, gapH: 126, passed: false},
        {x: 760, gapY: 190, gapH: 124, passed: false},
      ],
      stars: [
        {x: 528, y: 160, taken: false, pulse: 0},
        {x: 788, y: 190, taken: false, pulse: 1.2},
      ],
      particles: [],
      clouds: stateRef.current.clouds,
    };
    setScore(0);
    setNewRecord(false);
    phaseRef.current = 'playing';
    setPhase('playing');
    gameAudio.flap();
  }, []);

  const triggerFlap = useCallback(() => {
    if (phaseRef.current === 'playing') {
      stateRef.current.velY = -6.1;
      gameAudio.flap();
      spawnBurst(KAGHATI_X - 18, stateRef.current.kiteY + 4, '#FFF3CC', 4);
    } else if (phaseRef.current === 'title') {
      startGame();
    } else if (phaseRef.current === 'paused') {
      phaseRef.current = 'playing';
      setPhase('playing');
    } else if (phaseRef.current === 'ended' && Date.now() - lastEndAtRef.current > 450) {
      startGame();
    }
  }, [startGame]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'playing') {
      phaseRef.current = 'paused';
      setPhase('paused');
    } else if (phaseRef.current === 'paused') {
      phaseRef.current = 'playing';
      setPhase('playing');
    }
  }, []);

  // Keyboard controls (Space/Up to glide, P/Escape to pause)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (phaseRef.current === 'playing' || phaseRef.current === 'title') {
          e.preventDefault();
          triggerFlap();
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
          e.preventDefault();
          togglePause();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerFlap, togglePause]);

  // Single clean high-DPI requestAnimationFrame loop with clamped delta-time
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = KAGHATI_W * dpr;
    canvas.height = KAGHATI_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastTime = performance.now();

    const drawCloud = (x: number, y: number, s: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.arc(18, -8, 20, 0, Math.PI * 2);
      ctx.arc(40, -2, 17, 0, Math.PI * 2);
      ctx.arc(54, 4, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawStar = (x: number, y: number, r: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#FFD34F';
      ctx.strokeStyle = '#9C620D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.46;
        const a = (Math.PI * i) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const drawPillar = (p: KaghatiPillar) => {
      const pw = 56;
      const topH = Math.max(0, p.gapY - p.gapH / 2);
      const botY = p.gapY + p.gapH / 2;
      const seaTop = KAGHATI_H - 34;

      // Upper karst rock stalactite
      const topGrad = ctx.createLinearGradient(p.x, 0, p.x + pw, 0);
      topGrad.addColorStop(0, '#6B4E3B');
      topGrad.addColorStop(0.55, '#9A7559');
      topGrad.addColorStop(1, '#5B4030');
      ctx.fillStyle = topGrad;
      ctx.fillRect(p.x, 0, pw, Math.max(0, topH - 12));
      ctx.fillStyle = '#7E5C45';
      ctx.beginPath();
      ctx.roundRect(p.x - 5, Math.max(0, topH - 16), pw + 10, 16, 7);
      ctx.fill();
      ctx.fillStyle = '#4B7F42';
      ctx.fillRect(p.x - 3, Math.max(0, topH - 16), pw + 6, 4);

      // Lower karst cliff pillar
      const botH = Math.max(0, seaTop - botY);
      ctx.fillStyle = topGrad;
      ctx.fillRect(p.x, botY + 12, pw, Math.max(0, botH - 12));
      // Strata rock detail lines
      ctx.fillStyle = 'rgba(52, 33, 22, 0.22)';
      for (let ry = botY + 26; ry < seaTop - 8; ry += 22) {
        ctx.fillRect(p.x + 6, ry, pw - 14, 3);
      }
      // Mossy limestone cap
      ctx.fillStyle = '#5FA052';
      ctx.beginPath();
      ctx.roundRect(p.x - 6, botY, pw + 12, 16, 7);
      ctx.fill();
      ctx.fillStyle = '#80C46E';
      ctx.beginPath();
      ctx.roundRect(p.x - 2, botY + 2, pw + 4, 5, 3);
      ctx.fill();
    };

    const drawKite = (kiteY: number, velY: number, dist: number) => {
      ctx.save();
      ctx.translate(KAGHATI_X, kiteY);
      const tilt = Math.max(-0.42, Math.min(0.46, velY * 0.055));
      ctx.rotate(tilt);

      // Dual flowing ribbon streamers
      ctx.strokeStyle = '#FFF2C6';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.bezierCurveTo(-36, Math.sin(dist * 0.14) * 14, -52, Math.cos(dist * 0.12) * 10, -68, Math.sin(dist * 0.1) * 12);
      ctx.stroke();

      ctx.strokeStyle = '#F2A53B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.bezierCurveTo(-34, Math.cos(dist * 0.16) * 11, -48, Math.sin(dist * 0.14) * 12, -62, Math.cos(dist * 0.11) * 9);
      ctx.stroke();

      // Traditional woven Kaghati leaf-kite body
      const leafGrad = ctx.createLinearGradient(-22, -20, 24, 20);
      leafGrad.addColorStop(0, '#78C764');
      leafGrad.addColorStop(0.55, '#5FA052');
      leafGrad.addColorStop(1, '#3D7833');
      ctx.fillStyle = leafGrad;
      ctx.strokeStyle = '#21421B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.quadraticCurveTo(6, -18, 0, -21);
      ctx.quadraticCurveTo(-8, -14, -22, 0);
      ctx.quadraticCurveTo(-8, 14, 0, 21);
      ctx.quadraticCurveTo(6, 18, 26, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bamboo midribs
      ctx.strokeStyle = '#F6E8BE';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-21, 0);
      ctx.lineTo(25, 0);
      ctx.moveTo(0, -20);
      ctx.lineTo(0, 20);
      ctx.stroke();
      ctx.restore();
    };

    const render = () => {
      const st = stateRef.current;

      // Sunlit tropical sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, KAGHATI_H);
      sky.addColorStop(0, '#3C9AD9');
      sky.addColorStop(0.58, '#A9E0FA');
      sky.addColorStop(1, '#FCE3AA');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, KAGHATI_W, KAGHATI_H);

      // Warm sun & radial halo
      const sunGrad = ctx.createRadialGradient(545, 72, 10, 545, 72, 92);
      sunGrad.addColorStop(0, 'rgba(255,248,214,0.95)');
      sunGrad.addColorStop(0.35, 'rgba(255,232,160,0.45)');
      sunGrad.addColorStop(1, 'rgba(255,232,160,0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(545, 72, 92, 0, Math.PI * 2);
      ctx.fill();

      // Drifting clouds
      for (const c of st.clouds) drawCloud(c.x, c.y, c.s);

      // Distant karst island silhouette (parallax)
      ctx.fillStyle = 'rgba(72, 118, 96, 0.28)';
      ctx.beginPath();
      ctx.moveTo(0, KAGHATI_H - 34);
      for (let x = 0; x <= KAGHATI_W + 40; x += 80) {
        const shift = (st.dist * 0.2) % 160;
        ctx.quadraticCurveTo(x - shift + 40, KAGHATI_H - 96 - ((x / 80) % 2) * 26, x - shift + 80, KAGHATI_H - 34);
      }
      ctx.lineTo(KAGHATI_W, KAGHATI_H);
      ctx.lineTo(0, KAGHATI_H);
      ctx.closePath();
      ctx.fill();

      // Pillars
      for (const p of st.pillars) drawPillar(p);

      // Stars
      for (const s of st.stars) {
        if (!s.taken) {
          drawStar(s.x, s.y + Math.sin(s.pulse) * 4, 12 + Math.sin(s.pulse * 1.6) * 1.2);
        }
      }

      // Layered coastal waves
      ctx.fillStyle = '#2B87B5';
      ctx.fillRect(0, KAGHATI_H - 34, KAGHATI_W, 34);
      ctx.fillStyle = '#4CB4E0';
      const wOff = (st.dist * 0.9) % 64;
      for (let x = -64; x < KAGHATI_W + 64; x += 64) {
        ctx.beginPath();
        ctx.arc(x - wOff, KAGHATI_H - 30, 26, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, KAGHATI_H - 12, KAGHATI_W, 3);

      // Particles
      for (const pt of st.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Kite
      drawKite(st.kiteY, st.velY, st.dist);
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.666, 2.2);
      lastTime = now;

      const st = stateRef.current;

      if (phaseRef.current === 'title') {
        st.dist += 0.9 * dt;
        st.kiteY = 164 + Math.sin(st.dist * 0.06) * 12;
        st.velY = Math.cos(st.dist * 0.06) * 0.7;
        for (const c of st.clouds) {
          c.x -= c.spd * dt;
          if (c.x < -80) c.x = KAGHATI_W + 60;
        }
        for (const s of st.stars) s.pulse += 0.06 * dt;
      } else if (phaseRef.current === 'playing') {
        const speed = Math.min(4.6, 3.0 + st.score * 0.04);
        st.dist += speed * dt;
        st.velY += 0.3 * dt;
        st.kiteY += st.velY * dt;

        for (const c of st.clouds) {
          c.x -= (c.spd + 0.35) * dt;
          if (c.x < -80) c.x = KAGHATI_W + 60;
        }

        for (const p of st.pillars) {
          p.x -= speed * dt;
          if (!p.passed && p.x + 56 < KAGHATI_X) {
            p.passed = true;
            st.score += 1;
            setScore(st.score);
            gameAudio.score();
          }
        }

        for (const s of st.stars) {
          s.x -= speed * dt;
          s.pulse += 0.08 * dt;
          if (!s.taken && Math.hypot(s.x - KAGHATI_X, s.y - st.kiteY) < 32) {
            s.taken = true;
            st.score += 2;
            setScore(st.score);
            spawnBurst(s.x, s.y, '#FFD34F', 10);
            gameAudio.bonus();
          }
        }

        for (const pt of st.particles) {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 0.08 * dt;
          pt.life -= dt;
        }
        st.particles = st.particles.filter((pt) => pt.life > 0);
        st.pillars = st.pillars.filter((p) => p.x > -80);
        st.stars = st.stars.filter((s) => s.x > -50);

        const lastP = st.pillars[st.pillars.length - 1];
        if (!lastP || lastP.x < KAGHATI_W - 255) {
          const gapH = Math.max(106, 128 - st.score * 0.45);
          const minY = gapH / 2 + 34;
          const maxY = KAGHATI_H - 34 - gapH / 2 - 26;
          const gapY = minY + Math.random() * Math.max(40, maxY - minY);
          st.pillars.push({x: KAGHATI_W + 24, gapY, gapH, passed: false});
          st.stars.push({x: KAGHATI_W + 52, y: gapY, taken: false, pulse: Math.random() * 6});
        }

        let crashed = st.kiteY < 16 || st.kiteY > KAGHATI_H - 44;
        for (const p of st.pillars) {
          if (KAGHATI_X + 16 > p.x && KAGHATI_X - 16 < p.x + 56) {
            if (st.kiteY - 14 < p.gapY - p.gapH / 2 || st.kiteY + 14 > p.gapY + p.gapH / 2) {
              crashed = true;
            }
          }
        }

        if (crashed) {
          lastEndAtRef.current = Date.now();
          phaseRef.current = 'ended';
          setPhase('ended');
          spawnBurst(KAGHATI_X, st.kiteY, '#F2E6BE', 14);
          gameAudio.crash();
          const res = updateHighScore('kaghatiBest', st.score);
          setBest(res.stats.kaghatiBest);
          if (res.isNewRecord) {
            setNewRecord(true);
            onScoreMsg?.(`Rekor baru Terbangkan Kaghati: ${st.score} poin!`);
          }
          onStatsChange?.();
        }
      }

      render();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onScoreMsg, onStatsChange]);

  return (
    <section className="p-5 sm:p-6 rounded-[30px] liquid-glass-strong space-y-4">
      <GameShellHeader
        title="Terbangkan Kaghati"
        subtitle="Ketuk area langit atau tekan Spasi agar layang-layang daun melewati celah karst."
        stats={[
          {label: 'Skor', value: score, accent: true},
          {label: 'Rekor', value: best},
        ]}
        muted={muted}
        onToggleMute={toggleMute}
      />

      <div
        onPointerDown={triggerFlap}
        role="button"
        tabIndex={0}
        aria-label="Area terbang layang-layang Kaghati"
        className="relative rounded-[24px] overflow-hidden cursor-pointer select-none shadow-lg border border-black/10 dark:border-white/15 max-w-[660px] mx-auto touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5FA052]"
      >
        <canvas ref={canvasRef} className="w-full h-auto block aspect-[16/9]" />

        {/* Subtle unobtrusive pause control only while playing */}
        {phase === 'playing' && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              togglePause();
            }}
            aria-label="Jeda permainan"
            className="absolute top-3 right-3 w-10 h-10 rounded-xl bg-[#261B15]/60 backdrop-blur-md text-white flex items-center justify-center hover:bg-[#261B15]/80 transition cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        )}

        <AnimatePresence>
          {phase !== 'playing' && (
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.18}}
              className="absolute inset-0 bg-[#1F1510]/55 backdrop-blur-[3px] flex flex-col items-center justify-center gap-4 text-white p-5 text-center"
            >
              {phase === 'title' && (
                <>
                  <div className="space-y-1">
                    <div className="font-display text-2xl sm:text-3xl font-bold">Siap Terbang di Langit Muna?</div>
                    <p className="text-xs sm:text-sm text-white/85 max-w-sm">
                      Lewati tebing kapur dan kumpulkan bintang emas (+2 poin).
                    </p>
                  </div>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      startGame();
                    }}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#5FA052] hover:bg-[#528F46] text-white text-sm font-extrabold shadow-lg cursor-pointer transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Mulai Bermain
                  </button>
                </>
              )}

              {phase === 'paused' && (
                <>
                  <div className="font-display text-2xl font-bold">Permainan Dijeda</div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePause();
                      }}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-[#5FA052] text-white text-sm font-extrabold cursor-pointer shadow-lg"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Lanjutkan
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        startGame();
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white/18 hover:bg-white/28 text-white text-sm font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Ulangi
                    </button>
                  </div>
                </>
              )}

              {phase === 'ended' && (
                <>
                  <div className="space-y-1">
                    {newRecord && (
                      <div className="text-xs font-extrabold tracking-wide text-[#FFE082] inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" /> Rekor Baru!
                      </div>
                    )}
                    <div className="font-display text-3xl font-bold font-mono-tabular">Skor {score}</div>
                    <div className="text-xs text-white/80 font-mono-tabular">Rekor terbaik: {best}</div>
                  </div>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      startGame();
                    }}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#5FA052] hover:bg-[#528F46] text-white text-sm font-extrabold shadow-lg cursor-pointer transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Main Lagi
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="text-center text-xs font-semibold text-[#6E625A] dark:text-[#D5BEAD]">
        Kontrol: Ketuk layar / Spasi / Panah Atas untuk naik · P untuk jeda
      </div>
    </section>
  );
};

/* ============================================================================
 * 2. TANGKAP KULINER MUNA — Single RAF Loop + Pointer Drag + Custom SVG Sprites
 * ============================================================================ */
const FOOD_CATALOG: Array<{id: FoodId; name: string; good: boolean; points: number}> = [
  {id: 'kabuto', name: 'Kabuto', good: true, points: 10},
  {id: 'kambuse', name: 'Kambuse', good: true, points: 10},
  {id: 'lapalapa', name: 'Lapa-lapa', good: true, points: 15},
  {id: 'kasoami', name: 'Kasoami', good: true, points: 10},
  {id: 'katumbu', name: 'Katumbu', good: true, points: 15},
  {id: 'batu', name: 'Batu', good: false, points: 0},
];

interface DropItem {
  id: number;
  x: number; // percent 8..92
  y: number; // percent 0..108
  speed: number;
  rot: number;
  vRot: number;
  foodId: FoodId;
  name: string;
  good: boolean;
  points: number;
}

interface FloatingPop {
  id: number;
  x: number;
  y: number;
  text: string;
  good: boolean;
}

export const KabutoCatchGame: React.FC<CommonGameProps> = ({onScoreMsg, onStatsChange}) => {
  const {muted, toggleMute} = useMuteState();
  const [phase, setPhase] = useState<GamePhase>('title');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => loadGameStats().catchBest);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [basketX, setBasketX] = useState(50);
  const [drops, setDrops] = useState<DropItem[]>([]);
  const [pops, setPops] = useState<FloatingPop[]>([]);
  const [newRecord, setNewRecord] = useState(false);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const basketRef = useRef(50);
  const phaseRef = useRef<GamePhase>('title');
  const dropsRef = useRef<DropItem[]>([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const comboRef = useRef(0);
  const idRef = useRef(1);
  const spawnTimerRef = useRef(0);
  const popTimersRef = useRef<number[]>([]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    return () => {
      for (const tid of popTimersRef.current) window.clearTimeout(tid);
      popTimersRef.current = [];
    };
  }, []);

  const addPop = useCallback((x: number, y: number, text: string, good: boolean) => {
    const id = idRef.current++;
    setPops((prev) => [...prev.slice(-6), {id, x, y, text, good}]);
    const tid = window.setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== id));
    }, 680);
    popTimersRef.current.push(tid);
  }, []);

  const moveBasket = useCallback((nextX: number) => {
    const clamped = Math.max(11, Math.min(89, nextX));
    basketRef.current = clamped;
    setBasketX(clamped);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'playing' || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    moveBasket(pct);
  };

  const startGame = useCallback(() => {
    dropsRef.current = [];
    scoreRef.current = 0;
    livesRef.current = 3;
    comboRef.current = 0;
    spawnTimerRef.current = 0.25;
    setDrops([]);
    setPops([]);
    setScore(0);
    setLives(3);
    setCombo(0);
    setNewRecord(false);
    moveBasket(50);
    phaseRef.current = 'playing';
    setPhase('playing');
    gameAudio.tap();
  }, [moveBasket]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'playing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveBasket(basketRef.current - 9);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveBasket(basketRef.current + 9);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moveBasket]);

  // Single safe RAF loop — ZERO side effects inside React state updaters!
  useEffect(() => {
    if (phase !== 'playing') return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Spawn control speeds up gently with score
      spawnTimerRef.current -= dtSec;
      const interval = Math.max(0.52, 0.92 - scoreRef.current * 0.002);
      if (spawnTimerRef.current <= 0) {
        spawnTimerRef.current = interval;
        const pickHazard = Math.random() < Math.min(0.32, 0.16 + scoreRef.current * 0.0012);
        const pool = FOOD_CATALOG.filter((f) => (pickHazard ? !f.good : f.good));
        const picked = pool[Math.floor(Math.random() * pool.length)];
        dropsRef.current.push({
          id: idRef.current++,
          x: 10 + Math.random() * 80,
          y: -8,
          speed: 34 + Math.min(28, scoreRef.current * 0.14) + Math.random() * 10,
          rot: (Math.random() - 0.5) * 16,
          vRot: (Math.random() - 0.5) * 42,
          foodId: picked.id,
          name: picked.name,
          good: picked.good,
          points: picked.points,
        });
      }

      const nextDrops: DropItem[] = [];
      let scoreDelta = 0;
      let lifeDelta = 0;
      let comboBroken = false;
      let goodCaught = false;

      for (const d of dropsRef.current) {
        const ny = d.y + d.speed * dtSec;
        const nRot = d.rot + d.vRot * dtSec;
        const caught = ny >= 75 && ny <= 92 && Math.abs(d.x - basketRef.current) < 13;

        if (caught) {
          if (d.good) {
            goodCaught = true;
            const bonus = comboRef.current >= 4 ? 5 : 0;
            const gain = d.points + bonus;
            scoreDelta += gain;
            addPop(d.x, 72, `+${gain}`, true);
          } else {
            lifeDelta -= 1;
            comboBroken = true;
            addPop(d.x, 72, '-1 Nyawa', false);
          }
          continue;
        }

        if (ny < 108) {
          nextDrops.push({...d, y: ny, rot: nRot});
        }
      }

      dropsRef.current = nextDrops;
      setDrops(nextDrops);

      if (goodCaught) {
        comboRef.current += 1;
        setCombo(comboRef.current);
        scoreRef.current += scoreDelta;
        setScore(scoreRef.current);
        if (comboRef.current >= 5 && comboRef.current % 5 === 0) gameAudio.bonus();
        else gameAudio.score();
      }

      if (comboBroken) {
        comboRef.current = 0;
        setCombo(0);
      }

      if (lifeDelta < 0) {
        livesRef.current = Math.max(0, livesRef.current + lifeDelta);
        setLives(livesRef.current);
        if (livesRef.current <= 0) {
          gameAudio.crash();
          const res = updateHighScore('catchBest', scoreRef.current);
          setBest(res.stats.catchBest);
          if (res.isNewRecord) {
            setNewRecord(true);
            onScoreMsg?.(`Rekor baru Tangkap Kuliner: ${scoreRef.current} poin!`);
          }
          onStatsChange?.();
          phaseRef.current = 'ended';
          setPhase('ended');
          return;
        }
        gameAudio.wrong();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, addPop, onScoreMsg, onStatsChange]);

  return (
    <section className="p-5 sm:p-6 rounded-[30px] liquid-glass-strong space-y-4">
      <GameShellHeader
        title="Tangkap Kuliner Muna"
        subtitle="Geser keranjang untuk menangkap Kabuto, Kambuse, Lapa-lapa, Kasoami & Katumbu. Hindari batu!"
        stats={[
          {label: 'Skor', value: score, accent: true},
          {label: 'Rekor', value: best},
          {label: 'Kombo', value: `${combo}x`},
        ]}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {/* Explicit non-hue-only lives bar */}
      <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#5A4D45] dark:text-[#D5BEAD]">
        <span>Nyawa:</span>
        <div className="flex items-center gap-1" aria-label={`Sisa ${lives} nyawa`}>
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`w-4 h-4 transition-transform ${
                i < lives ? 'text-rose-600 fill-rose-500 scale-100' : 'text-black/15 dark:text-white/15 scale-90'
              }`}
            />
          ))}
        </div>
        <span className="font-mono-tabular">({lives}/3)</span>
      </div>

      <div
        ref={arenaRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerMove}
        className="relative h-80 max-w-[640px] mx-auto rounded-[24px] overflow-hidden bg-gradient-to-b from-[#FCE6B6] via-[#FFF4DC] to-[#D6E8C5] dark:from-[#3A281F] dark:via-[#2C2019] dark:to-[#223020] border border-black/10 dark:border-white/15 select-none touch-none shadow-inner"
      >
        {/* Subtle decorative hillside ground */}
        <div className="absolute bottom-0 inset-x-0 h-14 bg-gradient-to-t from-[#5C8D4A]/40 to-transparent pointer-events-none" />

        {drops.map((d) => (
          <div
            key={d.id}
            style={{left: `${d.x}%`, top: `${d.y}%`, transform: `translate(-50%, -50%) rotate(${d.rot}deg)`}}
            className="absolute flex flex-col items-center pointer-events-none will-change-transform"
          >
            <FoodSprite id={d.foodId} className="w-11 h-11 drop-shadow-md" />
            <span
              className={`text-[10px] font-extrabold leading-none px-1.5 py-0.5 rounded-md mt-0.5 whitespace-nowrap ${
                d.good ? 'bg-white/85 text-[#2C211C]' : 'bg-[#2C211C] text-[#FFAD9E]'
              }`}
            >
              {d.name}
            </span>
          </div>
        ))}

        {/* Score floating pop feedback */}
        {pops.map((p) => (
          <motion.div
            key={p.id}
            initial={{opacity: 1, y: 0, scale: 0.9}}
            animate={{opacity: 0, y: -28, scale: 1.12}}
            transition={{duration: 0.65}}
            style={{left: `${p.x}%`, top: `${p.y}%`}}
            className={`absolute -translate-x-1/2 pointer-events-none font-display font-bold text-sm drop-shadow ${
              p.good ? 'text-[#24661D] dark:text-[#A4F097]' : 'text-rose-600 dark:text-rose-300'
            }`}
          >
            {p.text}
          </motion.div>
        ))}

        {/* Woven Muna basket */}
        <div
          style={{left: `${basketX}%`}}
          className="absolute bottom-3 -translate-x-1/2 w-24 h-12 pointer-events-none will-change-transform"
        >
          <svg viewBox="0 0 96 48" className="w-full h-full drop-shadow-lg" aria-hidden="true">
            <rect x="4" y="4" width="88" height="10" rx="5" fill="#E3B35E" stroke="#683D18" strokeWidth="2.2" />
            <path d="M10 14h76l-10 29H20L10 14Z" fill="#7D4C34" stroke="#3D2013" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M24 14l4 28M40 14l2 28M56 14l-2 28M72 14l-4 28" stroke="#D19A52" strokeWidth="2" opacity="0.8" />
          </svg>
        </div>

        <AnimatePresence>
          {phase !== 'playing' && (
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.18}}
              className="absolute inset-0 bg-[#1F1510]/58 backdrop-blur-[3px] flex flex-col items-center justify-center gap-4 text-white p-5 text-center"
            >
              {phase === 'title' ? (
                <>
                  <div className="space-y-1">
                    <div className="font-display text-2xl sm:text-3xl font-bold">Tangkap Pangan Khas Muna</div>
                    <p className="text-xs sm:text-sm text-white/85 max-w-sm">
                      Seret langsung dengan jari/mouse atau gunakan tombol panah. 5 kombo berturut-turut dapat bonus +5 poin.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startGame}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#5FA052] hover:bg-[#528F46] text-white text-sm font-extrabold cursor-pointer shadow-lg transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Mulai Bermain
                  </button>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    {newRecord && (
                      <div className="text-xs font-extrabold text-[#FFE082] inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" /> Rekor Baru!
                      </div>
                    )}
                    <div className="font-display text-3xl font-bold font-mono-tabular">Skor {score}</div>
                    <div className="text-xs text-white/80 font-mono-tabular">Rekor terbaik: {best}</div>
                  </div>
                  <button
                    type="button"
                    onClick={startGame}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#5FA052] hover:bg-[#528F46] text-white text-sm font-extrabold cursor-pointer shadow-lg transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Main Lagi
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tactile touch controls */}
      <div className="flex items-center justify-center gap-4">
        <motion.button
          type="button"
          whileTap={{scale: 0.9}}
          onClick={() => moveBasket(basketRef.current - 12)}
          disabled={phase !== 'playing'}
          className="w-16 h-12 rounded-2xl bg-[#7B4F3E] text-white flex items-center justify-center shadow-md cursor-pointer disabled:opacity-40"
          aria-label="Geser keranjang ke kiri"
        >
          <ChevronLeft className="w-6 h-6" />
        </motion.button>
        <span className="text-xs font-semibold text-[#6E625A] dark:text-[#D5BEAD]">Seret / Panah Kiri-Kanan</span>
        <motion.button
          type="button"
          whileTap={{scale: 0.9}}
          onClick={() => moveBasket(basketRef.current + 12)}
          disabled={phase !== 'playing'}
          className="w-16 h-12 rounded-2xl bg-[#7B4F3E] text-white flex items-center justify-center shadow-md cursor-pointer disabled:opacity-40"
          aria-label="Geser keranjang ke kanan"
        >
          <ChevronRight className="w-6 h-6" />
        </motion.button>
      </div>
    </section>
  );
};

/* ============================================================================
 * 3. POLA TENUN BHETA — Cancellable Sequence Memory Medallion
 * ============================================================================ */
const BHETA_TILES = [
  {id: 0, label: 'Hutan', color: '#4E8F43', glow: '#9BE888', posClass: 'col-start-2 row-start-1'},
  {id: 1, label: 'Emas', color: '#DC9A2E', glow: '#FFE285', posClass: 'col-start-3 row-start-2'},
  {id: 2, label: 'Laut', color: '#338FC4', glow: '#96DCFF', posClass: 'col-start-2 row-start-3'},
  {id: 3, label: 'Oker', color: '#BE563D', glow: '#FFAD99', posClass: 'col-start-1 row-start-2'},
];

export const BhetaPatternGame: React.FC<CommonGameProps> = ({onScoreMsg, onStatsChange}) => {
  const {muted, toggleMute} = useMuteState();
  const [sequence, setSequence] = useState<number[]>([]);
  const [userIdx, setUserIdx] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'showing' | 'input' | 'lost'>('idle');
  const [level, setLevel] = useState(0);
  const [best, setBest] = useState<number>(() => loadGameStats().bhetaBest);

  const runTokenRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    runTokenRef.current += 1;
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearTimers();
      const token = runTokenRef.current;
      setStatus('showing');
      setLit(null);
      setUserIdx(0);

      let elapsed = 320;
      const stepOn = Math.max(290, 460 - seq.length * 14);
      const stepGap = Math.max(150, 260 - seq.length * 8);

      seq.forEach((tileId) => {
        schedule(() => {
          if (runTokenRef.current !== token) return;
          setLit(tileId);
          gameAudio.note(tileId);
        }, elapsed);
        elapsed += stepOn;
        schedule(() => {
          if (runTokenRef.current !== token) return;
          setLit(null);
        }, elapsed);
        elapsed += stepGap;
      });

      schedule(() => {
        if (runTokenRef.current !== token) return;
        setStatus('input');
      }, elapsed);
    },
    [clearTimers, schedule]
  );

  const startNew = useCallback(() => {
    const first = [Math.floor(Math.random() * 4)];
    setSequence(first);
    setLevel(1);
    playSequence(first);
  }, [playSequence]);

  const handleTileTap = (id: number) => {
    if (status !== 'input') return;
    setLit(id);
    gameAudio.note(id);
    schedule(() => setLit((cur) => (cur === id ? null : cur)), 190);

    if (sequence[userIdx] !== id) {
      clearTimers();
      setStatus('lost');
      gameAudio.crash();
      const completed = Math.max(0, sequence.length - 1);
      const res = updateHighScore('bhetaBest', completed);
      setBest(res.stats.bhetaBest);
      if (res.isNewRecord && completed > 0) {
        onScoreMsg?.(`Rekor baru Pola Tenun Bheta: Level ${completed}!`);
      }
      onStatsChange?.();
      return;
    }

    if (userIdx + 1 === sequence.length) {
      const completed = sequence.length;
      const res = updateHighScore('bhetaBest', completed);
      setBest(res.stats.bhetaBest);
      if (res.isNewRecord) onStatsChange?.();

      const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
      setSequence(nextSeq);
      setLevel(nextSeq.length);
      schedule(() => playSequence(nextSeq), 540);
    } else {
      setUserIdx((i) => i + 1);
    }
  };

  const statusText =
    status === 'showing'
      ? 'Perhatikan urutan warna...'
      : status === 'input'
      ? `Giliran kamu (${userIdx}/${sequence.length})`
      : status === 'lost'
      ? `Salah urutan · Mencapai level ${Math.max(0, sequence.length - 1)}`
      : 'Tekan Mulai Pola untuk bermain';

  return (
    <section className="p-5 sm:p-6 rounded-[30px] liquid-glass-strong space-y-5">
      <GameShellHeader
        title="Pola Tenun Bheta"
        subtitle="Amati urutan kilau wajik tenun khas Muna beserta nada pentatoniknya, lalu ketuk ulang."
        stats={[
          {label: 'Level', value: level, accent: true},
          {label: 'Rekor', value: best},
        ]}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {/* Status + progress dots */}
      <div className="flex flex-col items-center gap-2.5 text-center">
        <div className="text-sm font-bold text-[#3A2D25] dark:text-[#FFF0DD]">{statusText}</div>
        {sequence.length > 0 && status !== 'lost' && (
          <div className="flex items-center justify-center gap-1.5 flex-wrap max-w-xs" aria-hidden="true">
            {sequence.map((_, i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all duration-150 ${
                  i < userIdx
                    ? 'w-5 bg-[#5FA052]'
                    : i === userIdx && status === 'input'
                    ? 'w-4 bg-[#E5A63B]'
                    : 'w-2 bg-black/15 dark:bg-white/20'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Diamond loom medallion */}
      <div className="grid grid-cols-3 grid-rows-3 gap-3 sm:gap-4 w-[284px] sm:w-[320px] mx-auto py-3 items-center justify-items-center">
        {BHETA_TILES.map((tile) => {
          const active = lit === tile.id;
          return (
            <motion.button
              key={tile.id}
              type="button"
              whileTap={{scale: status === 'input' ? 0.92 : 1}}
              onClick={() => handleTileTap(tile.id)}
              disabled={status !== 'input'}
              style={{
                backgroundColor: active ? tile.glow : tile.color,
                boxShadow: active ? `0 0 32px ${tile.glow}` : '0 8px 18px rgba(32, 20, 14, 0.22)',
              }}
              className={`${tile.posClass} w-[84px] h-[84px] sm:w-[94px] sm:h-[94px] rounded-[22px] rotate-45 border-[3px] border-white/85 flex items-center justify-center cursor-pointer disabled:cursor-default transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1916]`}
              aria-label={`Wajik ${tile.label}`}
            >
              <span className="-rotate-45 text-white font-display font-bold text-sm drop-shadow-sm select-none">
                {tile.label}
              </span>
            </motion.button>
          );
        })}

        {/* Center woven medallion emblem */}
        <div className="col-start-2 row-start-2 w-14 h-14 rounded-2xl rotate-45 bg-[#FFF6E5] dark:bg-[#3A2720] border-2 border-[#C99B58] flex items-center justify-center shadow-inner">
          <span className="-rotate-45 font-mono-tabular font-extrabold text-sm text-[#7B4F3E] dark:text-[#FFE099]">
            {level || '·'}
          </span>
        </div>
      </div>

      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#7B4F3E] hover:bg-[#663F30] text-white text-sm font-extrabold shadow-md cursor-pointer transition"
        >
          {status === 'idle' ? <Play className="w-4 h-4 fill-current" /> : <RotateCcw className="w-4 h-4" />}
          {status === 'idle' ? 'Mulai Pola' : 'Ulangi Permainan'}
        </button>
      </div>
    </section>
  );
};

/* ============================================================================
 * 4. SUSUN KATA MUNA — Wooden Letter-Tile Rack + Round Summary
 * ============================================================================ */
const SCRAMBLE_WORDS = [
  {word: 'KAGHATI', meaning: 'Layang-layang daun tradisional khas Muna.', hint: 'Dimainkan saat angin bertiup kencang.'},
  {word: 'KABUTO', meaning: 'Olahan singkong kering makanan pokok Muna.', hint: 'Biasa disajikan dengan kelapa parut.'},
  {word: 'BHETA', meaning: 'Sarung tenun tradisional bermotif garis & wajik.', hint: 'Dikenakan bersama baju adat Bhadu.'},
  {word: 'KAMPURUI', meaning: 'Ikat kepala adat pria dalam busana tradisional.', hint: 'Simbol wibawa dan tata krama pria Muna.'},
  {word: 'KABHANTI', meaning: 'Syair atau nyanyian tradisi lisan masyarakat.', hint: 'Sering dituturkan dalam acara adat.'},
  {word: 'KARIA', meaning: 'Tradisi pingitan adat bagi remaja putri Muna.', hint: 'Puncaknya diwarnai tarian Linda.'},
  {word: 'NAPABALE', meaning: 'Danau air asin yang terhubung ke laut lewat gua.', hint: 'Salah satu destinasi ikonik di Muna.'},
  {word: 'MELEURA', meaning: 'Pantai pasir putih bertebing karst di Muna.', hint: 'Terkenal akan air laut jernih berwarna toska.'},
];

function shuffleLetters(word: string): string[] {
  const arr = word.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.join('') === word && arr.length > 1) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export const WordScrambleGame: React.FC<CommonGameProps> = ({onScoreMsg, onStatsChange}) => {
  const {muted, toggleMute} = useMuteState();
  const [idx, setIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [solved, setSolved] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState<number>(() => loadGameStats().scrambleBest);
  const [result, setResult] = useState<'none' | 'win' | 'wrong'>('none');
  const [finished, setFinished] = useState(false);

  const current = SCRAMBLE_WORDS[idx];
  const [pool, setPool] = useState<Array<{ch: string; id: number}>>(() =>
    shuffleLetters(current.word).map((ch, i) => ({ch, id: i}))
  );
  const [picked, setPicked] = useState<Array<{ch: string; id: number}>>([]);

  const loadWord = useCallback((nextIdx: number) => {
    setIdx(nextIdx);
    setPool(shuffleLetters(SCRAMBLE_WORDS[nextIdx].word).map((ch, i) => ({ch, id: i})));
    setPicked([]);
    setResult('none');
    setShowHint(false);
  }, []);

  const pickLetter = useCallback(
    (item: {ch: string; id: number}) => {
      if (result === 'win' || finished) return;
      gameAudio.tap();
      const nextPicked = [...picked, item];
      setPicked(nextPicked);
      setPool((prev) => prev.filter((p) => p.id !== item.id));
      setResult('none');

      if (nextPicked.length === current.word.length) {
        const guess = nextPicked.map((x) => x.ch).join('');
        if (guess === current.word) {
          setResult('win');
          const nextSolved = solved + 1;
          setSolved(nextSolved);
          setStreak((s) => s + 1);
          gameAudio.bonus();
          const res = updateHighScore('scrambleBest', nextSolved);
          setBest(res.stats.scrambleBest);
          if (res.isNewRecord) onStatsChange?.();
        } else {
          setResult('wrong');
          setStreak(0);
          gameAudio.wrong();
        }
      }
    },
    [result, finished, picked, current.word, solved, onStatsChange]
  );

  const unpickLetter = useCallback(
    (item: {ch: string; id: number}) => {
      if (result === 'win' || finished) return;
      gameAudio.tap();
      setPicked((prev) => prev.filter((p) => p.id !== item.id));
      setPool((prev) => [...prev, item]);
      setResult('none');
    },
    [result, finished]
  );

  const popLast = useCallback(() => {
    if (picked.length === 0 || result === 'win' || finished) return;
    unpickLetter(picked[picked.length - 1]);
  }, [picked, result, finished, unpickLetter]);

  const advance = useCallback(() => {
    if (idx + 1 >= SCRAMBLE_WORDS.length) {
      setFinished(true);
      gameAudio.win();
      if (solved >= SCRAMBLE_WORDS.length) {
        onScoreMsg?.('Luar biasa! Semua kata Muna berhasil disusun!');
      }
    } else {
      loadWord(idx + 1);
    }
  }, [idx, solved, loadWord, onScoreMsg]);

  const restartAll = useCallback(() => {
    setSolved(0);
    setStreak(0);
    setFinished(false);
    loadWord(0);
  }, [loadWord]);

  // Keyboard support for typing letters directly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        popLast();
      } else if (e.key === 'Enter' && result === 'win') {
        e.preventDefault();
        advance();
      } else if (/^[a-zA-Z]$/.test(e.key) && result !== 'win') {
        const up = e.key.toUpperCase();
        const found = pool.find((p) => p.ch === up);
        if (found) pickLetter(found);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished, popLast, result, advance, pool, pickLetter]);

  const progressPct = Math.round(((idx + (result === 'win' ? 1 : 0)) / SCRAMBLE_WORDS.length) * 100);

  return (
    <section className="p-5 sm:p-6 rounded-[30px] liquid-glass-strong space-y-5">
      <GameShellHeader
        title="Susun Kata Muna"
        subtitle="Rangkai kepingan huruf kayu menjadi kosakata dan nama khas daerah Muna."
        stats={[
          {label: 'Kata', value: `${Math.min(idx + 1, SCRAMBLE_WORDS.length)}/${SCRAMBLE_WORDS.length}`},
          {label: 'Beruntun', value: streak, accent: true},
          {label: 'Rekor', value: `${best}/${SCRAMBLE_WORDS.length}`},
        ]}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {/* Thin progress bar */}
      <div className="h-2 rounded-full bg-black/8 dark:bg-white/12 overflow-hidden">
        <div
          className="h-full bg-[#5FA052] transition-all duration-300 rounded-full"
          style={{width: `${finished ? 100 : progressPct}%`}}
        />
      </div>

      {finished ? (
        <div className="py-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#5FA052]/18 text-[#2F6825] dark:text-[#98DF88] flex items-center justify-center mx-auto">
            <Trophy className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-3xl font-bold">Sesi Selesai!</h3>
            <p className="text-sm font-semibold text-[#6E625A] dark:text-[#D5BEAD] font-mono-tabular">
              Kamu berhasil menyusun {solved} dari {SCRAMBLE_WORDS.length} kata budaya Muna.
            </p>
          </div>
          <button
            type="button"
            onClick={restartAll}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#5FA052] text-white text-sm font-extrabold cursor-pointer shadow-md"
          >
            <RotateCcw className="w-4 h-4" />
            Main Lagi
          </button>
        </div>
      ) : (
        <div className="space-y-5 text-center">
          <div className="space-y-1.5">
            <p className="text-sm sm:text-base font-bold text-[#2C211C] dark:text-[#FFF6EB]">
              {current.meaning}
            </p>
            {showHint ? (
              <p className="text-xs font-semibold text-[#7B4F3E] dark:text-[#FFE099]">
                Petunjuk tambahan: {current.hint} (Awali dengan huruf &ldquo;{current.word[0]}&rdquo;)
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#7B4F3E] dark:text-[#E5BE71] hover:underline cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Tampilkan petunjuk tambahan
              </button>
            )}
          </div>

          {/* Answer slot tray */}
          <div className="flex flex-wrap items-center justify-center gap-2 min-h-[68px] p-4 rounded-2xl bg-[#5C3A2C]/10 dark:bg-white/8 border border-black/8 dark:border-white/10">
            {Array.from({length: current.word.length}).map((_, i) => {
              const item = picked[i];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => item && unpickLetter(item)}
                  aria-label={item ? `Hapus huruf ${item.ch}` : `Slot ${i + 1}`}
                  className={`w-11 h-12 sm:w-12 sm:h-[52px] rounded-xl font-display font-bold text-xl border-b-[3px] transition-all cursor-pointer flex items-center justify-center ${
                    item
                      ? result === 'win'
                        ? 'bg-[#5FA052] text-white border-[#376E2E] shadow-md'
                        : result === 'wrong'
                        ? 'bg-rose-600 text-white border-rose-800 shadow-md'
                        : 'bg-[#FFF9EE] dark:bg-[#493127] text-[#1E1916] dark:text-[#FFF6EB] border-[#C99B58] shadow-sm'
                      : 'bg-white/45 dark:bg-white/5 border border-dashed border-[#7B4F3E]/40 cursor-default'
                  }`}
                >
                  {item?.ch || ''}
                </button>
              );
            })}
          </div>

          {/* Feedback text */}
          {result === 'win' && (
            <div className="text-sm font-extrabold text-[#2D6E26] dark:text-[#98DF88] inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" /> Tepat sekali! Kata: {current.word}
            </div>
          )}
          {result === 'wrong' && (
            <div className="text-sm font-extrabold text-rose-600 dark:text-rose-300">
              Urutan belum tepat — ketuk huruf untuk menyusun ulang.
            </div>
          )}

          {/* Wooden letter rack */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 min-h-[54px]">
            {pool.map((item) => (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{y: -2}}
                whileTap={{scale: 0.9}}
                onClick={() => pickLetter(item)}
                className="w-11 h-12 sm:w-12 sm:h-[52px] rounded-xl bg-gradient-to-b from-[#8F5F4B] to-[#6E4434] border-b-[4px] border-[#4A2B1F] text-[#FFF9EE] font-display font-bold text-xl shadow-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5FA052]"
              >
                {item.ch}
              </motion.button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={popLast}
              disabled={picked.length === 0 || result === 'win'}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-glass-chip text-xs font-bold cursor-pointer disabled:opacity-40"
            >
              <Delete className="w-3.5 h-3.5" />
              Hapus
            </button>
            <button
              type="button"
              onClick={() => loadWord(idx)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-glass-chip text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Acak Ulang
            </button>
            <button
              type="button"
              onClick={advance}
              className="px-6 py-2.5 rounded-xl bg-[#5FA052] hover:bg-[#528F46] text-white text-xs font-extrabold shadow-sm cursor-pointer transition"
            >
              {result === 'win'
                ? idx + 1 >= SCRAMBLE_WORDS.length
                  ? 'Lihat Hasil'
                  : 'Kata Berikutnya'
                : 'Lewati Kata'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

/* ============================================================================
 * 5. COCOKKAN KARTU MUNA — Real 3D Flip + Safe Timers + Elapsed Time
 * ============================================================================ */
const MEMORY_PAIRS = [
  {id: 'kaghati', muna: 'Kaghati', indo: 'Layang-layang daun'},
  {id: 'bheta', muna: 'Bheta', indo: 'Sarung tenun adat'},
  {id: 'kampurui', muna: 'Kampurui', indo: 'Ikat kepala pria'},
  {id: 'kabuto', muna: 'Kabuto', indo: 'Olahan singkong kering'},
  {id: 'karia', muna: 'Karia', indo: 'Tradisi pingitan adat'},
  {id: 'kabhanti', muna: 'Kabhanti', indo: 'Syair & nyanyian lisan'},
];

interface MemoryCard {
  uid: string;
  pairId: string;
  text: string;
  kind: 'muna' | 'indo';
}

function buildShuffledDeck(): MemoryCard[] {
  const deck: MemoryCard[] = [];
  for (const pair of MEMORY_PAIRS) {
    deck.push({uid: `${pair.id}_m`, pairId: pair.id, text: pair.muna, kind: 'muna'});
    deck.push({uid: `${pair.id}_i`, pairId: pair.id, text: pair.indo, kind: 'indo'});
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const MemoryMatchGame: React.FC<{onNotify: (m: string) => void; onStatsChange?: () => void}> = ({
  onNotify,
  onStatsChange,
}) => {
  const {muted, toggleMute} = useMuteState();
  const [deck, setDeck] = useState<MemoryCard[]>(() => buildShuffledDeck());
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [bestMoves, setBestMoves] = useState<number>(() => loadGameStats().memoryBestMoves);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [started, setStarted] = useState(false);

  const lockRef = useRef(false);
  const mismatchTimerRef = useRef<number | null>(null);

  const allMatched = useMemo(() => matched.size === MEMORY_PAIRS.length, [matched.size]);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current !== null) window.clearTimeout(mismatchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!started || allMatched) return;
    const tid = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(tid);
  }, [started, allMatched]);

  const handleCardFlip = (card: MemoryCard) => {
    if (lockRef.current || flipped.includes(card.uid) || matched.has(card.pairId)) return;
    if (!started) setStarted(true);
    gameAudio.flip();

    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const first = deck.find((c) => c.uid === nextFlipped[0]);
      if (first && first.pairId === card.pairId) {
        const nextMatched = new Set(matched);
        nextMatched.add(card.pairId);
        setMatched(nextMatched);
        setFlipped([]);
        gameAudio.score();
        if (nextMatched.size === MEMORY_PAIRS.length) {
          gameAudio.win();
          const res = updateBestMoves(nextMoves);
          setBestMoves(res.stats.memoryBestMoves);
          onNotify(
            res.isNewRecord
              ? `Rekor baru! Selesai dalam ${nextMoves} langkah.`
              : `Selesai! Semua pasangan ditemukan dalam ${nextMoves} langkah.`
          );
          onStatsChange?.();
        }
      } else {
        lockRef.current = true;
        gameAudio.wrong();
        if (mismatchTimerRef.current !== null) window.clearTimeout(mismatchTimerRef.current);
        mismatchTimerRef.current = window.setTimeout(() => {
          setFlipped([]);
          lockRef.current = false;
          mismatchTimerRef.current = null;
        }, 700);
      }
    }
  };

  const reset = () => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    lockRef.current = false;
    setDeck(buildShuffledDeck());
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setElapsedSec(0);
    setStarted(false);
    gameAudio.tap();
  };

  const formatTime = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <section className="p-5 sm:p-6 rounded-[30px] liquid-glass-strong space-y-5">
      <GameShellHeader
        title="Cocokkan Kata Muna"
        subtitle="Balik dua kartu untuk memasangkan kosakata Muna dengan artinya."
        stats={[
          {label: 'Langkah', value: moves},
          {label: 'Waktu', value: formatTime(elapsedSec)},
          {label: 'Pasangan', value: `${matched.size}/${MEMORY_PAIRS.length}`, accent: true},
          {label: 'Terbaik', value: bestMoves ? `${bestMoves} lgk` : '-'},
        ]}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {allMatched && (
        <div className="p-4 rounded-2xl bg-[#5FA052]/16 border border-[#5FA052]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7 text-[#3E7D33] dark:text-[#98DF88]" />
            <div>
              <div className="font-display font-bold text-base">Semua Pasangan Terhubung!</div>
              <div className="text-xs font-semibold text-[#5E524A] dark:text-[#D5BEAD] font-mono-tabular">
                Selesai dalam {moves} langkah · {formatTime(elapsedSec)}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5FA052] text-white text-xs font-extrabold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Main Lagi
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-3.5">
        {deck.map((card) => {
          const isMatched = matched.has(card.pairId);
          const isOpen = flipped.includes(card.uid) || isMatched;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardFlip(card)}
              aria-label={isOpen ? card.text : 'Kartu tertutup'}
              className="wuna-flip-scene h-24 sm:h-28 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5FA052] rounded-2xl"
            >
              <div className={`wuna-flip-inner ${isOpen ? 'is-flipped' : ''}`}>
                {/* Woven Muna Bheta Card Back */}
                <div className="wuna-flip-face rounded-2xl bg-gradient-to-br from-[#7B4F3E] to-[#4E2F23] border-2 border-[#E5BE71]/70 shadow-md flex items-center justify-center">
                  <svg viewBox="0 0 60 60" className="w-10 h-10 opacity-85" aria-hidden="true">
                    <path d="M30 6L54 30L30 54L6 30Z" fill="none" stroke="#F6DFB1" strokeWidth="2.4" />
                    <path d="M30 16L44 30L30 44L16 30Z" fill="#F6DFB1" fillOpacity="0.18" stroke="#F6DFB1" strokeWidth="1.6" />
                    <circle cx="30" cy="30" r="3.5" fill="#F6DFB1" />
                  </svg>
                </div>

                {/* Card Front */}
                <div
                  className={`wuna-flip-face wuna-flip-back rounded-2xl p-2.5 flex flex-col items-center justify-center text-center border-2 shadow-sm ${
                    isMatched
                      ? 'bg-[#5FA052] text-white border-[#3B7334]'
                      : 'bg-[#FFFDF8] dark:bg-[#3A2720] text-[#1E1916] dark:text-[#FFF6EB] border-[#E5BE71]'
                  }`}
                >
                  <span
                    className={`text-[10px] font-extrabold tracking-wide mb-1 ${
                      isMatched
                        ? 'text-white/85'
                        : card.kind === 'muna'
                        ? 'text-[#3F7B35] dark:text-[#98DF88]'
                        : 'text-[#8E5B3E] dark:text-[#E5BE71]'
                    }`}
                  >
                    {card.kind === 'muna' ? 'Wamba Wuna' : 'Arti'}
                  </span>
                  <span className="font-display text-sm sm:text-[15px] font-bold leading-tight">{card.text}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl liquid-glass-chip text-xs font-extrabold text-[#3A2D25] dark:text-[#FFF6EB] cursor-pointer hover:scale-[1.02] transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Acak Ulang Kartu
        </button>
      </div>
    </section>
  );
};

/* ============================================================================
 * 6. TEBAK GAMBAR BUDAYA — Safe Fallback Images + Cultural Fact + Summary
 * ============================================================================ */
const VISUAL_CLUES = [
  {
    image: FALLBACK_IMAGES.cave,
    answer: 'Gua Liang Kabori',
    clue: 'Dinding karst berlukis oker merah purba bergambar perahu & cap tangan.',
    fact: 'Terletak di Kecamatan Lohia, Gua Liang Kabori menyimpan ratusan lukisan cadas prasejarah.',
    source: 'Dokumentasi Balai Pelestarian Kebudayaan',
    options: ['Gua Liang Kabori', 'Danau Napabale', 'Tenun Bheta'],
  },
  {
    image: FALLBACK_IMAGES.coast,
    answer: 'Danau Napabale',
    clue: 'Danau air asin hijau toska yang terhubung ke laut lewat terowongan gua.',
    fact: 'Saat air surut, pengunjung dapat melintasi terowongan alami dari danau menuju Selat Buton.',
    source: 'Arsip Pariwisata Kabupaten Muna',
    options: ['Gua Liang Kabori', 'Danau Napabale', 'Kuliner Kabuto'],
  },
  {
    image: FALLBACK_IMAGES.tenun,
    answer: 'Tenun Bheta & Kampurui',
    clue: 'Kain tenun bergaris-garis khas Muna lengkap dengan ikat kepala adat.',
    fact: 'Kampurui dikenakan pria dalam upacara adat sebagai pelengkap bhadu dan bheta.',
    source: 'Dokumentasi Busana Adat Muna',
    options: ['Tari Linda', 'Tenun Bheta & Kampurui', 'Ganda Muna'],
  },
  {
    image: FALLBACK_IMAGES.culinary,
    answer: 'Kuliner Kabuto & Kambuse',
    clue: 'Hidangan singkong kering & jagung rebus tradisional dari tanah karst.',
    fact: 'Kabuto diolah dari singkong yang difermentasi dan dikeringkan, lalu dikukus bersama kelapa parut.',
    source: 'Dokumentasi Pangan Lokal Muna',
    options: ['Kuliner Kabuto & Kambuse', 'Danau Napabale', 'Kaghati'],
  },
  {
    image: FALLBACK_IMAGES.dance,
    answer: 'Tari Linda',
    clue: 'Tarian anggun dengan selendang dalam rangkaian tradisi Karia Muna.',
    fact: 'Tari Linda dibawakan oleh remaja putri setelah menjalani prosesi pingitan adat Karia.',
    source: 'Dokumentasi Seni Tari Muna',
    options: ['Tenun Bheta', 'Tari Linda', 'Gua Liang Kabori'],
  },
];

export const VisualGuessGame: React.FC<CommonGameProps> = ({onScoreMsg, onStatsChange}) => {
  const {muted, toggleMute} = useMuteState();
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [best, setBest] = useState<number>(() => loadGameStats().visualBest);
  const [picked, setPicked] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const item = VISUAL_CLUES[idx];

  const handlePick = (opt: string) => {
    if (picked || finished) return;
    setPicked(opt);
    if (opt === item.answer) {
      setScore((s) => s + 20);
      setCorrectCount((c) => c + 1);
      gameAudio.score();
    } else {
      gameAudio.wrong();
    }
  };

  const nextStep = () => {
    if (idx + 1 >= VISUAL_CLUES.length) {
      setFinished(true);
      gameAudio.win();
      const res = updateHighScore('visualBest', score);
      setBest(res.stats.visualBest);
      if (res.isNewRecord && score > 0) {
        onScoreMsg?.(`Rekor baru Tebak Gambar: ${score} poin!`);
      }
      onStatsChange?.();
    } else {
      setPicked(null);
      setImgFailed(false);
      setIdx((i) => i + 1);
    }
  };

  const restart = () => {
    setIdx(0);
    setScore(0);
    setCorrectCount(0);
    setPicked(null);
    setImgFailed(false);
    setFinished(false);
    gameAudio.tap();
  };

  return (
    <section className="p-5 sm:p-6 rounded-[30px] liquid-glass-strong space-y-5">
      <GameShellHeader
        title="Tebak Gambar Budaya"
        subtitle="Amati ilustrasi warisan budaya Muna dan pilih jawaban paling tepat."
        stats={[
          {label: 'Soal', value: `${idx + 1}/${VISUAL_CLUES.length}`},
          {label: 'Skor', value: score, accent: true},
          {label: 'Rekor', value: best},
        ]}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {finished ? (
        <div className="py-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#F2A53B]/20 text-[#9A5E08] dark:text-[#FFE099] flex items-center justify-center mx-auto">
            <Star className="w-8 h-8 fill-current" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-3xl font-bold font-mono-tabular">Skor Akhir: {score}/100</h3>
            <p className="text-sm font-semibold text-[#6E625A] dark:text-[#D5BEAD]">
              Menjawab benar {correctCount} dari {VISUAL_CLUES.length} ilustrasi budaya Muna.
            </p>
          </div>
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#5FA052] text-white text-sm font-extrabold cursor-pointer shadow-md"
          >
            <RotateCcw className="w-4 h-4" />
            Main Lagi
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-12 gap-5 items-stretch">
          <div className="md:col-span-6 relative rounded-[22px] overflow-hidden border border-black/10 dark:border-white/15 bg-[#3B251B] shadow-md aspect-[16/10] md:aspect-auto min-h-[220px]">
            {imgFailed ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center text-[#FFF6EB]">
                <Eye className="w-8 h-8 opacity-75" />
                <div className="text-xs font-semibold opacity-85">Petunjuk: {item.clue}</div>
              </div>
            ) : (
              <img
                src={item.image}
                alt="Ilustrasi warisan budaya Muna untuk ditebak"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E140F]/85 via-[#1E140F]/45 to-transparent p-3.5 text-white">
              <p className="text-xs font-semibold leading-snug">{item.clue}</p>
            </div>
          </div>

          <div className="md:col-span-6 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              {item.options.map((opt, optIdx) => {
                const isCorrect = opt === item.answer;
                const letter = ['A', 'B', 'C'][optIdx] || String(optIdx + 1);
                const cls = !picked
                  ? 'bg-white/88 dark:bg-white/10 hover:bg-white dark:hover:bg-white/16 border-black/10 dark:border-white/15 text-[#1E1916] dark:text-[#FFF6EB]'
                  : isCorrect
                  ? 'bg-[#5FA052] text-white border-[#3B7334]'
                  : picked === opt
                  ? 'bg-rose-600 text-white border-rose-800'
                  : 'bg-white/40 dark:bg-white/5 opacity-55 border-transparent text-[#1E1916] dark:text-[#FFF6EB]';
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileTap={!picked ? {scale: 0.98} : undefined}
                    onClick={() => handlePick(opt)}
                    disabled={Boolean(picked)}
                    className={`w-full text-left px-4 py-3.5 rounded-2xl border-2 text-sm font-bold cursor-pointer disabled:cursor-default transition flex items-center gap-3 min-h-[52px] ${cls}`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-black/8 dark:bg-white/15 flex items-center justify-center text-xs font-mono-tabular shrink-0">
                      {letter}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {picked && isCorrect && <Check className="w-4 h-4 shrink-0" />}
                  </motion.button>
                );
              })}
            </div>

            {picked && (
              <motion.div
                initial={{opacity: 0, y: 6}}
                animate={{opacity: 1, y: 0}}
                className="p-4 rounded-2xl bg-black/5 dark:bg-white/8 space-y-2.5"
              >
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-[#2D6E26] dark:text-[#98DF88]">
                    {picked === item.answer ? 'Jawaban Benar (+20)' : `Jawaban tepat: ${item.answer}`}
                  </div>
                  <p className="text-xs leading-relaxed text-[#4A3F38] dark:text-[#E5D3C5]">{item.fact}</p>
                  <p className="text-[11px] text-[#7A6B61] dark:text-[#B9A495]">Sumber: {item.source}</p>
                </div>
                <button
                  type="button"
                  onClick={nextStep}
                  className="w-full py-2.5 rounded-xl bg-[#7B4F3E] hover:bg-[#663F30] text-white text-xs font-extrabold cursor-pointer transition"
                >
                  {idx + 1 >= VISUAL_CLUES.length ? 'Lihat Ringkasan Skor' : 'Gambar Berikutnya'}
                </button>
              </motion.div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
