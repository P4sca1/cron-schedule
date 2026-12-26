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
 * Calls the function on the next cron date.
 * Timers can fire slightly before the requested time has passed on the system clock. The function
 * is not called in this case, because getNextDate would return the same date again afterwards and
 * the task would be executed twice. Instead, the next date is calculated again. This is the same date,
 * unless the system clock was turned back in the meantime.
 */
function callAtNextDate(
	cron: Cron,
	fn: () => void,
	handle: ITimerHandle = { timeoutId: undefined },
): ITimerHandle {
	const date = cron.getNextDate().getTime()

	return longTimeout(
		() => {
			if (Date.now() < date) {
				callAtNextDate(cron, fn, handle)
			} else {
				fn()
			}
		},
		// The date may have been reached since it was calculated.
		Math.max(date - Date.now(), 0),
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
		return callAtNextDate(cron, wrapFunction(task, opts?.errorHandler))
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
		return callAtNextDate(
			cron,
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
