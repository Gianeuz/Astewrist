// Paste this whole file into a new project at https://script.new.
// Run createFeedbackForm once. Each run creates a separate unpublished draft.
function createFeedbackForm() {
  const form = FormApp.create("Astewrist • How did your test go?", false);
  console.log("Open your draft in Google Forms — " + form.getEditUrl());
  form
    .setCollectEmail(false)
    .setLimitOneResponsePerUser(false)
    .setPublishingSummary(false)
    .setShowLinkToRespondAgain(false)
    .setShuffleQuestions(false)
    .setProgressBar(true)
    .setConfirmationMessage(
      "Salamat! Your feedback will help me decide what to fix first.",
    )
    .setDescription(
      [
        "Thanks for trying Astewrist! I’m testing the app, so getting stuck is useful feedback too.",
        "Please answer after your test. Allow about 5–10 minutes, depending on what you tried. Skip any optional question you can’t judge. On each scale, 5 is the most positive rating.",
        "English, Filipino or Taglish is welcome. Please leave out names, emails, passwords, pairing codes and private study material.",
      ].join("\n\n"),
    );

  const pages = {};
  const routes = [];
  function section(id, title, description) {
    pages[id] = form
      .addPageBreakItem()
      .setTitle(title)
      .setHelpText(description);
  }
  function one(title, options, required = false) {
    return form
      .addMultipleChoiceItem()
      .setTitle(title)
      .setChoiceValues(options)
      .setRequired(required);
  }
  function many(title, options) {
    return form
      .addCheckboxItem()
      .setTitle(title)
      .setChoiceValues(options)
      .showOtherOption(true);
  }
  function rate(title, low, high) {
    form.addScaleItem().setTitle(title).setBounds(1, 5).setLabels(low, high);
  }
  function easy(title) {
    rate(title, "Very difficult", "Very easy");
  }
  function comment(title, hint) {
    const item = form.addParagraphTextItem().setTitle(title);
    if (hint) item.setHelpText(hint);
  }
  // A section can have one routing question. Resolve its destinations after building all pages.
  function route(title, destinations) {
    const item = form.addMultipleChoiceItem().setTitle(title).setRequired(true);
    routes.push({ item, destinations });
  }

  form.addSectionHeaderItem().setTitle("Your test setup");
  one(
    "What did you use for most of the test?",
    [
      "Android phone",
      "iPhone",
      "Tablet",
      "Laptop or desktop",
      "Another device",
    ],
    true,
  );
  one("How did you open Astewrist?", [
    "Chrome",
    "Safari",
    "Another browser",
    "Home screen shortcut or installed web app",
    "Expo Go or a mobile app build",
    "I’m not sure",
  ]);
  route("How far did you get?", {
    "I reached Home as a guest": "home",
    "I reached Home while signed in": "home",
    "I reached Home another way or I’m unsure": "home",
    "I got stuck before Home": "issue",
  });

  section(
    "home",
    "First impressions",
    "Think back to the first minute, before you knew where things were.",
  );
  comment("What did you think Astewrist was for when you first saw Home?");
  easy("How easy was it to get to Home?");
  rate("How clear was your next step on Home?", "Very unclear", "Very clear");
  comment(
    "Where, if anywhere, did you hesitate?",
    "What were you looking for, and where did you expect it to be?",
  );
  route("Did you try to start a session?", {
    "Yes, even if I couldn’t start it": "focus",
    No: "design",
  });

  section("focus", "Focus sessions", "Answer for the last session you tried.");
  one("Which mode did you try last?", [
    "Deep Work",
    "Quiz/Exam",
    "Overnight",
    "Build",
    "I didn’t pick a mode",
  ]);
  one("What happened when you tried to start it?", [
    "I started it on my own",
    "I started it with help",
    "I tried but couldn’t start it",
    "I only looked at the setup",
  ]);
  easy("How easy was it to set up the session you wanted?");
  rate(
    "How clear was the time remaining while you used the app?",
    "Very unclear",
    "Very clear",
  );
  one("If you left the session screen and came back, what happened?", [
    "The timer showed the time I expected",
    "The time looked wrong",
    "The session disappeared",
    "I couldn’t find my way back",
    "I stayed on the session screen",
  ]);
  comment(
    "What helped you focus or broke your concentration?",
    "You might mention a break, background sound, check-in or build update.",
  );

  section(
    "design",
    "Screen layout and controls",
    "Think about the screen you spent the most time on.",
  );
  one("Which appearance did you use?", [
    "Dark",
    "Light",
    "Both",
    "I’m not sure",
  ]);
  easy("How easy was the text to read?");
  easy("How easy was it to tap or click the control you wanted?");
  easy("How easy was it to move between screens?");
  comment(
    "Which label, icon or part of the layout would you change?",
    "Name the screen and describe what would work better for you.",
  );
  route("Did you try alerts or explore My Gear?", {
    "Yes, I tried one or both": "alerts",
    No: "study",
  });

  section(
    "alerts",
    "Alerts and My Gear",
    "Rate only what you tried. Sample tags and the simulated band are demos.",
  );
  many("Which options did you try? Select all that apply.", [
    "Phone vibration",
    "Earbud tones",
    "Simulated wristband",
    "Physical wristband",
    "My Gear or sample tags",
    "Activity Log",
  ]);
  one("What happened the last time you expected an alert?", [
    "I noticed it on time",
    "I noticed it late",
    "It repeated after I tried to stop it",
    "I didn’t notice an alert",
    "I didn’t expect an alert during this test",
  ]);
  rate("How clear was the reason for the alert?", "Very unclear", "Very clear");
  easy("How easy was it to stop or dismiss the alert?");
  rate(
    "How clear was the status of each item in My Gear?",
    "Very unclear",
    "Very clear",
  );
  comment(
    "What would you change about the alerts or gear display?",
    "If an alert surprised you, tell me what you expected instead.",
  );

  section(
    "study",
    "Studying with Astewrist",
    "You can skip the sections for activities you didn’t try.",
  );
  many("How do you usually prepare for a quiz? Select all that apply.", [
    "Read notes or PDFs",
    "Use flashcards",
    "Take practice tests",
    "Work through examples",
    "Study with friends",
  ]);
  route("Which study features did you try to use?", {
    "Reviewer or Study tools, with or without a custom exam": "review",
    "Only Build an exam": "exam",
    Neither: "speed",
  });

  section(
    "review",
    "Reviewer and Study tools",
    "Think of one subject or lesson you opened.",
  );
  many("What did you try in Reviewer or Study tools?", [
    "Lessons",
    "Flashcards",
    "Typed recall",
    "Matching",
    "Practice quizzes",
    "Missed questions or bookmarks",
    "Study planner",
    "Mock exams",
    "Requesting or opening a lecture PDF",
  ]);
  easy("How easy was it to find the lesson you wanted?");
  rate(
    "How useful was the feedback after you answered a question?",
    "Not useful",
    "Very useful",
  );
  easy("How easy was it to find a question you wanted to practice again?");
  comment(
    "What, if anything, made a lesson or answer hard to understand?",
    "Describe the topic in your own words. Please don’t paste lecture content.",
  );
  route("Did you also try Build an exam?", {
    Yes: "exam",
    No: "speed",
  });

  section(
    "exam",
    "Building your own exam",
    "Think about the last custom exam you tried to create or take.",
  );
  one("How far did you get with the custom exam?", [
    "I opened the builder",
    "I added questions",
    "I saved the exam",
    "I started answering",
    "I submitted it",
    "I reviewed the results or retried questions",
  ]);
  easy("How easy was it to choose or write questions?");
  easy("How easy was it to set the time limit?");
  easy("How easy was it to move between questions during the exam?");
  rate(
    "How useful were the results for deciding what to study next?",
    "Not useful",
    "Very useful",
  );
  comment("What would make building or taking an exam easier for you?");

  section(
    "speed",
    "Speed and reliability",
    "Consider everything you tried today.",
  );
  rate(
    "How quickly did the app respond to your taps or clicks?",
    "Very slowly",
    "Very quickly",
  );
  rate(
    "How clear was it which progress would be saved?",
    "Very unclear",
    "Very clear",
  );
  route("Did anything go wrong during your test?", {
    Yes: "issue",
    "I’m unsure, but something seemed off": "issue",
    No: "overall",
  });

  section(
    "issue",
    "What went wrong?",
    "If you ran into several problems, describe the one that interrupted you most. Leave out personal details.",
  );
  one("Where did the problem happen?", [
    "Opening the link or loading the app",
    "Welcome, sign-in or guest access",
    "Home or navigation",
    "Session timer or sounds",
    "Alerts or My Gear",
    "Reviewer or Study tools",
    "Lecture PDFs",
    "Custom exam",
    "Settings or Activity Log",
  ]).showOtherOption(true);
  comment(
    "What steps led to the problem?",
    "Start with the screen you were on and the last thing you tapped.",
  );
  comment("What did you expect to happen?");
  comment(
    "What happened instead?",
    "Include any error wording you remember, without private details.",
  );
  one("How much did this affect your test?", [
    "I could continue immediately",
    "I found a workaround",
    "I had to restart",
    "I couldn’t continue",
  ]);

  section(
    "overall",
    "Your verdict",
    "If you couldn’t get into the app, choose “I couldn’t rate it” and skip the remaining questions.",
  );
  one(
    "Overall, how would you rate Astewrist?",
    [
      "1 — Very poor",
      "2 — Poor",
      "3 — Fair",
      "4 — Good",
      "5 — Excellent",
      "I couldn’t rate it",
    ],
    true,
  );
  rate(
    "How likely are you to use Astewrist during your next study or coding session?",
    "Very unlikely",
    "Very likely",
  );
  rate(
    "How likely are you to recommend it to a classmate?",
    "Very unlikely",
    "Very likely",
  );
  comment("What was the main reason for your overall rating?");
  comment("Which feature would you keep, and when would you use it?");
  comment(
    "If I could change just one thing before your next test, what should it be?",
    "A small fix, a missing feature or something you would remove all count.",
  );

  for (const { item, destinations } of routes) {
    item.setChoices(
      Object.entries(destinations).map(([label, id]) =>
        item.createChoice(label, pages[id]),
      ),
    );
  }
  console.log(
    "Draft complete. Preview the form before publishing. No invitations were sent.",
  );
  return form.getEditUrl();
}
