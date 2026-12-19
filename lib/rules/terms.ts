import {
  AGGRESSOR,
  AGGRESSOR_LONG,
  MERCENARY,
  RECENT_CONTACT,
  WITHDRAWAL_DEMANDED,
  clearFlag,
  setBoth,
  setFlag,
} from '../flags';
import { Term, TermType } from '@civ-clone/core-deal/Term';
import { allied, atPeace, atWar, human } from '../standing';
import { attitude, reputation } from '../relations';
import {
  declareWarFor,
  declareWarQuietly,
  endAlliance,
  formAlliance,
  sendHome,
  signCeasefire,
  signPeace,
  signPeaceBetweenPeople,
  withdrawUnits,
} from '../effects';
import { kindIs, termIs } from '@civ-clone/core-deal/criteria';
import Advance from '@civ-clone/core-science/Advance';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import Alliance from '@civ-clone/library-diplomacy/Declarations/Alliance';
import AllianceTerm from '@civ-clone/base-deal-term-alliance/AllianceTerm';
import CeasefireTerm from '@civ-clone/base-deal-term-ceasefire/CeasefireTerm';
import ChoiceMeta from '@civ-clone/core-client/ChoiceMeta';
import Criterion from '@civ-clone/core-rule/Criterion';
import DataObject from '@civ-clone/core-data-object/DataObject';
import Deal from '@civ-clone/core-deal/Deal';
import Dependencies from '../Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import { Engine } from '@civ-clone/core-engine/Engine';
import ExchangeKnowledge from '@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge';
import Game from '@civ-clone/core-game/Game';
import Gift from '@civ-clone/library-diplomacy/Proposals/Gift';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import Offer from '@civ-clone/base-diplomacy/Offer';
import OpenTerm from '@civ-clone/core-deal/OpenTerm';
import { Order } from '@civ-clone/core-deal/carryOut';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
import SellAdvance from '@civ-clone/library-diplomacy/Proposals/SellAdvance';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TermOrder from '@civ-clone/core-deal/Rules/TermOrder';
import TermPicked from '@civ-clone/core-deal/Rules/TermPicked';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import WarTerm from '@civ-clone/base-deal-term-war/WarTerm';
import WithdrawalTerm from '@civ-clone/base-deal-term-withdrawal/WithdrawalTerm';
import { register as registerAdvance } from '@civ-clone/base-deal-term-advance/registerRules';
import { register as registerAlliance } from '@civ-clone/base-deal-term-alliance/registerRules';
import { register as registerCeasefire } from '@civ-clone/base-deal-term-ceasefire/registerRules';
import { register as registerEndTreaty } from '@civ-clone/base-deal-term-end-treaty/registerRules';
import { register as registerGold } from '@civ-clone/base-deal-term-gold/registerRules';
import { register as registerMaps } from '@civ-clone/base-deal-term-maps/registerRules';
import { register as registerPeace } from '@civ-clone/base-deal-term-peace/registerRules';
import { register as registerUnit } from '@civ-clone/base-deal-term-unit/registerRules';
import { register as registerWar } from '@civ-clone/base-deal-term-war/registerRules';
import { register as registerWithdrawal } from '@civ-clone/base-deal-term-withdrawal/registerRules';
import registerVendetta from '../registerVendetta';
import { takeIntruders } from '../border';
import { unitTerms } from '../units';

type ProposalType = new (...args: any[]) => DataObject;

const kinds: [string, TermType][] = [
    ['advance', AdvanceTerm],
    ['alliance', AllianceTerm],
    ['ceasefire', CeasefireTerm],
    ['end-treaty', EndTreatyTerm],
    ['gold', GoldTerm],
    ['maps', MapsTerm],
    ['peace', PeaceTerm],
    ['unit', UnitTerm],
    ['war', WarTerm],
    ['withdrawal', WithdrawalTerm],
  ],
  // For a rule about a term: what its deal was put as.
  putAsA = (...types: ProposalType[]) =>
    new Criterion((term: Term, deal: Deal, putAs: DataObject | null): boolean =>
      types.some((type) => putAs instanceof type)
    );

/**
 * What Civilization II's talks put in a deal, and how each is given, where its own package doesn't say:
 *
 * - a treaty, as the original signs it (`lib/effects`);
 * - war on a third player: a person goes to war because they were asked to, and a computer player fights for hire;
 * - a unit goes to the nearest of its new player's cities, and may teach them something;
 * - units withdraw: a computer player's from near the person's cities, a person's that the computer player counted.
 */
export const termRules = (
  prefix: string,
  dependencies: Dependencies,
  engine: Engine,
  random: () => number
): Rule<any, any>[] => {
  const rule = (
      name: string,
      Kind: TermType,
      run: (term: any, putAs: DataObject | null) => void
    ): TermCarriedOut =>
      new TermCarriedOut(
        `${prefix}:deal/carried-out/${name}`,
        termIs(Kind),
        new Effect((term: Term, deal: Deal, putAs: DataObject | null): void =>
          run(term, putAs)
        )
      ),
    treaty = (
      name: string,
      Kind: TermType,
      sign: (
        dependencies: Dependencies,
        computer: Player,
        person: Player
      ) => void,
      // How two people sign it, when one offered it to the other: neither is a computer player, whoever minds its seat.
      signOffered: typeof sign = sign
    ): TermCarriedOut =>
      rule(name, Kind, (term: Term, putAs: DataObject | null) =>
        putAs instanceof Offer
          ? signOffered(dependencies, term.from(), term.to())
          : human(dependencies, term.from())
          ? sign(dependencies, term.to(), term.from())
          : sign(dependencies, term.from(), term.to())
      );

  return [
    ...kinds.map(
      ([name, kind]) =>
        new TermInRules(
          `${prefix}:deal/in-rules/${name}`,
          kindIs(kind),
          new Effect((): boolean => true)
        )
    ),

    // What a computer player gives for a treaty is handed over before it is signed.
    new TermOrder(
      `${prefix}:deal/order/concession-first`,
      new Criterion(
        (term: Term): boolean =>
          term instanceof GoldTerm || term instanceof AdvanceTerm
      ),
      putAsA(Gift),
      new Effect((): number => Order.Treaty - 1)
    ),
    // The person pays, or gives their advance, before they're given one.
    new TermOrder(
      `${prefix}:deal/order/person-first`,
      new Criterion((term: Term): boolean => human(dependencies, term.from())),
      putAsA(ExchangeKnowledge, SellAdvance),
      new Effect((): number => Order.HandedOver - 1)
    ),

    treaty('alliance', AllianceTerm, formAlliance),
    treaty('ceasefire', CeasefireTerm, signCeasefire),
    treaty('peace', PeaceTerm, signPeace, signPeaceBetweenPeople),

    new TermCarriedOut(
      `${prefix}:deal/carried-out/end-alliance`,
      new Criterion(
        (term: Term): boolean =>
          term instanceof EndTreatyTerm &&
          term.treaty() === Alliance &&
          term.with() === term.to()
      ),
      new Effect((term: Term): void => {
        reputation(dependencies).adjust(term.from(), 1, 'cancel-alliance');
        endAlliance(dependencies, term.from(), term.to());
        engine.emit(
          'civ2-diplomacy:alliance-cancelled',
          term.from(),
          term.to()
        );
      })
    ),

    rule('war', WarTerm, (term: WarTerm): void => {
      const player = term.from(),
        other = term.to(),
        target = term.against();

      if (human(dependencies, player)) {
        declareWarFor(dependencies, player, target, other);

        return;
      }

      // A war for hire (`diplo_favor_mercenary_war`, `:2302`): no declaration, so no reputation; one time in two the
      //  target finds out.
      if (!atWar(dependencies, player, target)) {
        declareWarQuietly(dependencies, player, target);
      }

      setFlag(dependencies, player, target, AGGRESSOR | AGGRESSOR_LONG);
      setFlag(dependencies, player, other, MERCENARY);
      setBoth(dependencies, player, target, RECENT_CONTACT);

      if (random() < 0.5) {
        if (allied(dependencies, other, target)) {
          attitude(dependencies).adjust(target, other, 25, 'mercenary');
          endAlliance(dependencies, other, target);
        } else if (atPeace(dependencies, other, target)) {
          attitude(dependencies).adjust(target, other, 25, 'mercenary');
          declareWarQuietly(dependencies, other, target);
          registerVendetta(dependencies, target, other);
        }
      }
    }),

    rule('unit', UnitTerm, (term: UnitTerm): void => {
      const unit = term.unit(),
        player = term.to(),
        terms = unitTerms(dependencies, player, unit),
        [home] = dependencies.cityRegistry
          .getByPlayer(player)
          .sort(
            (a, b) =>
              a.tile().distanceFrom(unit.tile()) -
              b.tile().distanceFrom(unit.tile())
          );

      unit.transfer(player, null);

      if (home !== undefined) {
        unit.setTile(home.tile());
        unit.setStatus(null);
        unit.applyVisibility();
      }

      // A breakthrough: one time in two its new player learns an advance toward the unit (`str_breakthrough`).
      if (terms.breakthrough !== null && random() < 0.5) {
        dependencies.playerResearchRegistry
          .getByPlayer(player)
          .addAdvance(terms.breakthrough);
      }
    }),

    rule('withdrawal', WithdrawalTerm, (term: WithdrawalTerm): void => {
      const player = term.from(),
        host = term.to();

      if (human(dependencies, player)) {
        // The units it counted go to their own nearest cities (`diplo_review_violators`, `:6378-6390`).
        takeIntruders(dependencies, host, player).forEach((unit) =>
          sendHome(dependencies, unit)
        );
        clearFlag(dependencies, host, player, WITHDRAWAL_DEMANDED);

        return;
      }

      engine.emit(
        'civ2-diplomacy:units-withdrawn',
        player,
        host,
        withdrawUnits(dependencies, player, host)
      );
    }),

    // In an exchange of knowledge, the person picks one of the computer player's advances (`civ_steal_advance`).
    new TermPicked(
      `${prefix}:deal/picked/exchange-knowledge`,
      new Criterion(
        (
          open: OpenTerm,
          choices: Term[],
          deal: Deal,
          putAs: DataObject | null
        ): boolean =>
          putAs instanceof ExchangeKnowledge && putAs.answering() !== null
      ),
      new Effect(
        async (
          open: OpenTerm,
          choices: Term[],
          deal: Deal,
          putAs: DataObject | null
        ): Promise<Term | null> => {
          const advances = choices as AdvanceTerm[],
            picked: typeof Advance = await dependencies.clientRegistry
              .getByPlayer(open.filledBy())
              .chooseFromList(
                new ChoiceMeta(
                  advances.map((term) => term.advance()),
                  'diplomacy.exchange-knowledge',
                  (putAs as ExchangeKnowledge).answering()!
                )
              );

          return advances.find((term) => term.advance() === picked) ?? null;
        }
      )
    ),
  ];
};

/** The rest of the terms, in `game`: their own packages' rules, for a game that hasn't got them. */
export const registerTerms = (game: Game): void =>
  (
    [
      ['base-deal-term-advance:valid', registerAdvance],
      ['base-deal-term-alliance:order', registerAlliance],
      ['base-deal-term-ceasefire:order', registerCeasefire],
      ['base-deal-term-end-treaty:valid', registerEndTreaty],
      ['base-deal-term-gold:valid', registerGold],
      ['base-deal-term-maps:valid', registerMaps],
      ['base-deal-term-peace:order', registerPeace],
      ['base-deal-term-unit:valid', registerUnit],
      ['base-deal-term-war:valid', registerWar],
      ['base-deal-term-withdrawal:choices', registerWithdrawal],
    ] as [string, (game: Game) => void][]
  ).forEach(([id, registerTerm]): void => {
    if (game.rules.getById(id) === null) {
      registerTerm(game);
    }
  });

export default termRules;
