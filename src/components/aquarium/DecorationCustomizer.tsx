import { useState } from 'react';
import { Decoration, DecorationType } from '@/types/aquarium';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Trash2 } from 'lucide-react';

interface DecorationCustomizerProps {
  decorations: Decoration[];
  onAddDecoration: (decoration: Decoration) => void;
  onRemoveDecoration: (decorationId: string) => void;
}

const DECORATION_OPTIONS: { value: DecorationType; label: string; emoji: string }[] = [
  { value: 'castle', label: 'Castle', emoji: '🏰' },
  { value: 'treasure', label: 'Treasure Chest', emoji: '💰' },
  { value: 'plant1', label: 'Seaweed', emoji: '🌿' },
  { value: 'plant2', label: 'Plant', emoji: '🪴' },
  { value: 'coral', label: 'Coral', emoji: '🪸' },
  { value: 'rock', label: 'Rock', emoji: '🪨' },
  { value: 'shell', label: 'Shell', emoji: '🐚' },
  { value: 'statue', label: 'Statue', emoji: '🗿' },
];

export function DecorationCustomizer({
  decorations,
  onAddDecoration,
  onRemoveDecoration,
}: DecorationCustomizerProps) {
  const [selectedType, setSelectedType] = useState<DecorationType>('castle');
  const [scale, setScale] = useState([1]);

  const handleAddDecoration = () => {
    const newDecoration: Decoration = {
      id: Math.random().toString(36).substr(2, 9),
      type: selectedType,
      x: 200 + Math.random() * 400,
      y: 450 + Math.random() * 100,
      scale: scale[0],
    };
    onAddDecoration(newDecoration);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Decorations</CardTitle>
        <CardDescription>Add decorations to your aquarium</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Type</Label>
          <div className="grid grid-cols-4 gap-2">
            {DECORATION_OPTIONS.map((deco) => (
              <button
                key={deco.value}
                onClick={() => setSelectedType(deco.value)}
                className={`p-3 rounded-lg border-2 transition-all hover:scale-105 ${
                  selectedType === deco.value
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-background'
                }`}
                title={deco.label}
              >
                <div className="text-2xl">{deco.emoji}</div>
                <div className="text-xs mt-1">{deco.label}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Size: {scale[0].toFixed(1)}x</Label>
          <Slider
            value={scale}
            onValueChange={setScale}
            min={0.5}
            max={2}
            step={0.1}
            className="w-full"
          />
        </div>

        <Button onClick={handleAddDecoration} className="w-full">
          Add Decoration
        </Button>

        {decorations.length > 0 && (
          <div className="space-y-2 mt-4">
            <Label className="text-sm font-medium">Current Decorations ({decorations.length})</Label>
            <div className="space-y-2">
              {decorations.map((deco) => {
                const option = DECORATION_OPTIONS.find((d) => d.value === deco.type);
                return (
                  <div key={deco.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                    <div className="text-xl">{option?.emoji}</div>
                    <div className="flex-1 text-sm">
                      {option?.label} ({deco.scale.toFixed(1)}x)
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemoveDecoration(deco.id)}
                      className="text-destructive hover:text-destructive h-8 w-8"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
