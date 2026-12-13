import { TurnStartRules } from './turnStart';
import Dependencies from '../Dependencies';
import Moved from '@civ-clone/core-unit/Rules/Moved';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import UnitCreated from '@civ-clone/core-unit/Rules/Created';
import InteractionCreated from '@civ-clone/core-diplomacy/Rules/Interaction/Created';
/**
 * Units meeting (`Moved`):
 *
 * - `<prefix>:unit/moved/computers-meet`: two computer players meet when one's land unit ends a move on land next to
 *   the other's (`diplo_civs_meet`, called as land units meet): `civsMeet`, which makes their contact. Once for each
 *   pair each turn (`COMPUTERS_MET`, a turn bit, so a reload keeps it): the original may decide again at each meeting,
 *   with no more to go on.
 * - `<prefix>:unit/moved/contact`: a person's unit meeting anyone makes contact, as base-diplomacy's rule does
 *   (`contactOnMove`).
 * - `<prefix>:unit/moved/contact-person`: a computer player's unit meeting a person's makes contact, looked up in the
 *   registry each time, so contact lost is made again.
 * - `<prefix>:unit/moved/contact-added`: whoever an add-on's `MakesContact` rules name for where a unit stands makes
 *   first contact with its player, as if their units had met; two computer players meet through `civsMeet`, wherever
 *   the unit is, as the add-on says. Once in contact, players meet only as the original has them meet. None of the
 *   original's rules name anyone.
 *
 * And as Civ1's are, so an add-on's first contact is made whether or not the unit moves (civ-clone/plugin-culture#18): a
 *  border that grows beside a fortified unit makes contact at its player's next turn, not when it next moves. These
 *  two make contact only between players who have never been in contact (`EVER_MET`), as Civ1's do: a pair whose
 *  contact has lapsed meets again only as the original has players meet, as their units move.
 *
 * - `<prefix>:unit/created/contact-added`: as a unit is made.
 * - `<prefix>:player/turn-start/contact-added`: at the start of each player's turn, for each of their units, while
 *   there is anyone left for them to meet, as Civ1's does.
 * - `<prefix>:interaction/created/ever-met`: two players who make contact, however they do, have met (`EVER_MET`).
 *
 * Computer players make contact only through `civsMeet`.
 */
export declare const movedRules: (
  prefix: string,
  dependencies: Dependencies,
  rules: TurnStartRules
) => (Moved | UnitCreated | TurnStart | InteractionCreated)[];
export default movedRules;
