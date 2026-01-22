export interface Fish {
  id: string;
  species: FishSpecies;
  color: string;
  size: number;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  direction: 'left' | 'right';
  accessory?: FishAccessory;
}

export type FishSpecies = 
  | 'tropical'
  | 'goldfish'
  | 'angelfish'
  | 'clownfish'
  | 'beta'
  | 'guppy'
  | 'neon'
  | 'koi'
  | 'crab'
  | 'lobster'
  | 'starfish';

export type FishAccessory =
  | 'none'
  | 'crown'
  | 'bow'
  | 'sunglasses'
  | 'hat'
  | 'bowtie';

export interface Decoration {
  id: string;
  type: DecorationType;
  x: number;
  y: number;
  scale: number;
}

export type DecorationType =
  | 'castle'
  | 'treasure'
  | 'plant1'
  | 'plant2'
  | 'coral'
  | 'rock'
  | 'shell'
  | 'statue';

export type BackgroundType =
  | 'ocean'
  | 'reef'
  | 'freshwater'
  | 'tropical'
  | 'deep'
  | 'sunset';

export interface AquariumData {
  fish: Fish[];
  decorations: Decoration[];
  background: BackgroundType;
  name: string;
  description?: string;
}

export interface SavedAquarium extends AquariumData {
  owner: string;
  createdAt: number;
  updatedAt: number;
}
