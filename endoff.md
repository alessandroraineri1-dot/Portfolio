# Passaggio di consegne: dove siamo rimasti

Questo file è per chiunque riprenda il lavoro sul portfolio di Alessandro Raineri (un'altra AI, uno sviluppatore, o Alessandro stesso). Leggilo tutto prima di toccare il codice.

Ultimo aggiornamento: 22 dicembre 2026.

---

## 1. Il progetto in breve

Sito portfolio bilingue (inglese di default su `/`, italiano su `/it/`) di **Alessandro Raineri, UX e Digital Experience Designer** in EssilorLuxottica, Milano. Serve prima di tutto per le candidature a ruoli senior UX e product design; poi deve essere consultabile da futuri clienti.

In 30 secondi un visitatore deve capire:

1. chi è e cosa fa: UX e digital experience design con un taglio strategico;
2. come lavora: il design thinking è il suo metodo e il perimetro in cui si muove;
3. cosa lo distingue: una visione ibrida tra spazio fisico e prodotto digitale (dalla laurea in Interior Design ai sistemi digitali);
4. che sa controllare l'interazione: il sito stesso ne è la prova.

Tono: professionale, strategico, curioso. Elegante, con il lato giocoso affidato al movimento e ai dettagli, non alle battute nel testo. Niente case study lunghi: i progetti si spiegano in modo leggero, l'approfondimento avviene a voce.

**Il brief completo** è un Claude Doc privato di Alessandro (non accessibile dall'esterno). Se ti serve, chiedi ad Alessandro di esportarlo in PDF o Markdown. Questo file ne riassume le regole che contano per continuare.

---

## 2. Stato

| Fase | Contenuto | Stato |
| --- | --- | --- |
| 1 | Design token, layout, header, footer, toggle EN/IT e chiaro/scuro, file di contenuto | Fatta e approvata |
| 2 | Tutte le pagine con contenuti reali e segnaposto, SEO, immagini di condivisione | Fatta |
| 3 | Interazioni (vedi sezione 6) | **Fatta.** In attesa della revisione finale di Alessandro |
| 4 | Verifica nel browser, accessibilità e performance | **Fatta il 22/12/2026** (misure nel registro). Da ripetere dopo ogni modifica importante. Mancano una prova con screen reader e su telefoni veri |
| Dopo | Deploy su Vercel e dominio personalizzato | Da fare, il dominio per ultimo |

Il lavoro procede a fasi: alla fine di ogni fase ci si ferma, si mandano ad Alessandro gli screenshot (desktop e mobile, entrambi i temi, entrambe le lingue) e l'elenco dei segnaposto, e si aspetta la sua revisione.

---

## 3. Come avviare il progetto

Serve Node 22.

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # controlla i file di contenuto, poi genera il sito in dist/
npm run preview      # serve dist/
npm run check        # controllo dei tipi (deve dare 0 errori)
npm run check:contrast   # contrasto WCAG di tutti i colori, in entrambi i temi
npm run placeholders     # elenca tutti i testi ancora da scrivere
```

Il `README.md` spiega come modificare testi, immagini, token e come fare il deploy.

---

## 4. Regole da non rompere

### Contenuti
- **Usa solo i fatti confermati** (sezione 5). Non inventare metriche, citazioni, nomi di clienti, date o responsabilità.
- Un fatto che manca resta un **segnaposto**: una stringa che inizia con `TODO:` nei file di contenuto. Il sito la mostra con un'etichetta tratteggiata "Placeholder" **solo in bozza** (`npm run dev`, oppure un build con `PUBLIC_DRAFTS=1`); nel sito pubblicato il blocco semplicemente non c'è (`showDrafts` in `site.ts`). Non sostituirla con testo inventato.
- Tutti i testi stanno in `src/content/en.json` e `src/content/it.json`, **con le stesse identiche chiavi**. Il build fallisce se non coincidono. Nessun testo scritto direttamente nei componenti.
- Una parola tra `*asterischi*` viene composta nel corsivo serif (es. `"Strategic design for *digital* experience."`).
- Italiano: traduzione naturale, non letterale. Termini tecnici come UX Research, A/B testing, design system restano in inglese.

### Numeri e risultati
- Si mostrano **solo i numeri confermati** nella sezione 5. Vanno in `pages.<progetto>.outcome.figures` e appaiono con il componente `Figures`.
- Tutto ciò che non è confermato resta **protetto**: barre di oscuramento più la frase "Results protected. Numbers are shared in conversation." (componente `Protected`, chiave `outcome.metrics`). Le barre non devono mai rivelare un valore, e non si mostrano mai numeri di esempio o finti.

### Design
- Colori, tipografia, spaziature e tempi di animazione stanno **solo** in `src/styles/tokens.css`. I componenti usano solo quei nomi.
- Concetto: **ibrido**. Lo spazio fisico e l'interfaccia digitale condividono un solo sistema visivo. Segni fisici: carta calda, linee architettoniche, quote, margini ampi. Segni digitali: didascalie monospace, griglia precisa, frammenti di UI.
- Colori: Paper, Ink, Signal blue (tutta l'interazione: link, focus, stati attivi, linee disegnate), Clay (solo lo strato "fisico": quote e annotazioni). Clay ha due valori: `--clay` per le linee e `--clay-text`, più scuro, per il testo, perché il clay originale non raggiunge il contrasto AA su carta chiara.
- Font: **Fraunces** (display, variabile, scelto da Alessandro), **Geist** (testo), **Geist Mono** (didascalie e numeri di sezione, maiuscolo e spaziato). Self-hosted in `public/fonts/`.
- Raggi piccoli (2-6 px), griglia a 12 colonne, sezioni numerate "( 01 ) Work", alternanza di sezioni chiare e scure, un solo momento a tutta larghezza in signal blue (il teaser Experiments in home).
- I riferimenti (spector, foliobase, persona27 su framer.website) danno **idee**, mai layout o componenti da copiare.

### Accessibilità e performance
- WCAG 2.2 AA: contrasto del testo almeno 4.5:1 in entrambi i temi, landmark semantici, skip link, focus visibile in signal blue, tutto usabile da tastiera, alt text su ogni immagine, target touch di almeno 44 px, rispetto completo di `prefers-reduced-motion`.
- Nessuna informazione solo al passaggio del mouse: il touch deve avere un equivalente.
- Animare solo `transform` e `opacity`. Obiettivo 60 fps, nessun layout shift.
- Obiettivi su mobile per la home: Lighthouse 95+ in tutte e quattro le categorie, LCP sotto 2.5 s, CLS sotto 0.05.
- Riportare ad Alessandro **solo numeri misurati davvero**.

### Lingua e tema
- Ogni pagina esiste a due URL (`/work/` e `/it/work/`). Il toggle porta alla stessa pagina nell'altra lingua e mantiene la posizione di scroll.
- Il tema segue il sistema finché il visitatore non usa il toggle; la scelta viene ricordata. Uno script nell'head imposta il tema prima del primo paint.
- Ogni lettura e scrittura di `localStorage` / `sessionStorage` sta dentro `try/catch`; il sito deve funzionare anche senza.

---

## 5. Fatti confermati da Alessandro

**Identità.** Alessandro Raineri, UX and Digital Experience Designer, Strategic Design and Innovation. Milano. Email `alessandroraineri1@gmail.com`. LinkedIn `linkedin.com/in/alessandro-raineri-67a692195`. Il telefono esiste ma resta fuori dal sito (flag in `site.ts`, spento).

**Esperienza.** Digital Experience Designer in EssilorLuxottica, Milano, da ottobre 2022; **5+ anni in EssilorLuxottica e 8+ anni totali nelle discipline del design** (confermato da Alessandro il 21/12/2026, allineato a CV e sito). Brand: Ray-Ban, Oakley, Costa Del Mar, Salmoiraghi & Viganò. Lavora con Product Manager, UI Designer, Digital Analytics, sviluppatori, Creative e Art Director, HR.

**Formazione.** Master in Strategic Design, POLI.design, Politecnico di Milano (2021-2022). Laurea in Interior Design, Politecnico di Milano (2016-2019). Certificati: Generative AI: The Future of UX UI Design, SkillUp (2026); Contentsquare Certified Expert (2023); Project Management Foundations, Google/Coursera (2022); Business Design Seminar, Antwerp Management School e POLI.design (2022).

**Lingue.** Italiano madrelingua, inglese professionale, spagnolo base.

**Strumenti.** Figma, FigJam, UX Pilot, Miro, Jira, ClickUp, Lovable, Figma Make, Supabase, Photoshop, Illustrator, InDesign. Contentsquare solo per leggere e interpretare i report.

**Booking app** (case study principale, nessun NDA).
- App enterprise interna per prenotare gli spazi aziendali, progettata dalla discovery alla delivery.
- Rilasciata a livello globale su Apple App Store e Google Play, in **30+ sedi ed edifici in 12 paesi**.
- **50.000+ utenti al giorno** (confermato il 21/12/2026).
- Ha progettato ogni funzione: scelta del posto, postazioni preferite con prenotazione automatica del primo giorno libero, inviti agli ospiti, wallet pass.
- Ha seguito gli sviluppatori dall'handoff al rilascio: revisione dell'implementazione, design QA, ticket di enhancement, sessioni UAT.
- Ha costruito, con vibe coding assistito dall'AI e back-end Supabase, una piattaforma di ticketing per raccogliere i feedback post-beta e tracciare gli enhancement. È stata usata davvero.

**Landing page Salmoiraghi & Viganò** (nessun NDA). Redesign della homepage e landing page. Risultati: **+23% conversion rate** e **+100% vendite wearable** (confermati il 21/12/2026). Gli screen sono ancora da fornire.

**Experiments.** Discute le ipotesi di test con il business e prepara ogni semestre una lista di test candidati che imposta la pipeline. Segue **20+ A/B test l'anno** per Oakley e Oakley SI, nell'ambito della Conversion Rate Optimization. I risultati di questi test non sono disponibili: restano **protetti**.

**Progetto personale.** Segnaposto: lorem ipsum e slot grigi finché Alessandro non scrive il contenuto.

**Costa Del Mar.** Ha progettato l'esperienza digitale del programma loyalty, traducendo bisogni di clienti e business in un'esperienza coerente. Online da più di 18 mesi (18 a novembre 2026) in Nord e Sud America, tuttora attivo. Mancano: come funziona il programma, team, screen, eventuali risultati e la conferma che si possa mostrare (l'assenza di NDA è confermata solo per booking app e S&V).

**Non ancora sul sito.** La riga sulla disponibilità è ancora aperta. Il ritratto è un segnaposto finché non c'è una foto professionale.

Attenzione: in giro possono circolare versioni diverse di questi numeri (per esempio "20+ paesi" o "15+ A/B test"). **Valgono quelli scritti qui.**

---

## 6. Prossimo passo: fase 3, le interazioni

Le interazioni sono la prova del mestiere, quindi vanno costruite come **un unico linguaggio di movimento**, non come una somma di effetti. Ognuna deve rendere la navigazione più chiara o più piacevole, e nessuna deve impedire la lettura.

**Reference ufficiale: React Bits** (decisione Alessandro 21/12/2026). Transizioni, animazioni e componenti si prendono da reactbits.dev e si portano fedelmente in Astro + TypeScript vanilla/molle (varianti JS+CSS), **senza aggiungere React**: FlipCard + Lanyard per il badge, Decrypted Text, Spotlight Card e Dot Grid sono già integrati così (parametri nei commenti di `src/scripts/pass.ts` e `src/scripts/reactbits.ts`).

**Linguaggio di movimento** (già nei token, `src/styles/tokens.css`):
- una curva principale `cubic-bezier(0.22, 1, 0.36, 1)` (`--ease`) e una molla per gli elementi fisici (`--spring-stiffness`, `--spring-damping`, `--spring-mass`): peso e un leggero overshoot, mai rimbalzi da cartone animato;
- durate: micro-feedback 150-200 ms, transizioni 400-600 ms, spostamenti grandi fino a 1 s;
- precisione digitale: gli elementi si agganciano alla griglia quando si fermano;
- nessuno splash screen; un'eventuale animazione d'ingresso parte una volta per sessione e si può saltare.

**Ordine di costruzione:**

1. **Pass a due facce che ruota** (il momento firma, in home). **Fatto in fase 3A (21/12/2026)**: componente `src/components/Pass.astro`, fisica in `src/scripts/pass.ts`, fondamenta motion in `src/scripts/motion.ts`. In attesa di revisione di Alessandro.
2. **Transizione di pagina con elemento condiviso — fatta nel batch UI/UX 4**: view transitions cross-documento (`@view-transition` in `base.css`), cover e nome del progetto (`view-transition-name: cover-<id>` / `name-<id>`) si espandono dalla riga alla testata del caso e viceversa; fallback dissolvenza, navigazione normale senza supporto.
3. Cursore contestuale (solo desktop): **fatto nel batch UI/UX 1 (21/12/2026)** — punto signal che segue il mouse su tutto il sito, cresce con etichetta Flip/Giralo sul pass, View/Vedi sui progetti, Copy/Copia sulla copia email; cursore nativo sopra testo e input; niente con `prefers-reduced-motion` o touch. Componente `src/components/Cursor.astro`, logica `src/scripts/cursor.ts`, etichette in `common.cursor` (en/it). La didascalia statica "( Turn it over )" resta visibile solo su touch (`hover: none`), dove non c'è hover; su desktop è solo per screen reader.
4. **Rail indice — fatto nel batch UI/UX 4** (`src/scripts/interactions.ts`): numeri 01-04 home e fasi nei case si riempiono di signal blue con linea di progresso (`--fill`) durante lo scroll, `aria-current="location"`, clic con scroll fluido (istantaneo con reduced motion).
5. **Toggle tema con linea di sezione, fatto il 22/12/2026** (sostituisce l'imbianchino, tolto perché troppo cartoon e perché aggiungeva circa 200 KB a ogni pagina): una linea di sezione A-A in clay attraversa la tavola in 950 ms e la taglia nel nuovo tema, verso destra per lo scuro e verso sinistra per il chiaro. Un clic durante il passaggio lo conclude e riparte. Senza View Transitions o con reduced motion il cambio è istantaneo. File: `src/components/SectionCut.astro`, `src/scripts/theme.ts`, token `--dur-cut` e `--ease-cut`.
6. **Toggle lingua senza salti — fatto nel batch UI/UX 4**: dissolvenza in uscita/entrata, posizione di scroll mantenuta; istantaneo con reduced motion o clic modificato.
7. **Hover con linee di quota — fatto nel batch UI/UX 4**: linee clay si disegnano attorno alla miniatura in hover/focus desktop, insieme all'espansione della riga (batch 2). Su touch anteprima sempre visibile, riga-link con feedback al tocco.
8. **Pulsanti magnetici — fatti nel batch UI/UX 4**: CV (header/footer/retro pass) e copia email si avvicinano al cursore di massimo 12px (`--magnetic-max`), solo hover fine, niente con reduced motion.
9. **Titolo hero allo scroll — fatto nel batch UI/UX 4** (desktop): deriva di 1.5rem e peso Fraunces 340->540 sui primi ~0.85 viewport; niente con reduced motion.
10. **Decrypted Text (React Bits) — fatto 21/12/2026**: etichette mono, numeri di tavola, coordinate di Milano e titoli di sezione si decodificano all'ingresso in viewport e in hover (speed 50ms, reveal sequenziale, pool caratteri del componente); screen reader legge il testo reale via aria-label, glifi animati aria-hidden, celle 1ch niente layout shift, reduced motion statico. Componente `DecryptedText.astro`, logica `src/scripts/reactbits.ts`.
11. **Spotlight Card (React Bits) — fatto 21/12/2026**: righe Work in home e pagina Work con luce morbida che segue il puntatore, bordo che cattura la luce e prossimità sulle righe vicine; convive con espansione e linee di quota, coordinate dirette su pointermove (niente lag), touch/reduced motion fallback statico (luce centrata in focus), contrasto AA invariato (luce dietro il contenuto).
12. **Mood batch 2 pagine — fatto 21/12/2026**: landing casi editoriale tech (fascia blur a tutta larghezza della sezione header su feedback Alessandro 21/12/2026: cover centrata che attraversa la banda, smerigliata sopra la linea e nitida sotto, si mette a fuoco allo scroll; marchi +/× distribuiti, micro-dati a sinistra e destra, titolo/intro sopra la fascia, scheda dettagli numerata, fasi con blur reveal ScrollReveal), metodo home a 5 strati esplosi isometrici con leader mono (sostituisce il placeholder), cover Work con selezione/callout in hover/focus, PageHead BlurText in ingresso e marchi/reveal coerenti su About/Experiments/Gallery. Niente parallasse; reduced motion cover nitida e metodo esploso statico. Logica reveal/focus in `src/scripts/interactions.ts`, token `--cover-blur`/`--reveal-blur`/`--dur-reveal`.
13. **Dot Grid (React Bits) — fatto 21/12/2026**: in Experiments il campo punti visualizza le varianti A/B (metà signal, metà clay, linea centrale tratteggiata) al posto delle barre statiche; in hero forma tenue intorno al badge al posto del campo punti CSS. Canvas senza WebGL, proximity 150, speedTrigger 100, shockRadius 250 con shockwave al clic, resistance 750, ritorno elastico 1.5s; pausa fuori schermo/tab nascosta, reduced motion frame statico, cursore diretto.

**Specifica del pass rotante:**
- **Facce (aggiornate il 23/12/2026).** Fronte: nome e cognome, foto, coordinate di Milano, piccolo codice a barre, frase sul design. Retro: solo email (copia) e LinkedIn. Lo stesso contenuto esiste anche come testo normale nella pagina.
- **FlipCard React Bits senza cornice/teca (richiesta Alessandro 21/12/2026).** Il badge usa il componente FlipCard di React Bits fornito da Alessandro, portato fedelmente in Astro + molle vanilla in `pass.ts` (niente React): asse Y, prospettiva 1100px, raggio 22px, clic/tap senza movimento gira la carta (niente più doppio clic), drag orizzontale la ruota a mano (180° per larghezza carta) con rilascio a molla 170/20 sulla faccia più vicina portando la velocità del flick, tilt in hover max 12° (molla 240/24 massa 0.6), glare che segue il cursore a opacità 0.22, scala hover 1.03 e press 0.985, ombra morbida che si restringe e schiarisce di taglio (spread/shade da |cos angolo|, opacità base 0.45), slop 4px fine / 8px touch, `touch-action: pan-y`, Invio/Spazio girano, `aria-pressed` porta la faccia, facce inert/aria-hidden corrette, focus visibile. I link del retro (copia email, CV EN/IT, LinkedIn) restano cliccabili da retro fermo senza girare la carta; il clic altrove gira.
- **Cordino Lanyard, niente autorotazione (richiesta Alessandro 21/12/2026).** Niente scatola wireframe e niente cornice/teca 3D: il badge è appeso centrato sulla Dot Grid hero a un cordino woven (comportamento Lanyard di React Bits portato in Astro/vanilla, niente React/WebGL): due nastri SVG con tacche clay ancorati sopra l'area hero si incurvano verso la clip sul bordo superiore in ogni frame, con sag quando è lento e tensione quando è trascinato lontano; la clip è figlia della carta e resta attaccata in drag, throw, dondolio, tilt e flip (gap cordino-clip <3px misurato). **Niente autorotazione**: a riposo solo un dondolio idle appena percettibile, fermo in hover/focus per la lettura; invito con piccola oscillazione dopo ~6 s di inattività.
- **Materiale.** Glare che segue il cursore, ombra dinamica del componente, spessore visibile solo mentre gira, badge invertito rispetto al tema, coordinate di Milano sul fronte.
- **Input.** Drag: trasporta il badge col cordino che segue (limiti entro viewport, niente overflow); rilascio: throw con velocità in una molla pendolo sotto-smorzata, dondolio e assestamento a casa sulla faccia leggibile. Clic o tap senza movimento: mezzo giro FlipCard. Invio o Spazio: lo stesso. Frecce sinistra/destra: spinta sul cordino e giro in quella direzione. I link sul retro sono attivi solo quando il badge è fermo a casa su quella faccia.
- **Touch.** `touch-action: pan-y`, così lo scroll verticale passa; il drag orizzontale/diagonale trasporta dopo slop 8px, cordino incluso.
- **Invito.** Dondolio idle discreto e oscillazione dopo inattività. La didascalia mono "( Turn it over )" / "( Giralo )" (`pages.home.hero.turnItOver`) è visibile solo su touch; su desktop l'hover del cursore contestuale dice Flip/Giralo (Drag/Trascina in drag) e la didascalia resta solo per screen reader.
- **Movimento ridotto.** Badge appeso fermo, niente dondolio/tilt/trasporto; cambio faccia con breve dissolvenza, cordino statico disegnato.
- **Posizione.** Nella hero, centrato nell’area destra su desktop; sotto il titolo su mobile, in prima schermata (bottom misurato 702/844 a 390px). Il wrapper è l’ingombro del badge più la calata del cordino.
- **Tecnica.** Trasformazioni CSS 3D (`preserve-3d`, `backface-visibility`) guidate da un piccolo integratore in `requestAnimationFrame`. Nessuna libreria 3D. Il loop si mette in pausa quando la carta è fuori schermo.

**Dettagli giocosi, al massimo tre:** le barre dei risultati protetti che reagiscono come un otturatore (già fatte), una piccola reazione al passaggio sul wordmark, e una pagina 404 che usa il linguaggio di movimento. Se il badge di disponibilità viene attivato, il suo punto pulsa.

**Fallback e regole:** con `prefers-reduced-motion` niente parallasse né trasformazioni, solo brevi dissolvenze, e niente cursore personalizzato. Ogni interazione funziona da tastiera.

---

## 6bis. Pipeline migliorie UI/UX (Mobile / Desktop / Comuni)

Divisa per superficie su richiesta di Alessandro (21/12/2026), così ogni batch si segue e si revisiona separatamente. Spuntare man mano; i punti aperti sono i prossimi interventi, in ordine consigliato.

### Mobile
- [x] Pass ridotto e centrato (token `--pass-width-mobile`): titolo, pass e invito stanno nella prima schermata a 390x844, intro subito sotto, niente overflow orizzontale.
- [x] Ritmo hero più stretto (padding e row-gap ridotti), laccio più corto.
- [x] Didascalia "( Giralo )" mantenuta visibile su touch: è l'equivalente dell'hover.
- [x] Pass bianco/nero ad alto contrasto anche su mobile, titolo+pass+invito nella prima schermata (batch 2).
- [x] Badge trascinabile su touch senza bloccare lo scroll verticale (pan-y, soglia, drag su movimento orizzontale/diagonale), dondola e torna a posto (batch 3).
- [x] Cordino che segue il badge anche su touch (batch 3b) — **superato: cordino eliminato, badge in scatola 3D (vedi Comuni)**.
- [x] Animazione metodo (pianta -> grafico -> flusso -> prodotto) leggibile in colonna singola (batch 2).
- [x] Revisione menu mobile e gerarchia CV/Menu in header (batch 4): CV solido a tutta larghezza nel menu, toggle lingua/tema sotto, aria-expanded, focus gestito, ingresso morbido.
- [x] Righe progetto mobile (batch 4): anteprima sempre visibile, riga intera tappabile, "Vedi il caso" target 44px, feedback al tocco, niente dipendenza da hover.
- [x] Verifica 360/390/430px (batch 4): hero prima schermata, niente overflow, menu e righe progetto ok, EN/IT.

### Desktop
- [x] Hero con meno aria: padding verticale ridotto, pass più grande (token `--pass-width-desktop`) a bilanciare il titolo.
- [x] Cursore contestuale su tutto il sito con etichette Flip/View/Copy (Drag pronto, da agganciare a un target trascinabile quando esisterà).
- [x] Didascalia statica sotto il pass rimossa visivamente (resta per screen reader).
- [x] Cursore a inversione (mix-blend-mode: difference): lettere sotto il disco leggibili in entrambi i temi; etichetta Download/Scarica sui CV header, footer e retro pass (batch 2).
- [x] Righe progetto home espandibili in hover/focus con transizione graduale, sorelle attenuate; touch invariato (batch 2, copre in parte il punto 7).
- [x] Hero: più respiro sotto header, titolo in basso a sinistra all'altezza del pass, pass in alto protagonista, più 3D (spessore, ombra, riflesso, inclinazione reattiva a riposo) e nero su bianco / bianco su nero (batch 2).
- [x] Badge drag-and-drop: segue il cursore con pendolo, al rilascio torna a casa dondolando con molla; cursore Drag/Trascina durante il trascinamento, Flip/Giralo in hover; flip con doppio clic/tap, Invio/Spazio, frecce (batch 3, gesti documentati in sezione 6).
- [x] Badge invertito rispetto al tema: nero con testo crema in light, crema con testo nero in dark, entrambe le facce (batch 3).
- [x] Cordino/laccio che segue il badge (batch 3b) — **superato: cordino eliminato su richiesta di Alessandro, badge in scatola 3D (vedi Comuni)**.
- [x] Transizione di pagina con elemento condiviso (punto 2, batch 4): cover+nome riga -> testata caso, fallback dissolvenza.
- [x] Rail indice di sezione e fasi (punto 4, batch 4): riempimento signal blue + progresso, aria-current.
- [x] Hover con linee di quota sulle righe progetto (punto 7, batch 4): linee clay attorno alla miniatura in hover/focus.
- [x] Pulsanti magnetici CV/contatto max 12px (punto 8) e titolo hero reattivo allo scroll, deriva+peso Fraunces (punto 9), batch 4.

### Comuni
- [x] "5+ years / 5+ anni" allineato in home EN/IT (fatti confermati sezione 5).
- [x] Ritratto segnaposto: disegno da cartiglio (griglia, quote clay, mirino, monogramma AR) al posto della sagoma generica, in attesa della foto professionale.
- [x] Header: CV solido ed evidente, toggle lingua/tema più discreti, target touch invariati (44px).
- [x] Animazione metodo "From physical space to digital product": SVG pianta -> grafico -> flusso -> prodotto, parte in viewport, pausa fuori schermo, reduced motion sul frame finale (batch 2). **Placeholder confermato da Alessandro (21/12/2026): resta così per ora, in futuro asset più professionale da sostituire.**
- [x] Asset definitivo animazione metodo: strati esplosi isometrici con etichette leader (mood batch 2, vedi Comuni); resta da revisionare con Alessandro se vuole un asset ancora più professionale.
- [x] Toggle tema con rivelazione circolare (punto 5) e toggle lingua in dissolvenza senza salti, scroll mantenuto (punto 6), batch 4.
- [x] Toggle tema con personaggio imbianchino streetwear (21/12/2026, sostituisce la rivelazione circolare): entra da sinistra col rullo lungo e dipinge lo schermo nel nuovo tema in entrambe le direzioni, desktop e mobile (anche dal menu), rullo nero/crema secondo il tema in arrivo, fallback senza View Transitions, reduced motion istantaneo. Verificato in Chromium headless con screenshot a metà transizione in entrambe le direzioni e su mobile. Aggiornamento passi/rullo: sequenza inizio/metà/fine in `screenshots-painter2/`, oscillazione verticale misurata figura 26,0px, bordo/rullo 21,5px, inclinazione 3,68°; click ripetuto accodato e reduced motion istantaneo verificati.
- [x] Mood batch 1 (reference tech di Alessandro, 21/12/2026): badge ridisegnato con coordinate di Milano grandi in mono (45.4642° N / 9.1900° E), crosshair, globo wireframe, blocchi grafici; micro-dettagli: croce di registro e regola tratteggiata nelle etichette di sezione, sheet-strip tratteggiata. Fix: doppio tap rilevato nel drag (la pointer capture ingoiava il dblclick nativo).
- [x] Mood batch 1b, correzione su feedback Alessandro (21/12/2026): **griglia layout-aware, niente parallasse**. La griglia fissa 12x12 su tutto il sito è stata rimossa: ogni sezione disegna solo le guide della propria composizione (bordi dell'area di contenuto, split reale tra le aree via `--guide-a/--guide-b`, confini di sezione; hero 75% titolo/badge, metodo 58%, blue 66%, caso 66/25/50, page-head 66%), scorrendo con la pagina; campo di punti solo nel quadrante badge. Parallasse hero eliminata del tutto (troppo pesante per la navigazione). Cursore: causa del ritardo era il lerp di posizione 0.22/frame in `cursor.ts` (~5 frame di lag); ora posizione diretta su pointermove, ease solo sulla scala del disco, target in cache.
- [x] Gridfix su feedback Alessandro (21/12/2026): nessuna linea guida attraversa testi. Regola: gutter minimo 24-36px (`--grid-gutter`) tra contenuti e linee; guide esterne a un gutter dal contenuto, guide interne al centro della colonna vuota dello split reale e solo sulla sotto-area dove lo split esiste (meta, facts e label a tutta larghezza restano fuori); niente guide orizzontali su mobile; tabella pipeline Experiments contenuta nel pannello su mobile. Misurato in browser: distanza minima 28,6px desktop 1440, 25px mobile 390, zero attraversamenti visibili.
- [x] Herofix su feedback Alessandro (21/12/2026): header e sheet-strip senza griglia (campo di punti hero parte sotto la strip, bordo strip solido non tratteggiato, guide solo nell'area sotto); body copy hero desktop allargato a 8 colonne senza limite 30ch, fino alla guida verticale col 9 con gutter libero (misurato 850px di larghezza, 59,5px dalla guida a 1440px), titolo a sinistra e badge a destra bilanciati; mobile invariato, pass nella prima schermata.
- [x] Badge in scatola 3D (richiesta Alessandro 21/12/2026): badge centrato in scatola wireframe tecnica con profondità, fluttua con autorotazione lenta sul proprio asse; hover/focus fermano sulla faccia leggibile più vicina, uscita riprende dopo breve pausa (touch pausa più lunga); cordino eliminato completamente; drag/flip/frecce/tilt/cursore invariati, ritorno al centro scatola; reduced motion statico con flip in dissolvenza; mobile centrato in prima schermata. **Superato dal FlipCard in teca qui sotto: scatola wireframe rimossa su feedback Alessandro.**
- [x] Badge FlipCard React Bits (Alessandro 21/12/2026): componente portato in Astro/molle vanilla senza React (clic gira, drag ruota 180°/larghezza con flick e molla 170/20, tilt 12°, glare 0.22, scala hover 1.03/press 0.985, ombra dinamica, prospettiva 1100px, raggio 22px, aria-pressed); prima teca sobria al posto della scatola wireframe, poi cornice/teca rimossa del tutto lasciando Dot Grid e motion; autorotazione lenta con stop hover/focus sulla faccia leggibile e ripresa; link retro cliccabili senza flip; reduced motion in dissolvenza.
- [x] React Bits x3 (Alessandro 21/12/2026): Decrypted Text su etichette mono/coordinate/numeri tavola/titoli sezione (viewport+hover, aria-label testo reale, niente layout shift, reduced statico); Spotlight Card sulle righe Work home+pagina Work (luce puntatore, bordo, prossimità, fallback touch/reduced); Dot Grid canvas in Experiments come campo varianti A/B e tenue in hero intorno al badge (shockwave, ritorno elastico, pausa fuori schermo, reduced statico). React Bits registrato come reference ufficiale in sezione 6.
- [x] Badge col cordino, via autorotazione (Alessandro 21/12/2026): Lanyard React Bits in Astro/vanilla, cordino woven SVG ancorato sopra la hero che segue la clip (gap <3px), drag trasporto con limiti viewport, throw pendolo e assestamento, clic flip FlipCard, tilt/glare, tastiera frecce, touch pan-y, reduced statico; niente teca, Dot Grid resta.
- [x] (fatto il 22/12/2026, linea di sezione) Sostituire imbianchino tema: troppo cartoon e non integrato col mood tecnico-editoriale (feedback Alessandro 21/12/2026); trovare escamotage in linea (lama vernice/rullo wireframe, bordo clay, coordinate decodificate) prima di rimuovere il personaggio.
- [x] Mood batch 2 (reference Alessandro, 21/12/2026): metodo a strati esplosi isometrici (pianta/griglia/dati/flusso/interfaccia) con etichette leader mono che si separano e ricompongono; landing progetti editoriale con fascia blur a tutta larghezza header (cover centrata attraverso la banda, smerigliata sopra/nitida sotto, focus allo scroll), marchi +/× distribuiti, micro-dati entrambi i lati, scheda dettagli numerata e racconto per fasi con blur reveal; Experiments griglia dati Dot Grid (già fatto) con pannelli marchiati e reveal; cover Work con riquadro selezione, leader callout e label tavola in hover/focus sopra quote esistenti; PageHead BlurText e coerenza blur/marchi su Work/About/Experiments/Gallery. Reduced motion: cover nitida, metodo esploso etichettato statico, reveal legibili.
- [x] Terzo progetto: **Costa Del Mar** (decisione Alessandro 23/12/2026, per ora; potrà essere sostituito da un altro progetto di lavoro). I progetti selezionati restano tre. Pagina breve `src/views/Brief.astro` con disegno originale `CoastChart.astro`, solo fatti confermati. Il progetto personale è fuori dall'elenco (`published: false`), i testi restano nei file di contenuto.
- [ ] Contenuti segnaposto: `npm run placeholders` li elenca. Dal 22/12/2026 **i visitatori non li vedono**: compaiono solo in `npm run dev` o con `PUBLIC_DRAFTS=1` (vedi sezione 4).
- [x] Fase 4: verifica browser completa, accessibilità, Lighthouse mobile (22/12/2026).
- [ ] Dominio personalizzato, per ultimo, dopo approvazione.

---

## 7. Dove stanno le cose

```
src/
  content/      en.json, it.json (tutti i testi)
                site.ts (email, LinkedIn, CV, flag telefono, disponibilità, ritratto)
                routes.ts (pagine, URL, numeri di tavola A-01...)
                projects.ts (ordine dei progetti, immagini, visual per fase)
  styles/       tokens.css (design token), base.css
  layouts/      Base.astro (head, SEO, header, footer, script del tema)
  components/   Header, Footer, toggle, Pass, SectionCut, StageDrawing, CvLink, Copy, Figures, Protected, WorkRow, Slot, Shot, Portrait...
  views/        Home, Work, CaseStudy, Gallery, Experiments, About, NotFound
  pages/        [...path].astro genera ogni pagina in entrambe le lingue; og/ genera le immagini di condivisione
  scripts/      site.ts (lingua, header, menu, copia email), theme.ts, pass.ts, interactions.ts, reactbits.ts, cursor.ts
  assets/       booking-app/ (i 5 screen dell'app)
scripts/        controllo contenuti, controllo contrasto, elenco segnaposto
```

Stack: **Astro** (sito statico) invece del Next.js suggerito dal brief, scelto perché pubblica HTML statico con JavaScript solo dove serve un'interazione. Per la fase 3 si usa la versione JavaScript di Motion (non quella React) per le animazioni d'interfaccia, e un piccolo loop custom per il pass.

---

## 8. Cosa manca da Alessandro

Da decidere prima di rendere pubblico il sito:
- **Anni di esperienza.** CV e sito dicono "5+ anni in EssilorLuxottica", ma la data d'inizio è ottobre 2022 (a dicembre 2026 sono 4 anni e 2 mesi). Va corretta una delle due informazioni.
- **Telefono nei CV.** I due PDF in `public/cv/` contengono il numero, che nel brief doveva restare fuori dal sito.
- **Dati nelle schermate.** Conferma che nomi e luoghi visibili nella booking app siano dati di test.
- **Experiments.** Conferma che i cinque passi di un test e i quattro stati della pipeline siano quelli usati davvero: erano un esempio generico.

Da fornire:
- Screen della booking app in alta risoluzione (gli attuali sono larghi 350-400 px). Vanno in `src/assets/booking-app/` con lo stesso nome.
- Screen desktop e mobile di homepage e landing wearable S&V, nome e intento dell'eventuale terza pagina.
- Booking app: team, anno, data di rilascio, eventuale screen della piattaforma di ticketing (sostituisce il disegno della fase 5).
- Ritratto professionale, riga sulla disponibilità, contenuto del progetto personale, revisione dei testi italiani.
- Dominio: `alessandroraineri.com`, `.design` o `.it`, da collegare dopo l'approvazione.

`npm run placeholders` elenca tutti i testi ancora da scrivere.

---

## 9. Decisioni già prese

- Stack Astro invece di Next.js (vedi sezione 7).
- Font display: Fraunces (al posto di Instrument Serif).
- Corsivo su "digital" / "digitale" nella frase hero: confermato.
- Frase hero: "Strategic design for digital experience." Confermata.
- Clay scurito per il testo (`--clay-text`) per raggiungere il contrasto AA.
- La lingua scelta viene ricordata solo quando il visitatore arriva da fuori sito, una volta per sessione, così un link condiviso in una lingua si apre in quella lingua.
- 21/12/2026: i risultati confermati (50.000+ utenti al giorno per la booking app, +23% conversion rate e +100% vendite wearable per le landing S&V) si mostrano come numeri. Gli A/B test di Oakley restano protetti.

---

## 10. Come lavorare in più di uno

- Il repository GitHub è l'unica fonte di verità. Ogni modifica finisce qui, con un commit che dice cosa è cambiato.
- Uno alla volta sugli stessi file.
- Prima di consegnare: `npm run check` e `npm run build` senza errori, `npm run check:contrast` tutto "pass", screenshot ad Alessandro.
- Quando finisci una sessione, aggiorna questo file: la sezione 2 (stato) e il registro qui sotto.

### Registro

| Data | Chi | Cosa |
| --- | --- | --- |
| 23/12/2026 | Claude (Opus 5.6) | Badge riorganizzato su indicazione di Alessandro. Fronte: nome e cognome, foto, coordinate di Milano, codice a barre (Code 128, contiene "RAINERI"), frase sul design (`passQuote`). Retro: solo email e LinkedIn. Tolti scala, luogo, disciplina, ruolo, CV e simboli. Asola vera e moschettone disegnato. Per la foto: file in `public/`, percorso in `site.portrait.file`, `placeholder: false` |
| 23/12/2026 | Claude (Opus 5.6) | Home: al posto di città, anni, azienda e lingue, quattro risultati collegati ai progetti (`pages.home.facts`: 50.000+, 12, +100%, 20+). Terzo progetto: Costa Del Mar (`/work/costa-del-mar/`) |
| 22/12/2026 | Claude (Opus 5.6) | Ottimizzazione generale. Linea di sezione al posto dell'imbianchino (HTML della home da 332 a 124 KB). Booking app: schermi nitidi su fascia scura al posto del velo grigio, quattro disegni originali per Empathize, Define, Ideate, Test (`StageDrawing.astro`, solo fatti confermati, testi in `pages.bookingApp.drawings`). S&V: risultati in grande al posto dei riquadri vuoti. Segnaposto nascosti ai visitatori. Badge mobile appeso a una linea sotto il titolo (il cordino lo attraversava), pulsante vero per girarlo da tastiera. Experiments: disegno A/B. About: tappa dello studio di architettura, dal CV. Misure sul build locale in Chrome: axe 0 violazioni in 56 prove; Lighthouse mobile 99-100 performance; accessibilità, best practices e SEO 100 su 7 pagine; scroll a 60 fps |
| 22/12/2026 | Gigio | Fix cursore su feedback Alessandro (mouse difficile da vedere, spariva): causa reale, `cursor:none` sul body e disco custom nascosto sopra i testi, quindi sopra paragrafi/titoli sparivano entrambi; in più punto da 8px in difference poco visibile sui mezzitoni. Ora cursore nativo mai nascosto, anello vuoto ~30px con punto centrale che lo incornicia, sopra i testi si restringe a ~18px senza sparire, disco label 68px con etichetta offset sotto il centro così la punta resta libera, stato aggiornato anche allo scroll, movimento diretto lag misurato 0px. Check/build/contrasto verdi, prova browser chiaro/scuro hero/badge/work/testo/footer zero errori, screenshot `screenshots-cursorfix/`. Commit locale separato, push a cura del parent |
| 22/12/2026 | Gigio | Contenuti veri e progetto personale nascosto (decisione Alessandro: link resta protetto finché i contenuti non sono veri): personal project fuori da home/Work/next case/route/sitemap/OG con flag reversibili (`published:false`, `hiddenPages`), titoli "Two selected projects"; testi Empathize/Define/Ideate booking, intento homepage e landing wearable, outcome S&V (+23% vs Cyber Week precedente, +100% wearable), anatomia/pipeline Experiments riempiti con soli fatti confermati EN/IT. Segnaposto 53->43 per lingua (25 nascosti nel personale, 18 visibili). Check/build (14 pagine)/contrasto verdi, prova browser desktop/mobile EN/IT chiaro/scuro, route personale 404, screenshot `screenshots-contents/`. Commit locale, push a cura del parent; protezione Vercel non toccata |
| 21/12/2026 | Gigio | Fix landing casi blur full-width su feedback Alessandro: layer blur esteso a tutta la sezione header (fascia full-bleed ai bordi della sheet, copia sfocata della cover a tutta larghezza + strato frosted backdrop-blur sopra la linea di banda), cover centrata che attraversa la fascia nitida sotto, marchi +/× distribuiti, micro-dati sinistra/destra, titolo e intro leggibili sopra la fascia, scheda dettagli e racconto sotto; mobile micro-dati agli angoli alti fuori dalla cover; reduced motion nitido; view transition cover mantenuta. Misurato banda = larghezza sezione (1425/1425px desktop, 390/390px mobile), focus 0->1 allo scroll, zero overlap micro/cover, zero errori console EN/IT chiaro/scuro; screenshot `screenshots-blurfull/`. Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Mood batch 2 pagine: landing casi blur editoriale con focus allo scroll, marchi +/×, micro-dati laterali, scheda dettagli numerata, fasi blur reveal; metodo strati esplosi isometrici con leader mono al posto del placeholder; cover Work selezione/callout hover-focus; PageHead BlurText e coerenza About/Experiments/Gallery; reduced cover nitida/metodo esploso statico. Check/build/contrasto verdi, placeholders 53/lingua, 16/16 prove browser desktop/mobile EN/IT chiaro/scuro. Commit locale separato, push a cura del parent |
| 21/12/2026 | Gigio | Badge col cordino, via autorotazione: Lanyard React Bits portato in Astro/vanilla col FlipCard (cordino woven SVG ancorato sopra la hero, clip figlia della carta, sag/tensione, gap <3px; drag trasporto con limiti viewport, throw pendolo sotto-smorzato e assestamento su faccia leggibile, clic flip, tilt/glare, frecce spinta+giro, touch pan-y, reduced statico; niente teca, Dot Grid resta). Imbianchino registrato come troppo cartoon da sostituire più tardi, non rimosso. Check/build/contrasto verdi, 27/27 prove browser desktop/mobile EN/IT chiaro/scuro. Commit locale separato, push a cura del parent |
| 21/12/2026 | Gigio | Imbianchino tema rallentato e animato su feedback Alessandro: traversata 2,4s desktop / 2,15s mobile, avanzamento a impulsi per passo con bobbing e inclinazione alternata, stroke verticale rullo simulato da figura + fronte vernice ondulato/bordo sincronizzati, entrambe le direzioni, dimensione 224/156 invariata, click ripetuti accodati (pari si annulla), reduced motion istantaneo. Check/build/contrasto verdi, 15/15 prove browser con misure durata/oscillazione e sequenza screenshot `screenshots-painter2/`. Commit locale separato, push a cura del parent |
| 21/12/2026 | Gigio | Rimozione cornice/teca badge su feedback Alessandro: eliminati piedistallo, alone, vetro e frame; restano Dot Grid hero e motion FlipCard (autorotazione, stop hover, click flip, drag spring/flick, tilt, glare, ombra dinamica, fluttuazione), badge centrato e mobile in prima schermata (bottom misurato 635/844 a 390px). Check/build/contrasto verdi, 21/21 prove browser desktop/mobile EN/IT chiaro/scuro, zero errori console. Commit locale separato, push a cura del parent |
| 16/11/2026 | Claude | Fase 1: token, layout, header, footer, toggle, file di contenuto |
| 16/11/2026 | Claude | Fase 2: tutte le pagine, Fraunces, risultati protetti, SEO e immagini di condivisione |
| 21/12/2026 | Claude | Risultati confermati mostrati come numeri (booking app, landing S&V); creato questo file |
| 21/12/2026 | Gigio | React Bits x3 portati in Astro/vanilla (niente React): Decrypted Text (etichette mono, coordinate, numeri tavola, titoli sezione; viewport+hover, aria-label, niente layout shift), Spotlight Card sulle righe Work (luce, bordo, prossimità), Dot Grid canvas Experiments A/B + hero tenue (shockwave, ritorno elastico, pause, reduced statico); React Bits reference ufficiale in sezione 6. Check/build/contrasto verdi, 17/17 prove browser desktop/mobile EN/IT chiaro/scuro. Commit locale separato, push a cura del parent |
| 21/12/2026 | Gigio | Badge FlipCard React Bits portato in Astro/molle vanilla (niente React): clic gira, drag ruota con flick/molla 170/20, tilt 12°, glare 0.22, scale hover/press, ombra dinamica, aria-pressed; scatola wireframe sostituita da teca sobria (piedistallo/alone/vetro), autorotazione con stop hover/focus e ripresa, link retro senza flip, reduced motion dissolvenza. Check/build/contrasto verdi, 29/29 prove browser desktop/mobile EN/IT chiaro/scuro. Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Badge scatola 3D: badge centrato in scatola wireframe con profondità, fluttuazione e autorotazione lenta, pausa hover/focus sulla faccia leggibile e ripresa dopo breve pausa, cordino eliminato, drag/flip invariati, reduced motion statico. Check/build/contrasto verdi, 20/20 prove browser. Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Herofix: header e sheet-strip senza griglia/punti (campo punti sotto la strip, bordo strip solido), body copy hero desktop a 8 colonne fino alla guida col 9 con gutter libero, mobile invariato. Check/build/contrasto verdi, 14/14 prove browser con misure. Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Gridfix: guide fuori dai testi con gutter 24-36px (`--grid-gutter`), guide interne nelle colonne vuote e solo sulle sotto-aree con split, niente guide orizzontali mobile, tabella Experiments contenuta. Check/build/contrasto verdi, misure browser desktop/mobile. Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Mood batch 1: griglia tracciata sito-wide con coordinate ai margini, badge con coordinate Milano/crosshair/globo/blocchi, hero tecnica con campo di punti e parallasse, micro-dettagli tecnici; mood batch 2 registrato in pipeline (metodo strati esplosi, landing progetti blur editoriale, Experiments griglia dati, cover callout). Check/build/contrasto verdi, 16/16 prove browser. Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Mood batch 1b: griglia layout-aware per sezione, parallasse rimossa, cursore senza lerp di posizione |
| 21/12/2026 | Gigio | Batch UI/UX 4 (pipeline Mobile/Desktop/Comuni): mobile menu/header CV-Menu, righe progetto touch, verifica 360/390/430px; desktop transizione pagina elemento condiviso cover+nome, rail indice/fasi con riempimento, linee di quota clay, pulsanti magnetici max 12px, titolo hero deriva+peso allo scroll; comuni toggle tema circolare e lingua in dissolvenza senza salti. Check/build/contrasto verdi, 29/29 prove browser. Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Batch UI/UX 3b (fix cordino da video di Alessandro): laccio SVG dinamico ancorato sopra la hero che segue la clip del badge in drag, ritorno, tilt e flip, nastri metro da sarto con tacche clay, sag/tensione naturali, clip figlia della carta. Check/build/contrasto verdi, 13/13 prove browser (gap cordino-clip <3px misurato). Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Batch UI/UX 3: badge drag-and-drop con pendolo e ritorno a molla dondolante (flip con doppio clic/tap, tastiera, frecce; cursore Drag durante il trascinamento), badge invertito rispetto al tema (nero in light, crema in dark, contrasto AA in check:contrast), animazione metodo registrata come placeholder da sostituire. Check/build/contrasto verdi, 10/10 prove browser. Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Batch UI/UX 2: cursore Download/Scarica sui CV e disco a inversione (lettere leggibili sotto), righe progetto home espandibili hover/focus, animazione metodo pianta->grafico->flusso->prodotto, hero desktop con titolo in basso e pass in alto più 3D nero/bianco. Check/build/contrasto verdi, 23/23 prove browser. Commit locale, push a cura del parent |
| 21/12/2026 | Gigio | Batch UI/UX 1: 5+ anni allineato, pipeline Mobile/Desktop/Comuni (sezione 6bis), pass mobile ridotto/centrato, hero desktop con meno aria, cursore contestuale Flip/View/Copy, didascalia pass solo su touch, ritratto-disegno, header CV solido. Check/build/contrasto verdi, 14/14 prove browser. Commit locale, push a cura del parent via connettore |
| 21/12/2026 | Gigio | Fase 3A: fondamenta motion (`src/scripts/motion.ts`), pass rotante completo (trascinamento, inerzia, molla, tastiera, reduced motion), CV PDF EN/IT in `public/cv/` con percorsi in `site.ts`. Check/build/contrasto verdi, prova browser desktop/mobile EN/IT chiaro/scuro. Commit locale, push in attesa di autorizzazione GitHub di Alessandro |
