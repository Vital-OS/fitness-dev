# Wiederverwendbare Frontend-Bausteine

## Übungssuche

Für eine eigene Trefferliste genügt das kontrollierte Eingabefeld. Beispiel aus einem View unter `src/views/Learn/` mit dem Suchtext `q` und seinem Setter aus dem übergeordneten View.

```jsx
import ExerciseSearchInput from '../../components/ExerciseSearchInput.jsx'

<ExerciseSearchInput value={q} onValueChange={setQ} className="w-full" />
```

- [ExerciseSearchInput](ExerciseSearchInput.jsx) benötigt nur React 19. Der Callback erhält den aktuellen String, beim Leeren auch `''`. Optional sind `ref`, `onKeyDown`, `placeholder` und `className`. Suchtyp, Suchtaste, AutoFill- und Autokorrekturhinweise sind zentral definiert.
- [Learn](../views/Learn/ExerciseLibrary.jsx) übergibt den Text an den Eltern-View. [Session](ExerciseSearchOverlay.jsx) steuert Fokus und Tastatur und blendet wegen der eigenen Löschtaste das native WebKit-Kreuz aus.
- Für die vollständige Fitness-Auswahl wie in [ExerciseList](../views/Session/ExerciseList.jsx) direkt `import ExerciseSearchOverlay from '../../components/ExerciseSearchOverlay.jsx'` und `<ExerciseSearchOverlay date={date} onSelect={handleSelect} onClose={close} />` verwenden. Das Overlay benötigt die Fitness-Datenbank, Gerätespeicher, Analytics und das Browser-DOM.
