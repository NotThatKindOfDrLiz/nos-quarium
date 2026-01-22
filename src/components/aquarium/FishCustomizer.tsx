import { useState } from 'react';
import { Fish, FishSpecies, FishAccessory } from '@/types/aquarium';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Trash2 } from 'lucide-react';

interface FishCustomizerProps {
  fish: Fish[];
  onAddFish: (fish: Fish) => void;
  onRemoveFish: (fishId: string) => void;
  onUpdateFish: (fishId: string, updates: Partial<Fish>) => void;
}

const SPECIES_OPTIONS: { value: FishSpecies; label: string; emoji: string }[] = [
  { value: 'tropical', label: 'Tropical Fish', emoji: '🐠' },
  { value: 'goldfish', label: 'Goldfish', emoji: '🐟' },
  { value: 'angelfish', label: 'Angelfish', emoji: '🐟' },
  { value: 'clownfish', label: 'Clownfish', emoji: '🐠' },
  { value: 'beta', label: 'Beta Fish', emoji: '🐟' },
  { value: 'guppy', label: 'Guppy', emoji: '🐠' },
  { value: 'neon', label: 'Neon Tetra', emoji: '🐟' },
  { value: 'koi', label: 'Koi', emoji: '🐟' },
  { value: 'crab', label: 'Crab', emoji: '🦀' },
  { value: 'lobster', label: 'Lobster', emoji: '🦞' },
  { value: 'starfish', label: 'Starfish', emoji: '⭐' },
];

const PRESET_COLORS = [
  { name: 'Orange', value: 'hsl(30, 90%, 60%)' },
  { name: 'Blue', value: 'hsl(210, 90%, 60%)' },
  { name: 'Red', value: 'hsl(0, 90%, 60%)' },
  { name: 'Yellow', value: 'hsl(50, 90%, 60%)' },
  { name: 'Green', value: 'hsl(120, 70%, 50%)' },
  { name: 'Purple', value: 'hsl(280, 80%, 60%)' },
  { name: 'Pink', value: 'hsl(330, 80%, 70%)' },
  { name: 'Teal', value: 'hsl(180, 70%, 50%)' },
];

export function FishCustomizer({ fish, onAddFish, onRemoveFish, onUpdateFish }: FishCustomizerProps) {
  const [newFishSpecies, setNewFishSpecies] = useState<FishSpecies>('tropical');
  const [newFishColor, setNewFishColor] = useState(PRESET_COLORS[0].value);

  const handleAddFish = () => {
    // Bottom-dwelling creatures start at the bottom
    const isBottomDweller = newFishSpecies === 'crab' || newFishSpecies === 'lobster' || newFishSpecies === 'starfish';
    const startY = isBottomDweller ? 560 : 300;
    const startVelocityY = isBottomDweller ? 0 : (Math.random() - 0.5) * 2;
    
    const newFish: Fish = {
      id: Math.random().toString(36).substr(2, 9),
      species: newFishSpecies,
      color: newFishColor,
      size: 1,
      x: 200 + Math.random() * 400,
      y: startY,
      velocityX: (Math.random() - 0.5) * 3,
      velocityY: startVelocityY,
      direction: Math.random() > 0.5 ? 'right' : 'left',
    };
    onAddFish(newFish);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Add New Fish</CardTitle>
          <CardDescription>Choose a species and color for your new fish</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Species</Label>
            <Select value={newFishSpecies} onValueChange={(v) => setNewFishSpecies(v as FishSpecies)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SPECIES_OPTIONS.map((species) => (
                  <SelectItem key={species.value} value={species.value}>
                    <span className="flex items-center gap-2">
                      <span>{species.emoji}</span>
                      <span>{species.label}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="grid grid-cols-4 gap-2">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color.value}
                  onClick={() => setNewFishColor(color.value)}
                  className={`h-10 rounded-md border-2 transition-all hover:scale-105 ${
                    newFishColor === color.value ? 'border-primary ring-2 ring-primary' : 'border-border'
                  }`}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                />
              ))}
            </div>
          </div>

          <Button onClick={handleAddFish} className="w-full">
            Add Fish to Aquarium
          </Button>
        </CardContent>
      </Card>

      {fish.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Your Fish ({fish.length})</CardTitle>
            <CardDescription>Manage the fish in your aquarium</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {fish.map((f) => (
              <div key={f.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div
                  className="w-8 h-8 rounded-full border-2 border-border"
                  style={{ backgroundColor: f.color }}
                />
                <div className="flex-1">
                  <div className="font-medium capitalize">{f.species}</div>
                  <div className="text-xs text-muted-foreground">
                    Size: {f.size.toFixed(1)}x
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemoveFish(f.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
