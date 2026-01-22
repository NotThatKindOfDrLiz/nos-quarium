import { useNostr } from '@nostrify/react';
import { useQuery } from '@tanstack/react-query';
import type { NostrEvent } from '@nostrify/nostrify';
import { AquariumData, SavedAquarium } from '@/types/aquarium';

const AQUARIUM_KIND = 32729;

function parseAquariumEvent(event: NostrEvent): SavedAquarium | null {
  try {
    const data: AquariumData = JSON.parse(event.content);
    const name = event.tags.find(([t]) => t === 'title')?.[1] || 'Untitled Aquarium';
    const description = event.tags.find(([t]) => t === 'description')?.[1];

    return {
      ...data,
      name,
      description,
      owner: event.pubkey,
      createdAt: event.created_at,
      updatedAt: event.created_at,
    };
  } catch (error) {
    console.error('Failed to parse aquarium event:', error);
    return null;
  }
}

export function useUserAquarium(pubkey?: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['aquarium', pubkey],
    queryFn: async (c) => {
      if (!pubkey) return null;

      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);
      const events = await nostr.query(
        [
          {
            kinds: [AQUARIUM_KIND],
            authors: [pubkey],
            '#d': ['main'],
            limit: 1,
          },
        ],
        { signal }
      );

      if (events.length === 0) return null;

      return parseAquariumEvent(events[0]);
    },
    enabled: !!pubkey,
  });
}

export function usePublicAquariums(limit = 20) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['aquariums', 'public', limit],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);
      const events = await nostr.query(
        [
          {
            kinds: [AQUARIUM_KIND],
            limit,
          },
        ],
        { signal }
      );

      return events
        .map(parseAquariumEvent)
        .filter((a): a is SavedAquarium => a !== null)
        .sort((a, b) => b.updatedAt - a.updatedAt);
    },
  });
}

export function useAquariumByAddress(pubkey: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['aquarium', 'address', pubkey],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);
      const events = await nostr.query(
        [
          {
            kinds: [AQUARIUM_KIND],
            authors: [pubkey],
            '#d': ['main'],
            limit: 1,
          },
        ],
        { signal }
      );

      if (events.length === 0) return null;

      return parseAquariumEvent(events[0]);
    },
  });
}
