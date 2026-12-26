import { describe, expect, test } from 'vitest'
import { Cron, parseCronExpression } from '../src/index.ts'

describe('constructor', () => {
	test('should create an array from the set in ascending order', () => {
		const cron = new Cron({
			seconds: new Set([23, 10, 17]),
			minutes: new Set([5, 4, 2]),
			hours: new Set([0, 1]),
			days: new Set([12]),
			months: new Set([7, 3]),
			weekdays: new Set([6, 3]),
		})

		expect(cron.seconds).toStrictEqual([10, 17, 23])
		expect(cron.minutes).toStrictEqual([2, 4, 5])
		expect(cron.hours).toStrictEqual([0, 1])
		expect(cron.days).toStrictEqual([12])
		expect(cron.months).toStrictEqual([3, 7])
		expect(cron.weekdays).toStrictEqual([3, 6])
	})

	test('Should throw when a set is empty', () => {
		// @ts-expect-error -- test
		expect(() => new Cron()).toThrow()
		// @ts-expect-error -- test
		expect(() => new Cron({})).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).not.toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([]),
				}),
		).not.toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([]),
					months: new Set([1]),
					weekdays: new Set([]),
				}),
		).toThrow()
	})

	test('Should throw when value is not an integer', () => {
		expect(
			() =>
				new Cron({
					// @ts-expect-error -- test
					seconds: new Set(['a']),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([2.5]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([2.5]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					// @ts-expect-error -- test
					days: new Set([() => undefined]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([2.5]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					// @ts-expect-error -- test
					weekdays: new Set([{}]),
				}),
		).toThrow()
	})

	test('Should throw when value is outside of an allowed range', () => {
		expect(
			() =>
				new Cron({
					seconds: new Set([-1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([60]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([-1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([60]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([-1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([24]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([0]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([32]),
					months: new Set([1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([-1]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([12]),
					weekdays: new Set([1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([-1]),
				}),
		).toThrow()
		expect(
			() =>
				new Cron({
					seconds: new Set([1]),
					minutes: new Set([1]),
					hours: new Set([1]),
					days: new Set([1]),
					months: new Set([1]),
					weekdays: new Set([8]),
				}),
		).toThrow()
	})
})

describe('getNextDate(s)', () => {
	test('Should correctly get the next date', () => {
		expect(
			parseCronExpression('*/5 * * * *').getNextDate(
				new Date(2001, 2, 12, 0, 37, 48),
			),
		).toStrictEqual(new Date(2001, 2, 12, 0, 40, 0))

		expect(
			parseCronExpression('10,20 5,15 * * *').getNextDate(
				new Date(2020, 9, 3, 10, 15),
			),
		).toStrictEqual(new Date(2020, 9, 3, 15, 10))

		expect(
			parseCronExpression('@weekly').getNextDate(
				new Date(2020, 9, 2, 20, 5, 7),
			),
		).toStrictEqual(new Date(2020, 9, 4, 0, 0, 0))

		expect(
			parseCronExpression('@yearly').getNextDate(
				new Date(2020, 9, 5, 18, 50, 2),
			),
		).toStrictEqual(new Date(2021, 0, 1, 0, 0, 0))

		expect(
			parseCronExpression('0 0 31 12 *').getNextDate(
				new Date(2020, 9, 5, 18, 50, 2),
			),
		).toStrictEqual(new Date(2020, 11, 31, 0, 0, 0))
	})

	test('Should correctly get the next dates', () => {
		expect(
			parseCronExpression('*/5 * * * *').getNextDates(
				5,
				new Date(2001, 2, 12, 0, 37, 48),
			),
		).toStrictEqual([
			new Date(2001, 2, 12, 0, 40, 0),
			new Date(2001, 2, 12, 0, 45, 0),
			new Date(2001, 2, 12, 0, 50, 0),
			new Date(2001, 2, 12, 0, 55, 0),
			new Date(2001, 2, 12, 1, 0, 0),
		])

		expect(
			parseCronExpression('0 0 31 * *').getNextDates(
				7,
				new Date(2020, 0, 1, 0, 0, 0),
			),
		).toStrictEqual([
			new Date(2020, 0, 31, 0, 0, 0),
			new Date(2020, 2, 31, 0, 0, 0),
			new Date(2020, 4, 31, 0, 0, 0),
			new Date(2020, 6, 31, 0, 0, 0),
			new Date(2020, 7, 31, 0, 0, 0),
			new Date(2020, 9, 31, 0, 0, 0),
			new Date(2020, 11, 31, 0, 0, 0),
		])
	})

	// Like cron(8), a date matches when either the day of month or the weekday matches only if both fields
	// are restricted (i.e. do not start with "*"). Otherwise both have to match.
	test('Should match day of month and weekday, when one of them starts with an asterisk', () => {
		const startDate = new Date(2026, 5, 1, 0, 0, 0) // Monday

		expect(
			parseCronExpression('0 0 */2 * 1').getNextDates(3, startDate),
		).toStrictEqual([
			new Date(2026, 5, 15, 0, 0, 0),
			new Date(2026, 5, 29, 0, 0, 0),
			new Date(2026, 6, 13, 0, 0, 0),
		])

		expect(
			parseCronExpression('0 0 */2 * */2').getNextDates(6, startDate),
		).toStrictEqual([
			new Date(2026, 5, 7, 0, 0, 0),
			new Date(2026, 5, 9, 0, 0, 0),
			new Date(2026, 5, 11, 0, 0, 0),
			new Date(2026, 5, 13, 0, 0, 0),
			new Date(2026, 5, 21, 0, 0, 0),
			new Date(2026, 5, 23, 0, 0, 0),
		])

		expect(
			parseCronExpression('0 0 0 */2 * 1').getNextDate(startDate),
		).toStrictEqual(new Date(2026, 5, 15, 0, 0, 0))

		expect(
			parseCronExpression('0 0 */1 * 1').getNextDates(2, startDate),
		).toStrictEqual([
			new Date(2026, 5, 8, 0, 0, 0),
			new Date(2026, 5, 15, 0, 0, 0),
		])
	})

	test('Should match day of month or weekday, when both are restricted', () => {
		const startDate = new Date(2026, 5, 1, 0, 0, 0) // Monday

		// 1-31 and 0-7 are restricted, even though they contain every day.
		expect(
			parseCronExpression('0 0 1-31 * 1').getNextDates(3, startDate),
		).toStrictEqual([
			new Date(2026, 5, 2, 0, 0, 0),
			new Date(2026, 5, 3, 0, 0, 0),
			new Date(2026, 5, 4, 0, 0, 0),
		])

		expect(
			parseCronExpression('0 0 1 * 0-7').getNextDates(2, startDate),
		).toStrictEqual([
			new Date(2026, 5, 2, 0, 0, 0),
			new Date(2026, 5, 3, 0, 0, 0),
		])

		expect(
			parseCronExpression('0 0 13 * 5').getNextDates(4, startDate),
		).toStrictEqual([
			new Date(2026, 5, 5, 0, 0, 0),
			new Date(2026, 5, 12, 0, 0, 0),
			new Date(2026, 5, 13, 0, 0, 0),
			new Date(2026, 5, 19, 0, 0, 0),
		])
	})

	test('Should work with leap years', () => {
		const startDate = new Date(2020, 0, 1, 0, 0, 0)
		const cron = parseCronExpression('0 0 29 2 *')
		expect(cron.getNextDates(3, startDate)).toStrictEqual([
			new Date(2020, 1, 29, 0, 0, 0),
			new Date(2024, 1, 29, 0, 0, 0),
			new Date(2028, 1, 29, 0, 0, 0),
		])
	})

	test('Should find dates that occur years apart', () => {
		const startDate = new Date(2026, 0, 1, 0, 0, 0)

		// February 1st on a Monday.
		expect(
			parseCronExpression('0 0 */30 2 1').getNextDates(2, startDate),
		).toStrictEqual([
			new Date(2027, 1, 1, 0, 0, 0),
			new Date(2038, 1, 1, 0, 0, 0),
		])

		// February 29th on a Sunday.
		expect(
			parseCronExpression('0 0 29 2 */7').getNextDates(2, startDate),
		).toStrictEqual([
			new Date(2032, 1, 29, 0, 0, 0),
			new Date(2060, 1, 29, 0, 0, 0),
		])

		expect(
			parseCronExpression('0 0 29 2 */7').getNextDate(new Date(2089, 0, 1)),
		).toStrictEqual(new Date(2128, 1, 29, 0, 0, 0))
		expect(
			parseCronExpression('0 0 29 2 */7').getNextDate(new Date(2088, 1, 29)),
		).toStrictEqual(new Date(2128, 1, 29, 0, 0, 0))

		// 2100 is not a leap year.
		expect(
			parseCronExpression('0 0 29 2 *').getNextDate(new Date(2097, 0, 1)),
		).toStrictEqual(new Date(2104, 1, 29, 0, 0, 0))
	})
})

describe('getNextDatesIterator', () => {
	test('Should yield the correct next dates', () => {
		const nextDates = parseCronExpression('* * * * *').getNextDatesIterator(
			new Date(2020, 10, 1, 0, 0, 0),
			new Date(2020, 10, 1, 0, 59, 0),
		)

		let i = 1
		for (const date of nextDates) {
			expect(date).toStrictEqual(new Date(2020, 10, 1, 0, i, 0))
			i += 1
		}
		expect(i).toStrictEqual(60)
	})
})

describe('getPrevDate(s)', () => {
	test('Should correctly get the previous date', () => {
		expect(
			parseCronExpression('*/5 * * * *').getPrevDate(
				new Date(2001, 2, 12, 0, 37, 48),
			),
		).toStrictEqual(new Date(2001, 2, 12, 0, 35, 0))

		expect(
			parseCronExpression('10,20 5,15 * * *').getPrevDate(
				new Date(2020, 9, 3, 10, 15),
			),
		).toStrictEqual(new Date(2020, 9, 3, 5, 20))

		expect(
			parseCronExpression('@weekly').getPrevDate(
				new Date(2020, 9, 2, 20, 5, 7),
			),
		).toStrictEqual(new Date(2020, 8, 27, 0, 0, 0))

		expect(
			parseCronExpression('@yearly').getPrevDate(
				new Date(2021, 9, 5, 18, 50, 2),
			),
		).toStrictEqual(new Date(2021, 0, 1, 0, 0, 0))

		expect(
			parseCronExpression('0 0 31 12 *').getPrevDate(
				new Date(2020, 9, 5, 18, 50, 2),
			),
		).toStrictEqual(new Date(2019, 11, 31, 0, 0, 0))

		// https://github.com/P4sca1/cron-schedule/issues/313
		// Cron: every Wednesday at 10:00
		// Start date: 01.05.2025 10:00:00
		// Expected: 24.04.2024 10:00:00
		expect(
			parseCronExpression('0 10 * * 3').getPrevDate(
				new Date(2024, 4, 1, 9, 0, 0),
			),
		).toStrictEqual(new Date(2024, 3, 24, 10, 0, 0))
	})

	test('Should correctly get the previous dates', () => {
		expect(
			parseCronExpression('*/5 * * * *').getPrevDates(
				9,
				new Date(2001, 2, 12, 0, 37, 48),
			),
		).toStrictEqual([
			new Date(2001, 2, 12, 0, 35, 0),
			new Date(2001, 2, 12, 0, 30, 0),
			new Date(2001, 2, 12, 0, 25, 0),
			new Date(2001, 2, 12, 0, 20, 0),
			new Date(2001, 2, 12, 0, 15, 0),
			new Date(2001, 2, 12, 0, 10, 0),
			new Date(2001, 2, 12, 0, 5, 0),
			new Date(2001, 2, 12, 0, 0, 0),
			new Date(2001, 2, 11, 23, 55, 0),
		])

		expect(
			parseCronExpression('0 0 31 * *').getPrevDates(
				7,
				new Date(2020, 0, 1, 0, 0, 0),
			),
		).toStrictEqual([
			new Date(2019, 11, 31, 0, 0, 0),
			new Date(2019, 9, 31, 0, 0, 0),
			new Date(2019, 7, 31, 0, 0, 0),
			new Date(2019, 6, 31, 0, 0, 0),
			new Date(2019, 4, 31, 0, 0, 0),
			new Date(2019, 2, 31, 0, 0, 0),
			new Date(2019, 0, 31, 0, 0, 0),
		])
	})

	test('Should match day of month and weekday, when one of them starts with an asterisk', () => {
		const startDate = new Date(2026, 5, 1, 0, 0, 0)

		expect(
			parseCronExpression('0 0 */2 * 1').getPrevDates(3, startDate),
		).toStrictEqual([
			new Date(2026, 4, 25, 0, 0, 0),
			new Date(2026, 4, 11, 0, 0, 0),
			new Date(2026, 3, 27, 0, 0, 0),
		])

		expect(
			parseCronExpression('0 0 */2 * */2').getPrevDates(4, startDate),
		).toStrictEqual([
			new Date(2026, 4, 31, 0, 0, 0),
			new Date(2026, 4, 23, 0, 0, 0),
			new Date(2026, 4, 21, 0, 0, 0),
			new Date(2026, 4, 19, 0, 0, 0),
		])
	})

	test('Should match day of month or weekday, when both are restricted', () => {
		const startDate = new Date(2026, 5, 1, 0, 0, 0)

		expect(
			parseCronExpression('0 0 1-31 * 1').getPrevDates(2, startDate),
		).toStrictEqual([
			new Date(2026, 4, 31, 0, 0, 0),
			new Date(2026, 4, 30, 0, 0, 0),
		])

		expect(
			parseCronExpression('0 0 1 * 0-7').getPrevDates(2, startDate),
		).toStrictEqual([
			new Date(2026, 4, 31, 0, 0, 0),
			new Date(2026, 4, 30, 0, 0, 0),
		])
	})

	test('Should work with leap years', () => {
		const startDate = new Date(2020, 0, 1, 0, 0, 0)
		const cron = parseCronExpression('0 0 29 2 *')
		expect(cron.getPrevDates(3, startDate)).toStrictEqual([
			new Date(2016, 1, 29, 0, 0, 0),
			new Date(2012, 1, 29, 0, 0, 0),
			new Date(2008, 1, 29, 0, 0, 0),
		])
	})

	test('Should find dates that occur years apart', () => {
		const startDate = new Date(2026, 0, 1, 0, 0, 0)

		expect(
			parseCronExpression('0 0 */30 2 1').getPrevDates(2, startDate),
		).toStrictEqual([
			new Date(2021, 1, 1, 0, 0, 0),
			new Date(2016, 1, 1, 0, 0, 0),
		])

		expect(
			parseCronExpression('0 0 29 2 */7').getPrevDate(startDate),
		).toStrictEqual(new Date(2004, 1, 29, 0, 0, 0))
		expect(
			parseCronExpression('0 0 29 2 */7').getPrevDate(new Date(2127, 0, 1)),
		).toStrictEqual(new Date(2088, 1, 29, 0, 0, 0))
		expect(
			parseCronExpression('0 0 29 2 */7').getPrevDate(new Date(2128, 1, 29)),
		).toStrictEqual(new Date(2088, 1, 29, 0, 0, 0))
	})

	test('Should throw when no date exists', () => {
		const cron = parseCronExpression('0 0 30 2 *')
		expect(() => cron.getNextDate(new Date(2026, 0, 1))).toThrow(
			'No valid next date was found.',
		)
		expect(() => cron.getPrevDate(new Date(2026, 0, 1))).toThrow(
			'No valid previous date was found.',
		)
	})
})

describe('getPrevDatesIterator', () => {
	test('Should yield the correct previous dates', () => {
		const nextDates = parseCronExpression('* * * * *').getPrevDatesIterator(
			new Date(2020, 10, 1, 0, 59, 0),
			new Date(2020, 10, 1, 0, 0, 0),
		)

		let i = 1
		for (const date of nextDates) {
			expect(date).toStrictEqual(new Date(2020, 10, 1, 0, 59 - i, 0))
			i += 1
		}
	})
})

describe('matchDate', () => {
	test('Should return true for a matching date', () => {
		const cron1 = new Cron({
			seconds: new Set([0]),
			minutes: new Set([2]),
			hours: new Set([23]),
			days: new Set([12]),
			months: new Set([2]),
			weekdays: new Set([]),
		})
		expect(cron1.matchDate(new Date(2001, 2, 12, 23, 2, 0))).toBeTruthy()

		const cron2 = new Cron({
			seconds: new Set([47, 48, 49]),
			minutes: new Set([37]),
			hours: new Set([0, 1]),
			days: new Set([]),
			months: new Set([2, 3]),
			weekdays: new Set([1]),
		})
		expect(cron2.matchDate(new Date(2001, 2, 12, 0, 37, 48))).toBeTruthy()
	})

	test('Should return false for a non matching date', () => {
		const cron = new Cron({
			seconds: new Set([47, 48, 49]),
			minutes: new Set([37]),
			hours: new Set([0, 1]),
			days: new Set([12]),
			months: new Set([2, 3]),
			weekdays: new Set([1]),
		})
		expect(cron.matchDate(new Date(2001, 1, 12, 0, 37, 48))).toBeFalsy()
		expect(cron.matchDate(new Date(2001, 2, 13, 0, 37, 48))).toBeFalsy()
		expect(cron.matchDate(new Date(2001, 2, 12, 2, 37, 48))).toBeFalsy()
		expect(cron.matchDate(new Date(2001, 2, 12, 0, 38, 48))).toBeFalsy()
		expect(cron.matchDate(new Date(2001, 2, 12, 0, 37, 50))).toBeFalsy()
	})

	// https://github.com/P4sca1/cron-schedule/issues/270
	test('It should only match on weekday, when day of month is not restricted', () => {
		const cron = parseCronExpression('* * * * 6') // Only match on Saturdays.
		expect(cron.matchDate(new Date(2022, 3, 18))).toBeFalsy() // Monday
		expect(cron.matchDate(new Date(2022, 3, 19))).toBeFalsy()
		expect(cron.matchDate(new Date(2022, 3, 20))).toBeFalsy()
		expect(cron.matchDate(new Date(2022, 3, 21))).toBeFalsy()
		expect(cron.matchDate(new Date(2022, 3, 22))).toBeFalsy()
		expect(cron.matchDate(new Date(2022, 3, 23))).toBeTruthy()
		expect(cron.matchDate(new Date(2022, 3, 24))).toBeFalsy()
	})

	test('It should only match on day of month, when weekday is not restricted', () => {
		const cron = parseCronExpression('* * 1 * *') // Only match on the first of every month.
		expect(cron.matchDate(new Date(2022, 4, 1))).toBeTruthy()
		expect(cron.matchDate(new Date(2022, 4, 2))).toBeFalsy()
	})

	test('It should match day of month and weekday, when one of them starts with an asterisk', () => {
		const cron = parseCronExpression('0 0 */2 * 1') // Mondays on odd days of month.
		expect(cron.matchDate(new Date(2026, 5, 15))).toBeTruthy() // Monday
		expect(cron.matchDate(new Date(2026, 5, 8))).toBeFalsy() // Monday
		expect(cron.matchDate(new Date(2026, 5, 3))).toBeFalsy() // Wednesday

		const cron2 = parseCronExpression('0 0 1 * */1') // Only match on the first of every month.
		expect(cron2.matchDate(new Date(2026, 5, 1))).toBeTruthy()
		expect(cron2.matchDate(new Date(2026, 5, 2))).toBeFalsy()
	})

	test('It should match day of month or weekday, when both are restricted', () => {
		const cron = parseCronExpression('0 0 1-31 * 1')
		expect(cron.matchDate(new Date(2026, 5, 2))).toBeTruthy() // Tuesday

		const cron2 = parseCronExpression('0 0 1 * 0-6')
		expect(cron2.matchDate(new Date(2026, 5, 2))).toBeTruthy()

		const cron3 = parseCronExpression('0 0 13 * 5')
		expect(cron3.matchDate(new Date(2026, 5, 5))).toBeTruthy() // Friday
		expect(cron3.matchDate(new Date(2026, 5, 13))).toBeTruthy() // Saturday
		expect(cron3.matchDate(new Date(2026, 5, 14))).toBeFalsy() // Sunday
	})

	test('It should use the given restrictions of day of month and weekday', () => {
		const definition = {
			seconds: new Set([0]),
			minutes: new Set([0]),
			hours: new Set([0]),
			days: new Set(Array.from({ length: 31 }, (_, i) => i + 1)),
			months: new Set(Array.from({ length: 12 }, (_, i) => i)),
			weekdays: new Set([1]),
		}
		const monday = new Date(2026, 5, 1)
		const tuesday = new Date(2026, 5, 2)

		// Without restrictions, a field is restricted when it does not contain every value.
		const cron = new Cron(definition)
		expect(cron.matchDate(monday)).toBeTruthy()
		expect(cron.matchDate(tuesday)).toBeFalsy()
		expect(cron.getNextDate(monday)).toStrictEqual(new Date(2026, 5, 8))

		const cron2 = new Cron({ ...definition, daysRestricted: true })
		expect(cron2.matchDate(tuesday)).toBeTruthy()
		expect(cron2.getNextDate(monday)).toStrictEqual(tuesday)

		const cron3 = new Cron({
			...definition,
			days: new Set([1, 3]),
			weekdaysRestricted: false,
		})
		expect(cron3.matchDate(monday)).toBeTruthy()
		expect(cron3.matchDate(new Date(2026, 5, 3))).toBeFalsy() // Wednesday
		expect(cron3.getNextDate(monday)).toStrictEqual(new Date(2026, 7, 3))
		expect(cron3.getPrevDate(monday)).toStrictEqual(new Date(2025, 11, 1))

		const cron4 = new Cron({
			...definition,
			days: new Set([1, 15]),
			weekdays: new Set([0, 1, 2, 3, 4, 5, 6]),
		})
		expect(cron4.matchDate(tuesday)).toBeFalsy()
		expect(cron4.getNextDate(monday)).toStrictEqual(new Date(2026, 5, 15))
	})
})
