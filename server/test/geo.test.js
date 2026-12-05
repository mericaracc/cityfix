import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { distanceInMetres } from '../src/geo.js';

describe('distanceInMetres', () => {
  it('is 0 for the same point', () => {
    const point = { lat: 43.8574, lng: 18.4105 };
    assert.equal(distanceInMetres(point, point), 0);
  });

  it('measures one degree of latitude as about 111.2 km', () => {
    // Known value: 2 * pi * 6371 km / 360 = 111,195 m along any meridian.
    const distance = distanceInMetres({ lat: 43, lng: 18 }, { lat: 44, lng: 18 });
    assert.ok(Math.abs(distance - 111195) < 1, `got ${distance}`);
  });

  it('gives the same distance in both directions', () => {
    const sebilj = { lat: 43.8598, lng: 18.4311 };
    const marijinDvor = { lat: 43.8574, lng: 18.4105 };
    assert.equal(distanceInMetres(sebilj, marijinDvor), distanceInMetres(marijinDvor, sebilj));
  });
});
