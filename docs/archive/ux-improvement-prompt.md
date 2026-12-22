# Astewrist UX improvements and performance optimization

Act as a senior Expo and React Native engineer with experience designing study tools. Implement and verify the improvements below in the existing Astewrist workspace. Think like a CvSU student with 10 minutes before a quiz, a phone, and no wristband. I should be able to find a topic, practice, understand my result and trust the timer.

## Before editing

1. Follow the root and mobile AGENTS.md instructions. Read `docs/memory/CURRENT_STATE.md` first. Check the branch and preserve existing work. Read `docs/archive/Astewrist-UX-Review.pdf` and compare its screenshots with the current app. Treat the quotes as illustrative.
2. Reproduce the issues that still exist. Identify the shared logic behind each one. Record a baseline for the performance checks below before making changes.
3. Give a short plan, then implement in small, testable steps. Continue through verification. Keep working behavior and use existing components, design tokens, state machines and localization.

## 1. Make scores and alerts trustworthy

- Separate lesson coverage, last quiz score and outstanding mistakes. If I get 0/9 in COSC 90 Time complexity, the lesson should show “9/9 attempted · 0 correct” and “Retry 9”. A retry must not inflate the number of unique questions attempted. Distinguish an unattempted lesson from a zero score. On Home, show when missed cards become due using real scheduling data. Keep immediate retry available.
- Use one shared function to determine which alert will actually play. Use its result for session setup, the running timer, reminder text and playback. With Earbuds Chime selected, Quiz/Exam must stay quiet and describe phone vibration when applicable. Preserve connected wristband behavior and handle disconnection, unavailable vibration and hidden web tabs honestly. Provide a test for the effective output. Never claim that hardware responded based only on a browser request.
- Under Overnight, make “Power nap” and “Stay awake” independent presets. A 25-minute nap should show the wake time and schedule no check-ins or countdown warnings before minute 25. Keep escalation after wake time until acknowledged. Stay awake keeps configurable check-ins. Keep the next alert accurate after pause, resume and crossing midnight.

## 2. Reduce the steps to study

- Search subject codes, titles, lesson titles, flashcard terms and question text. “Big O” should find COSC 90, Lesson 2, Time complexity. Rank exact matches first, group duplicate lesson matches, tolerate case and extra spaces, and offer a direct Practice action. Keep quiz answers hidden until submission.
- On Home, prioritize continuing an existing session or lesson, starting a focus block and reviewing mistakes. Show actions only when useful. Reuse existing space and avoid repeating the same information in several cards.
- Add one-tap Deep Work using the welcome preview duration when available, otherwise 25 minutes. Generate an editable name and preserve Customize. Keep the preview separate from tracked sessions. A quick start must never silently replace an active, paused or alerting timer. Offer Resume or Return, Cancel, and an explicit End and start action. Prevent duplicate starts on rapid taps. Preserve session history.
- Keep the mini timer visible in Reviewer, explanations, lecture references, guest access, phone-only use, light and dark themes, English and Filipino, reduced motion, and familiar navigation. Check large text, screen-reader labels, keyboard focus, touch targets and bottom navigation overlap.

## 3. Help students decide what to do next

- Suggest one useful activity based on real deadlines, missed concepts and due cards. Explain why it was selected and provide a direct action. For a new user, offer a simple starting point without invented data.
- Offer a compact time picker for 5, 10, 15, 30 or 60 minutes. Map these to flashcards, retrying mistakes, a short quiz, focused lesson review or a mock exam. Offer another relevant activity if there are no mistakes or too few questions.
- After a quiz, show the score, strengths, missed topics and a button to practice weak areas. Label estimated durations and avoid generalizing from one answer.
- Treat cross-device sync as a separate follow-up. Document a proposal for signed-in bookmarks, missed questions and unfinished practice, including offline conflicts, per-user access, sign-out and guest isolation. Keep existing local data intact. Do not modify the live database or deploy as part of this pass.

## 4. Optimize based on measurements

Compare the same device profile, build mode, data, cache conditions and interactions before and after. Use at least three runs where practical and report median results with units. Distinguish a cold start from a repeat visit.

| Flow | Measure | Investigate if slow |
| --- | --- | --- |
| Launch to usable Home | Elapsed time and initial JavaScript bytes | Eager imports, asset loading, unnecessary work during startup |
| Open Reviewer and search “Big O” | Time to usable list and input-to-result latency | Repeated deck scans, duplicate indexing and list rendering |
| Practice with a running timer | Quiz and list render counts over 30 seconds, input responsiveness | Broad store subscriptions and unrelated updates on each tick |
| Navigate, pause and resume repeatedly | Active timer and listener counts, duplicate audio or alerts | Leaked subscriptions, stale callbacks and repeated work |

Fix demonstrated bottlenecks. Consider narrow store selectors, isolating countdown updates, indexing stable study data once, lazy loading rarely used tools and cleaning up timers and audio. Preserve timer accuracy, offline use, accessibility, and alert delivery. Avoid speculative rewrites or new dependencies without evidence. Report anything you could not measure.

## 5. Verify and deliver

- Add regression tests for zero scores, retries, review timing, alert routing and fallback, nap scheduling, topic search and session replacement. Use controlled time for scheduling tests.
- Run `npm test && npm run typecheck` and `npm run build:web`. Run the configured lint checks if available. Investigate failures and rerun after fixes.
- Exercise the built app at 360 × 800 and 390 × 844 and check a desktop width. Test English and Filipino, both themes, guest mode, and signed-in behavior when available. Capture comparable before and after screenshots. Separate browser simulation from real phone, earbud and wristband results.
- Respect Supabase isolation, auth, RLS, protected PDFs, secrets and deployment controls. Never touch Pagising tables. Do not commit, push or deploy.
- Update project memory. Summarize changes by file, test results, before and after measurements, remaining risks, and a short physical-device checklist. Provide exact Git commands for me to run.
