import { useState, useEffect } from 'react';
import { useSeoMeta } from '@unhead/react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useUserAquarium } from '@/hooks/useAquarium';
import { useSaveAquarium } from '@/hooks/useSaveAquarium';
import { AquariumCanvas } from '@/components/aquarium/AquariumCanvas';
import { FishCustomizer } from '@/components/aquarium/FishCustomizer';
import { DecorationCustomizer } from '@/components/aquarium/DecorationCustomizer';
import { BackgroundSelector } from '@/components/aquarium/BackgroundSelector';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LoginArea } from '@/components/auth/LoginArea';
import { useToast } from '@/hooks/useToast';
import { Fish, Decoration, BackgroundType, AquariumData } from '@/types/aquarium';
import { Save, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AquariumEditor() {
  useSeoMeta({
    title: 'Aquarium Editor - Nostr Aquarium',
    description: 'Create and customize your virtual aquarium on Nostr',
  });

  const { user } = useCurrentUser();
  const { data: savedAquarium, isLoading } = useUserAquarium(user?.pubkey);
  const { saveAquarium, isSaving, isSuccess, isError, error } = useSaveAquarium();
  const { toast } = useToast();

  const [aquariumName, setAquariumName] = useState('My Aquarium');
  const [fish, setFish] = useState<Fish[]>([]);
  const [decorations, setDecorations] = useState<Decoration[]>([]);
  const [background, setBackground] = useState<BackgroundType>('ocean');

  // Load saved aquarium when it's available
  useEffect(() => {
    if (savedAquarium) {
      setAquariumName(savedAquarium.name);
      setFish(savedAquarium.fish);
      setDecorations(savedAquarium.decorations);
      setBackground(savedAquarium.background);
    }
  }, [savedAquarium]);

  // Show success toast when save completes
  useEffect(() => {
    if (isSuccess) {
      toast({
        title: 'Aquarium Saved!',
        description: 'Your aquarium has been published to Nostr.',
      });
    }
  }, [isSuccess, toast]);

  // Show error toast when save fails
  useEffect(() => {
    if (isError) {
      console.error('Save error:', error);
      toast({
        title: 'Failed to Save',
        description: error?.message || 'Could not save your aquarium. Please try again.',
        variant: 'destructive',
      });
    }
  }, [isError, error, toast]);

  const handleAddFish = (newFish: Fish) => {
    setFish([...fish, newFish]);
  };

  const handleRemoveFish = (fishId: string) => {
    setFish(fish.filter((f) => f.id !== fishId));
  };

  const handleUpdateFish = (fishId: string, updates: Partial<Fish>) => {
    setFish(fish.map((f) => (f.id === fishId ? { ...f, ...updates } : f)));
  };

  const handleAddDecoration = (newDecoration: Decoration) => {
    setDecorations([...decorations, newDecoration]);
  };

  const handleRemoveDecoration = (decorationId: string) => {
    setDecorations(decorations.filter((d) => d.id !== decorationId));
  };

  const handleSave = () => {
    console.log('Save button clicked!', { hasUser: !!user, userPubkey: user?.pubkey });
    
    if (!user) {
      console.log('No user found, showing login toast');
      toast({
        title: 'Login Required',
        description: 'Please login to save your aquarium.',
        variant: 'destructive',
      });
      return;
    }

    console.log('Saving aquarium...', { 
      name: aquariumName,
      fish: fish.length, 
      decorations: decorations.length, 
      background 
    });

    const aquariumData: AquariumData = {
      name: aquariumName,
      fish,
      decorations,
      background,
    };

    try {
      saveAquarium(aquariumData);
      console.log('Save function called successfully');
    } catch (err) {
      console.error('Save failed with exception:', err);
      toast({
        title: 'Error',
        description: 'An error occurred while saving.',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl mb-4">🐠</div>
          <p className="text-muted-foreground">Loading your aquarium...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50 dark:from-slate-950 dark:via-blue-950 dark:to-teal-950">
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3">
              <div className="text-4xl">🐠</div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                  Nostr Aquarium
                </h1>
                <p className="text-sm text-muted-foreground">Create your virtual aquarium</p>
              </div>
            </Link>

            <div className="flex items-center gap-4">
              <Link to="/gallery">
                <Button variant="outline" className="gap-2">
                  <Eye className="h-4 w-4" />
                  Gallery
                </Button>
              </Link>
              <LoginArea className="max-w-60" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-[1fr,400px] gap-6">
          {/* Canvas Area */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Your Aquarium</CardTitle>
                    <CardDescription>Watch your fish swim in real-time</CardDescription>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Button
                      onClick={handleSave}
                      disabled={!user || isSaving}
                      className="gap-2"
                      size="lg"
                      variant={!user ? 'outline' : 'default'}
                    >
                      <Save className="h-4 w-4" />
                      {isSaving ? 'Saving...' : !user ? 'Login to Save' : 'Save to Nostr'}
                    </Button>
                    {user && (
                      <span className="text-xs text-muted-foreground">
                        Logged in as {user.pubkey.slice(0, 8)}...
                      </span>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="aquarium-name">Aquarium Name</Label>
                    <Input
                      id="aquarium-name"
                      value={aquariumName}
                      onChange={(e) => setAquariumName(e.target.value)}
                      placeholder="Enter a name for your aquarium"
                      className="max-w-md"
                    />
                  </div>

                  <div className="flex justify-center">
                    <AquariumCanvas
                      fish={fish}
                      decorations={decorations}
                      background={background}
                      onFishUpdate={setFish}
                      className="max-w-full"
                    />
                  </div>

                  {!user && (
                    <div className="text-center p-4 bg-muted/50 rounded-lg">
                      <p className="text-sm text-muted-foreground mb-3">
                        Login with Nostr to save your aquarium and share it with others
                      </p>
                      <LoginArea className="inline-flex max-w-60" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Customization Panel */}
          <div className="space-y-4">
            <Tabs defaultValue="fish" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="fish">🐠 Fish</TabsTrigger>
                <TabsTrigger value="decorations">🏰 Decor</TabsTrigger>
                <TabsTrigger value="background">🌊 BG</TabsTrigger>
              </TabsList>

              <TabsContent value="fish" className="mt-4">
                <FishCustomizer
                  fish={fish}
                  onAddFish={handleAddFish}
                  onRemoveFish={handleRemoveFish}
                  onUpdateFish={handleUpdateFish}
                />
              </TabsContent>

              <TabsContent value="decorations" className="mt-4">
                <DecorationCustomizer
                  decorations={decorations}
                  onAddDecoration={handleAddDecoration}
                  onRemoveDecoration={handleRemoveDecoration}
                />
              </TabsContent>

              <TabsContent value="background" className="mt-4">
                <BackgroundSelector selected={background} onSelect={setBackground} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-12 py-6 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>
            Built with 💜 on Nostr •{' '}
            <a
              href="https://shakespeare.diy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              Vibed with Shakespeare
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
