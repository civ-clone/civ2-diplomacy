import Dependencies from '../../lib/Dependencies';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Player from '@civ-clone/core-player/Player';
import { registerTerms } from '../../lib/rules/terms';

// The terms a deal may have, as a game registers them, reading the stand-ins of a hand-built position.
export const termsIn = (dependencies: Dependencies): void => {
  // Nobody has discovered anything, in a position with no maps.
  const mapOf = (player: Player) =>
    dependencies.playerWorldRegistry?.getByPlayer(player) ?? {
      includes: () => false,
      register: (): void => {},
      tiles: () => [],
    };

  registerTerms({
    classes: { register: (): void => {} },
    interactions: dependencies.interactionRegistry,
    playerResearch: {
      getBy: (key: string, player: Player) => [
        dependencies.playerResearchRegistry.getByPlayer(player),
      ],
      getByPlayer: (player: Player) =>
        dependencies.playerResearchRegistry.getByPlayer(player),
    },
    playerTreasuries: {
      getByPlayer: (player: Player) => [
        {
          ...dependencies.playerTreasuryRegistry.getByPlayerAndType(
            player,
            Gold
          ),
          yield: () => Gold,
        },
      ],
      getByPlayerAndType: (player: Player) =>
        dependencies.playerTreasuryRegistry.getByPlayerAndType(player, Gold),
    },
    playerWorlds: {
      getBy: (key: string, player: Player) => [mapOf(player)],
      getByPlayer: mapOf,
    },
    rules: dependencies.ruleRegistry,
    units: dependencies.unitRegistry,
  } as unknown as Game);
};

export default termsIn;
