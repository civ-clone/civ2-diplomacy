import { dependenciesOf, getRules } from '../registerRules';
import { Game } from '@civ-clone/core-game';
import { expect } from 'chai';

// A Sighting for every city a player has seen, as Civilization's rules keep (civ-clone/web-renderer#2042).
describe('sightings', (): void => {
  const sightingIds = (rules: { id(): string | null }[]): (string | null)[] =>
    rules.map((rule) => rule.id()).filter((id) => /\/sighting$/.test(id ?? ''));

  it("registers base-diplomacy-interaction-contact's sighting rules under civ2-diplomacy's prefix", (): void => {
    const game = new Game();

    expect(sightingIds(getRules(dependenciesOf(game), game))).to.deep.equal([
      'civ2-diplomacy:city/created/sighting',
      'civ2-diplomacy:city/transferred/sighting',
      'civ2-diplomacy:city/captured/sighting',
      'civ2-diplomacy:player/visibility-changed/sighting',
    ]);
  });

  it("registers none without the players' maps", (): void => {
    const game = new Game();

    expect(
      sightingIds(
        getRules(
          { ...dependenciesOf(game), playerWorldRegistry: undefined },
          game
        )
      )
    ).to.deep.equal([]);
  });
});
