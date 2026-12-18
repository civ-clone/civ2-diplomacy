import * as flags from '../../lib/flags';
import { attitude, reputation } from '../../lib/relations';
import {
  activeDeclarations,
  declareWar,
  makeAlliance,
  makeCeasefire,
  makePeace,
} from '@civ-clone/base-diplomacy/lib/declareWar';
import {
  lastContact,
  recordContact,
} from '@civ-clone/base-diplomacy/lib/lastContact';
import position, { Side } from './position';
import Advance from '@civ-clone/core-science/Advance';
import AttitudeChanged from '@civ-clone/core-diplomacy/Rules/Attitude/Changed';
import BorderRecord from '../../Records/BorderRecord';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import Declaration from '@civ-clone/core-diplomacy/Declaration';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Embassy from '@civ-clone/base-unit-action-establish-embassy/Embassy';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import LandMass from '@civ-clone/core-world/LandMass';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Player from '@civ-clone/core-player/Player';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import BuildCost from '@civ-clone/core-city-build/Rules/BuildCost';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import SenateRecord from '../../Records/SenateRecord';
import SenateScandal from '../../Rules/SenateScandal';
import Wonder from '@civ-clone/core-wonder/Wonder';
import callForHelp, { callAlly } from '../../lib/callForHelp';
import { getRules } from '../../registerRules';
import { noteIntruders } from '../../lib/border';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import termsIn from './termsIn';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';

// Talks held from their opening to their end, with everything they change: who has what, where the units are, every
//  treaty between every pair, what each thinks of the other, and what was announced. The world is one row of tiles:
//  land at 0 to 9, 20 to 29 and 40 to 49, and water between.

const ROW = 50;

const isLand = (index: number): boolean => Math.floor(index / 10) % 2 === 0;

export type Treaty = 'war' | 'contact' | 'ceasefire' | 'peace' | 'alliance';

export interface UnitSpec {
  name: string;
  at: number;
  attack?: number;
  defence?: number;
  traits?: Function[];
  // What kind of unit it is: the advances it needs and is made obsolete by, and its cost in shields (`Kind`).
  kind?: Kind;
}

// A kind of thing that can be built.
export interface Kind {
  cost?: number;
  obsoletedBy?: typeof Advance;
  requires?: typeof Advance;
}

export interface CitySpec {
  name: string;
  at: number;
  // The advance a wonder it is building needs.
  buildingWonderOf?: typeof Advance;
  // Who founded it, when not its owner.
  founder?: string;
}

export interface Party extends Omit<Side, 'cities' | 'units' | 'human'> {
  cities?: CitySpec[];
  // The tiles on its map.
  map?: number[];
  // Its Senate: the turn's roll, 0 to 99, and whether it is in session.
  senate?: [number, boolean];
  units?: UnitSpec[];
}

export interface Meet {
  person?: Party;
  computer?: Party;
  // More computer players, by name.
  others?: { [name: string]: Party };
  // The treaty between the person and the computer player, and between any other two (`'person third'`), the first
  //  named declaring any war.
  treaty?: Treaty;
  treaties?: { [pair: string]: Treaty };
  // The computer player's attitude toward the person, and any other (`'third person'`).
  feeling?: number;
  feelings?: { [pair: string]: number };
  reputations?: { [name: string]: number };
  // What the first named allows the second against its reputation.
  credits?: { [pair: string]: number };
  // Who holds a vendetta against whom.
  vendettas?: string[];
  flags?: { [pair: string]: number };
  // The patience the computer player has spent on the person already.
  spent?: number;
  level?: number;
  turn?: number;
  // The turn the two last met, `null` if they never have, and whether they are in contact.
  met?: number | null;
  contact?: boolean;
  // Any who have never met (`'person third'`): no contact was ever made.
  strangers?: string[];
  // Whose help against whom the computer player will ask for, as the person's ally.
  callsForHelpAgainst?: string;
  // The person's units the computer player wants gone, by name.
  intruders?: string[];
  // What every chance drawn in the talks comes to, or each in turn: exactly as many as are drawn.
  chance?: number | number[];
  // The advance the person picks when asked to, the first offered unless given.
  picks?: typeof Advance;
}

const flagNames = Object.entries(flags).filter(
  (entry): entry is [string, number] =>
    typeof entry[1] === 'number' &&
    !['TURN_BITS', 'SIGNING_CLEARS', 'WAR_END_CLEARS'].includes(entry[0])
);

/**
 * Every rule the talks run by, registered in one place, once everything the rules read is there for them to hold on
 *  to. THIS WIRING IS THE ONLY PART OF THESE TESTS A REBUILD MAY CHANGE (it will add core-deal's rules here). What the
 *  tests expect stays as it is.
 */
const registerTheRules = ({
  costOf,
  dependencies,
  emitted,
  felt,
  random,
}: {
  costOf: (item: unknown) => number | undefined;
  dependencies: ReturnType<typeof position>['dependencies'];
  emitted: unknown[][];
  felt: (
    holder: Player,
    toward: Player,
    from: number | undefined,
    to: number,
    reason: string | undefined
  ) => void;
  random: () => number;
}): void => {
  const engine = {
    emit: (...event: unknown[]) => emitted.push(event),
  } as any;

  termsIn(dependencies);
  dependencies.ruleRegistry.register(
    ...getRules(dependencies, { engine, rng: random as any }),
    new BuildCost(
      new Criterion(
        (item: { item(): unknown }) => costOf(item.item()) !== undefined
      ),
      new Effect((item: { item(): unknown }) => ({
        value: () => costOf(item.item()),
      })) as any
    ),
    new SenateScandal(
      new Effect((player: Player, other: Player): void => {
        emitted.push(['senate:scandal', player, other]);
      })
    ),
    new AttitudeChanged(new Effect(felt))
  );
};

export const meet = (options: Meet = {}) => {
  const {
      person = {},
      computer = {},
      others = {},
      treaty = 'contact',
      feeling = 40,
      level = 3,
      turn = 100,
      met = 80,
      chance = 0,
    } = options,
    parties: [string, Party][] = [
      ['person', person],
      ['computer', computer],
      ...Object.entries(others),
    ],
    names = parties.map(([name]) => name),
    // Attitudes are drawn as players make contact: 0 until the talks open.
    dial = { drawn: 0, open: false },
    random = (): number => {
      if (!dial.open) {
        return 0;
      }

      // One more than was given fails the talks as they end (`hold`).
      return Array.isArray(chance)
        ? chance[dial.drawn++] ?? 0
        : (dial.drawn++, chance);
    },
    setUp = position(
      parties.map(([name, { cities, map, senate, units, ...side }]) => ({
        ...side,
        human: name === 'person',
      })),
      { level, registerRules: false, turn }
    ),
    {
      advances,
      dependencies,
      emitted,
      gold,
      interactionRegistry,
      players,
      ruleRegistry,
    } = setUp,
    called = (name: string): Player => {
      const index = names.indexOf(name);

      if (index === -1) {
        throw new Error(`No player called ${name}`);
      }

      return players[index];
    },
    nameOf = (player: Player): string => names[players.indexOf(player)],
    pairOf = (pair: string): [Player, Player] => {
      const [one, other] = pair.split(' ');

      return [called(one), called(other)];
    },
    strange = (one: Player, other: Player): boolean =>
      (options.strangers ?? []).some((pair) =>
        [one, other].every((player) => pairOf(pair).includes(player))
      ),
    tiles: Tile[] = Array.from({ length: ROW }, (_, index) =>
      Object.assign(Object.create(Tile.prototype), {
        isWater: () => !isLand(index),
        distanceFrom: (other: Tile) => Math.abs(index - tiles.indexOf(other)),
        getNeighbours: () =>
          [tiles[index - 1], tiles[index + 1]].filter(
            (tile) => tile !== undefined
          ),
      })
    ),
    landMasses = [0, 20, 40].map(
      (start) => new LandMass(tiles.slice(start, start + 10))
    ),
    kindOf = new Map<unknown, Kind>(),
    maps = new Map(
      parties.map(([name, { map = [] }]) => [called(name), new Set(map)])
    ),
    units = parties.flatMap(([owner, { units: specs = [] }]) =>
      specs.map(({ name, at, attack = 1, defence = 1, traits = [], kind }) => {
        let player = called(owner),
          tile = tiles[at],
          orders: unknown = 'orders';

        // A class of its own, as each kind of unit has.
        const UnitType = class extends Unit {},
          unit: Unit = Object.assign(Object.create(UnitType.prototype), {
            id: () => name,
            attack: () => ({ value: () => attack }),
            defence: () => ({ value: () => defence }),
            hasTrait: (Trait: Function) => traits.includes(Trait),
            player: () => player,
            tile: () => tile,
            setTile: (to: Tile) => {
              tile = to;
            },
            setStatus: (status: unknown) => {
              orders = status;
            },
            transfer: (to: Player, city: unknown = null) => {
              player = to;
              emitted.push(['unit:transferred', name, to, city]);
            },
            applyVisibility: () =>
              emitted.push(['unit:looks', name, tiles.indexOf(tile)]),
          });

        kindOf.set(UnitType, kind ?? {});

        return {
          name,
          unit,
          where: () =>
            `${nameOf(player)}'s at ${tiles.indexOf(tile)}${
              orders === null ? '' : ', with orders'
            }`,
        };
      })
    ),
    cities = parties.flatMap(([owner, { cities: specs = [] }]) =>
      specs.map(({ name, at, buildingWonderOf, founder = owner }) => {
        const WonderType = class extends Wonder {};

        kindOf.set(WonderType, { requires: buildingWonderOf });

        return {
          building: () =>
            buildingWonderOf === undefined ? null : { item: () => WonderType },
          name,
          player: () => called(owner),
          originalPlayer: () => called(founder),
          tile: () => tiles[at],
          tiles: () => ({ entries: () => [] }),
        };
      })
    ),
    asked: string[] = [],
    feelings: string[] = [],
    research = dependencies.playerResearchRegistry;

  Object.assign(dependencies.landMassRegistry, { entries: () => landMasses });
  Object.assign(dependencies.unitRegistry, {
    getByPlayer: (player: Player) =>
      units
        .map(({ unit }) => unit)
        .filter((unit: Unit) => unit.player() === player),
  });
  Object.assign(dependencies.cityRegistry, {
    getByPlayer: (player: Player) =>
      cities.filter((city) => city.player() === player),
  });
  Object.assign(dependencies.clientRegistry, {
    getByPlayer: (player: Player) => ({
      chooseFromList: async (meta: {
        choices(): { value(): typeof Advance }[];
      }) => {
        const choices = meta.choices().map((choice) => choice.value());

        asked.push(
          `${nameOf(player)} picks from ${choices
            .map((choice) => choice.name)
            .join(', ')}`
        );

        return options.picks ?? choices[0];
      },
    }),
  });

  Object.assign(dependencies.requirementRegistry!, {
    for: (Type: unknown, relation: 'obsoletedBy' | 'requires') =>
      [kindOf.get(Type)?.[relation]]
        .filter((target) => target !== undefined)
        .map((target) => ({ targets: [target] })),
  });
  Object.assign(dependencies.wonderRegistry!, { entries: () => [] });
  Object.assign(dependencies, {
    cityBuildRegistry: {
      getByCity: (city: unknown) => ({
        building: () => (city as (typeof cities)[number]).building(),
      }),
    },
    playerWorldRegistry: {
      getByPlayer: (player: Player) => {
        const map = maps.get(player)!;

        return {
          includes: (tile: Tile) => map.has(tiles.indexOf(tile)),
          register: (...learned: Tile[]) =>
            learned.forEach((tile) => map.add(tiles.indexOf(tile))),
          tiles: () => [...map].map((index) => ({ tile: () => tiles[index] })),
        };
      },
    },
  });

  // What each is paid, and learns, is heard in its place among the events.
  Object.assign(dependencies, {
    playerResearchRegistry: {
      getByPlayer: (player: Player) => ({
        ...research.getByPlayer(player),
        addAdvance: (AdvanceType: typeof Advance): void => {
          advances.get(player)!.push(AdvanceType);
          emitted.push(['advance:learned', player, AdvanceType.name]);
        },
      }),
    },
    playerTreasuryRegistry: {
      getByPlayerAndType: (player: Player) => ({
        value: () => gold.get(player)!,
        add: (value: number): void => {
          gold.set(player, gold.get(player)! + value);
          emitted.push(['gold:received', player, value]);
        },
        subtract: (value: number): void => {
          gold.set(player, gold.get(player)! - value);
        },
      }),
    },
  });

  registerTheRules({
    costOf: (item) =>
      kindOf.has(item) ? kindOf.get(item)!.cost ?? 10 : undefined,
    dependencies,
    emitted,
    felt: (holder, toward, from, to, reason) =>
      feelings.push(
        `${nameOf(holder)} to ${nameOf(toward)}: ${
          from ?? 'none'
        } to ${to}, for ${reason ?? 'no reason'}`
      ),
    random,
  });

  players.forEach((one, index) =>
    players.slice(index + 1).forEach((other) => {
      if (!strange(one, other)) {
        makeContact(interactionRegistry, one, other, ruleRegistry, setUp.clock);
      }
    })
  );

  Object.entries({
    'computer person': treaty,
    ...(options.treaties ?? {}),
  }).forEach(([pair, between]) => {
    const [one, other] = pairOf(pair);

    ({
      war: () => declareWar(dependencies, one, other),
      contact: () => undefined,
      ceasefire: () => makeCeasefire(dependencies, one, other),
      peace: () => makePeace(dependencies, one, other),
      alliance: () => makeAlliance(dependencies, one, other),
    })[between]();
  });

  (options.vendettas ?? []).forEach((pair) =>
    interactionRegistry.register(
      new Vendetta(...pairOf(pair), new Never(), ruleRegistry)
    )
  );

  Object.entries({
    'computer person': feeling,
    ...(options.feelings ?? {}),
  }).forEach(([pair, value]) =>
    attitude(dependencies).set(...pairOf(pair), value)
  );
  Object.entries(options.reputations ?? {}).forEach(([name, value]) =>
    reputation(dependencies).set(called(name), value)
  );
  Object.entries(options.credits ?? {}).forEach(([pair, value]) =>
    reputation(dependencies).setCredit(...pairOf(pair), value)
  );

  parties.forEach(([name, { senate }]) => {
    if (senate !== undefined) {
      interactionRegistry.register(
        new SenateRecord(called(name), ...senate, ruleRegistry)
      );
    }
  });

  if (options.callsForHelpAgainst !== undefined) {
    callAlly(
      dependencies,
      called('computer'),
      called('person'),
      called(options.callsForHelpAgainst)
    );
  }

  if (options.intruders !== undefined) {
    noteIntruders(
      dependencies,
      called('computer'),
      called('person'),
      units
        .filter(({ name }) => options.intruders!.includes(name))
        .map(({ unit }) => unit)
    );
  }

  if (options.spent !== undefined) {
    patience(dependencies, called('computer'), called('person')).spend(
      options.spent
    );
  }

  // Some turns later: nothing signed or met since, and the two last talked on turn `met`.
  players.forEach((one, index) =>
    players.slice(index + 1).forEach((other) => {
      flags.clearBoth(
        dependencies,
        one,
        other,
        flags.TURN_BITS | flags.RECENT_CONTACT
      );

      // A turn below 0 stands for never.
      if (!strange(one, other)) {
        recordContact(dependencies, one, other, met ?? -1);
      }
    })
  );

  if (options.contact === false) {
    interactionRegistry
      .getByPlayers(called('computer'), called('person'))
      .filter((interaction) => interaction instanceof Contact)
      .forEach((contact) => interactionRegistry.unregister(contact));
  }

  Object.entries(options.flags ?? {}).forEach(([pair, value]) =>
    flags.setFlag(dependencies, ...pairOf(pair), value)
  );

  emitted.length = 0;
  feelings.length = 0;
  dial.open = true;

  return {
    ...setUp,
    asked,
    called,
    chance,
    dial,
    feelings,
    maps,
    computer: called('computer'),
    nameOf,
    names,
    person: called('person'),
    units,
  };
};

export type SetUp = ReturnType<typeof meet>;

export type State = { [what: string]: string | number };

/** Everything the talks could change, by name. */
export const snapshot = (setUp: SetUp): State => {
  const {
      advances,
      dependencies,
      gold,
      interactionRegistry,
      maps,
      nameOf,
      players,
      units,
    } = setUp,
    state: State = {},
    list = (items: string[]): string => items.join(', ') || 'none';

  players.forEach((player) => {
    const name = nameOf(player);

    state[`${name}: gold`] = gold.get(player)!;
    state[`${name}: advances`] = list(
      advances.get(player)!.map((AdvanceType) => AdvanceType.name)
    );
    state[`${name}: map`] = list([...maps.get(player)!].map(String));
    state[`${name}: reputation`] = reputation(dependencies).get(player);
  });

  units.forEach(({ name, where }) => {
    state[`unit ${name}`] = where();
  });

  players.forEach((one, index) =>
    players.slice(index + 1).forEach((other) => {
      const pair = `${nameOf(one)} and ${nameOf(other)}`,
        between = interactionRegistry.getByPlayers(one, other);

      // Who declared a war, or holds a grudge, is part of it; a treaty is both sides'.
      state[`${pair}: declarations`] = list(
        activeDeclarations(dependencies, Declaration, one, other)
          .map((declaration) =>
            ['War', 'Vendetta', 'ShamPeace'].includes(
              declaration.constructor.name
            )
              ? `${declaration.constructor.name} by ${nameOf(
                  declaration.players()[0]
                )}`
              : declaration.constructor.name
          )
          .sort()
      );
      state[`${pair}: contacts`] = between.filter(
        (interaction) => interaction instanceof Contact
      ).length;
      state[`${pair}: last contact`] =
        lastContact(dependencies, one, other) ?? 'never';
    })
  );

  players.forEach((one) =>
    players
      .filter((other) => other !== one)
      .forEach((other) => {
        const pair = `${nameOf(one)} to ${nameOf(other)}`,
          bits = flags.flagsOf(dependencies, one, other),
          help = callForHelp(dependencies, one, other);

        state[`${pair}: attitude`] =
          attitude(dependencies).get(one, other) ?? 'none';
        state[`${pair}: patience spent`] = patience(
          dependencies,
          one,
          other
        ).spent();
        state[`${pair}: credit`] = reputation(dependencies).credit(one, other);
        state[`${pair}: flags`] = list(
          flagNames
            .filter(([, bit]) => (bits & bit) !== 0)
            .map(([name]) => name)
        );
        state[`${pair}: embassies`] = interactionRegistry
          .getByPlayers(one, other)
          .filter(
            (interaction) =>
              interaction instanceof Embassy && interaction.holder() === one
          ).length;
        state[`${pair}: units noted`] = list(
          interactionRegistry
            .getByPlayers(one, other)
            .flatMap((interaction) =>
              interaction instanceof BorderRecord &&
              interaction.holder() === one
                ? interaction.intruders()
                : []
            )
        );
        state[`${pair}: call for help against`] =
          help === null ? 'nobody' : nameOf(help);
      })
  );

  return state;
};

/** What differs between two snapshots, and nothing else. */
export const changes = (
  before: State,
  after: State
): { [what: string]: [string | number, string | number] } =>
  Object.fromEntries(
    Object.keys({ ...before, ...after })
      .filter((key) => before[key] !== after[key])
      .map((key) => [key, [before[key], after[key]]])
  );

const itemName = (setUp: SetUp, item: Advance | Gold | Unit | Player): string =>
  item instanceof Gold
    ? `${item.value()} gold`
    : item instanceof Player
    ? setUp.nameOf(item)
    : item instanceof Unit
    ? item.id()
    : item.sourceClass().name;

/** A step in words: what kind it is, and what or whom it is about. */
const describeStep = (setUp: SetUp, step: IAction): string => {
  if (step instanceof Dialogue) {
    const about = (step as unknown as { about?(): Player }).about?.();

    return `says ${step.key()}${
      about === undefined ? '' : ` about ${setUp.nameOf(about)}`
    }`;
  }

  const detail = step as unknown as {
      advance?(): Advance;
      advances?(): Advance[];
      against?(): Player;
      gift?(): Advance | Gold | Unit;
      price?(): Gold;
      tribute?(): Advance | Gold;
    },
    items = [
      detail.against?.(),
      detail.gift?.(),
      detail.tribute?.(),
      detail.advance?.(),
      detail.price?.(),
      ...(detail.advances?.() ?? []),
    ].filter((item): item is Advance => item !== undefined);

  return [
    step.constructor.name,
    items.map((item) => itemName(setUp, item)).join(' for '),
  ]
    .filter((part) => part !== '')
    .join(' ');
};

const describeEvent = (setUp: SetUp, event: unknown[]): string =>
  event
    .map((part) =>
      part instanceof Player
        ? setUp.nameOf(part)
        : part === null
        ? 'nobody'
        : typeof part === 'object'
        ? part!.constructor.name
        : String(part)
    )
    .join(' ');

export interface Held {
  // Every step, in order; the person's answers with what they could choose from.
  steps: string[];
  changes: ReturnType<typeof changes>;
  // What was announced, paid and learned, in order.
  events: string[];
  // Each change of attitude, and the reason given for it.
  feelings: string[];
  // How many chances were drawn.
  draws: number;
  // The steps offered to the person when the script ran out: none once the talks are over.
  offered: string[];
}

/**
 * Holds talks, opened by `by`, the person choosing as `script` says: each entry a step's class (`'Accept'`), or a step
 *  in full (`'Gift 100 gold'`). Its emissary is received, unless `received` is false, and its words acknowledged,
 *  without the script's saying so. Stops when the script runs out and the person has a choice to make, or when the
 *  talks end.
 */
export const hold = async (
  setUp: SetUp,
  by: 'person' | 'computer',
  script: string[] = [],
  { received = true }: { received?: boolean } = {}
): Promise<Held> => {
  const { computer, emitted, person, ruleRegistry } = setUp,
    negotiation = new Negotiation(
      ...(by === 'person' ? [person, computer] : [computer, person]),
      ruleRegistry
    ),
    before = snapshot(setUp),
    choices = [...script],
    steps: string[] = [],
    label = (step: IAction) => describeStep(setUp, step);

  let offered: string[] = [];

  while (!negotiation.terminated()) {
    const on = negotiation.nextSteps(),
      last = negotiation.lastInteraction(),
      whose = on[0].by(),
      answering = on.some((step) => step instanceof Resolution);

    if (on.some((step) => step.by() !== whose)) {
      throw new Error('Steps are offered to both sides at once');
    }

    if (steps.length > 100) {
      throw new Error(`The talks never end: ${steps.join('; ')}`);
    }

    let step = on[0];

    if (whose === computer || last === null) {
      if (on.length !== 1) {
        throw new Error(`${setUp.nameOf(whose)} has ${on.length} steps`);
      }
    } else if (last instanceof Dialogue) {
      if (on.map(label).join() !== 'Acknowledge') {
        throw new Error(`Words can only be acknowledged, not ${on.map(label)}`);
      }
    } else {
      const wanted =
        last instanceof Initiate
          ? received
            ? 'Accept'
            : 'Decline'
          : choices.shift();

      if (wanted === undefined) {
        offered = on.map(label);

        break;
      }

      const found = on.find((choice) =>
        [choice.constructor.name, label(choice)].includes(wanted)
      );

      if (found === undefined) {
        throw new Error(
          `No ${wanted} among ${on.map(label).join(', ')} after ${steps.join(
            '; '
          )}`
        );
      }

      step = found;
    }

    if (!(last instanceof Dialogue)) {
      steps.push(
        `${setUp.nameOf(whose)}: ${label(step)}${
          whose === person && answering
            ? ` (of ${on.map(label).join(', ')})`
            : ''
        }`
      );
    }

    const asked = setUp.asked.length;

    negotiation.proceed(step);

    if (step instanceof Resolution) {
      await step.proposal().resolve(step);
    }

    steps.push(...setUp.asked.slice(asked));
  }

  if (choices.length > 0) {
    throw new Error(
      `The talks ended before ${choices.join(', ')}: ${steps.join('; ')}`
    );
  }

  if (Array.isArray(setUp.chance) && setUp.dial.drawn !== setUp.chance.length) {
    throw new Error(
      `${setUp.chance.length} chances given, ${
        setUp.dial.drawn
      } drawn: ${steps.join('; ')}`
    );
  }

  return {
    steps,
    changes: changes(before, snapshot(setUp)),
    events: emitted.map((event) => describeEvent(setUp, event)),
    feelings: setUp.feelings,
    draws: setUp.dial.drawn,
    offered,
  };
};
