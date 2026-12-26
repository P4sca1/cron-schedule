# Changelog

## [v8.0.2](https://github.com/P4sca1/cron-schedule/releases/tag/v8.0.2)

[Compare to previous version](https://github.com/P4sca1/cron-schedule/compare/v8.0.1...v8.0.2)

### Bug Fixes

- do not execute timer based tasks before the cron date (#392) ([2dd6691](https://github.com/P4sca1/cron-schedule/commit/2dd66915a5e011e6eee2f397f849b4eb9a31e417))
- keep due tasks stable during cancellation (#388) ([9b6d6f2](https://github.com/P4sca1/cron-schedule/commit/9b6d6f2c3936186537fa7d46d23d749dd7abf95a))
- accept tabs and line breaks between cron expression fields (#391) ([1ab42d1](https://github.com/P4sca1/cron-schedule/commit/1ab42d16f58c63709ed829c94c7edfeabcde6630))
- reject partially numeric cron tokens (#390) ([7107a6c](https://github.com/P4sca1/cron-schedule/commit/7107a6c94fcfc72b7e447ae5da362237ba80d391))
- match day of month and weekday like cron when one starts with an asterisk (#389) ([8a1706b](https://github.com/P4sca1/cron-schedule/commit/8a1706b04f6469d16d2b420bd6f6e2fb1d00202c))

## [v8.0.1](https://github.com/P4sca1/cron-schedule/releases/tag/v8.0.1)

[Compare to previous version](https://github.com/P4sca1/cron-schedule/compare/v8.0.0...v8.0.1)

### Bug Fixes

- allow clearing timers beyond the timeout limit (#382) ([2c1202e](https://github.com/P4sca1/cron-schedule/commit/2c1202ecda531ff158463901fab43c2ee5a9a499))

## [v8.0.0](https://github.com/P4sca1/cron-schedule/releases/tag/v8.0.0)

[Compare to previous version](https://github.com/P4sca1/cron-schedule/compare/v7.0.0...v8.0.0)

### Features

- **BREAKING**: require TypeScript 5.0, publish to JSR, test on Deno and Bun (#377) ([c4b764c](https://github.com/P4sca1/cron-schedule/commit/c4b764cd5366b1012a60bebeea7c63c4614b6482))
- support time zones (#380) ([280f79b](https://github.com/P4sca1/cron-schedule/commit/280f79bdd046626c9126c025c9fbb499b5f6341d))

### Bug Fixes

- keep interval tasks ordered by deadline (#371) ([f3ccd15](https://github.com/P4sca1/cron-schedule/commit/f3ccd154010bac1ea134a1669b5b5baa745bc435))
- handle daylight saving time changes in getNextDate and getPrevDate (#376) ([8bf940c](https://github.com/P4sca1/cron-schedule/commit/8bf940cf2411fcbfa6d02a621e425b53ca861572))

Release notes for versions up to v7.0.0 are available on [GitHub Releases](https://github.com/P4sca1/cron-schedule/releases).
