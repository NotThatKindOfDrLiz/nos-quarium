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
          }

          return { ...f, x, y, velocityX, velocityY, direction };
        });

        if (onFishUpdate) {
          onFishUpdate(newFish);
        }

        return newFish;
      });
    };

    const draw = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background
      drawBackground(ctx, canvas.width, canvas.height, background);

      // Draw decorations
      decorations.forEach((decoration) => {
        drawDecoration(ctx, decoration);
      });

      // Draw fish
      localFish.forEach((f) => {
        drawFish(ctx, f);
      });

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
  background: BackgroundType
) {
  const gradients: Record<BackgroundType, { start: string; end: string }> = {
    ocean: { start: '#0a4d68', end: '#05BFDB' },
    reef: { start: '#1e3a5f', end: '#4facfe' },
    freshwater: { start: '#2e5266', end: '#6dd5ed' },
    tropical: { start: '#134e5e', end: '#71b280' },
    deep: { start: '#000428', end: '#004e92' },
    sunset: { start: '#ff6b6b', end: '#feca57' },
  };

  const colors = gradients[background];
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, colors.start);
  gradient.addColorStop(1, colors.end);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Draw bubbles
  for (let i = 0; i < 20; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const radius = Math.random() * 3 + 1;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fill();
  }
}

function drawFish(ctx: CanvasRenderingContext2D, fish: Fish) {
  const { x, y, color, size, direction, species } = fish;
  const scale = size;
  const flip = direction === 'left' ? -1 : 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * scale, scale);

  // Draw fish based on species
  switch (species) {
    case 'tropical':
      drawTropicalFish(ctx, color);
      break;
    case 'goldfish':
      drawGoldfish(ctx, color);
      break;
    case 'angelfish':
      drawAngelfish(ctx, color);
      break;
    case 'clownfish':
      drawClownfish(ctx);
      break;
    case 'beta':
      drawBetaFish(ctx, color);
      break;
    case 'guppy':
      drawGuppy(ctx, color);
      break;
    case 'neon':
      drawNeonTetra(ctx);
      break;
    case 'koi':
      drawKoi(ctx, color);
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

function drawTropicalFish(ctx: CanvasRenderingContext2D, color: string) {
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Tail
  ctx.beginPath();
  ctx.moveTo(-25, 0);
  ctx.lineTo(-35, -10);
  ctx.lineTo(-35, 10);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.beginPath();
  ctx.arc(15, -5, 3, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(15, -5, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();

  // Fins
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(-5, -25);
  ctx.lineTo(5, -15);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawGoldfish(ctx: CanvasRenderingContext2D, color: string) {
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 18, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Tail
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.quadraticCurveTo(-38, -15, -40, -20);
  ctx.quadraticCurveTo(-35, 0, -40, 20);
  ctx.quadraticCurveTo(-38, 15, -28, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.beginPath();
  ctx.arc(18, -8, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(18, -8, 2, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
}

function drawAngelfish(ctx: CanvasRenderingContext2D, color: string) {
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Top fin
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(-10, -45);
  ctx.lineTo(10, -30);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();

  // Bottom fin
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.lineTo(-10, 45);
  ctx.lineTo(10, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tail
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-30, -15);
  ctx.lineTo(-30, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.beginPath();
  ctx.arc(12, -10, 3, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(12, -10, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
}

function drawClownfish(ctx: CanvasRenderingContext2D) {
  // Body (orange)
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ff8c42';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // White stripes
  ctx.fillStyle = 'white';
  ctx.fillRect(-8, -15, 6, 30);
  ctx.fillRect(8, -15, 6, 30);

  // Tail
  ctx.beginPath();
  ctx.moveTo(-25, 0);
  ctx.lineTo(-35, -12);
  ctx.lineTo(-35, 12);
  ctx.closePath();
  ctx.fillStyle = '#ff8c42';
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.beginPath();
  ctx.arc(15, -5, 3, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(15, -5, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
}

function drawBetaFish(ctx: CanvasRenderingContext2D, color: string) {
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Large flowing tail
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-35, -20, -45, -15);
  ctx.quadraticCurveTo(-40, 0, -45, 15);
  ctx.quadraticCurveTo(-35, 20, -20, 0);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Top fin
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(-5, -25, 5, -20);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.beginPath();
  ctx.arc(12, -5, 3, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(12, -5, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
}

function drawGuppy(ctx: CanvasRenderingContext2D, color: string) {
  // Small body
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Fancy tail
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.lineTo(-25, -15);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-25, 15);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.beginPath();
  ctx.arc(10, -4, 2, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, -4, 1, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
}

function drawNeonTetra(ctx: CanvasRenderingContext2D) {
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#87ceeb';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Neon stripe
  ctx.beginPath();
  ctx.moveTo(-15, -3);
  ctx.lineTo(15, -3);
  ctx.strokeStyle = '#00ffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Tail
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-28, -8);
  ctx.lineTo(-28, 8);
  ctx.closePath();
  ctx.fillStyle = '#87ceeb';
  ctx.fill();

  // Eye
  ctx.beginPath();
  ctx.arc(12, -3, 2, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(12, -3, 1, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
}

function drawKoi(ctx: CanvasRenderingContext2D, color: string) {
  // Large body
  ctx.beginPath();
  ctx.ellipse(0, 0, 35, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Spots
  ctx.beginPath();
  ctx.arc(-10, 5, 8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(10, -5, 6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 100, 100, 0.7)';
  ctx.fill();

  // Tail
  ctx.beginPath();
  ctx.moveTo(-35, 0);
  ctx.quadraticCurveTo(-48, -18, -50, -22);
  ctx.quadraticCurveTo(-42, 0, -50, 22);
  ctx.quadraticCurveTo(-48, 18, -35, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.beginPath();
  ctx.arc(22, -10, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(22, -10, 2, 0, Math.PI * 2);
  ctx.fillStyle = 'black';
  ctx.fill();
}

function drawDecoration(ctx: CanvasRenderingContext2D, decoration: Decoration) {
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
      drawPlant1(ctx);
      break;
    case 'plant2':
      drawPlant2(ctx);
      break;
    case 'coral':
      drawCoral(ctx);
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
  ctx.fillStyle = '#8B7355';
  ctx.fillRect(-30, -40, 60, 40);
  ctx.fillRect(-20, -60, 15, 20);
  ctx.fillRect(5, -60, 15, 20);
  
  // Windows
  ctx.fillStyle = '#4a5568';
  ctx.fillRect(-15, -30, 8, 10);
  ctx.fillRect(7, -30, 8, 10);
}

function drawTreasure(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(-20, -15, 40, 15);
  ctx.beginPath();
  ctx.arc(0, -15, 20, Math.PI, 0);
  ctx.fill();
}

function drawPlant1(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = '#2d5016';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 8 - 16, 0);
    ctx.quadraticCurveTo(i * 8 - 16 + 5, -20, i * 8 - 16, -40);
    ctx.stroke();
  }
}

function drawPlant2(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#16a34a';
  
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(i * 6 - 18, -i * 5 - 10, 8, 12, (i % 2) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCoral(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#ff6b9d';
  
  // Branch structure
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-10, -20);
  ctx.lineTo(-5, -35);
  ctx.lineTo(0, -20);
  ctx.lineTo(5, -35);
  ctx.lineTo(10, -20);
  ctx.lineTo(0, 0);
  ctx.fill();
  
  // Polyps
  for (let i = 0; i < 10; i++) {
    const x = (Math.random() - 0.5) * 20;
    const y = -Math.random() * 35;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd700';
    ctx.fill();
  }
}

function drawRock(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.ellipse(0, -10, 25, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(-10, -5, 15, 10, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawShell(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -8, 12, Math.PI, 0);
  ctx.fill();
  
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(-12 + i * 6, -8);
    ctx.lineTo(-12 + i * 6, -20);
    ctx.stroke();
  }
}

function drawStatue(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#94a3b8';
  
  // Base
  ctx.fillRect(-15, -10, 30, 10);
  
  // Column
  ctx.fillRect(-8, -40, 16, 30);
  
  // Top
  ctx.beginPath();
  ctx.arc(0, -40, 10, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrab(ctx: CanvasRenderingContext2D, color: string) {
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Left claw
  ctx.beginPath();
  ctx.ellipse(-25, -8, 8, 6, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();
  
  // Left claw pincer
  ctx.beginPath();
  ctx.moveTo(-30, -8);
  ctx.lineTo(-35, -12);
  ctx.lineTo(-30, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right claw
  ctx.beginPath();
  ctx.ellipse(25, -8, 8, 6, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();
  
  // Right claw pincer
  ctx.beginPath();
  ctx.moveTo(30, -8);
  ctx.lineTo(35, -12);
  ctx.lineTo(30, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Legs (left side)
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-10 + i * 3, 10);
    ctx.lineTo(-15 + i * 3, 20);
    ctx.stroke();
  }

  // Legs (right side)
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(2 + i * 3, 10);
    ctx.lineTo(7 + i * 3, 20);
    ctx.stroke();
  }

  // Eyes
  ctx.fillStyle = 'white';
  ctx.beginPath();
  ctx.arc(-8, -10, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(8, -10, 3, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.fillStyle = 'black';
  ctx.beginPath();
  ctx.arc(-8, -10, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(8, -10, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawLobster(ctx: CanvasRenderingContext2D, color: string) {
  // Body segments
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  
  // Main body
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  
  // Tail segments
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.ellipse(-30 - i * 10, 0, 8 - i, 10 - i, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  
  // Tail fan
  ctx.beginPath();
  ctx.moveTo(-60, 0);
  ctx.lineTo(-70, -8);
  ctx.lineTo(-68, 0);
  ctx.lineTo(-70, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Large claws
  // Left claw
  ctx.beginPath();
  ctx.ellipse(-35, -15, 12, 8, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(-42, -15);
  ctx.lineTo(-50, -20);
  ctx.lineTo(-45, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right claw (smaller)
  ctx.beginPath();
  ctx.ellipse(-35, 15, 10, 6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(-40, 15);
  ctx.lineTo(-48, 18);
  ctx.lineTo(-42, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Antennae
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(25, -5);
  ctx.quadraticCurveTo(35, -10, 45, -15);
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(25, 5);
  ctx.quadraticCurveTo(35, 10, 45, 15);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = 'black';
  ctx.beginPath();
  ctx.arc(20, -5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(20, 5, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawStarfish(ctx: CanvasRenderingContext2D, color: string) {
  const arms = 5;
  const outerRadius = 25;
  const innerRadius = 10;

  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;

  // Draw star shape
  ctx.beginPath();
  for (let i = 0; i < arms * 2; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (Math.PI * i) / arms;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Add texture dots
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  for (let i = 0; i < 15; i++) {
    const angle = (Math.PI * 2 * i) / 15;
    const distance = 5 + Math.random() * 10;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
}
