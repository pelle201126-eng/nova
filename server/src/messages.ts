export type Tone = 'kind' | 'cheer' | 'sassy'
export type Kind = 'reminder' | 'many' | 'rescue' | 'milestone' | 'comeback' | 'goodbye' | 'test'
export type Lang = 'sv' | 'en'
type Texts = Record<Kind, Record<Tone, [title: string, body: string][]>>

/** {h} = vanan, {n} = antal dagar eller vanor. Texterna ska kunna reta lite, men aldrig skuldbelägga. */
const sv: Texts = {
  reminder: {
    kind: [['Dags för {h}', 'En liten stund räcker.'], ['{h}?', 'Nu kan vara ett bra tillfälle.'], ['En vänlig påminnelse', '{h} står på listan idag.']],
    cheer: [['Nu kör vi: {h}!', 'Du är en bock ifrån en bättre dag.'], ['{h} väntar på dig!', 'Du fixar det här.'], ['Redo?', '{h}. Börja innan du hinner tveka.']],
    sassy: [['{h} har frågat efter dig', 'Jag sa att du var på väg.'], ['Hej. Det är jag igen.', '{h} gör sig inte självt.'], ['Jag ser att du har mobilen framme', 'Då hinner du med: {h}.']],
  },
  many: {
    kind: [['{n} vanor kvar idag', 'Börja med {h}, så löser resten sig.'], ['Dags för dina vanor', '{h} är en bra start.']],
    cheer: [['{n} vanor, en vinnare!', 'Börja med {h} och kör vidare.'], ['Dags att bocka av!', '{h} först. Sedan är du igång.']],
    sassy: [['{n} vanor sitter och väntar', '{h} har redan tittat på klockan två gånger.'], ['Dina vanor har bildat kö', '{h} står först.']],
  },
  rescue: {
    kind: [['Din svit är {n} dagar', '{h} idag, så lever den vidare.'], ['Du hinner fortfarande', '{h} håller sviten på {n} dagar vid liv.']],
    cheer: [['Rädda sviten!', '{n} dagar i rad med {h}. Du hinner före midnatt!'], ['{n} dagar. Ge inte upp nu!', 'Bara {h} kvar.']],
    sassy: [['Din svit på {n} dagar skriver testamente', '{h} före midnatt kan rädda den.'], ['{n} dagar. Och så här skulle det sluta?', '{h}. Nu. Jag väntar.']],
  },
  milestone: {
    kind: [['{n} dagar i rad', 'Så fint jobbat med {h}.']],
    cheer: [['{n} dagar i rad!', '{h} sitter. Otroligt jobbat!']],
    sassy: [['{n} dagar i rad?', '{h}. Okej, jag är faktiskt imponerad.']],
  },
  comeback: {
    kind: [['Välkommen tillbaka när du vill', '{h} finns kvar. En dag räcker för att börja om.']],
    cheer: [['Dags för comeback!', '{h} idag, så är du igång igen.']],
    sassy: [['Dina vanor undrar vart du tog vägen', '{h} låtsas som ingenting, men det märks.']],
  },
  goodbye: {
    kind: [['Jag är tyst ett tag nu', 'Öppna NOVA när du vill, så börjar påminnelserna igen.']],
    cheer: [['Jag pausar påminnelserna', 'Öppna NOVA när du är redo, så kör vi igen!']],
    sassy: [['De här påminnelserna verkar inte hjälpa', 'Jag slutar skicka dem. Du vet var jag finns.']],
  },
  test: {
    kind: [['Notiserna fungerar', 'Så här kommer de att se ut.']],
    cheer: [['Notiserna fungerar!', 'Nu kör vi!']],
    sassy: [['Notiserna fungerar', 'Nu kommer du inte undan.']],
  },
}
const en: Texts = {
  reminder: {
    kind: [['Time for {h}', 'A few minutes is enough.'], ['{h}?', 'Now could be a good moment.'], ['A friendly reminder', '{h} is on your list today.']],
    cheer: [["Let's go: {h}!", 'You are one tick away from a better day.'], ['{h} is waiting for you!', 'You can do this.'], ['Ready?', '{h}. Start before you can hesitate.']],
    sassy: [['{h} has been asking about you', 'I said you were on your way.'], ['Hi. It is me again.', '{h} will not do itself.'], ['I can see you are holding your phone', 'So you have time for this: {h}.']],
  },
  many: {
    kind: [['{n} habits left today', 'Start with {h} and the rest will follow.'], ['Time for your habits', '{h} is a good place to start.']],
    cheer: [['{n} habits, one winner!', 'Start with {h} and keep going.'], ['Time to tick things off!', '{h} first. Then you are rolling.']],
    sassy: [['{n} habits are sitting here waiting', '{h} has checked the clock twice.'], ['Your habits have formed a queue', '{h} is first in line.']],
  },
  rescue: {
    kind: [['Your streak is {n} days', '{h} today keeps it going.'], ['There is still time', '{h} keeps your {n} day streak alive.']],
    cheer: [['Save the streak!', '{n} days in a row with {h}. You can make it before midnight!'], ['{n} days. Do not give up now!', 'Only {h} left.']],
    sassy: [['Your {n} day streak is writing its will', '{h} before midnight could save it.'], ['{n} days. And this is how it ends?', '{h}. Now. I will wait.']],
  },
  milestone: {
    kind: [['{n} days in a row', 'Lovely work with {h}.']],
    cheer: [['{n} days in a row!', '{h} is sticking. Amazing work!']],
    sassy: [['{n} days in a row?', '{h}. Okay, I am actually impressed.']],
  },
  comeback: {
    kind: [['Come back whenever you like', '{h} is still here. One day is enough to start again.']],
    cheer: [['Comeback time!', '{h} today and you are back.']],
    sassy: [['Your habits wonder where you went', '{h} is acting normal, but you can tell.']],
  },
  goodbye: {
    kind: [['I will be quiet for a while', 'Open NOVA whenever you like and the reminders start again.']],
    cheer: [['Pausing your reminders', 'Open NOVA when you are ready and we go again!']],
    sassy: [['These reminders do not seem to be working', 'I will stop sending them. You know where I am.']],
  },
  test: {
    kind: [['Notifications are working', 'This is how they will look.']],
    cheer: [['Notifications are working!', "Let's go!"]],
    sassy: [['Notifications are working', 'There is no escape now.']],
  },
}

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

/** Samma frö ger samma text, så en dag kan inte få två varianter av samma notis. */
export function write(kind: Kind, tone: Tone, lang: Lang, seed: string, vars: { h?: string; n?: number } = {}) {
  const list = (lang === 'en' ? en : sv)[kind][tone]
  const fill = (s: string) => s.replace(/\{(h|n)\}/g, (_, k: 'h' | 'n') => String(vars[k] ?? ''))
  const [title, body] = list[hash(seed) % list.length]
  return { title: fill(title), body: fill(body) }
}
