export const legalCopy = {
  en: {
    get copyright() {
      return `© ${new Date().getFullYear()} Asterwrist. All rights reserved.`;
    },
    credit: 'Developed by Gianeuz',
    date: 'Updated December 26, 2026',
    agreement: 'By creating an account, you agree to the Terms and Conditions and acknowledge the Privacy Policy.',
    terms: {
      title: 'Terms and Conditions',
      sections: [
        ['Using Astewrist', 'Astewrist is a student capstone project for studying, focus sessions and device alerts. These terms apply to guests and account holders. If you disagree, please stop using the app.'],
        ['Your account', 'Use your own verified CvSU email for a student account. Keep passwords, pairing codes and recovery links private. Sign out on shared devices and report suspected misuse.'],
        ['Respect other users', 'Only pair devices you have permission to use. Do not impersonate others, bypass access controls, disrupt the service or upload material you have no right to share. Access may be restricted to investigate abuse or protect users.'],
        ['Study materials', 'Use lecture PDFs for authorized personal study. Approval is individual. Do not share private links or redistribute restricted materials without permission. Follow your course rules and check practice answers against your instructor’s materials.'],
        ['Alerts and reliability', 'Bluetooth, browser limits, connectivity and battery settings can delay or prevent alerts. Use a separate alarm for important events. Never rely on Astewrist for emergencies.'],
        ['Changes and availability', 'Features may change or become unavailable during testing. Keep copies of important work. We will update the date on this page when the terms change. You can stop using the app and request account removal at any time.'],
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      sections: [
        ['Guest and device storage', 'Guest study progress is temporary. The app may keep preferences and cached files on this device. For signed-in students, imported decks and activities using them, photos, tasks, goals, planner entries, saved exam templates, study history and scores stay on this device. Clearing app or site data may erase them and any changes waiting to sync.'],
        ['Study synchronization', 'When this feature is available, Astewrist automatically uploads your existing and new bookmarks, card attempts, review schedules, unfinished practice and in-progress custom exams to Supabase under your verified student account. This includes questions, answers, drafts, time limits and a device identifier for syncing. Check Settings for sync status before switching devices.'],
        ['Accounts and sync', 'Supabase handles sign-in and email verification. We use your email, account ID, sign-in history, display name, course and preferences to manage access and personalize the app. Session titles, settings, times and activity logs can sync to your account. Avoid sensitive details in names or titles.'],
        ['Devices and job alerts', 'The paired CLI sends the computer name, program name, job ID, heartbeats and exit status for alerts. Command arguments and output stay on your computer.'],
        ['PDF access and administration', 'Lecture PDFs display your CvSU email and access time as a watermark. We record access requests, approval status and links issued for lecture PDFs. Authorized administrators can review account details, synced records and PDF access history to manage permissions, troubleshoot and investigate misuse.'],
        ['Service providers', 'Supabase provides authentication, databases, file storage and live updates. Vercel hosts the website. These services may process IP addresses and technical logs to deliver and secure the app.'],
        ['AI Seatmate (optional)', 'When AI Seatmate is enabled and uses live AI, Astewrist sends only a compact progress snapshot (focus minutes, streaks, optional study accuracy, weak topic titles, task counts, nickname, study goal, and your chat messages) to Google Gemini — either via Astewrist’s verified-student Supabase Edge Function or directly using your optional personal Gemini API key (BYOK). Emails, account IDs, profile photos, private Reviewer PDF text, and CLI command arguments are never sent. Saved BYOK keys stay locally per account on this device (or memory-only if Session-only is enabled or in Guest mode). Google’s Gemini API Free Tier may use prompts and responses to improve products; review Google’s Gemini API terms before using a free-tier key.'],
        ['How long records remain', 'Signing out or clearing local data leaves cloud records in place. Astewrist has no scheduled automatic deletion of synced records. They can remain until removed by an administrator.'],
        ['Your choices and rights', 'Use guest mode, revoke device permissions or unlink a paired computer in Settings. Contact the project team through the channel you used to join testing to request access, a copy, correction or deletion of your data, to object to processing or to withdraw consent where applicable. We may verify your identity. Never send a password or pairing code. You may also file a complaint with the Philippine National Privacy Commission.'],
      ],
    },
  },
  fil: {
    get copyright() {
      return `© ${new Date().getFullYear()} Asterwrist. Nakalaan ang lahat ng karapatan.`;
    },
    credit: 'Binuo ni Gianeuz',
    date: 'Na-update noong Disyembre 26, 2026',
    agreement: 'Sa paggawa ng account, sumasang-ayon ka sa mga tuntunin at kinikilala mo ang patakaran sa privacy.',
    terms: {
      title: 'Mga Tuntunin at Kundisyon',
      sections: [
        ['Paggamit ng Astewrist', 'Ang Astewrist ay proyektong pang-capstone para sa pag-aaral, pagtutok at mga alerto ng device. Saklaw nito ang mga bisita at may account. Kung hindi ka sang-ayon, itigil ang paggamit ng app.'],
        ['Iyong account', 'Gamitin ang sarili mong beripikadong CvSU email para sa student account. Ilihim ang password, pairing code at recovery link. Mag-sign out sa hiniram na device at iulat ang kahina-hinalang paggamit.'],
        ['Paggalang sa iba', 'Ikonekta lamang ang mga device na may pahintulot kang gamitin. Bawal ang pagpapanggap, paglusot sa mga kontrol sa access, panggugulo sa serbisyo at pagbabahagi ng materyal nang walang karapatan. Maaaring limitahan ang access para magsiyasat o protektahan ang mga gumagamit.'],
        ['Mga aralin', 'Para lamang sa awtorisadong personal na pag-aaral ang mga lecture PDF. Indibidwal ang pahintulot. Huwag ipamahagi ang pribadong link o protektadong materyal nang walang pahintulot. Sundin ang patakaran ng klase at ihambing ang mga sagot sa materyal ng guro.'],
        ['Mga alerto', 'Maaaring maantala o hindi dumating ang alerto dahil sa Bluetooth, browser, koneksyon o baterya. Gumamit ng hiwalay na alarm para sa mahahalagang oras. Huwag umasa sa app para sa emergency.'],
        ['Mga pagbabago', 'Maaaring magbago o mawala ang ilang feature habang sinusubukan ang app. Magtabi ng kopya ng mahalagang gawa. Babaguhin namin ang petsa rito kapag nagbago ang mga tuntunin. Maaari kang huminto at humiling ng pagtanggal ng account anumang oras.'],
      ],
    },
    privacy: {
      title: 'Patakaran sa Privacy',
      sections: [
        ['Sa iyong device', 'Pansamantala ang progreso ng bisita. Maaaring manatili ang mga setting at naka-cache na file. Para sa mga naka-sign in, sa device lang ang mga inangkat na deck at aktibidad na gumagamit nito, larawan, gawain, layunin, planner, mga template ng pagsusulit, kasaysayan ng pag-aaral at mga marka. Kapag binura ang data ng app o site, maaaring mawala ang mga ito pati mga pagbabagong hindi pa na-sync.'],
        ['Pag-sync ng pag-aaral', 'Kapag available ang feature na ito, awtomatikong ina-upload ng Astewrist sa Supabase sa ilalim ng iyong beripikadong student account ang dati at bagong mga bookmark, pagtatangka sa bawat card, iskedyul ng pagre-review at mga hindi pa tapos na pagsasanay at sariling pagsusulit. Kasama rito ang mga tanong, sagot, draft, takdang oras at pantukoy ng device para sa pag-sync. Tingnan ang status sa Settings bago lumipat ng device.'],
        ['Account at pag-sync', 'Supabase ang namamahala sa pag-sign in at pagberipika ng email. Ginagamit namin ang email, account ID, tala ng pag-sign in, pangalan, kurso at mga setting para sa access at pag-angkop ng app. Maaaring ma-sync ang pamagat, setting at oras ng session at mga aktibidad. Iwasan ang sensitibong detalye sa mga pangalan o pamagat.'],
        ['Mga device at alerto', 'Para sa mga alerto, ipinapadala ng CLI ang pangalan ng computer at programa, job ID, regular na status at resulta ng pagtakbo. Sa computer lang ang mga argumento at output ng command.'],
        ['Mga PDF at admin', 'Makikita sa watermark ng lecture PDF ang iyong CvSU email at oras ng pag-access. Itinatala ang mga kahilingan, pahintulot at link na ibinigay para sa mga PDF. Maaaring suriin ng awtorisadong admin ang account, naka-sync na tala at kasaysayan ng access sa PDF para pamahalaan ang pahintulot, ayusin ang problema at siyasatin ang pang-aabuso.'],
        ['Mga serbisyo', 'Supabase ang gamit para sa account, database, mga file at live na update. Vercel ang host ng website. Maaaring iproseso ng mga ito ang IP address at teknikal na tala para mapatakbo at maprotektahan ang app.'],
        ['AI Seatmate (opsyonal)', 'Kapag naka-on ang AI Seatmate at gumagamit ng live AI, pinipiling buod lang ng progreso (minuto ng pokus, streak, opsyonal na accuracy at pamagat ng mahihinang paksa, bilang ng gawain, palayaw, study goal, at mga mensahe mo sa chat) ang ipinapadala sa Google Gemini — sa pamamagitan ng Supabase Edge Function para sa beripikadong estudyante o direkta gamit ang sarili mong Gemini API key (BYOK). Hindi kailanman ipinapadala ang email, account ID, larawan sa profile, teksto ng pribadong Reviewer PDF, o mga argumento ng CLI command. Sa device mo lang naka-save bawat account ang BYOK key (o sa memory lang kapag naka-on ang Session-only o nasa Guest mode). Maaaring gamitin ng Gemini API Free Tier ng Google ang mga prompt at sagot para pagbutihin ang produkto.'],
        ['Tagal ng pag-iimbak', 'Mananatili ang mga tala sa cloud kahit mag-sign out o magbura ng lokal na data. Walang nakatakdang awtomatikong pagbura ng naka-sync na tala. Maaaring manatili ang mga ito hanggang alisin ng admin.'],
        ['Mga karapatan mo', 'Maaari kang gumamit bilang bisita, bawiin ang pahintulot sa device o alisin ang nakakonektang computer sa Settings. Makipag-ugnayan sa pangkat sa paraang ginamit mo sa pagsali sa pagsubok ng app para humiling ng access, kopya, pagwawasto o pagbura ng data, tumutol sa pagproseso o bawiin ang pahintulot kung naaangkop. Maaari naming beripikahin ang iyong pagkakakilanlan. Huwag ipadala ang password o pairing code. Maaari ring magreklamo sa National Privacy Commission ng Pilipinas.'],
      ],
    },
  },
} as const;
