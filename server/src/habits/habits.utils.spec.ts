import { describe, expect, it } from 'vitest';
import { isHabitDueOn } from './habits.utils.js';

describe('isHabitDueOn', () => {
  it('is always due for daily habits', () => {
    expect(isHabitDueOn({ frequency: 'daily', weekdays: [] }, new Date('2027-01-04'))).toBe(true);
  });

  it('is only due on weekdays for weekdays frequency', () => {
    const saturday = new Date('2027-01-02T12:00:00'); // a Saturday
    const monday = new Date('2027-01-04T12:00:00'); // a Monday
    expect(isHabitDueOn({ frequency: 'weekdays', weekdays: [] }, saturday)).toBe(false);
    expect(isHabitDueOn({ frequency: 'weekdays', weekdays: [] }, monday)).toBe(true);
  });

  it('respects explicit weekdays for custom frequency', () => {
    const wednesday = new Date('2027-01-06T12:00:00');
    expect(isHabitDueOn({ frequency: 'custom', weekdays: [1, 3, 5] }, wednesday)).toBe(true);
    expect(isHabitDueOn({ frequency: 'custom', weekdays: [1, 5] }, wednesday)).toBe(false);
  });
});
