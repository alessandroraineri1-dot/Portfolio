# Passaggio di consegne: dove siamo rimasti

Questo file è per chiunque riprenda il lavoro sul portfolio di Alessandro Raineri (un'altra AI, uno sviluppatore, o Alessandro stesso). Leggilo tutto prima di toccare il codice.

Ultimo aggiornamento: 21 dicembre 2026.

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
| 3 | Interazioni (vedi sezione 6) | **In corso: fase 3A fatta e revisionata da Alessandro sul link Vercel; batch migliorie UI/UX 1, 2 e 3 fatti (pipeline sezione 6bis). Punti 2-9 della sezione 6 fatti (batch UI/UX 1-4); resta la revisione di Alessandro, poi fase 4.** |
| 4 | Verifica di ogni interazione nel browser, poi controlli di accessibilità e performance | Da fare |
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
- Un fatto che manca resta un **segnaposto**: una stringa che inizia con `TODO:` nei file di contenuto. Il sito la mostra con un'etichetta tratteggiata "Placeholder". Non sostituirla con testo inventato.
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

**Non ancora sul sito.** Il loyalty program Costa Del Mar (live da circa 18 mesi in Nord e Sud America) è candidato a diventare un quarto case. La riga sulla disponibilità è ancora aperta. Il ritratto è un segnaposto finché non c'è una foto professionale.

Attenzione: in giro possono circolare versioni diverse di questi numeri (per esempio "20+ paesi" o "15+ A/B test"). **Valgono quelli scritti qui.**

---

## 6. Prossimo passo: fase 3, le interazioni

Le interazioni sono la prova del mestiere, quindi vanno costruite come **un unico linguaggio di movimento**, non come una somma di effetti. Ognuna deve rendere la navigazione più chiara o più piacevole, e nessuna deve impedire la lettura.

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
5. **Toggle tema circolare — fatto nel batch UI/UX 4**: View Transitions API in-documento con clip-path circolare dal toggle; fallback istantaneo senza API o con reduced motion.
6. **Toggle lingua senza salti — fatto nel batch UI/UX 4**: dissolvenza in uscita/entrata, posizione di scroll mantenuta; istantaneo con reduced motion o clic modificato.
7. **Hover con linee di quota — fatto nel batch UI/UX 4**: linee clay si disegnano attorno alla miniatura in hover/focus desktop, insieme all'espansione della riga (batch 2). Su touch anteprima sempre visibile, riga-link con feedback al tocco.
8. **Pulsanti magnetici — fatti nel batch UI/UX 4**: CV (header/footer/retro pass) e copia email si avvicinano al cursore di massimo 12px (`--magnetic-max`), solo hover fine, niente con reduced motion.
9. **Titolo hero allo scroll — fatto nel batch UI/UX 4** (desktop): deriva di 1.5rem e peso Fraunces 340->540 sui primi ~0.85 viewport; niente con reduced motion.

**Specifica del pass rotante:**
- **Facce.** Fronte: un cartiglio architettonico (numero di tavola, disciplina, scala 1:1, slot del ritratto, nome e ruolo). Retro: biglietto digitale con email (azione di copia), download del CV in EN e IT, LinkedIn. Lo stesso contenuto esiste anche come testo normale nella pagina.
- **Scatola 3D e autorotazione (richiesta Alessandro 21/12/2026).** Il badge è centrato nella sua area hero dentro una scatola wireframe tecnica con profondità reale (piani CSS 3D, token `--pass-box-depth`, tick clay agli angoli), dove fluttua con leggero saliscendi e **autorotazione lenta sul proprio asse verticale** (~26°/s) mostrando fronte e retro. **Cordino/laccio eliminato completamente** (SVG, clip e logica rimossi). In hover o con focus tastiera l'autorotazione si interrompe e il badge si ferma sulla faccia leggibile più vicina; all'uscita riprende dopo ~0,9 s (dopo touch ~4,5 s, per leggere il retro). Link del retro attivi solo da fermo sul retro.
- **Fisica e gesti.** Drag libero invariato: il badge segue il puntatore (limiti entro la hero) con dondolio; al rilascio una molla sotto-smorzata lo riporta al centro della scatola con overshoot. Flip: doppio clic/tap, Invio/Spazio, frecce (spinta con inerzia e molla sulla faccia più vicina). Tilt a riposo in hover. Cursore: Flip/Giralo in hover, Drag/Trascina mentre si trascina.
- **Materiale.** Riflesso che scorre mentre ruota, ombra che si restringe di taglio, bordo/spessore visibile, badge invertito rispetto al tema, coordinate di Milano sul fronte.
- **Input.** Doppio clic o tap: mezzo giro. Invio o Spazio: lo stesso. Frecce sinistra e destra: piccola spinta. I link sul retro sono attivi solo quando la carta è ferma su quella faccia.
- **Touch.** `touch-action: pan-y`, così lo scroll verticale passa; il drag parte dopo una soglia su movimento orizzontale/diagonale.
- **Invito.** L'autorotazione stessa invita a interagire; in hover si ferma per la lettura. La didascalia mono "( Turn it over )" / "( Giralo )" (`pages.home.hero.turnItOver`) è visibile solo su touch; su desktop l'hover del cursore contestuale dice Flip/Giralo e la didascalia resta solo per screen reader.
- **Movimento ridotto.** Niente autorotazione, fluttuazione o inerzia; faccia statica, cambio faccia con breve dissolvenza.
- **Posizione.** Nella hero, centrato nella scatola a destra su desktop; sotto il titolo su mobile, scatola proporzionata e prima schermata.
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
- [ ] Asset definitivo animazione metodo, in linea con la professionalità del portfolio, al posto del placeholder attuale.
- [x] Toggle tema con rivelazione circolare (punto 5) e toggle lingua in dissolvenza senza salti, scroll mantenuto (punto 6), batch 4.
- [x] Mood batch 1 (reference tech di Alessandro, 21/12/2026): badge ridisegnato con coordinate di Milano grandi in mono (45.4642° N / 9.1900° E), crosshair, globo wireframe, blocchi grafici; micro-dettagli: croce di registro e regola tratteggiata nelle etichette di sezione, sheet-strip tratteggiata. Fix: doppio tap rilevato nel drag (la pointer capture ingoiava il dblclick nativo).
- [x] Mood batch 1b, correzione su feedback Alessandro (21/12/2026): **griglia layout-aware, niente parallasse**. La griglia fissa 12x12 su tutto il sito è stata rimossa: ogni sezione disegna solo le guide della propria composizione (bordi dell'area di contenuto, split reale tra le aree via `--guide-a/--guide-b`, confini di sezione; hero 75% titolo/badge, metodo 58%, blue 66%, caso 66/25/50, page-head 66%), scorrendo con la pagina; campo di punti solo nel quadrante badge. Parallasse hero eliminata del tutto (troppo pesante per la navigazione). Cursore: causa del ritardo era il lerp di posizione 0.22/frame in `cursor.ts` (~5 frame di lag); ora posizione diretta su pointermove, ease solo sulla scala del disco, target in cache.
- [x] Gridfix su feedback Alessandro (21/12/2026): nessuna linea guida attraversa testi. Regola: gutter minimo 24-36px (`--grid-gutter`) tra contenuti e linee; guide esterne a un gutter dal contenuto, guide interne al centro della colonna vuota dello split reale e solo sulla sotto-area dove lo split esiste (meta, facts e label a tutta larghezza restano fuori); niente guide orizzontali su mobile; tabella pipeline Experiments contenuta nel pannello su mobile. Misurato in browser: distanza minima 28,6px desktop 1440, 25px mobile 390, zero attraversamenti visibili.
- [x] Herofix su feedback Alessandro (21/12/2026): header e sheet-strip senza griglia (campo di punti hero parte sotto la strip, bordo strip solido non tratteggiato, guide solo nell'area sotto); body copy hero desktop allargato a 8 colonne senza limite 30ch, fino alla guida verticale col 9 con gutter libero (misurato 850px di larghezza, 59,5px dalla guida a 1440px), titolo a sinistra e badge a destra bilanciati; mobile invariato, pass nella prima schermata.
- [x] Badge in scatola 3D (richiesta Alessandro 21/12/2026): badge centrato in scatola wireframe tecnica con profondità, fluttua con autorotazione lenta sul proprio asse; hover/focus fermano sulla faccia leggibile più vicina, uscita riprende dopo breve pausa (touch pausa più lunga); cordino eliminato completamente; drag/flip/frecce/tilt/cursore invariati, ritorno al centro scatola; reduced motion statico con flip in dissolvenza; mobile centrato in prima schermata.
- [ ] Mood batch 2 (reference Alessandro): metodo a strati esplosi isometrici che si ricompongono nel prodotto (sostituisce placeholder animazione metodo); landing progetti con blur editoriale in alto che si mette a fuoco scorrendo, marchi tecnici e micro-dati ai lati, poi scheda dettagli e racconto per fasi; Experiments con griglia dati tipo "Planck pixel" per test/varianti; cover progetti con riquadro di selezione e callout con linee guida.
- [ ] Contenuti segnaposto (53 per lingua): testi booking app, landing S&V, progetto personale, experiments, ritratto, disponibilità.
- [ ] Fase 4: verifica browser completa, accessibilità, Lighthouse mobile.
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
  components/   Header, Footer, toggle, CvLink, Copy, Figures, Protected, WorkRow, Slot, Shot, Portrait...
  views/        Home, Work, CaseStudy, Gallery, Experiments, About, NotFound
  pages/        [...path].astro genera ogni pagina in entrambe le lingue; og/ genera le immagini di condivisione
  scripts/      site.ts (tema, lingua, header, menu, copia email)
  assets/       booking-app/ (i 5 screen dell'app)
scripts/        controllo contenuti, controllo contrasto, elenco segnaposto
```

Stack: **Astro** (sito statico) invece del Next.js suggerito dal brief, scelto perché pubblica HTML statico con JavaScript solo dove serve un'interazione. Per la fase 3 si usa la versione JavaScript di Motion (non quella React) per le animazioni d'interfaccia, e un piccolo loop custom per il pass.

---

## 8. Cosa manca da Alessandro

- Screen della booking app in alta risoluzione (quelli attuali sono screenshot di circa 350-400 px) e conferma che nomi e luoghi visibili sono dati di test.
- Booking app: testi delle fasi Empathize, Define, Ideate; team; anno; data di rilascio; eventuale screen della piattaforma di ticketing.
- Landing page S&V: tutti gli screen desktop e mobile, nomi delle due landing, una riga d'intento per pagina, anno, una o due frasi sul risultato.
- Progetto personale: tutto il contenuto.
- Experiments: l'anatomia di un test e la conferma dei nomi delle fasi e degli stati (oggi sono un esempio generico).
- Ritratto professionale.
- Riga sulla disponibilità (se vuole attivarla).
- Revisione dei testi in italiano.
- Dominio: candidati `alessandroraineri.com`, `.design` o `.it`, da collegare solo dopo l'approvazione del sito.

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
| 16/11/2026 | Claude | Fase 1: token, layout, header, footer, toggle, file di contenuto |
| 16/11/2026 | Claude | Fase 2: tutte le pagine, Fraunces, risultati protetti, SEO e immagini di condivisione |
| 21/12/2026 | Claude | Risultati confermati mostrati come numeri (booking app, landing S&V); creato questo file |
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
