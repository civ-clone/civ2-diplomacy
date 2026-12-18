import BeforeCarriedOut from '@civ-clone/core-diplomacy/Rules/Proposal/BeforeCarriedOut';
import { Talks } from '../talks';
import Accepted from '@civ-clone/core-diplomacy/Rules/Proposal/Accepted';
import Advance from '@civ-clone/core-science/Advance';
import Declined from '@civ-clone/core-diplomacy/Rules/Proposal/Declined';
import Dependencies from '../Dependencies';
import Engine from '@civ-clone/core-engine/Engine';
import InteractionRule from '@civ-clone/core-diplomacy/Rules/Negotiation/Interaction';
import Player from '@civ-clone/core-player/Player';
import ProposalAvailable from '@civ-clone/base-diplomacy/Rules/ProposalAvailable';
import Resolved from '@civ-clone/core-diplomacy/Rules/Proposal/Resolved';
import Step from '@civ-clone/core-diplomacy/Rules/Negotiation/Step';
import Terminated from '@civ-clone/core-diplomacy/Rules/Negotiation/Terminated';
import Description from '@civ-clone/core-rule/Description';
declare global {
  interface ChoiceMetaDataMap {
    'diplomacy.exchange-knowledge': typeof Advance;
  }
}
/** As many of the person's choices as one meeting step offers: one `Step` rule each. */
export declare const PERSON_STEPS = 48;
/**
 * What the wonders do to the computer player's answers (civ-clone/web-renderer#1291): it accepts peace from the owner
 *  of the Great Wall or the United Nations (`peaceFlags`), shares maps without an alliance with the owner of Marco
 *  Polo's or Magellan's (`sharesMaps`), and hears more of the Eiffel Tower's owner's proposals (`patienceLimit`).
 */
export declare const computerStepDescription: Description;
/**
 * What the wonders do to the computer player's view of the person as talks open (`evaluate`, civ-clone/web-renderer#1291):
 *  the owner of the Great Wall or the United Nations faces no aggressive demands and is warmer in talks; a computer
 *  owner of Marco Polo's asks a quarter more tribute.
 */
export declare const beginDescription: Description;
/**
 * The talks' `Step` rules: the computer player's step (`<prefix>:negotiation/step/computer`), then each of the person's
 *  choices (`<prefix>:negotiation/step/person/<n>`, from 0).
 */
export declare const stepRules: (prefix: string, talks: Talks) => Step[];
/**
 * Which of the person's proposals the menu offers (`diplo_proposal_menu`, `diplomacy.cpp:2732`): an alliance at peace;
 *  peace when not at peace; asking an ally for help and cancelling an alliance when allied; tribute when not allied and
 *  the person is below the Republic; withdrawal at peace, not signed this turn; the favours (exchange, war on any other
 *  player, maps) and the gifts always.
 */
export declare const proposalAvailableRules: (
  prefix: string,
  dependencies: Dependencies,
  republican: (player: Player) => boolean
) => ProposalAvailable[];
/**
 * The talks' `Interaction` rules:
 *
 * - `<prefix>:negotiation/interaction/begin`: a meeting between a computer player and a person opens (`begin`), before
 *   anything about it changes;
 * - `<prefix>:negotiation/interaction/contact`: talks make contact;
 * - `<prefix>:negotiation/interaction/audience`: they've met this turn. A computer player's own audience, as it opens
 *   and whether or not the person receives its emissary (`:4015-4018`), ends any ceasefire and owed tribute and resets
 *   its patience; at talks the person opens, once received, a person who started a war finds it out of patience, and
 *   one it has an incident with finds it patient (`:4019-4038`);
 * - `<prefix>:negotiation/interaction/spend-patience`: each of the person's proposals costs 1 (the menu's loop); tribute
 *   and an ally's help use it all up; withdrawal costs 1 more;
 * - `<prefix>:negotiation/interaction/denounced`: a betrayal held against the person is held against them once: their
 *   credit with the civilization betrayed goes up by 1 (`diplo_meet_denounce_notorious`, `:3644-3645`);
 * - `<prefix>:negotiation/interaction/nuclear-threat`: told what the computer player thinks of their nuclear weapons,
 *   the person has shown it them (`NUCLEAR_THREAT`, `:515`).
 */
export declare const interactionRules: (
  prefix: string,
  dependencies: Dependencies,
  talks: Talks
) => InteractionRule[];
/**
 * `<prefix>:deal/before-carried-out/note-ceasefire`: a peace signed during a ceasefire still carries it, so it is noted
 *  before the peace is made and the ceasefire ends.
 */
export declare const beforeCarriedOutRules: (
  prefix: string,
  dependencies: Dependencies
) => BeforeCarriedOut[];
/**
 * What the talks' answers do (`Resolved`) beyond the deal an answer carries: what nobody agreed to, the meeting itself,
 *  and patience. The attitude each costs is in `attitudeRules`.
 */
export declare const resolvedRules: (
  prefix: string,
  dependencies: Dependencies,
  engine: Engine,
  random: () => number
) => Resolved[];
/**
 * What the talks cost in attitude (`Accepted` and `Declined`, filtered by the proposal's class: they're heard for the
 *  request for an audience too). Each is the computer player's attitude toward the person, and moves its attitude in
 *  the talks with it.
 */
export declare const attitudeRules: (
  prefix: string,
  dependencies: Dependencies
) => (Accepted | Declined)[];
/**
 * What the computer player's dialogues do once the person has heard them (`Resolved` on `Acknowledge`): war, an
 *  alliance ended, a treaty forced by the person's Senate, a violator's war.
 */
export declare const dialogueRules: (
  prefix: string,
  dependencies: Dependencies,
  engine: Engine,
  random: () => number
) => Resolved[];
/**
 * The end of talks between a computer player and a person (`Terminated`, `diplomacy.cpp:4082-4120`): incidents are
 *  answered; a computer player that meant war keeps its hostile intent, one that didn't loses it; patience: 1 more
 *  unless the person left, up to the limit (and 1 more) after a concession or with a city held; a ceasefire the
 *  meeting ended without a treaty in its place is told (`str_ceaseexpire`, `:4053-4058`), as its own audience ends one
 *  even when it has nothing to say (civ-clone/web-renderer#1940); on Chieftain the person is given an embassy if they
 *  aren't at war and it knows Writing.
 */
export declare const terminatedRules: (
  prefix: string,
  dependencies: Dependencies,
  talks: Talks,
  engine?: Pick<Engine, 'emit'> | null
) => Terminated[];
