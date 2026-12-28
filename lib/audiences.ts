import { AUDIENCE_DUE, clearFlag, hasFlag, setFlag } from './flags';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import Dependencies from './Dependencies';
import Engine from '@civ-clone/core-engine/Engine';
import Player from '@civ-clone/core-player/Player';
import conductsDiplomacy from './conductsDiplomacy';

/**
 * `computer` asks for an audience with `person` (a ceasefire's end, a demand to withdraw, a call for help): marked in
 *  the treaty flags, so a save keeps it until the audience opens (`AUDIENCE_DUE`, cleared by `begin`), and told to
 *  the hosts (`civ2-diplomacy:audience-due`). Without an engine, only marked. Nothing is asked of a player it doesn't
 *  deal with (`conductsDiplomacy`).
 */
export const askAudience = (
  dependencies: Dependencies,
  computer: Player,
  person: Player,
  engine: Pick<Engine, 'emit'> | null
): void => {
  if (!conductsDiplomacy(dependencies, computer, person)) {
    return;
  }

  setFlag(dependencies, computer, person, AUDIENCE_DUE);
  engine?.emit('civ2-diplomacy:audience-due', computer, person);
};

/** The audience `computer` asked for with `person` has opened. */
export const audienceHeld = (
  dependencies: Dependencies,
  computer: Player,
  person: Player
): void => clearFlag(dependencies, computer, person, AUDIENCE_DUE);

/**
 * The players still in the game, and in contact with `person`, that have asked for an audience with it and not yet had
 *  it. One out of contact isn't offered: its mark is dropped if they meet again (civ-clone/web-renderer#1863).
 */
export const audiencesDue = (
  dependencies: Pick<Dependencies, 'interactionRegistry' | 'playerRegistry'>,
  person: Player
): Player[] =>
  dependencies.playerRegistry
    .entries()
    .filter(
      (computer: Player) =>
        computer !== person &&
        hasFlag(dependencies, computer, person, AUDIENCE_DUE) &&
        dependencies.interactionRegistry
          .getByPlayers(computer, person)
          .some((interaction) => interaction instanceof Contact)
    );

export default audiencesDue;
