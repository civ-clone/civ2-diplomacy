import { TurnStartRules, civsMeet } from './turnStart';
import Criterion from '@civ-clone/core-rule/Criterion';
import High from '@civ-clone/core-rule/Priorities/High';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Dependencies from '../Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import MakesContact from '@civ-clone/library-diplomacy/Rules/Unit/MakesContact';
import Moved from '@civ-clone/core-unit/Rules/Moved';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import UnitCreated from '@civ-clone/core-unit/Rules/Created';
import { COMPUTERS_MET, EVER_MET, hasFlag, setBoth } from '../flags';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import Interaction from '@civ-clone/core-diplomacy/Interaction';
import InteractionCreated from '@civ-clone/core-diplomacy/Rules/Interaction/Created';
import { human, inContact } from '../standing';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import contactOnMove from '@civ-clone/base-diplomacy/lib/contact';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';

const barbarian = (player: Player): boolean => {
  try {
    return isBarbarian(player);
  } catch (e) {
    return false;
  }
};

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
export const movedRules = (
  prefix: string,
  dependencies: Dependencies,
  rules: TurnStartRules
): (Moved | UnitCreated | TurnStart | InteractionCreated)[] => {
  const computer = (player: Player): boolean =>
      !human(dependencies, player) && !barbarian(player),
    person = (player: Player): boolean =>
      human(dependencies, player) && !barbarian(player),
    neighbours = (unit: Unit): Unit[] =>
      unit
        .tile()
        .getNeighbours()
        .flatMap((tile: Tile) => dependencies.unitRegistry.getByTile(tile)),
    // The players an add-on has `unit` make contact with where it stands (`MakesContact`), beyond those whose units
    //  are beside it: none of the original's rules name any. Not its own player, nor the barbarians.
    added = (unit: Unit): Player[] =>
      Array.from(
        new Set<Player>(
          dependencies.ruleRegistry.process(MakesContact, unit).flat()
        )
      ).filter(
        (other: Player): boolean => other !== unit.player() && !barbarian(other)
      ),
    // First contact an add-on has `unit` make where it stands: two computer players meet as the original has them meet
    //  (`civsMeet`), on land or at sea, as the add-on says; anyone else makes contact. Players already in contact go on
    //  meeting only as the original's rules have them meet, when their units meet.
    // Whether `player` and `other` have ever been in contact (`EVER_MET`); a pair in contact now has, in a save made
    //  before the mark was kept too.
    everMet = (player: Player, other: Player): boolean =>
      hasFlag(dependencies, player, other, EVER_MET) ||
      inContact(dependencies, player, other),
    // `firstEver`: only players who have never been in contact, as a unit is made and at a turn's start.
    contactAdded = (unit: Unit, firstEver: boolean = false): void => {
      const player = unit.player();

      // The barbarians make contact with no one.
      if (barbarian(player)) {
        return;
      }

      added(unit).forEach((other: Player) => {
        // First contact only: players in contact go on meeting as the original has them meet, when units meet.
        if (
          inContact(dependencies, player, other) ||
          (firstEver && everMet(player, other))
        ) {
          return;
        }

        // Two computer players meet as the original has them meet, deciding as they do, wherever the unit is.
        if (computer(player) && computer(other)) {
          if (
            hasFlag(dependencies, player, other, COMPUTERS_MET) ||
            hasFlag(dependencies, other, player, COMPUTERS_MET)
          ) {
            return;
          }

          setBoth(dependencies, player, other, COMPUTERS_MET);
          civsMeet(dependencies, player, other, rules);

          return;
        }

        makeContact(
          dependencies.interactionRegistry,
          player,
          other,
          dependencies.ruleRegistry,
          dependencies.turn
        );
      });
    },
    {
      canMakeContact,
      besideAnother,
      makeContact: meetAll,
    } = contactOnMove(
      dependencies.interactionRegistry,
      dependencies.unitRegistry
    );

  return [
    new Moved(
      `${prefix}:unit/moved/computers-meet`,
      // Before the contact rules, so first contact gets its decision here.
      new High(),
      // Land units, on land (`ai.cpp`'s land moves call `diplo_civs_meet`).
      new Criterion(
        (unit: Unit): boolean =>
          computer(unit.player()) && !unit.tile().isWater()
      ),
      new Effect((unit: Unit): void => {
        const player = unit.player(),
          others = new Set<Player>();

        neighbours(unit).forEach((neighbour: Unit) => {
          const other = neighbour.player();

          if (
            other !== player &&
            computer(other) &&
            !neighbour.tile().isWater()
          ) {
            others.add(other);
          }
        });

        others.forEach((other: Player) => {
          if (
            hasFlag(dependencies, player, other, COMPUTERS_MET) ||
            hasFlag(dependencies, other, player, COMPUTERS_MET)
          ) {
            return;
          }

          setBoth(dependencies, player, other, COMPUTERS_MET);
          civsMeet(dependencies, player, other, rules);
        });
      })
    ),
    new Moved(
      `${prefix}:unit/moved/contact`,
      new Criterion((unit: Unit): boolean => person(unit.player())),
      new Criterion(canMakeContact),
      new Criterion(besideAnother),
      new Effect(meetAll)
    ),
    new Moved(
      `${prefix}:unit/moved/contact-person`,
      new Criterion((unit: Unit): boolean => computer(unit.player())),
      new Effect((unit: Unit): void =>
        neighbours(unit)
          .filter((neighbour: Unit) => person(neighbour.player()))
          .forEach((neighbour: Unit) => {
            if (inContact(dependencies, unit.player(), neighbour.player())) {
              return;
            }

            makeContact(
              dependencies.interactionRegistry,
              unit.player(),
              neighbour.player(),
              dependencies.ruleRegistry,
              dependencies.turn
            );
          })
      )
    ),
    new Moved(
      `${prefix}:unit/moved/contact-added`,
      // First contact an add-on has a unit make where it stands (`contactAdded`), on a move.
      new Criterion((unit: Unit): boolean => !barbarian(unit.player())),
      new Effect((unit: Unit): void => contactAdded(unit))
    ),
    new UnitCreated(
      `${prefix}:unit/created/contact-added`,
      // Late, as Civ1's is, so the unit is registered and set up before anyone reads it.
      new Low(),
      new Criterion((unit: Unit): boolean => !barbarian(unit.player())),
      new Effect((unit: Unit): void => contactAdded(unit, true))
    ),
    new TurnStart(
      `${prefix}:player/turn-start/contact-added`,
      new Criterion((player: Player): boolean => !barbarian(player)),
      // Nothing is asked once the player has met every other player with a unit or a city, as Civ1's.
      new Criterion((player: Player): boolean =>
        dependencies.playerRegistry
          .entries()
          .some(
            (other: Player): boolean =>
              other !== player &&
              !barbarian(other) &&
              !everMet(player, other) &&
              (dependencies.unitRegistry.getByPlayer(other).length > 0 ||
                dependencies.cityRegistry.getByPlayer(other).length > 0)
          )
      ),
      new Effect((player: Player): void =>
        dependencies.unitRegistry
          .getByPlayer(player)
          .forEach((unit: Unit): void => contactAdded(unit, true))
      )
    ),
    new InteractionCreated(
      `${prefix}:interaction/created/ever-met`,
      new Criterion(
        (interaction: Interaction): boolean => interaction instanceof Contact
      ),
      new Effect((interaction: Interaction): void => {
        const [player, other] = interaction.players();

        if (player === undefined || other === undefined || player === other) {
          return;
        }

        setBoth(dependencies, player, other, EVER_MET);
      })
    ),
  ];
};

export default movedRules;
