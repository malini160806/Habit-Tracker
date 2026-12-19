import { describe, expect, it } from 'vitest';
import { levelForXp, TREE_LEVELS } from './xp.constants.js';

describe('levelForXp', () => {
  it('returns level 1 for zero XP', () => {
    expect(levelForXp(0).level).toBe(1);
  });

  it('returns the highest level whose threshold has been reached', () => {
    expect(levelForXp(149).level).toBe(1);
    expect(levelForXp(150).level).toBe(2);
    expect(levelForXp(399).level).toBe(2);
    expect(levelForXp(400).level).toBe(3);
  });

  it('caps at the final level for very high XP', () => {
    const last = TREE_LEVELS[TREE_LEVELS.length - 1];
    expect(levelForXp(last.xpRequired + 100_000).level).toBe(last.level);
  });
});
