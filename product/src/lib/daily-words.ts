/*
 * Daily words on the dashboard: one of every kind per person per day, new
 * at midnight in the couple's time zone, and always different for the two
 * partners (see wordsForDay).
 *
 * Scripture depends on the reader's faith (profiles.faith), which is used for
 * nothing else:
 *  - christian: the World English Bible (public domain),
 *  - muslim: The Meaning of the Glorious Koran, M. Pickthall, 1930 (public domain),
 *  - none: no scripture and no faith messages.
 * The literary lines are from public-domain classics; unattributed lines were
 * written for this app.
 */

export type Faith = "christian" | "muslim" | "none";

export type WordKind = "Scripture" | "Love" | "Romance" | "Faith" | "Motivation";

export type DailyWord = { kind: WordKind; text: string; source?: string };

type Line = { text: string; source?: string };

export const WORD_KINDS: WordKind[] = ["Scripture", "Romance", "Love", "Faith", "Motivation"];

/** Shown under the scripture card, naming the translation. */
export const SCRIPTURE_NOTICE: Record<Exclude<Faith, "none">, string> = {
  christian: "Bible verses from the World English Bible (public domain).",
  muslim:
    "Quran verses from The Meaning of the Glorious Koran, Marmaduke Pickthall (1930, public domain).",
};

const BIBLE: Line[] = [
  {
    text: "It is because of Yahweh's loving kindnesses that we are not consumed, because his compassion doesn't fail. They are new every morning. Great is your faithfulness.",
    source: "Lamentations 3:22–23",
  },
  {
    text: "This is the day that Yahweh has made. We will rejoice and be glad in it!",
    source: "Psalm 118:24",
  },
  { text: "Weeping may stay for the night, but joy comes in the morning.", source: "Psalm 30:5" },
  {
    text: "Cause me to hear your loving kindness in the morning, for I trust in you.",
    source: "Psalm 143:8",
  },
  {
    text: "Yahweh, in the morning you will hear my voice. In the morning I will lay my requests before you, and will watch expectantly.",
    source: "Psalm 5:3",
  },
  {
    text: "Love is patient and is kind. Love doesn't envy. Love doesn't brag, is not proud.",
    source: "1 Corinthians 13:4",
  },
  {
    text: "Love bears all things, believes all things, hopes all things, and endures all things. Love never fails.",
    source: "1 Corinthians 13:7–8",
  },
  {
    text: "But now faith, hope, and love remain—these three. The greatest of these is love.",
    source: "1 Corinthians 13:13",
  },
  { text: "Let all that you do be done in love.", source: "1 Corinthians 16:14" },
  {
    text: "Two are better than one, because they have a good reward for their labor.",
    source: "Ecclesiastes 4:9",
  },
  {
    text: "If a man prevails against one who is alone, two shall withstand him; and a threefold cord is not quickly broken.",
    source: "Ecclesiastes 4:12",
  },
  {
    text: "For everything there is a season, and a time for every purpose under heaven.",
    source: "Ecclesiastes 3:1",
  },
  {
    text: "Many waters can't quench love, neither can floods drown it.",
    source: "Song of Solomon 8:7",
  },
  {
    text: "Set me as a seal on your heart, as a seal on your arm; for love is strong as death.",
    source: "Song of Solomon 8:6",
  },
  { text: "My beloved is mine, and I am his.", source: "Song of Solomon 2:16" },
  {
    text: "I found him whom my soul loves. I held him, and would not let him go.",
    source: "Song of Solomon 3:4",
  },
  {
    text: "You are all beautiful, my love. There is no spot in you.",
    source: "Song of Solomon 4:7",
  },
  {
    text: "Where you go, I will go; and where you stay, I will stay. Your people are my people, and your God is my God.",
    source: "Ruth 1:16",
  },
  {
    text: "Whoever finds a wife finds a good thing, and obtains favor of Yahweh.",
    source: "Proverbs 18:22",
  },
  {
    text: "Who can find a worthy woman? For her price is far above rubies. The heart of her husband trusts in her.",
    source: "Proverbs 31:10–11",
  },
  {
    text: "Trust in Yahweh with all your heart, and don't lean on your own understanding. In all your ways acknowledge him, and he will make your paths straight.",
    source: "Proverbs 3:5–6",
  },
  { text: "Commit your deeds to Yahweh, and your plans shall succeed.", source: "Proverbs 16:3" },
  { text: "What therefore God has joined together, let no man separate.", source: "Mark 10:9" },
  { text: "There is no fear in love; but perfect love casts out fear.", source: "1 John 4:18" },
  { text: "We love him, because he first loved us.", source: "1 John 4:19" },
  {
    text: "And above all things be earnest in your love among yourselves, for love covers a multitude of sins.",
    source: "1 Peter 4:8",
  },
  {
    text: "Above all these things, walk in love, which is the bond of perfection.",
    source: "Colossians 3:14",
  },
  {
    text: "With all lowliness and humility, with patience, bear with one another in love.",
    source: "Ephesians 4:2",
  },
  {
    text: "And be kind to one another, tender hearted, forgiving each other, just as God also in Christ forgave you.",
    source: "Ephesians 4:32",
  },
  {
    text: "In love of the brothers be tenderly affectionate to one another; in honor preferring one another.",
    source: "Romans 12:10",
  },
  {
    text: "We know that all things work together for good for those who love God, for those who are called according to his purpose.",
    source: "Romans 8:28",
  },
  {
    text: "Now may the God of hope fill you with all joy and peace in believing, that you may abound in hope, in the power of the Holy Spirit.",
    source: "Romans 15:13",
  },
  {
    text: "For I know the thoughts that I think toward you, says Yahweh, thoughts of peace, and not of evil, to give you hope and a future.",
    source: "Jeremiah 29:11",
  },
  {
    text: "Don't you be afraid, for I am with you. Don't be dismayed, for I am your God. I will strengthen you. Yes, I will help you.",
    source: "Isaiah 41:10",
  },
  {
    text: "But those who wait for Yahweh will renew their strength. They will mount up with wings like eagles. They will run, and not be weary. They will walk, and not faint.",
    source: "Isaiah 40:31",
  },
  { text: "I can do all things through Christ, who strengthens me.", source: "Philippians 4:13" },
  {
    text: "In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God.",
    source: "Philippians 4:6",
  },
  {
    text: "Yahweh bless you, and keep you. Yahweh make his face to shine on you, and be gracious to you. Yahweh lift up his face toward you, and give you peace.",
    source: "Numbers 6:24–26",
  },
  {
    text: "Yahweh, your God, is among you, a mighty one who will save. He will rejoice over you with joy. He will calm you in his love. He will rejoice over you with singing.",
    source: "Zephaniah 3:17",
  },
  { text: "God is our refuge and strength, a very present help in trouble.", source: "Psalm 46:1" },
  {
    text: "Also delight yourself in Yahweh, and he will give you the desires of your heart.",
    source: "Psalm 37:4",
  },
  {
    text: "Now faith is assurance of things hoped for, proof of things not seen.",
    source: "Hebrews 11:1",
  },
  {
    text: "Let's not be weary in doing good, for we will reap in due season if we don't give up.",
    source: "Galatians 6:9",
  },
  {
    text: "For God didn't give us a spirit of fear, but of power, love, and self-control.",
    source: "2 Timothy 1:7",
  },
  {
    text: "Be strong and courageous. Don't be afraid. Don't be dismayed, for Yahweh your God is with you wherever you go.",
    source: "Joshua 1:9",
  },
  {
    text: "Yahweh God said, “It is not good for the man to be alone. I will make him a helper comparable to him.”",
    source: "Genesis 2:18",
  },
];

const QURAN: Line[] = [
  {
    text: "And of His signs is this: He created for you helpmeets from yourselves that ye might find rest in them, and He ordained between you love and mercy. Lo! herein indeed are portents for folk who reflect.",
    source: "Ar-Rum 30:21",
  },
  { text: "They are raiment for you and ye are raiment for them.", source: "Al-Baqarah 2:187" },
  {
    text: "He it is Who did create you from a single soul, and therefrom did make his mate that he might take rest in her.",
    source: "Al-A'raf 7:189",
  },
  {
    text: "Our Lord! Vouchsafe us comfort of our wives and of our offspring, and make us patterns for (all) those who ward off (evil).",
    source: "Al-Furqan 25:74",
  },
  {
    text: "But lo! with hardship goeth ease, Lo! with hardship goeth ease.",
    source: "Ash-Sharh 94:5–6",
  },
  { text: "Allah tasketh not a soul beyond its scope.", source: "Al-Baqarah 2:286" },
  {
    text: "Verily in the remembrance of Allah do hearts find rest!",
    source: "Ar-Ra'd 13:28",
  },
  {
    text: "And whosoever putteth his trust in Allah, He will suffice him.",
    source: "At-Talaq 65:3",
  },
  {
    text: "Therefore remember Me, I will remember you. Give thanks to Me, and reject not Me.",
    source: "Al-Baqarah 2:152",
  },
  { text: "If ye give thanks, I will give you more.", source: "Ibrahim 14:7" },
  {
    text: "And when My servants question thee concerning Me, then surely I am nigh. I answer the prayer of the suppliant when he crieth unto Me.",
    source: "Al-Baqarah 2:186",
  },
  {
    text: "Our Lord! Give unto us in the world that which is good and in the Hereafter that which is good, and guard us from the doom of Fire.",
    source: "Al-Baqarah 2:201",
  },
  {
    text: "Despair not of the mercy of Allah, Who forgiveth all sins.",
    source: "Az-Zumar 39:53",
  },
  {
    text: "O ye who believe! Seek help in steadfastness and prayer. Lo! Allah is with the steadfast.",
    source: "Al-Baqarah 2:153",
  },
  {
    text: "Repel the evil deed with one which is better, then lo! he, between whom and thee there was enmity (will become) as though he was a bosom friend.",
    source: "Fussilat 41:34",
  },
  { text: "And consort with them in kindness.", source: "An-Nisa 4:19" },
  {
    text: "Thy Lord hath not forsaken thee nor doth He hate thee, And verily the latter portion will be better for thee than the former.",
    source: "Ad-Duha 93:3–4",
  },
  { text: "My Lord! Increase me in knowledge.", source: "Ta-Ha 20:114" },
  {
    text: "And when thou art resolved, then put thy trust in Allah. Lo! Allah loveth those who put their trust (in Him).",
    source: "Al 'Imran 3:159",
  },
  {
    text: "O mankind! Lo! We have created you male and female, and have made you nations and tribes that ye may know one another.",
    source: "Al-Hujurat 49:13",
  },
  {
    text: "Whosoever doeth right, whether male or female, and is a believer, him verily We shall quicken with good life.",
    source: "An-Nahl 16:97",
  },
  {
    text: "And lower unto them the wing of submission through mercy, and say: My Lord! Have mercy on them both as they did care for me when I was little.",
    source: "Al-Isra 17:24",
  },
  { text: "Which is it, of the favours of your Lord, that ye deny?", source: "Ar-Rahman 55:13" },
  {
    text: "And the believers, men and women, are protecting friends one of another.",
    source: "At-Tawbah 9:71",
  },
  {
    text: "But it may happen that ye hate a thing which is good for you, and it may happen that ye love a thing which is bad for you. Allah knoweth, ye know not.",
    source: "Al-Baqarah 2:216",
  },
  { text: "Show us the straight path.", source: "Al-Fatihah 1:6" },
  { text: "We are nearer to him than his jugular vein.", source: "Qaf 50:16" },
  { text: "He is with you wheresoever ye may be.", source: "Al-Hadid 57:4" },
  {
    text: "My Lord! I am needy of whatever good Thou sendest down for me.",
    source: "Al-Qasas 28:24",
  },
  {
    text: "Those who control their wrath and are forgiving toward mankind; Allah loveth the good.",
    source: "Al 'Imran 3:134",
  },
];

/** Faith messages for Muslim readers (written for this app). */
const MUSLIM_FAITH: Line[] = [
  { text: "Make a short dua for each other by name today. It is a quiet way to say I love you." },
  { text: "Begin today's work with Bismillah, and end it with Alhamdulillah." },
  { text: "Pray one salah together today, side by side, when you can." },
  { text: "Bring today's worries to Allah before you bring them to each other." },
  { text: "Count your blessings out loud tonight. Start with each other." },
  { text: "Sabr is not waiting quietly. It is trusting while you keep going, together." },
  { text: "Allah's timing is never late. Hold on to hope, together." },
  { text: "Read one ayah together today and talk about what it means for you two." },
  { text: "Thank Allah for the gift of each other before you ask Him for anything else." },
  { text: "Let your home be a place of mercy, gentleness and remembrance." },
  { text: "Give a small sadaqah today, together, even if it is only a smile." },
  { text: "When the road is uncertain, tie your camel and trust in Allah." },
  { text: "Forgive quickly today. Mercy shown at home is mercy that grows." },
  { text: "Make istighfar part of your morning. Hearts feel lighter after it." },
  { text: "Every good thing in your life is from Allah. Say Alhamdulillah for it today." },
  { text: "Make a dua for your future together and leave it with Allah." },
  { text: "Speak gently today. Good words are a charity." },
  { text: "Remember Allah in the small moments: in the kitchen, in traffic, in the waiting." },
  { text: "Ask Allah to put barakah in your time together today." },
  { text: "Be grateful for what you have, and you will find you have more." },
];

/* Non-scripture messages, shared by every reader (Faith only for Christians). */
const SHARED = {
  Love: [
    {
      text: "Grow old along with me! The best is yet to be.",
      source: "Robert Browning, Rabbi Ben Ezra",
    },
    {
      text: "What greater thing is there for two human souls than to feel that they are joined for life.",
      source: "George Eliot, Adam Bede",
    },
    {
      text: "Today, choose each other again. Small kindnesses count most.",
    },
    {
      text: "Say “thank you” for something ordinary today. Love lives in the small things.",
    },
    {
      text: "Home isn't a place. It's the person who saves you the last piece.",
    },
    {
      text: "Listen a little longer than usual today. Being heard is a kind of being held.",
    },
    {
      text: "Good love is two good forgivers. Be quick to say sorry, quicker to say I love you.",
    },
    {
      text: "Hold hands somewhere you normally wouldn't today.",
    },
    {
      text: "Love is a verb before it is a feeling. Do one loving thing before lunch.",
    },
    {
      text: "Ask each other tonight: what was the best part of your day?",
    },
    {
      text: "Leave a little note somewhere they'll find it today.",
    },
    {
      text: "The way you speak to each other on hard days is the real love story.",
    },
    {
      text: "Notice one thing they do for you today, and say it out loud.",
    },
    {
      text: "Love grows where it is watered. Water it today with patience.",
    },
    {
      text: "Make their coffee or tea the way they like it, without being asked.",
    },
    {
      text: "Put your phones down at dinner tonight and just talk.",
    },
    {
      text: "The safest place in the world is a kind word at the end of a long day.",
    },
    {
      text: "Choose curiosity over criticism today. Ask before you assume.",
    },
    {
      text: "Send a message in the middle of the day that simply says: thinking of you.",
    },
    {
      text: "Forgive quickly. Let nothing sleep between you tonight.",
    },
    {
      text: "Celebrate what they are good at, especially if it isn't what you are good at.",
    },
    {
      text: "Love is patient in traffic, in queues, and in the kitchen when dinner is late.",
    },
    {
      text: "Ask how you can make their day lighter, then do it.",
    },
    {
      text: "Laugh at the same silly thing twice. Shared jokes are love's secret language.",
    },
    {
      text: "Speak well of them when they are not in the room.",
    },
    {
      text: "Hug for a little longer than usual today. Twenty seconds is the magic number.",
    },
    {
      text: "Be the first to say good morning and the last to say good night.",
    },
    {
      text: "Protect your time together the way you protect anything precious.",
    },
    {
      text: "Tell them about a moment this week when you felt proud of them.",
    },
    {
      text: "Love remembers the little things: the favourite song, the shoe size, the bad day last Tuesday.",
    },
    {
      text: "Two hearts, one team. Face today's problem together, not each other.",
    },
    {
      text: "Your love is a home you build every day, one kind brick at a time.",
    },
  ],
  Romance: [
    {
      text: "Love is not love which alters when it alteration finds.",
      source: "William Shakespeare, Sonnet 116",
    },
    {
      text: "My bounty is as boundless as the sea, my love as deep; the more I give to thee, the more I have, for both are infinite.",
      source: "William Shakespeare, Romeo and Juliet",
    },
    {
      text: "Shall I compare thee to a summer's day? Thou art more lovely and more temperate.",
      source: "William Shakespeare, Sonnet 18",
    },
    {
      text: "How do I love thee? Let me count the ways.",
      source: "Elizabeth Barrett Browning, Sonnet 43",
    },
    {
      text: "I love thee with the breath, smiles, tears, of all my life.",
      source: "Elizabeth Barrett Browning, Sonnet 43",
    },
    {
      text: "Whatever our souls are made of, his and mine are the same.",
      source: "Emily Brontë, Wuthering Heights",
    },
    {
      text: "You pierce my soul. I am half agony, half hope.",
      source: "Jane Austen, Persuasion",
    },
    {
      text: "You must allow me to tell you how ardently I admire and love you.",
      source: "Jane Austen, Pride and Prejudice",
    },
    {
      text: "Of all the mornings in the world, I'm glad this one starts with you.",
    },
    {
      text: "Every love story is beautiful, but ours is my favourite page.",
    },
    {
      text: "Write it down: one thing you loved about them this week. Then tell them.",
    },
    {
      text: "Plan a tiny date: tea on the balcony, a walk at sunset, your song in the kitchen.",
    },
    {
      text: "Look at them across the room today, just because you can.",
    },
    {
      text: "The best days are the ones that become stories. Make one today.",
    },
    {
      text: "Slow dance in the kitchen tonight. No music needed.",
    },
    {
      text: "Remember your first date? Tell them one detail they've forgotten.",
    },
    {
      text: "You are still the first person I want to tell good news to.",
    },
    {
      text: "I'd choose you in every crowd, in every city, in every lifetime.",
    },
    {
      text: "Kiss them goodbye today like you mean it, even if it's only for a few hours.",
    },
    {
      text: "Recreate a photo from your early days together and laugh at how young you were.",
    },
    {
      text: "Tonight, light a candle, play your song, and forget the dishes for an hour.",
    },
    {
      text: "Write three words that describe them on a sticky note and leave it on the mirror.",
    },
    {
      text: "Falling in love was easy. Staying in love is the beautiful work of every day.",
    },
    {
      text: "Wear something they love seeing you in, just because.",
    },
    {
      text: "Plan a surprise, however small. Romance lives in the unexpected.",
    },
    {
      text: "Tell them the moment you knew. They'll never tire of hearing it.",
    },
    {
      text: "Take the long way home together tonight.",
    },
    {
      text: "Make a playlist of songs that remind you of each other and play it on the next drive.",
    },
    {
      text: "Look at them like you did on your first date. They're still that person, and more.",
    },
    {
      text: "Cook something together tonight, even if it's only jollof and laughter.",
    },
    {
      text: "Hold their face in your hands and tell them they're beautiful. Mean every word.",
    },
    {
      text: "Some love stories are poetry. Ours is a whole book, and we're still writing it.",
    },
  ],
  Faith: [
    {
      text: "Pray for each other by name today. It is the quietest way to say I love you.",
    },
    {
      text: "What God has started in you two, He is faithful to finish.",
    },
    {
      text: "Bring today's worries to God before you bring them to each other, then carry the rest together.",
    },
    {
      text: "Grace for today is enough for today. Tomorrow will have its own.",
    },
    {
      text: "Give thanks for one answered prayer you almost forgot.",
    },
    {
      text: "Let your home be a place where faith is spoken, kindness is practised and laughter is loud.",
    },
    {
      text: "Start the day with a short prayer together, even just a sentence each.",
    },
    {
      text: "God's timing is not late. Wait with hope, together.",
    },
    {
      text: "God is not finished with you, and He is not finished with your story together.",
    },
    {
      text: "Pray about the small things today. Nothing that matters to you is too small for Him.",
    },
    {
      text: "Faith is trusting the next step when you can't yet see the staircase.",
    },
    {
      text: "Count your blessings out loud together tonight. Start with each other.",
    },
    {
      text: "When the road is uncertain, hold His hand and each other's.",
    },
    {
      text: "Peace is not the absence of storms but the presence of God in the boat.",
    },
    {
      text: "Read one verse together today and talk about what it means for you two.",
    },
    {
      text: "Thank God for the gift of each other before you ask Him for anything else.",
    },
    {
      text: "Your love is a ministry. Let your love point people to His love.",
    },
    {
      text: "When you can't trace His hand, trust His heart.",
    },
    {
      text: "Worship in the kitchen, pray in the car, praise in the waiting.",
    },
    {
      text: "Every good thing in your life came from His hands. Say thank you today.",
    },
    {
      text: "Let today's decisions be made on your knees first.",
    },
    {
      text: "The God who brought you together will keep you together.",
    },
    {
      text: "Pray a blessing over each other before you leave the house today.",
    },
    {
      text: "Hope in God is never wasted. Hold on, together.",
    },
    {
      text: "Seek first His kingdom today, and watch everything else fall into place.",
    },
    {
      text: "Fast from complaints today: replace each one with gratitude.",
    },
    {
      text: "God hears the prayers you whisper and the ones you can't put into words.",
    },
    {
      text: "Build your home on the Rock, and the storms will not move you.",
    },
    {
      text: "His mercy met you this morning, fresh and full. Share it with each other.",
    },
    {
      text: "Where two agree in prayer, heaven pays attention. Agree on something today.",
    },
  ],
  Motivation: [
    {
      text: "Small steps, taken together, cover long roads.",
    },
    {
      text: "Be brave enough to start, patient enough to keep going.",
    },
    {
      text: "Your future is being built by what you do today, not tomorrow.",
    },
    {
      text: "Cheer each other on loudly today. Everyone works harder when someone believes in them.",
    },
    {
      text: "Done with love is better than perfect.",
    },
    {
      text: "Celebrate a small win today. It's practice for the big ones.",
    },
    {
      text: "Rest is not quitting. Breathe, then go again.",
    },
    {
      text: "Dream big together, then write the first small step on today's list.",
    },
    {
      text: "Be each other's safe place and each other's biggest push.",
    },
    {
      text: "Progress, not perfection. Look how far you've come together.",
    },
    {
      text: "Today is a fresh page. Write something you'll be glad to read later.",
    },
    {
      text: "The goal isn't to be perfect together. It's to keep growing together.",
    },
    {
      text: "Do one hard thing first today. Everything after will feel lighter.",
    },
    {
      text: "Your dreams are valid. Pick one and take a single step towards it before noon.",
    },
    {
      text: "Discipline is choosing what you want most over what you want now.",
    },
    {
      text: "Save something today, even a little. Your future selves will thank you.",
    },
    {
      text: "Be kind to yourself today. You're doing better than you think.",
    },
    {
      text: "Nothing great was built in a day, but every great thing was built daily.",
    },
    {
      text: "Plan your week together on Sunday night. Teams that plan, win.",
    },
    {
      text: "Your mindset is your morning's first decision. Choose hope.",
    },
    {
      text: "Learn one new thing today and teach it to each other tonight.",
    },
    {
      text: "Comparison steals joy. Run your own race, side by side.",
    },
    {
      text: "Hard seasons build strong roots. Keep going.",
    },
    {
      text: "Finish what you started yesterday. Momentum is a gift you give yourself.",
    },
    {
      text: "Drink water, move your body, say a kind word. Simple wins add up.",
    },
    {
      text: "You two are stronger than whatever today brings.",
    },
    {
      text: "Write down three things you want this year. Read them to each other.",
    },
    {
      text: "Courage doesn't mean no fear. It means moving forward hand in hand anyway.",
    },
    {
      text: "Turn 'someday' into a date on the calendar.",
    },
    {
      text: "Rest well tonight. Tomorrow needs the best of you both.",
    },
  ],
} satisfies Record<"Love" | "Romance" | "Faith" | "Motivation", Line[]>;

/** Days since 1 Jan 2026 for a yyyy-mm-dd date (calendar days, no time zone drift). */
function dayNumber(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86_400_000);
}

/** Small seeded PRNG (mulberry32), so every list has its own fixed order. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], seed: number): T[] {
  const out = [...items];
  const random = seeded(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const LISTS = {
  bible: shuffled(BIBLE, 4241),
  quran: shuffled(QURAN, 7703),
  christianFaith: shuffled(SHARED.Faith, 1187),
  muslimFaith: shuffled(MUSLIM_FAITH, 9151),
  Love: shuffled(SHARED.Love, 3307),
  Romance: shuffled(SHARED.Romance, 5521),
  Motivation: shuffled(SHARED.Motivation, 6091),
};

function listFor(kind: WordKind, faith: Faith): Line[] {
  switch (kind) {
    case "Scripture":
      return faith === "christian" ? LISTS.bible : faith === "muslim" ? LISTS.quran : [];
    case "Faith":
      return faith === "christian"
        ? LISTS.christianFaith
        : faith === "muslim"
          ? LISTS.muslimFaith
          : [];
    default:
      return LISTS[kind];
  }
}

/**
 * The words for a diary date (yyyy-mm-dd), reader (0 for the couple's first
 * member, 1 for the second) and faith. Each reader walks each list one step
 * a day, so nothing repeats until the whole list has been shown; the second
 * reader starts half-way round, so partners with the same faith never see
 * the same word on the same day. Kinds without a list (scripture and faith
 * for "none") are left out.
 */
export function wordsForDay(
  date: string,
  viewer: 0 | 1,
  faith: Faith,
): Partial<Record<WordKind, DailyWord>> {
  const day = dayNumber(date);
  const out: Partial<Record<WordKind, DailyWord>> = {};
  for (const kind of WORD_KINDS) {
    const list = listFor(kind, faith);
    const n = list.length;
    if (!n) continue;
    const offset = viewer === 1 ? Math.floor(n / 2) : 0;
    out[kind] = { kind, ...list[(((day + offset) % n) + n) % n] };
  }
  return out;
}
