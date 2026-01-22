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

function drawPlant1(ctx: CanvasRenderingContext2D) {
  // Seaweed/Kelp with realistic gradient and sway
  
  for (let i = 0; i < 7; i++) {
    const xOffset = i * 6 - 18;
    const sway = Math.sin(i * 0.5) * 3;
    const height = 45 + Math.random() * 15;
    
    // Create gradient for each blade
    const bladeGradient = ctx.createLinearGradient(xOffset, 0, xOffset + sway, -height);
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
    
    const segments = 4;
    for (let s = 1; s <= segments; s++) {
      const y = -(height * s) / segments;
      const x = xOffset + Math.sin(s * 0.8 + i * 0.3) * (4 + s);
      ctx.quadraticCurveTo(
        xOffset + Math.sin((s - 0.5) * 0.8 + i * 0.3) * (3 + s),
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
      const x = xOffset + Math.sin(s * 0.8 + i * 0.3) * (4 + s);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawPlant2(ctx: CanvasRenderingContext2D) {
  // Leafy aquatic plant with gradient leaves
  
  // Stem
  const stemGradient = ctx.createLinearGradient(0, 0, 0, -45);
  stemGradient.addColorStop(0, '#0d7a3a');
  stemGradient.addColorStop(1, '#16a34a');
  
  ctx.strokeStyle = stemGradient;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-2, -20, 0, -45);
  ctx.stroke();
  
  // Draw leaves with gradients
  for (let i = 0; i < 9; i++) {
    const y = -i * 5 - 8;
    const x = (i % 2 ? 1 : -1) * (3 + i * 0.5);
    const rotation = (i % 2) * 0.6 - 0.3;
    const size = 10 - i * 0.5;
    
    ctx.save();
    ctx.translate(x, y);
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
    
    ctx.restore();
  }
}

function drawCoral(ctx: CanvasRenderingContext2D) {
  // Beautiful branching coral with gradient and polyps
  
  const drawBranch = (startX: number, startY: number, angle: number, length: number, thickness: number, depth: number) => {
    if (depth === 0 || length < 5) return;
    
    const endX = startX + Math.cos(angle) * length;
    const endY = startY + Math.sin(angle) * length;
    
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
        const t = Math.random();
        const px = startX + (endX - startX) * t;
        const py = startY + (endY - startY) * t;
        
        // Polyp body
        const polypGradient = ctx.createRadialGradient(px, py, 0, px, py, 2.5);
        polypGradient.addColorStop(0, '#ffd700');
        polypGradient.addColorStop(0.6, '#ffaa00');
        polypGradient.addColorStop(1, '#ff8800');
        
        ctx.fillStyle = polypGradient;
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Polyp tentacles
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.6)';
        ctx.lineWidth = 0.5;
        for (let t = 0; t < 8; t++) {
          const tentAngle = (Math.PI * 2 * t) / 8;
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
