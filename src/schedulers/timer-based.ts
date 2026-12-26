/**
 * A cron scheduler that creates one timer for every scheduled cron.
 *
 * @example
 * ```ts
 * import { parseCronExpression } from '@p4sca1/cron-schedule'
 * import { TimerBasedCronScheduler } from '@p4sca1/cron-schedule/schedulers/timer-based'
 *
 * TimerBasedCronScheduler.setInterval(parseCronExpression('0 * * * *'), () => console.log('Task executed'))
 * ```
 *
 * @module
 */

import type { Cron } from '../cron.ts'
import { type ITimerHandle, longTimeout, wrapFunction } from '../utils.ts'

/**
 * Calls the function as soon as the given date is reached.
 * Timers can fire slightly before the requested time has passed on the system clock. In this case,
 * the rest of the time is waited for. Otherwise, getNextDate would return the same date again
 * and the task would be executed twice.
 */
function callAtDate(
	date: Date,
	fn: () => void,
	handle: ITimerHandle = { timeoutId: undefined },
): ITimerHandle {
	// The date may have been reached since it was calculated and negative timeouts cause a warning in Node.js.
	const timeout = Math.max(date.getTime() - Date.now(), 0)

	return longTimeout(
		() => {
			if (Date.now() < date.getTime()) {
				callAtDate(date, fn, handle)
			} else {
				fn()
			}
		},
		timeout,
		handle,
	)
}

/**
 * A cron scheduler that is based on timers.
 * It will create one timer for every scheduled cron.
 * When the node timeout limit of ~24 days would be exceeded,
 * it uses multiple consecutive timeouts.
 */

// biome-ignore lint/complexity/noStaticOnlyClass: a static class makes sense here to encapsulate the functionality
export class TimerBasedCronScheduler {
	/**
	 * Creates a timeout, which will fire the given task on the next cron date.
	 * Returns a handle which can be used to clear the timeout using clearTimeoutOrInterval.
	 */
	public static setTimeout(
		cron: Cron,
		task: () => unknown,
		opts?: { errorHandler?: (err: unknown) => unknown },
	): ITimerHandle {
		return callAtDate(
			cron.getNextDate(),
			wrapFunction(task, opts?.errorHandler),
		)
	}

	/**
	 * Creates an interval, which will fire the given task on every future cron date.
	 * Returns a handle which can be used to clear the interval using clearTimeoutOrInterval.
	 */
	public static setInterval(
		cron: Cron,
		task: () => unknown,
		opts?: { errorHandler?: (err: unknown) => unknown; handle?: ITimerHandle },
	): ITimerHandle {
		const handle = opts?.handle ?? { timeoutId: undefined }

		// The handle is passed on, so that it always holds the current timeout, also when
		// multiple consecutive timeouts are needed for dates beyond the timeout limit.
		return callAtDate(
			cron.getNextDate(),
			() => {
				// Schedule the next execution first, so that the task itself can clear the interval.
				let schedulingFailed = false
				let schedulingError: unknown
				try {
					TimerBasedCronScheduler.setInterval(cron, task, { ...opts, handle })
				} catch (err) {
					schedulingFailed = true
					schedulingError = err
				}

				// The due task still runs when no next execution can be scheduled,
				// the scheduling error is passed to the error handler afterwards.
				wrapFunction(task, opts?.errorHandler)()
				if (schedulingFailed) {
					opts?.errorHandler?.(schedulingError)
				}
			},
			handle,
		)
	}

	/** Clears a timeout or interval, making sure that the function will no longer execute. */
	public static clearTimeoutOrInterval(handle: ITimerHandle): void {
		if (handle.timeoutId) {
			clearTimeout(handle.timeoutId)
		}
	}
}
