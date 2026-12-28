import ConductsDiplomacy from '../Rules/ConductsDiplomacy';
import Player from '@civ-clone/core-player/Player';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';

/** Whether `player` and `other` deal with each other by this package's rules: unless a `ConductsDiplomacy` rule says not. */
export const conductsDiplomacy = (
  { ruleRegistry }: { ruleRegistry: RuleRegistry },
  player: Player,
  other: Player
): boolean =>
  ruleRegistry
    .process(ConductsDiplomacy, player, other)
    .every((conducts: boolean): boolean => conducts);

export default conductsDiplomacy;
