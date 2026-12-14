import { dependenciesOf, getRules } from '../registerRules';
import { Game } from '@civ-clone/core-game';
import { expect } from 'chai';

// No Sighting for a city seen: the renderer counts a Sighting as having met the player seen, and in Civilization II
//  seeing a city, as every player does through the Apollo Program, isn't meeting its owner
//  (civ-clone/web-renderer#1067). Only the Wonder embassies keep Sightings (civ2-wonder, civ-clone/web-renderer#2042).
describe('sightings', (): void => {
  it('registers no sighting rules', (): void => {
    const game = new Game();

    expect(
      getRules(dependenciesOf(game), game)
        .map((rule) => rule.id())
        .filter((id) => /sighting/.test(id ?? ''))
    ).to.deep.equal([]);
  });
});
