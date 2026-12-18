import { AGGRESSOR, INCIDENT, WITHDRAWAL_DEMANDED } from '../lib/flags';
import { Alphabet, Bronze, Wheel } from './lib/position';
import { Computers, Writing } from '@civ-clone/civ2-science/Advances';
import { hold, meet } from './lib/talksEndings';
import { expect } from 'chai';

// Everything the computer player raises at its own audience, accepted and refused by the person, with everything it
//  leaves changed.

type Options = Parameters<typeof meet>[0];

describe("the computer player's business", (): void => {
  describe('a call for help from an ally', (): void => {
    const calling = (options: Options = {}) =>
        meet({
          callsForHelpAgainst: 'third',
          treaties: { 'computer third': 'war' },
          treaty: 'alliance',
          ...options,
          others: { third: {}, ...options!.others },
        }),
      // Its enemy stands outside its city, so it would pay.
      paying = (options: Options = {}) =>
        calling({
          ...options,
          computer: {
            cities: [{ name: 'Ur', at: 21 }],
            gold: 1000,
            units: [{ name: 'phalanx', at: 21, defence: 3 }],
          },
          others: {
            third: { units: [{ name: 'elephant', at: 25, attack: 6 }] },
          },
        });

    it('answered: the person goes to war', async (): Promise<void> => {
      expect(
        await hold(calling(), 'computer', ['Accept', 'Decline', 'Terminate'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 35],
          'computer to person: patience spent': [0, 1],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: call for help against': ['third', 'nobody'],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:war-declared person third'],
        offered: [],
      });
    });

    // As it is today: the help given, its enemy is still the first thing on its mind.
    it('answered, and asked for again at once: the war is declared a second time', async (): Promise<void> => {
      expect(
        await hold(calling(), 'computer', ['Accept', 'Accept', 'Terminate'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 30],
          'computer to person: credit': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: call for help against': ['third', 'nobody'],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: [
          'civ2-diplomacy:war-declared person third',
          'civ2-diplomacy:war-declared person third',
        ],
        offered: [],
      });
    });

    it("answered against a player at peace with the person: the person's word is broken, and it is 15 warmer", async (): Promise<void> => {
      expect(
        await hold(
          calling({
            treaties: { 'computer third': 'war', 'person third': 'peace' },
          }),
          'computer',
          ['Accept', 'Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person: reputation': [0, 1],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'Peace',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 25],
          'computer to person: patience spent': [0, 1],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: call for help against': ['third', 'nobody'],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired Peace person',
          'player:declaration-expired person Peace person',
          'player:declaration-expired third Peace person',
          'civ2-diplomacy:war-declared person third',
        ],
        offered: [],
      });
    });

    it('refused by a person it was warm to, with nothing to pay: 100 colder, then asked again, and the alliance ends all the same', async (): Promise<void> => {
      expect(await hold(calling(), 'computer', ['Decline', 'Decline'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.ally-dismissed',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Alliance, Peace', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 100],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: call for help against': ['third', 'nobody'],
        },
        events: [
          'diplomacy:declaration-expired Alliance computer',
          'player:declaration-expired computer Alliance computer',
          'player:declaration-expired person Alliance computer',
          'civ2-diplomacy:alliance-cancelled computer person',
        ],
        offered: [],
      });
    });

    it('refused by a person it was cold to, with nothing to pay: the alliance ends at once', async (): Promise<void> => {
      expect(await hold(calling({ feeling: 76 }), 'computer', ['Decline'])).eql(
        {
          steps: [
            'computer: Initiate',
            'person: Accept (of Accept, Decline)',
            'computer: says civ2.greeting.0',
            'computer: JoinWar third',
            'person: Decline (of Decline, Accept)',
            'computer: says civ2.help-refused',
            'computer: Terminate',
          ],
          changes: {
            'person and computer: declarations': ['Alliance, Peace', 'Peace'],
            'person and computer: last contact': [80, 100],
            'person to computer: flags': [
              'EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
            'computer to person: patience spent': [0, 1],
            'computer to person: flags': [
              'EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
            'computer to person: call for help against': ['third', 'nobody'],
          },
          events: [
            'diplomacy:declaration-expired Alliance computer',
            'player:declaration-expired computer Alliance computer',
            'player:declaration-expired person Alliance computer',
            'civ2-diplomacy:alliance-cancelled computer person',
          ],
          offered: [],
        }
      );
    });

    it('answered at once: no payment', async (): Promise<void> => {
      expect(
        await hold(paying(), 'computer', ['Accept', 'Decline', 'Terminate'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 35],
          'computer to person: patience spent': [0, 1],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: call for help against': ['third', 'nobody'],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:war-declared person third'],
        offered: [],
      });
    });

    it('answered for a payment: the gold, and the war', async (): Promise<void> => {
      expect(
        await hold(paying(), 'computer', [
          'Decline',
          'Accept',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Gift 150 gold',
          'person: Accept (of Accept, Decline)',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [0, 150],
          'computer: gold': [1000, 850],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 35],
          'computer to person: patience spent': [0, 1],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: call for help against': ['third', 'nobody'],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:war-declared person third'],
        offered: [],
      });
    });

    it('its payment refused too, when it was warm: 100 colder, then asked again, and the alliance ends all the same', async (): Promise<void> => {
      expect(
        await hold(paying(), 'computer', ['Decline', 'Decline', 'Decline'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Gift 150 gold',
          'person: Decline (of Accept, Decline)',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.ally-dismissed',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Alliance, Peace', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 100],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: call for help against': ['third', 'nobody'],
        },
        events: [
          'diplomacy:declaration-expired Alliance computer',
          'player:declaration-expired computer Alliance computer',
          'player:declaration-expired person Alliance computer',
          'civ2-diplomacy:alliance-cancelled computer person',
        ],
        offered: [],
      });
    });

    it('its payment refused too, when it was cold: the alliance ends at once', async (): Promise<void> => {
      expect(
        await hold(paying({ feeling: 76 }), 'computer', ['Decline', 'Decline'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Gift 150 gold',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.help-refused',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Alliance, Peace', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: call for help against': ['third', 'nobody'],
        },
        events: [
          'diplomacy:declaration-expired Alliance computer',
          'player:declaration-expired computer Alliance computer',
          'player:declaration-expired person Alliance computer',
          'civ2-diplomacy:alliance-cancelled computer person',
        ],
        offered: [],
      });
    });
  });

  describe('a demand that units leave its land', (): void => {
    const trespassed = (person: NonNullable<Options>['person'] = {}) =>
      meet({
        chance: 0.5,
        flags: { 'computer person': WITHDRAWAL_DEMANDED },
        intruders: ['legion', 'settlers'],
        person: {
          cities: [
            { name: 'Rome', at: 1 },
            { name: 'Cumae', at: 29 },
          ],
          units: [
            { name: 'legion', at: 22 },
            { name: 'settlers', at: 5 },
            { name: 'horsemen', at: 23 },
          ],
          ...person,
        },
        treaty: 'peace',
      });

    it('agreed: the units it counted go to their nearest cities, and no others', async (): Promise<void> => {
      expect(await hold(trespassed(), 'computer', ['Accept', 'Terminate'])).eql(
        {
          steps: [
            'computer: Initiate',
            'person: Accept (of Accept, Decline)',
            'computer: says civ2.greeting.2',
            'computer: DemandWithdrawal',
            'person: Accept (of Decline, Accept)',
            'computer: says civ2.welcome-peace',
            'person: Terminate',
          ],
          changes: {
            'unit legion': ["person's at 22, with orders", "person's at 29"],
            'unit settlers': ["person's at 5, with orders", "person's at 1"],
            'person and computer: last contact': [80, 100],
            'person to computer: flags': [
              'EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
            'computer to person: flags': [
              'WITHDRAWAL_DEMANDED, EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
          },
          events: ['unit:looks legion 29', 'unit:looks settlers 1'],
          offered: [],
        }
      );
    });

    it('refused: the person is made to declare war', async (): Promise<void> => {
      expect(await hold(trespassed(), 'computer', ['Decline'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.2',
          'computer: DemandWithdrawal',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.violators-refused',
          'computer: Terminate',
        ],
        changes: {
          'person: reputation': [0, 1],
          'person and computer: declarations': [
            'Peace',
            'Vendetta by computer, War by person',
          ],
          'person and computer: last contact': [80, 100],
          'person to computer: attitude': [25, 100],
          'person to computer: credit': [0, -1],
          'person to computer: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 100],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'WITHDRAWAL_DEMANDED, EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired Peace person',
          'player:declaration-expired computer Peace person',
          'player:declaration-expired person Peace person',
          'civ2-diplomacy:war-declared person computer',
        ],
        offered: [],
      });
    });

    it("refused under a Democracy: its Senate's scandal too", async (): Promise<void> => {
      expect(
        await hold(trespassed({ government: 'democracy' }), 'computer', [
          'Decline',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.2',
          'computer: DemandWithdrawal',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.violators-refused',
          'computer: Terminate',
        ],
        changes: {
          'person: reputation': [0, 1],
          'person and computer: declarations': [
            'Peace',
            'Vendetta by computer, War by person',
          ],
          'person and computer: last contact': [80, 100],
          'person to computer: attitude': [25, 100],
          'person to computer: credit': [0, -1],
          'person to computer: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 100],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'WITHDRAWAL_DEMANDED, EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'senate:scandal person computer',
          'diplomacy:declaration-expired Peace person',
          'player:declaration-expired computer Peace person',
          'player:declaration-expired person Peace person',
          'civ2-diplomacy:war-declared person computer',
        ],
        offered: [],
      });
    });
  });

  describe('an exchange of advances', (): void => {
    const trading = (options: Options = {}) =>
      meet({
        computer: { advances: [Wheel, Alphabet] },
        person: { advances: [Bronze, Writing] },
        treaty: 'alliance',
        ...options,
      });

    it('agreed: the person picks an advance, and it offers another', async (): Promise<void> => {
      expect(
        await hold(trading({ picks: Alphabet }), 'computer', [
          'Accept',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: ExchangeKnowledge Alphabet',
          'person: Accept (of Decline, Accept)',
          'person picks from Wheel, Alphabet',
          'computer: ExchangeKnowledge Wheel',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person: advances': ['Bronze, Writing', 'Bronze, Writing, Alphabet'],
          'computer: advances': ['Wheel, Alphabet', 'Wheel, Alphabet, Writing'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 32],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('agreed until there is nothing left to exchange', async (): Promise<void> => {
      expect(
        await hold(trading(), 'computer', ['Accept', 'Accept', 'Terminate'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: ExchangeKnowledge Alphabet',
          'person: Accept (of Decline, Accept)',
          'person picks from Wheel, Alphabet',
          'computer: ExchangeKnowledge Alphabet',
          'person: Accept (of Decline, Accept)',
          'person picks from Alphabet',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person: advances': [
            'Bronze, Writing',
            'Bronze, Writing, Wheel, Alphabet',
          ],
          'computer: advances': [
            'Wheel, Alphabet',
            'Wheel, Alphabet, Writing, Bronze',
          ],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 30],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('refused: nothing changes hands, and it is not offered again', async (): Promise<void> => {
      expect(await hold(trading(), 'computer', ['Decline', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: ExchangeKnowledge Alphabet',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });
  });

  describe('a call to war on its enemy', (): void => {
    const calling = (options: Options = {}) =>
      meet({
        feelings: { 'computer third': 60 },
        others: { third: {} },
        treaty: 'peace',
        ...options,
      });

    it('answered: the person goes to war', async (): Promise<void> => {
      expect(await hold(calling(), 'computer', ['Accept', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: says civ2.welcome-peace',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 35],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:war-declared person third'],
        offered: [],
      });
    });

    it('answered one time in two renews the ceasefire its audience ended', async (): Promise<void> => {
      const renewing = (chance: number) =>
        hold(calling({ chance, treaty: 'ceasefire' }), 'computer', [
          'Accept',
          'Decline',
          'Terminate',
        ]);

      expect(await renewing(0.49)).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.1',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.welcome',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 35],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired Ceasefire computer',
          'player:declaration-expired computer Ceasefire computer',
          'player:declaration-expired person Ceasefire computer',
          'civ2-diplomacy:war-declared person third',
        ],
        offered: [],
      });
      expect(await renewing(0.5)).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.2',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.welcome',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Ceasefire', 'none'],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 35],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired Ceasefire computer',
          'player:declaration-expired computer Ceasefire computer',
          'player:declaration-expired person Ceasefire computer',
          'civ2-diplomacy:war-declared person third',
          'civ2-diplomacy:ceasefire-expired computer person',
        ],
        offered: [],
      });
    });

    it('refused: 5 colder, for 1 of its patience', async (): Promise<void> => {
      expect(await hold(calling(), 'computer', ['Decline', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.welcome-peace',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 45],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('answered by an ally', async (): Promise<void> => {
      expect(
        await hold(calling({ treaty: 'alliance' }), 'computer', [
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 35],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:war-declared person third'],
        offered: [],
      });
    });

    it('refused by an ally: no colder', async (): Promise<void> => {
      expect(
        await hold(calling({ treaty: 'alliance' }), 'computer', [
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('refused by an ally of ill repute: it demands an advance instead', async (): Promise<void> => {
      expect(
        await hold(
          calling({
            person: { advances: [Bronze] },
            reputations: { person: 5 },
            treaty: 'alliance',
          }),
          'computer',
          ['Decline', 'Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: DemandTribute Bronze',
          'person: Accept (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Bronze'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 39],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });
  });

  describe('tribute', (): void => {
    // Its army stands on the person's land.
    const threatening = (options: Options = {}) =>
      meet({
        computer: { units: [{ name: 'elephant', at: 8, attack: 60 }] },
        ...options,
        person: {
          gold: 1000,
          units: [{ name: 'phalanx', at: 1, attack: 0 }],
          ...options!.person,
        },
      });

    it('in gold, paid: warmer, and it threatens no more', async (): Promise<void> => {
      expect(
        await hold(threatening(), 'computer', ['Accept', 'Accept', 'Terminate'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute 50 gold',
          'person: Accept (of Decline, Accept)',
          'computer: OfferPeace',
          'person: Accept (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [1000, 950],
          'computer: gold': [0, 50],
          'person and computer: declarations': ['none', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 35],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    it('in gold, paid under a ceasefire: the ceasefire its audience ended is renewed', async (): Promise<void> => {
      expect(
        await hold(threatening({ treaty: 'ceasefire' }), 'computer', [
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute 50 gold',
          'person: Accept (of Decline, Accept)',
          'computer: says civ2.welcome',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [1000, 950],
          'computer: gold': [0, 50],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 35],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired Ceasefire computer',
          'player:declaration-expired computer Ceasefire computer',
          'player:declaration-expired person Ceasefire computer',
        ],
        offered: [],
      });
    });

    it('in gold, refused: it declares war', async (): Promise<void> => {
      expect(await hold(threatening(), 'computer', ['Decline'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute 50 gold',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['none', 'War by computer'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 75],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    it('in gold, refused at peace: it breaks the peace', async (): Promise<void> => {
      expect(
        await hold(threatening({ treaty: 'peace' }), 'computer', ['Decline'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute 50 gold',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'War by computer'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 75],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired Peace computer',
          'player:declaration-expired computer Peace computer',
          'player:declaration-expired person Peace computer',
        ],
        offered: [],
      });
    });

    it('in gold, from an ally: at most half of what it has, and dismissed when it refuses', async (): Promise<void> => {
      const ally = (script: string[]) =>
        hold(
          threatening({
            computer: {
              units: [{ name: 'elephant', at: 8, attack: 400 }],
            },
            feeling: 60,
            person: { gold: 400 },
            treaty: 'alliance',
          }),
          'computer',
          script
        );

      expect(await ally(['Accept', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute 200 gold',
          'person: Accept (of Decline, Accept)',
          'computer: says civ2.welcome-ally',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [400, 200],
          'computer: gold': [0, 200],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [60, 47],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
      expect(await ally(['Decline'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute 200 gold',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.ally-dismissed',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Alliance, Peace', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired Alliance computer',
          'player:declaration-expired computer Alliance computer',
          'player:declaration-expired person Alliance computer',
          'civ2-diplomacy:alliance-cancelled computer person',
        ],
        offered: [],
      });
    });

    it('in gold, not asked of an ally that knows more and has less', async (): Promise<void> => {
      expect(
        await hold(
          threatening({
            computer: {
              gold: 1000,
              rank: 1,
              units: [{ name: 'elephant', at: 8, attack: 400 }],
            },
            feeling: 40,
            person: { advances: [Bronze], gold: 400 },
            treaty: 'alliance',
          }),
          'computer'
        )
      ).eql({
        steps: ['computer: Initiate', 'computer: Terminate'],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('in gold, paid after a call to war was refused: the patience that cost is forgiven', async (): Promise<void> => {
      expect(
        await hold(
          threatening({
            feelings: { 'computer third': 60 },
            others: { third: {} },
          }),
          'computer',
          ['Decline', 'Accept', 'Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: DemandTribute 50 gold',
          'person: Accept (of Decline, Accept)',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.welcome',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [1000, 950],
          'computer: gold': [0, 50],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    const demanding = (options: Options = {}) =>
      meet({
        person: { advances: [Computers, Bronze] },
        treaty: 'peace',
        ...options,
      });

    it('in an advance, given', async (): Promise<void> => {
      expect(await hold(demanding(), 'computer', ['Accept', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Computers',
          'person: Accept (of Decline, Accept)',
          'computer: says civ2.welcome-peace',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Computers'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 34],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('in an advance, refused', async (): Promise<void> => {
      expect(await hold(demanding(), 'computer', ['Decline', 'Terminate'])).eql(
        {
          steps: [
            'computer: Initiate',
            'person: Accept (of Accept, Decline)',
            'computer: says civ2.greeting.0',
            'computer: DemandTribute Computers',
            'person: Decline (of Decline, Accept)',
            'computer: says civ2.attitude-peace',
            'person: Terminate',
          ],
          changes: {
            'person and computer: last contact': [80, 100],
            'person to computer: flags': [
              'EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
            'computer to person: flags': [
              'EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
          },
          events: [],
          offered: [],
        }
      );
    });

    it('in an advance, given under a ceasefire: the ceasefire its audience ended is renewed', async (): Promise<void> => {
      expect(
        await hold(demanding({ treaty: 'ceasefire' }), 'computer', [
          'Accept',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Computers',
          'person: Accept (of Decline, Accept)',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.welcome',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Computers'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 34],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired Ceasefire computer',
          'player:declaration-expired computer Ceasefire computer',
          'player:declaration-expired person Ceasefire computer',
        ],
        offered: [],
      });
    });

    it('in an advance, refused by an ally: its reputation and 2 more colder, for 1 of its patience', async (): Promise<void> => {
      expect(
        await hold(
          demanding({
            feeling: 70,
            reputations: { person: 1 },
            treaty: 'alliance',
          }),
          'computer',
          ['Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Computers',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-ally',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [70, 73],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    const besieging = (advances = [Computers, Bronze, Wheel]) =>
      threatening({
        computer: { units: [{ name: 'elephant', at: 3, attack: 60 }] },
        person: {
          advances,
          cities: [{ name: 'Rome', at: 1 }],
          gold: 0,
        },
        treaty: 'peace',
      });

    // As it is today: it means to ask for a second advance and never does, so it counts itself unpaid.
    it('in an advance, given with its army near a city and more to give: it declares war all the same', async (): Promise<void> => {
      expect(await hold(besieging(), 'computer', ['Accept'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Computers',
          'person: Accept (of Decline, Accept)',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Computers'],
          'person and computer: declarations': ['Peace', 'War by computer'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 75],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired Peace computer',
          'player:declaration-expired computer Peace computer',
          'player:declaration-expired person Peace computer',
        ],
        offered: [],
      });
    });

    it('in an advance, refused with its army near a city: it declares war', async (): Promise<void> => {
      expect(await hold(besieging(), 'computer', ['Decline'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Computers',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'War by computer'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 75],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired Peace computer',
          'player:declaration-expired computer Peace computer',
          'player:declaration-expired person Peace computer',
        ],
        offered: [],
      });
    });

    it('in the only advance the person has to give, with its army near a city: one is enough', async (): Promise<void> => {
      expect(
        await hold(besieging([Bronze]), 'computer', ['Accept', 'Terminate'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Bronze',
          'person: Accept (of Decline, Accept)',
          'computer: says civ2.welcome-peace',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Bronze'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 39],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });
  });

  describe('a threat', (): void => {
    it('from one that has never met the person', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { units: [{ name: 'elephant', at: 8, attack: 60 }] },
            met: null,
            person: { units: [{ name: 'phalanx', at: 1, attack: 0 }] },
          }),
          'computer'
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['none', 'War by computer'],
          'person and computer: last contact': [-1, 100],
          'person to computer: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 75],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    it('over an incident', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { units: [{ name: 'elephant', at: 8, attack: 400 }] },
            flags: { 'computer person': INCIDENT, 'person computer': INCIDENT },
            person: { units: [{ name: 'phalanx', at: 1, attack: 0 }] },
            treaty: 'peace',
          }),
          'computer'
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'War by computer'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'INCIDENT, EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 75],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'INCIDENT, EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired Peace computer',
          'player:declaration-expired computer Peace computer',
          'player:declaration-expired person Peace computer',
        ],
        offered: [],
      });
    });

    it('at talks the person opens', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { units: [{ name: 'elephant', at: 8, attack: 60 }] },
            person: { units: [{ name: 'phalanx', at: 1, attack: 0 }] },
          }),
          'person'
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['none', 'War by computer'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 75],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    it('over an advance refused by a person it had lost contact with: never from a Democracy, one time in two from a Republic', async (): Promise<void> => {
      const stranger = (
        government: 'republic' | 'democracy' | undefined,
        chance: number
      ) =>
        hold(
          meet({
            chance,
            computer: { government },
            contact: false,
            feeling: 70,
            person: { advances: [Bronze] },
          }),
          'computer',
          ['Decline']
        );

      expect(await stranger(undefined, 0.5)).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.2',
          'computer: DemandTribute Bronze',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['none', 'War by computer'],
          'person and computer: contacts': [0, 1],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'RECENT_CONTACT, CHANGED_THIS_TURN, WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [70, 75],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'RECENT_CONTACT, CHANGED_THIS_TURN, WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
      expect((await stranger('democracy', 0)).steps).eql([
        'computer: Initiate',
        'person: Accept (of Accept, Decline)',
        'computer: says civ2.greeting.0',
        'computer: DemandTribute Bronze',
        'person: Decline (of Decline, Accept)',
        'computer: OfferPeace',
      ]);
      expect((await stranger('republic', 0.49)).steps).eql([
        'computer: Initiate',
        'person: Accept (of Accept, Decline)',
        'computer: says civ2.greeting.1',
        'computer: DemandTribute Bronze',
        'person: Decline (of Decline, Accept)',
        'computer: says civ2.war',
        'computer: Terminate',
      ]);
      expect((await stranger('republic', 0.5)).steps).eql([
        'computer: Initiate',
        'person: Accept (of Accept, Decline)',
        'computer: says civ2.greeting.2',
        'computer: DemandTribute Bronze',
        'person: Decline (of Decline, Accept)',
        'computer: OfferPeace',
      ]);
    });

    it('not made, when it only thinks of it: it ends the talks without a word', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { units: [{ name: 'elephant', at: 8, attack: 60 }] },
            person: { units: [{ name: 'phalanx', at: 1, attack: 0 }] },
            treaty: 'peace',
          }),
          'computer'
        )
      ).eql({
        steps: ['computer: Initiate', 'computer: Terminate'],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });
  });

  it('an ally dismissed for its coldness: peace, and both sides go home', async (): Promise<void> => {
    expect(
      await hold(
        meet({
          computer: {
            cities: [{ name: 'Ur', at: 29 }],
            units: [{ name: 'horsemen', at: 4, attack: 0 }],
          },
          feeling: 80,
          person: {
            cities: [{ name: 'Rome', at: 1 }],
            units: [{ name: 'legion', at: 27, attack: 0 }],
          },
          treaty: 'alliance',
        }),
        'computer'
      )
    ).eql({
      steps: [
        'computer: Initiate',
        'person: Accept (of Accept, Decline)',
        'computer: says civ2.greeting.0',
        'computer: says civ2.ally-dismissed',
        'computer: Terminate',
      ],
      changes: {
        'unit legion': ["person's at 27, with orders", "person's at 1"],
        'unit horsemen': ["computer's at 4, with orders", "computer's at 29"],
        'person and computer: declarations': ['Alliance, Peace', 'Peace'],
        'person and computer: last contact': [80, 100],
        'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        'computer to person: patience spent': [0, 1],
        'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
      },
      events: [
        'diplomacy:declaration-expired Alliance computer',
        'player:declaration-expired computer Alliance computer',
        'player:declaration-expired person Alliance computer',
        'unit:looks horsemen 29',
        'unit:looks legion 1',
        'civ2-diplomacy:alliance-cancelled computer person',
      ],
      offered: [],
    });
  });

  describe('an alliance', (): void => {
    // Two players rank above them both.
    const humble = (options: Options = {}) =>
        meet({
          feeling: 20,
          others: { third: { rank: 9 }, fourth: { rank: 8 } },
          treaty: 'peace',
          ...options,
        }),
      late = { turn: 201, met: 180 };

    it('agreed', async (): Promise<void> => {
      expect(await hold(humble(), 'computer', ['Accept', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: ProposeAlliance',
          'person: Accept (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [20, 0],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('refused: no colder, and it gives no welcome', async (): Promise<void> => {
      expect(await hold(humble(), 'computer', ['Decline', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: ProposeAlliance',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.welcome-peace',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('for a war on the strongest, agreed: the person alone goes to war, allied', async (): Promise<void> => {
      expect(await hold(humble(late), 'computer', ['Accept', 'Terminate'])).eql(
        {
          steps: [
            'computer: Initiate',
            'person: Accept (of Accept, Decline)',
            'computer: says civ2.greeting.0',
            'computer: JoinWar fourth',
            'person: Accept (of Decline, Accept)',
            'person: Terminate',
          ],
          changes: {
            'person and computer: declarations': ['Peace', 'Alliance, Peace'],
            'person and computer: last contact': [180, 201],
            'person and fourth: declarations': [
              'none',
              'Vendetta by fourth, War by person',
            ],
            'person and fourth: last contact': [180, 201],
            'person to computer: flags': [
              'EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
            'person to fourth: flags': [
              'EVER_MET',
              'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
            ],
            'computer to person: attitude': [20, 0],
            'computer to person: credit': [0, 1],
            'computer to person: flags': [
              'EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
            'computer to fourth: flags': [
              'EVER_MET',
              'AGGRESSOR, AGGRESSOR_LONG, EVER_MET',
            ],
            'fourth to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
          },
          events: ['civ2-diplomacy:war-declared person fourth'],
          offered: [],
        }
      );
    });

    it('for a war on the strongest, refused: 10 colder, not allied, and it gives no welcome', async (): Promise<void> => {
      expect(
        await hold(humble(late), 'computer', ['Decline', 'Terminate'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar fourth',
          'person: Decline (of Decline, Accept)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [180, 201],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [20, 30],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('for a war on the strongest, refused when it is warm and fears the person: allied all the same', async (): Promise<void> => {
      const afraid = (feeling: number) =>
        hold(
          humble({
            ...late,
            computer: {
              cities: [{ name: 'Ur', at: 21 }],
              units: [{ name: 'phalanx', at: 21, attack: 0, defence: 3 }],
            },
            feeling,
            person: {
              units: [{ name: 'legion', at: 25, attack: 4 }],
            },
          }),
          'computer',
          ['Decline', 'Terminate']
        );

      expect(await afraid(15)).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: JoinWar fourth',
          'person: Decline (of Decline, Accept)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [180, 201],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [15, 10],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
      expect((await afraid(16)).changes).eql({
        'person and computer: last contact': [180, 201],
        'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        'computer to person: attitude': [16, 26],
        'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
      });
    });
  });

  describe('peace', (): void => {
    const warm = (options: Options = {}) => meet({ feeling: 30, ...options });

    it('agreed', async (): Promise<void> => {
      expect(await hold(warm(), 'computer', ['Accept', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Accept (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['none', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    it('agreed after a ceasefire: its audience ended that already', async (): Promise<void> => {
      expect(
        await hold(warm({ treaty: 'ceasefire' }), 'computer', [
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Accept (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Ceasefire', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired Ceasefire computer',
          'player:declaration-expired computer Ceasefire computer',
          'player:declaration-expired person Ceasefire computer',
        ],
        offered: [],
      });
    });

    it('refused', async (): Promise<void> => {
      expect(await hold(warm(), 'computer', ['Decline', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.welcome',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    // The person's legions stand outside its city.
    const afraid = () =>
      warm({
        computer: {
          advances: [Wheel],
          cities: [{ name: 'Ur', at: 21 }],
          gold: 1000,
          units: [{ name: 'phalanx', at: 21, attack: 0 }],
        },
        person: { units: [{ name: 'legion', at: 25, attack: 5 }] },
      });

    it('refused, and then agreed for gold', async (): Promise<void> => {
      expect(
        await hold(afraid(), 'computer', ['Decline', 'Accept', 'Terminate'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 300 gold',
          'person: Accept (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [0, 300],
          'computer: gold': [1000, 700],
          'person and computer: declarations': ['none', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    it('refused, gold and all: it has nothing more to offer', async (): Promise<void> => {
      expect(
        await hold(afraid(), 'computer', ['Decline', 'Decline', 'Terminate'])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 300 gold',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.welcome',
          'person: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });
  });

  describe('a ceasefire', (): void => {
    const fighting = (options: Options = {}) =>
        meet({ treaty: 'war', ...options }),
      // Afraid of the person's legions: it would give an advance, then gold, then everything it has.
      afraid = (options: Options = {}) =>
        fighting({
          ...options,
          computer: {
            advances: [Wheel, Writing],
            cities: [{ name: 'Ur', at: 21 }],
            gold: 1000,
            units: [{ name: 'phalanx', at: 21, attack: 0 }],
            ...options!.computer,
          },
          person: { units: [{ name: 'legion', at: 25, attack: 5 }] },
        });

    it('agreed: the war ends, and nobody is the aggressor', async (): Promise<void> => {
      expect(
        await hold(
          fighting({
            feeling: 60,
            flags: {
              'person computer': AGGRESSOR,
              'third person': AGGRESSOR,
            },
            others: { third: {} },
          }),
          'computer',
          ['Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Accept (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'AGGRESSOR, EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [60, 50],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'third to person: flags': ['AGGRESSOR, EVER_MET', 'EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
        ],
        offered: [],
      });
    });

    it('refused: the war goes on', async (): Promise<void> => {
      expect(await hold(fighting(), 'computer', ['Decline'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.war-continues',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('refused, and then agreed for an advance', async (): Promise<void> => {
      expect(
        await hold(afraid(), 'computer', [
          'Decline',
          'Accept',
          'Decline',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Decline (of Accept, Decline)',
          'computer: Gift Writing',
          'person: Accept (of Accept, Decline)',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 300 gold',
          'person: Decline (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person: advances': ['none', 'Writing'],
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
        ],
        offered: [],
      });
    });

    it('refused, and then agreed for gold', async (): Promise<void> => {
      expect(
        await hold(afraid(), 'computer', [
          'Decline',
          'Decline',
          'Accept',
          'Decline',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Decline (of Accept, Decline)',
          'computer: Gift Writing',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 300 gold',
          'person: Accept (of Accept, Decline)',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 300 gold',
          'person: Decline (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [0, 300],
          'computer: gold': [1000, 700],
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
        ],
        offered: [],
      });
    });

    it('refused, and then agreed for everything it has, down to its last city', async (): Promise<void> => {
      expect(
        await hold(afraid(), 'computer', [
          'Decline',
          'Decline',
          'Decline',
          'Accept',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Decline (of Accept, Decline)',
          'computer: Gift Writing',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 300 gold',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 1000 gold',
          'person: Accept (of Accept, Decline)',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [0, 1000],
          'person: advances': ['none', 'Wheel, Writing'],
          'computer: gold': [1000, 0],
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
        ],
        offered: [],
      });
    });

    it('refused, whatever it offers: the war goes on', async (): Promise<void> => {
      expect(
        await hold(afraid(), 'computer', [
          'Decline',
          'Decline',
          'Decline',
          'Decline',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Decline (of Accept, Decline)',
          'computer: Gift Writing',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 300 gold',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 1000 gold',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.war-continues',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('refused by a person of ill repute: one time in four it offers more', async (): Promise<void> => {
      const distrustful = (chance: number) =>
        hold(
          afraid({
            chance,
            computer: { advances: [] },
            reputations: { person: 3 },
          }),
          'computer',
          chance < 0.25
            ? ['Decline', 'Accept', 'Decline', 'Terminate']
            : ['Decline']
        );

      expect(await distrustful(0.24)).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 1000 gold',
          'person: Accept (of Accept, Decline)',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [0, 1000],
          'computer: gold': [1000, 0],
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
        ],
        offered: [],
      });
      expect(await distrustful(0.25)).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.1',
          'computer: OfferCeasefire',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.war-continues',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });
  });
});
