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
- **Pushnotiser** som påminner om vanor och räddar sviter även när NOVA är stängd. Ton, tider och antal väljs under Inställningar.
- **Går att installera** på hemskärmen i mobilen och på datorn.
- **Inställningar** för tema, accentfärg, språk (svenska och engelska), tidszon, datumformat, export och import.

| | |
|---|---|
| ![Tavla](docs/tavla.png) | ![Kalender](docs/kalender.png) |
| ![Analys](docs/analys.png) | ![Vanor](docs/vanor.png) |

## Så sparas dina data

Allt ligger i webbläsarens IndexedDB på din enhet, och det finns inget konto. Inget skickas iväg så länge pushnotiser är avstängda, vilket de är från början.

Slår du på dem sparar notisservern vanornas namn, schema, tider och genomförda dagar i en databas inom EU. Uppgifter, mål och anteckningar skickas aldrig. Stänger du av notiserna raderas allt på servern, och enheter som inte har hörts av på 60 dagar tas bort.

Att allt ligger lokalt betyder också att data inte synkas mellan enheter och försvinner om du rensar webbläsarens data. Ladda ned en kopia under Inställningar ibland.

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

## Notisservern

Servern ligger i `server/` och körs på Cloudflare Workers med en D1-databas. Var femte minut väljer den högst en notis per enhet (`server/src/decide.ts`), krypterar den och skickar den genom webbläsarens egen pushtjänst. Texterna finns i `server/src/messages.ts`.

Uppdatera den på något av två sätt:

- Kör `npx wrangler deploy` inloggad på Cloudflare.
- Kör `npm run build:server` och klistra in `server/worker.js` i Cloudflares editor.

En egen kopia behöver en egen databas i `wrangler.jsonc`, en egen adress i `src/lib/push.ts` och din sajt i `SITE` i `server/src/index.ts`.

På iPhone krävs iOS 16.4 och att NOVA är tillagd på hemskärmen.

## Publicering

Varje push till `main` kör testerna, bygger appen och publicerar den på GitHub Pages med `.github/workflows/deploy.yml`.
