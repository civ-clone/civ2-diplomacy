import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
export declare class Denunciation extends Dialogue {
  private _about;
  constructor(
    by: Player,
    key: string,
    about: Player,
    negotiation: Negotiation,
    ruleRegistry?: RuleRegistry
  );
  /** The civilization the person betrayed. */
  about(): Player;
}
export default Denunciation;
