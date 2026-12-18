import { hold, meet } from './lib/talksEndings';
import { FIGHTING } from '../lib/flags';
import UnitedNations from '@civ-clone/base-wonder-unitednations/UnitedNations';
import { Writing } from '@civ-clone/civ2-science/Advances';
import { expect } from 'chai';

// What the computer player asks before it agrees to an alliance or peace: an advance, or gold, then a war on its
//  enemy. Each paid and refused, with everything it leaves changed, a price paid for nothing included.

type Options = Parameters<typeof meet>[0];

describe('the prices the computer player asks before it agrees', (): void => {
  describe('an alliance', (): void => {
    const troops = [{ name: 'phalanx', at: 21 }],
      // Asked for gold, at peace, with no enemy.
      gold = (options: Options = {}) =>
        meet({
          computer: { units: troops },
          level: 0,
          person: { gold: 1000 },
          treaty: 'peace',
          ...options,
        }),
      // Asked for an advance, with gold to fall back on.
      secret = (options: Options = {}) =>
        meet({
          computer: { units: troops },
          level: 0,
          person: { advances: [Writing], gold: 1000 },
          treaty: 'peace',
          ...options,
        }),
      // Ranked below a third player neither fights, which it would have them fight together.
      commonEnemy = (options: Options = {}) =>
        meet({
          feeling: 20,
          level: 0,
          others: { third: { rank: 9 } },
          treaty: 'peace',
          ...options,
          computer: { rank: 1, ...options!.computer },
          person: { rank: 2, ...options!.person },
        });

    it('gold, paid: allied, and warmer for the gold too', async (): Promise<void> => {
      expect(
        await hold(gold(), 'person', ['ProposeAlliance', 'Accept', 'Terminate'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: DemandTribute 650 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [1000, 350],
          'computer: gold': [0, 650],
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 0],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('gold, refused: no alliance', async (): Promise<void> => {
      expect(
        await hold(gold(), 'person', [
          'ProposeAlliance',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: DemandTribute 650 gold',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('an advance, paid: allied, with no gold asked after it', async (): Promise<void> => {
      expect(
        await hold(secret(), 'person', [
          'Decline',
          'ProposeAlliance',
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ProposeAlliance',
          'computer: DemandTribute Writing',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Writing'],
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to computer: embassies': [0, 1],
          'computer to person: attitude': [40, 7],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('an advance, refused: no alliance, and no gold asked instead', async (): Promise<void> => {
      expect(
        await hold(secret(), 'person', [
          'Decline',
          'ProposeAlliance',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ProposeAlliance',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('a war on a common enemy, agreed: both go to war with it, allied', async (): Promise<void> => {
      expect(
        await hold(commonEnemy(), 'person', [
          'ProposeAlliance',
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [20, 0],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
          'third to computer: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:war-declared person third'],
        offered: [],
      });
    });

    it('a war on a common enemy, refused: the computer player ends the talks', async (): Promise<void> => {
      expect(
        await hold(commonEnemy(), 'person', ['ProposeAlliance', 'Decline'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    const paying: Options = {
      computer: { units: troops },
      feeling: 40,
      person: { advances: [Writing], gold: 1000 },
    };

    // As it is today: no gold is asked after the advance, and the call to war is made twice.
    it('an advance, then a war, asked twice: all paid', async (): Promise<void> => {
      expect(
        await hold(commonEnemy(paying), 'person', [
          'Decline',
          'ProposeAlliance',
          'Accept',
          'Accept',
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ProposeAlliance',
          'computer: DemandTribute Writing',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Writing'],
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person, War by person',
          ],
          'person and third: last contact': [80, 100],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to computer: embassies': [0, 1],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 0],
          'computer to person: credit': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
          'third to computer: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: [
          'civ2-diplomacy:war-declared person third',
          'civ2-diplomacy:war-declared person third',
        ],
        offered: [],
      });
    });

    it('gold, then a war: both paid', async (): Promise<void> => {
      expect(
        await hold(
          commonEnemy({ ...paying, person: { gold: 1000 } }),
          'person',
          ['ProposeAlliance', 'Accept', 'Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: DemandTribute 650 gold',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [1000, 350],
          'computer: gold': [0, 650],
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 0],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
          'third to computer: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:war-declared person third'],
        offered: [],
      });
    });

    it('an advance given, then the war refused: the advance is gone, with no alliance, and the talks go on', async (): Promise<void> => {
      expect(
        await hold(commonEnemy(paying), 'person', [
          'Decline',
          'ProposeAlliance',
          'Accept',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ProposeAlliance',
          'computer: DemandTribute Writing',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Writing'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to computer: embassies': [0, 1],
          'computer to person: attitude': [40, 32],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('gold given, then the war refused: the gold is gone, with no alliance', async (): Promise<void> => {
      expect(
        await hold(
          commonEnemy({ ...paying, person: { gold: 1000 } }),
          'person',
          ['ProposeAlliance', 'Accept', 'Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: DemandTribute 650 gold',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [1000, 350],
          'computer: gold': [0, 650],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 13],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('a war on its own enemy, refused by the weaker side: allied all the same', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { rank: 2 },
            feelings: { 'computer third': 60 },
            level: 0,
            others: { third: {} },
            person: { rank: 1 },
            treaty: 'peace',
          }),
          'person',
          ['Decline', 'ProposeAlliance', 'Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 20],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it("a war on its enemy, the person's ally, agreed: that alliance ends, and no war with the person's old ally; refused: it ends the talks", async (): Promise<void> => {
      const setUp = () =>
        meet({
          feeling: 10,
          feelings: { 'computer third': 60 },
          others: { third: {} },
          treaties: { 'person third': 'alliance' },
          treaty: 'peace',
        });

      expect(
        await hold(setUp(), 'person', [
          'Decline',
          'ProposeAlliance',
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: reputation': [0, 1],
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'Alliance, Peace',
            'Peace, Vendetta by third',
          ],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [10, 0],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to computer: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired Peace person',
          'player:declaration-expired person Peace person',
          'player:declaration-expired third Peace person',
          'diplomacy:declaration-expired Alliance person',
          'player:declaration-expired person Alliance person',
          'player:declaration-expired third Alliance person',
          'civ2-diplomacy:alliance-cancelled person third',
        ],
        offered: [],
      });
      expect(
        await hold(setUp(), 'person', ['Decline', 'ProposeAlliance', 'Decline'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [10, 15],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });
  });

  describe('an alliance, at odds over the war', (): void => {
    it('a weak enemy of its own comes before the common enemy', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { rank: 2 },
            feeling: 20,
            feelings: { 'computer third': 60 },
            level: 0,
            others: { third: { rank: 0 }, fourth: { rank: 9 } },
            person: { rank: 1 },
            treaty: 'peace',
          }),
          'person',
          ['Decline', 'ProposeAlliance', 'Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [20, 0],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
          'third to computer: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:war-declared person third'],
        offered: [],
      });
    });

    it("the common enemy is the person's ally: the person leaves that alliance for the new one", async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { rank: 1 },
            feeling: 20,
            level: 0,
            others: { third: { rank: 9 }, fourth: { rank: 8 } },
            person: { rank: 2 },
            treaties: { 'person third': 'alliance', 'person fourth': 'war' },
            treaty: 'peace',
          }),
          'person',
          ['ProposeAlliance', 'Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'Alliance, Peace',
            'Peace, Vendetta by third',
          ],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [20, 0],
          'computer to person: credit': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to computer: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: [
          'diplomacy:declaration-expired Peace person',
          'player:declaration-expired person Peace person',
          'player:declaration-expired third Peace person',
          'diplomacy:declaration-expired Alliance person',
          'player:declaration-expired person Alliance person',
          'player:declaration-expired third Alliance person',
          'civ2-diplomacy:alliance-cancelled person third',
        ],
        offered: [],
      });
    });
  });

  describe('peace', (): void => {
    // A reputation of 2 makes it ask.
    const gold = (options: Options = {}) =>
        meet({
          computer: { units: [{ name: 'phalanx', at: 21 }] },
          person: { gold: 1000 },
          reputations: { person: 2 },
          ...options,
        }),
      enemy = (options: Options = {}) =>
        meet({
          feelings: { 'computer third': 60 },
          others: { third: {} },
          ...options,
        });

    it('gold, paid: peace', async (): Promise<void> => {
      expect(
        await hold(gold(), 'person', ['OfferPeace', 'Accept', 'Terminate'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: DemandTribute 750 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [1000, 250],
          'computer: gold': [0, 750],
          'person and computer: declarations': ['none', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 11],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    it('gold, refused: no peace', async (): Promise<void> => {
      expect(
        await hold(gold(), 'person', ['OfferPeace', 'Decline', 'Terminate'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: DemandTribute 750 gold',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('an advance, paid: peace, with no gold asked after it', async (): Promise<void> => {
      expect(
        await hold(
          gold({ person: { advances: [Writing], gold: 1000 } }),
          'person',
          ['Decline', 'OfferPeace', 'Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude',
          'person: OfferPeace',
          'computer: DemandTribute Writing',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Writing'],
          'person and computer: declarations': ['none', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 32],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    it('an advance, refused: no peace, and no gold asked instead', async (): Promise<void> => {
      expect(
        await hold(
          gold({ person: { advances: [Writing], gold: 1000 } }),
          'person',
          ['Decline', 'OfferPeace', 'Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude',
          'person: OfferPeace',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it("an advance and then gold, both refused by the United Nations' owner: peace all the same", async (): Promise<void> => {
      expect(
        await hold(
          gold({
            person: {
              advances: [Writing],
              gold: 1000,
              wonders: [UnitedNations],
            },
          }),
          'person',
          ['Decline', 'OfferPeace', 'Decline', 'Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude',
          'person: OfferPeace',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: DemandTribute 750 gold',
          'person: Decline (of Decline, Accept)',
          'computer: Accept',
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

    it('a war on its enemy, agreed: the person goes to war, and peace', async (): Promise<void> => {
      expect(
        await hold(enemy(), 'person', [
          'Decline',
          'OfferPeace',
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: JoinWar third',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['none', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person and third: declarations': [
            'none',
            'Vendetta by third, War by person',
          ],
          'person and third: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'person to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'computer to person: credit': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to third: flags': [
            'EVER_MET',
            'AGGRESSOR, AGGRESSOR_LONG, EVER_MET',
          ],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:war-declared person third'],
        offered: [],
      });
    });

    it('a war on its enemy, refused by the strongest player: no peace, and it ends the talks', async (): Promise<void> => {
      expect(
        await hold(enemy(), 'person', ['Decline', 'OfferPeace', 'Decline'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 45],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });

    it('a war on its enemy, refused by a weaker player: peace all the same', async (): Promise<void> => {
      expect(
        await hold(enemy({ computer: { rank: 1 } }), 'person', [
          'Decline',
          'OfferPeace',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['none', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 45],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    // As it is today: how strong its enemy is makes no difference once the call is refused.
    it('a war on an enemy too strong for it, refused by a weaker player: peace all the same', async (): Promise<void> => {
      expect(
        await hold(
          enemy({
            computer: { rank: 1 },
            flags: { 'computer third': FIGHTING },
            others: {
              third: { units: [{ name: 'elephant', at: 45, attack: 90 }] },
            },
          }),
          'person',
          ['Decline', 'OfferPeace', 'Decline', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['none', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 45],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        offered: [],
      });
    });

    it('gold paid, then the war refused: the gold is gone, with no peace, and the talks go on', async (): Promise<void> => {
      expect(
        await hold(
          gold({
            feelings: { 'computer third': 60 },
            others: { third: {} },
          }),
          'person',
          ['Decline', 'OfferPeace', 'Accept', 'Decline']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: DemandTribute 750 gold',
          'person: Accept (of Decline, Accept)',
          'computer: JoinWar third',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person: gold': [1000, 250],
          'computer: gold': [0, 750],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 16],
          'computer to person: patience spent': [0, 4],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        offered: [],
      });
    });
  });
});
