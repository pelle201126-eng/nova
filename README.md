# NOVA

Ett personligt produktivitetscenter där uppgifter, projekt, mål, kalender, vanor, anteckningar och fokus hänger ihop.

**[Öppna live-demon](https://pelle201126-eng.github.io/nova/)**. Välj "Utforska med exempeldata" för att se appen fylld.

![Översikten i NOVA](docs/oversikt.png)

## Funktioner

- **Översikt** med åtta widgets som kan flyttas, döljas och återställas.
- **Inkorg** för snabba uppgifter, idéer och anteckningar som sorteras senare.
- **Uppgifter** med deluppgifter, prioritet, datum, filter, sortering, snabbredigering och tavla med dra och släpp.
- **Projekt** med framsteg som räknas ut från uppgifterna, statistik, tavla och arkiv.
- **Mål** som mäts med ett värde, delmål eller kopplade projekt och jämförs med tidsplanen.
- **Kalender** per månad, vecka och dag, med händelser, uppgifter och deadlines.
- **Vanor** med dagliga, veckovisa och egna scheman, sviter, historik och genomförande i procent.
- **Fokus** med anpassningsbar Pomodoro-klocka. Passet sparas även om sidan byts eller laddas om.
- **Anteckningar** med automatisk sparning, kategorier, favoriter och kopplingar till projekt och mål.
- **Analys** för 7, 30 och 90 dagar eller all tid, räknad på din egen data.
- **Sök och kommandon** med `Ctrl K` (`Cmd K` på Mac). Tryck `?` för alla kortkommandon.
- **Notiser** i appen för deadlines, milstolpar och vanor, med historik.
- **Inställningar** för tema, accentfärg, språk (svenska och engelska), tidszon, datumformat, export och import.

| | |
|---|---|
| ![Tavla](docs/tavla.png) | ![Kalender](docs/kalender.png) |
| ![Analys](docs/analys.png) | ![Vanor](docs/vanor.png) |

## Så sparas dina data

Allt ligger i webbläsarens IndexedDB på din enhet. Inget skickas till någon server, och det finns inget konto. Det betyder också att data inte synkas mellan enheter och försvinner om du rensar webbläsarens data. Ladda ned en kopia under Inställningar ibland.

## Kom igång lokalt

Du behöver [Node.js](https://nodejs.org) 22 eller senare.

```bash
git clone https://github.com/pelle201126-eng/nova.git
cd nova
npm install
npm run dev
```

Öppna adressen som visas i terminalen, oftast http://localhost:5173.

| Kommando | Gör |
|---|---|
| `npm run dev` | Startar utvecklingsservern |
| `npm test` | Kör enhetstesterna |
| `npm run build` | Typkontrollerar och bygger till `dist` |
| `npm run preview` | Visar det färdiga bygget lokalt |

Webbläsartestet i `e2e/nova_e2e.py` går igenom alla huvudflöden på dator och mobil.

## Teknik

React, TypeScript, Vite, Tailwind CSS, React Router, Zustand, Dexie (IndexedDB), Recharts och Lucide. Hur delarna hänger ihop står i [docs/arkitektur.md](docs/arkitektur.md).

## Publicering

Varje push till `main` kör testerna, bygger appen och publicerar den på GitHub Pages med `.github/workflows/deploy.yml`.
