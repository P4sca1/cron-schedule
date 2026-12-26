import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { type Cron, parseCronExpression } from '../../src/index.ts'
import { TimerBasedCronScheduler } from '../../src/schedulers/timer-based.ts'

vi.useFakeTimers()
const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout')

describe('TimerBasedCronScheduler', () => {
	afterEach(() => {
		vi.clearAllTimers()
		clearTimeoutSpy.mockClear()
	})

	test('setTimeout', () => {
		const cron = parseCronExpression('* * * * *')
		const task = vi.fn()
		TimerBasedCronScheduler.setTimeout(cron, task)

		expect(vi.getTimerCount()).toBe(1)
		vi.runOnlyPendingTimers()
		expect(task).toHaveBeenCalledTimes(1)
		expect(vi.getTimerCount()).toBe(0)
	})

	test('setTimeout shold correctly handle errors', () => {
		const cron = parseCronExpression('* * * * *')
		const task = () => {
			throw new Error('Test.')
		}
		const errorHandler = vi.fn()
		TimerBasedCronScheduler.setTimeout(cron, task, { errorHandler })

		expect(vi.getTimerCount()).toBe(1)
		vi.runOnlyPendingTimers()
		expect(errorHandler).toHaveBeenCalledTimes(1)
		expect(vi.getTimerCount()).toBe(0)
	})

	test('setInterval', () => {
		const cron = parseCronExpression('* * * * *')
		const task = vi.fn()
		TimerBasedCronScheduler.setInterval(cron, task)

		expect(vi.getTimerCount()).toBe(1)
		vi.runOnlyPendingTimers()
		expect(task).toHaveBeenCalledTimes(1)
		expect(vi.getTimerCount()).toBe(1)
		vi.runOnlyPendingTimers()
		expect(task).toHaveBeenCalledTimes(2)
		expect(vi.getTimerCount()).toBe(1)
	})

	test('setInterval shold correctly handle errors', () => {
		const cron = parseCronExpression('* * * * *')
		const task = () => {
			throw new Error('Test.')
		}
		const errorHandler = vi.fn()
		TimerBasedCronScheduler.setInterval(cron, task, { errorHandler })

		expect(vi.getTimerCount()).toBe(1)
		vi.runOnlyPendingTimers()
		expect(errorHandler).toHaveBeenCalledTimes(1)
		expect(vi.getTimerCount()).toBe(1)
		vi.runOnlyPendingTimers()
		expect(errorHandler).toHaveBeenCalledTimes(2)
		expect(vi.getTimerCount()).toBe(1)
	})

	test('clearTimeout', () => {
		const cron = parseCronExpression('* * * * *')
		const task = vi.fn()
		const handle = TimerBasedCronScheduler.setTimeout(cron, task)

		expect(vi.getTimerCount()).toBe(1)
		TimerBasedCronScheduler.clearTimeoutOrInterval(handle)
		expect(clearTimeout).toBeCalledWith(handle.timeoutId)
		expect(vi.getTimerCount()).toBe(0)
		expect(task).not.toBeCalled()
	})
})

describe('TimerBasedCronScheduler with dates beyond the timeout limit', () => {
	const DAY = 24 * 60 * 60 * 1000

	/** A cron stub that is due every 30 days (more than the timeout limit of ~24.8 days). */
	const cron = {
		getNextDate: () => new Date(Date.now() + 30 * DAY),
	} as unknown as Cron

	afterEach(() => {
		vi.clearAllTimers()
	})

	test('setTimeout can be cleared after the first timeout', () => {
		const task = vi.fn()
		const handle = TimerBasedCronScheduler.setTimeout(cron, task)

		vi.advanceTimersByTime(25 * DAY)
		expect(vi.getTimerCount()).toBe(1)
		TimerBasedCronScheduler.clearTimeoutOrInterval(handle)
		expect(vi.getTimerCount()).toBe(0)
		vi.advanceTimersByTime(10 * DAY)
		expect(task).not.toBeCalled()
	})

	test('setInterval executes the task every 30 days', () => {
		const task = vi.fn()
		TimerBasedCronScheduler.setInterval(cron, task)

		vi.advanceTimersByTime(30 * DAY)
		expect(task).toHaveBeenCalledTimes(1)
		vi.advanceTimersByTime(30 * DAY)
		expect(task).toHaveBeenCalledTimes(2)
		expect(vi.getTimerCount()).toBe(1)
	})

	test('setInterval can be cleared after the first timeout', () => {
		const task = vi.fn()
		const handle = TimerBasedCronScheduler.setInterval(cron, task)

		vi.advanceTimersByTime(30 * DAY)
		vi.advanceTimersByTime(25 * DAY)
		expect(task).toHaveBeenCalledTimes(1)
		TimerBasedCronScheduler.clearTimeoutOrInterval(handle)
		expect(vi.getTimerCount()).toBe(0)
		vi.advanceTimersByTime(40 * DAY)
		expect(task).toHaveBeenCalledTimes(1)
	})
})

describe('TimerBasedCronScheduler.setInterval', () => {
	afterEach(() => {
		vi.clearAllTimers()
	})

	test('can be cleared by the task itself', () => {
		const cron = parseCronExpression('* * * * *')
		const handle = TimerBasedCronScheduler.setInterval(cron, () => {
			TimerBasedCronScheduler.clearTimeoutOrInterval(handle)
		})

		vi.runOnlyPendingTimers()
		expect(vi.getTimerCount()).toBe(0)
	})
})

describe('TimerBasedCronScheduler.setInterval without a next date', () => {
	test('executes the due task and passes the error to the error handler', () => {
		const error = new Error('No valid next date was found.')
		let calls = 0
		const cron = {
			getNextDate: () => {
				calls += 1
				if (calls > 1) {
					throw error
				}
				return new Date(Date.now() + 60 * 1000)
			},
		} as unknown as Cron
		const task = vi.fn()
		const errorHandler = vi.fn()
		TimerBasedCronScheduler.setInterval(cron, task, { errorHandler })

		expect(() => vi.runOnlyPendingTimers()).not.toThrow()
		expect(task).toHaveBeenCalledTimes(1)
		expect(errorHandler).toHaveBeenCalledWith(error)
		expect(vi.getTimerCount()).toBe(0)
	})
})

describe('TimerBasedCronScheduler.setInterval with a throwing error handler', () => {
	afterEach(() => {
		vi.clearAllTimers()
	})

	test('calls the error handler once for a failing task', () => {
		const cron = parseCronExpression('* * * * *')
		const handlerError = new Error('Handler.')
		const errorHandler = vi.fn(() => {
			throw handlerError
		})
		TimerBasedCronScheduler.setInterval(
			cron,
			() => {
				throw new Error('Task.')
			},
			{ errorHandler },
		)

		expect(() => vi.runOnlyPendingTimers()).toThrow(handlerError)
		expect(errorHandler).toHaveBeenCalledTimes(1)
		// The next execution was scheduled before the task ran.
		expect(vi.getTimerCount()).toBe(1)
	})
})

describe('TimerBasedCronScheduler with a timer that fires early', () => {
	const MINUTE = 60 * 1000
	const cron = parseCronExpression('* * * * *')

	/** Lets the next timer fire the given amount of milliseconds before the requested time. */
	const fireNextTimerEarly = (milliseconds: number) => {
		const setTimeout = globalThis.setTimeout
		vi.spyOn(globalThis, 'setTimeout').mockImplementationOnce(((
			fn: () => void,
			timeout: number,
		) => setTimeout(fn, timeout - milliseconds)) as typeof setTimeout)
	}

	/** Creates a task that records the times at which it was executed. */
	const createTask = () => {
		const executions: number[] = []
		return { executions, task: () => executions.push(Date.now()) }
	}

	beforeEach(() => {
		// Start at a full minute, so that the next cron date is always a minute away.
		vi.advanceTimersByTime(cron.getNextDate().getTime() - Date.now())
	})

	afterEach(() => {
		vi.restoreAllMocks()
		vi.clearAllTimers()
	})

	test('setInterval executes the task once per cron date', () => {
		const { executions, task } = createTask()
		const date = cron.getNextDate().getTime()
		fireNextTimerEarly(1)
		TimerBasedCronScheduler.setInterval(cron, task)

		vi.advanceTimersByTime(date - Date.now() + 10)
		expect(executions).toEqual([date])
		expect(vi.getTimerCount()).toBe(1)

		vi.advanceTimersByTime(MINUTE)
		expect(executions).toEqual([date, date + MINUTE])
	})

	test('setTimeout does not execute the task before the cron date', () => {
		const { executions, task } = createTask()
		const date = cron.getNextDate().getTime()
		fireNextTimerEarly(1)
		TimerBasedCronScheduler.setTimeout(cron, task)

		vi.advanceTimersByTime(date - Date.now() - 1)
		expect(executions).toEqual([])
		vi.advanceTimersByTime(1)
		expect(executions).toEqual([date])
		expect(vi.getTimerCount()).toBe(0)
	})

	test.each(['setTimeout', 'setInterval'] as const)(
		'%s uses the next date of the corrected clock when the clock was turned back',
		(method) => {
			const { executions, task } = createTask()
			const date = cron.getNextDate().getTime()
			// The date was calculated while the clock was one hour ahead.
			vi.spyOn(cron, 'getNextDate').mockReturnValueOnce(
				new Date(date + 60 * MINUTE),
			)
			fireNextTimerEarly(60 * MINUTE + 1000)
			TimerBasedCronScheduler[method](cron, task)

			vi.advanceTimersByTime(MINUTE)
			expect(executions).toEqual([date])
			vi.advanceTimersByTime(MINUTE)
			expect(executions).toEqual(
				method === 'setInterval' ? [date, date + MINUTE] : [date],
			)
		},
	)

	test.each(['setTimeout', 'setInterval'] as const)(
		'%s can be cleared while waiting for the rest of the time',
		(method) => {
			const { executions, task } = createTask()
			const date = cron.getNextDate().getTime()
			fireNextTimerEarly(10)
			const handle = TimerBasedCronScheduler[method](cron, task)

			vi.advanceTimersByTime(date - Date.now() - 5)
			expect(vi.getTimerCount()).toBe(1)
			TimerBasedCronScheduler.clearTimeoutOrInterval(handle)
			expect(vi.getTimerCount()).toBe(0)
			vi.advanceTimersByTime(2 * MINUTE)
			expect(executions).toEqual([])
		},
	)
})
