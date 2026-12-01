import { afterEach, describe, expect, test, vi } from 'vitest'
import { type Cron, parseCronExpression } from '../../src/index.ts'
import { IntervalBasedCronScheduler } from '../../src/schedulers/interval-based.ts'

/**
 * Creates a cron stub that is due the given amount of minutes after start and then every hour.
 * The deadlines are relative to the fake clock, so the tests neither depend on the local time zone
 * (e.g. daylight saving time changes) nor on vi.setSystemTime, which Bun does not support.
 */
function cronDueAfterMinutes(start: number, minutes: number): Cron {
	const deadline = start + minutes * 60 * 1000
	return {
		getNextDate: () =>
			new Date(Date.now() < deadline ? deadline : deadline + 60 * 60 * 1000),
	} as unknown as Cron
}

vi.useFakeTimers()
const setIntervalSpy = vi.spyOn(global, 'setInterval')
const clearIntervalSpy = vi.spyOn(global, 'clearInterval')

describe('IntervalBasedCronScheduler', () => {
	afterEach(() => {
		vi.clearAllTimers()
		setIntervalSpy.mockClear()
		clearIntervalSpy.mockClear()
	})

	test('start', () => {
		const scheduler = new IntervalBasedCronScheduler(60 * 1000)
		expect(setInterval).toBeCalledTimes(1)
		expect(() => scheduler.start()).toThrowError('Scheduler already started.')
		scheduler.stop()
		expect(() => scheduler.start()).not.toThrow()
		expect(setInterval).toBeCalledTimes(2)
	})

	test('stop', () => {
		const scheduler = new IntervalBasedCronScheduler(60 * 1000)
		expect(() => scheduler.stop()).not.toThrow()
		expect(clearInterval).toBeCalledTimes(1)
	})

	test('registerTask', () => {
		const scheduler = new IntervalBasedCronScheduler(60 * 1000)
		const cron = parseCronExpression('* * * * *')

		// Test one time task.
		const oneTimeTask = vi.fn()
		scheduler.registerTask(cron, oneTimeTask, { isOneTimeTask: true })
		vi.runOnlyPendingTimers()
		expect(oneTimeTask).toBeCalledTimes(1)
		vi.runOnlyPendingTimers()
		expect(oneTimeTask).toBeCalledTimes(1)

		// Test error handling.
		const errorTask = () => {
			throw new Error('Test.')
		}
		const errorHandler = vi.fn()
		scheduler.registerTask(cron, errorTask, {
			isOneTimeTask: true,
			errorHandler,
		})
		vi.runOnlyPendingTimers()
		expect(errorHandler).toBeCalledTimes(1)

		// Test normal task.
		const task = vi.fn()
		scheduler.registerTask(cron, task)
		vi.runOnlyPendingTimers()
		expect(task).toBeCalledTimes(1)
		vi.runOnlyPendingTimers()
		expect(task).toBeCalledTimes(2)
	})

	test('unregisterTask', () => {
		const scheduler = new IntervalBasedCronScheduler(60 * 1000)
		const cron = parseCronExpression('* * * * *')
		const task = vi.fn()
		const id = scheduler.registerTask(cron, task)
		scheduler.unregisterTask(id)
		vi.runOnlyPendingTimers()
		expect(task).not.toBeCalled()
	})

	describe.each([true, false])('task order (one time: %s)', (isOneTimeTask) => {
		test.each([[[1, 2, 3]], [[3, 2, 1]], [[2, 3, 1]], [[1, 1, 2]]])(
			'dispatches registration order %j at each deadline',
			(minutes) => {
				const start = Date.now()
				const scheduler = new IntervalBasedCronScheduler(60 * 1000)
				const executed: number[] = []

				for (const minute of minutes) {
					scheduler.registerTask(
						cronDueAfterMinutes(start, minute),
						() => executed.push(minute),
						{ isOneTimeTask },
					)
				}

				for (let minute = 1; minute <= 3; minute += 1) {
					vi.advanceTimersByTime(60 * 1000)
					expect(executed).toEqual(
						minutes.filter((value) => value <= minute).sort((a, b) => a - b),
					)
				}
			},
		)
	})

	describe.each([true, false])(
		'cancellation during a tick (one time: %s)',
		(isOneTimeTask) => {
			test('self-cancellation does not skip the next due task', () => {
				const scheduler = new IntervalBasedCronScheduler(60 * 1000)
				const cron = parseCronExpression('* * * * * *')
				const calls: string[] = []
				let id: number
				id = scheduler.registerTask(
					cron,
					() => {
						calls.push('self')
						scheduler.unregisterTask(id)
					},
					{ isOneTimeTask },
				)
				scheduler.registerTask(cron, () => calls.push('next'), {
					isOneTimeTask,
				})
				scheduler.registerTask(cron, () => calls.push('last'), {
					isOneTimeTask,
				})
				vi.advanceTimersByTime(60 * 1000)
				expect(calls).toEqual(['self', 'next', 'last'])
				vi.advanceTimersByTime(60 * 1000)
				expect(calls).toEqual(
					isOneTimeTask
						? ['self', 'next', 'last']
						: ['self', 'next', 'last', 'next', 'last'],
				)
			})

			test('removing previous tasks and itself does not skip remaining due tasks', () => {
				const scheduler = new IntervalBasedCronScheduler(60 * 1000)
				const cron = parseCronExpression('* * * * * *')
				const calls: string[] = []
				const first = scheduler.registerTask(cron, () => calls.push('first'), {
					isOneTimeTask,
				})
				const second = scheduler.registerTask(
					cron,
					() => calls.push('second'),
					{
						isOneTimeTask,
					},
				)
				let current: number
				current = scheduler.registerTask(
					cron,
					() => {
						calls.push('remove')
						scheduler.unregisterTask(first)
						scheduler.unregisterTask(second)
						scheduler.unregisterTask(current)
					},
					{ isOneTimeTask },
				)
				scheduler.registerTask(cron, () => calls.push('last'), {
					isOneTimeTask,
				})
				vi.advanceTimersByTime(60 * 1000)
				expect(calls).toEqual(['first', 'second', 'remove', 'last'])
				vi.advanceTimersByTime(60 * 1000)
				expect(calls).toEqual(
					isOneTimeTask
						? ['first', 'second', 'remove', 'last']
						: ['first', 'second', 'remove', 'last', 'last'],
				)
			})

			test('a due task cancelled before its turn still does not run', () => {
				const scheduler = new IntervalBasedCronScheduler(60 * 1000)
				const cron = parseCronExpression('* * * * * *')
				const calls: string[] = []
				let target: number
				let cancelled = false
				scheduler.registerTask(
					cron,
					() => {
						calls.push('first')
						if (!cancelled) {
							scheduler.unregisterTask(target)
							cancelled = true
						}
					},
					{ isOneTimeTask },
				)
				target = scheduler.registerTask(cron, () => calls.push('cancelled'), {
					isOneTimeTask,
				})
				scheduler.registerTask(cron, () => calls.push('last'), {
					isOneTimeTask,
				})
				vi.advanceTimersByTime(60 * 1000)
				expect(calls).toEqual(['first', 'last'])
				vi.advanceTimersByTime(60 * 1000)
				expect(calls).toEqual(
					isOneTimeTask
						? ['first', 'last']
						: ['first', 'last', 'first', 'last'],
				)
				expect(() => scheduler.unregisterTask(target)).toThrowError(
					'Task not found.',
				)
			})

			test('a task registered by a callback waits for its next deadline', () => {
				const scheduler = new IntervalBasedCronScheduler(60 * 1000)
				const cron = parseCronExpression('* * * * * *')
				const calls: string[] = []
				let added = false
				scheduler.registerTask(
					cron,
					() => {
						calls.push('parent')
						if (!added) {
							scheduler.registerTask(cron, () => calls.push('new'), {
								isOneTimeTask,
							})
							added = true
						}
					},
					{ isOneTimeTask },
				)
				scheduler.registerTask(cron, () => calls.push('other'), {
					isOneTimeTask,
				})
				vi.advanceTimersByTime(60 * 1000)
				expect(calls).toEqual(['parent', 'other'])
				vi.advanceTimersByTime(60 * 1000)
				expect(calls).toEqual(
					isOneTimeTask
						? ['parent', 'other', 'new']
						: ['parent', 'other', 'parent', 'other', 'new'],
				)
			})

			test('cancellation by an error handler does not skip another due task', () => {
				const scheduler = new IntervalBasedCronScheduler(60 * 1000)
				const cron = parseCronExpression('* * * * * *')
				const calls: string[] = []
				const failure = new Error('task failed')
				const errors: unknown[] = []
				let id: number
				id = scheduler.registerTask(
					cron,
					() => {
						throw failure
					},
					{
						isOneTimeTask,
						errorHandler: (error) => {
							errors.push(error)
							calls.push('handler')
							scheduler.unregisterTask(id)
						},
					},
				)
				scheduler.registerTask(cron, () => calls.push('next'), {
					isOneTimeTask,
				})
				vi.advanceTimersByTime(60 * 1000)
				expect(errors).toEqual([failure])
				expect(calls).toEqual(['handler', 'next'])
				vi.advanceTimersByTime(60 * 1000)
				expect(calls).toEqual(
					isOneTimeTask ? ['handler', 'next'] : ['handler', 'next', 'next'],
				)
			})
		},
	)

	test('a skipped recurring task is not removed with completed one-time tasks', () => {
		const scheduler = new IntervalBasedCronScheduler(60 * 1000)
		const cron = parseCronExpression('* * * * * *')
		const calls: string[] = []
		const first = scheduler.registerTask(cron, () => calls.push('once'), {
			isOneTimeTask: true,
		})
		let removed = false
		scheduler.registerTask(cron, () => {
			calls.push('remove')
			if (!removed) {
				scheduler.unregisterTask(first)
				removed = true
			}
		})
		scheduler.registerTask(cron, () => calls.push('recurring'))
		vi.advanceTimersByTime(60 * 1000)
		expect(calls).toEqual(['once', 'remove', 'recurring'])
		vi.advanceTimersByTime(60 * 1000)
		expect(calls).toEqual([
			'once',
			'remove',
			'recurring',
			'remove',
			'recurring',
		])
	})

	test('an async error handler can cancel the next execution', async () => {
		const scheduler = new IntervalBasedCronScheduler(60 * 1000)
		const cron = parseCronExpression('* * * * * *')
		const calls: string[] = []
		const failure = new Error('async task failed')
		const errors: unknown[] = []
		let id: number
		id = scheduler.registerTask(
			cron,
			() => {
				calls.push('async')
				return Promise.reject(failure)
			},
			{
				isOneTimeTask: false,
				errorHandler: (error) => {
					errors.push(error)
					scheduler.unregisterTask(id)
				},
			},
		)
		scheduler.registerTask(cron, () => calls.push('other'))
		vi.advanceTimersByTime(60 * 1000)
		await Promise.resolve()
		expect(errors).toEqual([failure])
		expect(calls).toEqual(['async', 'other'])
		vi.advanceTimersByTime(60 * 1000)
		await Promise.resolve()
		expect(calls).toEqual(['async', 'other', 'other'])
	})
})
