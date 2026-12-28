import Dependencies from './Dependencies';
import Engine from '@civ-clone/core-engine/Engine';
import Player from '@civ-clone/core-player/Player';
/**
 * `computer` asks for an audience with `person` (a ceasefire's end, a demand to withdraw, a call for help): marked in
 *  the treaty flags, so a save keeps it until the audience opens (`AUDIENCE_DUE`, cleared by `begin`), and told to
 *  the hosts (`civ2-diplomacy:audience-due`). Without an engine, only marked. Nothing is asked of a player it doesn't
 *  deal with (`conductsDiplomacy`).
 */
export declare const askAudience: (
  dependencies: Dependencies,
  computer: Player,
  person: Player,
  engine: Pick<Engine, 'emit'> | null
) => void;
/** The audience `computer` asked for with `person` has opened. */
export declare const audienceHeld: (
  dependencies: Dependencies,
  computer: Player,
  person: Player
) => void;
/**
 * The players still in the game, and in contact with `person`, that have asked for an audience with it and not yet had
 *  it. One out of contact isn't offered: its mark is dropped if they meet again (civ-clone/web-renderer#1863).
 */
export declare const audiencesDue: (
  dependencies: Pick<Dependencies, 'interactionRegistry' | 'playerRegistry'>,
  person: Player
) => Player[];
export default audiencesDue;
