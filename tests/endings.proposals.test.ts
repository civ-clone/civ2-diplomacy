import { Alphabet, Bronze, Wheel } from './lib/position';
import {
  BronzeWorking,
  Currency,
  Gunpowder,
  MapMaking,
  Writing,
} from '@civ-clone/civ2-science/Advances';
import { BROKEN, FIGHTING, HOSTILE_INTENT, SNEAK_ATTACK } from '../lib/flags';
import { hold, meet } from './lib/talksEndings';
import GreatWall from '@civ-clone/base-wonder-great-wall/GreatWall';
import MarcoPolosEmbassy from '@civ-clone/base-wonder-marcopolosembassy/MarcoPolosEmbassy';
import TradeMissions from '@civ-clone/base-unit-trait-trade-missions/TradeMissions';
import { expect } from 'chai';

// Every proposal the person can make, accepted and refused, with everything it leaves changed once the person leaves
//  the talks or the computer player ends them.

describe("the person's proposals", (): void => {
  describe('the menu', (): void => {
    const everything = {
      advances: [Bronze, Wheel],
      gold: 400,
      units: [{ name: 'legion', at: 2, attack: 4, defence: 2 }],
    };

    // A demand is always there to make, as in the original, even where nothing would be paid. The page never says how much.
    it('in contact with no treaty: peace, tribute, the favours and the gifts, as it is today', async (): Promise<void> => {
      expect(
        (
          await hold(
            meet({ person: everything, others: { third: {} } }),
            'person',
            ['Decline', 'Decline']
          )
        ).offered
      ).eql([
        'OfferPeace',
        'DemandTribute 0 gold',
        'ExchangeKnowledge Wheel',
        'ExchangeKnowledge Bronze',
        'JoinWar third',
        'ShareMaps',
        'Gift Wheel',
        'Gift Bronze',
        'Gift 100 gold',
        'Gift 200 gold',
        'Gift 300 gold',
        'Gift 400 gold',
        'Gift legion',
        'Terminate',
      ]);
    });

    // A demand is always there to make, as in the original, even where nothing would be paid. The page never says how much.
    it('at peace: an alliance, tribute and a withdrawal, as it is today', async (): Promise<void> => {
      expect(
        (await hold(meet({ person: { gold: 60 }, treaty: 'peace' }), 'person'))
          .offered
      ).eql([
        'ProposeAlliance',
        'DemandTribute 0 gold',
        'DemandWithdrawal',
        'ShareMaps',
        'Gift 50 gold',
        'Terminate',
      ]);
    });

    it('allied: help or an end to the alliance, not tribute', async (): Promise<void> => {
      expect((await hold(meet({ treaty: 'alliance' }), 'person')).offered).eql([
        'AskAlly',
        'CancelAlliance',
        'ShareMaps',
        'Terminate',
      ]);
    });

    // A demand is always there to make, as in the original, even where nothing would be paid. The page never says how much.
    it('under a ceasefire: peace, as it is today', async (): Promise<void> => {
      expect((await hold(meet({ treaty: 'ceasefire' }), 'person')).offered).eql(
        ['OfferPeace', 'DemandTribute 0 gold', 'ShareMaps', 'Terminate']
      );
    });

    it('under a Republic or a Democracy: no tribute', async (): Promise<void> => {
      expect(
        (await hold(meet({ person: { government: 'republic' } }), 'person'))
          .offered
      ).eql(['OfferPeace', 'ShareMaps', 'Terminate']);
      expect(
        (await hold(meet({ person: { government: 'democracy' } }), 'person'))
          .offered
      ).eql(['OfferPeace', 'ShareMaps', 'Terminate']);
    });

    it('at war the computer player offers a ceasefire first, so the person never proposes one', async (): Promise<void> => {
      expect(await hold(meet({ treaty: 'war' }), 'person')).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: OfferCeasefire',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: ['Accept', 'Decline'],
      });
    });
  });

  describe('an alliance', (): void => {
    it('agreed: allied, 25 warmer, its patience reset', async (): Promise<void> => {
      expect(
        await hold(meet({ level: 0, treaty: 'peace', spent: 1 }), 'person', [
          'ProposeAlliance',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Peace', 'Alliance, Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 15],
          'computer to person: patience spent': [1, 0],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: ['computer to person: 40 to 15, for alliance'],
        draws: 1,
        offered: [],
      });
    });

    it('refused: nothing but the patience the asking costs', async (): Promise<void> => {
      expect(
        await hold(meet({ treaty: 'peace' }), 'person', [
          'ProposeAlliance',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('refused for a vendetta: 1 more of its patience', async (): Promise<void> => {
      expect(
        await hold(
          meet({ treaty: 'peace', vendettas: ['computer person'] }),
          'person',
          ['ProposeAlliance', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting-vendetta.0',
          'computer: says civ2.howdy-peace',
          'person: ProposeAlliance',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });
  });

  describe('peace', (): void => {
    it('agreed: peace signed this turn, its patience reset', async (): Promise<void> => {
      expect(
        await hold(meet({ spent: 1 }), 'person', ['OfferPeace', 'Terminate'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: OfferPeace',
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
          'computer to person: patience spent': [1, 0],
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

    it('agreed under a ceasefire: the ceasefire ends, but is remembered', async (): Promise<void> => {
      expect(
        await hold(meet({ treaty: 'ceasefire' }), 'person', [
          'OfferPeace',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['Ceasefire', 'Peace'],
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
          'diplomacy:declaration-expired Ceasefire computer',
          'player:declaration-expired computer Ceasefire computer',
          'player:declaration-expired person Ceasefire computer',
        ],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('agreed: fighting and broken treaties are forgotten, both ways', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            flags: {
              'computer person': FIGHTING | BROKEN,
              'person computer': FIGHTING | BROKEN,
            },
          }),
          'person',
          ['OfferPeace', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person and computer: declarations': ['none', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'BROKEN, FIGHTING, EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: flags': [
            'BROKEN, FIGHTING, EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('agreed at attitude 60 with the owner of the Great Wall: its attitude falls to 50', async (): Promise<void> => {
      expect(
        await hold(
          meet({ feeling: 60, person: { wonders: [GreatWall] } }),
          'person',
          ['OfferPeace', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: OfferPeace',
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
          'computer to person: attitude': [60, 50],
          'computer to person: flags': [
            'EVER_MET',
            'CHANGED_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: ['computer to person: 60 to 50, for peace'],
        draws: 1,
        offered: [],
      });
    });

    it('refused: nothing but the patience the asking costs', async (): Promise<void> => {
      expect(
        await hold(meet({ feeling: 51 }), 'person', ['OfferPeace', 'Terminate'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('refused with two of its cities taken: 1 more of its patience', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            feeling: 51,
            person: {
              cities: [
                { name: 'Uruk', at: 1, founder: 'computer' },
                { name: 'Ur', at: 2, founder: 'computer' },
              ],
            },
          }),
          'person',
          ['OfferPeace']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: OfferPeace',
          'computer: Decline',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });
  });

  describe("an ally's help", (): void => {
    it('given in gold, 50 for each place it ranks above the person', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { gold: 500, rank: 3 },
            others: { third: { rank: 2 } },
            person: { rank: 1 },
            treaty: 'alliance',
          }),
          'person',
          ['AskAlly']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: Accept',
          'computer: says civ2.patience-ally',
          'computer: Terminate',
        ],
        changes: {
          'person: gold': [0, 100],
          'computer: gold': [500, 400],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 45],
          'computer to person: patience spent': [0, 8],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['gold:received person 100'],
        feelings: ['computer to person: 40 to 45, for ask-ally'],
        draws: 1,
        offered: [],
      });
    });

    // Asking one that knows more costs nothing (`:1967-1981`), even where what it gives evens the two up.
    it('given as an advance when the ally knows more', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { advances: [Bronze, Wheel], gold: 500, rank: 2 },
            person: { advances: [Bronze], rank: 1 },
            treaty: 'alliance',
          }),
          'person',
          ['AskAlly']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: Accept',
          'computer: says civ2.patience-ally',
          'computer: Terminate',
        ],
        changes: {
          'person: advances': ['Bronze', 'Bronze, Wheel'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 8],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['advance:learned person Wheel'],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('given as an advance, so soon after they last met, to a person far behind', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: {
              advances: [
                Bronze,
                Wheel,
                Alphabet,
                BronzeWorking,
                Currency,
                MapMaking,
                Writing,
              ],
            },
            met: 95,
            treaty: 'alliance',
          }),
          'person',
          ['AskAlly']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: Accept',
          'computer: says civ2.patience-ally',
          'computer: Terminate',
        ],
        changes: {
          'person: advances': ['none', 'MapMaking'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 8],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['advance:learned person MapMaking'],
        feelings: ['computer to person: 40 to 50, for ask-ally'],
        draws: 1,
        offered: [],
      });
    });

    const seller = (gold: number) =>
      meet({
        computer: { advances: [Wheel] },
        met: 95,
        person: { gold },
        treaty: 'alliance',
      });

    it('an advance offered for sale instead, and bought: that was the help, so nothing is refused', async (): Promise<void> => {
      expect(await hold(seller(1000), 'person', ['AskAlly', 'Accept'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: SellAdvance Wheel for 100 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'computer: says civ2.patience-ally',
          'computer: Terminate',
        ],
        changes: {
          'person: gold': [1000, 900],
          'person: advances': ['none', 'Wheel'],
          'computer: gold': [0, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 8],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['gold:received computer 100', 'advance:learned person Wheel'],
        feelings: ['computer to person: 40 to 50, for ask-ally'],
        draws: 1,
        offered: [],
      });
    });

    // The original counts what asking costs before it answers (`:1967-1981`): the sale evens their advances up, but too
    //  late to matter.
    it('an advance offered for sale instead, by one ahead only by that advance: asking still costs nothing', async (): Promise<void> => {
      const { changes, feelings } = await hold(
        meet({
          computer: { advances: [Wheel], rank: 6 },
          met: 95,
          person: { gold: 1000, rank: 5 },
          treaty: 'alliance',
        }),
        'person',
        ['AskAlly', 'Accept']
      );

      expect(changes['person: advances']).eql(['none', 'Wheel']);
      expect(changes['computer to person: attitude']).undefined;
      expect(feelings).eql([]);
    });

    it('an advance offered for sale instead, and not bought', async (): Promise<void> => {
      expect(await hold(seller(1000), 'person', ['AskAlly', 'Decline'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: SellAdvance Wheel for 100 gold',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'computer: says civ2.patience-ally',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 8],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: ['computer to person: 40 to 50, for ask-ally'],
        draws: 1,
        offered: [],
      });
    });

    it('no sale offered of what the person cannot afford', async (): Promise<void> => {
      expect(await hold(seller(50), 'person', ['AskAlly'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: Decline',
          'computer: says civ2.patience-ally',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 8],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: ['computer to person: 40 to 50, for ask-ally'],
        draws: 1,
        offered: [],
      });
    });

    it('refused plainly: 10 colder, and its patience used up', async (): Promise<void> => {
      expect(
        await hold(meet({ treaty: 'alliance' }), 'person', ['AskAlly'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: Decline',
          'computer: says civ2.patience-ally',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 8],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: ['computer to person: 40 to 50, for ask-ally'],
        draws: 1,
        offered: [],
      });
    });

    it('refused by an ally that could trade advances instead', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: { advances: [Wheel] },
            met: 95,
            person: { advances: [Bronze], gold: 1000 },
            treaty: 'alliance',
          }),
          'person',
          ['Decline', 'AskAlly']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: ExchangeKnowledge Wheel',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: Decline',
          'computer: says civ2.patience-ally',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 8],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: ['computer to person: 40 to 50, for ask-ally'],
        draws: 1,
        offered: [],
      });
    });

    it('given as an advance, not gold, by a weaker ally that knows far more', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: {
              advances: [Bronze, Wheel, Alphabet, Currency, Writing],
              gold: 500,
            },
            person: {
              advances: [Bronze],
              units: [{ name: 'legion', at: 5, attack: 4 }],
            },
            treaty: 'alliance',
          }),
          'person',
          ['AskAlly']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: Accept',
          'computer: says civ2.patience-ally',
          'computer: Terminate',
        ],
        changes: {
          'person: advances': ['Bronze', 'Bronze, Writing'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 8],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['advance:learned person Writing'],
        feelings: ['computer to person: 40 to 50, for ask-ally'],
        draws: 1,
        offered: [],
      });
    });

    it('refused with a taunt by a cold ally: the alliance ends, and both sides go home', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: {
              cities: [{ name: 'Ur', at: 29 }],
              units: [{ name: 'horsemen', at: 4 }],
            },
            feeling: 70,
            person: {
              cities: [{ name: 'Rome', at: 1 }],
              units: [{ name: 'legion', at: 27 }],
            },
            treaty: 'alliance',
          }),
          'person',
          ['AskAlly']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: Decline',
          'computer: says civ2.ally-taunts',
          'computer: Terminate',
        ],
        changes: {
          'unit legion': ["person's at 27, with orders", "person's at 1"],
          'unit horsemen': ["computer's at 4, with orders", "computer's at 29"],
          'person and computer: declarations': ['Alliance, Peace', 'Peace'],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [70, 80],
          'computer to person: patience spent': [0, 6],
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
        feelings: ['computer to person: 70 to 80, for ask-ally'],
        draws: 1,
        offered: [],
      });
    });

    it('asked of an ally that means war: it declares it', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            flags: { 'computer person': HOSTILE_INTENT },
            treaty: 'alliance',
          }),
          'person',
          ['AskAlly']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: AskAlly',
          'computer: Decline',
          'computer: says civ2.war',
          'computer: Terminate',
        ],
        changes: {
          'person and computer: declarations': [
            'Alliance, Peace',
            'War by computer',
          ],
          'person and computer: last contact': [80, 100],
          'person to computer: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 75],
          'computer to person: patience spent': [0, 7],
          'computer to person: flags': [
            'HOSTILE_INTENT, EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'diplomacy:declaration-expired Peace computer',
          'player:declaration-expired computer Peace computer',
          'player:declaration-expired person Peace computer',
          'diplomacy:declaration-expired Alliance computer',
          'player:declaration-expired computer Alliance computer',
          'player:declaration-expired person Alliance computer',
        ],
        feelings: [
          'computer to person: 40 to 50, for ask-ally',
          'computer to person: 50 to 75, for war',
        ],
        draws: 1,
        offered: [],
      });
    });
  });

  describe('a demand for tribute', (): void => {
    // The person's legions stand outside the computer player's city.
    const afraid = (options: Parameters<typeof meet>[0] = {}) =>
      meet({
        person: {
          cities: [{ name: 'Rome', at: 1 }],
          units: [{ name: 'legion', at: 25, attack: 8 }],
        },
        ...options,
        computer: {
          cities: [{ name: 'Ur', at: 21 }],
          gold: 400,
          units: [{ name: 'phalanx', at: 21, attack: 0 }],
          ...options.computer,
        },
      });

    it('paid in gold at peace', async (): Promise<void> => {
      expect(
        await hold(afraid({ treaty: 'peace' }), 'person', ['DemandTribute'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: DemandTribute 400 gold',
          'computer: Accept',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person: gold': [0, 400],
          'computer: gold': [400, 0],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 5],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['gold:received person 400'],
        feelings: ['computer to person: 40 to 50, for tribute-demand'],
        draws: 1,
        offered: [],
      });
    });

    it('paid in gold, half as much, without peace, and a ceasefire with it', async (): Promise<void> => {
      expect(
        await hold(afraid(), 'person', ['Decline', 'Decline', 'DemandTribute'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 400 gold',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.howdy',
          'person: DemandTribute 200 gold',
          'computer: Accept',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person: gold': [0, 200],
          'computer: gold': [400, 200],
          'person and computer: declarations': ['none', 'Ceasefire'],
          'person to computer: flags': [
            'EVER_MET',
            'TRIBUTE, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 4],
          'computer to person: flags': [
            'EVER_MET',
            'TRIBUTE, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: ['gold:received person 200'],
        feelings: ['computer to person: 40 to 50, for tribute-demand'],
        draws: 1,
        offered: [],
      });
    });

    it('paid in gold under a ceasefire, which stands', async (): Promise<void> => {
      expect(
        await hold(afraid({ treaty: 'ceasefire' }), 'person', [
          'Decline',
          'Decline',
          'DemandTribute',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 400 gold',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.howdy',
          'person: DemandTribute 200 gold',
          'computer: Accept',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person: gold': [0, 200],
          'computer: gold': [400, 200],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 4],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['gold:received person 200'],
        feelings: ['computer to person: 40 to 50, for tribute-demand'],
        draws: 1,
        offered: [],
      });
    });

    it('paid with an advance when the computer player knows more', async (): Promise<void> => {
      expect(
        await hold(
          afraid({ computer: { advances: [Wheel] }, treaty: 'peace' }),
          'person',
          ['DemandTribute']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: DemandTribute 400 gold',
          'computer: Accept',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person: advances': ['none', 'Wheel'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 5],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['advance:learned person Wheel'],
        feelings: ['computer to person: 40 to 50, for tribute-demand'],
        draws: 1,
        offered: [],
      });
    });

    it('paid in gold at peace: halved under 16 turns after they last met, and refused under 8', async (): Promise<void> => {
      const paid = async (turns: number): Promise<string | number> =>
        (
          await hold(afraid({ met: 100 - turns, treaty: 'peace' }), 'person', [
            'DemandTribute',
          ])
        ).changes['person: gold']?.[1] ?? 'nothing';

      expect(await paid(16)).eql(400);
      expect(await paid(15)).eql(200);
      expect(await paid(8)).eql(200);
      expect(await paid(7)).eql('nothing');
    });

    it('paid in gold by one at war of late: the ceasefire forgets the fighting and the treaties the person broke', async (): Promise<void> => {
      expect(
        await hold(
          afraid({
            flags: {
              'computer person': FIGHTING,
              'person computer': FIGHTING | BROKEN,
            },
          }),
          'person',
          ['Decline', 'Decline', 'DemandTribute']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: Gift 400 gold',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.howdy',
          'person: DemandTribute 200 gold',
          'computer: Accept',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person: gold': [0, 200],
          'computer: gold': [400, 200],
          'person and computer: declarations': ['none', 'Ceasefire'],
          'person to computer: flags': [
            'BROKEN, FIGHTING, EVER_MET',
            'TRIBUTE, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 4],
          'computer to person: flags': [
            'FIGHTING, EVER_MET',
            'TRIBUTE, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: ['gold:received person 200'],
        feelings: ['computer to person: 40 to 50, for tribute-demand'],
        draws: 1,
        offered: [],
      });
    });

    it('refused, however afraid, by the owner of the Great Wall', async (): Promise<void> => {
      expect(
        await hold(
          afraid({ computer: { wonders: [GreatWall] }, treaty: 'peace' }),
          'person',
          ['DemandTribute']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: DemandTribute 0 gold',
          'computer: Decline',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 5],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: ['computer to person: 40 to 50, for tribute-demand'],
        draws: 1,
        offered: [],
      });
    });

    // A demand is always there to make, as in the original, even where nothing would be paid. The page never says how much.
    it('refused by one with nothing to fear: 10 colder, as it is today', async (): Promise<void> => {
      expect(
        await hold(meet({ computer: { gold: 400 } }), 'person', [
          'DemandTribute',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: DemandTribute 0 gold',
          'computer: Decline',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 4],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: ['computer to person: 40 to 50, for tribute-demand'],
        draws: 1,
        offered: [],
      });
    });

    it('paid by one with units there: they leave as it pays, and that is told once', async (): Promise<void> => {
      const { changes, events, steps } = await hold(
        afraid({
          computer: {
            cities: [{ name: 'Ur', at: 21 }],
            units: [{ name: 'horsemen', at: 3 }],
          },
          treaty: 'peace',
        }),
        'person',
        ['DemandTribute']
      );

      expect(steps).include('computer: Accept');
      expect(changes['person: gold']).eql([0, 400]);
      expect(changes['unit horsemen']).eql([
        "computer's at 3, with orders",
        "computer's at 21",
      ]);
      expect(events.filter((event) => event.includes('units-withdrawn'))).eql([
        'civ2-diplomacy:units-withdrawn computer person 1',
      ]);
    });

    it('refused by one with units there but no city for them to go to: nothing is said of them', async (): Promise<void> => {
      const { changes, events } = await hold(
        meet({
          computer: { units: [{ name: 'horsemen', at: 3 }] },
          person: { cities: [{ name: 'Rome', at: 1 }] },
          treaty: 'peace',
        }),
        'person',
        ['DemandTribute']
      );

      expect(changes['unit horsemen']).undefined;
      expect(events).eql([]);
    });

    // A demand is always there to make, as in the original, even where nothing would be paid. The page never says how much.
    it("refused at peace: its units leave the person's land all the same, as it is today", async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: {
              cities: [{ name: 'Ur', at: 21 }],
              units: [{ name: 'horsemen', at: 3 }],
            },
            person: { cities: [{ name: 'Rome', at: 1 }] },
            treaty: 'peace',
          }),
          'person',
          ['DemandTribute']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: DemandTribute 0 gold',
          'computer: Decline',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'unit horsemen': ["computer's at 3, with orders", "computer's at 21"],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 50],
          'computer to person: patience spent': [0, 5],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'unit:looks horsemen 21',
          'civ2-diplomacy:units-withdrawn computer person 1',
        ],
        feelings: ['computer to person: 40 to 50, for tribute-demand'],
        draws: 1,
        offered: [],
      });
    });

    // A demand is always there to make, as in the original, even where nothing would be paid. The page never says how much.
    it('refused by one that is cold and fears nothing: it declares war, as it is today', async (): Promise<void> => {
      expect(
        await hold(meet({ feeling: 70 }), 'person', ['DemandTribute'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy',
          'person: DemandTribute 0 gold',
          'computer: Decline',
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
          'computer to person: attitude': [70, 80],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: ['computer to person: 70 to 80, for tribute-demand'],
        draws: 1,
        offered: [],
      });
    });

    // A demand is always there to make, as in the original, even where nothing would be paid. The page never says how much.
    it('refused by one that is cold, afraid and penniless: war one time in three, as it is today', async (): Promise<void> => {
      const penniless = (chance: number) =>
        hold(
          afraid({ chance: [0, chance], computer: { gold: 0 }, feeling: 70 }),
          'person',
          ['Decline', 'DemandTribute']
        );

      expect(await penniless(0.3)).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.howdy',
          'person: DemandTribute 0 gold',
          'computer: Decline',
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
          'computer to person: attitude': [70, 80],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': [
            'EVER_MET',
            'WAR_THIS_TURN, MET_THIS_TURN, EVER_MET',
          ],
        },
        events: [],
        feelings: ['computer to person: 70 to 80, for tribute-demand'],
        draws: 2,
        offered: [],
      });
      expect(await penniless(0.4)).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: OfferPeace',
          'person: Decline (of Accept, Decline)',
          'computer: says civ2.howdy',
          'person: DemandTribute 0 gold',
          'computer: Decline',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [70, 80],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: ['computer to person: 70 to 80, for tribute-demand'],
        draws: 2,
        offered: [],
      });
    });
  });

  describe('a demand to withdraw', (): void => {
    const trespassing = (
      feeling: number,
      {
        chance,
        government,
        there = true,
      }: {
        chance?: number[];
        government?: 'republic' | 'democracy';
        // Whether any of its soldiers are near the person's city.
        there?: boolean;
      } = {}
    ) =>
      meet({
        ...(chance ? { chance } : {}),
        computer: {
          ...(government ? { government } : {}),
          cities: [
            { name: 'Ur', at: 21 },
            { name: 'Uruk', at: 48 },
          ],
          units: [
            ...(there ? [{ name: 'horsemen', at: 3, attack: 0 }] : []),
            { name: 'archers', at: 4, attack: 0 },
            { name: 'caravan', at: 2, attack: 0, traits: [TradeMissions] },
            { name: 'trireme', at: 12, attack: 0 },
          ],
        },
        feeling,
        person: { cities: [{ name: 'Rome', at: 1 }], gold: 0 },
        treaty: 'peace',
      });

    it('agreed: its soldiers within 2 tiles of a city go to their nearest city, and nothing else does', async (): Promise<void> => {
      expect(
        await hold(trespassing(40), 'person', ['DemandWithdrawal', 'Terminate'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: DemandWithdrawal',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'unit horsemen': ["computer's at 3, with orders", "computer's at 21"],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 42],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'unit:looks horsemen 21',
          'civ2-diplomacy:units-withdrawn computer person 1',
        ],
        feelings: ['computer to person: 40 to 42, for withdrawal'],
        draws: 1,
        offered: [],
      });
    });

    it('refused by one that is cold and fears nothing: war, and its soldiers stay', async (): Promise<void> => {
      expect(await hold(trespassing(80), 'person', ['DemandWithdrawal'])).eql({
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
          'computer to person: attitude': [80, 82],
          'computer to person: patience spent': [0, 2],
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
        feelings: ['computer to person: 80 to 82, for withdrawal'],
        draws: 2,
        offered: [],
      });
    });

    const cold = (
      government: 'republic' | 'democracy',
      chance: number,
      there: boolean = true
    ) =>
      hold(
        trespassing(80, { chance: [0, chance], government, there }),
        'person',
        ['DemandWithdrawal']
      );

    it('agreed by a Democracy as cold', async (): Promise<void> => {
      expect(await cold('democracy', 0.5)).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: DemandWithdrawal',
          'computer: Accept',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'unit horsemen': ["computer's at 3, with orders", "computer's at 21"],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [80, 82],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'unit:looks horsemen 21',
          'civ2-diplomacy:units-withdrawn computer person 1',
        ],
        feelings: ['computer to person: 80 to 82, for withdrawal'],
        draws: 2,
        offered: [],
      });
    });

    it('one time in two agreed by a Republic as cold, the other time war', async (): Promise<void> => {
      expect(await cold('republic', 0.49)).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: DemandWithdrawal',
          'computer: Accept',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'unit horsemen': ["computer's at 3, with orders", "computer's at 21"],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [80, 82],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'unit:looks horsemen 21',
          'civ2-diplomacy:units-withdrawn computer person 1',
        ],
        feelings: ['computer to person: 80 to 82, for withdrawal'],
        draws: 2,
        offered: [],
      });
      expect(await cold('republic', 0.5)).eql({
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
          'computer to person: attitude': [80, 82],
          'computer to person: patience spent': [0, 2],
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
        feelings: ['computer to person: 80 to 82, for withdrawal'],
        draws: 2,
        offered: [],
      });
    });

    // `units_moved` (`:1956-1977`), civ-clone/web-renderer#2206.
    it('with none of its units there, war from one that is cold, even a Democracy, and otherwise refused with nothing said of units', async (): Promise<void> => {
      const coldly = await cold('democracy', 0.5, false),
        warmly = await hold(trespassing(40, { there: false }), 'person', [
          'DemandWithdrawal',
          'Terminate',
        ]);

      expect(coldly.steps.slice(-3)).eql([
        'computer: Decline',
        'computer: says civ2.war',
        'computer: Terminate',
      ]);
      expect(coldly.changes['person and computer: declarations']).eql([
        'Peace',
        'War by computer',
      ]);
      expect(warmly.steps.slice(-3)).eql([
        'person: DemandWithdrawal',
        'computer: Decline',
        'person: Terminate',
      ]);
      expect(warmly.changes['computer to person: patience spent']).eql([0, 2]);
      expect(warmly.events).eql([]);
    });
  });

  it('cancelling an alliance: peace, 50 colder, 1 reputation lost, and both sides go home', async (): Promise<void> => {
    expect(
      await hold(
        meet({
          computer: {
            cities: [{ name: 'Ur', at: 20 }],
            units: [
              { name: 'horsemen', at: 4 },
              { name: 'caravan', at: 5, traits: [TradeMissions] },
              { name: 'trireme', at: 11 },
            ],
          },
          person: {
            cities: [
              { name: 'Rome', at: 1 },
              { name: 'Ostia', at: 9 },
            ],
            units: [
              { name: 'legion', at: 27 },
              { name: 'galley', at: 18 },
            ],
          },
          treaty: 'alliance',
        }),
        'person',
        ['CancelAlliance', 'Terminate']
      )
    ).eql({
      steps: [
        'person: Initiate',
        'computer: Accept',
        'computer: says civ2.greeting.0',
        'computer: says civ2.howdy-ally',
        'person: CancelAlliance',
        'computer: Accept',
        'person: Terminate',
      ],
      changes: {
        'person: reputation': [0, 1],
        'unit legion': ["person's at 27, with orders", "person's at 9"],
        'unit galley': ["person's at 18, with orders", "person's at 9"],
        'unit horsemen': ["computer's at 4, with orders", "computer's at 20"],
        'unit trireme': ["computer's at 11, with orders", "computer's at 20"],
        'person and computer: declarations': ['Alliance, Peace', 'Peace'],
        'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        'computer to person: attitude': [40, 90],
        'computer to person: patience spent': [0, 1],
        'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
      },
      events: [
        'diplomacy:declaration-expired Alliance person',
        'player:declaration-expired computer Alliance person',
        'player:declaration-expired person Alliance person',
        'unit:looks legion 9',
        'unit:looks galley 9',
        'unit:looks horsemen 20',
        'unit:looks trireme 20',
        'civ2-diplomacy:alliance-cancelled person computer',
      ],
      feelings: ['computer to person: 40 to 90, for cancel-alliance'],
      draws: 1,
      offered: [],
    });
  });

  describe('an exchange of advances', (): void => {
    const behind = (options: Parameters<typeof meet>[0] = {}) =>
      meet({
        computer: { advances: [Wheel, Alphabet] },
        treaty: 'alliance',
        ...options,
        person: { advances: [Bronze], gold: 0, ...options.person },
      });

    // civ-clone/web-renderer#2206 (5).
    it('agreed: the person picks which advance it takes, and it is warmer for it', async (): Promise<void> => {
      expect(
        await hold(behind({ picks: Alphabet }), 'person', [
          'ExchangeKnowledge',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: ExchangeKnowledge Bronze',
          'computer: Accept',
          'person picks from Wheel, Alphabet',
          'person: Terminate',
        ],
        changes: {
          'person: advances': ['Bronze', 'Bronze, Alphabet'],
          'computer: advances': ['Wheel, Alphabet', 'Wheel, Alphabet, Bronze'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: attitude': [40, 38],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'advance:learned computer Bronze',
          'advance:learned person Alphabet',
        ],
        feelings: ['computer to person: 40 to 38, for exchange-knowledge'],
        draws: 1,
        offered: [],
      });
    });

    // civ-clone/web-renderer#2206 (5).
    it('agreed for its second-best advance: half as much warmer', async (): Promise<void> => {
      expect(
        await hold(
          behind({
            computer: { advances: [Wheel] },
            person: { advances: [Writing, Bronze] },
          }),
          'person',
          ['Decline', 'ExchangeKnowledge Bronze', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: ExchangeKnowledge Wheel',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy-ally',
          'person: ExchangeKnowledge Bronze',
          'computer: Accept',
          'person picks from Wheel',
          'person: Terminate',
        ],
        changes: {
          'person: advances': ['Writing, Bronze', 'Writing, Bronze, Wheel'],
          'computer: advances': ['Wheel', 'Wheel, Bronze'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: attitude': [40, 39],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'advance:learned computer Bronze',
          'advance:learned person Wheel',
        ],
        feelings: ['computer to person: 40 to 39, for exchange-knowledge'],
        draws: 1,
        offered: [],
      });
    });

    it('refused when it knows nothing the person lacks', async (): Promise<void> => {
      expect(
        await hold(
          behind({ computer: { advances: [] }, treaty: 'peace' }),
          'person',
          ['Decline', 'ExchangeKnowledge', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Bronze',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ExchangeKnowledge Bronze',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('refused for a vendetta', async (): Promise<void> => {
      expect(
        await hold(
          behind({ treaty: 'peace', vendettas: ['computer person'] }),
          'person',
          ['Decline', 'ExchangeKnowledge', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting-vendetta.0',
          'computer: DemandTribute Bronze',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ExchangeKnowledge Bronze',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('refused a person who made a sneak attack on it, unless allied', async (): Promise<void> => {
      const sneaky = (treaty: 'alliance' | 'peace') =>
        hold(
          behind({ flags: { 'person computer': SNEAK_ATTACK }, treaty }),
          'person',
          treaty === 'peace'
            ? ['Decline', 'ExchangeKnowledge', 'Terminate']
            : ['ExchangeKnowledge', 'Terminate']
        );

      expect(await sneaky('peace')).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Bronze',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ExchangeKnowledge Bronze',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': [
            'SNEAK_ATTACK, EVER_MET',
            'SNEAK_ATTACK, MET_THIS_TURN, EVER_MET',
          ],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
      expect((await sneaky('alliance')).changes).eql({
        'person: advances': ['Bronze', 'Bronze, Wheel'],
        'computer: advances': ['Wheel, Alphabet', 'Wheel, Alphabet, Bronze'],
        'person to computer: flags': [
          'SNEAK_ATTACK, EVER_MET',
          'SNEAK_ATTACK, MET_THIS_TURN, EVER_MET',
        ],
        'computer to person: patience spent': [0, 1],
        'computer to person: attitude': [40, 38],
        'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
      });
    });

    it('refused as petty when it is worth less: 1 more of its patience', async (): Promise<void> => {
      expect(
        await hold(
          behind({
            computer: { advances: [Wheel, Alphabet, Gunpowder] },
            person: { advances: [Writing, Bronze] },
          }),
          'person',
          ['ExchangeKnowledge Bronze', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: ExchangeKnowledge Bronze',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    // civ-clone/web-renderer#2206 (5).
    it('agreed above King while it builds something else', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            computer: {
              advances: [Wheel],
              cities: [{ name: 'Ur', at: 21 }],
            },
            level: 4,
            person: { advances: [Bronze] },
            treaty: 'alliance',
          }),
          'person',
          ['Decline', 'ExchangeKnowledge Bronze', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: ExchangeKnowledge Wheel',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.howdy-ally',
          'person: ExchangeKnowledge Bronze',
          'computer: Accept',
          'person picks from Wheel',
          'person: Terminate',
        ],
        changes: {
          'person: advances': ['Bronze', 'Bronze, Wheel'],
          'computer: advances': ['Wheel', 'Wheel, Bronze'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: attitude': [40, 38],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'advance:learned computer Bronze',
          'advance:learned person Wheel',
        ],
        feelings: ['computer to person: 40 to 38, for exchange-knowledge'],
        draws: 1,
        offered: [],
      });
    });

    // civ-clone/web-renderer#2206 (5).
    it('sold, not exchanged, to a cooling world leader, unless it offers a key to its armies', async (): Promise<void> => {
      const leader = (
        advance: typeof Wheel,
        raised: number,
        script: string[]
      ) =>
        hold(
          meet({
            computer: { advances: [Wheel] },
            feeling: 65,
            person: {
              advances: [advance],
              cities: [0, 2, 4, 6, 8].map((at) => ({ name: `City ${at}`, at })),
              gold: 1000,
            },
            treaty: 'peace',
          }),
          'person',
          [
            ...Array(raised).fill('Decline'),
            `ExchangeKnowledge ${advance.name}`,
            ...script,
          ]
        );

      expect(await leader(Bronze, 1, ['Accept', 'Terminate'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Bronze',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ExchangeKnowledge Bronze',
          'computer: SellAdvance Wheel for 260 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [1000, 740],
          'person: advances': ['Bronze', 'Bronze, Wheel'],
          'computer: gold': [0, 260],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['gold:received computer 260', 'advance:learned person Wheel'],
        feelings: [],
        draws: 1,
        offered: [],
      });
      expect(await leader(Bronze, 1, ['Decline', 'Terminate'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Bronze',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ExchangeKnowledge Bronze',
          'computer: SellAdvance Wheel for 260 gold',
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
        feelings: [],
        draws: 1,
        offered: [],
      });
      expect(await leader(Gunpowder, 2, ['Terminate'])).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: ExchangeKnowledge Wheel',
          'person: Decline (of Decline, Accept)',
          'computer: DemandTribute Gunpowder',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: ExchangeKnowledge Gunpowder',
          'computer: Accept',
          'person picks from Wheel',
          'person: Terminate',
        ],
        changes: {
          'person: advances': ['Gunpowder', 'Gunpowder, Wheel'],
          'computer: advances': ['Wheel', 'Wheel, Gunpowder'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: attitude': [65, 49],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'advance:learned computer Gunpowder',
          'advance:learned person Wheel',
        ],
        feelings: ['computer to person: 65 to 49, for exchange-knowledge'],
        draws: 1,
        offered: [],
      });
    });

    it('refused above King while it builds a wonder one of its advances leads to', async (): Promise<void> => {
      expect(
        await hold(
          behind({
            computer: {
              advances: [Wheel, Alphabet],
              cities: [{ name: 'Ur', at: 21, buildingWonderOf: Wheel }],
            },
            level: 4,
          }),
          'person',
          ['ExchangeKnowledge', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: ExchangeKnowledge Bronze',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('a sale offered instead, and bought: that was its answer, so nothing is refused', async (): Promise<void> => {
      expect(
        await hold(
          behind({ feeling: 70, person: { gold: 2000 }, treaty: 'contact' }),
          'person',
          ['Decline', 'ExchangeKnowledge', 'Accept']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Bronze',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude',
          'person: ExchangeKnowledge Bronze',
          'computer: SellAdvance Alphabet for 420 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person: gold': [2000, 1580],
          'person: advances': ['Bronze', 'Bronze, Alphabet'],
          'computer: gold': [0, 420],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'gold:received computer 420',
          'advance:learned person Alphabet',
        ],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('a sale offered instead, and not bought', async (): Promise<void> => {
      expect(
        await hold(
          behind({ feeling: 70, person: { gold: 2000 }, treaty: 'contact' }),
          'person',
          ['Decline', 'ExchangeKnowledge', 'Decline']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: DemandTribute Bronze',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude',
          'person: ExchangeKnowledge Bronze',
          'computer: SellAdvance Alphabet for 420 gold',
          'person: Decline (of Decline, Accept)',
          'computer: Decline',
          'computer: says civ2.patience',
          'computer: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 2],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });
  });

  describe('a war for hire', (): void => {
    const hired = (options: Parameters<typeof meet>[0] = {}) =>
      meet({
        chance: 0.5,
        treaty: 'peace',
        ...options,
        person: { gold: 2000, rank: 3, ...options.person },
        computer: { gold: 500, rank: 2, ...options.computer },
        others: {
          third: {
            rank: 1,
            units: [{ name: 'elephant', at: 40, attack: 4, defence: 4 }],
          },
        },
      });

    it('its price paid: it goes to war, and the target never learns why', async (): Promise<void> => {
      expect(
        await hold(
          hired({ chance: [0, 0.5], treaties: { 'person third': 'peace' } }),
          'person',
          ['JoinWar', 'Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: JoinWar third',
          'computer: DemandTribute 50 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [2000, 1950],
          'computer: gold': [500, 550],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'MERCENARY, MET_THIS_TURN, EVER_MET',
          ],
          'computer to third: flags': [
            'EVER_MET',
            'RECENT_CONTACT, AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to computer: flags': [
            'EVER_MET',
            'RECENT_CONTACT, WAR_THIS_TURN, EVER_MET',
          ],
        },
        events: ['gold:received computer 50'],
        feelings: [],
        draws: 2,
        offered: [],
      });
    });

    it('its price refused: no war', async (): Promise<void> => {
      expect(
        await hold(hired(), 'person', ['JoinWar', 'Decline', 'Terminate'])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.2',
          'computer: says civ2.howdy-peace',
          'person: JoinWar third',
          'computer: DemandTribute 50 gold',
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
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('its price more than the person has: it can only be refused', async (): Promise<void> => {
      expect(
        await hold(hired({ person: { gold: 10 } }), 'person', [
          'JoinWar',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.2',
          'computer: says civ2.howdy-peace',
          'person: JoinWar third',
          'computer: DemandTribute 50 gold',
          'person: Decline (of Decline)',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('found out by a target at peace with the person: the person is at war with it too, and it holds a vendetta', async (): Promise<void> => {
      expect(
        await hold(
          hired({ chance: [0, 0.49], treaties: { 'person third': 'peace' } }),
          'person',
          ['JoinWar', 'Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: JoinWar third',
          'computer: DemandTribute 50 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [2000, 1950],
          'computer: gold': [500, 550],
          'person and third: declarations': [
            'Peace',
            'Vendetta by third, War by person',
          ],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'person to third: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'MERCENARY, MET_THIS_TURN, EVER_MET',
          ],
          'computer to third: flags': [
            'EVER_MET',
            'RECENT_CONTACT, AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to person: attitude': [25, 50],
          'third to person: flags': ['EVER_MET', 'WAR_THIS_TURN, EVER_MET'],
          'third to computer: flags': [
            'EVER_MET',
            'RECENT_CONTACT, WAR_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'gold:received computer 50',
          'diplomacy:declaration-expired Peace person',
          'player:declaration-expired person Peace person',
          'player:declaration-expired third Peace person',
        ],
        feelings: ['third to person: 25 to 50, for mercenary'],
        draws: 2,
        offered: [],
      });
    });

    it("found out by the person's ally: the alliance ends", async (): Promise<void> => {
      expect(
        await hold(
          hired({
            chance: [0, 0.49],
            treaties: { 'person third': 'alliance' },
          }),
          'person',
          ['JoinWar', 'Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: JoinWar third',
          'computer: DemandTribute 50 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [2000, 1950],
          'computer: gold': [500, 550],
          'person and third: declarations': ['Alliance, Peace', 'Peace'],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'MERCENARY, MET_THIS_TURN, EVER_MET',
          ],
          'computer to third: flags': [
            'EVER_MET',
            'RECENT_CONTACT, AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to person: attitude': [25, 50],
          'third to computer: flags': [
            'EVER_MET',
            'RECENT_CONTACT, WAR_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'gold:received computer 50',
          'diplomacy:declaration-expired Alliance person',
          'player:declaration-expired person Alliance person',
          'player:declaration-expired third Alliance person',
        ],
        feelings: ['third to person: 25 to 50, for mercenary'],
        draws: 2,
        offered: [],
      });
    });

    it('found out by a target with no treaty with the person: nothing more', async (): Promise<void> => {
      expect(
        await hold(hired({ chance: [0, 0.49] }), 'person', [
          'JoinWar',
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: JoinWar third',
          'computer: DemandTribute 50 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [2000, 1950],
          'computer: gold': [500, 550],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'MERCENARY, MET_THIS_TURN, EVER_MET',
          ],
          'computer to third: flags': [
            'EVER_MET',
            'RECENT_CONTACT, AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to computer: flags': [
            'EVER_MET',
            'RECENT_CONTACT, WAR_THIS_TURN, EVER_MET',
          ],
        },
        events: ['gold:received computer 50'],
        feelings: [],
        draws: 2,
        offered: [],
      });
    });

    it('on its own ally: the price is higher, and that alliance ends in war', async (): Promise<void> => {
      expect(
        await hold(
          hired({
            person: { gold: 5000 },
            treaties: { 'computer third': 'alliance' },
          }),
          'person',
          ['JoinWar', 'Accept', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.2',
          'computer: says civ2.howdy-peace',
          'person: JoinWar third',
          'computer: DemandTribute 300 gold',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [5000, 4700],
          'computer: gold': [500, 800],
          'computer and third: declarations': [
            'Alliance, Peace',
            'War by computer',
          ],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'MERCENARY, MET_THIS_TURN, EVER_MET',
          ],
          'computer to third: flags': [
            'EVER_MET',
            'RECENT_CONTACT, AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to computer: flags': [
            'EVER_MET',
            'RECENT_CONTACT, WAR_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'gold:received computer 300',
          'diplomacy:declaration-expired Peace computer',
          'player:declaration-expired computer Peace computer',
          'player:declaration-expired third Peace computer',
          'diplomacy:declaration-expired Alliance computer',
          'player:declaration-expired computer Alliance computer',
          'player:declaration-expired third Alliance computer',
        ],
        feelings: [],
        draws: 2,
        offered: [],
      });
    });

    const rich = {
      computer: { gold: 3000 },
      person: { advances: [Bronze, Writing] },
    };

    it('the price of a richer computer player: two advances, given', async (): Promise<void> => {
      expect(
        await hold(hired(rich), 'person', [
          'Decline',
          'JoinWar',
          'Accept',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.2',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: JoinWar third',
          'computer: DemandTribute Writing',
          'person: Accept (of Decline, Accept)',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Writing, Bronze'],
          'computer and third: declarations': ['none', 'War by computer'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': [
            'EVER_MET',
            'MERCENARY, MET_THIS_TURN, EVER_MET',
          ],
          'computer to third: flags': [
            'EVER_MET',
            'RECENT_CONTACT, AGGRESSOR, AGGRESSOR_LONG, WAR_THIS_TURN, EVER_MET',
          ],
          'third to computer: flags': [
            'EVER_MET',
            'RECENT_CONTACT, WAR_THIS_TURN, EVER_MET',
          ],
        },
        events: [
          'advance:learned computer Writing',
          'advance:learned computer Bronze',
        ],
        feelings: [],
        draws: 2,
        offered: [],
      });
    });

    it('the price: two advances from 1000 gold, and gold below it', async (): Promise<void> => {
      const asked = async (gold: number): Promise<string[]> =>
        (
          await hold(
            hired({
              computer: { gold },
              person: { advances: [Bronze, Writing], gold: 900 },
            }),
            'person',
            ['Decline', 'JoinWar', 'Accept', 'Terminate']
          )
        ).events.filter((event) => !event.startsWith('player:'));

      expect(await asked(1000)).eql([
        'advance:learned computer Writing',
        'advance:learned computer Bronze',
      ]);
      expect(await asked(999)).eql(['gold:received computer 50']);
    });

    it('the price of a richer computer player: two advances, refused', async (): Promise<void> => {
      expect(
        await hold(hired(rich), 'person', [
          'Decline',
          'JoinWar',
          'Decline',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.2',
          'computer: DemandTribute Writing',
          'person: Decline (of Decline, Accept)',
          'computer: says civ2.attitude-peace',
          'person: JoinWar third',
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
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('refused outright when it fights the target already', async (): Promise<void> => {
      expect(
        await hold(
          hired({
            treaties: { 'computer third': 'war', 'person third': 'war' },
          }),
          'person',
          ['JoinWar', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.2',
          'computer: says civ2.howdy-peace',
          'person: JoinWar third',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('refused outright when it distrusts the person', async (): Promise<void> => {
      expect(
        await hold(hired({ reputations: { person: 7 } }), 'person', [
          'JoinWar',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.2',
          'computer: says civ2.howdy-peace',
          'person: JoinWar third',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });
  });

  describe('a sharing of maps', (): void => {
    const explorers = (options: Parameters<typeof meet>[0] = {}) =>
      meet({
        computer: { advances: [MapMaking], map: [2, 21, 22] },
        treaty: 'alliance',
        ...options,
        person: { advances: [MapMaking], map: [1, 2], ...options.person },
      });

    it('agreed: each learns the tiles the other knows, for 2 more of its patience', async (): Promise<void> => {
      expect(await hold(explorers(), 'person', ['ShareMaps', 'Terminate'])).eql(
        {
          steps: [
            'person: Initiate',
            'computer: Accept',
            'computer: says civ2.greeting.0',
            'computer: says civ2.howdy-ally',
            'person: ShareMaps',
            'computer: Accept',
            'person: Terminate',
          ],
          changes: {
            'person: map': ['1, 2', '1, 2, 21, 22'],
            'computer: map': ['2, 21, 22', '2, 21, 22, 1'],
            'person to computer: flags': [
              'EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
            'computer to person: patience spent': [0, 3],
            'computer to person: flags': [
              'EVER_MET',
              'MET_THIS_TURN, EVER_MET',
            ],
          },
          events: ['civ2-diplomacy:maps-shared person computer'],
          feelings: [],
          draws: 1,
          offered: [],
        }
      );
    });

    it("agreed without an alliance with the owner of Marco Polo's Embassy", async (): Promise<void> => {
      expect(
        await hold(
          explorers({
            feeling: 20,
            person: { wonders: [MarcoPolosEmbassy] },
            treaty: 'peace',
          }),
          'person',
          ['ShareMaps', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ShareMaps',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: map': ['1, 2', '1, 2, 21, 22'],
          'computer: map': ['2, 21, 22', '2, 21, 22, 1'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 3],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['civ2-diplomacy:maps-shared person computer'],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('refused: neither map changes', async (): Promise<void> => {
      expect(
        await hold(explorers({ treaty: 'peace' }), 'person', [
          'ShareMaps',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: ShareMaps',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });
  });

  describe('a gift', (): void => {
    it('of gold, twice: each gives back more of its patience', async (): Promise<void> => {
      expect(
        await hold(
          meet({ person: { gold: 400 }, spent: 2, treaty: 'peace' }),
          'person',
          ['Gift 100 gold', 'Gift 300 gold', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.impatient',
          'person: Gift 100 gold',
          'computer: Accept',
          'person: Gift 300 gold',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'person: gold': [400, 0],
          'computer: gold': [0, 400],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 1],
          'computer to person: patience spent': [2, 0],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['gold:received computer 100', 'gold:received computer 300'],
        feelings: [
          'computer to person: 40 to 28, for gift',
          'computer to person: 28 to 1, for gift',
        ],
        draws: 1,
        offered: [],
      });
    });

    it('of its best advance', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            person: { advances: [Writing, Bronze] },
            treaty: 'alliance',
          }),
          'person',
          ['Gift Writing', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: Gift Writing',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Writing'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 24],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['advance:learned computer Writing'],
        feelings: ['computer to person: 40 to 24, for gift'],
        draws: 1,
        offered: [],
      });
    });

    it('of its second-best advance', async (): Promise<void> => {
      expect(
        await hold(
          meet({
            person: { advances: [Writing, Bronze] },
            treaty: 'alliance',
          }),
          'person',
          ['Gift Bronze', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-ally',
          'person: Gift Bronze',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'Bronze'],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 32],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: ['advance:learned computer Bronze'],
        feelings: ['computer to person: 40 to 32, for gift'],
        draws: 1,
        offered: [],
      });
    });

    const giving = (options: Parameters<typeof meet>[0] = {}) =>
      meet({
        computer: {
          cities: [
            { name: 'Uruk', at: 48 },
            { name: 'Ur', at: 21 },
          ],
        },
        treaty: 'peace',
        ...options,
        person: {
          units: [
            { name: 'warriors', at: 1 },
            {
              name: 'catapult',
              at: 5,
              attack: 6,
              kind: { cost: 40, requires: Currency },
            },
          ],
          ...options.person,
        },
      });

    it("of its strongest unit: it goes to the computer player's nearest city, its orders dropped", async (): Promise<void> => {
      expect(
        await hold(giving({ chance: [0, 0.5] }), 'person', [
          'Gift catapult',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: Gift catapult',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'unit catapult': ["person's at 5, with orders", "computer's at 21"],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 28],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'unit:transferred catapult computer nobody',
          'unit:looks catapult 21',
        ],
        feelings: ['computer to person: 40 to 28, for gift'],
        draws: 2,
        offered: [],
      });
    });

    it('of a unit one time in two teaches it an advance toward the one the unit needs', async (): Promise<void> => {
      expect(
        await hold(giving({ chance: [0, 0.49] }), 'person', [
          'Gift catapult',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: Gift catapult',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'computer: advances': ['none', 'BronzeWorking'],
          'unit catapult': ["person's at 5, with orders", "computer's at 21"],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 28],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'unit:transferred catapult computer nobody',
          'unit:looks catapult 21',
          'advance:learned computer BronzeWorking',
        ],
        feelings: ['computer to person: 40 to 28, for gift'],
        draws: 2,
        offered: [],
      });
    });

    it('of a unit whose advance it knows: worth half, and teaches nothing', async (): Promise<void> => {
      expect(
        await hold(
          giving({
            computer: {
              advances: [Currency],
              cities: [{ name: 'Ur', at: 21 }],
            },
            person: {
              advances: [Currency],
              units: [
                {
                  name: 'catapult',
                  at: 5,
                  attack: 6,
                  kind: { cost: 40, requires: Currency },
                },
              ],
            },
          }),
          'person',
          ['Gift catapult', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: Gift catapult',
          'computer: Accept',
          'person: Terminate',
        ],
        changes: {
          'unit catapult': ["person's at 5, with orders", "computer's at 21"],
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: attitude': [40, 34],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [
          'unit:transferred catapult computer nobody',
          'unit:looks catapult 21',
        ],
        feelings: ['computer to person: 40 to 34, for gift'],
        draws: 1,
        offered: [],
      });
    });

    it('of a unit refused by a computer player with the stronger army', async (): Promise<void> => {
      // The person's army is 9, the catapult's 7 and the warriors' 2.
      const armed = (attack: number) =>
        hold(
          giving({
            chance: 0.5,
            computer: {
              cities: [{ name: 'Ur', at: 21 }],
              units: [{ name: 'elephant', at: 22, attack }],
            },
          }),
          'person',
          ['Gift catapult', 'Terminate']
        );

      expect((await armed(8)).steps).eql([
        'person: Initiate',
        'computer: Accept',
        'computer: says civ2.greeting.2',
        'computer: says civ2.howdy-peace',
        'person: Gift catapult',
        'computer: Accept',
        'person: Terminate',
      ]);
      expect(await armed(9)).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.2',
          'computer: says civ2.howdy-peace',
          'person: Gift catapult',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('of a unit refused by one with no city: it stays where it was', async (): Promise<void> => {
      expect(
        await hold(giving({ computer: {} }), 'person', [
          'Gift catapult',
          'Terminate',
        ])
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: Gift catapult',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });

    it('of a unit refused by one that knows what makes it obsolete', async (): Promise<void> => {
      expect(
        await hold(
          giving({
            computer: {
              advances: [Gunpowder],
              cities: [{ name: 'Ur', at: 21 }],
            },
            person: {
              advances: [Gunpowder],
              units: [
                {
                  name: 'catapult',
                  at: 5,
                  attack: 6,
                  kind: { obsoletedBy: Gunpowder },
                },
              ],
            },
          }),
          'person',
          ['Gift catapult', 'Terminate']
        )
      ).eql({
        steps: [
          'person: Initiate',
          'computer: Accept',
          'computer: says civ2.greeting.0',
          'computer: says civ2.howdy-peace',
          'person: Gift catapult',
          'computer: Decline',
          'person: Terminate',
        ],
        changes: {
          'person to computer: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
          'computer to person: patience spent': [0, 1],
          'computer to person: flags': ['EVER_MET', 'MET_THIS_TURN, EVER_MET'],
        },
        events: [],
        feelings: [],
        draws: 1,
        offered: [],
      });
    });
  });
});
