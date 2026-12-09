// Demo-Modus (?demo): dieselben Screens mit Fixture-Plan, ohne Konto und ohne
// Firestore-Zugriff. Dient als Artboard für Review/Walkthrough (design/README.md).
import { localDay } from './schedule.js';

const pad = (n) => String(n).padStart(2, '0');
const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const demoUser = { uid: 'demo', displayName: 'Testklient', email: 'demo@vitalos.at' };

const ex = (id, name, sets, reps, weight, note) => ({
  id,
  name,
  target_sets: sets,
  templateSets: Array.from({ length: sets }, () => ({ reps, weight })),
  ...(note ? { note } : {}),
});

export const demoPlan = {
  id: 'demo-plan',
  name: '12 Wochen Kraftaufbau',
  description:
    'Wir starten kontrolliert und steigern jede Woche leicht. Führe jede Übung sauber aus — das Gewicht kommt später. Bei Schmerzen: abbrechen und mir schreiben.',
  coachUid: 'coach-demo',
  status: 'published',
  headVersion: 3,
  startDate: daysAgo(-17),
  published: {
    version: 3,
    at: daysAgo(-1),
    routines: [
      {
        // Mo/Mi/Fr — an fast jedem Wochentag ist im Demo-Modus eine Einheit offen
        id: 't1', label: 'Tag 1 — Ganzkörper', order: 1, weekdays: [0, 2, 4],
        exercises: [
          ex('e1', 'Kniebeuge (Goblet)', 3, 10, 16, 'Rumpf fest, Gewicht an den Fersen.'),
          ex('e2', 'Bankdrücken (Hantel)', 3, 10, 14),
          ex('e3', 'Rudern (Kabel)', 3, 12, 20, 'Schulterblätter ziehen — nicht die Arme.'),
          ex('e4', 'Plank', 3, '45 Sek.', null, 'Ruhig atmen, Hüfte nicht durchhängen.'),
        ],
      },
      {
        id: 't2', label: 'Tag 2 — Beine & Core', order: 2, weekdays: [1, 3],
        exercises: [
          ex('e5', 'Beinpresse', 3, 12, 40),
          ex('e6', 'Ausfallschritt', 3, 10, null, 'Pro Bein — langsam nach unten.'),
          ex('e7', 'Beinbeuger (liegend)', 3, 12, 20),
          ex('e8', 'Seitstütz', 3, '30 Sek.', null),
        ],
      },
      {
        id: 't3', label: 'Tag 3 — Zug & Schultern', order: 3, weekdays: [5],
        exercises: [
          ex('e9', 'Klimmzug (assisted)', 3, 8, null, 'Band oder Maschine — sauber nach oben.'),
          ex('e10', 'Schulterdrücken (Hantel)', 3, 10, 8),
          ex('e11', 'Lat-Zug', 3, 12, 25),
          ex('e12', 'Face Pulls', 3, 15, 12, 'Ellenbogen hoch — Schultern öffnen.'),
        ],
      },
    ],
  },
};

export const demoCompletions = [
  { routineId: 't1', date: daysAgo(-14), doneExerciseIds: ['e1', 'e2', 'e3', 'e4'], completedAt: `${daysAgo(-14)}T18:04:00.000Z` },
  { routineId: 't2', date: daysAgo(-13), doneExerciseIds: ['e5', 'e6', 'e7', 'e8'], completedAt: `${daysAgo(-13)}T17:41:00.000Z` },
  { routineId: 't3', date: daysAgo(-11), doneExerciseIds: ['e9', 'e10', 'e11', 'e12'], completedAt: `${daysAgo(-11)}T19:12:00.000Z` },
  { routineId: 't1', date: daysAgo(-10), doneExerciseIds: ['e1', 'e2', 'e3', 'e4'], completedAt: `${daysAgo(-10)}T18:15:00.000Z` },
];

export const demoToday = localDay();
