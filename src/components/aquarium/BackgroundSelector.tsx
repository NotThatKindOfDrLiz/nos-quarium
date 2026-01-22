import { BackgroundType } from '@/types/aquarium';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

interface BackgroundSelectorProps {
  selected: BackgroundType;
  onSelect: (background: BackgroundType) => void;
}

const BACKGROUND_OPTIONS: { value: BackgroundType; label: string; gradient: string }[] = [
  { value: 'ocean', label: 'Ocean Blue', gradient: 'linear-gradient(to bottom, #0a4d68, #05BFDB)' },
  { value: 'reef', label: 'Coral Reef', gradient: 'linear-gradient(to bottom, #1e3a5f, #4facfe)' },
  { value: 'freshwater', label: 'Freshwater', gradient: 'linear-gradient(to bottom, #2e5266, #6dd5ed)' },
  { value: 'tropical', label: 'Tropical', gradient: 'linear-gradient(to bottom, #134e5e, #71b280)' },
  { value: 'deep', label: 'Deep Sea', gradient: 'linear-gradient(to bottom, #000428, #004e92)' },
  { value: 'sunset', label: 'Sunset', gradient: 'linear-gradient(to bottom, #ff6b6b, #feca57)' },
];

export function BackgroundSelector({ selected, onSelect }: BackgroundSelectorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Background</CardTitle>
        <CardDescription>Choose your aquarium's environment</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {BACKGROUND_OPTIONS.map((bg) => (
            <button
              key={bg.value}
              onClick={() => onSelect(bg.value)}
              className={`relative h-20 rounded-lg border-2 transition-all hover:scale-105 overflow-hidden ${
                selected === bg.value ? 'border-primary ring-2 ring-primary' : 'border-border'
              }`}
              style={{ background: bg.gradient }}
            >
              <div className="absolute inset-0 flex items-end justify-center pb-2">
                <span className="text-white text-sm font-medium drop-shadow-lg">
                  {bg.label}
                </span>
              </div>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
