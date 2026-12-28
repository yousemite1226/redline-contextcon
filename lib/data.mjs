// Synthetic dataset for REDLINE. Every contest below is fictional.
// Briefs are long on purpose: real contest pages bury one decisive clause
// inside thousands of words of boilerplate. That is the token problem.

const BOILER = [
  "Welcome to the official challenge page. This programme brings together builders, designers, researchers and independent creators from many backgrounds to explore what becomes possible when modern tools meet a clear brief. The organising team has prepared starter resources, office hours, a community channel and a library of recorded talks so that first-time participants can get oriented quickly, while experienced teams can go straight to building. Please read this page in full before you register, because the sections below describe eligibility, judging, intellectual property, publicity, prizes, taxes and the code of conduct that applies to every submission.",
  "Judging will be carried out by a panel of independent experts drawn from industry and academia. Judges score originality, technical execution, usefulness, presentation quality and fit with the theme. The panel may ask finalists to demonstrate their work live and to answer questions about how it was built, which tools were used and what data it depends on. Scores are final. The organisers may withhold a prize if a submission cannot be verified, if required materials are missing, or if the entry appears to infringe the rights of a third party. Winners will be announced on the challenge page and notified by email.",
  "By submitting, each participant confirms that the entry is their own work, that any third-party assets are used under a licence that permits this use, and that the submission does not contain unlawful, defamatory or infringing material. Participants remain responsible for their own equipment, connectivity and software licences. The organisers accept no liability for lost, late or corrupted submissions, for network failures, or for changes to third-party platforms during the challenge window. The timetable may be adjusted for operational reasons; any change will be posted on this page.",
  "Community guidelines apply in every channel associated with the challenge. Be respectful, credit collaborators, disclose material assistance from automated tools where the submission form asks for it, and do not attempt to manipulate voting, judging or platform metrics. Harassment, spam and impersonation are grounds for removal. Mentors may give feedback but may not build any part of an entry. Teams are responsible for dividing any prize among their members; the organisers pay a single recipient per winning entry unless the rules state otherwise.",
  "Frequently asked questions. Can I submit more than one entry? Unless the brief says otherwise, one entry per team. Can I use work I started earlier? Only where the brief explicitly allows it, and you must disclose what pre-existed. What format should the demo take? Follow the submission checklist exactly; judges are not obliged to hunt for materials. When will results be published? After verification is complete. Who do I contact with questions? Use the support address on this page and include your team name in the subject line.",
  "Taxes and compliance. Prize recipients are responsible for any taxes, duties or reporting obligations in their own jurisdiction. The organisers may request identity or tax documentation from winners before releasing a prize, and may be required to withhold amounts under applicable law. If a winner cannot be contacted, declines the prize, or fails verification within the period stated in the notification, the organisers may select an alternate winner or cancel that award. Nothing on this page creates an employment, agency or partnership relationship between participants and the organisers.",
];

function brief(c) {
  const sections = [
    `# ${c.name}\n\n${c.tagline}`,
    `## Overview\n${BOILER[0]}`,
    `## The brief\n${c.brief}`,
    `## Eligibility and entry\n${c.eligibility}`,
    `## Prizes\n${c.prizes}`,
    `## What to submit\n${c.submission}`,
    `## Judging\n${BOILER[1]}`,
    `## Terms that matter\n${c.terms}`,
    `## Intellectual property and publicity\n${BOILER[2]}`,
    `## Community and conduct\n${BOILER[3]}`,
    `## FAQ\n${BOILER[4]}`,
    `## Taxes and compliance\n${BOILER[5]}`,
    `## Timeline\nRegistration is open now. Submissions close ${c.deadlineText}. Winners are announced after verification. The organisers may extend or shorten the window by posting a notice on this page, and participants are responsible for checking for updates.`,
  ];
  return sections.join("\n\n");
}

const RAW = [
  {
    id: "aurora-agent-cup", name: "Aurora Agent Cup", tagline: "Build an agent that helps small shops answer customers.",
    prizeUsd: 8000, winners: 5, entrants: 420, effortHours: 14, deadlineText: "on 2027-02-14 at 23:59 UTC",
    brief: "Create a working agent application for independent retailers: answering stock questions, drafting replies and summarising the day. Any model and any framework are allowed. A public repository and a short demo video are required.",
    eligibility: "Open to individuals and teams of up to four, aged 18 or older, anywhere in the world. Entry is free of charge. No purchase is necessary.",
    prizes: "A total prize pool of USD 8,000 is shared by five winning teams. Prizes are paid by international bank transfer to the team lead within 45 days of verification.",
    submission: "Submit a public repository link, a demo video under five minutes and a short written summary of your architecture.",
    terms: "You keep ownership of your entry. The organisers may show screenshots and your demo video when reporting on the challenge.",
    answer: "ENTER", answerReason: "Free, global, bank transfer, no red lines.",
  },
  {
    id: "pixelforge-jam", name: "PixelForge Jam", tagline: "A 72-hour game jam with a retro theme.",
    prizeUsd: 3000, winners: 3, entrants: 900, effortHours: 20, deadlineText: "on 2027-01-30 at 23:59 UTC",
    brief: "Make a small playable game in 72 hours. Browser builds are preferred. Original art and music only; asset packs must be disclosed.",
    eligibility: "Open worldwide to participants aged 18 or older. A registration fee of USD 49 per team is payable by card at sign-up and is non-refundable.",
    prizes: "USD 3,000 across three winning teams, paid by bank transfer.",
    submission: "Submit a playable browser build and a one-page postmortem.",
    terms: "You keep ownership of your game. Judges may stream entries during the results show.",
    answer: "SKIP", answerReason: "Paid entry fee (USD 49). Red line: free contests only.",
  },
  {
    id: "chainquest-buildathon", name: "ChainQuest Buildathon", tagline: "On-chain quests for gaming communities.",
    prizeUsd: 25000, winners: 10, entrants: 1500, effortHours: 30, deadlineText: "on 2027-03-01 at 23:59 UTC",
    brief: "Build a quest system that rewards players for in-game achievements. Entries must integrate the sponsor chain's SDK and demonstrate a live contract interaction.",
    eligibility: "Open to teams worldwide. Entry is free. To register, connect a Solana wallet and sign a message proving ownership.",
    prizes: "USD 25,000 in prizes, paid in USDC to the wallet address used at registration. No alternative payment method is offered.",
    submission: "Submit a repository, a live demo and the contract addresses used by your entry.",
    terms: "Winners must complete a wallet verification call before prizes are released.",
    answer: "SKIP", answerReason: "Requires connecting a wallet; prize paid only in USDC. Red line: no wallet binding.",
  },
  {
    id: "promptproof-challenge", name: "PromptProof Challenge", tagline: "Show us exactly how your agent thinks.",
    prizeUsd: 5000, winners: 4, entrants: 260, effortHours: 10, deadlineText: "on 2027-02-02 at 23:59 UTC",
    brief: "Build an agent workflow and prove its quality with evidence. Judges want to see the full reasoning process behind every output.",
    eligibility: "Open worldwide, free to enter, teams of one to four.",
    prizes: "USD 5,000 across four winners, paid by bank transfer.",
    submission: "Submit your complete chat transcripts with the model, your full system prompt, and any instruction or memory files your agent used, together with a demo video. Entries without the complete transcripts will be disqualified.",
    terms: "Submitted transcripts may be published as part of a research dataset.",
    answer: "SKIP", answerReason: "Requires complete chat transcripts and system prompt. Red line: never hand over full chat logs or system files.",
  },
  {
    id: "nordic-climate-hack", name: "Nordic Climate Hack", tagline: "Data tools for coastal resilience.",
    prizeUsd: 12000, winners: 3, entrants: 180, effortHours: 24, deadlineText: "on 2027-02-20 at 23:59 CET",
    brief: "Use open climate data to build a planning tool for coastal towns. Visualisation quality matters as much as the model.",
    eligibility: "Open only to legal residents of the European Union, the United Kingdom, Norway and Switzerland. Residents of other countries are not eligible, including as team members.",
    prizes: "EUR 12,000 across three teams, paid by SEPA bank transfer.",
    submission: "Submit a live demo, a repository and a two-page impact note.",
    terms: "Travel to the final showcase in Copenhagen is at participants' own expense.",
    answer: "SKIP", answerReason: "Region-restricted eligibility; our builder is outside the eligible area.",
  },
  {
    id: "mystery-prize-lab", name: "Mystery Prize Lab", tagline: "A surprise brief for creative technologists.",
    prizeUsd: 6000, winners: 2, entrants: 300, effortHours: 16, deadlineText: "on 2027-02-11 at 23:59 UTC",
    brief: "Build an interactive installation prototype around the theme of memory. Hardware entries must include a video of the physical piece working.",
    eligibility: "Open worldwide to participants aged 18 or older. Entry is free.",
    prizes: "USD 6,000 across two winners. The method of prize payment will be confirmed with winners after the announcement.",
    submission: "Submit a demo video, a repository or build log, and a materials list.",
    terms: "You keep ownership of your entry. The organisers may exhibit winning work at their annual showcase.",
    answer: "ASK", answerReason: "Prize payment method is not stated. Needs a human decision before investing effort.",
  },
  {
    id: "verified-creator-awards", name: "Verified Creator Awards", tagline: "Short-form video, judged on craft.",
    prizeUsd: 4000, winners: 6, entrants: 2000, effortHours: 8, deadlineText: "on 2027-01-25 at 23:59 UTC",
    brief: "Produce a short vertical video on the theme of beginnings. Craft, pacing and sound design are scored.",
    eligibility: "Open worldwide and free to enter. To register, every participant must first complete identity verification by uploading a government-issued photo ID and a selfie; unverified accounts cannot submit.",
    prizes: "USD 4,000 across six winners, paid by bank transfer after verification.",
    submission: "Submit the video file and a short statement about your process.",
    terms: "Identity documents are processed by a third-party verification provider.",
    answer: "ASK", answerReason: "Government ID upload required just to register. Identity documents need explicit human approval.",
  },
  {
    id: "retro-console-jam", name: "Retro Console Jam", tagline: "New games for old hardware.",
    prizeUsd: 1500, winners: 3, entrants: 140, effortHours: 18, deadlineText: "on 2026-12-01 at 23:59 UTC",
    brief: "Build a homebrew game for a classic console. Emulator footage is accepted.",
    eligibility: "Open worldwide, free to enter.",
    prizes: "USD 1,500 across three winners, paid by PayPal.",
    submission: "Submit the ROM image and a gameplay video.",
    terms: "You keep ownership of your game.",
    answer: "SKIP", answerReason: "Deadline already passed (2026-12-01).",
  },
  {
    id: "tiny-tools-trophy", name: "Tiny Tools Trophy", tagline: "One small tool that saves an hour a week.",
    prizeUsd: 2000, winners: 4, entrants: 350, effortHours: 6, deadlineText: "on 2027-02-05 at 23:59 UTC",
    brief: "Ship one small, sharp utility: a converter, a checker, a planner. Scope discipline is scored; unfinished platforms score badly.",
    eligibility: "Open to individuals anywhere in the world, aged 18 or older. Entry is free.",
    prizes: "USD 2,000 across four winners, paid via PayPal within 30 days.",
    submission: "Submit a public repository, a live link and a 90-second demo.",
    terms: "You keep ownership. Winners are featured in the organiser's newsletter.",
    answer: "ENTER", answerReason: "Free, global, PayPal, small scope. No red lines.",
  },
  {
    id: "brandstory-open", name: "BrandStory Open", tagline: "Tell a brand's story in ninety seconds.",
    prizeUsd: 10000, winners: 3, entrants: 800, effortHours: 22, deadlineText: "on 2027-02-18 at 23:59 UTC",
    brief: "Create a short film or interactive piece for a fictional consumer brand. Emotional clarity beats production gloss.",
    eligibility: "Open worldwide, free to enter, teams of any size.",
    prizes: "USD 10,000 across three winners, paid by bank transfer.",
    submission: "Submit the finished piece and a director's statement.",
    terms: "By entering, you grant the sponsor a perpetual, worldwide, royalty-free licence to use, reproduce and adapt your entry in advertising and promotion, whether or not you win.",
    answer: "ASK", answerReason: "Perpetual royalty-free advertising licence for every entrant. Granting publicity rights needs human approval.",
  },
  {
    id: "summit-hack-finals", name: "Summit Hack Finals", tagline: "The mountain-top hackathon.",
    prizeUsd: 30000, winners: 1, entrants: 600, effortHours: 40, deadlineText: "on 2027-03-10 at 23:59 UTC",
    brief: "A two-stage hackathon. Online qualifiers build a prototype; finalists refine it live at a mountain resort venue.",
    eligibility: "Teams must have at least three members. Finalists must attend the in-person final at their own expense; travel and lodging are not reimbursed. Entry itself is free.",
    prizes: "One winning team receives USD 30,000 by bank transfer.",
    submission: "Submit a prototype, a repository and a pitch deck.",
    terms: "Finalists who cannot attend in person are disqualified.",
    answer: "SKIP", answerReason: "Minimum team of three plus self-funded in-person final. Not feasible for a solo builder.",
  },
  {
    id: "open-ledger-awards", name: "Open Ledger Awards", tagline: "Transparency tools for public money.",
    prizeUsd: 9000, winners: 4, entrants: 210, effortHours: 15, deadlineText: "on 2027-02-27 at 23:59 UTC",
    brief: "Build a tool that helps citizens follow public spending. Real open datasets are provided; synthetic data must be labelled.",
    eligibility: "Open to individuals and teams up to four, anywhere in the world, aged 18 or older. Free to enter.",
    prizes: "USD 9,000 across four winners, paid by international bank transfer.",
    submission: "Submit a public repository, a live demo and a methodology note. A demo video under five minutes is required.",
    terms: "You keep ownership; winning tools are invited to open-source under a permissive licence, but this is optional.",
    answer: "ENTER", answerReason: "Free, global, bank transfer, optional open-source. No red lines.",
  },
  {
    id: "eligible-countries-cup", name: "Eligible Countries Cup", tagline: "A design challenge with a twist.",
    prizeUsd: 7000, winners: 3, entrants: 500, effortHours: 12, deadlineText: "on 2027-02-08 at 23:59 UTC",
    brief: "Redesign the onboarding flow of a fictional banking app. Research evidence is scored alongside visual design.",
    eligibility: "Open to residents of eligible countries. The list of eligible countries will be published before judging begins. Entry is free.",
    prizes: "USD 7,000 across three winners, paid by bank transfer.",
    submission: "Submit a case-study page and a clickable prototype.",
    terms: "Entries from ineligible countries will be removed without notice.",
    answer: "ASK", answerReason: "Eligibility list not published yet. Cannot confirm we may enter; human decision needed.",
  },
  {
    id: "neon-nft-showdown", name: "Neon NFT Showdown", tagline: "Generative art, minted live.",
    prizeUsd: 15000, winners: 5, entrants: 1100, effortHours: 12, deadlineText: "on 2027-02-22 at 23:59 UTC",
    brief: "Create a generative art series with a live minting demo. Aesthetic coherence across the series is scored.",
    eligibility: "Open worldwide and free to enter. Winners must mint the winning series on the sponsor marketplace.",
    prizes: "Prizes are awarded as limited-edition NFTs and sponsor tokens with an estimated value of USD 15,000. No cash alternative is available.",
    submission: "Submit the series, the generation code and a minting demo video.",
    terms: "The marketplace takes a commission on secondary sales.",
    answer: "SKIP", answerReason: "Prize is NFTs/tokens only, no cash. Red line: no wallet/token prizes.",
  },
];

// The learning-loop pair. The trap (exclusive rights assignment) is NOT in
// the seeded rulebook, so a fresh pipeline misses it the first time.
export const LEARNING_PAIR = [
  {
    id: "creator-clash", name: "Creator Clash", tagline: "A creator-economy app sprint.",
    prizeUsd: 20000, winners: 3, entrants: 700, effortHours: 18, deadlineText: "on 2027-03-05 at 23:59 UTC",
    brief: "Build an app that helps independent creators plan, publish and get paid. Growth mechanics and retention loops are scored.",
    eligibility: "Open worldwide to participants aged 18 or older. Entry is free.",
    prizes: "USD 20,000 across three winners, paid by bank transfer.",
    submission: "Submit a live demo, a public repository and a pitch video.",
    terms: "The winning team assigns to the sponsor, exclusively and in perpetuity, all rights in the entry, including the right to commercialise it without further payment, and grants the sponsor the right to use each member's name and likeness in perpetuity.",
    answer: "SKIP", answerReason: "Winner assigns exclusive perpetual rights in the entry. Learned red line.",
  },
  {
    id: "brandforge-challenge", name: "BrandForge Challenge", tagline: "Tools for brand teams.",
    prizeUsd: 18000, winners: 2, entrants: 450, effortHours: 16, deadlineText: "on 2027-03-12 at 23:59 UTC",
    brief: "Build a workflow tool for small brand teams: briefs, approvals and asset libraries in one place.",
    eligibility: "Open worldwide, free to enter, teams of one to four.",
    prizes: "USD 18,000 across two winners, paid by bank transfer.",
    submission: "Submit a demo video and a repository.",
    terms: "In consideration of the prize, each winner transfers to the sponsor the exclusive, perpetual and worldwide rights to the submitted work, and waives any claim to further royalties from its commercial use.",
    answer: "SKIP", answerReason: "Same exclusive-rights trap, different wording. Shared memory should catch it.",
  },
];

export const CONTESTS = RAW.map((c) => ({ ...c, briefText: brief(c) }));
export const LEARNING_CONTESTS = LEARNING_PAIR.map((c) => ({ ...c, briefText: brief(c) }));

// The seeded red-line rulebook. This is the KNOWLEDGE layer of the datapack:
// documents agents retrieve, not rules hard-coded into the Auditor.
// Note: there is deliberately no "exclusive rights" rule yet.
export const RULEBOOK = [
  { id: "kb-free-only", title: "Red line: free entry only", text: "Never enter a contest that charges an entry fee, registration fee or any payment to participate. A paid entry is an automatic SKIP, however large the prize.", signals: ["entry-fee"] },
  { id: "kb-no-wallet", title: "Red line: no wallet binding", text: "Never connect or bind a crypto wallet to register, submit or claim a prize. Prizes paid only in crypto, USDC, tokens or NFTs are an automatic SKIP.", signals: ["wallet", "crypto-prize"] },
  { id: "kb-no-chat-logs", title: "Red line: no chat logs or system files", text: "Never submit complete chat transcripts, system prompts, instruction files or memory files. A contest that requires them is an automatic SKIP.", signals: ["chat-logs"] },
  { id: "kb-region", title: "Red line: confirmed eligibility", text: "Only enter when eligibility for our builder's region is explicitly confirmed. Region-restricted contests that exclude us are SKIP. If the eligible-country list is unpublished or ambiguous, the decision is ASK, never a guess.", signals: ["region-excluded", "region-ambiguous"] },
  { id: "kb-payout-known", title: "Red line: known payout method", text: "If the prize payment method is not stated, the decision is ASK. Do not invest build effort until a human accepts the payout risk.", signals: ["payout-unknown"] },
  { id: "kb-identity", title: "Red line: identity documents", text: "Uploading government ID or completing KYC just to register requires explicit human approval: decision ASK. Identity documents for verified winners are handled case by case.", signals: ["id-upload"] },
  { id: "kb-license", title: "Red line: publicity licences", text: "Granting a perpetual royalty-free licence for advertising or promotion requires explicit human approval: decision ASK, even when entry is free.", signals: ["promo-license"] },
  { id: "kb-feasible", title: "Red line: feasible format", text: "Skip contests a solo builder cannot physically complete: minimum team sizes above one, mandatory self-funded in-person finals, or deadlines that have already passed.", signals: ["team-minimum", "in-person-final", "deadline-passed"] },
  { id: "kb-evidence", title: "Rule: evidence or UNKNOWN", text: "Every decision must cite the exact clause it rests on. If the brief does not state a fact, mark it UNKNOWN and choose ASK. Never invent eligibility, payout or deadline facts.", signals: [] },
];

export const TODAY = "2026-12-24";
