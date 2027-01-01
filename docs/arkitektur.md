# Arkitektur

```
src/
  lib/         Ren logik utan React: datum, framsteg, vanor, statistik, notiser, säkerhetskopia, språk
  storage/     Gränssnitt mot lagringen och IndexedDB-versionen av det
  store/       Appens tillstånd: data, gränssnitt och fokusklocka
  components/  Delade komponenter och dialoger
  pages/       En fil per sida
  tests/       Enhetstester
```

## Dataflöde

1. `loadAll()` läser allt från lagringen till minnet när appen startar.
2. Sidorna läser från `useData`. Framsteg, sviter och statistik räknas ut när de visas och lagras aldrig, så de kan inte bli inaktuella.
3. `put`, `patch` och `remove` uppdaterar minnet direkt och skriver sedan till lagringen.
4. Andra öppna flikar får besked via `BroadcastChannel` och läser om.

## Datamodell

Alla typer finns i `src/lib/types.ts`. Kopplingarna är id:n:

- En uppgift pekar på ett projekt och ett mål.
- Ett projekt pekar på ett eller flera mål.
- En händelse och ett fokuspass kan peka på en uppgift.
- En anteckning kan peka på ett projekt och ett mål.

När en post raderas kopplas det som pekade på den loss. Ångra återställer både posten och kopplingarna.

Datum sparas som kalenderdagar (`2027-01-01`) och räknas i UTC, så sommartid kan inte flytta en dag. Vilken dag en tidsstämpel hör till avgörs av vald tidszon.

## Lägga till molnsynk

Appen pratar bara med `StorageAdapter` i `src/storage/adapter.ts`.

1. Skriv en klass för tjänsten, till exempel `SupabaseAdapter`, med samma metoder.
2. Byt ut raden i `src/storage/index.ts`.
3. Anropa `onExternalChange` när servern meddelar en ändring.

Inloggning och hantering av samtidiga ändringar från flera enheter behöver byggas till.

## Lägga till ett språk

Svenska texter i koden är nycklar. Kopiera `src/lib/en.ts`, översätt värdena och lägg till språket i `src/lib/i18n.ts` och i typen `Settings`. `i18n.test.ts` kontrollerar att den engelska ordlistan är komplett.

## Routing

Adresserna använder `#`, till exempel `/nova/#/projects`. Då fungerar omladdning och direktlänkar på GitHub Pages utan serverregler.
