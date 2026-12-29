import {
  AUDIENCE_DUE,
  HOSTILE_INTENT,
  RECENT_CONTACT,
  hasFlag,
  setFlag,
} from '../lib/flags';
import { Alphabet, BronzeWorking } from '@civ-clone/civ2-science/Advances';
import {
  TreatyLevel,
  treatyLevel,
} from '@civ-clone/base-diplomacy/lib/treatyLevel';
import { atWar, inContact } from '../lib/standing';
import {
  civsMeet,
  civsMeetAlliance,
  countIncidents,
  incidentWeight,
} from '../lib/rules/turnStart';
import {
  declareWar,
  makeAlliance,
  makePeace,
} from '@civ-clone/base-diplomacy/lib/declareWar';
import position, { Side } from './lib/position';
import ConductsDiplomacy from '../Rules/ConductsDiplomacy';
import Effect from '@civ-clone/core-rule/Effect';
import GreatWall from '@civ-clone/base-wonder-great-wall/GreatWall';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import alliesJoinWar from '../lib/alliances';
import { askAudience } from '../lib/audiences';
import { attitude } from '../lib/relations';
import conductsDiplomacy from '../lib/conductsDiplomacy';
import { declareWarQuietly } from '../lib/effects';
import { evaluate } from '../lib/evaluate';
import { expect } from 'chai';
import { hold, meet as talksOf } from './lib/talksEndings';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import { meetingOf } from '../lib/talks';
import { warned } from '../lib/border';

// A game whose player at `apart` is kept out of the package's diplomacy by a rule, as an add-on's own kind of player is.
const setUp = (
    sides: Side[],
    options: Parameters<typeof position>[1] = {},
    apart = 0
  ) => {
    const game = position(sides, options);

    game.ruleRegistry.register(
      new ConductsDiplomacy(
        new Effect(
          (one: Player, other: Player): boolean =>
            ![one, other].includes(game.players[apart])
        )
      )
    );

    return {
      ...game,
      meet: (one: Player, other: Player): void => {
        makeContact(
          game.interactionRegistry,
          one,
          other,
          game.ruleRegistry,
          game.clock
        );
      },
    };
  },
  pairs = {
    random: () => 0,
    nuclear: () => 0,
    republican: () => false,
    engine: { emit: () => {} } as any,
  };

describe('ConductsDiplomacy', (): void => {
  it('has everyone deal with everyone, until a rule says not', (): void => {
    const plain = position([{}, {}]),
      apart = setUp([{}, {}, {}]);

    expect(
      conductsDiplomacy(plain.dependencies, plain.players[0], plain.players[1])
    ).true;
    expect(
      conductsDiplomacy(apart.dependencies, apart.players[1], apart.players[0])
    ).false;
    expect(
      conductsDiplomacy(apart.dependencies, apart.players[1], apart.players[2])
    ).true;
  });

  it('leaves two that meet in contact, with no treaty, no war and nothing swapped', (): void => {
    // The first pair would make peace (each has the Great Wall), and the second go to war (neither fears the other).
    [[GreatWall], []].forEach((wonders) => {
      const { advances, dependencies, players } = setUp([
          { advances: [Alphabet], wonders },
          { advances: [BronzeWorking], wonders },
        ]),
        [one, two] = players;

      civsMeet(dependencies, one, two, pairs);

      expect(inContact(dependencies, one, two)).true;
      expect(treatyLevel(dependencies, one, two)).equal(TreatyLevel.Contact);
      expect(advances.get(one)).eql([Alphabet]);
    });
  });

  it('makes no alliance against one', (): void => {
    const { dependencies, meet, players } = setUp(
        [
          { human: true, rank: 9, cities: [0, 0, 0, 0, 0] },
          { rank: 1 },
          { rank: 2 },
        ],
        { turn: 201 }
      ),
      [apart, one, two] = players;

    [apart, one].forEach((player) => meet(player, two));
    makePeace(dependencies, one, two);
    civsMeetAlliance(dependencies, one, two, () => 0, pairs.engine);

    expect(treatyLevel(dependencies, one, two)).equal(TreatyLevel.Peace);
    expect(atWar(dependencies, one, apart)).false;
  });

  it('brings no ally into a war with one', (): void => {
    const { dependencies, meet, players } = setUp([{}, { human: true }, {}]),
      [apart, person, ally] = players;

    meet(ally, apart);
    makeAlliance(dependencies, person, ally);
    declareWar(dependencies, apart, person);

    expect(alliesJoinWar(dependencies, person, apart)).eql([]);
    expect(atWar(dependencies, ally, apart)).false;
  });

  it('asks for no audience, and holds no meeting', (): void => {
    const { dependencies, emitted, meet, players, ruleRegistry } = setUp([
        { rank: 2 },
        { human: true, rank: 1 },
      ]),
      [apart, person] = players;

    meet(apart, person);
    askAudience(dependencies, apart, person, {
      emit: (...args: unknown[]) => emitted.push(args),
    } as any);

    expect(hasFlag(dependencies, apart, person, AUDIENCE_DUE)).false;
    expect(emitted.map(([event]) => event)).not.include(
      'civ2-diplomacy:audience-due'
    );

    const felt = attitude(dependencies).get(apart, person),
      negotiation = new Negotiation(person, apart, ruleRegistry);

    negotiation.proceed(new Initiate(person, negotiation, ruleRegistry));

    expect(meetingOf(negotiation)).null;
    expect(attitude(dependencies).get(apart, person)).equal(felt);
  });

  it('keeps contact and peace as turns start, where others lose theirs or break it', (): void => {
    // Turn 160: contact lapses between computer players that haven't met of late, and one that means to break a treaty
    //  does.
    const { dependencies, meet, players, ruleRegistry } = setUp([{}, {}, {}], {
        turn: 160,
      }),
      [apart, one, two] = players;

    [
      [apart, one],
      [one, two],
    ].forEach(([player, other]) => {
      meet(player, other);
      makePeace(dependencies, player, other);
    });
    [
      [apart, one],
      [one, apart],
      [one, two],
    ].forEach(([player, other]) =>
      setFlag(dependencies, player, other, HOSTILE_INTENT)
    );
    // The turn before's meetings are forgotten.
    ruleRegistry.process(TurnStart, one);
    ruleRegistry.process(TurnStart, apart);
    ruleRegistry.process(TurnStart, one);

    expect(treatyLevel(dependencies, one, two)).not.equal(TreatyLevel.Peace);
    expect(treatyLevel(dependencies, one, apart)).equal(TreatyLevel.Peace);
    expect(inContact(dependencies, one, apart)).true;
  });

  it('lets contact lapse between others only, and leaves attitudes to a person as they were', (): void => {
    const { dependencies, meet, players, ruleRegistry } = setUp(
        [{}, {}, {}, { human: true }],
        { turn: 160 }
      ),
      [apart, one, two, person] = players;

    meet(apart, one);
    meet(two, one);
    meet(apart, person);
    attitude(dependencies).set(apart, person, 30);
    expect(hasFlag(dependencies, one, apart, RECENT_CONTACT)).true;

    // Once for the mark of a recent meeting, and once for the lapse.
    [one, apart, one, apart].forEach((player) =>
      ruleRegistry.process(TurnStart, player)
    );

    expect(inContact(dependencies, one, two)).false;
    expect(inContact(dependencies, one, apart)).true;
    expect(attitude(dependencies).get(apart, person)).equal(30);
  });

  it('counts no border incident by a person on its land', (): void => {
    [0, 2].forEach((apart) => {
      const { dependencies, meet, players } = setUp(
          [{}, { human: true }, {}],
          {},
          apart
        ),
        [holder, person] = players,
        [home, tile] = [{ isWater: () => false }, { isWater: () => false }],
        soldier = {
          id: () => 'soldier',
          player: () => person,
          attack: () => ({ value: () => 1 }),
        };

      meet(holder, person);
      countIncidents(
        {
          ...dependencies,
          cityRegistry: {
            getByPlayer: () => [
              {
                player: () => holder,
                tile: () => home,
                tiles: () => ({ entries: () => [home, tile] }),
              },
            ],
            getByTile: () => null,
          },
          unitRegistry: {
            ...dependencies.unitRegistry,
            getByTile: (at: unknown) => (at === tile ? [soldier] : []),
          },
        } as any,
        holder,
        true,
        () => 0
      );

      // Counted only by a holder that deals with them (which warns the unit; as they met this turn, no more comes of it).
      expect(incidentWeight(holder, person)).undefined;
      expect(warned(dependencies, soldier as any)).equal(apart === 2);
    });
  });

  it('still counts a war one of them declares', (): void => {
    const { dependencies, meet, players } = setUp([{}, {}]),
      [apart, one] = players;

    meet(apart, one);
    makePeace(dependencies, apart, one);
    declareWarQuietly(dependencies, one, apart);

    expect(atWar(dependencies, one, apart)).true;
  });

  // civ-clone/web-renderer#2427.
  describe("as the third player of others' talks", (): void => {
    type Options = Parameters<typeof talksOf>[0];

    // Talks where nobody deals with the player named, if any.
    const talks = (options: Options, apart?: string) => {
        const setUp = talksOf(options);

        if (apart !== undefined) {
          setUp.ruleRegistry.register(
            new ConductsDiplomacy(
              new Effect(
                (one: Player, other: Player): boolean =>
                  ![one, other].includes(setUp.called(apart))
              )
            )
          );
        }

        return setUp;
      },
      wars = (steps: string[]): string[] =>
        steps.filter((step) => step.includes('JoinWar'));

    it('is no target of a war it asks for', (): void => {
      const target = (apart?: string) => {
        const setUp = talks(
          {
            feelings: { 'computer third': 100, 'computer fourth': 100 },
            others: { third: {}, fourth: {} },
            treaties: {
              'computer third': 'contact',
              'computer fourth': 'contact',
            },
            treaty: 'peace',
          },
          apart
        );
        const { warTarget } = evaluate(
          setUp.dependencies,
          setUp.computer,
          setUp.person
        );

        return warTarget && setUp.nameOf(warTarget);
      };

      expect(target()).equal('fourth');
      expect(target('fourth')).equal('third');
    });

    it('is no target of an alliance it proposes', async (): Promise<void> => {
      const asked = async (apart?: string) =>
        wars(
          (
            await hold(
              talks(
                {
                  feeling: 20,
                  met: 180,
                  others: { third: { rank: 9 }, fourth: { rank: 8 } },
                  treaty: 'peace',
                  turn: 201,
                },
                apart
              ),
              'computer'
            )
          ).steps
        );

      expect(await asked()).eql(['computer: JoinWar fourth']);
      expect(await asked('fourth')).eql(['computer: JoinWar third']);
    });

    it('is no common enemy when an alliance is proposed to it', async (): Promise<void> => {
      const asked = async (apart?: string) =>
        wars(
          (
            await hold(
              talks(
                {
                  computer: { rank: 1 },
                  feeling: 60,
                  level: 0,
                  others: { third: { rank: 9 } },
                  person: { rank: 2 },
                  treaty: 'peace',
                },
                apart
              ),
              'person',
              ['ProposeAlliance']
            )
          ).steps
        );

      expect(await asked()).eql(['computer: JoinWar third']);
      expect(await asked('third')).eql([]);
    });

    it('is not among those a person can ask it to fight', async (): Promise<void> => {
      const offered = async (apart?: string) =>
        wars(
          (
            await hold(
              talks(
                { others: { third: {}, fourth: {} }, treaty: 'peace' },
                apart
              ),
              'person'
            )
          ).offered
        );

      expect(await offered()).eql(['JoinWar third', 'JoinWar fourth']);
      expect(await offered('third')).eql(['JoinWar fourth']);
    });

    it('is not spoken of as betrayed', async (): Promise<void> => {
      const denounced = async (apart?: string) =>
        (
          await hold(
            talks(
              {
                credits: { 'person third': -2 },
                feeling: 40,
                others: { third: {} },
                treaty: 'war',
              },
              apart
            ),
            'computer',
            ['Accept']
          )
        ).steps.filter((step) => step.includes('notorious'));

      expect(await denounced()).length(1);
      expect(await denounced('third')).eql([]);
    });
  });
});
