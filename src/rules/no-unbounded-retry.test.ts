import { RuleTester } from "oxlint/plugins-dev"

import { noUnboundedRetryRule } from "./no-unbounded-retry.ts"

const unbounded = (name = "retry") => [{ messageId: "unbounded", data: { name } }]

new RuleTester().run("no-unbounded-retry", noUnboundedRetryRule, {
    valid: [
        "const run = task.pipe(Effect.retry({ times: 3 }))",
        "const run = task.pipe(Effect.retry(Schedule.recurs(3)))",
        'const run = task.pipe(Effect.retry({ while: isTransient, schedule: Schedule.exponential("1 second").pipe(Schedule.intersect(Schedule.recurs(5))) }))',
        'const run = task.pipe(Effect.retry(Schedule.intersect(Schedule.exponential("1 second"), Schedule.recurs(5))))',
        'const run = task.pipe(Effect.retry(Schedule.spaced("1 second").pipe(Schedule.upTo("30 seconds"))))',
        // Effect 4.
        'const run = task.pipe(Effect.retry(Schedule.exponential("1 second").pipe(Schedule.upTo({ times: 5 }))))',
        'const run = task.pipe(Effect.retry(Schedule.max([Schedule.exponential("1 second"), Schedule.recurs(5)])))',
        // Through constants of the same file, as in a pipe of `F.pipe`.
        `const backoff = F.pipe(Schedule.exponential("1 second"), Schedule.jittered)
const serverErrors = Schedule.intersect(backoff, Schedule.recurs(3))
const run = task.pipe(Effect.retry({ while: isServerError, schedule: serverErrors }))`,
        // A policy the rule cannot read is not reported.
        "const run = task.pipe(Effect.retry(retryPolicy))",
        "const run = task.pipe(Effect.retry({ schedule: makeBackoff(5) }))",
        'const run = task.pipe(Effect.retry(Schedule.exponential("1 second").pipe(withLimits)))',
        "const run = task.pipe(Effect.retry({ ...defaults, while: isTransient }))",
        "let policy = Schedule.forever; const run = task.pipe(Effect.retry(policy))",
        // A predicate on the output, the delay or the count, may stop the schedule.
        `const run = task.pipe(
    Effect.retry(
        Schedule.exponential("100 millis").pipe(
            Schedule.whileOutput((delay) => Duration.lessThan(delay, "10 seconds")),
        ),
    ),
)`,
        'const run = task.pipe(Effect.retry(Schedule.untilOutput(Schedule.spaced("1 second"), (count) => count > 5)))',
        // `upTo` without the schedule, outside a pipe, is not read.
        'const run = task.pipe(Effect.retry(Schedule.upTo("1 minute")))',
    ],
    invalid: [
        {
            code: "const run = task.pipe(Effect.retry(Schedule.forever))",
            errors: unbounded(),
        },
        {
            code: 'const run = Effect.retry(task, Schedule.exponential("1 second"))',
            errors: unbounded(),
        },
        {
            // `while` and `until` choose which errors to retry: they are not a bound.
            code: 'const run = task.pipe(Effect.retry({ while: (error) => error._tag === "RateLimited" }))',
            errors: unbounded(),
        },
        {
            code: `const backoff = F.pipe(
    Schedule.exponential("1 second"),
    Schedule.jittered,
    Schedule.modifyDelay((_, delay) => Duration.min(delay, Duration.seconds(30))),
)
const run = F.pipe(task, Effect.retry({ while: Predicate.isTagged("RateLimited"), schedule: backoff }))`,
            errors: unbounded(),
        },
        {
            // A union goes on while either schedule goes on.
            code: 'const run = task.pipe(Effect.retry(Schedule.exponential("1 second").pipe(Schedule.union(Schedule.recurs(3)))))',
            errors: unbounded(),
        },
        {
            // Effect 4 `min` takes the schedules as an array.
            code: 'const run = task.pipe(Effect.retry(Schedule.min([Schedule.spaced("1 second"), Schedule.recurs(3)])))',
            errors: unbounded(),
        },
        {
            // `either` is the Effect 3 alias of `union`.
            code: 'const run = task.pipe(Effect.retry(Schedule.either(Schedule.spaced("1 second"), Schedule.recurs(3))))',
            errors: unbounded(),
        },
        {
            code: 'const run = task.pipe(Effect.retry(Schedule.jittered(Schedule.spaced("1 second")).pipe(Schedule.whileInput(isTransient))))',
            errors: unbounded(),
        },
        {
            code: 'const run = task.pipe(Effect.retryOrElse(Schedule.spaced("1 second"), () => fallback))',
            errors: unbounded("retryOrElse"),
        },
    ],
})
