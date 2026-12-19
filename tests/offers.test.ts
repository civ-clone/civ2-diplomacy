import {
  CEASEFIRE_LINGERS,
  CHANGED_THIS_TURN,
  TURN_BITS,
  clearBoth,
  hasFlag,
} from '../lib/flags';
import Offer from '@civ-clone/base-diplomacy/Offer';
import {
  OfferRefused,
  answerOffer,
  makeOffer,
  startTurn,
} from '@civ-clone/base-diplomacy/lib/offers';
import position, { Side } from './lib/position';
import AllianceTerm from '@civ-clone/base-deal-term-alliance/AllianceTerm';
import Deal from '@civ-clone/core-deal/Deal';
import Defeated from '@civ-clone/core-player/Rules/Defeated';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import SenateRecord from '../Records/SenateRecord';
import War from '@civ-clone/base-diplomacy-declaration-war/War';
import { activeDeclarations } from '@civ-clone/base-diplomacy/lib/declareWar';
import { atPeace } from '../lib/standing';
import { attitude, reputation } from '../lib/relations';
import { declareWarQuietly, signCeasefire } from '../lib/effects';
import { expect } from 'chai';
import { lastContact } from '@civ-clone/base-diplomacy/lib/lastContact';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';

// Peace one person offers another, outside any talks.

const atWar = (government?: Side['government'], other: Side = {}) => {
    const setUp = position([
        { human: true, gold: 100 },
        { human: true, gold: 100, government, ...other },
        { human: true },
      ]),
      { dependencies, interactionRegistry, players, ruleRegistry } = setUp,
      [by, to, stranger] = players;

    makeContact(interactionRegistry, by, to, ruleRegistry);
    declareWarQuietly(dependencies, by, to);
    clearBoth(dependencies, by, to, TURN_BITS);

    return { ...setUp, by, stranger, to };
  },
  peace = (by: Player, to: Player): Deal =>
    new Deal(by, to, new PeaceTerm(by, to), new PeaceTerm(to, by));

describe('peace one person offers another (civ-clone/web-renderer#1835)', (): void => {
  it('is signed, ends the war, and leaves what each feels alone', async (): Promise<void> => {
    const { by, dependencies, to } = atWar();

    attitude(dependencies).set(by, to, 90);
    attitude(dependencies).set(to, by, 80);
    patience(dependencies, by, to).spend(2);

    const offer = makeOffer(dependencies, peace(by, to)) as Offer;

    expect(offer).instanceof(Offer);
    expect(await startTurn(dependencies, to)).eql([]);
    expect(atPeace(dependencies, by, to)).false;
    expect(await answerOffer(dependencies, offer, true)).equal('accepted');

    expect(atPeace(dependencies, by, to)).true;
    expect(activeDeclarations(dependencies, War, by, to)).eql([]);
    expect([
      attitude(dependencies).get(by, to),
      attitude(dependencies).get(to, by),
      patience(dependencies, by, to).spent(),
    ]).eql([90, 80, 2]);
    expect(lastContact(dependencies, by, to)).equal(100);
    expect(hasFlag(dependencies, by, to, CHANGED_THIS_TURN)).true;
    expect(hasFlag(dependencies, to, by, CHANGED_THIS_TURN)).true;
  });

  it('still carries a ceasefire it was signed in, for what breaking it costs', async (): Promise<void> => {
    const lingers = async (ceasefire: boolean): Promise<boolean[]> => {
      const { by, dependencies, to } = atWar();

      if (ceasefire) {
        signCeasefire(dependencies, by, to);
      }

      const offer = makeOffer(dependencies, peace(by, to)) as Offer;

      await startTurn(dependencies, to);
      await answerOffer(dependencies, offer, true);

      return [
        hasFlag(dependencies, by, to, CEASEFIRE_LINGERS),
        hasFlag(dependencies, to, by, CEASEFIRE_LINGERS),
      ];
    };

    expect(await lingers(true)).eql([true, true]);
    expect(await lingers(false)).eql([false, false]);
  });

  it('is not for anyone once its sender is defeated', async (): Promise<void> => {
    const { by, dependencies, interactionRegistry, ruleRegistry, to } = atWar(),
      offer = makeOffer(dependencies, peace(by, to)) as Offer;

    await startTurn(dependencies, to);
    ruleRegistry.process(Defeated, by, to);
    expect(interactionRegistry.entries()).not.include(offer);
  });

  it('changes no more when the computer is minding a seat by the time it is signed', async (): Promise<void> => {
    const { by, dependencies, to } = atWar(undefined, { human: false });

    attitude(dependencies).set(to, by, 80);

    const offer = makeOffer(dependencies, peace(by, to)) as Offer;

    await startTurn(dependencies, to);
    await answerOffer(dependencies, offer, true);
    expect(atPeace(dependencies, by, to)).true;
    expect(attitude(dependencies).get(to, by)).equal(80);
  });

  it('is all that can be offered, to someone met, while there is no peace', async (): Promise<void> => {
    const { by, dependencies, stranger, to } = atWar(),
      why = (deal: Deal): string | null => {
        const offer = makeOffer(dependencies, deal);

        return offer instanceof OfferRefused
          ? `${offer.reason} ${offer.failure?.reason ?? ''}`.trim()
          : null;
      };

    expect(why(peace(by, stranger))).equal('may-not-offer');
    expect(why(new Deal(by, to, new GoldTerm(by, to, 10)))).equal(
      'deal unavailable'
    );
    expect(
      why(new Deal(by, to, new AllianceTerm(by, to), new AllianceTerm(to, by)))
    ).equal('deal unavailable');
    expect(why(peace(by, to))).null;

    const offer = makeOffer(dependencies, peace(by, to)) as Offer;

    await startTurn(dependencies, to);
    await answerOffer(dependencies, offer, true);
    expect(why(peace(by, to))).equal('deal unavailable');
  });

  it('is accepted by a Senate that steps in, and is its player’s to answer when it does not', async (): Promise<void> => {
    const senate = async (
      government: Side['government'],
      roll: number
    ): Promise<[string | null, boolean, boolean]> => {
      const { by, dependencies, interactionRegistry, ruleRegistry, to } =
        atWar(government);

      // A treaty breaker, whose offers a Senate doesn't always want taken.
      reputation(dependencies).adjust(by, 3, 'test');
      interactionRegistry.register(
        new SenateRecord(to, roll, false, ruleRegistry, dependencies.turn)
      );

      const offer = makeOffer(dependencies, peace(by, to)) as Offer;

      await startTurn(dependencies, to);

      return [offer.outcome(), offer.forced(), atPeace(dependencies, by, to)];
    };

    expect(await senate('democracy', 45)).eql(['accepted', true, true]);
    expect(await senate('democracy', 44)).eql([null, false, false]);
    expect(await senate(undefined, 99)).eql([null, false, false]);
  });
});
