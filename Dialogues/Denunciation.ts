import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';

// After a treaty, a computer player holds against the person their betrayal of another civilization
//  (`diplo_meet_denounce_notorious`, civ-clone/web-renderer#1944): the line it says, and the civilization betrayed.
export class Denunciation extends Dialogue {
  private _about: Player;

  constructor(
    by: Player,
    key: string,
    about: Player,
    negotiation: Negotiation,
    ruleRegistry: RuleRegistry = ruleRegistryInstance
  ) {
    super(by, key, negotiation, ruleRegistry);

    this._about = about;

    this.addKey('about');
  }

  /** The civilization the person betrayed. */
  about(): Player {
    return this._about;
  }
}

export default Denunciation;
