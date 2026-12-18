import {
  AskAlly,
  CancelAlliance,
  DemandTribute,
  Gift,
  JoinWar,
  OfferPeace,
} from '@civ-clone/library-diplomacy/Proposals';
import position, { Bronze, Wheel, named, take } from './lib/position';
import { DIALOGUE } from '../lib/talks';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import { TURN_BITS, clearBoth } from '../lib/flags';
import Term from '@civ-clone/core-deal/Term';
import answer from '@civ-clone/core-diplomacy/Negotiation/answer';
import { attitude } from '../lib/relations';
import { expect } from 'chai';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import { makePeace } from '@civ-clone/base-diplomacy/lib/declareWar';
import { proposals } from '../lib/proposals';
import { recordContact } from '@civ-clone/base-diplomacy/lib/lastContact';

// A person, a computer player and a third player, with a meeting between the first two. With `armed`, the person has the
//  only army that can attack, beside the computer player's city.
const meeting = (feeling = 40, armed = false) => {
  const setUp = position([
      {
        human: true,
        gold: 1000,
        advances: [Bronze],
        cities: [0],
        units: armed ? [{ on: 0, attack: 8, defence: 2 }] : [],
      },
      {
        gold: 1000,
        advances: [Wheel],
        cities: [0],
        units: armed ? [{ on: 0, attack: 0, defence: 1 }] : [],
      },
      {},
    ]),
    { dependencies, interactionRegistry, players, ruleRegistry } = setUp,
    [person, computer, third] = players;

  players.forEach((one) =>
    players
      .filter((other) => other !== one)
      .forEach((other) => {
        makeContact(interactionRegistry, one, other, ruleRegistry);
        recordContact(dependencies, one, other, 80);
      })
  );
  makePeace(dependencies, computer, person);
  attitude(dependencies).set(computer, person, feeling);
  clearBoth(dependencies, computer, person, TURN_BITS);

  const negotiation = new Negotiation(person, computer, ruleRegistry),
    name = (player: unknown): string =>
      ['person', 'computer', 'third'][players.indexOf(player as never)],
    said = (terms: Term[]): string[] =>
      terms.map(
        (term) =>
          `${term.constructor.name} ${name(term.from())} to ${name(term.to())}`
      );

  return {
    ...setUp,
    computer,
    negotiation,
    person,
    put: proposals(ruleRegistry),
    said,
    third,
    terms: (proposal: ProposeDeal) => said(proposal.deal()!.terms()),
  };
};

type Meeting = ReturnType<typeof meeting>;

// Each step the first on offer, until the person can propose `name`, which is put.
const putTo = async (
  { negotiation }: Meeting,
  name: string
): Promise<ProposeDeal> => {
  for (let index = 0; index < 20; index++) {
    const step = named(name)(negotiation.nextSteps());

    if (step !== undefined) {
      negotiation.proceed(step);

      return step as ProposeDeal;
    }

    await take(negotiation);
  }

  throw new Error(`${name} was never on the menu`);
};

describe('deals', (): void => {
  it('puts each treaty as one both players sign', (): void => {
    const { negotiation, person, put, terms } = meeting(),
      both = (kind: string) => [
        `${kind} person to computer`,
        `${kind} computer to person`,
      ];

    expect(terms(put.peace(person, negotiation))).eql(both('PeaceTerm'));
    expect(terms(put.ceasefire(person, negotiation))).eql(
      both('CeasefireTerm')
    );
    expect(terms(put.alliance(person, negotiation))).eql(both('AllianceTerm'));
    expect(terms(put.shareMaps(person, negotiation))).eql(both('MapsTerm'));
    expect(terms(put.cancelAlliance(person, negotiation))).eql([
      'EndTreatyTerm person to computer',
    ]);
  });

  it('puts what each side gives', (): void => {
    const { computer, dependencies, negotiation, person, put, terms, third } =
        meeting(),
      [wheel] = dependencies.playerResearchRegistry
        .getByPlayer(computer)
        .complete(),
      [bronze] = dependencies.playerResearchRegistry
        .getByPlayer(person)
        .complete();

    expect(terms(put.tribute(new Gold(50), computer, negotiation))).eql([
      'GoldTerm person to computer',
    ]);
    expect(terms(put.sale(wheel, new Gold(50), computer, negotiation))).eql([
      'AdvanceTerm computer to person',
      'GoldTerm person to computer',
    ]);
    expect(terms(put.exchange(bronze, person, person, negotiation))).eql([
      'AdvanceTerm person to computer',
      'OpenTerm computer to person',
    ]);
    expect(terms(put.war(third, computer, negotiation))).eql([
      'WarTerm person to computer',
    ]);
    expect(terms(put.withdrawal(person, negotiation))).eql([
      'WithdrawalTerm computer to person',
    ]);
    expect(terms(put.askAlly(person, negotiation))).eql([
      'OpenTerm computer to person',
    ]);
  });

  it('puts a concession with what it is for, and says which proposal it is about', (): void => {
    const { computer, negotiation, person, put, terms, third } = meeting(),
      peace = put.peace(person, negotiation),
      war = put.war(third, computer, negotiation),
      sweetener = put.gift(new Gold(50), computer, negotiation, peace),
      payment = put.gift(new Gold(50), computer, negotiation, war),
      price = put.tribute(new Gold(50), computer, negotiation, peace);

    expect(sweetener).instanceof(Gift);
    expect(sweetener.about()).equal(peace);
    expect(terms(sweetener)).eql([
      'GoldTerm computer to person',
      'PeaceTerm computer to person',
      'PeaceTerm person to computer',
    ]);
    expect(terms(payment)).eql([
      'GoldTerm computer to person',
      'WarTerm person to computer',
    ]);
    expect(price.manner()).equal('offer');
    expect(price.about()).equal(peace);
    expect(put.tribute(new Gold(50), computer, negotiation).manner()).equal(
      'demand'
    );
  });

  it('agrees to a demand with what the computer player chooses to give', async (): Promise<void> => {
    const setUp = meeting(40, true),
      { computer, dependencies, gold, negotiation, person, said } = setUp;

    const demand = await putTo(setUp, 'DemandTribute');

    expect(demand).instanceof(DemandTribute);

    const [reply] = negotiation.nextSteps(),
      before = gold.get(person)!;

    expect(reply).instanceof(Accept);

    const given = said((reply as Accept).deal()!.terms());

    expect(given).not.empty;
    expect(given.every((term) => term.endsWith('computer to person'))).true;

    await answer(reply as Accept, dependencies.ruleRegistry);

    expect(gold.get(person)! > before).true;
    expect(gold.get(computer)! + gold.get(person)!).equal(2000);
  });

  it('ends the talks when what was agreed can no longer be carried out, with nothing given', async (): Promise<void> => {
    const setUp = meeting(40),
      { advances, computer, negotiation, person, ruleRegistry } = setUp;

    await putTo(setUp, 'ExchangeKnowledge');

    const accept = named('Accept')(negotiation.nextSteps());

    expect(accept).instanceof(Accept);

    // What the person was to give is gone before the answer is settled.
    advances.set(person, []);

    const settled = await answer(accept as Accept, ruleRegistry);

    expect(settled.constructor.name).equal('Lapsed');
    expect(advances.get(person)).eql([]);
    expect(advances.get(computer)).eql([Wheel]);

    for (let index = 0; index < 5 && !negotiation.terminated(); index++) {
      await take(negotiation);
    }

    expect(negotiation.terminated()).true;
    expect(
      negotiation
        .interactions()
        .filter((step) => step.constructor.name === 'ExchangeKnowledge').length
    ).equal(1);
  });
});
