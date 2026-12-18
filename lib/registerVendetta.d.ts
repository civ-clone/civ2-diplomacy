import Dependencies from './Dependencies';
import Player from '@civ-clone/core-player/Player';
/** `holder` has a vendetta against `against` from now on, if it hasn't one already. */
export declare const registerVendetta: (
  dependencies: Dependencies,
  holder: Player,
  against: Player
) => void;
export default registerVendetta;
