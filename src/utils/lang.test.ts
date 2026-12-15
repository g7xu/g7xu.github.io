import { describe, expect, it } from 'vitest';
import { titlePair } from './lang';

describe('titlePair', () => {
  it('starts on whichever language the post title is written in', () => {
    const pair = { en: 'Be a Fanatic', zh: '做一个狂热的人' };
    expect(titlePair(pair.zh, pair.en)).toEqual({ ...pair, initial: 'zh' });
    expect(titlePair(pair.en, pair.zh)).toEqual({ ...pair, initial: 'en' });
  });
});
