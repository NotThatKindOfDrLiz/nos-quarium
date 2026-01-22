import { useNostrPublish } from '@/hooks/useNostrPublish';
import { useQueryClient } from '@tanstack/react-query';
import { AquariumData } from '@/types/aquarium';

const AQUARIUM_KIND = 32729;

export function useSaveAquarium() {
  const queryClient = useQueryClient();
  const { mutate, mutateAsync, isPending, isSuccess, isError, error } = useNostrPublish();

  const saveAquarium = (data: AquariumData) => {
    const tags = [
      ['d', 'main'],
      ['title', data.name],
      ['alt', `${data.name} - A virtual aquarium on Nostr`],
    ];

    if (data.description) {
      tags.push(['description', data.description]);
    }

    // Add categorization tags
    tags.push(['t', 'aquarium']);
    tags.push(['t', 'game']);

    const content = JSON.stringify({
      fish: data.fish,
      decorations: data.decorations,
      background: data.background,
    });

    mutate(
      {
        kind: AQUARIUM_KIND,
        content,
        tags,
      },
      {
        onSuccess: () => {
          // Invalidate aquarium queries to refresh data
          queryClient.invalidateQueries({ queryKey: ['aquarium'] });
          queryClient.invalidateQueries({ queryKey: ['aquariums'] });
        },
      }
    );
  };

  const saveAquariumAsync = async (data: AquariumData) => {
    const tags = [
      ['d', 'main'],
      ['title', data.name],
      ['alt', `${data.name} - A virtual aquarium on Nostr`],
    ];

    if (data.description) {
      tags.push(['description', data.description]);
    }

    tags.push(['t', 'aquarium']);
    tags.push(['t', 'game']);

    const content = JSON.stringify({
      fish: data.fish,
      decorations: data.decorations,
      background: data.background,
    });

    return mutateAsync({
      kind: AQUARIUM_KIND,
      content,
      tags,
    });
  };

  return {
    saveAquarium,
    saveAquariumAsync,
    isSaving: isPending,
    isSuccess,
    isError,
    error,
  };
}
