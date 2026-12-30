import { unitCount } from '@civ-clone/base-diplomacy/lib/standing';
import { BoldnessScale } from '@civ-clone/base-leader-personality/Scales';
import Dependencies from './Dependencies';
import Detonates from '@civ-clone/base-unit-trait-detonates/Detonates';
import Player from '@civ-clone/core-player/Player';
import Readers from '@civ-clone/base-diplomacy/lib/Readers';
import Unit from '@civ-clone/core-unit/Unit';
import { roundedPlayerPlace } from '@civ-clone/base-leader-personality/lib/playerPlace';
import senateIntervenes from '@civ-clone/base-government-senate/lib/senate';
import isHuman from '@civ-clone/civ2-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ2-difficulty/level';

/** Units that `Detonates`: Civilization II's nuclear missiles. */
export const nukes = (dependencies: Dependencies, player: Player): number =>
  unitCount(dependencies, player, (unit: Unit) => unit.hasTrait(Detonates));

/**
 * The leader's attack attitude from @LEADERS, as civ2-civilization gives it: 1 Aggressive, −1 Friendly (rational), 0
 *  otherwise. Read as how bold the leader is, which goes by its aggression until a player is given a place of its own
 *  there (civ-clone/web-renderer#2361).
 */
export const mood = (dependencies: Dependencies, player: Player): number =>
  roundedPlayerPlace(dependencies.traitRegistry, player, BoldnessScale);

/**
 * What `base-diplomacy` reads about Civilization II's content: the human, nuclear units, the leader's attack attitude,
 *  the difficulty level, and the Senate: whether `player`'s Senate stops it breaking a treaty with `other`, through the
 *  game's `SenateIntervenes` rules (civ2-diplomacy's own answers with Civilization II's roll, `lib/senate`).
 */
export const readers = (dependencies: Dependencies): Readers => ({
  isHuman: (player: Player): boolean =>
    isHuman(player, dependencies.clientRegistry),
  nuclear: (player: Player): number => nukes(dependencies, player),
  mood: (player: Player): number => mood(dependencies, player),
  hasSenate: (player: Player, other: Player): boolean =>
    senateIntervenes(
      player,
      other,
      { reason: 'break-treaty' },
      dependencies.ruleRegistry
    ),
  level: (): number => levelOf(dependencies.gameDifficultyRegistry),
});

export default readers;
