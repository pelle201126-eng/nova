import { addDays, startOfWeek, today, weekday } from './dates'
import { newEvent, newGoal, newHabit, newInbox, newNote, newProject, newTask, uid } from './factory'
import { emptyData, type Data } from './types'

/** Exempeldata runt dagens datum. Läggs bara in om användaren själv väljer det. */
export function sampleData(): Data {
  const d = emptyData(), now = today()
  const at = (n: number) => addDays(now, n)
  const ts = (n: number, h = 15) => Date.parse(`${at(n)}T${String(h).padStart(2, '0')}:00:00`)
  const check = (title: string, done = false) => ({ id: uid(), title, done })

  const run = newGoal({ title: 'Springa halvmaraton', description: 'Bygga upp distansen lugnt och springa loppet i maj.', category: 'Träning', horizon: 'long', start: at(-60), end: at(130), target: 21, current: 12, unit: 'km', milestones: [check('Springa 5 km utan paus', true), check('Springa 10 km', true), check('Springa 15 km'), check('Springa 21 km')] })
  const shop = newGoal({ title: 'Lansera min webbutik', description: 'Från idé till första beställningen.', category: 'Företagande', horizon: 'long', start: at(-45), end: at(60), measure: 'projects' })
  const buffer = newGoal({ title: 'Spara en buffert', description: 'Tre månaders utgifter på ett separat konto.', category: 'Ekonomi', horizon: 'short', start: at(-90), end: at(90), target: 30000, current: 18500, unit: 'kr' })
  d.goals = [run, shop, buffer]

  const site = newProject({ name: 'Webbutiken', description: 'Design, bygge och lansering av butiken.', priority: 'high', start: at(-40), due: at(24), goalIds: [shop.id], notes: 'Betalningar och frakt måste vara testade före lansering.' })
  const brand = newProject({ name: 'Varumärke', description: 'Namn, logotyp och produktbilder.', start: at(-44), due: at(6), goalIds: [shop.id] })
  const home = newProject({ name: 'Renovera hallen', description: 'Måla om, ny belysning och förvaring.', status: 'planned', priority: 'low', start: at(14), due: at(50) })
  d.projects = [site, brand, home]

  const done = (title: string, ago: number, x = {}) => newTask({ title, status: 'done', completedAt: ts(-ago), createdAt: ts(-ago - 5), due: at(-ago), ...x })
  const w = { projectId: site.id, category: 'Arbete' }, b = { projectId: brand.id, category: 'Arbete' }
  d.tasks = [
    newTask({ title: 'Skriv texter till startsidan', status: 'progress', priority: 'high', due: now, estimate: 90, goalId: shop.id, subtasks: [check('Rubrik och ingress', true), check('Om oss'), check('Vanliga frågor')], ...w }),
    newTask({ title: 'Testa kassan i mobilen', priority: 'urgent', due: at(1), estimate: 45, ...w }),
    newTask({ title: 'Jämför fraktalternativ', due: at(3), estimate: 30, ...w }),
    newTask({ title: 'Koppla på besöksstatistik', priority: 'low', due: at(9), ...w }),
    newTask({ title: 'Fotografera produkterna', priority: 'high', due: at(4), estimate: 180, ...b }),
    newTask({ title: 'Boka tandläkartid', due: now, category: 'Privat', estimate: 10 }),
    newTask({ title: 'Handla till middagen', due: now, category: 'Privat', priority: 'low' }),
    newTask({ title: 'Betala elräkningen', due: at(-1), category: 'Ekonomi', priority: 'high' }),
    newTask({ title: 'Köp färg till hallen', due: at(15), projectId: home.id, category: 'Hem' }),
    done('Välj e-handelsplattform', 31, w), done('Registrera domän', 26, w), done('Skissa startsidan', 19, { priority: 'high', ...w }), done('Bygg produktsidan', 8, { priority: 'high', ...w }), done('Lägg in de första produkterna', 2, w),
    done('Bestäm namn', 38, b), done('Välj färger och typsnitt', 22, b), done('Beställ logotyp', 12, b), done('Godkänn logotypen', 4, b),
    done('Deklarera moms', 16, { category: 'Ekonomi', priority: 'urgent' }), done('Ring försäkringsbolaget', 6, { category: 'Privat' }), done('Planera veckan', 5, { category: 'Privat' }), done('Skicka fakturan', 3, { category: 'Ekonomi', priority: 'high' }), done('Städa skrivbordet', 1, { category: 'Hem', priority: 'low' }), done('Svara på mejl', 1, { category: 'Arbete' }), done('Uppdatera budgeten', 0, { category: 'Ekonomi' }),
  ]

  const log = (days: number, hit: (i: number) => boolean) => Array.from({ length: days }, (_, i) => i).filter(hit).map((i) => at(-i)).sort()
  d.habits = [
    newHabit({ name: 'Läsa 20 minuter', createdAt: ts(-70), log: log(70, (i) => i > 0 && i !== 9 && i % 11 !== 5) }),
    newHabit({ name: 'Springa', schedule: { type: 'weekly', times: 3 }, createdAt: ts(-70), log: log(70, (i) => [0, 2, 5].includes(weekday(at(-i))) && i !== 23) }),
    newHabit({ name: 'Ingen skärm efter 22', schedule: { type: 'custom', days: [0, 1, 2, 3, 6] }, createdAt: ts(-45), log: log(45, (i) => i > 0 && [0, 1, 2, 3, 6].includes(weekday(at(-i))) && i % 7 !== 4) }),
  ]

  const mon = startOfWeek(now)
  d.events = [
    newEvent({ title: 'Morgonplanering', date: now, from: '08:30', to: '09:00', color: 'gray' }),
    newEvent({ title: 'Avstämning om butiken', date: now, from: '13:00', to: '14:00' }),
    newEvent({ title: 'Löppass', date: at(1), from: '17:30', to: '18:30', color: 'green' }),
    newEvent({ title: 'Lunch med Sara', date: at(2), from: '12:00', to: '13:00', color: 'amber' }),
    newEvent({ title: 'Produktfotografering', date: at(4), from: '10:00', to: '14:00', taskId: d.tasks[4].id }),
    newEvent({ title: 'Veckogenomgång', date: addDays(mon, 11), from: '15:00', to: '15:45', color: 'gray' }),
    newEvent({ title: 'Familjemiddag', date: addDays(mon, 13), allDay: true, color: 'rose' }),
  ]
  d.notes = [
    newNote({ title: 'Idéer till lanseringen', body: 'Släpp butiken på en tisdag.\n\nErbjud fri frakt första veckan.\nBe fem vänner testa hela köpet innan.', category: 'Arbete', favorite: true, projectId: site.id, goalId: shop.id, updatedAt: ts(-1) }),
    newNote({ title: 'Träningsupplägg', body: 'Måndag: lugnt 6 km\nOnsdag: intervaller\nLördag: långpass, öka med 1 km i veckan', category: 'Träning', goalId: run.id, updatedAt: ts(-4) }),
    newNote({ title: 'Böcker att läsa', body: 'Atomic Habits\nDeep Work\nThe Mom Test', category: 'Privat', updatedAt: ts(-9) }),
  ]
  d.inbox = [
    newInbox({ text: 'Kolla priser på packmaterial' }),
    newInbox({ kind: 'idea', text: 'Presentkort i butiken till jul' }),
    newInbox({ kind: 'note', text: 'Hallen: taket är 2,45 m högt\nMät bredden innan jag köper hylla' }),
  ]
  const mins = [25, 50, 0, 75, 25, 0, 50, 100, 25, 50, 0, 25, 75, 50]
  d.sessions = Array.from({ length: 42 }, (_, i) => ({ i, m: mins[(i * 5) % mins.length] })).filter((x) => x.m).map(({ i, m }) => ({ id: uid(), createdAt: ts(-i, 11), date: at(-i), minutes: m, taskId: i < 9 ? d.tasks[0].id : null }))
  return d
}
