import {
  AGGRESSOR,
  BROKEN,
  CEASEFIRE_LINGERS,
  CITY_CAPTURED,
  HOSTILE_INTENT,
  INCIDENT,
  MET_THIS_TURN,
  TRIBUTE,
  WAR_THIS_TURN,
} from '../lib/flags';
import { Bronze, Wheel } from './lib/position';
import { hold, meet } from './lib/talksEndings';
import EiffelTower from '@civ-clone/base-wonder-eiffeltower/EiffelTower';
import { Writing } from '@civ-clone/civ2-science/Advances';
import { expect } from 'chai';

// How the talks themselves end, and what their end does whatever was said: patience, contact, an embassy and the marks
//  the two keep about each other. What each proposal does is in the other `endings` tests.

type Options = Parameters<typeof meet>[0];

describe('the end of the talks', (): void => {
  describe('left at once', (): void => {
    it('by the person, at talks they opened: no patience spent', async (): Promise<void> => {
      expect(await hold(meet(), 'person', ['Terminate'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it("by the person, at the computer player's audience: its patience starts afresh, and they last met now", async (): Promise<void> => {
      expect(
        await hold(meet({ contact: false, spent: 5 }), 'computer', [
          'Decline',
          'Terminate',
        ])
      ).eql({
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
          'person and computer: contacts': [0, 1],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'RECENT_CONTACT, CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [5, 0],
          'computer to person: flags': [
            'EVER_MET',
            'RECENT_CONTACT, CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('by a computer player with nothing to say: no emissary, but 1 of its patience', async (): Promise<void> => {
      expect(await hold(meet({ spent: 5, treaty: 'peace' }), 'computer')).eql({
        steps: ['computer: Initiate', 'computer: Terminate'],
        changes: {
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [5, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });

    it('by a person turning its emissary away', async (): Promise<void> => {
      expect(
        await hold(meet({ contact: false }), 'computer', [], {
          received: false,
        })
      ).eql({
        steps: [
          'computer: Initiate',
          'person: Decline (of Accept, Decline)',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: contacts': [0, 1],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'RECENT_CONTACT, CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'RECENT_CONTACT, CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });
  });

  describe('an audience refused the person', (): void => {
    it('on the turn war was declared', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            flags: { 'computer person': WAR_THIS_TURN },
            treaty: 'war',
          }),
          'person'
        )
      ).eql({
        steps: ['person: Initiate', 'computer: Decline', 'computer: Terminate'],
        changes: {},
        events: [],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });

    it('when its patience is spent and they have met this turn, and not before', async (): Promise<void> => {
      const spent = (flags: NonNullable<Options>['flags']) =>
        hold(meet({ flags, spent: 5 }), 'person');

      expect(await spent({ 'person computer': MET_THIS_TURN })).eql({
        steps: ['person: Initiate', 'computer: Decline', 'computer: Terminate'],
        changes: {},
        events: [],
        feelings: [],
        draws: 0,
        offered: [],
      });
      expect((await spent({})).steps).eql([
        'person: Initiate',
        'computer: Accept',
        'computer: says civ2.greeting.0',
        'computer: says civ2.impatient',
      ]);
    });
  });

  it('its patience spent, it hears one proposal and ends the talks', async (): Promise<void> => {
    expect(
      await hold(meet({ spent: 5, treaty: 'peace' }), 'person', ['ShareMaps'])
    ).eql({
      steps: [
        'person: Initiate',
        'computer: Accept',
        'computer: says civ2.greeting.0',
        'computer: says civ2.impatient',
        'person: ShareMaps',
        'computer: Decline',
        'computer: says civ2.patience',
        'computer: Terminate',
      ],
      changes: {
        'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        'computer to person: patience spent': [5, 7],
        'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
      },
      events: [],
      feelings: [],
      draws: 1,
      offered: [],
    });
    expect(
      await hold(meet({ spent: 6, treaty: 'alliance' }), 'person', [
        'ShareMaps',
      ])
    ).eql({
      steps: [
        'person: Initiate',
        'computer: Accept',
        'computer: says civ2.greeting.0',
        'computer: says civ2.impatient-ally',
        'person: ShareMaps',
        'computer: Decline',
        'computer: says civ2.patience-ally',
        'computer: Terminate',
      ],
      changes: {
        'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        'computer to person: patience spent': [6, 8],
        'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
      },
      events: [],
      feelings: [],
      draws: 1,
      offered: [],
    });
  });

  it("hears more of a person's proposals the warmer it is, the closer their treaty, and with the Eiffel Tower", async (): Promise<void> => {
    const heard = async (options: Options): Promise<number> => {
      for (let count = 1; count < 10; count++) {
        const { offered } = await hold(
          meet(options),
          'person',
          Array(count).fill('ShareMaps')
        );

        if (offered.length === 0) {
          return count;
        }
      }

      return Infinity;
    };

    expect(await heard({ feeling: 40 })).eql(2);
    expect(await heard({ feeling: 70 })).eql(1);
    expect(await heard({ feeling: 40, treaty: 'peace' })).eql(3);
    expect(await heard({ feeling: 24, treaty: 'peace' })).eql(4);
    expect(await heard({ feeling: 60, treaty: 'alliance' })).eql(5);
    expect(
      await heard({ feeling: 40, person: { wonders: [EiffelTower] } })
    ).eql(3);
  });

  describe("the computer player's own audience", (): void => {
    it('ends a ceasefire and any tribute owed, and the person is told once it is over', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            flags: {
              'computer person': TRIBUTE | CEASEFIRE_LINGERS,
              'person computer': TRIBUTE | CEASEFIRE_LINGERS,
            },
            treaty: 'ceasefire',
          }),
          'computer'
        )
      ).eql({
        steps: ['computer: Initiate', 'computer: Terminate'],
        changes: {
          'person and computer: declarations': ['Ceasefire', 'none'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'CEASEFIRE_LINGERS, TRIBUTE, EVER_MET',
            'MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'CEASEFIRE_LINGERS, TRIBUTE, EVER_MET',
            'MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired Ceasefire computer',
          'player:declaration-expired computer Ceasefire computer',
          'player:declaration-expired person Ceasefire computer',
          'civ2-diplomacy:ceasefire-expired computer person',
        ],
        feelings: [],
        draws: 0,
        offered: [],
      });
    });

    it('spends all its patience after a concession of peace', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: {
              cities: [{ name: 'Ur', at: 21 }],
              gold: 1000,
              units: [{ name: 'phalanx', at: 21, attack: 0 }],
            },
            feeling: 30,
            person: { units: [{ name: 'legion', at: 25, attack: 5 }] },
          }),
          'computer',
          ['Decline', 'Accept', 'Terminate']
        )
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
        events: ['gold:received person 300'],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });
  });

  describe('the marks they keep', (): void => {
    it('an incident is answered, and gives the person a patient hearing', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            flags: { 'computer person': INCIDENT, 'person computer': INCIDENT },
            spent: 2,
          }),
          'person',
          ['Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': [
            'INCIDENT, EVER_MET',
            'MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [2, 0],
          'computer to person: flags': [
            'INCIDENT, EVER_MET',
            'MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('a person who waged war on it finds it out of patience', async (): Promise<void> => {
      expect(
        await hold(
          meet({ flags: { 'person computer': AGGRESSOR } }),
          'person',
          ['Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.impatient',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': [
            'AGGRESSOR, EVER_MET',
            'AGGRESSOR, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('hostile intent it no longer has is forgotten', async (): Promise<void> => {
      expect(
        await hold(
          meet({ flags: { 'computer person': HOSTILE_INTENT } }),
          'person',
          ['Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: flags': [
            'HOSTILE_INTENT, EVER_MET',
            'MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    // Aggressive, with a vendetta against the person.
    const means: Options = {
      computer: { units: [{ name: 'elephant', at: 8, attack: 60 }] },
      person: { units: [{ name: 'phalanx', at: 1, attack: 0 }] },
      vendettas: ['computer person'],
    };

    it('one that means war is left with hostile intent', async (): Promise<void> => {
      expect(await hold(meet(means), 'person', ['Terminate'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting-vendetta.0',
          'computer: says civ2.howdy',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: flags': [
            'EVER_MET',
            'HOSTILE_INTENT, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    // civ-clone/web-renderer#2206 (10). The demand is for 0 gold.
    it('one that means war answers a demand with it, as it is today', async (): Promise<void> => {
      expect(await hold(meet(means), 'person', ['DemandTribute'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting-vendetta.0',
          'computer: says civ2.howdy',
          'person: DemandTribute 0 gold',
          'computer: Decline',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': [
            'Vendetta by computer',
            'Vendetta by computer, War by computer',
          ],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 75],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: [
          'computer to person: 40 to 50, for tribute-demand',
          'computer to person: 50 to 75, for war',
        ],
        draws: 1,
        offered: [],
      });
    });

    it('one that broke its treaty with the person answers a demand with war', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            flags: { 'computer person': BROKEN },
            treaty: 'peace',
          }),
          'person',
          ['DemandWithdrawal']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: DemandWithdrawal',
          'computer: Decline',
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
            'BROKEN, EVER_MET',
            'BROKEN, WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired Peace computer',
          'player:declaration-expired computer Peace computer',
          'player:declaration-expired person Peace computer',
        ],
        feelings: [
          'computer to person: 40 to 42, for withdrawal',
          'computer to person: 42 to 75, for war',
        ],
        draws: 1,
        offered: [],
      });
    });

    it('one with a city taken stays hostile while it is aggressive: no threat, and no patience left', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            ...means,
            flags: { 'computer person': CITY_CAPTURED },
            vendettas: [],
          }),
          'person',
          ['Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': [
            'CITY_CAPTURED, EVER_MET',
            'CITY_CAPTURED, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });
  });

  describe('an embassy on Chieftain', (): void => {
    const chieftain = (options: Options = {}) =>
      meet({ computer: { advances: [Writing] }, level: 0, ...options });

    it('given the person when it knows Writing', async (): Promise<void> => {
      expect(await hold(chieftain(), 'person', ['Terminate'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to computer: embassies': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('not given above Chieftain, without Writing, or at war', async (): Promise<void> => {
      const embassies = async (options: Options, script = ['Terminate']) =>
        (await hold(chieftain(options), 'person', script)).changes[
          'person to computer: embassies'
        ];

      expect(await embassies({ level: 1 })).eql(undefined);
      expect(await embassies({ computer: { advances: [Wheel] } })).eql(
        undefined
      );
      expect(await embassies({ treaty: 'war' }, ['Decline'])).eql(undefined);
    });
  });

  it('after a treaty, it holds a betrayal against the person, once', async (): Promise<void> => {
    expect(
      await hold(
        meet({
          credits: { 'person third': -2 },
          others: { third: {} },
          person: { advances: [Bronze] },
          treaty: 'war',
        }),
        'computer',
        ['Decline', 'Accept', 'Terminate']
      )
    ).eql({
      steps: [
        'computer: Initiate',
        'person: Accept (of Accept, Decline)',
        'computer: says civ2.greeting.0',
        'computer: DemandTribute Bronze',
        'person: Decline (of Decline, Accept)',
        'computer: OfferCeasefire',
        'person: Accept (of Accept, Decline)',
        'computer: says civ2.notorious-small about third',
        'person: Terminate',
      ],
      changes: {
        'person and computer: declarations': ['War by computer', 'Ceasefire'],
        'person and computer: last contact': [80, 100],
        'person to computer: flags': [
          'EVER_MET',
          'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
        ],
        'person to third: credit': [-2, -1],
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
});
