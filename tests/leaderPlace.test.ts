import Dependencies from '../lib/Dependencies';
import { attack, civilize, daring, expand } from '../lib/standing';
import { mood } from '../lib/readers';
import Aggressive from '@civ-clone/base-leader-trait-aggression/Aggression/Aggressive';
import AggressionNormal from '@civ-clone/base-leader-trait-aggression/Aggression/Normal';
import Friendly from '@civ-clone/base-leader-trait-aggression/Aggression/Friendly';
import Expansionist from '@civ-clone/base-leader-trait-development/Development/Expansionist';
import DevelopmentNormal from '@civ-clone/base-leader-trait-development/Development/Normal';
import Perfectionist from '@civ-clone/base-leader-trait-development/Development/Perfectionist';
import Militaristic from '@civ-clone/base-leader-trait-militarism/Militarism/Militaristic';
import MilitarismNormal from '@civ-clone/base-leader-trait-militarism/Militarism/Normal';
import Civilized from '@civ-clone/base-leader-trait-militarism/Militarism/Civilized';
import {
  AggressionScale,
  DevelopmentScale,
  MilitarismScale,
} from '@civ-clone/core-civilization/LeaderScale';
import { BoldnessScale } from '@civ-clone/base-leader-personality/Scales';
import { personalities } from '@civ-clone/base-leader-personality/Personality';
import defaultGame from '@civ-clone/core-game/defaultGame';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Leader from '@civ-clone/core-civilization/Leader';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Trait from '@civ-clone/core-civilization/Trait';
import TraitPlace from '@civ-clone/core-civilization/TraitPlace';
import { instance as traitPlaceRegistryInstance } from '@civ-clone/core-civilization/TraitPlaceRegistry';
import TraitRegistry from '@civ-clone/core-civilization/TraitRegistry';
import { expect } from 'chai';

class SomeLeader extends Leader {}

// A trait from no package this one knows of.
class Unheard extends Trait {
  constructor(LeaderType: typeof Leader) {
    super(LeaderType, 0);
  }
}

type TraitType = new (LeaderType: typeof Leader) => Trait;

const ledWith = (
  ...traits: TraitType[]
): { player: Player; traitRegistry: TraitRegistry } => {
  const traitRegistry = new TraitRegistry(),
    player = new Player(new RuleRegistry()),
    civilization = new Civilization();

  traitRegistry.register(
    ...traits.map((TraitType) => new TraitType(SomeLeader))
  );
  player.setCivilization(civilization);
  civilization.setLeader(new SomeLeader(traitRegistry));

  return { player, traitRegistry };
};

describe("the leader's attitudes", (): void => {
  it('should read its mood from the leader’s trait, and none as the middle', (): void => {
    (
      [
        [Aggressive, 1],
        [AggressionNormal, 0],
        [Friendly, -1],
      ] as [TraitType, number][]
    ).forEach(([TraitType, expected]) => {
      const { player, traitRegistry } = ledWith(TraitType);

      expect(mood({ traitRegistry } as Dependencies, player)).to.equal(
        expected
      );
    });

    const { player, traitRegistry } = ledWith();

    expect(mood({ traitRegistry } as Dependencies, player)).to.equal(0);
  });

  it('should go by how bold a player is, given a place of its own there, whatever its aggression (civ-clone/web-renderer#2361)', (): void => {
    const { player, traitRegistry } = ledWith(Aggressive),
      read = () => [
        mood({ traitRegistry } as Dependencies, player),
        attack({ traitRegistry } as Dependencies, player),
      ],
      registry = defaultGame.extension(personalities),
      personality = registry.forPlayer(player);

    try {
      expect(read()).to.eql([1, 1]);

      personality.setPlace(AggressionScale, 0);

      expect(read()).to.eql([0, 0]);

      personality.setPlace(BoldnessScale, -1);

      expect(read()).to.eql([-1, -1]);
    } finally {
      registry.unregister(personality);
    }
  });

  it('should dare one step by its leader, and up to four by a place of its own on how bold it is (civ-clone/web-renderer#2361)', (): void => {
    const { player, traitRegistry } = ledWith(Aggressive),
      read = () => daring({ traitRegistry } as Dependencies, player),
      registry = defaultGame.extension(personalities),
      personality = registry.forPlayer(player);

    try {
      expect(read()).to.equal(1);

      personality.setPlace(AggressionScale, -1);
      expect(read()).to.equal(-1);

      (
        [
          // The dial's steps, a fifth each: as far one way as the other, and whole.
          [-1, -4],
          [-0.8, -3],
          [-0.6, -2],
          [-0.4, -2],
          [-0.2, -1],
          [0, 0],
          [0.2, 1],
          [0.4, 2],
          [0.6, 2],
          [0.8, 3],
          [1, 4],
          // Halves between them go outwards, both ways.
          [-0.125, -1],
          [0.125, 1],
        ] as [number, number][]
      ).forEach(([place, expected]) => {
        personality.setPlace(BoldnessScale, place);
        expect(read()).to.equal(expected);
      });
    } finally {
      registry.unregister(personality);
    }
  });

  it('should count a trait it has never heard of towards its mood', (): void => {
    const place = new TraitPlace(Unheard, AggressionScale, 1),
      { player, traitRegistry } = ledWith(Unheard);

    traitPlaceRegistryInstance.register(place);

    try {
      expect(mood({ traitRegistry } as Dependencies, player)).to.equal(1);
    } finally {
      traitPlaceRegistryInstance.unregister(place);
    }

    expect(mood({ traitRegistry } as Dependencies, player)).to.equal(0);
  });

  it('should read its attack from the leader’s trait, and none as the middle', (): void => {
    (
      [
        [Aggressive, 1],
        [AggressionNormal, 0],
        [Friendly, -1],
      ] as [TraitType, number][]
    ).forEach(([TraitType, expected]) => {
      const { player, traitRegistry } = ledWith(TraitType);

      expect(attack({ traitRegistry } as Dependencies, player)).to.equal(
        expected
      );
    });

    const { player, traitRegistry } = ledWith();

    expect(attack({ traitRegistry } as Dependencies, player)).to.equal(0);
  });

  it('should count a trait it has never heard of towards its attack', (): void => {
    const place = new TraitPlace(Unheard, AggressionScale, 1),
      { player, traitRegistry } = ledWith(Unheard);

    traitPlaceRegistryInstance.register(place);

    try {
      expect(attack({ traitRegistry } as Dependencies, player)).to.equal(1);
    } finally {
      traitPlaceRegistryInstance.unregister(place);
    }

    expect(attack({ traitRegistry } as Dependencies, player)).to.equal(0);
  });

  it('should read its expand from the leader’s trait, and none as the middle', (): void => {
    (
      [
        [Expansionist, 1],
        [DevelopmentNormal, 0],
        [Perfectionist, -1],
      ] as [TraitType, number][]
    ).forEach(([TraitType, expected]) => {
      const { player, traitRegistry } = ledWith(TraitType);

      expect(expand({ traitRegistry } as Dependencies, player)).to.equal(
        expected
      );
    });

    const { player, traitRegistry } = ledWith();

    expect(expand({ traitRegistry } as Dependencies, player)).to.equal(0);
  });

  it('should count a trait it has never heard of towards its expand', (): void => {
    const place = new TraitPlace(Unheard, DevelopmentScale, 1),
      { player, traitRegistry } = ledWith(Unheard);

    traitPlaceRegistryInstance.register(place);

    try {
      expect(expand({ traitRegistry } as Dependencies, player)).to.equal(1);
    } finally {
      traitPlaceRegistryInstance.unregister(place);
    }

    expect(expand({ traitRegistry } as Dependencies, player)).to.equal(0);
  });

  it('should read its civilize from the leader’s trait, and none as the middle', (): void => {
    (
      [
        [Militaristic, -1],
        [MilitarismNormal, 0],
        [Civilized, 1],
      ] as [TraitType, number][]
    ).forEach(([TraitType, expected]) => {
      const { player, traitRegistry } = ledWith(TraitType);

      expect(civilize({ traitRegistry } as Dependencies, player)).to.equal(
        expected
      );
    });

    const { player, traitRegistry } = ledWith();

    expect(civilize({ traitRegistry } as Dependencies, player)).to.equal(0);
  });

  it('should count a trait it has never heard of towards its civilize', (): void => {
    const place = new TraitPlace(Unheard, MilitarismScale, 1),
      { player, traitRegistry } = ledWith(Unheard);

    traitPlaceRegistryInstance.register(place);

    try {
      expect(civilize({ traitRegistry } as Dependencies, player)).to.equal(-1);
    } finally {
      traitPlaceRegistryInstance.unregister(place);
    }

    expect(civilize({ traitRegistry } as Dependencies, player)).to.equal(0);
  });
});
