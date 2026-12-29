"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.movedRules = void 0;
const turnStart_1 = require("./turnStart");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const High_1 = require("@civ-clone/core-rule/Priorities/High");
const Low_1 = require("@civ-clone/core-rule/Priorities/Low");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const MakesContact_1 = require("@civ-clone/library-diplomacy/Rules/Unit/MakesContact");
const Meets_1 = require("@civ-clone/library-diplomacy/Rules/Unit/Meets");
const Moved_1 = require("@civ-clone/core-unit/Rules/Moved");
const TurnStart_1 = require("@civ-clone/core-player/Rules/TurnStart");
const Created_1 = require("@civ-clone/core-unit/Rules/Created");
const flags_1 = require("../flags");
const Contact_1 = require("@civ-clone/base-diplomacy-interaction-contact/Contact");
const Created_2 = require("@civ-clone/core-diplomacy/Rules/Interaction/Created");
const standing_1 = require("../standing");
const makeContact_1 = require("@civ-clone/base-diplomacy-interaction-contact/makeContact");
const contact_1 = require("@civ-clone/base-diplomacy/lib/contact");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const barbarian = (player) => {
    try {
        return (0, isBarbarian_1.default)(player);
    }
    catch (e) {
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
 * - `<prefix>:unit/moved/contact-empty-city` and `<prefix>:unit/created/contact-empty-city`: any unit on land beside a
 *   city with no units in it, whose owner its player isn't in contact with, meets the owner, as if a unit were there
 *   (`unit_reveal_surroundings_adjacent`, `src/auto/unit.cpp`). Contact that has lapsed is made again, as the original
 *   tests the bit a lapse clears. `<prefix>:unit/meets/empty-city` (`Meets`) has the two talk the turn they do.
 * - `<prefix>:unit/moved/contact-added`: whoever an add-on's `MakesContact` rules name for where a unit stands, and
 *   has never been in contact with its player (`EVER_MET`), makes first contact with it, as if their units had met;
 *   two computer players meet through `civsMeet`, wherever the unit is, as the add-on says. None of the original's
 *   rules name anyone.
 *
 * An add-on's contact is first contact only, once for each pair, as Civ1's is: players who have been in contact meet
 *  again, after their contact lapses, only as the original has them meet, as their units meet. And as Civ1's is, it is
 *  asked whether or not the unit moves (civ-clone/plugin-culture#18): a border that grows beside a fortified unit makes
 *  contact at its player's next turn, not when it next moves.
 *
 * - `<prefix>:unit/created/contact-added`: as a unit is made.
 * - `<prefix>:player/turn-start/contact-added`: at the start of each player's turn, for each of their units, while
 *   there is anyone left for them to meet, as Civ1's does.
 * - `<prefix>:interaction/created/ever-met`: two players who make contact, however they do, have met (`EVER_MET`), as
 *   have two who lose it (`loseContact`), which a pair in contact in a save from before the mark was kept may.
 *
 * Computer players make contact only through `civsMeet`.
 */
const movedRules = (prefix, dependencies, rules) => {
    const computer = (player) => !(0, standing_1.human)(dependencies, player) && !barbarian(player), person = (player) => (0, standing_1.human)(dependencies, player) && !barbarian(player), neighbours = (unit) => unit
        .tile()
        .getNeighbours()
        .flatMap((tile) => dependencies.unitRegistry.getByTile(tile)), 
    // The players an add-on has `unit` make contact with where it stands (`MakesContact`), beyond those whose units
    //  are beside it: none of the original's rules name any. Not its own player, nor the barbarians.
    added = (unit) => Array.from(new Set(dependencies.ruleRegistry.process(MakesContact_1.default, unit).flat())).filter((other) => other !== unit.player() && !barbarian(other)), 
    // Whether `player` and `other` have ever been in contact (`EVER_MET`); a pair in contact now has, in a save made
    //  before the mark was kept too.
    everMet = (player, other) => (0, flags_1.hasFlag)(dependencies, player, other, flags_1.EVER_MET) ||
        (0, standing_1.inContact)(dependencies, player, other), 
    // Two players meet for where a unit of one is: two computer players as the original has them meet, deciding as they
    //  do, once a turn; anyone else makes contact.
    meet = (player, other) => {
        if (computer(player) && computer(other)) {
            if ((0, flags_1.hasFlag)(dependencies, player, other, flags_1.COMPUTERS_MET) ||
                (0, flags_1.hasFlag)(dependencies, other, player, flags_1.COMPUTERS_MET)) {
                return;
            }
            (0, flags_1.setBoth)(dependencies, player, other, flags_1.COMPUTERS_MET);
            (0, turnStart_1.civsMeet)(dependencies, player, other, rules);
            return;
        }
        (0, makeContact_1.default)(dependencies.interactionRegistry, player, other, dependencies.ruleRegistry, dependencies.turn);
    }, 
    // First contact an add-on has `unit` make where it stands, with players it has never been in contact with: two
    //  computer players meet as the original has them meet (`civsMeet`), on land or at sea, as the add-on says; anyone
    //  else makes contact. Players who have met go on meeting only as the original's rules have them meet, when their
    //  units meet.
    contactAdded = (unit) => {
        const player = unit.player();
        // The barbarians make contact with no one.
        if (barbarian(player)) {
            return;
        }
        added(unit).forEach((other) => {
            // First contact only.
            if (everMet(player, other)) {
                return;
            }
            meet(player, other);
        });
    }, 
    // The owners of the cities with no units in them beside `unit`, which is on land.
    emptyCityOwners = (unit) => unit.tile().isWater() || barbarian(unit.player())
        ? []
        : Array.from(new Set(unit
            .tile()
            .getNeighbours()
            .flatMap((tile) => {
            const city = dependencies.cityRegistry.getByTile(tile);
            return city !== null &&
                dependencies.unitRegistry.getByTile(tile).length === 0
                ? [city.player()]
                : [];
        }))).filter((owner) => owner !== unit.player() && !barbarian(owner)), contactEmptyCity = (unit) => emptyCityOwners(unit)
        .filter((owner) => !(0, standing_1.inContact)(dependencies, unit.player(), owner))
        .forEach((owner) => meet(unit.player(), owner)), { canMakeContact, besideAnother, makeContact: meetAll, } = (0, contact_1.default)(dependencies.interactionRegistry, dependencies.unitRegistry);
    return [
        new Moved_1.default(`${prefix}:unit/moved/computers-meet`, 
        // Before the contact rules, so first contact gets its decision here.
        new High_1.default(), 
        // Land units, on land (`ai.cpp`'s land moves call `diplo_civs_meet`).
        new Criterion_1.default((unit) => computer(unit.player()) && !unit.tile().isWater()), new Effect_1.default((unit) => {
            const player = unit.player(), others = new Set();
            neighbours(unit).forEach((neighbour) => {
                const other = neighbour.player();
                if (other !== player &&
                    computer(other) &&
                    !neighbour.tile().isWater()) {
                    others.add(other);
                }
            });
            others.forEach((other) => {
                if ((0, flags_1.hasFlag)(dependencies, player, other, flags_1.COMPUTERS_MET) ||
                    (0, flags_1.hasFlag)(dependencies, other, player, flags_1.COMPUTERS_MET)) {
                    return;
                }
                (0, flags_1.setBoth)(dependencies, player, other, flags_1.COMPUTERS_MET);
                (0, turnStart_1.civsMeet)(dependencies, player, other, rules);
            });
        })),
        new Moved_1.default(`${prefix}:unit/moved/contact`, new Criterion_1.default((unit) => person(unit.player())), new Criterion_1.default(canMakeContact), new Criterion_1.default(besideAnother), new Effect_1.default(meetAll)),
        new Moved_1.default(`${prefix}:unit/moved/contact-person`, new Criterion_1.default((unit) => computer(unit.player())), new Effect_1.default((unit) => neighbours(unit)
            .filter((neighbour) => person(neighbour.player()))
            .forEach((neighbour) => {
            if ((0, standing_1.inContact)(dependencies, unit.player(), neighbour.player())) {
                return;
            }
            (0, makeContact_1.default)(dependencies.interactionRegistry, unit.player(), neighbour.player(), dependencies.ruleRegistry, dependencies.turn);
        }))),
        new Moved_1.default(`${prefix}:unit/moved/contact-empty-city`, new Effect_1.default((unit) => contactEmptyCity(unit))),
        new Created_1.default(`${prefix}:unit/created/contact-empty-city`, 
        // Late, so the unit is registered and set up before anyone reads it.
        new Low_1.default(), new Effect_1.default((unit) => contactEmptyCity(unit))),
        new Meets_1.default(`${prefix}:unit/meets/empty-city`, new Effect_1.default((unit) => emptyCityOwners(unit).filter((owner) => dependencies.interactionRegistry
            .getByPlayers(unit.player(), owner)
            .some((interaction) => interaction instanceof Contact_1.default &&
            interaction.when() === dependencies.turn.value())))),
        new Moved_1.default(`${prefix}:unit/moved/contact-added`, 
        // First contact an add-on has a unit make where it stands (`contactAdded`), on a move.
        new Criterion_1.default((unit) => !barbarian(unit.player())), new Effect_1.default((unit) => contactAdded(unit))),
        new Created_1.default(`${prefix}:unit/created/contact-added`, 
        // Late, as Civ1's is, so the unit is registered and set up before anyone reads it.
        new Low_1.default(), new Criterion_1.default((unit) => !barbarian(unit.player())), new Effect_1.default((unit) => contactAdded(unit))),
        new TurnStart_1.default(`${prefix}:player/turn-start/contact-added`, new Criterion_1.default((player) => !barbarian(player)), 
        // Nothing is asked once the player has met every other player with a unit or a city, as Civ1's.
        new Criterion_1.default((player) => dependencies.playerRegistry
            .entries()
            .some((other) => other !== player &&
            !barbarian(other) &&
            !everMet(player, other) &&
            (dependencies.unitRegistry.getByPlayer(other).length > 0 ||
                dependencies.cityRegistry.getByPlayer(other).length > 0))), new Effect_1.default((player) => dependencies.unitRegistry
            .getByPlayer(player)
            .forEach((unit) => contactAdded(unit)))),
        new Created_2.default(`${prefix}:interaction/created/ever-met`, new Criterion_1.default((interaction) => interaction instanceof Contact_1.default), new Effect_1.default((interaction) => {
            const [player, other] = interaction.players();
            if (player === undefined || other === undefined || player === other) {
                return;
            }
            (0, flags_1.setBoth)(dependencies, player, other, flags_1.EVER_MET);
        })),
    ];
};
exports.movedRules = movedRules;
exports.default = exports.movedRules;
//# sourceMappingURL=civsMeet.js.map