import { hold, meet } from './lib/talksEndings';
import { BROKEN, FIGHTING } from '../lib/flags';
import GreatWall from '@civ-clone/base-wonder-great-wall/GreatWall';
import UnitedNations from '@civ-clone/base-wonder-unitednations/UnitedNations';
import { expect } from 'chai';

// Treaties the person didn't agree to: those its own Senate makes it accept, at the table or by turning an emissary
//  away, and those the owner of the Great Wall or the United Nations signs over a refusal.

type Options = Parameters<typeof meet>[0];

describe('treaties nobody accepted', (): void => {
  const senate = (options: Options = {}) =>
      meet({
        treaty: 'war',
        ...options,
        person: { government: 'democracy', senate: [99, false] },
      }),
    // The person's legions stand outside the computer player's city.
    afraid: Options = {
      computer: {
        cities: [{ name: 'Ur', at: 21 }],
        units: [{ name: 'phalanx', at: 21, attack: 0 }],
      },
    };

  describe("at the table, by the person's Senate", (): void => {
    it('a ceasefire can only be accepted', async (): Promise<void> => {
      expect(await hold(senate(), 'computer', ['Accept', 'Terminate'])).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Accept (of Accept)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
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
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
        ],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('peace can only be accepted', async (): Promise<void> => {
      expect(
        await hold(senate({ feeling: 30, treaty: 'contact' }), 'computer', [
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Accept (of Accept)',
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
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('peace can be refused one time in two once a ceasefire was forced', async (): Promise<void> => {
      const warm = (chance: number) =>
        hold(senate({ chance: [0, chance], feeling: 0 }), 'computer', [
          'Accept',
          chance < 0.5 ? 'Decline' : 'Accept',
          'Terminate',
        ]);

      expect(await warm(0.49)).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Accept (of Accept)',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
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
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
        ],
        feelings: [],
        draws: 2,
        offered: [],
      });
      expect(await warm(0.5)).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Accept (of Accept)',
          'computer: OfferPeace',
          'person: Accept (of Accept)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['War by computer', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CEASEFIRE_LINGERS, CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: flags': [
            'EVER_MET',
            'CEASEFIRE_LINGERS, CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
          'diplomacy:declaration-expired Ceasefire computer',
          'player:declaration-expired computer Ceasefire computer',
          'player:declaration-expired person Ceasefire computer',
        ],
        feelings: [],
        draws: 2,
        offered: [],
      });
    });

    it('a Republic can refuse while its Senate is out of session, and not while it sits', async (): Promise<void> => {
      const republic = (sitting: boolean) =>
        hold(
          meet({
            person: { government: 'republic', senate: [99, sitting] },
            treaty: 'war',
          }),
          'computer'
        );

      expect((await republic(false)).offered).eql(['Accept', 'Decline']);
      expect((await republic(true)).offered).eql(['Accept']);
    });

    it("the United Nations' computer owner is free to be refused", async (): Promise<void> => {
      expect(
        (
          await hold(
            senate({ computer: { wonders: [UnitedNations] } }),
            'computer'
          )
        ).offered
      ).eql(['Accept', 'Decline']);
    });
  });

  describe('by turning its emissary away', (): void => {
    const turnedAway = { received: false },
      fought = {
        'computer person': FIGHTING | BROKEN,
        'person computer': FIGHTING | BROKEN,
      };

    it("a ceasefire, by the person's Senate, at war: the fighting and broken treaties are forgotten", async (): Promise<void> => {
      expect(
        await hold(senate({ flags: fought }), 'computer', [], turnedAway)
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.senate-forced-ceasefire',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'BROKEN, FIGHTING, EVER_MET',
            'MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'BROKEN, FIGHTING, EVER_MET',
            'MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
          'civ2-diplomacy:senate-forced-treaty person computer ceasefire',
        ],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });

    it("peace, by the person's Senate, with one that is afraid: the fighting and broken treaties are forgotten", async (): Promise<void> => {
      expect(
        await hold(
          meet({
            ...afraid,
            flags: fought,
            person: {
              government: 'democracy',
              senate: [99, false],
              units: [{ name: 'legion', at: 25, attack: 5 }],
            },
            treaty: 'war',
          }),
          'computer',
          [],
          turnedAway
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.senate-forced-peace',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['War by computer', 'Peace'],
          'person and computer: last contact': [80, 116],
          'person to computer: flags': [
            'BROKEN, FIGHTING, EVER_MET',
            'MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'BROKEN, FIGHTING, EVER_MET',
            'MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
          'civ2-diplomacy:senate-forced-treaty person computer peace',
        ],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });

    it('a ceasefire, by the computer player owning the Great Wall', async (): Promise<void> => {
      expect(
        await hold(
          meet({ computer: { wonders: [GreatWall] }, treaty: 'war' }),
          'computer',
          [],
          turnedAway
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.senate-forced-ceasefire',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
          'civ2-diplomacy:senate-forced-treaty person computer ceasefire',
        ],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });

    it('none with no Senate: the war goes on', async (): Promise<void> => {
      expect(
        await hold(meet({ treaty: 'war' }), 'computer', [], turnedAway)
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Decline (of Accept, Decline)',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });

    it('none while a Senate stands aside', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            person: { government: 'democracy', senate: [14, false] },
            reputations: { computer: 1 },
            treaty: 'war',
          }),
          'computer',
          [],
          turnedAway
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Decline (of Accept, Decline)',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });

    it('none when it is at war with a notorious person it bears a grudge', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            person: { government: 'democracy', senate: [99, false] },
            computer: { units: [{ name: 'phalanx', at: 21 }] },
            reputations: { person: 7 },
            treaty: 'war',
            vendettas: ['computer person'],
          }),
          'computer',
          [],
          turnedAway
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Decline (of Accept, Decline)',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });
  });

  describe("over the person's refusal, by the owner of the Great Wall or the United Nations", (): void => {
    it('a ceasefire', async (): Promise<void> => {
      expect(
        await hold(
          meet({ computer: { wonders: [UnitedNations] }, treaty: 'war' }),
          'computer',
          ['Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
          'person: Decline (of Accept, Decline)',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['War by computer', 'Ceasefire'],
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
          'diplomacy:declaration-expired War computer',
          'player:declaration-expired computer War computer',
          'player:declaration-expired person War computer',
          'civ2-diplomacy:refusal-overruled computer person OfferCeasefire',
        ],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('peace', async (): Promise<void> => {
      expect(
        await hold(
          meet({ computer: { wonders: [GreatWall] }, feeling: 30 }),
          'computer',
          ['Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Accept (of Accept, Decline)',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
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
        events: ['civ2-diplomacy:refusal-overruled computer person OfferPeace'],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });
  });
});
