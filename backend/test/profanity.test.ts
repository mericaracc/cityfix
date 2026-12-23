import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { hasOffensiveWords } from '../src/validation/profanity.ts';

test('Turkish report and rating language is filtered without blocking everyday words', () => {
  for (const text of ['Bu onarım bok gibi', 'B0KTAN', 'AMK!', 'a.m.k.', 'sİktİr', 'yavşak', 'amına koyayım']) {
    assert.equal(hasOffensiveWords(text), true, text);
  }
  for (const text of ['Sık sık trafik sıkışıyor', 'Amina', 'Bok, Sarajevo!', 'Piknik için park', 'Picnic area', 'Çöp kutusu dolu']) {
    assert.equal(hasOffensiveWords(text), false, text);
  }
});

test('offensive words are found in English and Bosnian, with accents, look-alikes and repeated letters', () => {
  for (const text of [
    'Fuck this road', 'FUUUCK', 'sh1t everywhere', 'a$$hole driver', 'motherfucker', 'YUNUS DUMBASS - MANKAFA',
    'Jebem ti cestu', 'jebote', 'Pička materina', 'kurčina', 'kurvin sin', 'kurvo', 'odjebi', 'zajebavaš', 'podjebavaš', 'šupak', 'seronjo', 'drkadžija',
  ]) {
    assert.equal(hasOffensiveWords(text), true, text);
  }
});

test('ordinary words that contain or resemble an offensive word are allowed', () => {
  for (const text of [
    'class', 'assess', 'pass the glass', 'Dickens', 'Scunthorpe', 'cocktail bar', 'picket line', 'niggling',
    'Shiite', 'shiitake', 'as soon as possible', 'bus 455', 'Hiseta 13',
    'Hljeb', 'Žlijeb je pun lišća', 'posramiti', 'Smrad iz kontejnera', 'Đulići', 'Kovačići', 'kurs',
    'kurvatura', 'pederuša', 'šupka', 'Amar Balijagić',
  ]) {
    assert.equal(hasOffensiveWords(text), false, text);
  }
});

test('no text in the sample data is treated as offensive', async () => {
  const seed: unknown = JSON.parse(await readFile(new URL('../data/seed.json', import.meta.url), 'utf8'));
  const texts: string[] = [];
  (function collect(value: unknown) {
    if (typeof value === 'string') texts.push(value);
    else if (value && typeof value === 'object') Object.values(value).forEach(collect);
  })(seed);
  assert.ok(texts.length > 100);
  assert.deepEqual(texts.filter(hasOffensiveWords), []);
});

test('the client checks the same words as the server', async () => {
  const server = await readFile(new URL('../src/validation/profanity.ts', import.meta.url), 'utf8');
  const client = await readFile(new URL('../../frontend/src/profanity.ts', import.meta.url), 'utf8');
  assert.equal(client, server);
});
