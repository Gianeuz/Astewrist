# Astewrist friend test

## Create your Google Form

1. Sign in to the Google account that should own the responses. Open [a new Apps Script project](https://script.new).
2. Replace the sample code in `Code.gs` with the entire [form builder](../scripts/create-feedback-form.gs). Save, select `createFeedbackForm`, and click **Run**. Review the Google Forms permissions when prompted.
3. Open the edit link in the **Execution log** once you see “Draft complete.” Each run creates a new unpublished form. Make later edits directly in Google Forms.
4. Use **Preview** to check the questions. Try “I got stuck before Home” and confirm it goes straight to the issue report. Try “Only Build an exam” and confirm it skips Reviewer.
5. Click **Publish**, use **Manage** to check who can respond, and grant your friend responder access. After publishing, choose **Copy responder link**. Keep the editor link private. See [Google’s publishing guide](https://support.google.com/docs/answer/2839588?hl=en).

Email collection and the public response summary are off. Review your school account’s access settings if your friend is outside your organization. Read submissions under **Responses → Individual**.

## Message to send with the links

> Hey! Could you try Astewrist for a few minutes? I’d love to know where you get stuck, even if it’s the very first screen.
>
> 1. Open [app link]. You can choose **Skip for now** if you see it.
> 2. Try starting a Deep Work session called “Practice.” Leave the timer screen and see if you can find your way back.
> 3. Find a lesson in Reviewer and answer a few questions. If you have time, try creating a short exam or testing an alert.
> 4. Tell me how it went at [responder link]. English, Filipino or Taglish is fine. If something doesn’t work, just describe what happened. Thanks!

Use the app build you want tested. Check that your friend can open it and that the features in the message are available. Guest progress is temporary.

## What the form covers

There are 54 questions across 11 sections. At most eight answers are required. The form skips sections based on what the tester tried. All written feedback is optional.

| Section | Questions | What you can learn |
| --- | ---: | --- |
| Your test setup | 3 | Device, browser and whether the tester reached Home |
| First impressions | 5 | What the app seems to do and where the tester hesitated |
| Focus sessions | 6 | Mode, setup, timer visibility, returning to a session and distractions |
| Screen layout and controls | 6 | Appearance, readability, tap targets and navigation |
| Alerts and wristband | 6 | Alert delivery, meaning, dismissal and device status |
| Studying with Astewrist | 2 | Current study habits and which practice tools the tester explored |
| Reviewer and Study tools | 6 | Finding lessons, understanding feedback and revisiting questions |
| Building your own exam | 6 | Where the tester stopped, choosing questions, timing and results |
| Speed and reliability | 3 | Responsiveness, saved progress and unexpected behavior |
| What went wrong? | 5 | Screen, steps, expected result, actual result and impact |
| Your verdict | 6 | Overall rating, reuse, recommendation, what to keep and what to change first |

For a single test, pair the rating with the tester’s explanation. Start with anything that blocked them, then look at their answer to “If I could change just one thing before your next test, what should it be?” Treat skipped ratings and “I couldn’t rate it” as missing feedback.
