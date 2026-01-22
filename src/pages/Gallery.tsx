import { useSeoMeta } from '@unhead/react';
import { usePublicAquariums } from '@/hooks/useAquarium';
import { useAuthor } from '@/hooks/useAuthor';
import { AquariumCanvas } from '@/components/aquarium/AquariumCanvas';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { SavedAquarium } from '@/types/aquarium';
import { Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LoginArea } from '@/components/auth/LoginArea';
import { genUserName } from '@/lib/genUserName';

function AquariumCard({ aquarium }: { aquarium: SavedAquarium }) {
  const author = useAuthor(aquarium.owner);
  const metadata = author.data?.metadata;

  const displayName = metadata?.name || genUserName(aquarium.owner);
  const avatarUrl = metadata?.picture;

  return (
    <Card className="overflow-hidden hover:shadow-xl transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={avatarUrl} alt={displayName} />
            <AvatarFallback>{displayName[0].toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg truncate">{aquarium.name}</CardTitle>
            <CardDescription className="truncate">by {displayName}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <div className="overflow-hidden rounded-lg">
            <div className="transform scale-[0.4] origin-top-left" style={{ width: '250%', height: '250%' }}>
              <AquariumCanvas
                fish={aquarium.fish}
                decorations={aquarium.decorations}
                background={aquarium.background}
                className="pointer-events-none"
              />
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
          <span>{aquarium.fish.length} fish</span>
          <span>{aquarium.decorations.length} decorations</span>
        </div>
      </CardContent>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Skeleton className="w-full aspect-[4/3] rounded-lg" />
        <div className="mt-3 flex items-center justify-between">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function Gallery() {
  useSeoMeta({
    title: 'Aquarium Gallery - Nostr Aquarium',
    description: 'Browse virtual aquariums created by the Nostr community',
  });

  const { data: aquariums, isLoading } = usePublicAquariums(50);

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
                  Aquarium Gallery
                </h1>
                <p className="text-sm text-muted-foreground">Discover amazing aquariums</p>
              </div>
            </Link>

            <div className="flex items-center gap-4">
              <Link to="/">
                <Button variant="outline" className="gap-2">
                  <Home className="h-4 w-4" />
                  Editor
                </Button>
              </Link>
              <LoginArea className="max-w-60" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold mb-2">Community Aquariums</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Explore the creative aquariums built by the Nostr community. Each one is unique and stored
            on the decentralized Nostr network.
          </p>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <LoadingSkeleton key={i} />
            ))}
          </div>
        ) : aquariums && aquariums.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {aquariums.map((aquarium) => (
              <AquariumCard key={`${aquarium.owner}-${aquarium.updatedAt}`} aquarium={aquarium} />
            ))}
          </div>
        ) : (
          <Card className="border-dashed max-w-2xl mx-auto">
            <CardContent className="py-12 px-8 text-center">
              <div className="text-6xl mb-4">🐠</div>
              <h3 className="text-xl font-semibold mb-2">No Aquariums Yet</h3>
              <p className="text-muted-foreground mb-6">
                Be the first to create an aquarium! Head to the editor to build your own.
              </p>
              <Link to="/">
                <Button size="lg">Create Your Aquarium</Button>
              </Link>
            </CardContent>
          </Card>
        )}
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
