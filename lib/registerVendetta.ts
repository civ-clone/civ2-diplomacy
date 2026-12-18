import Dependencies from './Dependencies';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Player from '@civ-clone/core-player/Player';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import { hasVendetta } from '@civ-clone/library-diplomacy/lib/holds';

/** `holder` has a vendetta against `against` from now on, if it hasn't one already. */
export const registerVendetta = (
  dependencies: Dependencies,
  holder: Player,
  against: Player
): void => {
  if (!hasVendetta(holder, against, dependencies.interactionRegistry)) {
    dependencies.interactionRegistry.register(
      new Vendetta(holder, against, new Never(), dependencies.ruleRegistry)
    );
  }
};

export default registerVendetta;
