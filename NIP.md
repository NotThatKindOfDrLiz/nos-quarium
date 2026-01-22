# Nostr Aquarium Protocol

This document defines the custom Nostr event kinds used by the Nostr Aquarium application.

## Kind 32729: Virtual Aquarium

An addressable event (kind 32729) represents a user's virtual aquarium. Each user can maintain one aquarium identified by the `d` tag value "main".

### Event Structure

```json
{
  "kind": 32729,
  "content": "<JSON aquarium data>",
  "tags": [
    ["d", "main"],
    ["title", "<aquarium name>"],
    ["description", "<optional description>"],
    ["alt", "<human-readable description>"],
    ["t", "aquarium"],
    ["t", "game"]
  ]
}
```

### Tags

- **d** (required): Identifier tag with value "main". Allows users to have one primary aquarium.
- **title** (required): The name of the aquarium.
- **description** (optional): A longer description of the aquarium.
- **alt** (required): Human-readable description as per NIP-31.
- **t** (required): Categorization tags "aquarium" and "game" for discoverability.

### Content Structure

The `content` field contains a JSON object with the following structure:

```typescript
{
  "fish": [
    {
      "id": "string",
      "species": "tropical" | "goldfish" | "angelfish" | "clownfish" | "beta" | "guppy" | "neon" | "koi" | "crab" | "lobster" | "starfish",
      "color": "string", // HSL color value
      "size": number,
      "x": number,
      "y": number,
      "velocityX": number,
      "velocityY": number,
      "direction": "left" | "right",
      "accessory": "none" | "crown" | "bow" | "sunglasses" | "hat" | "bowtie" // optional
    }
  ],
  "decorations": [
    {
      "id": "string",
      "type": "castle" | "treasure" | "plant1" | "plant2" | "coral" | "rock" | "shell" | "statue",
      "x": number,
      "y": number,
      "scale": number
    }
  ],
  "background": "ocean" | "reef" | "freshwater" | "tropical" | "deep" | "sunset"
}
```

### Example Event

```json
{
  "kind": 32729,
  "pubkey": "...",
  "created_at": 1234567890,
  "content": "{\"fish\":[{\"id\":\"abc123\",\"species\":\"clownfish\",\"color\":\"hsl(30, 90%, 60%)\",\"size\":1,\"x\":400,\"y\":300,\"velocityX\":1.5,\"velocityY\":0.8,\"direction\":\"right\"}],\"decorations\":[{\"id\":\"def456\",\"type\":\"castle\",\"x\":200,\"y\":500,\"scale\":1.2}],\"background\":\"ocean\"}",
  "tags": [
    ["d", "main"],
    ["title", "My Amazing Aquarium"],
    ["description", "A peaceful underwater scene with clownfish"],
    ["alt", "My Amazing Aquarium - A virtual aquarium on Nostr"],
    ["t", "aquarium"],
    ["t", "game"]
  ],
  "id": "...",
  "sig": "..."
}
```

## Querying Aquariums

### Get a specific user's aquarium

```typescript
const events = await nostr.query([{
  kinds: [32729],
  authors: [userPubkey],
  "#d": ["main"],
  limit: 1
}], { signal });
```

### Get public aquariums

```typescript
const events = await nostr.query([{
  kinds: [32729],
  limit: 50
}], { signal });
```

### Discover aquariums by tag

```typescript
const events = await nostr.query([{
  kinds: [32729],
  "#t": ["aquarium"],
  limit: 50
}], { signal });
```

## Implementation Notes

- Each user should have only one primary aquarium (d: "main")
- Fish positions and velocities are stored but recalculated on load for smooth animation
- The canvas coordinate system assumes 800x600 dimensions
- All position and velocity values are in pixels/frame
- Colors use HSL format for consistent color representation
- The application handles all animation client-side; only the configuration is stored

### Species Behavior

Different species have unique behaviors in the aquarium:

**Swimming Fish**: Tropical, goldfish, angelfish, clownfish, beta, guppy, neon tetra, and koi swim freely throughout the aquarium with random directional changes and vertical movement.

**Bottom-Dwelling Creatures**: Crabs and lobsters stay on the aquarium floor and move horizontally. They have realistic side-to-side walking animations and occasionally change direction.

**Stationary Creatures**: Starfish remain mostly stationary on the bottom, with very minimal movement to simulate natural behavior.

## Future Extensions

Potential future extensions to this protocol could include:

- Additional d-tag values for multiple aquariums per user (e.g., "aquarium-1", "aquarium-2")
- Fish accessories and customization options
- Aquarium themes and special effects
- Social interactions (visiting, commenting, reactions)
- Achievement and progression systems
