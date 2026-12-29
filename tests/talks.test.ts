import {
  TreatyLevel,
  treatyLevel,
} from '@civ-clone/base-diplomacy/lib/treatyLevel';
import {
  makeAlliance,
  makeCeasefire,
  makePeace,
  declareWar,
} from '@civ-clone/base-diplomacy/lib/declareWar';
import position, {
  Alphabet,
  Bronze,
  Side,
  Wheel,
  kinds,
  named,
  take,
} from './lib/position';
import {
  AGGRESSOR,
  AUDIENCE_DUE,
  MET_THIS_TURN,
  NUCLEAR_THREAT,
  TURN_BITS,
  WITHDRAWAL_DEMANDED,
  clearBoth,
  hasFlag,
  setFlag,
} from '../lib/flags';
import { DIALOGUE, begin, meetingOf } from '../lib/talks';
import Denunciation from '../Dialogues/Denunciation';
import { strength } from '../lib/standing';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import ExchangeKnowledge from '@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import audiencesDue, { askAudience } from '../lib/audiences';
import { loseContact } from '../lib/rules/turnStart';
import callForHelp, { callAlly } from '../lib/callForHelp';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import { hasEmbassy } from '@civ-clone/base-diplomacy/lib/embassy';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';
import { attitude, reputation } from '../lib/relations';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import {
  AdvancedFlight,
  MapMaking,
  Alphabet as RealAlphabet,
  Writing,
} from '@civ-clone/civ2-science/Advances';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import SenateRecord from '../Records/SenateRecord';
import GreatWall from '@civ-clone/base-wonder-great-wall/GreatWall';
import UnitedNations from '@civ-clone/base-wonder-unitednations/UnitedNations';
import { expect } from 'chai';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import { recordContact } from '@civ-clone/base-diplomacy/lib/lastContact';

type Treaty = 'war' | 'contact' | 'ceasefire' | 'peace' | 'alliance';

// A person (the first side) and a computer player (the second) who have met `treaty` ago, with the computer player's
//  attitude to the person `feeling`.
const meet = (
  person: Side,
  computer: Side,
  treaty: Treaty,
  feeling: number,
  options: { level?: number; third?: Side } = {}
) => {
  const setUp = position(
      [
        { human: true, ...person },
        computer,
        ...(options.third ? [options.third] : []),
      ],
      { level: options.level ?? 3, turn: 100 }
    ),
    { dependencies, interactionRegistry, players, ruleRegistry } = setUp,
    [human, ai] = players;

  players.forEach((one) =>
    players
      .filter((other) => other !== one)
      .forEach((other) => {
        makeContact(interactionRegistry, one, other, ruleRegistry);
        recordContact(dependencies, one, other, 80);
      })
  );

  if (treaty === 'war') {
    declareWar(dependencies, ai, human);
  } else if (treaty === 'ceasefire') {
    makeCeasefire(dependencies, ai, human);
  } else if (treaty === 'peace') {
    makePeace(dependencies, ai, human);
  } else if (treaty === 'alliance') {
    makeAlliance(dependencies, ai, human);
  }

  attitude(dependencies).set(ai, human, feeling);

  // A turn later: nothing signed or met this turn.
  players.forEach((one) =>
    players.forEach((other) => clearBoth(dependencies, one, other, TURN_BITS))
  );

  return { ...setUp, human, ai };
};

const mine = (by: Player) => (steps: IAction[]) =>
  steps.filter((step) => step.by() === by);

// Through the audience and the computer player's own business (each answered with the first choice) to the menu.
const toMenu = async (negotiation: Negotiation, person: Player) => {
  for (let index = 0; index < 20; index++) {
    const steps = negotiation.nextSteps();

    if (
      steps.some(
        (step) => step.by() === person && step.constructor.name === 'Terminate'
      ) ||
      negotiation.terminated()
    ) {
      return;
    }

    await take(negotiation);
  }
};

// The person proposes `name` (the first on the menu, or the one `pick` chooses), then the asks are answered with
//  `answer` and the computer player's answer is returned.
const propose = async (
  negotiation: Negotiation,
  person: Player,
  name: string,
  answer: string = 'Accept'
): Promise<string[]> => {
  await toMenu(negotiation, person);
  await take(negotiation, named(name));

  const heard: string[] = [];

  for (let index = 0; index < 10; index++) {
    const steps = negotiation.nextSteps(),
      [step] = steps;

    if (step === undefined || step.by() === person) {
      if (steps.some((s) => s.constructor.name === 'Terminate')) {
        return heard;
      }

      await take(
        negotiation,
        (choices) => named(answer)(choices) ?? choices[0]
      );

      continue;
    }

    heard.push(step.constructor.name);
    await take(negotiation);

    if (
      step.constructor.name === 'Accept' ||
      step.constructor.name === 'Decline'
    ) {
      return heard;
    }
  }

  return heard;
};

const opened = (setUp: ReturnType<typeof meet>) =>
  new Negotiation(setUp.human, setUp.ai, setUp.ruleRegistry);

describe('talks', (): void => {
  it('lists the menu by treaty: peace offers an alliance, war offers peace and tribute', async (): Promise<void> => {
    const atPeace = meet({}, {}, 'peace', 40),
      atWar = meet({}, {}, 'war', 40),
      menuOf = async (setUp: ReturnType<typeof meet>) => {
        const negotiation = opened(setUp);

        await toMenu(negotiation, setUp.human);

        return mine(setUp.human)(negotiation.nextSteps()).map(
          (step) => step.constructor.name
        );
      };

    expect(await menuOf(atPeace)).eql([
      'ProposeAlliance',
      'DemandTribute',
      'DemandWithdrawal',
      'ShareMaps',
      'Terminate',
    ]);
    expect(await menuOf(atWar)).eql([
      'OfferPeace',
      'DemandTribute',
      'ShareMaps',
      'Terminate',
    ]);
  });

  it('accepts an alliance on Chieftain at attitude 75, and refuses one at 76', async (): Promise<void> => {
    const warm = meet({}, {}, 'peace', 75, { level: 0 }),
      cold = meet({}, {}, 'peace', 76, { level: 0 });

    expect(await propose(opened(warm), warm.human, 'ProposeAlliance')).eql([
      'Accept',
    ]);
    expect(treatyLevel(warm.dependencies, warm.ai, warm.human)).equal(
      TreatyLevel.Alliance
    );
    expect(attitude(warm.dependencies).get(warm.ai, warm.human)).equal(50);

    expect(await propose(opened(cold), cold.human, 'ProposeAlliance')).eql([
      'Decline',
    ]);
    expect(treatyLevel(cold.dependencies, cold.ai, cold.human)).equal(
      TreatyLevel.Peace
    );
  });

  it('makes peace at attitude 50, signing it at once, and refuses at 51', async (): Promise<void> => {
    const willing = meet({}, {}, 'ceasefire', 50),
      unwilling = meet({}, {}, 'ceasefire', 51);

    expect(await propose(opened(willing), willing.human, 'OfferPeace')).eql([
      'Accept',
    ]);
    expect(treatyLevel(willing.dependencies, willing.ai, willing.human)).equal(
      TreatyLevel.Peace
    );

    expect(await propose(opened(unwilling), unwilling.human, 'OfferPeace')).eql(
      ['Decline']
    );
  });

  it('asks a sweetener in gold before peace when it is cold, and calls it off if refused', async (): Promise<void> => {
    const refused = meet(
        { gold: 1000 },
        { units: [{ on: 2, attack: 1, defence: 1 }] },
        'contact',
        45
      ),
      paid = meet(
        { gold: 1000 },
        { units: [{ on: 2, attack: 1, defence: 1 }] },
        'contact',
        45
      );

    // A reputation of 2 makes it 5 colder in talks (50), and asks a sweetener.
    reputation(refused.dependencies).set(refused.human, 2);
    reputation(paid.dependencies).set(paid.human, 2);

    expect(
      await propose(opened(refused), refused.human, 'OfferPeace', 'Decline')
    ).eql(['DemandTribute', 'Decline']);

    expect(await propose(opened(paid), paid.human, 'OfferPeace')).eql([
      'DemandTribute',
      'Accept',
    ]);
    expect(paid.gold.get(paid.human)).lessThan(1000);
    expect(treatyLevel(paid.dependencies, paid.ai, paid.human)).equal(
      TreatyLevel.Peace
    );
  });

  it('pays tribute out of fear (once it has offered peace), and is 10 colder for the asking', async (): Promise<void> => {
    const afraid = meet(
        { units: [{ on: 0, attack: 8, defence: 1 }] },
        {
          gold: 400,
          cities: [0, 0],
          units: [{ on: 0, attack: 0, defence: 1 }],
        },
        'contact',
        30
      ),
      negotiation = opened(afraid);

    expect(await propose(negotiation, afraid.human, 'DemandTribute')).eql([
      'Accept',
    ]);
    // Fear 8, all 400 of its gold: it offered peace first (fear), which was accepted, so it isn't halved.
    expect(afraid.gold.get(afraid.human)).equal(400);
    expect(attitude(afraid.dependencies).get(afraid.ai, afraid.human)).equal(
      40
    );

    const unafraid = meet({}, { gold: 400 }, 'contact', 30);

    expect(
      await propose(opened(unafraid), unafraid.human, 'DemandTribute')
    ).eql(['Decline']);
  });

  it('gives an ally lower in the ranking what it asks, 50 for each place', async (): Promise<void> => {
    const setUp = meet({ rank: 4 }, { gold: 500, rank: 6 }, 'alliance', 30);

    expect(await propose(opened(setUp), setUp.human, 'AskAlly')).eql([
      'Accept',
    ]);
    // Two players: ranked 7 and 6.
    expect(setUp.gold.get(setUp.human)).equal(50);
  });

  it('is 2 colder when a peace partner asks it to pull back units it hasn’t there', async (): Promise<void> => {
    const setUp = meet({}, {}, 'peace', 30);

    expect(await propose(opened(setUp), setUp.human, 'DemandWithdrawal')).eql([
      'Decline',
    ]);
    expect(attitude(setUp.dependencies).get(setUp.ai, setUp.human)).equal(32);
  });

  it('cancels an alliance: 50 colder, and the person loses 1 reputation even on Chieftain', async (): Promise<void> => {
    const setUp = meet({}, {}, 'alliance', 30, { level: 0 });

    expect(await propose(opened(setUp), setUp.human, 'CancelAlliance')).eql([
      'Accept',
    ]);
    expect(treatyLevel(setUp.dependencies, setUp.ai, setUp.human)).equal(
      TreatyLevel.Peace
    );
    expect(attitude(setUp.dependencies).get(setUp.ai, setUp.human)).equal(80);
    expect(reputation(setUp.dependencies).get(setUp.human)).equal(1);
  });

  it('exchanges advances below attitude level 6, refuses at 6 (`diplo_tech_exchange`, `:883-900`)', async (): Promise<void> => {
    const warm = meet(
        { advances: [Bronze] },
        { advances: [Wheel] },
        'peace',
        74
      ),
      cold = meet({ advances: [Bronze] }, { advances: [Wheel] }, 'peace', 75);

    expect(await propose(opened(warm), warm.human, 'ExchangeKnowledge')).eql([
      'Accept',
    ]);
    expect(warm.advances.get(warm.human)).include(Wheel);
    expect(warm.advances.get(warm.ai)).include(Bronze);

    expect(await propose(opened(cold), cold.human, 'ExchangeKnowledge')).eql([
      'Decline',
    ]);
  });

  it('sells, not exchanges, to a person behind it when cold: level above 5, or above 4 without peace (`:924-940`)', async (): Promise<void> => {
    const sides = (): [Side, Side] => [
        { advances: [Bronze], gold: 2000 },
        { advances: [Wheel, Alphabet] },
      ],
      noPeace = meet(...sides(), 'contact', 70),
      peace = meet(...sides(), 'peace', 70);

    expect(
      await propose(opened(noPeace), noPeace.human, 'ExchangeKnowledge')
    ).eql(['SellAdvance', 'Accept']);
    expect(noPeace.advances.get(noPeace.human)!.length).equal(2);
    expect(noPeace.gold.get(noPeace.human)).lessThan(2000);

    // At peace, level 5 is warm enough to exchange.
    expect(await propose(opened(peace), peace.human, 'ExchangeKnowledge')).eql([
      'Accept',
    ]);
  });

  it("refuses a 'petty' exchange of its second-best advance when the person is behind (`:1020-1027`)", async (): Promise<void> => {
    const setUp = meet(
        // Alphabet is worth 5 to it, Advanced Flight 4 (RULES.TXT).
        { advances: [RealAlphabet, AdvancedFlight] },
        { advances: [Wheel, MapMaking, Writing] },
        'peace',
        30
      ),
      negotiation = opened(setUp);

    await toMenu(negotiation, setUp.human);
    await take(
      negotiation,
      (steps) =>
        steps.filter((step) => step.constructor.name === 'ExchangeKnowledge')[1]
    );

    expect(kinds(negotiation)).eql(['Decline']);
  });

  it('declares war on a third for a price', async (): Promise<void> => {
    const setUp = meet(
        { gold: 2000, rank: 5 },
        { gold: 1000, rank: 4 },
        'peace',
        30,
        { third: { rank: 3, units: [{ on: 1, attack: 4, defence: 4 }] } }
      ),
      third = setUp.players[2];

    declareWar(setUp.dependencies, setUp.human, third);

    expect(await propose(opened(setUp), setUp.human, 'JoinWar')).eql([
      'DemandTribute',
      'Accept',
    ]);
    expect(treatyLevel(setUp.dependencies, setUp.ai, third)).equal(
      TreatyLevel.War
    );
    expect(setUp.gold.get(setUp.human)).lessThan(2000);
  });

  it('shares maps with an ally at attitude 25 (50 less the alliance), not 26', async (): Promise<void> => {
    const both = { advances: [MapMaking] },
      willing = meet(both, both, 'alliance', 50),
      unwilling = meet(both, both, 'alliance', 51);

    expect(await propose(opened(willing), willing.human, 'ShareMaps')).eql([
      'Accept',
    ]);
    expect(willing.emitted.map(([event]) => event)).include(
      'civ2-diplomacy:maps-shared'
    );
    expect(await propose(opened(unwilling), unwilling.human, 'ShareMaps')).eql([
      'Decline',
    ]);
  });

  it('takes a gift of gold, warmer by 1½ times its worth', async (): Promise<void> => {
    const setUp = meet({ gold: 400 }, {}, 'peace', 40);

    expect(await propose(opened(setUp), setUp.human, 'Gift')).eql(['Accept']);
    // A quarter of 400: 100, worth 5 + 3 = 8; 1½ times, 12.
    expect(setUp.gold.get(setUp.ai)).equal(100);
    expect(attitude(setUp.dependencies).get(setUp.ai, setUp.human)).equal(28);
  });

  it('greets the person once its emissary is received, by whether it holds a vendetta (`diplo_greet_emissary`, #1938)', async (): Promise<void> => {
    const greeting = async (vendetta: boolean): Promise<string> => {
      // At war, it has a ceasefire to offer, so its emissary comes (#1940).
      const setUp = meet({}, {}, 'war', 40),
        negotiation = new Negotiation(
          setUp.ai,
          setUp.human,
          setUp.ruleRegistry
        );

      if (vendetta) {
        setUp.interactionRegistry.register(
          new Vendetta(setUp.ai, setUp.human, new Never(), setUp.ruleRegistry)
        );
      }

      await take(negotiation);
      await take(negotiation, named('Accept'));
      await take(negotiation);

      const said = negotiation.lastInteraction();

      expect(said).instanceOf(Dialogue);
      expect(said!.by()).equal(setUp.ai);
      expect(kinds(negotiation)).eql(['Acknowledge']);

      return (said as Dialogue).key();
    };

    expect(await greeting(false)).match(/^civ2\.greeting\.[0-3]$/);
    expect(await greeting(true)).match(/^civ2\.greeting-vendetta\.[0-3]$/);
  });

  it('welcomes the person once its agenda is done, then hands over the menu (`diplo_meet_greet`, #1938)', async (): Promise<void> => {
    // The computer player's lines until the menu is the person's, its offers declined and its words acknowledged.
    const welcome = async (
      computerLed: boolean,
      treaty: 'peace' | 'alliance' = 'peace',
      spent = 0
    ): Promise<string[]> => {
      // An exchange of advances to offer: business enough for its own audience (#1940).
      const setUp = meet(
          { advances: [Bronze] },
          { advances: [Wheel] },
          treaty,
          40
        ),
        negotiation = computerLed
          ? new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry)
          : opened(setUp),
        said: string[] = [];

      patience(setUp.dependencies, setUp.ai, setUp.human).spend(spent);

      await take(negotiation);
      await take(negotiation, named('Accept'));

      for (let index = 0; index < 20; index++) {
        const steps = negotiation.nextSteps();

        if (
          negotiation.terminated() ||
          steps.some(
            (step) =>
              step.by() === setUp.human && step.constructor.name === 'Terminate'
          )
        ) {
          break;
        }

        // Its exchange accepted (so it has nothing left to demand), anything else declined.
        await take(
          negotiation,
          negotiation.lastInteraction() instanceof ExchangeKnowledge
            ? named('Accept')
            : steps.some((step) => step.constructor.name === 'Decline')
            ? named('Decline')
            : undefined
        );

        const last = negotiation.lastInteraction();

        if (last instanceof Dialogue) {
          said.push(last.key());
        }
      }

      return said;
    };

    const led = await welcome(true),
      asked = await welcome(false);

    expect(led[0]).match(/^civ2\.greeting\.[0-3]$/);
    expect(led.slice(1)).eql(['civ2.welcome-peace']);
    expect(asked[0]).match(/^civ2\.greeting\.[0-3]$/);
    expect(asked.slice(1)).eql(['civ2.howdy-peace']);
    expect((await welcome(true, 'alliance')).slice(1)).eql([
      'civ2.welcome-ally',
    ]);
    expect((await welcome(false, 'alliance')).slice(1)).eql([
      'civ2.howdy-ally',
    ]);
    // Asked twice already, it is impatient.
    expect((await welcome(false, 'peace', 1)).slice(1)).eql([
      'civ2.howdy-peace',
    ]);
    expect((await welcome(false, 'peace', 2)).slice(1)).eql(['civ2.impatient']);
    expect((await welcome(false, 'alliance', 2)).slice(1)).eql([
      'civ2.impatient-ally',
    ]);
  });

  it("opens its own audience at war with a ceasefire, which a person's Senate forces it to accept", async (): Promise<void> => {
    const setUp = meet({ government: 'democracy' }, {}, 'war', 40),
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    setUp.interactionRegistry.register(
      new SenateRecord(setUp.human, 99, true, setUp.ruleRegistry)
    );

    await take(negotiation);
    await take(negotiation, named('Accept'));
    // Its greeting, acknowledged (#1938).
    await take(negotiation);
    await take(negotiation, named('Acknowledge'));

    expect(kinds(negotiation)).eql(['OfferCeasefire']);
    await take(negotiation);
    expect(kinds(negotiation)).eql(['Accept']);
  });

  it('overrules a refused ceasefire with the United Nations', async (): Promise<void> => {
    const setUp = meet({}, { wonders: [UnitedNations] }, 'war', 40),
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    await take(negotiation);
    await take(negotiation, named('Accept'));
    // Its greeting, acknowledged (#1938).
    await take(negotiation);
    await take(negotiation, named('Acknowledge'));
    await take(negotiation);
    await take(negotiation, named('Decline'));

    expect(treatyLevel(setUp.dependencies, setUp.ai, setUp.human)).equal(
      TreatyLevel.Ceasefire
    );
  });

  it('clears a ceasefire as its own audience opens, leaving contact, even with nothing to say (`:4015-4018`, #1940)', async (): Promise<void> => {
    const setUp = meet({}, {}, 'ceasefire', 40),
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    await take(negotiation);

    expect(treatyLevel(setUp.dependencies, setUp.ai, setUp.human)).equal(
      TreatyLevel.Contact
    );
    expect(kinds(negotiation)).eql(['Terminate']);

    // Ended with nothing said, the person is still told the ceasefire is over (`str_ceaseexpire`, `:4053-4058`).
    await take(negotiation);

    expect(
      setUp.emitted.filter(
        ([event]) => event === 'civ2-diplomacy:ceasefire-expired'
      )
    ).eql([['civ2-diplomacy:ceasefire-expired', setUp.ai, setUp.human]]);
  });

  it('refuses an audience on the turn war was declared', async (): Promise<void> => {
    const setUp = meet({}, {}, 'contact', 40);

    declareWar(setUp.dependencies, setUp.human, setUp.ai);

    const negotiation = opened(setUp);

    await take(negotiation);
    expect(kinds(negotiation)).eql(['Decline']);
  });

  it("gives patience back only for gifts accepted, the meeting's gifts + 2 each (`diplo_gift_menu`, `:2547`)", async (): Promise<void> => {
    const gifted = meet({ gold: 400 }, {}, 'peace', 40),
      refused = meet(
        { units: [{ on: 0, attack: 1, defence: 1 }] },
        // Stronger than the person: the unit is refused.
        { units: [{ on: 1, attack: 9, defence: 9 }], cities: [1] },
        'peace',
        40
      );

    [gifted, refused].forEach(({ dependencies, ai, human }) =>
      patience(dependencies, ai, human).spend(1)
    );

    expect(await propose(opened(gifted), gifted.human, 'Gift')).eql(['Accept']);
    // 1, +1 for the proposal, −2 for the first gift.
    expect(
      patience(gifted.dependencies, gifted.ai, gifted.human).spent()
    ).equal(0);

    const negotiation = opened(refused);

    await toMenu(negotiation, refused.human);
    await take(negotiation, (steps) =>
      steps.filter((step) => step.constructor.name === 'Gift').pop()
    );
    await take(negotiation);

    expect(
      patience(refused.dependencies, refused.ai, refused.human).spent()
    ).equal(2);
  });

  it('moves its attitude in talks with every change to its attitude (`civ_adjust_attitude`, `civ.cpp:2966-2975`)', async (): Promise<void> => {
    const setUp = meet({ gold: 400 }, {}, 'peace', 40),
      negotiation = opened(setUp);

    await toMenu(negotiation, setUp.human);

    const meeting = meetingOf(negotiation)!,
      before = meeting.live.value;

    await take(negotiation, named('Gift'));
    await take(negotiation);

    // A gift of 100: worth 8, 1½ times.
    expect(meeting.live.value).equal(before - 12);
  });

  it('signs peace with the owner of the United Nations even when it refuses the sweetener (`flags &= 8`, `:1760-1770`)', async (): Promise<void> => {
    const setUp = meet(
      { gold: 1000, wonders: [UnitedNations] },
      { units: [{ on: 2, attack: 1, defence: 1 }] },
      'contact',
      40
    );

    reputation(setUp.dependencies).set(setUp.human, 2);

    expect(
      await propose(opened(setUp), setUp.human, 'OfferPeace', 'Decline')
    ).eql(['DemandTribute', 'Accept']);
    expect(treatyLevel(setUp.dependencies, setUp.ai, setUp.human)).equal(
      TreatyLevel.Peace
    );
  });

  it('names a common enemy for an alliance with no war target, after turn 99 (reason 4, `:1440-1470`)', async (): Promise<void> => {
    const setUp = meet({ rank: 2 }, { rank: 1 }, 'peace', 20, {
        level: 0,
        third: { rank: 9 },
      }),
      third = setUp.players[2];

    setUp.clock.set(150);

    const heard = await propose(
      opened(setUp),
      setUp.human,
      'ProposeAlliance',
      'Accept'
    );

    expect(heard).eql(['JoinWar', 'Accept']);
    expect(treatyLevel(setUp.dependencies, setUp.human, third)).equal(
      TreatyLevel.War
    );
    expect(treatyLevel(setUp.dependencies, setUp.ai, setUp.human)).equal(
      TreatyLevel.Alliance
    );
  });

  it("asks an alliance's sweetener for any raw reputation, its credit notwithstanding (`civs[civ2].reputation != 0`, `:1530`)", async (): Promise<void> => {
    const setUp = meet(
      { gold: 1000 },
      { units: [{ on: 2, attack: 1, defence: 1 }] },
      'peace',
      20,
      {
        level: 0,
      }
    );

    reputation(setUp.dependencies).set(setUp.human, 1);
    reputation(setUp.dependencies).setCredit(setUp.ai, setUp.human, 1);

    expect(
      await propose(opened(setUp), setUp.human, 'ProposeAlliance', 'Decline')
    ).eql(['DemandTribute', 'Decline']);
  });

  it('counts contact made this turn with no talks before as none, as the original opens talks first (`no_contact`)', (): void => {
    const setUp = position([{ human: true }, {}]),
      [person, computer] = setUp.players;

    makeContact(
      setUp.interactionRegistry,
      person,
      computer,
      setUp.ruleRegistry,
      setUp.clock
    );

    const meeting = begin(
      setUp.dependencies,
      new Negotiation(computer, person, setUp.ruleRegistry)
    )!;

    expect(meeting.noContact).true;
    expect(meeting.lastContactTurn).equal(null);
  });

  it('says no more after its exchange when afraid and at peace, at its own audience (`:3890-3892`)', async (): Promise<void> => {
    const setUp = meet(
        { units: [{ on: 0, attack: 8, defence: 1 }] },
        { cities: [0, 0], units: [{ on: 0, attack: 0, defence: 1 }] },
        'peace',
        30
      ),
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    // With no exchange to offer, it sends no emissary at all (#1940).
    await take(negotiation);

    expect(kinds(negotiation)).eql(['Terminate']);
  });

  it('says no more after an exchange declined when afraid and at peace, at its own audience (`:3890-3892`)', async (): Promise<void> => {
    const setUp = meet(
        {
          advances: [Wheel],
          units: [{ on: 0, attack: 8, defence: 1 }],
        },
        {
          advances: [Bronze],
          cities: [0, 0],
          units: [{ on: 0, attack: 0, defence: 1 }],
        },
        'peace',
        30
      ),
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    await take(negotiation);
    await take(negotiation, named('Accept'));
    await take(negotiation);
    await take(negotiation, named('Acknowledge'));
    expect(kinds(negotiation)).eql(['ExchangeKnowledge']);
    await take(negotiation);
    await take(negotiation, named('Decline'));

    expect(kinds(negotiation)).eql(['Terminate']);
  });

  it('grants a ceasefire with tribute paid without peace, and pays in an advance when ahead (`:2050-2077`)', async (): Promise<void> => {
    const setUp = meet(
        { units: [{ on: 0, attack: 8, defence: 1 }] },
        {
          gold: 400,
          cities: [0, 0],
          units: [{ on: 0, attack: 0, defence: 1 }],
          advances: [Wheel],
        },
        'contact',
        30
      ),
      negotiation = opened(setUp);

    // Its peace refused, and its gold to sweeten it, the person demands tribute. Received, it greets the person first,
    //  at talks the person opens too (#1938).
    await take(negotiation);
    await take(negotiation);
    await take(negotiation);
    await take(negotiation, named('Acknowledge'));
    await take(negotiation);
    await take(negotiation, named('Decline'));
    expect(kinds(negotiation)).eql(['Gift']);
    await take(negotiation);
    await take(negotiation, named('Decline'));
    await toMenu(negotiation, setUp.human);
    await take(negotiation, named('DemandTribute'));
    await take(negotiation);

    expect(treatyLevel(setUp.dependencies, setUp.ai, setUp.human)).equal(
      TreatyLevel.Ceasefire
    );
    expect(setUp.advances.get(setUp.human)).include(Wheel);
    expect(setUp.gold.get(setUp.ai)).equal(400);
  });

  it('gives a Chieftain an embassy after talks even when turned away, if it knows Writing (`:4110-4119`)', async (): Promise<void> => {
    const setUp = meet({}, { advances: [Writing] }, 'contact', 30, {
        level: 0,
      }),
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    await take(negotiation);
    await take(negotiation, named('Decline'));
    await take(negotiation);

    expect(hasEmbassy(setUp.dependencies, setUp.human, setUp.ai)).true;
  });

  it('lists war for hire on every other player, and declines one it has no contact with (`str_nocontact`)', async (): Promise<void> => {
    const setUp = meet({ gold: 2000 }, { gold: 1000 }, 'peace', 30, {
        third: {},
      }),
      third = setUp.players[2];

    setUp.interactionRegistry
      .getByPlayers(setUp.ai, third)
      .filter((interaction) => interaction instanceof Contact)
      .forEach((contact) => setUp.interactionRegistry.unregister(contact));

    expect(await propose(opened(setUp), setUp.human, 'JoinWar')).eql([
      'Decline',
    ]);
  });

  it("demands a peace partner's units leave at its audience, and a refusal makes the person declare war (`diplo_review_violators`)", async (): Promise<void> => {
    const setUp = meet({}, {}, 'peace', 30),
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    setFlag(setUp.dependencies, setUp.ai, setUp.human, WITHDRAWAL_DEMANDED);

    await take(negotiation);
    await take(negotiation, named('Accept'));
    // Its greeting, acknowledged (#1938).
    await take(negotiation);
    await take(negotiation, named('Acknowledge'));
    expect(kinds(negotiation)).eql(['DemandWithdrawal']);
    await take(negotiation);
    await take(negotiation, named('Decline'));
    await take(negotiation);
    await take(negotiation);

    expect(treatyLevel(setUp.dependencies, setUp.ai, setUp.human)).equal(
      TreatyLevel.War
    );
    expect(attitude(setUp.dependencies).get(setUp.ai, setUp.human)).equal(100);
    expect(reputation(setUp.dependencies).get(setUp.human)).equal(1);
  });

  it('calls an ally to its war at its audience; refused with nothing to pay, 100 colder (`diplo_ally_demand_help`)', async (): Promise<void> => {
    const setUp = meet({}, {}, 'alliance', 20, { third: {} }),
      enemy = setUp.players[2],
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    callAlly(setUp.dependencies, setUp.ai, setUp.human, enemy);

    await take(negotiation);
    await take(negotiation, named('Accept'));
    // Its greeting, acknowledged (#1938).
    await take(negotiation);
    await take(negotiation, named('Acknowledge'));
    expect(kinds(negotiation)).eql(['JoinWar']);
    await take(negotiation);
    await take(negotiation, named('Decline'));

    expect(attitude(setUp.dependencies).get(setUp.ai, setUp.human)).equal(100);
    expect(callForHelp(setUp.dependencies, setUp.ai, setUp.human)).equal(null);
  });

  it('answers by the patience spent before the proposal, as the original raises its count after (`diplo_request_count`, `:1874-1878`)', async (): Promise<void> => {
    const setUp = meet({}, {}, 'contact', 45);

    // 1 spent: the offer's charge makes it 2, but no sweetener is asked unless more than 1 was spent before it
    //  (`:1752`).
    patience(setUp.dependencies, setUp.ai, setUp.human).spend(1);

    expect(await propose(opened(setUp), setUp.human, 'OfferPeace')).eql([
      'Accept',
    ]);
  });

  it('charges an exchange of advances exactly 1 patience (`diplo_favor_menu`, `:2385-2391`)', async (): Promise<void> => {
    const setUp = meet(
      { advances: [Bronze] },
      { advances: [Wheel] },
      'peace',
      40
    );

    expect(await propose(opened(setUp), setUp.human, 'ExchangeKnowledge')).eql([
      'Accept',
    ]);
    expect(patience(setUp.dependencies, setUp.ai, setUp.human).spent()).equal(
      1
    );
  });

  it('charges a refused sharing of maps nothing more than the asking (`diplo_favor_share_maps`)', async (): Promise<void> => {
    const both = { advances: [MapMaking] },
      setUp = meet(both, both, 'alliance', 51);

    expect(await propose(opened(setUp), setUp.human, 'ShareMaps')).eql([
      'Decline',
    ]);
    expect(patience(setUp.dependencies, setUp.ai, setUp.human).spent()).equal(
      1
    );
  });

  it('cancels the alliance when a call for help is refused at attitude 51 or more, read before the refusal (`:1336-1341`)', async (): Promise<void> => {
    // An ally's attitude counts 25 warmer in the talks: 51.
    const setUp = meet({}, {}, 'alliance', 76, { third: {} }),
      enemy = setUp.players[2],
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    callAlly(setUp.dependencies, setUp.ai, setUp.human, enemy);

    await take(negotiation);
    await take(negotiation, named('Accept'));
    // Its greeting, acknowledged (#1938).
    await take(negotiation);
    await take(negotiation, named('Acknowledge'));
    expect(kinds(negotiation)).eql(['JoinWar']);
    await take(negotiation);
    await take(negotiation, named('Decline'));

    for (let index = 0; index < 6 && !negotiation.terminated(); index++) {
      await take(negotiation);
    }

    expect(treatyLevel(setUp.dependencies, setUp.ai, setUp.human)).equal(
      TreatyLevel.Peace
    );
    expect(callForHelp(setUp.dependencies, setUp.ai, setUp.human)).equal(null);
  });
});

describe('what the computer player says, as the original has it', (): void => {
  // The computer player's lines as the talks go, until the person has the menu or the talks end: offers accepted, or
  //  declined with `decline`, and its words acknowledged.
  const lines = async (
    negotiation: Negotiation,
    person: Player,
    decline = false
  ): Promise<Dialogue[]> => {
    const said: Dialogue[] = [];

    for (let index = 0; index < 30; index++) {
      const steps = negotiation.nextSteps();

      if (
        negotiation.terminated() ||
        steps.length === 0 ||
        steps.some(
          (step) =>
            step.by() === person && step.constructor.name === 'Terminate'
        )
      ) {
        break;
      }

      // Its emissary is always received.
      const receiving = negotiation.lastInteraction() instanceof Initiate;

      await take(
        negotiation,
        (choices) =>
          named(decline && !receiving ? 'Decline' : 'Accept')(choices) ??
          named('Acknowledge')(choices) ??
          choices[0]
      );

      const last = negotiation.lastInteraction();

      if (last instanceof Dialogue && last.by() !== person) {
        said.push(last);
      }
    }

    return said;
  };

  it('sends no emissary to an audience it has no business at, which still counts as held (`:3903-3906`, civ-clone/web-renderer#1940)', async (): Promise<void> => {
    const setUp = meet({}, {}, 'peace', 40),
      negotiation = new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry);

    askAudience(setUp.dependencies, setUp.ai, setUp.human, null);

    await take(negotiation);

    // Ended by the computer player before the person is asked anything.
    expect(kinds(negotiation)).eql(['Terminate']);
    expect(negotiation.nextSteps()[0].by()).equal(setUp.ai);
    await take(negotiation);
    expect(negotiation.terminated()).true;
    expect(negotiation.interactions().map((step) => step.constructor.name)).eql(
      ['Initiate', 'Terminate']
    );

    // The audience was held, and they've met this turn.
    expect(audiencesDue(setUp.dependencies, setUp.human)).eql([]);
    expect(hasFlag(setUp.dependencies, setUp.ai, setUp.human, MET_THIS_TURN))
      .true;
  });

  it('sends its emissary with no other business when the two have no contact (`no_contact`, #1940)', async (): Promise<void> => {
    const setUp = meet({}, {}, 'contact', 40);

    loseContact(setUp.dependencies, setUp.ai, setUp.human);

    const negotiation = new Negotiation(
      setUp.ai,
      setUp.human,
      setUp.ruleRegistry
    );

    await take(negotiation);

    expect(kinds(negotiation)).eql(['Accept', 'Decline']);
  });

  it('greets the person at its first audience, whichever turn contact was made on (civ-clone/web-renderer#2434)', async (): Promise<void> => {
    const met = (talkedOn?: number) => {
        const setUp = position([{ human: true }, {}], { turn: 100 }),
          [human, ai] = setUp.players;

        // Contact made on turn 97, with no talks then.
        makeContact(setUp.interactionRegistry, human, ai, setUp.ruleRegistry, {
          ...setUp.clock,
          value: () => 97,
        } as any);
        attitude(setUp.dependencies).set(ai, human, 40);
        clearBoth(setUp.dependencies, human, ai, TURN_BITS);

        if (talkedOn !== undefined) {
          recordContact(setUp.dependencies, ai, human, talkedOn);
        }

        return { ...setUp, human, ai };
      },
      audience = async (setUp: ReturnType<typeof met>) => {
        const negotiation = new Negotiation(
          setUp.ai,
          setUp.human,
          setUp.ruleRegistry
        );

        // Registered, it isn't taken for earlier talks of theirs.
        setUp.interactionRegistry.register(negotiation);
        await take(negotiation);

        return negotiation;
      },
      setUp = met(),
      first = await audience(setUp);

    expect(kinds(first)).eql(['Accept', 'Decline']);
    expect((await lines(first, setUp.human))[0].key()).match(
      /^civ2\.greeting\./
    );

    // Once: the audience counts as contact, though turned away.
    const again = met(),
      declined = await audience(again);

    await take(declined, named('Decline'));
    expect(
      begin(
        again.dependencies,
        new Negotiation(again.ai, again.human, again.ruleRegistry)
      )!.noContact
    ).false;

    // Nor when they have talked before, or at talks the person opens.
    const before = met(80),
      { human, ai, dependencies, interactionRegistry, ruleRegistry } = met();

    expect(
      begin(
        before.dependencies,
        new Negotiation(before.ai, before.human, before.ruleRegistry)
      )!.noContact
    ).false;
    const personLed = new Negotiation(human, ai, ruleRegistry);

    expect(begin(dependencies, personLed)!.noContact).false;

    // Nor at its first audience after those.
    interactionRegistry.register(personLed);
    expect(
      begin(dependencies, new Negotiation(ai, human, ruleRegistry))!.noContact
    ).false;
  });

  it('gives the person the menu once when its patience is spent, then ends the talks with its patience line (`:3940-3966`, civ-clone/web-renderer#1943)', async (): Promise<void> => {
    const outOfPatience = async (
      treaty: 'peace' | 'alliance'
    ): Promise<{ menu: boolean; said: string[]; ended: boolean }> => {
      const setUp = meet({}, {}, treaty, 40),
        negotiation = opened(setUp);

      patience(setUp.dependencies, setUp.ai, setUp.human).spend(20);

      await toMenu(negotiation, setUp.human);

      const menu = negotiation
        .nextSteps()
        .some((step) => step.constructor.name === 'ShareMaps');

      await propose(negotiation, setUp.human, 'ShareMaps');

      const said = (await lines(negotiation, setUp.human)).map((line) =>
        line.key()
      );

      return { menu, said, ended: negotiation.terminated() };
    };

    expect(await outOfPatience('peace')).eql({
      menu: true,
      said: [DIALOGUE.patience],
      ended: true,
    });
    expect(await outOfPatience('alliance')).eql({
      menu: true,
      said: [DIALOGUE.patienceAlly],
      ended: true,
    });

    // With patience left, the menu again after the answer.
    const setUp = meet({}, {}, 'peace', 40),
      negotiation = opened(setUp);

    await propose(negotiation, setUp.human, 'ShareMaps');

    expect(await lines(negotiation, setUp.human)).eql([]);
    expect(negotiation.terminated()).false;
  });

  it('denounces, once a treaty is made, the civilization the person betrayed most (`diplo_meet_denounce_notorious`, civ-clone/web-renderer#1944)', async (): Promise<void> => {
    const denounced = async (
      credit: number,
      options: { computerLed?: boolean; vendetta?: boolean } = {}
    ) => {
      const { computerLed = true, vendetta = false } = options,
        setUp = meet({}, {}, 'war', 40, { third: {} }),
        [, , third] = setUp.players,
        reputations = reputation(setUp.dependencies);

      reputations.setCredit(setUp.human, third, credit);

      if (vendetta) {
        setUp.interactionRegistry.register(
          new Vendetta(setUp.ai, setUp.human, new Never(), setUp.ruleRegistry)
        );
      }

      const negotiation = computerLed
          ? new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry)
          : opened(setUp),
        said = await lines(negotiation, setUp.human),
        denunciation = said.find(
          (line): line is Denunciation => line instanceof Denunciation
        );

      return {
        setUp,
        third,
        said: said.map((line) => line.key()),
        about: denunciation?.about() ?? null,
        credit: reputations.credit(setUp.human, third),
      };
    };

    const betrayed = await denounced(-2),
      weaker =
        strength(betrayed.setUp.dependencies, betrayed.setUp.human) <
        strength(betrayed.setUp.dependencies, betrayed.setUp.ai);

    expect(betrayed.said).include(
      weaker ? DIALOGUE.notoriousBig : DIALOGUE.notoriousSmall
    );
    expect(betrayed.about).equal(betrayed.third);
    // Held against them once: their credit goes up by 1.
    expect(betrayed.credit).equal(-1);
    // No welcome after a treaty.
    expect(betrayed.said.filter((key) => key.startsWith('civ2.welcome'))).eql(
      []
    );

    // At talks the person opens, it denounces them too, unless it holds a vendetta against them.
    expect((await denounced(-2, { computerLed: false })).about).not.equal(null);
    expect(
      (await denounced(-2, { computerLed: false, vendetta: true })).about
    ).equal(null);
    // Its own audience denounces them whatever it holds against them.
    expect((await denounced(-2, { vendetta: true })).about).not.equal(null);

    // Nothing betrayed: nothing said in the welcome's place.
    const clean = await denounced(0);

    expect(clean.about).equal(null);
    expect(
      clean.said.filter(
        (key) =>
          key.startsWith('civ2.notorious') || key.startsWith('civ2.welcome')
      )
    ).eql([]);
  });

  it("speaks of its nuclear weapons, and of the person's, after its greeting (`diplo_greet_emissary`, civ-clone/web-renderer#1945)", async (): Promise<void> => {
    const nuclear = { on: null, attack: 0, defence: 0, nuclear: true },
      // Its lines about nuclear weapons at its own audience and then at talks the person opens, and whether the person
      //  has shown it theirs. At its audience at peace, an exchange of advances to offer (accepted) is its business; at
      //  war, a ceasefire (declined).
      greeted = async (
        treaty: 'war' | 'peace',
        theirs: boolean,
        yours: boolean
      ) => {
        const peace = treaty === 'peace',
          setUp = meet(
            {
              units: yours ? [nuclear] : [],
              advances: peace ? [Bronze] : [],
            },
            {
              units: theirs ? [nuclear] : [],
              advances: peace ? [Wheel] : [],
            },
            treaty,
            40
          ),
          said = async (negotiation: Negotiation) =>
            (await lines(negotiation, setUp.human, !peace))
              .map((line) => line.key())
              .filter(
                (key) => key.includes('nuclear') || key.includes('nukes')
              );

        return {
          first: await said(
            new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry)
          ),
          shown: hasFlag(
            setUp.dependencies,
            setUp.human,
            setUp.ai,
            NUCLEAR_THREAT
          ),
          // Then talks the person opens, where it greets them too.
          second: await said(opened(setUp)),
        };
      };

    expect(await greeted('war', false, false)).eql({
      first: [],
      shown: false,
      second: [],
    });
    // Shown once, the person's nuclear weapons aren't mentioned again out of peace, and are at peace.
    expect(await greeted('war', false, true)).eql({
      first: [`${DIALOGUE.yourNukes}.1`],
      shown: true,
      second: [],
    });
    expect(await greeted('peace', false, true)).eql({
      first: [`${DIALOGUE.yourNukes}.1`],
      shown: true,
      second: [`${DIALOGUE.yourNukes}.1`],
    });
    expect((await greeted('peace', true, false)).first).eql([
      DIALOGUE.nuclearWeapons,
    ]);
    expect((await greeted('peace', true, true)).first).eql([
      DIALOGUE.nuclearWeapons,
      `${DIALOGUE.yourNukes}.2`,
    ]);
  });

  it('curses the Great Wall or the United Nations that holds back its aggression, short of an alliance (`:3884-3894`, civ-clone/web-renderer#1990)', async (): Promise<void> => {
    // An aggressor toward the person, at its own audience or at talks the person opens: what it says, with the person
    //  owning `wonders`.
    const cursed = async (
      wonders: (typeof GreatWall | typeof UnitedNations)[],
      treaty: 'peace' | 'alliance' = 'peace',
      computerLed = true
    ) => {
      const setUp = meet({ wonders }, {}, treaty, 40);

      setFlag(setUp.dependencies, setUp.ai, setUp.human, AGGRESSOR);

      return (
        await lines(
          computerLed
            ? new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry)
            : opened(setUp),
          setUp.human
        )
      )
        .map((line) => line.key())
        .filter((key) => key.startsWith('civ2.accursed'));
    };

    expect(await cursed([GreatWall])).eql([DIALOGUE.accursedWall]);
    expect(await cursed([UnitedNations])).eql([DIALOGUE.accursedUnitedNations]);
    // Both: the Great Wall's line.
    expect(await cursed([GreatWall, UnitedNations])).eql([
      DIALOGUE.accursedWall,
    ]);
    // Neither: its aggression isn't held back, so it has nothing to curse.
    expect(await cursed([])).eql([]);
    // An ally doesn't curse them.
    expect(await cursed([GreatWall], 'alliance')).eql([]);
    // At talks the person opens, it curses them too, as the original's emissary is then always received.
    expect(await cursed([GreatWall], 'peace', false)).eql([
      DIALOGUE.accursedWall,
    ]);
  });
});

describe('audiences asked for', (): void => {
  it('are kept in the treaty flags until the computer player opens its talks, not when the person does (civ-clone/web-renderer#1850)', async (): Promise<void> => {
    const setUp = meet({}, {}, 'peace', 40),
      emitted: unknown[][] = [];

    askAudience(setUp.dependencies, setUp.ai, setUp.human, {
      emit: (...args: unknown[]) => emitted.push(args),
    } as any);

    expect(emitted).eql([
      ['civ2-diplomacy:audience-due', setUp.ai, setUp.human],
    ]);
    expect(audiencesDue(setUp.dependencies, setUp.human)).eql([setUp.ai]);

    // Talks the person opens aren't the audience.
    await take(opened(setUp));

    expect(audiencesDue(setUp.dependencies, setUp.human)).eql([setUp.ai]);

    await take(new Negotiation(setUp.ai, setUp.human, setUp.ruleRegistry));

    expect(audiencesDue(setUp.dependencies, setUp.human)).eql([]);
  });

  it("aren't offered out of contact, and are dropped when the two meet again, however the contact was lost (civ-clone/web-renderer#1863)", (): void => {
    const setUp = meet({}, {}, 'peace', 40);

    askAudience(setUp.dependencies, setUp.ai, setUp.human, null);

    // Lost some way other than `loseContact`, which drops the mark itself.
    setUp.interactionRegistry
      .getByPlayers(setUp.ai, setUp.human)
      .filter((interaction) => interaction instanceof Contact)
      .forEach((contact) => setUp.interactionRegistry.unregister(contact));

    expect(audiencesDue(setUp.dependencies, setUp.human)).eql([]);

    makeContact(
      setUp.interactionRegistry,
      setUp.ai,
      setUp.human,
      setUp.ruleRegistry
    );

    expect(hasFlag(setUp.dependencies, setUp.ai, setUp.human, AUDIENCE_DUE))
      .false;
    expect(audiencesDue(setUp.dependencies, setUp.human)).eql([]);
  });

  it('are dropped when the two lose contact, not owed when they meet again (civ-clone/web-renderer#1862)', (): void => {
    const setUp = meet({}, {}, 'peace', 40);

    askAudience(setUp.dependencies, setUp.ai, setUp.human, null);
    loseContact(setUp.dependencies, setUp.ai, setUp.human);

    expect(audiencesDue(setUp.dependencies, setUp.human)).eql([]);
  });
});
