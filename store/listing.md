# Google Play listing: Sudoku

Paste the text blocks as they are (Play shows plain text, so there's no Markdown inside them).

## App name (30 max)

```
Sudoku
```

## Short description (80 max, this one is 80)

```
Clean, offline Sudoku with six levels, daily puzzles and hints that explain why.
```

## Full description (4000 max)

```
A calm, good-looking Sudoku that respects your time. No account, no banners, no pop-up ads: just puzzles. The only ads are optional videos you choose to watch, for an extra hint or to keep playing after a third mistake.

SIX LEVELS
From Easy to Extreme. Every puzzle has exactly one solution and can be solved with logic, no guessing.

HINTS THAT TEACH
Stuck? A hint doesn't just fill in a number. It points to the cell, names the technique (naked single, hidden single and more) and explains why that number fits. Show the cell or place the number: your choice.

DAILY CHALLENGE
A new puzzle every day, the same for everyone. Fill the calendar and solve every day of the month to earn its trophy.

PLAY YOUR WAY
• Notes, with automatic note cleanup
• Long-press a number to lock it, then tap cells to fill them fast
• Undo, erase and restart
• Highlights for the row, column, box and matching numbers
• Optional mistake limit, timer and automatic checking
• Vibration and sounds, both optional

STATISTICS
Win rate, best and average times, best score, win streaks and your last 10 games, for every level.

MADE TO FEEL AT HOME
• Light and dark themes
• English, Italiano, Français, Deutsch, Español and 日本語
• Works fully offline
• Your game is saved automatically, even if you close the app mid-puzzle

YOUR DATA STAYS YOURS
Your games, stats and settings are stored on your device, and the app sends none of them anywhere. Export your progress to a file whenever you want a backup or to move to a new phone. The optional videos come from Google AdMob, non-personalised, with your consent where the law requires it.

Free. If you enjoy it, you can support development on Ko-fi.
```

## Italiano (it-IT)

Play Console → Main store listing → Manage translations → add Italian (it-IT). Graphics: `it/`.

Short description (80 max):

```
Sudoku pulito e offline: sei livelli, un puzzle al giorno e aiuti che spiegano.
```

Full description (4000 max):

```
Un Sudoku calmo e curato, che rispetta il tuo tempo. Niente account, niente banner, niente pubblicità a comparsa: solo puzzle. Le uniche pubblicità sono video facoltativi che scegli tu di guardare, per un aiuto in più o per continuare dopo il terzo errore.

SEI LIVELLI
Da Facile a Estremo. Ogni puzzle ha una sola soluzione e si risolve con la logica, senza tirare a indovinare.

AIUTI CHE INSEGNANO
Bloccato? Un aiuto non si limita a inserire un numero. Ti indica la cella, dà un nome alla tecnica (singolo nudo, singolo nascosto e altre) e spiega perché quel numero ci sta. Puoi vedere la cella o inserire il numero: scegli tu.

SFIDA DEL GIORNO
Un nuovo puzzle ogni giorno, uguale per tutti. Riempi il calendario e risolvi ogni giorno di un mese per vincere il suo trofeo.

GIOCA A MODO TUO
• Note, con pulizia automatica
• Tieni premuto un numero per bloccarlo, poi tocca le celle per riempirle in fretta
• Annulla, cancella e ricomincia
• Evidenzia riga, colonna, riquadro e numeri uguali
• Limite di errori, timer e controllo automatico, tutti facoltativi
• Vibrazione e suoni, anche questi facoltativi

STATISTICHE
Percentuale di vittorie, tempo migliore e medio, punteggio migliore, serie di vittorie e le tue ultime 10 partite, per ogni livello.

FATTO PER FARTI SENTIRE A CASA
• Tema chiaro e scuro
• Italiano, English, Français, Deutsch, Español e 日本語
• Funziona completamente offline
• La partita si salva da sola, anche se chiudi l'app a metà puzzle

I TUOI DATI RESTANO TUOI
Partite, statistiche e impostazioni sono salvate sul tuo dispositivo, e l'app non le invia da nessuna parte. Esporta i tuoi progressi in un file quando vuoi, per farne un backup o passare a un nuovo telefono. I video facoltativi arrivano da Google AdMob, non personalizzati, con il tuo consenso dove la legge lo richiede.

Gratis. Se ti piace, puoi sostenerne lo sviluppo su Ko-fi.
```

## Graphics (in this folder)

| Play Console field | File | Size |
|---|---|---|
| App icon | `icon-512.png` | 512 × 512 |
| Feature graphic | `feature-graphic.png` | 1024 × 500 |
| Phone screenshots | `phone/01…06.png` | 1080 × 1920 (9:16) |
| 7-inch tablet screenshots | `tablet7/01…06.png` | 1152 × 2048 (9:16) |
| 10-inch tablet screenshots | `tablet10/01…06.png` | 1620 × 2880 (9:16) |

Italian (it-IT) versions of the feature graphic and every screenshot are in `it/`, with the same file names and sizes (the app UI and the captions are in Italian). Use them for the Italian translated listing; the icon has no text, so `icon-512.png` works for both.

Foldable screenshots are optional, so none are included.

To make them again: `store/src/capture.sh` takes the raw app screens on the emulator (sample game, stats and daily history from `store/src/seed.js`), and `node store/src/make.mjs` builds everything above from them.

## Other fields

- Category: Games → Puzzle. Tags: Sudoku, Logic, Number.
- Privacy policy: https://egenesio.com/sudoku/privacy/
- Website: https://egenesio.com
