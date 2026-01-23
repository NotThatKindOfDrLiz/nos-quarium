import { useEffect, useRef, useState } from 'react';
import { Fish, Decoration, BackgroundType } from '@/types/aquarium';
import { cn } from '@/lib/utils';

interface AquariumCanvasProps {
  fish: Fish[];
  decorations: Decoration[];
  background: BackgroundType;
  onFishUpdate?: (fish: Fish[]) => void;
  className?: string;
  interactive?: boolean;
}

const AQUARIUM_BUILD = 'tank-polish-v5';

export function AquariumCanvas({
  fish,
  decorations,
  background,
  onFishUpdate,
  className,
  interactive = false,
}: AquariumCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const [localFish, setLocalFish] = useState<Fish[]>(fish);

  // Update local fish when prop changes
  useEffect(() => {
    setLocalFish(fish);
  }, [fish]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateFish = () => {
      setLocalFish((prevFish) => {
        const newFish = prevFish.map((f) => {
          let { x, y, velocityX, velocityY, direction, species } = f;

          // Bottom-dwelling creatures (crabs, lobsters, starfish) stay on the bottom
          const isBottomDweller = species === 'crab' || species === 'lobster' || species === 'starfish';
          
          if (isBottomDweller) {
            // Keep on the bottom with horizontal movement only
            const bottomY = canvas.height - 40;
            y = bottomY;
            velocityY = 0;
            
            // Update horizontal position
            x += velocityX;
            
            // Bounce off walls
            if (x <= 0 || x >= canvas.width - 50) {
              velocityX = -velocityX;
              direction = velocityX > 0 ? 'right' : 'left';
            }
            
            // Occasional direction changes
            if (Math.random() < 0.01) {
              velocityX = (Math.random() - 0.5) * 2;
              direction = velocityX > 0 ? 'right' : 'left';
            }
            
            // Starfish barely move
            if (species === 'starfish') {
              velocityX *= 0.3;
            }
          } else {
            // Swimming fish - normal behavior
          // Update position
          x += velocityX;
          y += velocityY;

          // Gently steer fish to face their movement direction
          if (Math.abs(velocityX) > 0.02) {
            direction = velocityX > 0 ? 'right' : 'left';
          }

          // Bounce off walls
          if (x <= 0 || x >= canvas.width - 40) {
            velocityX = -velocityX;
            direction = velocityX > 0 ? 'right' : 'left';
          }
          if (y <= 0 || y >= canvas.height - 30) {
            velocityY = -velocityY;
          }

          // Random direction changes
          if (Math.random() < 0.01) {
            velocityY += (Math.random() - 0.5) * 0.5;
            velocityY = Math.max(-1, Math.min(1, velocityY));
          }

          direction = velocityX >= 0 ? 'right' : 'left';
          return { ...f, x, y, velocityX, velocityY, direction };
        });

        if (onFishUpdate) {
          onFishUpdate(newFish);
        }

        return newFish;
      });
    };

    const draw = () => {
      const time = performance.now() / 1000;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background
      drawBackground(ctx, canvas.width, canvas.height, background, time);

      // Draw decorations
      decorations.forEach((decoration) => {
        drawDecoration(ctx, decoration, time);
      });

      // Draw fish
      localFish.forEach((f) => {
        drawFish(ctx, f, time);
      });

      // Draw glass tank frame overlay
      drawTankFrame(ctx, canvas.width, canvas.height, time);

      updateFish();
      animationRef.current = requestAnimationFrame(draw);
    };

    animationRef.current = requestAnimationFrame(draw);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [localFish, decorations, background, onFishUpdate]);

  // Handle click to add fish
  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!interactive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newFish: Fish = {
      id: Math.random().toString(36).substr(2, 9),
      species: 'tropical',
      color: `hsl(${Math.random() * 360}, 70%, 60%)`,
      size: 1,
      x,
      y,
      velocityX: (Math.random() - 0.5) * 2,
      velocityY: (Math.random() - 0.5) * 2,
      direction: Math.random() > 0.5 ? 'right' : 'left',
    };

    const updatedFish = [...localFish, newFish];
    setLocalFish(updatedFish);
    if (onFishUpdate) {
      onFishUpdate(updatedFish);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={800}
      height={600}
      onClick={handleClick}
      className={cn(
        'rounded-lg shadow-2xl border-4 border-blue-900/30',
        interactive && 'cursor-pointer',
        className
      )}
    />
  );
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  background: BackgroundType,
  time: number
) {
  const gradients: Record<BackgroundType, { start: string; end: string; glow: string; mid?: string; sand: string }> = {
    ocean: { start: '#0a4d68', mid: '#0f6b8f', end: '#05BFDB', glow: '#1ad1ff', sand: '#c2a36b' },
    reef: { start: '#1e3a5f', mid: '#2e5a84', end: '#4facfe', glow: '#7ad7ff', sand: '#d3b17b' },
    freshwater: { start: '#2e5266', mid: '#4f7c91', end: '#6dd5ed', glow: '#8df0ff', sand: '#c9b38a' },
    tropical: { start: '#134e5e', mid: '#2f8a6f', end: '#71b280', glow: '#a7f3d0', sand: '#d7c08a' },
    deep: { start: '#000428', mid: '#002a5e', end: '#004e92', glow: '#3b82f6', sand: '#8e7a5a' },
    sunset: { start: '#ff6b6b', mid: '#ff9a8b', end: '#feca57', glow: '#ffd166', sand: '#e0c28c' },
  };

  const colors = gradients[background];
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, colors.start);
  if (colors.mid) gradient.addColorStop(0.5, colors.mid);
  gradient.addColorStop(1, colors.end);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Parallax distant hills
  ctx.save();
  ctx.globalAlpha = 0.15;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.85);
  for (let x = 0; x <= width; x += 80) {
    const y = height * 0.85 + Math.sin((x + time * 10) * 0.02) * 10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle light rays
  ctx.save();
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 6; i++) {
    const x = (width / 6) * i + Math.sin(time * 0.3 + i) * 12;
    const rayGradient = ctx.createLinearGradient(x, 0, x + 40, height);
    rayGradient.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
    rayGradient.addColorStop(0.4, 'rgba(255, 255, 255, 0.05)');
    rayGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = rayGradient;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 40, 0);
    ctx.lineTo(x + 80, height);
    ctx.lineTo(x + 20, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Water caustics (moving light patterns)
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = colors.glow;
  ctx.lineWidth = 1.5;
  for (let y = 40; y < height * 0.8; y += 60) {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 40) {
      const waveY = y + Math.sin(time * 1.2 + x * 0.02 + y * 0.01) * 4;
      if (x === 0) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Sand bed with texture
  const sandHeight = 80;
  const sandY = height - sandHeight;
  const sandGradient = ctx.createLinearGradient(0, sandY, 0, height);
  sandGradient.addColorStop(0, lightenColor(colors.sand, 5));
  sandGradient.addColorStop(1, darkenColor(colors.sand, 15));
  ctx.fillStyle = sandGradient;
  ctx.beginPath();
  ctx.moveTo(0, sandY + Math.sin(time * 0.6) * 2);
  for (let x = 0; x <= width; x += 40) {
    const y = sandY + Math.sin(time * 0.8 + x * 0.03) * 4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Sand texture dots
  ctx.save();
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 200; i++) {
    const sx = (i * 37) % width;
    const sy = sandY + ((i * 53) % sandHeight);
    const size = (i % 3) * 0.6 + 0.5;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Drifting particles (small)
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  for (let i = 0; i < 120; i++) {
    const px = (i * 97) % width + Math.sin(time * 0.3 + i) * 10;
    const py = (height * 0.15 + ((time * 12 + i * 30) % (height * 0.7)));
    ctx.beginPath();
    ctx.arc(px, py, 0.7 + (i % 4) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Surface shimmer band
  ctx.save();
  ctx.globalAlpha = 0.2;
  const surfaceGradient = ctx.createLinearGradient(0, 0, 0, 40);
  surfaceGradient.addColorStop(0, 'rgba(255,255,255,0.35)');
  surfaceGradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = surfaceGradient;
  ctx.fillRect(0, 0, width, 40);
  
  // Surface ripples
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 30) {
      const y = 10 + i * 6 + Math.sin(time * 2 + x * 0.05 + i) * 2;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Foreground parallax plants silhouette
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  for (let i = 0; i < 6; i++) {
    const baseX = i * (width / 6) + Math.sin(time * 0.7 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(baseX, height);
    ctx.quadraticCurveTo(baseX - 10, height - 40, baseX + 5, height - 90);
    ctx.quadraticCurveTo(baseX + 12, height - 140, baseX + 2, height - 180);
    ctx.quadraticCurveTo(baseX - 6, height - 120, baseX + 10, height - 60);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle vignette
  const vignette = ctx.createRadialGradient(width / 2, height / 2, 100, width / 2, height / 2, width * 0.7);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Animated bubbles
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 30; i++) {
    const bubbleX = (i * 131) % width + Math.sin(time * 0.5 + i) * 10;
    const bubbleY = (height - ((time * 30 + i * 60) % height));
    const radius = 1.5 + (i % 4);
    ctx.beginPath();
    ctx.arc(bubbleX, bubbleY, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
  ctx.restore();

  // Soft water distortion overlay
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 30) {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 20) {
      const distortion = Math.sin(time * 1.5 + x * 0.03 + y * 0.04) * 2;
      if (x === 0) ctx.moveTo(x, y + distortion);
      else ctx.lineTo(x, y + distortion);
    }
    ctx.stroke();
  }
  ctx.restore();
}
function drawFish(ctx: CanvasRenderingContext2D, fish: Fish, time: number) {
  const { x, y, color, size, direction, species, velocityX, velocityY } = fish;
  const facing = velocityX >= 0 ? 'right' : 'left';
  const scale = size;
  const flip = facing === 'left' ? -1 : 1;
  const swimPhase = time * 3 + x * 0.01;
  const tailWag = Math.sin(swimPhase) * 0.15 * (facing === 'left' ? -1 : 1);
  const finWave = Math.sin(swimPhase + 1) * 0.1 * (facing === 'left' ? -1 : 1);
  const bodyTilt = Math.atan2(velocityY, Math.abs(velocityX)) * 0.4;
  const bob = Math.sin(time * 2 + x * 0.02) * 1.5;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(flip * scale, scale);
  ctx.rotate(bodyTilt);

  // Soft shadow for depth
  ctx.save();
  ctx.globalAlpha = 0.15;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw fish based on species
  switch (species) {
    case 'tropical':
      drawTropicalFish(ctx, color, tailWag, finWave);
      break;
    case 'goldfish':
      drawGoldfish(ctx, color, tailWag, finWave);
      break;
    case 'angelfish':
      drawAngelfish(ctx, color, tailWag, finWave);
      break;
    case 'clownfish':
      drawClownfish(ctx, tailWag, finWave);
      break;
    case 'beta':
      drawBetaFish(ctx, color, tailWag, finWave);
      break;
    case 'guppy':
      drawGuppy(ctx, color, tailWag, finWave);
      break;
    case 'neon':
      drawNeonTetra(ctx, tailWag, finWave);
      break;
    case 'koi':
      drawKoi(ctx, color, tailWag, finWave);
      break;
    case 'crab':
      drawCrab(ctx, color);
      break;
    case 'lobster':
      drawLobster(ctx, color);
      break;
    case 'starfish':
      drawStarfish(ctx, color);
      break;
  }

  ctx.restore();
}

function drawTropicalFish(ctx: CanvasRenderingContext2D, color: string, tailWag: number, finWave: number) {
  // Body gradient
  const bodyGradient = ctx.createRadialGradient(5, -5, 0, 0, 0, 25);
  bodyGradient.addColorStop(0, lightenColor(color, 20));
  bodyGradient.addColorStop(0.6, color);
  bodyGradient.addColorStop(1, darkenColor(color, 20));

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Tail (animated)
  ctx.save();
  ctx.translate(-25, 0);
  ctx.rotate(tailWag);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Dorsal fin (animated)
  ctx.save();
  ctx.translate(-2, -12);
  ctx.rotate(finWave);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-6, -12);
  ctx.lineTo(6, -4);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 15);
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Pectoral fin
  ctx.save();
  ctx.translate(8, 5);
  ctx.rotate(-finWave * 1.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 4, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = lightenColor(color, 20);
  ctx.globalAlpha = 0.6;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Eye
  ctx.beginPath();
  ctx.arc(15, -5, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(15.5, -5, 1.7, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(14.5, -6, 0.8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();

  // Stripes
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = lightenColor(color, 35);
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 6, -10);
    ctx.lineTo(i * 6, 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawGoldfish(ctx: CanvasRenderingContext2D, color: string, tailWag: number, finWave: number) {
  const bodyGradient = ctx.createRadialGradient(6, -6, 0, 0, 0, 28);
  bodyGradient.addColorStop(0, lightenColor(color, 25));
  bodyGradient.addColorStop(0.7, color);
  bodyGradient.addColorStop(1, darkenColor(color, 25));

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 18, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Tail (flowing)
  ctx.save();
  ctx.translate(-28, 0);
  ctx.rotate(tailWag * 1.2);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-10, -12, -18, -20);
  ctx.quadraticCurveTo(-12, 0, -18, 20);
  ctx.quadraticCurveTo(-10, 12, 0, 0);
  ctx.fillStyle = lightenColor(color, 10);
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();
  ctx.restore();

  // Dorsal fin
  ctx.save();
  ctx.translate(-2, -16);
  ctx.rotate(finWave);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-6, -14, 6, -10);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 20);
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Pectoral fin
  ctx.save();
  ctx.translate(8, 6);
  ctx.rotate(-finWave);
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 4, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = lightenColor(color, 25);
  ctx.globalAlpha = 0.6;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Eye
  ctx.beginPath();
  ctx.arc(18, -8, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(18.7, -8, 2, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(17.5, -9, 1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();

  // Scale shimmer
  ctx.globalAlpha = 0.2;
  ctx.strokeStyle = lightenColor(color, 35);
  ctx.lineWidth = 1;
  for (let i = -15; i <= 15; i += 6) {
    ctx.beginPath();
    ctx.arc(i, 0, 10, -0.6, 0.6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawAngelfish(ctx: CanvasRenderingContext2D, color: string, tailWag: number, finWave: number) {
  const bodyGradient = ctx.createRadialGradient(5, -8, 0, 0, 0, 30);
  bodyGradient.addColorStop(0, lightenColor(color, 20));
  bodyGradient.addColorStop(0.6, color);
  bodyGradient.addColorStop(1, darkenColor(color, 20));

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Dorsal fin (animated)
  ctx.save();
  ctx.translate(0, -30);
  ctx.rotate(finWave * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-12, -20);
  ctx.lineTo(12, -15);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 15);
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Ventral fin (long, flowing)
  ctx.save();
  ctx.translate(0, 30);
  ctx.rotate(-finWave * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-10, 22);
  ctx.lineTo(10, 18);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 10);
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Tail (animated)
  ctx.save();
  ctx.translate(-20, 0);
  ctx.rotate(tailWag * 1.2);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-12, -15);
  ctx.lineTo(-12, 15);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 5);
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Pectoral fin
  ctx.save();
  ctx.translate(10, 8);
  ctx.rotate(finWave * 1.3);
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 4, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = lightenColor(color, 20);
  ctx.globalAlpha = 0.5;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Vertical stripes
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = darkenColor(color, 35);
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 6, -25);
    ctx.lineTo(i * 6, 25);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Eye
  ctx.beginPath();
  ctx.arc(12, -10, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(12.5, -10, 1.6, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(11.5, -11, 0.8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();
}

function drawClownfish(ctx: CanvasRenderingContext2D, tailWag: number, finWave: number) {
  const baseColor = '#ff8c42';
  const bodyGradient = ctx.createRadialGradient(5, -5, 0, 0, 0, 25);
  bodyGradient.addColorStop(0, lightenColor(baseColor, 20));
  bodyGradient.addColorStop(0.7, baseColor);
  bodyGradient.addColorStop(1, darkenColor(baseColor, 20));

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = darkenColor(baseColor, 30);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // White stripes with black borders
  const drawStripe = (x: number) => {
    ctx.fillStyle = 'white';
    ctx.fillRect(x, -14, 6, 28);
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, -14, 6, 28);
  };
  drawStripe(-8);
  drawStripe(8);

  // Tail
  ctx.save();
  ctx.translate(-25, 0);
  ctx.rotate(tailWag * 1.1);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fillStyle = lightenColor(baseColor, 5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Dorsal fin
  ctx.save();
  ctx.translate(-2, -13);
  ctx.rotate(finWave);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-4, -10);
  ctx.lineTo(4, -6);
  ctx.closePath();
  ctx.fillStyle = lightenColor(baseColor, 15);
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Pectoral fin
  ctx.save();
  ctx.translate(8, 6);
  ctx.rotate(-finWave * 1.2);
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 3, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = lightenColor(baseColor, 20);
  ctx.globalAlpha = 0.6;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Eye
  ctx.beginPath();
  ctx.arc(15, -5, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(15.5, -5, 1.6, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(14.5, -6, 0.8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();
}

function drawBetaFish(ctx: CanvasRenderingContext2D, color: string, tailWag: number, finWave: number) {
  const bodyGradient = ctx.createRadialGradient(5, -5, 0, 0, 0, 20);
  bodyGradient.addColorStop(0, lightenColor(color, 20));
  bodyGradient.addColorStop(0.7, color);
  bodyGradient.addColorStop(1, darkenColor(color, 20));

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Large flowing tail (animated)
  ctx.save();
  ctx.translate(-20, 0);
  ctx.rotate(tailWag * 0.8);
  const tailGradient = ctx.createRadialGradient(-10, 0, 0, -15, 0, 25);
  tailGradient.addColorStop(0, lightenColor(color, 15));
  tailGradient.addColorStop(0.6, color);
  tailGradient.addColorStop(1, darkenColor(color, 20));

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-18, -22, -30, -18);
  ctx.quadraticCurveTo(-22, 0, -30, 18);
  ctx.quadraticCurveTo(-18, 22, 0, 0);
  ctx.fillStyle = tailGradient;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Dorsal fin
  ctx.save();
  ctx.translate(0, -12);
  ctx.rotate(finWave * 0.7);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-6, -18, 6, -12);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 15);
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Ventral fin
  ctx.save();
  ctx.translate(0, 10);
  ctx.rotate(-finWave * 0.7);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-5, 12, 5, 10);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 10);
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Pectoral fin
  ctx.save();
  ctx.translate(8, 4);
  ctx.rotate(-finWave * 1.2);
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 4, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = lightenColor(color, 20);
  ctx.globalAlpha = 0.5;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Eye
  ctx.beginPath();
  ctx.arc(12, -5, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(12.5, -5, 1.6, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(11.5, -6, 0.8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();
}

function drawGuppy(ctx: CanvasRenderingContext2D, color: string, tailWag: number, finWave: number) {
  const bodyGradient = ctx.createRadialGradient(3, -2, 0, 0, 0, 15);
  bodyGradient.addColorStop(0, lightenColor(color, 25));
  bodyGradient.addColorStop(0.6, color);
  bodyGradient.addColorStop(1, darkenColor(color, 20));

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1;
  ctx.stroke();

  // Fancy tail (fan-like)
  ctx.save();
  ctx.translate(-15, 0);
  ctx.rotate(tailWag * 1.3);
  const tailGradient = ctx.createRadialGradient(-5, 0, 0, -8, 0, 15);
  tailGradient.addColorStop(0, lightenColor(color, 20));
  tailGradient.addColorStop(1, darkenColor(color, 20));
  
  ctx.fillStyle = tailGradient;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-12, -12);
  ctx.lineTo(-18, -6);
  ctx.lineTo(-16, 0);
  ctx.lineTo(-18, 6);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  
  // Tail rays
  ctx.strokeStyle = lightenColor(color, 30);
  ctx.lineWidth = 0.6;
  ctx.globalAlpha = 0.5;
  for (let i = -8; i <= 8; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-16, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Dorsal fin
  ctx.save();
  ctx.translate(-2, -8);
  ctx.rotate(finWave);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-4, -8);
  ctx.lineTo(4, -6);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 20);
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Eye
  ctx.beginPath();
  ctx.arc(10, -4, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 0.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(10.5, -4, 1, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(9.8, -4.8, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();
}

function drawNeonTetra(ctx: CanvasRenderingContext2D, tailWag: number, finWave: number) {
  // Body gradient
  const bodyGradient = ctx.createLinearGradient(-20, 0, 20, 0);
  bodyGradient.addColorStop(0, '#7bd3ff');
  bodyGradient.addColorStop(0.5, '#87ceeb');
  bodyGradient.addColorStop(1, '#5ab0d8');

  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Neon stripe (glow effect)
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#00ffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-15, -2);
  ctx.lineTo(15, -2);
  ctx.stroke();
  
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = '#80ffff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-15, -2);
  ctx.lineTo(15, -2);
  ctx.stroke();
  ctx.restore();

  // Red stripe
  ctx.strokeStyle = '#ff2d55';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 2);
  ctx.lineTo(12, 2);
  ctx.stroke();

  // Tail
  ctx.save();
  ctx.translate(-20, 0);
  ctx.rotate(tailWag * 1.2);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-10, -7);
  ctx.lineTo(-10, 7);
  ctx.closePath();
  ctx.fillStyle = '#7bd3ff';
  ctx.fill();
  ctx.strokeStyle = '#4a90b0';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();

  // Dorsal fin
  ctx.save();
  ctx.translate(-2, -7);
  ctx.rotate(finWave);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-3, -6);
  ctx.lineTo(3, -4);
  ctx.closePath();
  ctx.fillStyle = '#9be7ff';
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Eye
  ctx.beginPath();
  ctx.arc(12, -3, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 0.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(12.5, -3, 1, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(11.8, -3.8, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();
}

function drawKoi(ctx: CanvasRenderingContext2D, color: string, tailWag: number, finWave: number) {
  const bodyGradient = ctx.createRadialGradient(10, -8, 0, 0, 0, 35);
  bodyGradient.addColorStop(0, lightenColor(color, 20));
  bodyGradient.addColorStop(0.7, color);
  bodyGradient.addColorStop(1, darkenColor(color, 25));

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 35, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Spots (irregular)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.ellipse(-12, 4, 9, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 100, 100, 0.7)';
  ctx.beginPath();
  ctx.ellipse(12, -6, 7, 5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 200, 150, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-5, -8, 6, 4, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Tail
  ctx.save();
  ctx.translate(-35, 0);
  ctx.rotate(tailWag * 1.1);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-12, -16, -22, -22);
  ctx.quadraticCurveTo(-15, 0, -22, 22);
  ctx.quadraticCurveTo(-12, 16, 0, 0);
  ctx.fillStyle = lightenColor(color, 10);
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();
  ctx.restore();

  // Dorsal fin
  ctx.save();
  ctx.translate(-5, -18);
  ctx.rotate(finWave);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-6, -16, 8, -12);
  ctx.closePath();
  ctx.fillStyle = lightenColor(color, 20);
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Pectoral fins
  ctx.save();
  ctx.translate(8, 8);
  ctx.rotate(-finWave * 1.3);
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 5, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = lightenColor(color, 25);
  ctx.globalAlpha = 0.6;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  ctx.save();
  ctx.translate(8, -8);
  ctx.rotate(finWave * 1.3);
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 5, -0.2, 0, Math.PI * 2);
  ctx.fillStyle = lightenColor(color, 25);
  ctx.globalAlpha = 0.6;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Eye
  ctx.beginPath();
  ctx.arc(22, -10, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(22.7, -10, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(21.5, -11, 1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();

  // Scale shimmer
  ctx.globalAlpha = 0.15;
  ctx.strokeStyle = lightenColor(color, 40);
  ctx.lineWidth = 1;
  for (let i = -20; i <= 20; i += 6) {
    ctx.beginPath();
    ctx.arc(i, 0, 12, -0.7, 0.7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawDecoration(ctx: CanvasRenderingContext2D, decoration: Decoration, time: number) {
  const { type, x, y, scale } = decoration;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  switch (type) {
    case 'castle':
      drawCastle(ctx);
      break;
    case 'treasure':
      drawTreasure(ctx);
      break;
    case 'plant1':
      drawPlant1(ctx, time, decoration.id);
      break;
    case 'plant2':
      drawPlant2(ctx, time, decoration.id);
      break;
    case 'coral':
      drawCoral(ctx, time, decoration.id);
      break;
    case 'rock':
      drawRock(ctx);
      break;
    case 'shell':
      drawShell(ctx);
      break;
    case 'statue':
      drawStatue(ctx);
      break;
  }

  ctx.restore();
}

function drawCastle(ctx: CanvasRenderingContext2D) {
  const stoneColor = '#8B7355';
  
  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.fillRect(-32, 2, 64, 6);
  
  // Main castle body with gradient
  const bodyGradient = ctx.createLinearGradient(-30, -40, 30, 0);
  bodyGradient.addColorStop(0, lightenColor(stoneColor, 15));
  bodyGradient.addColorStop(0.5, stoneColor);
  bodyGradient.addColorStop(1, darkenColor(stoneColor, 20));
  
  ctx.fillStyle = bodyGradient;
  ctx.fillRect(-30, -40, 60, 40);
  ctx.strokeStyle = darkenColor(stoneColor, 30);
  ctx.lineWidth = 2;
  ctx.strokeRect(-30, -40, 60, 40);
  
  // Stone texture
  ctx.globalAlpha = 0.15;
  ctx.fillStyle = darkenColor(stoneColor, 25);
  for (let i = 0; i < 15; i++) {
    const x = -25 + Math.random() * 50;
    const y = -35 + Math.random() * 35;
    ctx.fillRect(x, y, 4 + Math.random() * 6, 3 + Math.random() * 4);
  }
  ctx.globalAlpha = 1;
  
  // Left tower
  const leftTowerGrad = ctx.createLinearGradient(-20, -60, -12, -40);
  leftTowerGrad.addColorStop(0, lightenColor(stoneColor, 10));
  leftTowerGrad.addColorStop(1, darkenColor(stoneColor, 15));
  
  ctx.fillStyle = leftTowerGrad;
  ctx.fillRect(-20, -60, 15, 20);
  ctx.strokeStyle = darkenColor(stoneColor, 30);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-20, -60, 15, 20);
  
  // Left tower battlements
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(-19 + i * 6, -64, 4, 4);
  }
  
  // Right tower
  const rightTowerGrad = ctx.createLinearGradient(5, -60, 13, -40);
  rightTowerGrad.addColorStop(0, lightenColor(stoneColor, 10));
  rightTowerGrad.addColorStop(1, darkenColor(stoneColor, 15));
  
  ctx.fillStyle = rightTowerGrad;
  ctx.fillRect(5, -60, 15, 20);
  ctx.strokeStyle = darkenColor(stoneColor, 30);
  ctx.strokeRect(5, -60, 15, 20);
  
  // Right tower battlements
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(6 + i * 6, -64, 4, 4);
  }
  
  // Door archway
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(0, -10, 8, 0, Math.PI);
  ctx.lineTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = darkenColor(stoneColor, 40);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  
  // Door detail
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, 0);
  ctx.stroke();
  
  // Windows with depth
  const drawWindow = (x: number, y: number) => {
    // Window recess (shadow)
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(x, y, 8, 10);
    
    // Window frame
    ctx.strokeStyle = darkenColor(stoneColor, 35);
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, 8, 10);
    
    // Window cross
    ctx.beginPath();
    ctx.moveTo(x + 4, y);
    ctx.lineTo(x + 4, y + 10);
    ctx.moveTo(x, y + 5);
    ctx.lineTo(x + 8, y + 5);
    ctx.stroke();
    
    // Glow from inside
    ctx.fillStyle = 'rgba(255, 220, 150, 0.4)';
    ctx.fillRect(x + 1, y + 1, 3, 4);
    ctx.fillRect(x + 4, y + 1, 3, 4);
  };
  
  drawWindow(-15, -30);
  drawWindow(7, -30);
  drawWindow(-10, -52);
  drawWindow(10, -52);
  
  // Flags on towers
  const drawFlag = (x: number, y: number) => {
    // Pole
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 12);
    ctx.stroke();
    
    // Flag
    ctx.fillStyle = '#c41e3a';
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x + 8, y - 9);
    ctx.lineTo(x, y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8b0000';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  };
  
  drawFlag(-12.5, -64);
  drawFlag(12.5, -64);
}

function drawTreasure(ctx: CanvasRenderingContext2D) {
  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.fillRect(-22, 2, 44, 4);
  
  // Chest base with wood grain
  const chestGradient = ctx.createLinearGradient(-20, -15, 20, 0);
  chestGradient.addColorStop(0, '#6b4423');
  chestGradient.addColorStop(0.5, '#8b5a2b');
  chestGradient.addColorStop(1, '#6b4423');
  
  ctx.fillStyle = chestGradient;
  ctx.fillRect(-20, -15, 40, 15);
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-20, -15, 40, 15);
  
  // Wood planks
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 1;
  for (let i = -15; i < 15; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, -15);
    ctx.lineTo(i, 0);
    ctx.stroke();
  }
  
  // Chest lid with gradient
  const lidGradient = ctx.createRadialGradient(0, -20, 0, 0, -15, 25);
  lidGradient.addColorStop(0, lightenColor('#8b5a2b', 20));
  lidGradient.addColorStop(0.6, '#8b5a2b');
  lidGradient.addColorStop(1, darkenColor('#8b5a2b', 20));
  
  ctx.fillStyle = lidGradient;
  ctx.beginPath();
  ctx.arc(0, -15, 20, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Lid wood grain
  for (let i = -3; i <= 3; i++) {
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(0, -15, 20 - Math.abs(i) * 2, Math.PI + 0.2, -0.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  
  // Metal bands
  const drawBand = (y: number) => {
    const bandGradient = ctx.createLinearGradient(-20, y, 20, y);
    bandGradient.addColorStop(0, '#8a8a8a');
    bandGradient.addColorStop(0.5, '#d4d4d4');
    bandGradient.addColorStop(1, '#8a8a8a');
    
    ctx.fillStyle = bandGradient;
    ctx.fillRect(-20, y, 40, 3);
    ctx.strokeStyle = '#5a5a5a';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(-20, y, 40, 3);
  };
  
  drawBand(-12);
  drawBand(-3);
  
  // Lock with detail
  const lockGradient = ctx.createRadialGradient(0, -8, 0, 0, -8, 6);
  lockGradient.addColorStop(0, '#ffd700');
  lockGradient.addColorStop(0.6, '#d4af37');
  lockGradient.addColorStop(1, '#b8941f');
  
  ctx.fillStyle = lockGradient;
  ctx.beginPath();
  ctx.arc(0, -8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8b7500';
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // Keyhole
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(0, -8, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-0.5, -8, 1, 3);
  
  // Shine on lock
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.arc(-1.5, -9.5, 1.5, 0, Math.PI * 2);
  ctx.fill();
  
  // Treasure spilling out (coins and gems)
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.arc(15, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(18, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.fillStyle = '#ff6b9d';
  ctx.beginPath();
  ctx.moveTo(-15, -2);
  ctx.lineTo(-17, -5);
  ctx.lineTo(-13, -5);
  ctx.closePath();
  ctx.fill();
  
  ctx.fillStyle = '#4facfe';
  ctx.beginPath();
  ctx.arc(-18, 0, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlant1(ctx: CanvasRenderingContext2D, time: number, seed: string) {
  // Seaweed/Kelp with realistic gradient and sway
  const seedValue = hashString(seed);
  
  for (let i = 0; i < 7; i++) {
    const xOffset = i * 6 - 18;
    const wave = Math.sin(time * 1.2 + seedValue * 0.1 + i) * 4;
    const height = 45 + ((seedValue + i * 13) % 15);
    
    // Create gradient for each blade
    const bladeGradient = ctx.createLinearGradient(xOffset, 0, xOffset + wave, -height);
    bladeGradient.addColorStop(0, darkenColor('#2d5016', 15));
    bladeGradient.addColorStop(0.3, '#2d5016');
    bladeGradient.addColorStop(0.6, '#3a6b1f');
    bladeGradient.addColorStop(1, lightenColor('#3a6b1f', 15));
    
    ctx.strokeStyle = bladeGradient;
    ctx.lineWidth = 4 - i * 0.3;
    ctx.lineCap = 'round';
    
    // Draw flowing blade
    ctx.beginPath();
    ctx.moveTo(xOffset, 0);
    
    const segments = 5;
    for (let s = 1; s <= segments; s++) {
      const y = -(height * s) / segments;
      const sway = Math.sin(time * 1.4 + s * 0.8 + i * 0.4 + seedValue) * (3 + s);
      const x = xOffset + sway;
      ctx.quadraticCurveTo(
        xOffset + Math.sin(time * 1.2 + (s - 0.5) * 0.8 + i * 0.3 + seedValue) * (2 + s),
        -(height * (s - 0.5)) / segments,
        x,
        y
      );
    }
    ctx.stroke();
    
    // Add lighter center line for depth
    ctx.strokeStyle = lightenColor('#3a6b1f', 25);
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(xOffset, 0);
    for (let s = 1; s <= segments; s++) {
      const y = -(height * s) / segments;
      const sway = Math.sin(time * 1.4 + s * 0.8 + i * 0.4 + seedValue) * (3 + s);
      const x = xOffset + sway;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawPlant2(ctx: CanvasRenderingContext2D, time: number, seed: string) {
  // Leafy aquatic plant with gradient leaves
  const seedValue = hashString(seed) * 0.1;
  
  // Stem (swaying)
  const stemGradient = ctx.createLinearGradient(0, 0, 0, -45);
  stemGradient.addColorStop(0, '#0d7a3a');
  stemGradient.addColorStop(1, '#16a34a');
  
  ctx.strokeStyle = stemGradient;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const stemSway = Math.sin(time * 1.1 + seedValue) * 4;
  ctx.quadraticCurveTo(stemSway * 0.4, -20, stemSway, -45);
  ctx.stroke();
  
  // Draw leaves with gradients
  for (let i = 0; i < 9; i++) {
    const y = -i * 5 - 8;
    const x = (i % 2 ? 1 : -1) * (3 + i * 0.5);
    const baseRotation = (i % 2) * 0.6 - 0.3;
    const sway = Math.sin(time * 1.5 + i * 0.4 + seedValue) * 0.2;
    const rotation = baseRotation + sway;
    const size = 10 - i * 0.5;
    
    ctx.save();
    ctx.translate(x + stemSway * (i / 10), y);
    ctx.rotate(rotation);
    
    // Leaf gradient
    const leafGradient = ctx.createRadialGradient(-2, 0, 0, 0, 0, size);
    leafGradient.addColorStop(0, lightenColor('#16a34a', 25));
    leafGradient.addColorStop(0.5, '#16a34a');
    leafGradient.addColorStop(1, darkenColor('#16a34a', 20));
    
    // Leaf shape
    ctx.fillStyle = leafGradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Leaf outline
    ctx.strokeStyle = darkenColor('#16a34a', 30);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    
    // Leaf vein
    ctx.strokeStyle = lightenColor('#16a34a', 15);
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.5);
    ctx.lineTo(0, size * 1.5);
    ctx.stroke();
    
    // Side veins
    for (let v = -1; v <= 1; v += 0.5) {
      if (v === 0) continue;
      ctx.beginPath();
      ctx.moveTo(0, v * size);
      ctx.lineTo((v > 0 ? 1 : -1) * size * 0.6, v * size * 1.3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    
  // Visible build stamp for debugging
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(16, 18, 150, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px Inter, system-ui, sans-serif';
  ctx.fillText(AQUARIUM_BUILD, 22, 32);
  ctx.restore();
}

}

function drawCoral(ctx: CanvasRenderingContext2D, time: number, seed: string) {
  // Beautiful branching coral with gradient and polyps
  const seedValue = hashString(seed);
  
  const drawBranch = (startX: number, startY: number, angle: number, length: number, thickness: number, depth: number) => {
    if (depth === 0 || length < 5) return;
    
    const sway = Math.sin(time * 0.8 + seedValue * 0.01 + depth) * 0.15;
    const endX = startX + Math.cos(angle + sway) * length;
    const endY = startY + Math.sin(angle + sway) * length;
    
    // Branch gradient
    const branchGradient = ctx.createLinearGradient(startX, startY, endX, endY);
    branchGradient.addColorStop(0, lightenColor('#ff6b9d', 20));
    branchGradient.addColorStop(0.5, '#ff6b9d');
    branchGradient.addColorStop(1, darkenColor('#ff6b9d', 15));
    
    ctx.strokeStyle = branchGradient;
    ctx.lineWidth = thickness;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    
    // Add highlight on one side
    ctx.strokeStyle = lightenColor('#ff6b9d', 35);
    ctx.lineWidth = thickness * 0.3;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(startX + Math.cos(angle + Math.PI / 2) * thickness * 0.2, startY + Math.sin(angle + Math.PI / 2) * thickness * 0.2);
    ctx.lineTo(endX + Math.cos(angle + Math.PI / 2) * thickness * 0.2, endY + Math.sin(angle + Math.PI / 2) * thickness * 0.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    
    // Recursive branching
    const newLength = length * 0.7;
    const newThickness = thickness * 0.75;
    
    // Left branch
    drawBranch(endX, endY, angle - 0.5, newLength, newThickness, depth - 1);
    
    // Right branch
    drawBranch(endX, endY, angle + 0.5, newLength, newThickness, depth - 1);
    
    // Polyps on branch
    if (depth <= 2) {
      for (let i = 0; i < 3; i++) {
        const t = ((seedValue + i * 17) % 100) / 100;
        const px = startX + (endX - startX) * t;
        const py = startY + (endY - startY) * t;
        const pulse = Math.sin(time * 2 + i) * 0.3 + 1;
        
        // Polyp body
        const polypGradient = ctx.createRadialGradient(px, py, 0, px, py, 2.5 * pulse);
        polypGradient.addColorStop(0, '#ffd700');
        polypGradient.addColorStop(0.6, '#ffaa00');
        polypGradient.addColorStop(1, '#ff8800');
        
        ctx.fillStyle = polypGradient;
        ctx.beginPath();
        ctx.arc(px, py, 2 * pulse, 0, Math.PI * 2);
        ctx.fill();
        
        // Polyp tentacles
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.6)';
        ctx.lineWidth = 0.5;
        for (let t = 0; t < 8; t++) {
          const tentAngle = (Math.PI * 2 * t) / 8 + time * 0.5;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(tentAngle) * 3, py + Math.sin(tentAngle) * 3);
          ctx.stroke();
        }
      }
    }
  };
  
  // Draw main coral structure
  drawBranch(0, 0, -Math.PI / 2, 25, 6, 3);
  drawBranch(0, 0, -Math.PI / 2 - 0.3, 20, 5, 3);
  drawBranch(0, 0, -Math.PI / 2 + 0.3, 20, 5, 3);
}

function drawRock(ctx: CanvasRenderingContext2D) {
  // Realistic layered rock with texture and moss
  
  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 28, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  
  // Back rock with gradient
  const backRockGradient = ctx.createRadialGradient(10, -12, 0, 0, -10, 28);
  backRockGradient.addColorStop(0, lightenColor('#64748b', 15));
  backRockGradient.addColorStop(0.5, '#64748b');
  backRockGradient.addColorStop(1, darkenColor('#64748b', 25));
  
  ctx.fillStyle = backRockGradient;
  ctx.beginPath();
  ctx.ellipse(5, -12, 22, 16, 0.2, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.strokeStyle = darkenColor('#64748b', 35);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  
  // Rock texture (cracks and marks)
  ctx.strokeStyle = darkenColor('#64748b', 30);
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.4;
  for (let i = 0; i < 8; i++) {
    const angle = Math.random() * Math.PI * 2;
    const len = 5 + Math.random() * 8;
    const x = Math.cos(angle) * 8;
    const y = -12 + Math.sin(angle) * 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  
  // Front rock with gradient
  const frontRockGradient = ctx.createRadialGradient(-8, -6, 0, -10, -5, 18);
  frontRockGradient.addColorStop(0, lightenColor('#475569', 20));
  frontRockGradient.addColorStop(0.5, '#475569');
  frontRockGradient.addColorStop(1, darkenColor('#475569', 20));
  
  ctx.fillStyle = frontRockGradient;
  ctx.beginPath();
  ctx.ellipse(-10, -6, 16, 12, -0.1, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.strokeStyle = darkenColor('#475569', 30);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  
  // Moss patches
  const drawMoss = (x: number, y: number, size: number) => {
    const mossGradient = ctx.createRadialGradient(x, y, 0, x, y, size);
    mossGradient.addColorStop(0, lightenColor('#2d5016', 15));
    mossGradient.addColorStop(0.6, '#2d5016');
    mossGradient.addColorStop(1, 'rgba(45, 80, 22, 0)');
    
    ctx.fillStyle = mossGradient;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  
  drawMoss(-12, -8, 5);
  drawMoss(8, -14, 4);
  drawMoss(-5, -2, 3);
  drawMoss(10, -8, 3.5);
  
  // Highlights for 3D effect
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.beginPath();
  ctx.ellipse(-13, -8, 4, 3, -0.3, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.beginPath();
  ctx.ellipse(7, -14, 5, 4, 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawShell(ctx: CanvasRenderingContext2D) {
  // Beautiful spiral shell (like a conch or scallop)
  
  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  
  // Shell gradient
  const shellGradient = ctx.createRadialGradient(-3, -12, 0, 0, -10, 16);
  shellGradient.addColorStop(0, lightenColor('#fde68a', 15));
  shellGradient.addColorStop(0.4, '#fde68a');
  shellGradient.addColorStop(0.7, '#f5d875');
  shellGradient.addColorStop(1, darkenColor('#f5d875', 20));
  
  // Main shell body
  ctx.fillStyle = shellGradient;
  ctx.beginPath();
  ctx.arc(0, -10, 14, Math.PI, 0);
  ctx.lineTo(14, 0);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  
  // Shell outline
  ctx.strokeStyle = darkenColor('#f5d875', 30);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  
  // Ridges with gradients
  for (let i = 0; i < 7; i++) {
    const angle = Math.PI + (i * Math.PI) / 6;
    const x = Math.cos(angle) * 14;
    const y = -10 + Math.sin(angle) * 14;
    
    const ridgeGradient = ctx.createLinearGradient(x, y, 0, -10);
    ridgeGradient.addColorStop(0, darkenColor('#92400e', 10));
    ridgeGradient.addColorStop(1, 'rgba(146, 64, 14, 0)');
    
    ctx.strokeStyle = ridgeGradient;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(0, -10);
    ctx.stroke();
  }
  
  // Ridge lines
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.6;
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI + ((i + 0.5) * Math.PI) / 6;
    ctx.beginPath();
    ctx.arc(0, -10, 14, angle - 0.1, angle + 0.1);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  
  // Inner spiral detail
  for (let i = 0; i < 4; i++) {
    const radius = 10 - i * 2.5;
    const spiralGradient = ctx.createLinearGradient(-radius, -10, radius, -10);
    spiralGradient.addColorStop(0, 'rgba(146, 64, 14, 0.4)');
    spiralGradient.addColorStop(0.5, 'rgba(146, 64, 14, 0.2)');
    spiralGradient.addColorStop(1, 'rgba(146, 64, 14, 0.4)');
    
    ctx.strokeStyle = spiralGradient;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -10, radius, Math.PI * 0.8, Math.PI * 0.2);
    ctx.stroke();
  }
  
  // Highlights for shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.beginPath();
  ctx.ellipse(-4, -15, 4, 3, -0.3, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.beginPath();
  ctx.ellipse(6, -12, 2.5, 2, 0.2, 0, Math.PI * 2);
  ctx.fill();
  
  // Opening (inside of shell)
  const openingGradient = ctx.createRadialGradient(0, -5, 0, 0, -3, 8);
  openingGradient.addColorStop(0, '#ffb347');
  openingGradient.addColorStop(0.7, '#ffa07a');
  openingGradient.addColorStop(1, 'rgba(255, 160, 122, 0.5)');
  
  ctx.fillStyle = openingGradient;
  ctx.beginPath();
  ctx.ellipse(0, -3, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.strokeStyle = darkenColor('#ffa07a', 30);
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawStatue(ctx: CanvasRenderingContext2D) {
  // Ancient underwater statue/ruins
  
  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(-17, 2, 34, 5);
  
  // Base with gradient
  const baseGradient = ctx.createLinearGradient(-15, -10, 15, 0);
  baseGradient.addColorStop(0, lightenColor('#94a3b8', 10));
  baseGradient.addColorStop(0.5, '#94a3b8');
  baseGradient.addColorStop(1, darkenColor('#94a3b8', 20));
  
  ctx.fillStyle = baseGradient;
  ctx.fillRect(-15, -10, 30, 10);
  ctx.strokeStyle = darkenColor('#94a3b8', 30);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-15, -10, 30, 10);
  
  // Base details
  ctx.fillStyle = darkenColor('#94a3b8', 15);
  ctx.fillRect(-15, -8, 30, 2);
  ctx.fillRect(-15, -3, 30, 1);
  
  // Column with gradient and fluting
  const columnGradient = ctx.createLinearGradient(-8, -40, 8, -10);
  columnGradient.addColorStop(0, lightenColor('#94a3b8', 15));
  columnGradient.addColorStop(0.3, '#94a3b8');
  columnGradient.addColorStop(0.7, '#94a3b8');
  columnGradient.addColorStop(1, darkenColor('#94a3b8', 15));
  
  ctx.fillStyle = columnGradient;
  ctx.fillRect(-8, -40, 16, 30);
  ctx.strokeStyle = darkenColor('#94a3b8', 30);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-8, -40, 16, 30);
  
  // Fluting (vertical grooves)
  ctx.strokeStyle = darkenColor('#94a3b8', 20);
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.6;
  for (let i = 0; i < 4; i++) {
    const x = -6 + i * 4;
    ctx.beginPath();
    ctx.moveTo(x, -39);
    ctx.lineTo(x, -11);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  
  // Capital (top of column)
  const capitalGradient = ctx.createRadialGradient(0, -42, 0, 0, -40, 12);
  capitalGradient.addColorStop(0, lightenColor('#94a3b8', 20));
  capitalGradient.addColorStop(0.5, '#94a3b8');
  capitalGradient.addColorStop(1, darkenColor('#94a3b8', 15));
  
  ctx.fillStyle = capitalGradient;
  ctx.fillRect(-10, -44, 20, 4);
  ctx.strokeStyle = darkenColor('#94a3b8', 30);
  ctx.lineWidth = 1;
  ctx.strokeRect(-10, -44, 20, 4);
  
  // Statue head (simplified ancient figure)
  const headGradient = ctx.createRadialGradient(-2, -52, 0, 0, -50, 12);
  headGradient.addColorStop(0, lightenColor('#94a3b8', 15));
  headGradient.addColorStop(0.6, '#94a3b8');
  headGradient.addColorStop(1, darkenColor('#94a3b8', 20));
  
  ctx.fillStyle = headGradient;
  ctx.beginPath();
  ctx.arc(0, -50, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = darkenColor('#94a3b8', 30);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  
  // Face details (simplified)
  ctx.fillStyle = darkenColor('#94a3b8', 25);
  // Eyes
  ctx.fillRect(-4, -52, 2, 2);
  ctx.fillRect(2, -52, 2, 2);
  // Nose
  ctx.fillRect(-1, -50, 2, 3);
  
  // Crown/helmet
  ctx.fillStyle = darkenColor('#94a3b8', 15);
  ctx.beginPath();
  ctx.moveTo(-6, -56);
  ctx.lineTo(-8, -59);
  ctx.lineTo(-4, -60);
  ctx.lineTo(0, -62);
  ctx.lineTo(4, -60);
  ctx.lineTo(8, -59);
  ctx.lineTo(6, -56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = darkenColor('#94a3b8', 35);
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // Weathering and moss
  ctx.fillStyle = 'rgba(45, 80, 22, 0.3)';
  ctx.globalAlpha = 0.5;
  
  // Moss patches
  ctx.beginPath();
  ctx.arc(-6, -25, 4, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.beginPath();
  ctx.arc(5, -15, 3, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.beginPath();
  ctx.arc(-8, -35, 2.5, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.globalAlpha = 1;
  
  // Cracks and age
  ctx.strokeStyle = darkenColor('#94a3b8', 40);
  ctx.lineWidth = 0.8;
  ctx.globalAlpha = 0.5;
  
  // Crack on column
  ctx.beginPath();
  ctx.moveTo(6, -38);
  ctx.lineTo(4, -30);
  ctx.lineTo(5, -22);
  ctx.stroke();
  
  // Crack on head
  ctx.beginPath();
  ctx.moveTo(-3, -56);
  ctx.lineTo(-2, -50);
  ctx.stroke();
  
  ctx.globalAlpha = 1;
  
  // Highlight for dimension
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.beginPath();
  ctx.ellipse(-3, -52, 2, 3, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrab(ctx: CanvasRenderingContext2D, color: string) {
  // Shadow underneath
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.beginPath();
  ctx.ellipse(0, 22, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main shell/carapace with gradient
  const shellGradient = ctx.createRadialGradient(-5, -8, 0, 0, 0, 25);
  shellGradient.addColorStop(0, lightenColor(color, 30));
  shellGradient.addColorStop(0.7, color);
  shellGradient.addColorStop(1, darkenColor(color, 20));
  
  ctx.beginPath();
  // More realistic shell shape
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(-25, -12, -15, -18);
  ctx.quadraticCurveTo(0, -22, 15, -18);
  ctx.quadraticCurveTo(25, -12, 22, 0);
  ctx.quadraticCurveTo(18, 8, 0, 10);
  ctx.quadraticCurveTo(-18, 8, -22, 0);
  ctx.fillStyle = shellGradient;
  ctx.fill();
  
  // Shell outline
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Shell pattern/texture
  ctx.strokeStyle = darkenColor(color, 15);
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.4;
  
  // Ridges on shell
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5, -15);
    ctx.quadraticCurveTo(i * 5, -5, i * 5, 5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Draw legs with joints and segments
  const drawLeg = (startX: number, startY: number, angle: number, flip: number) => {
    const legGradient = ctx.createLinearGradient(startX, startY, startX + flip * 20, startY + 25);
    legGradient.addColorStop(0, color);
    legGradient.addColorStop(1, darkenColor(color, 25));
    
    ctx.strokeStyle = legGradient;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    
    // Upper leg segment
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    const midX = startX + flip * Math.cos(angle) * 12;
    const midY = startY + Math.sin(angle) * 8;
    ctx.lineTo(midX, midY);
    ctx.stroke();
    
    // Lower leg segment (thinner)
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + flip * 8, midY + 15);
    ctx.stroke();
    
    // Joint
    ctx.fillStyle = darkenColor(color, 20);
    ctx.beginPath();
    ctx.arc(midX, midY, 2.5, 0, Math.PI * 2);
    ctx.fill();
  };

  // Back legs
  drawLeg(-15, 5, -0.5, -1);
  drawLeg(15, 5, 0.5, 1);
  
  // Middle legs
  drawLeg(-12, 3, -0.3, -1);
  drawLeg(12, 3, 0.3, 1);
  
  // Front legs
  drawLeg(-8, 0, -0.1, -1);
  drawLeg(8, 0, 0.1, 1);

  // Draw large claws with realistic details
  const drawClaw = (x: number, y: number, flip: number) => {
    // Claw arm gradient
    const clawGradient = ctx.createRadialGradient(x, y, 0, x, y, 15);
    clawGradient.addColorStop(0, lightenColor(color, 20));
    clawGradient.addColorStop(0.6, color);
    clawGradient.addColorStop(1, darkenColor(color, 25));
    
    // Upper arm
    ctx.beginPath();
    ctx.ellipse(x + flip * 5, y, 10, 7, flip * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = clawGradient;
    ctx.fill();
    ctx.strokeStyle = darkenColor(color, 30);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    
    // Claw base (larger part)
    ctx.beginPath();
    ctx.ellipse(x + flip * 15, y - 2, 11, 8, flip * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = clawGradient;
    ctx.fill();
    ctx.stroke();
    
    // Upper pincer
    ctx.beginPath();
    ctx.moveTo(x + flip * 22, y - 6);
    ctx.quadraticCurveTo(x + flip * 28, y - 10, x + flip * 32, y - 9);
    ctx.quadraticCurveTo(x + flip * 30, y - 5, x + flip * 26, y - 3);
    ctx.closePath();
    ctx.fillStyle = lightenColor(color, 10);
    ctx.fill();
    ctx.stroke();
    
    // Lower pincer
    ctx.beginPath();
    ctx.moveTo(x + flip * 22, y + 2);
    ctx.quadraticCurveTo(x + flip * 28, y + 6, x + flip * 32, y + 5);
    ctx.quadraticCurveTo(x + flip * 30, y + 1, x + flip * 26, y);
    ctx.closePath();
    ctx.fillStyle = lightenColor(color, 10);
    ctx.fill();
    ctx.stroke();
    
    // Pincer tips (white)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.moveTo(x + flip * 32, y - 9);
    ctx.lineTo(x + flip * 35, y - 8);
    ctx.lineTo(x + flip * 33, y - 6);
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(x + flip * 32, y + 5);
    ctx.lineTo(x + flip * 35, y + 4);
    ctx.lineTo(x + flip * 33, y + 2);
    ctx.fill();
    
    // Claw highlights
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + flip * 15, y - 5, 5, 3, flip * 0.2, 0, Math.PI * 2);
    ctx.fill();
  };

  // Draw both claws
  drawClaw(-18, -10, -1);
  drawClaw(18, -10, 1);

  // Eye stalks with gradient
  const eyeGradient = ctx.createRadialGradient(-10, -20, 0, -10, -20, 5);
  eyeGradient.addColorStop(0, lightenColor(color, 25));
  eyeGradient.addColorStop(1, color);
  
  // Left eye stalk
  ctx.fillStyle = eyeGradient;
  ctx.beginPath();
  ctx.ellipse(-10, -18, 3, 8, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 20);
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // Right eye stalk
  ctx.beginPath();
  ctx.ellipse(10, -18, 3, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes with shine
  const drawEye = (x: number, y: number) => {
    // Eye white
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    
    // Pupil
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(x + 0.5, y, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(x - 1, y - 1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEye(-10, -22);
  drawEye(10, -22);

  // Mouth area
  ctx.strokeStyle = darkenColor(color, 40);
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(-5, 2);
  ctx.quadraticCurveTo(0, 4, 5, 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// Helper functions for color manipulation
function lightenColor(hslColor: string, percent: number): string {
  const match = hslColor.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
  if (!match) return hslColor;
  const h = match[1];
  const s = match[2];
  const l = Math.min(100, parseInt(match[3]) + percent);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

function darkenColor(hslColor: string, percent: number): string {
  const match = hslColor.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
  if (!match) return hslColor;
  const h = match[1];
  const s = match[2];
  const l = Math.max(0, parseInt(match[3]) - percent);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) - hash) + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function drawTankFrame(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
  ctx.save();

  // Thick outer rim
  const rimGradient = ctx.createLinearGradient(0, 0, 0, 20);
  rimGradient.addColorStop(0, 'rgba(255,255,255,0.55)');
  rimGradient.addColorStop(1, 'rgba(255,255,255,0.15)');
  ctx.fillStyle = rimGradient;
  ctx.fillRect(0, 0, width, 14);

  // Glass border
  const borderGradient = ctx.createLinearGradient(0, 0, width, height);
  borderGradient.addColorStop(0, 'rgba(255,255,255,0.4)');
  borderGradient.addColorStop(0.5, 'rgba(255,255,255,0.1)');
  borderGradient.addColorStop(1, 'rgba(255,255,255,0.3)');
  ctx.strokeStyle = borderGradient;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  // Inner glass edge
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  // Subtle glare
  ctx.globalAlpha = 0.35 + Math.sin(time * 0.6) * 0.05;
  const glareGradient = ctx.createLinearGradient(0, 0, width * 0.4, height * 0.6);
  glareGradient.addColorStop(0, 'rgba(255,255,255,0.35)');
  glareGradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glareGradient;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width * 0.25, 0);
  ctx.lineTo(width * 0.4, height * 0.5);
  ctx.lineTo(0, height * 0.7);
  ctx.closePath();
  ctx.fill();

  // Corner highlights
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(14, 14, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(width - 14, 14, 8, 0, Math.PI * 2);
  ctx.fill();

  // Waterline glass refraction
  ctx.globalAlpha = 0.2;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 20) {
    const y = 16 + Math.sin(time * 2 + x * 0.05) * 1.2;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.restore();
}
function drawLobster(ctx: CanvasRenderingContext2D, color: string) {
  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.beginPath();
  ctx.ellipse(-10, 22, 50, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head/Cephalothorax with gradient
  const headGradient = ctx.createRadialGradient(10, -3, 0, 0, 0, 35);
  headGradient.addColorStop(0, lightenColor(color, 25));
  headGradient.addColorStop(0.5, color);
  headGradient.addColorStop(1, darkenColor(color, 20));
  
  ctx.beginPath();
  ctx.ellipse(5, 0, 32, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = headGradient;
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Rostrum (pointed front)
  ctx.beginPath();
  ctx.moveTo(35, -3);
  ctx.lineTo(42, 0);
  ctx.lineTo(35, 3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();

  // Tail segments with gradient
  const drawSegment = (x: number, width: number, height: number, index: number) => {
    const segGradient = ctx.createRadialGradient(x, -2, 0, x, 0, height);
    segGradient.addColorStop(0, lightenColor(color, 15));
    segGradient.addColorStop(0.5, color);
    segGradient.addColorStop(1, darkenColor(color, 15));
    
    ctx.beginPath();
    ctx.ellipse(x, 0, width, height, 0, 0, Math.PI * 2);
    ctx.fillStyle = segGradient;
    ctx.fill();
    ctx.strokeStyle = darkenColor(color, 25);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    
    // Segment lines for detail
    ctx.strokeStyle = darkenColor(color, 35);
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(x + width - 2, -height + 2);
    ctx.lineTo(x + width - 2, height - 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  // Draw 5 tail segments
  drawSegment(-30, 11, 12, 0);
  drawSegment(-45, 9, 11, 1);
  drawSegment(-58, 7, 10, 2);
  drawSegment(-69, 5, 9, 3);
  drawSegment(-78, 4, 8, 4);

  // Tail fan with realistic shape
  const fanGradient = ctx.createRadialGradient(-80, 0, 0, -85, 0, 12);
  fanGradient.addColorStop(0, color);
  fanGradient.addColorStop(1, darkenColor(color, 25));
  
  // Center fan
  ctx.beginPath();
  ctx.moveTo(-80, 0);
  ctx.quadraticCurveTo(-88, -2, -92, -1);
  ctx.lineTo(-90, 0);
  ctx.lineTo(-92, 1);
  ctx.quadraticCurveTo(-88, 2, -80, 0);
  ctx.fillStyle = fanGradient;
  ctx.fill();
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // Upper fan
  ctx.beginPath();
  ctx.moveTo(-78, -4);
  ctx.quadraticCurveTo(-85, -8, -88, -12);
  ctx.quadraticCurveTo(-82, -8, -78, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  
  // Lower fan
  ctx.beginPath();
  ctx.moveTo(-78, 4);
  ctx.quadraticCurveTo(-85, 8, -88, 12);
  ctx.quadraticCurveTo(-82, 8, -78, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Walking legs (4 pairs)
  const drawWalkingLeg = (x: number, y: number, angle: number, flip: number) => {
    ctx.strokeStyle = darkenColor(color, 10);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    const midX = x + flip * Math.cos(angle) * 10;
    const midY = y + Math.sin(angle) * 6;
    ctx.lineTo(midX, midY);
    ctx.stroke();
    
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + flip * 6, midY + 12);
    ctx.stroke();
  };

  // Left walking legs
  drawWalkingLeg(-5, 10, 0.3, -1);
  drawWalkingLeg(-15, 10, 0.4, -1);
  drawWalkingLeg(-25, 10, 0.5, -1);
  
  // Right walking legs
  drawWalkingLeg(-5, -10, -0.3, 1);
  drawWalkingLeg(-15, -10, -0.4, 1);
  drawWalkingLeg(-25, -10, -0.5, 1);

  // Large crusher claw (left) and smaller cutter claw (right)
  const drawCrusherClaw = (y: number, flip: number) => {
    const clawGradient = ctx.createRadialGradient(15, y, 0, 15, y, 20);
    clawGradient.addColorStop(0, lightenColor(color, 20));
    clawGradient.addColorStop(0.6, color);
    clawGradient.addColorStop(1, darkenColor(color, 25));
    
    // Arm connection
    ctx.beginPath();
    ctx.ellipse(10, flip * 8, 6, 4, flip * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = darkenColor(color, 30);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    
    // Main claw body (larger)
    ctx.beginPath();
    ctx.ellipse(18, y + flip * 2, 14, 10, flip * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = clawGradient;
    ctx.fill();
    ctx.stroke();
    
    // Upper pincer (thick, rounded)
    ctx.beginPath();
    ctx.moveTo(28, y - 6);
    ctx.quadraticCurveTo(35, y - 8, 38, y - 6);
    ctx.quadraticCurveTo(36, y - 2, 30, y - 1);
    ctx.closePath();
    ctx.fillStyle = lightenColor(color, 10);
    ctx.fill();
    ctx.stroke();
    
    // Lower pincer (thick, rounded)
    ctx.beginPath();
    ctx.moveTo(28, y + 2);
    ctx.quadraticCurveTo(35, y + 4, 38, y + 2);
    ctx.quadraticCurveTo(36, y - 2, 30, y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // Bumps on claw (crusher teeth)
    ctx.fillStyle = darkenColor(color, 20);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(30 + i * 2, y - 1, 1, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.ellipse(20, y - 3, 6, 4, flip * 0.3, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawCutterClaw = (y: number, flip: number) => {
    const clawGradient = ctx.createRadialGradient(15, y, 0, 15, y, 16);
    clawGradient.addColorStop(0, lightenColor(color, 20));
    clawGradient.addColorStop(0.6, color);
    clawGradient.addColorStop(1, darkenColor(color, 25));
    
    // Arm connection
    ctx.beginPath();
    ctx.ellipse(10, flip * 8, 5, 3, flip * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = darkenColor(color, 30);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    
    // Main claw body (smaller, more elongated)
    ctx.beginPath();
    ctx.ellipse(18, y, 11, 7, flip * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = clawGradient;
    ctx.fill();
    ctx.stroke();
    
    // Upper pincer (sharp, serrated)
    ctx.beginPath();
    ctx.moveTo(26, y - 4);
    ctx.lineTo(34, y - 5);
    ctx.lineTo(32, y - 2);
    ctx.closePath();
    ctx.fillStyle = lightenColor(color, 10);
    ctx.fill();
    ctx.stroke();
    
    // Lower pincer (sharp, serrated)
    ctx.beginPath();
    ctx.moveTo(26, y + 1);
    ctx.lineTo(34, y + 2);
    ctx.lineTo(32, y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // Serrations
    ctx.strokeStyle = darkenColor(color, 30);
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(28 + i * 2, y - 3);
      ctx.lineTo(28 + i * 2, y - 1);
      ctx.stroke();
    }
    
    // Highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.ellipse(19, y - 2, 5, 3, flip * 0.2, 0, Math.PI * 2);
    ctx.fill();
  };

  // Draw claws
  drawCrusherClaw(12, 1);  // Right side - larger crusher
  drawCutterClaw(-12, -1);  // Left side - smaller cutter

  // Long antennae with segments
  const drawAntenna = (startX: number, startY: number, flip: number) => {
    const segments = 6;
    let x = startX;
    let y = startY;
    
    ctx.strokeStyle = darkenColor(color, 15);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    
    for (let i = 0; i < segments; i++) {
      const nextX = x + flip * (8 - i * 0.5);
      const nextY = y + flip * (i % 2 ? 3 : -3);
      
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nextX, nextY);
      ctx.stroke();
      
      ctx.lineWidth = Math.max(0.5, 2 - i * 0.3);
      x = nextX;
      y = nextY;
    }
    
    // Antenna tip
    ctx.strokeStyle = darkenColor(color, 25);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + flip * 8, y + flip * 2);
    ctx.stroke();
  };

  drawAntenna(32, -6, 1);
  drawAntenna(32, 6, 1);

  // Shorter antennules
  ctx.strokeStyle = darkenColor(color, 15);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(35, -3);
  ctx.lineTo(45, -8);
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(35, 3);
  ctx.lineTo(45, 8);
  ctx.stroke();

  // Eyes with detail
  const drawEye = (x: number, y: number) => {
    // Eye stalk
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = darkenColor(color, 20);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    
    // Eyeball
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.beginPath();
    ctx.arc(x + 1, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    
    // Shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(x, y - 1, 1, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEye(28, -5);
  drawEye(28, 5);

  // Spots/texture on body
  ctx.fillStyle = darkenColor(color, 15);
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.arc(8, -6, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 7, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-10, -5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawStarfish(ctx: CanvasRenderingContext2D, color: string) {
  const arms = 5;
  const outerRadius = 28;
  const innerRadius = 12;

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 32, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Create gradient for 3D effect
  const starGradient = ctx.createRadialGradient(-5, -8, 0, 0, 0, outerRadius * 1.2);
  starGradient.addColorStop(0, lightenColor(color, 35));
  starGradient.addColorStop(0.4, lightenColor(color, 15));
  starGradient.addColorStop(0.7, color);
  starGradient.addColorStop(1, darkenColor(color, 20));

  // Draw star shape with smooth curves
  ctx.beginPath();
  for (let i = 0; i < arms * 2; i++) {
    const isOuter = i % 2 === 0;
    const radius = isOuter ? outerRadius : innerRadius;
    const angle = (Math.PI * i) / arms;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      // Use quadratic curves for smoother arms
      const prevAngle = (Math.PI * (i - 1)) / arms;
      const prevRadius = (i - 1) % 2 === 0 ? outerRadius : innerRadius;
      const prevX = Math.cos(prevAngle) * prevRadius;
      const prevY = Math.sin(prevAngle) * prevRadius;
      
      const controlAngle = (prevAngle + angle) / 2;
      const controlRadius = isOuter ? innerRadius * 0.9 : outerRadius * 0.6;
      const controlX = Math.cos(controlAngle) * controlRadius;
      const controlY = Math.sin(controlAngle) * controlRadius;
      
      ctx.quadraticCurveTo(controlX, controlY, x, y);
    }
  }
  ctx.closePath();
  ctx.fillStyle = starGradient;
  ctx.fill();
  
  // Outline
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Bumpy texture pattern
  const drawBump = (x: number, y: number, size: number) => {
    const bumpGradient = ctx.createRadialGradient(x - size * 0.3, y - size * 0.3, 0, x, y, size);
    bumpGradient.addColorStop(0, lightenColor(color, 25));
    bumpGradient.addColorStop(0.5, color);
    bumpGradient.addColorStop(1, darkenColor(color, 15));
    
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = bumpGradient;
    ctx.fill();
    
    // Tiny highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.arc(x - size * 0.3, y - size * 0.3, size * 0.4, 0, Math.PI * 2);
    ctx.fill();
  };

  // Add bumps along each arm
  for (let arm = 0; arm < arms; arm++) {
    const armAngle = (Math.PI * 2 * arm) / arms;
    
    // Large bumps along center of arm
    for (let i = 1; i <= 3; i++) {
      const dist = (innerRadius + 3) + (i * 4);
      const x = Math.cos(armAngle) * dist;
      const y = Math.sin(armAngle) * dist;
      drawBump(x, y, 2.5 - i * 0.3);
    }
    
    // Smaller bumps on sides of arms
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 1; i <= 2; i++) {
        const dist = innerRadius + (i * 5);
        const sideAngle = armAngle + (side * 0.15);
        const x = Math.cos(sideAngle) * dist;
        const y = Math.sin(sideAngle) * dist;
        drawBump(x, y, 1.5);
      }
    }
  }

  // Center mouth area with detail
  const centerGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 7);
  centerGradient.addColorStop(0, darkenColor(color, 35));
  centerGradient.addColorStop(0.5, darkenColor(color, 20));
  centerGradient.addColorStop(1, color);
  
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = centerGradient;
  ctx.fill();
  
  // Central pattern
  ctx.strokeStyle = darkenColor(color, 40);
  ctx.lineWidth = 0.8;
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 5; i++) {
    const angle = (Math.PI * 2 * i) / 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * 5, Math.sin(angle) * 5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Tiny dots for rough texture
  ctx.fillStyle = darkenColor(color, 20);
  ctx.globalAlpha = 0.4;
  for (let i = 0; i < 40; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * (outerRadius - 8) + 5;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    
    ctx.beginPath();
    ctx.arc(x, y, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Edge highlights for dimension
  ctx.strokeStyle = lightenColor(color, 40);
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.3;
  
  ctx.beginPath();
  for (let i = 0; i < arms * 2; i++) {
    const isOuter = i % 2 === 0;
    if (!isOuter) continue;
    
    const radius = outerRadius - 2;
    const angle = (Math.PI * i) / arms;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      const nextAngle = (Math.PI * (i + 2)) / arms;
      const nextX = Math.cos(nextAngle) * radius;
      const nextY = Math.sin(nextAngle) * radius;
      
      const controlAngle = (angle + nextAngle) / 2;
      const controlRadius = innerRadius * 0.85;
      const controlX = Math.cos(controlAngle) * controlRadius;
      const controlY = Math.sin(controlAngle) * controlRadius;
      
      ctx.quadraticCurveTo(controlX, controlY, nextX, nextY);
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}
