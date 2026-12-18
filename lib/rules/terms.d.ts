import Dependencies from '../Dependencies';
import { Engine } from '@civ-clone/core-engine/Engine';
import Game from '@civ-clone/core-game/Game';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * What Civilization II's talks put in a deal, and how each is given, where its own package doesn't say:
 *
 * - a treaty, as the original signs it (`lib/effects`);
 * - war on a third player: a person goes to war because they were asked to, and a computer player fights for hire;
 * - a unit goes to the nearest of its new player's cities, and may teach them something;
 * - units withdraw: a computer player's from near the person's cities, a person's that the computer player counted.
 */
export declare const termRules: (
  prefix: string,
  dependencies: Dependencies,
  engine: Engine,
  random: () => number
) => Rule<any, any>[];
/** The rest of the terms, in `game`: their own packages' rules, for a game that hasn't got them. */
export declare const registerTerms: (game: Game) => void;
export default termRules;
