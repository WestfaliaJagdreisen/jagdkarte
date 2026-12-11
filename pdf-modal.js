/*! Westfalia pdf-modal v1.0.27
 *  PDF-Links oeffnen in einem Overlay statt in einem neuen Tab.
 *  Blaettern, Zoomen, Download, Teilen. Rendert mit PDF.js auf Canvas,
 *  damit auch iOS/Android anzeigen koennen (iframe-PDF ist dort kaputt).
 *
 *  - Klick-Delegation in der BUBBLE-Phase. Der bestehende Tracking-Listener
 *    haengt in der CAPTURE-Phase und laeuft damit immer zuerst:
 *    download_klick feuert unveraendert weiter.
 *  - Kein stopPropagation, nur preventDefault.
 *  - PDF.js wird erst beim ersten Oeffnen geladen (~0,4 MB + Worker).
 *
 *  v1.0.1: disableStream + disableAutoFetch. Ohne das laedt PDF.js die ganze
 *  Datei, bevor Seite 1 erscheint - beim 10,2-MB-Katalog gemessene 23,6 s auf
 *  4 Mbit. Mit Range-Requests sind es 2,5 s und rund 0,6 MB. Dazu ein
 *  unbestimmter Ladebalken: bei Range-Laden ist ein Prozentwert bedeutungslos.
 *
 *  v1.0.2: Doppelseite fuer Katalog und Preisliste. Umschlag allein, danach
 *  2|3, 4|5 - bei der Preisliste durch die gedruckten Folios belegt (PDF-Seite 3
 *  traegt "Seite 3", ungerade Folios liegen im Druck rechts), beim Katalog durch
 *  die Zeitleiste, die ueber 2|3 durchlaeuft. Broschueren bleiben einseitig.
 *  Umschaltbar; unter 1024 px oder im Hochformat faellt alles auf Einzelseite.
 *
 *  v1.0.3: gestrichelter Bund in der Doppelseite. Die Linie sitzt als
 *  border-left auf der rechten Seite, nicht bei 50% der Buehne - die Seiten
 *  sind nicht immer gleich breit (Katalog S. 91 misst 635 pt statt 638),
 *  bei 50% laege der Strich dann neben der Naht statt darauf.
 *
 *  v1.0.6: ohne Blaetteranimation - Basis ist 1.0.3, nicht 1.0.5. Die
 *  Vorabholung aus 1.0.5 bleibt drin: sie beschleunigt das Blaettern
 *  unabhaengig von jeder Animation, weil disableAutoFetch die Bytes einer
 *  Seite sonst erst beim Rendern holt.
 *
 *  v1.0.7: Pinch-Zoom springt nicht mehr. Drei Ursachen: der Ursprung lag in
 *  der Buehnenmitte statt zwischen den Fingern, der Live-Transform wurde beim
 *  Loslassen sofort entfernt (Bild schrumpfte zurueck und sprang 90 ms spaeter
 *  wieder hoch), und der neue Scrollstand wurde gesetzt, bevor die Canvas ihre
 *  neue Groesse hatten - der Browser kappt ihn dann am alten Maximum.
 *
 *  v1.0.8: hoch/runter wischen blaettert ebenfalls - aber nur, wenn die Seite
 *  vertikal gar nicht scrollt. Sonst wuerde die Geste dem Lesen einer langen
 *  Seite die Bewegung wegnehmen. Bei Hochformat-A4 auf dem Telefon passt die
 *  Seite komplett ins Bild, dort greift es also immer.
 *
 *  v1.0.9: kein Leerbild mehr beim Wechsel von der gedehnten auf die scharfe
 *  Darstellung. canvas.width zu setzen loescht den Inhalt, gezeichnet wird aber
 *  erst asynchron - dazwischen stand die Flaeche leer. Jetzt wird abseits
 *  gerendert und erst das fertige Bild in einem einzigen synchronen Block
 *  eingesetzt. Dafuer liegen kurz zwei Saetze Canvas im Speicher, deshalb ist
 *  das Pixelbudget von 12 auf 9 Mio. gesenkt.
 *
 *  v1.0.10: auf Touch wird mit doppelter Aufloesung gerendert. Messung bei
 *  6x gedrosselter CPU: die Renderzeit haengt am Seiteninhalt, kaum an der
 *  Pixelzahl (schwere Katalogseite 110 ms bei 1x, 291 ms bei 2x, 306 ms bei
 *  4x). Mit dem Vorrat reicht beim Zoomen bis 2x die vorhandene Bitmap - dann
 *  wird nur die CSS-Groesse geaendert, gar nicht neu gerendert. Kein Wechsel
 *  von unscharf auf scharf mehr, weil es keinen Wechsel gibt.
 *
 *  v1.0.11: der Zoompunkt bleibt jetzt wirklich stehen. Die Buehne ist per
 *  margin:auto zentriert; passt die Seite noch ganz ins Bild, gibt es oben und
 *  unten Leerraum, der beim Aufziehen verschwindet. Die alte Scrollformel
 *  kannte diesen Versatz nicht - gemessen 256 px Sprung senkrecht. Statt ihn
 *  nachzurechnen (Zentrierung, Ueberlauf, Polsterung, je Achse verschieden)
 *  wird der Ankerpunkt als Anteil der Buehne gemerkt und nach dem Umbau
 *  nachgemessen und ausgeglichen.
 *
 *  v1.0.12: runde Blaetterknoepfe neben der Seite, im Stil der Lightbox-Pfeile.
 *  Nur bei pointer:fine - auf Touch fuellt die Seite die Breite, dort laegen
 *  sie auf dem Text. Sie tragen dieselben data-act-Werte wie die Pfeile in der
 *  Fussleiste, laufen also ueber dieselbe Delegation und Beschriftung.
 *
 *  v1.0.13: die Seitenzahl in der Fussleiste ist anklickbar. Ein Klick tauscht
 *  sie gegen ein Eingabefeld, Enter springt, Escape bricht ab. Escape schliesst
 *  waehrend der Eingabe NICHT das Overlay, und der Fokusverlust springt nicht -
 *  auf dem Handy ist Wegtippen die uebliche Art, die Tastatur zu schliessen.
 *  Im Doppelseitenmodus faellt die Zielseite auf ihre Doppelseite (57 -> 56|57).
 *
 *  v1.0.14: der Fokusverlust springt jetzt, statt abzubrechen. Grund: iOS gibt
 *  einer Zifferntastatur (inputmode numeric) keine Eingabetaste, auf dem iPhone
 *  gab es also ueberhaupt keinen Weg, den Sprung auszuloesen. Wegtippen ist dort
 *  die natuerliche Bestaetigung. Leeres oder unsinniges Feld springt weiterhin
 *  nicht. Tippt man dabei auf die Buehne, schliesst dieselbe Geste zusaetzlich
 *  das Overlay - bewusst so belassen. Auf dem Desktop bricht Escape weiterhin
 *  nur die Eingabe ab.
 *
 *  v1.0.15: das Eingabefeld traegt 16px statt .82rem. Safari auf iOS zoomt die
 *  komplette Seite, sobald ein Feld mit weniger als 16px den Fokus bekommt -
 *  beim Antippen der Seitenzahl sprang also die ganze Oberflaeche auf. Der
 *  Umweg ueber maximum-scale im Viewport scheidet aus, er wuerde das Zoomen der
 *  ganzen Website abschalten. Die Zahl daneben bleibt bei .82rem, das Feld ist
 *  darum waehrend der Eingabe etwas groesser als die Anzeige davor.
 *
 *  v1.0.16: zwei Korrekturen, die parallel zu 1.0.13-1.0.15 entstanden sind und
 *  hier nachgezogen werden.
 *  (a) Wischerkennung: bisher galt eine feste Obergrenze von 45 px auf der
 *      Nebenachse. Der Daumen dreht aber um den Ballen - ein Wisch ueber 200 px
 *      nimmt leicht 60 bis 120 px der anderen Achse mit. Gemessen schlug ab
 *      45 px Versatz jede Geste fehl. Jetzt zaehlt das Verhaeltnis der Achsen,
 *      Mindestweg 60 -> 45 px. Dazu touchcancel, damit eine vom Browser
 *      abgebrochene Geste nicht stillschweigend verfaellt.
 *  (b) Anfangsgroesse: auf Touch wurde immer auf Breite gefuellt, ohne die
 *      Hoehe anzusehen. Auf Tablets stand die Seite damit in 2,3- bis 2,5-facher
 *      Bildhoehe da, quer auf dem Telefon in 4,3-facher. Im Hochformat auf dem
 *      Telefon war die Regel wirkungslos, weil dort die Breite ohnehin der
 *      engere Wert ist. Jetzt durchgehend die ganze Seite.
 *
 *  v1.0.17: eingezoomt blaettert ein Wisch ueber den Rand hinaus. Massgeblich
 *  ist die Lage beim ANSETZEN der Geste: wer schon am rechten Rand steht und
 *  weiter nach links wischt, blaettert; die Geste, die erst zum Rand fuehrt,
 *  blaettert absichtlich nicht - sonst kippt jedes kraeftige Scrollen ans Ende
 *  gleich die Seite um. Also hoechstens zwei Wische. Nach dem Blaettern steht
 *  der Zoom wieder auf 1, wie bisher (seit 1.0.19 nicht mehr, s. u.).
 *
 *  v1.0.18: Range-Laden auch vom Webflow-CDN. Seit die PDFs dort liegen
 *  (16.09.), gibt das CDN Accept-Ranges/Content-Range nicht per CORS frei;
 *  PDF.js erkennt die Range-Faehigkeit dann nicht und laedt die ganze Datei
 *  (Preisliste: 10 MB bei jedem Oeffnen). Jetzt holt das Modal die Laenge per
 *  HEAD (Content-Length ist ohne Freigabe lesbar) und die Bytes per eigener
 *  Range-Anfrage (Preflight erlaubt "range") ueber PDFDataRangeTransport.
 *  Scheitert das, laeuft alles wie bisher ueber die URL.
 *
 *  v1.0.19: der Zoom bleibt beim Blaettern stehen (Knoepfe, Wisch, Sprung).
 *  Wer eingezoomt liest, liest auf der naechsten Seite eingezoomt weiter;
 *  die neue Seite beginnt oben links. Zurueck auf 1 nur noch beim Oeffnen
 *  und beim Umschalten Einzel-/Doppelseite.
 *
 *  v1.0.20: die runden Seitenknoepfe (Desktop) stehen fest. Sie sassen in der
 *  scrollenden Reihe neben der Seite: beim Zoomen wanderten sie mit und
 *  verschwanden bei starkem Zoom ganz aus dem Bild. Jetzt haengen sie am
 *  Modal selbst, an der Stelle, die sie bei Zoom 1 neben der Seite haben,
 *  und bleiben dort, egal wie weit gezoomt oder gescrollt wird.
 *  v1.0.21: Abstand Knopf-Seite wieder aus dem gap der Reihe (PdfSeitenknoepfeV1).
 *  v1.0.22: Knopf "100 %" zwischen Verkleinern und Vergroessern: ein Klick
 *  zurueck auf die ganze Seite (Zoom 1). Bei Zoom 1 ausgegraut. Taste 0
 *  tut dasselbe. Wie +/- nur mit Maus (Touch: Doppeltippen, Pinch).
 *  v1.0.23: behoben (alt, auf langsamen Verbindungen sichtbar): kam ein Zoom,
 *  waehrend noch ein Rendern fuer den vorigen Zoom lief, setzte das spaete
 *  Rendern die alte Groesse wieder ein ("100 %" blieb gross), und die
 *  CSS-Skalierung rechnete vom falschen Zoom aus. Jetzt merkt sich das Modal,
 *  welcher Zoom tatsaechlich zu sehen ist (shownZoom), und verwirft ein
 *  Rendern, dessen Zoom inzwischen ueberholt ist.
 *
 *  v1.0.24: Zoom wie im Acrobat (Desktop). "100 %" ist jetzt die
 *  Originalgroesse der PDF (96/72 px je pt, wie der PDF-Viewer von Chrome
 *  und PDF.js), unabhaengig von der Fenstergroesse. Leiste:
 *  [-] [88 % v] [+] [1:1] [Seite einpassen]. Das Prozentfeld oeffnet ein Menue:
 *  Originalgroesse, Seite einpassen, Breite einpassen, 50-300 %.
 *  Intern bleibt `zoom` der Faktor auf "Seite einpassen" (Wisch-, Rand- und
 *  Renderlogik unveraendert); dazu kommt ein Modus (page / width / abs), aus
 *  dem `zoom` bei jedem Rendern neu berechnet wird - so bleibt 100 % beim
 *  Aendern der Fenstergroesse 100 % und "einpassen" passt neu ein.
 *  +/- springen wie im Acrobat auf die naechste Stufe. Tasten: 0 Seite,
 *  1 Originalgroesse, 2 Breite (auch mit Strg/Cmd). Desktop: 25-300 %.
 *  Touch unveraendert (Pinch zwischen Seite einpassen und 4-fach).
 *
 *  v1.0.25: Anfrage-Knopf rechts in der Fussleiste. Nur bei Dokumenten, die
 *  zu einer Reise oder zum Angebot gehoeren (Positivliste in ctaFor()):
 *  - Broschuere auf einer Produktseite -> Overlay zu, Sprung zum Formular
 *    #anfrage-formular derselben Seite.
 *  - Broschuerenkarte auf /jagdreisen -> /anfrage mit Reiseziel und Wildart.
 *  - Katalog und Preisliste im Footer -> /anfrage (dort: Sprung zum Formular).
 *  Gutschein, Widerruf usw. bekommen keinen Knopf. Ein Klick meldet
 *  broschuere_anfrage_klick an den dataLayer, download_klick bleibt wie es ist.
 *  Blaettern bleibt mittig (Desktop) bzw. links (Handy).
 *  v1.0.25 = dieselbe Version, Knopf nur auf *.webflow.io (Staging).
 *  v1.0.26 = Knopf ueberall.
 *
 *  v1.0.27: Knopf groesser und in der Mitte der Leiste, direkt unter der
 *  Broschuere. Das Blaettern steht links, rechts der Satz vom Formular
 *  (ab 900 px die erste Zeile, ab 1024 px beide). Auf dem Handy fuellt der
 *  Knopf den Platz neben dem Blaettern.
 *  v1.0.27 = Knopf nur auf *.webflow.io (Staging). v1.0.28 = ueberall.
 */
(function () {
  'use strict';

  if (window.__wfPdfModal) return;
  window.__wfPdfModal = true;

  var PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
  var LIB = PDFJS + 'legacy/build/pdf.min.mjs';
  var WORKER = PDFJS + 'legacy/build/pdf.worker.min.mjs';

  var MAX_ZOOM = 4;                          /* Touch: relativ zu "Seite einpassen" */
  var MIN_ZOOM = 1;
  var CSS_UNIT = 96 / 72;                    /* 100 % = 1 pt -> 96/72 CSS-px */
  var ABS_MIN = 0.25, ABS_MAX = 3;           /* Desktop, absolut */
  var STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];
  var PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
  var DBL_ZOOM = 2.2;
  var MAX_PIXELS = 9e6;    /* Canvas-Obergrenze; beim Tausch liegen kurz zwei Saetze */
  var SWIPE_PX = 45;      /* Mindestweg auf der Hauptachse */
  var SWIPE_RATIO = 1.3;  /* so viel laenger muss die Hauptachse sein */
  var SPREAD_RE = /(katalog|preisliste)/i;   /* Dateiname entscheidet, kein Markup noetig */
  var SPREAD_MIN_W = 1024;                   /* darunter wird eine Doppelseite unleserlich */
  var ZOOM_HEAD = 2;                         /* Aufloesungsvorrat fuer den Pinch-Zoom */

  var T = {
    de: {
      loading: 'Broschüre wird geladen …',
      fail: 'Die Broschüre kann hier nicht angezeigt werden.',
      openTab: 'In neuem Tab öffnen',
      download: 'Herunterladen',
      share: 'Teilen',
      close: 'Schließen',
      prev: 'Vorherige Seite',
      next: 'Nächste Seite',
      zoomIn: 'Vergrößern',
      zoomOut: 'Verkleinern',
      zoomPct: 'Zoom',
      actual: 'Originalgröße (100 %)',
      fitPage: 'Seite einpassen',
      fitWidth: 'Breite einpassen',
      copied: 'Link kopiert',
      page: 'Seite',
      jump: 'Seite aufrufen',
      twoPage: 'Doppelseite',
      onePage: 'Einzelseite',
      ctaTrip: 'Diese Reise anfragen',
      ctaTripShort: 'Reise anfragen',
      ctaGen: 'Anfrage stellen',
      ctaGenShort: 'Anfrage stellen',
      ctaNote1: 'Unverbindlich \u00b7 Kostenfrei',
      ctaNote2: 'Pers\u00f6nliches Angebot in 2\u20133 Werktagen'
    },
    en: {
      loading: 'Loading brochure …',
      fail: 'This brochure cannot be displayed here.',
      openTab: 'Open in new tab',
      download: 'Download',
      share: 'Share',
      close: 'Close',
      prev: 'Previous page',
      next: 'Next page',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      zoomPct: 'Zoom',
      actual: 'Actual size (100%)',
      fitPage: 'Fit page',
      fitWidth: 'Fit width',
      copied: 'Link copied',
      page: 'Page',
      jump: 'Go to page',
      twoPage: 'Two pages',
      onePage: 'Single page',
      ctaTrip: 'Enquire about this hunt',
      ctaTripShort: 'Enquire',
      ctaGen: 'Send an enquiry',
      ctaGenShort: 'Enquire',
      ctaNote1: 'No obligation \u00b7 Free of charge',
      ctaNote2: 'Personal offer within 2\u20133 working days'
    }
  };

  function lang() {
    var l = (document.documentElement && document.documentElement.lang || '').toLowerCase();
    return l.indexOf('en') === 0 ? 'en' : 'de';
  }
  function t(k) { return T[lang()][k]; }

  /* ---------- State ---------- */
  var el = null;          /* DOM-Referenzen, erst beim ersten Oeffnen gebaut */
  var pdfjsLib = null;
  var libPromise = null;
  var doc = null;
  var loadingTask = null;
  var renderTasks = [];
  var seq = 0;            /* Generationszaehler: alle spaeten Callbacks steigen aus */
  var pageNo = 1;
  var pageCount = 0;
  var zoom = 1;
  var shownZoom = 1;      /* Zoom, dem die angezeigte Canvas-Groesse entspricht */
  var zoomMode = 'page';  /* 'page' | 'width' | 'abs' */
  var zoomAbs = 1;        /* bei 'abs': Massstab, 1 = 100 % */
  var lastFit = 0;        /* Massstab "Seite einpassen" beim letzten Rendern */
  var lastFitW = 0;       /* Massstab "Breite einpassen" */
  var menuOpen = false;
  var curUrl = '';
  var curTitle = '';
  var curFile = '';
  var scrollY = 0;
  var open = false;
  var histPushed = false;
  var rerenderTimer = null;
  var pendingScroll = null;   /* fester Scrollstand, erst nach dem Neurendern */
  var pendingAnchor = null;   /* Zoompunkt, der stehen bleiben soll */
  var spreadDoc = false;   /* darf dieses Dokument ueberhaupt als Doppelseite? */
  var spreadPref = null;   /* null = automatisch, true/false = vom Nutzer gesetzt */
  var jumping = false;     /* Eingabefeld der Fussleiste ist offen */
  var cta = null;          /* { mode: 'form' | 'link', href, trip } oder null */
  /* Nur Staging, bis der Knopf freigegeben ist. Auf der Live-Domain verhaelt
     sich diese Version exakt wie 1.0.24. */
  var CTA_ON = /(\.webflow\.io|^localhost|^127\.0\.0\.1)$/.test(location.hostname);


  /* ---------- Helfer ---------- */
  function isPdfHref(h) { return /\.pdf(\?|#|$)/i.test(h || ''); }

  function fileName(href) {
    var f = href.split('?')[0].split('#')[0].split('/').pop();
    try { f = decodeURIComponent(f); } catch (e) {}
    return f.replace(/^([0-9a-f]{20,}_)+/i, '');
  }

  function titleFrom(a, href) {
    var n = a.querySelector('.broschuere-name, .brosch-t');
    var s = (n ? n.textContent : a.textContent || '').replace(/\s+/g, ' ').trim();
    if (!s || /herunterladen|download/i.test(s)) {
      s = fileName(href).replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
    }
    return s;
  }

  function css() {
    var s = document.createElement('style');
    s.id = 'wf-pdf-css';
    s.textContent = [
      '.wf-pdf-lock{overflow:hidden!important;height:100%!important}',
      '#wf-pdf{position:fixed;inset:0;z-index:2147483000;display:none;flex-direction:column;',
      'background:rgba(33,30,34,.94);opacity:0;transition:opacity .18s ease;',
      'font-family:Raleway,Inter,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}',
      '#wf-pdf.is-on{display:flex;opacity:1}',
      '#wf-pdf-bar{flex:0 0 auto;display:flex;align-items:center;gap:.25rem;',
      'padding:.55rem .6rem;background:rgba(33,30,34,.88);border-bottom:1px solid rgba(245,241,232,.14)}',
      '#wf-pdf-title{flex:1 1 auto;min-width:0;color:#F5F1E8;font-family:Oswald,"Oswald Local",sans-serif;',
      'font-size:.82rem;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;',
      'overflow:hidden;text-overflow:ellipsis;padding-left:.35rem}',
      '#wf-pdf .wf-pdf-btn{flex:0 0 auto;width:2.5rem;height:2.5rem;display:flex;align-items:center;',
      'justify-content:center;border:0;background:transparent;color:#F5F1E8;opacity:.82;cursor:pointer;',
      'border-radius:50%;padding:0;transition:opacity .15s,background .15s}',
      '#wf-pdf .wf-pdf-btn:hover{opacity:1;background:rgba(245,241,232,.1)}',
      '#wf-pdf .wf-pdf-btn:active{background:rgba(245,241,232,.18)}',
      '#wf-pdf .wf-pdf-btn:disabled{opacity:.28;cursor:default;background:transparent}',
      '#wf-pdf .wf-pdf-btn svg{width:1.25rem;height:1.25rem;fill:none;stroke:currentColor;',
      'stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
      '#wf-pdf-prog{position:absolute;left:0;top:0;height:2px;width:100%;opacity:0;',
      'background:linear-gradient(90deg,transparent,#C9A961 45%,#C9A961 55%,transparent);',
      'transform:translateX(-100%);transition:opacity .2s ease}',
      '#wf-pdf-prog.is-on{opacity:1;animation:wf-pdf-slide 1.15s linear infinite}',
      '@keyframes wf-pdf-slide{from{transform:translateX(-100%)}to{transform:translateX(100%)}}',
      '#wf-pdf-view{flex:1 1 auto;overflow:auto;-webkit-overflow-scrolling:touch;',
      'display:flex;touch-action:pan-x pan-y;padding:1rem .5rem}',
      '#wf-pdf-stage{margin:auto;position:relative;display:flex;transform-origin:center center;',
      'box-shadow:0 10px 40px rgba(0,0,0,.5)}',
      '#wf-pdf-canvas,#wf-pdf-canvas2{display:block;background:#fff;max-width:none}',
      '#wf-pdf-canvas2{display:none}',
      /* Bund: sitzt exakt auf der Naht, weil er an der rechten Seite haengt */
      '#wf-pdf-stage.is-spread #wf-pdf-canvas2{border-left:1px dashed rgba(62,53,48,.38)}',
      '#wf-pdf-msg{color:#F5F1E8;text-align:center;font-size:.92rem;line-height:1.7;padding:2rem 1.5rem}',
      '#wf-pdf-msg a{color:#C9A961;text-decoration:underline;display:inline-block;margin-top:.6rem}',
      '#wf-pdf-foot{flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:.5rem;',
      'padding:.5rem .6rem calc(.5rem + env(safe-area-inset-bottom,0px));',
      'background:rgba(33,30,34,.88);border-top:1px solid rgba(245,241,232,.14)}',
      '#wf-pdf-pager{display:flex;align-items:center;justify-content:center;gap:.5rem}',
      /* Anfrage-Knopf in der Mitte. Beide Seitenspalten sind 1fr, darum steht er
         genau unter der Broschuere, egal wie breit Blaettern und Satz sind. */
      '#wf-pdf-foot.has-cta{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:1rem;',
      'padding:.75rem 1rem calc(.75rem + env(safe-area-inset-bottom,0px))}',
      '#wf-pdf-foot.has-cta #wf-pdf-pager{grid-column:1;justify-self:start}',
      '#wf-pdf-cta,#wf-pdf-note{display:none}',
      '#wf-pdf-foot.has-cta #wf-pdf-cta{display:flex;grid-column:2}',
      '#wf-pdf-foot.has-cta #wf-pdf-note{display:block;grid-column:3;justify-self:end;text-align:right;',
      'color:#E6DED2;font-family:"Raleway 500",Raleway,Arial,sans-serif;font-size:.875rem;line-height:1.5}',
      '#wf-pdf-note span{display:block}',
      '@media(max-width:1023px){#wf-pdf-note span+span{display:none}}',
      '#wf-pdf .wf-pdf-cta{display:inline-flex;align-items:center;justify-content:center;gap:.75rem;box-sizing:border-box;',
      'min-height:3.5rem;padding:0 2.25rem;border:1px solid #C9A961;border-radius:2px;background:#C9A961;color:#1F2E25;',
      'font-family:"Raleway 600","Raleway 500",Raleway,Arial,sans-serif;font-weight:400;font-size:1rem;',
      'line-height:1.2;letter-spacing:.06em;text-transform:uppercase;text-decoration:none;white-space:nowrap;cursor:pointer;',
      '-webkit-appearance:none;appearance:none;transition:background-color .15s ease,border-color .15s ease}',
      '#wf-pdf .wf-pdf-cta:hover{background:#D8BC7C;border-color:#D8BC7C}',
      '#wf-pdf .wf-pdf-cta:focus-visible{outline:2px solid #F5F1E8;outline-offset:2px}',
      '#wf-pdf .wf-pdf-cta-s{display:none}',
      /* Der englische Text ist laenger: unter 900 px kein Satz, unter 768 px
         der kurze Knopftext, sonst stoesst der Knopf ans Blaettern. */
      '@media(max-width:899px){#wf-pdf-foot.has-cta #wf-pdf-note{display:none}#wf-pdf .wf-pdf-cta{padding:0 1.5rem}}',
      '@media(max-width:767px){#wf-pdf .wf-pdf-cta-l{display:none}#wf-pdf .wf-pdf-cta-s{display:inline}}',
      /* Niedrige Fenster (Handy quer): Hoehe gehoert der Broschuere */
      '@media(max-height:500px){#wf-pdf-foot.has-cta{padding-top:.4rem;padding-bottom:calc(.4rem + env(safe-area-inset-bottom,0px))}',
      '#wf-pdf .wf-pdf-cta{min-height:2.75rem}}',
      '@media(max-width:680px){#wf-pdf-foot.has-cta{display:flex;justify-content:flex-start;gap:.5rem;',
      'padding:.5rem .6rem calc(.5rem + env(safe-area-inset-bottom,0px))}',
      '#wf-pdf-foot.has-cta #wf-pdf-pager{gap:0;flex:0 0 auto}',
      '#wf-pdf-foot.has-cta #wf-pdf-pageno,#wf-pdf-foot.has-cta #wf-pdf-jump{min-width:3.25rem;width:auto}',
      '#wf-pdf-foot.has-cta #wf-pdf-jump{width:3.75rem}',
      '#wf-pdf-foot.has-cta #wf-pdf-cta{flex:1 1 auto;min-width:0}',
      '#wf-pdf .wf-pdf-cta{flex:1 1 auto;min-width:0;min-height:3.25rem;padding:0 .5rem;gap:.5rem;',
      'font-size:clamp(.75rem,3.7vw,.9375rem);letter-spacing:.04em}}',
      '#wf-pdf-pageno{color:#F5F1E8;font-family:Oswald,"Oswald Local",sans-serif;font-size:.82rem;',
      'letter-spacing:.08em;min-width:4.5rem;opacity:.9;cursor:pointer;',
      /* 44px hohes Tippziel. Die Zahl steht optisch genau wie vorher, nur die
         Flaeche drumherum waechst - die Fussleiste wird dadurch 4px hoeher.
         Die Striche liegen per text-decoration am Text, nicht als border am
         Kasten: sonst haengen sie 24px unter der Zahl. */
      'min-height:2.75rem;display:flex;align-items:center;justify-content:center;',
      '-webkit-text-decoration:underline dashed rgba(201,169,97,.55);',
      'text-decoration:underline dashed rgba(201,169,97,.55);text-underline-offset:4px;',
      '-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}',
      /* Eingabefeld: eigenes Element neben der Zahl, nicht dieselbe Box - so
         kann pager() die Zahl jederzeit schreiben, ohne die Eingabe zu fressen.
         Gleiche Hoehe wie die Zahl, damit die Leiste beim Wechsel nicht springt. */
      /* 16px ist Pflicht, nicht Geschmack: darunter zoomt iOS beim Fokus die
         ganze Seite auf. Absolut in px, damit eine geaenderte Wurzelgroesse
         den Wert nicht wieder unter die Schwelle druecken kann. */
      '#wf-pdf-jump{width:4.5rem;box-sizing:border-box;min-height:2.75rem;',
      'background:rgba(245,241,232,.12);',
      'color:#F5F1E8;font-family:Oswald,"Oswald Local",sans-serif;font-size:16px;',
      'letter-spacing:.08em;text-align:center;padding:.18rem .3rem;',
      'border:1px solid rgba(201,169,97,.6);border-radius:.2rem;outline:none;-webkit-appearance:none}',
      '#wf-pdf-toast{position:fixed;left:50%;bottom:5.5rem;transform:translateX(-50%);z-index:2147483001;',
      'background:#3E3530;color:#F5F1E8;border:1px solid rgba(201,169,97,.5);border-radius:2rem;',
      'padding:.5rem 1.1rem;font-size:.82rem;opacity:0;pointer-events:none;transition:opacity .2s}',
      '#wf-pdf-toast.is-on{opacity:1}',
      '#wf-pdf-row{margin:auto;display:flex;align-items:center;gap:1.75rem}',
      '#wf-pdf-stage{margin:0}',   /* Zentrierung uebernimmt jetzt die Reihe */
      '#wf-pdf .wf-pdf-side{display:none;position:absolute;z-index:2;left:0;top:50%;',
      'width:2.75rem;height:2.75rem;border-radius:50%;',
      /* dunkler als frueher (.55/.85): eingezoomt liegen sie auf weissem Papier */
      'background:rgba(33,30,34,.72);border:1px solid rgba(245,241,232,.22);opacity:.92;',
      'box-shadow:0 2px 10px rgba(0,0,0,.3);',
      'transition:opacity .15s ease,background-color .15s ease}',
      '#wf-pdf .wf-pdf-side svg{width:16px;height:27px;fill:none;stroke:#F5F1E8;stroke-width:2;',
      'stroke-linecap:round;stroke-linejoin:round}',
      '#wf-pdf .wf-pdf-side:hover{opacity:1;background:rgba(33,30,34,.88)}',
      '#wf-pdf .wf-pdf-side:disabled{opacity:.35;background:rgba(33,30,34,.55)}',
      '@media(pointer:fine){#wf-pdf:not(.wf-pdf-1p) .wf-pdf-side{display:flex}}',
      '@media(max-width:600px){#wf-pdf-title{font-size:.72rem}#wf-pdf-view{padding:.5rem .25rem}}',
      /* Zoomgruppe im Stil des Acrobat: - [88 % v] + | 1:1 Seite */
      '#wf-pdf .wf-pdf-pct{width:auto;min-width:4.9rem;padding:0 .5rem 0 .7rem;border-radius:.3rem;gap:.3rem;',
      'font-family:Oswald,"Oswald Local",sans-serif;font-size:.8rem;letter-spacing:.06em;white-space:nowrap;',
      'font-variant-numeric:tabular-nums;border:1px solid rgba(245,241,232,.22);height:2rem;margin:0 .15rem}',
      '#wf-pdf .wf-pdf-pct svg{width:.6rem;height:.6rem;stroke-width:2.2;opacity:.75}',
      '#wf-pdf .wf-pdf-pct[aria-expanded="true"]{background:rgba(245,241,232,.12);opacity:1}',
      '#wf-pdf .wf-pdf-sep{flex:0 0 auto;width:1px;height:1.4rem;background:rgba(245,241,232,.18);margin:0 .35rem}',
      '#wf-pdf .wf-pdf-one{font-family:Oswald,"Oswald Local",sans-serif;font-size:.8rem;letter-spacing:.04em}',
      '#wf-pdf .wf-pdf-btn[aria-pressed="true"]{color:#C9A961;opacity:1;background:rgba(201,169,97,.14)}',
      '#wf-pdf-menu{position:absolute;z-index:3;display:none;min-width:13.5rem;padding:.35rem 0;',
      'background:#2A2629;border:1px solid rgba(245,241,232,.16);border-radius:.35rem;',
      'box-shadow:0 12px 32px rgba(0,0,0,.45)}',
      '#wf-pdf-menu.is-on{display:block}',
      '#wf-pdf-menu button{display:flex;align-items:center;width:100%;border:0;background:transparent;',
      'color:#F5F1E8;font:inherit;font-size:.86rem;text-align:left;padding:.45rem 1rem .45rem 2.1rem;',
      'cursor:pointer;position:relative;white-space:nowrap}',
      '#wf-pdf-menu button:hover,#wf-pdf-menu button:focus-visible{background:rgba(245,241,232,.1);outline:none}',
      '#wf-pdf-menu button[aria-checked="true"]{color:#C9A961}',
      '#wf-pdf-menu button[aria-checked="true"]:before{content:"";position:absolute;left:.9rem;top:50%;',
      'width:.55rem;height:.3rem;border-left:2px solid #C9A961;border-bottom:2px solid #C9A961;',
      'transform:translateY(-70%) rotate(-45deg)}',
      '#wf-pdf-menu .wf-pdf-key{margin-left:auto;padding-left:1.5rem;opacity:.5;font-size:.78rem}',
      '#wf-pdf-menu hr{border:0;border-top:1px solid rgba(245,241,232,.12);margin:.35rem 0}',
      '@media(pointer:coarse){#wf-pdf .wf-pdf-sep,#wf-pdf-menu{display:none!important}}',
      '@media(pointer:coarse){#wf-pdf .wf-pdf-zoom{display:none}}'
    ].join('');
    document.head.appendChild(s);
  }

  function icon(d) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  }

  function build() {
    css();
    var o = document.createElement('div');
    o.id = 'wf-pdf';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.innerHTML =
      '<div id="wf-pdf-prog"></div>' +
      '<div id="wf-pdf-bar">' +
        '<div id="wf-pdf-title"></div>' +
        '<button class="wf-pdf-btn" data-act="spread" style="display:none"></button>' +
        '<button class="wf-pdf-btn wf-pdf-zoom" data-act="out">' + icon('<circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4.4-4.4"/>') + '</button>' +
        '<button class="wf-pdf-btn wf-pdf-zoom wf-pdf-pct" data-act="pct" aria-haspopup="menu" aria-expanded="false">' +
          '<span></span>' + icon('<path d="M5 9l7 7 7-7"/>') + '</button>' +
        '<button class="wf-pdf-btn wf-pdf-zoom" data-act="in">' + icon('<circle cx="11" cy="11" r="7"/><path d="M8 11h6M11 8v6M20 20l-4.4-4.4"/>') + '</button>' +
        '<span class="wf-pdf-sep wf-pdf-zoom"></span>' +
        '<button class="wf-pdf-btn wf-pdf-zoom wf-pdf-one" data-act="actual" aria-pressed="false">1:1</button>' +
        '<button class="wf-pdf-btn wf-pdf-zoom" data-act="fitpage" aria-pressed="false">' +
          icon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="8.5" y="7.5" width="7" height="9" rx=".6"/>') + '</button>' +
        '<span class="wf-pdf-sep wf-pdf-zoom"></span>' +
        '<button class="wf-pdf-btn" data-act="dl">' + icon('<path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 20h16"/>') + '</button>' +
        '<button class="wf-pdf-btn" data-act="share">' + icon('<path d="M12 15V4M8 7.5 12 3.5l4 4M5 13v6.5h14V13"/>') + '</button>' +
        '<button class="wf-pdf-btn" data-act="close">' + icon('<path d="M6 6l12 12M18 6 6 18"/>') + '</button>' +
      '</div>' +
      '<div id="wf-pdf-menu" role="menu"></div>' +
      '<div id="wf-pdf-view"><div id="wf-pdf-row">' +
        '<div id="wf-pdf-stage"><canvas id="wf-pdf-canvas"></canvas>' +
        '<canvas id="wf-pdf-canvas2"></canvas></div>' +
        '</div><div id="wf-pdf-msg"></div></div>' +
      /* Ausserhalb der scrollenden Flaeche: so zoomen und scrollen sie nicht mit */
      '<button class="wf-pdf-btn wf-pdf-side" data-act="prev">' +
        '<svg viewBox="0 0 24 40" aria-hidden="true"><path d="M17 4 6 20l11 16"/></svg></button>' +
      '<button class="wf-pdf-btn wf-pdf-side" data-act="next">' +
        '<svg viewBox="0 0 24 40" aria-hidden="true"><path d="M7 4 18 20 7 36"/></svg></button>' +
      '<div id="wf-pdf-foot">' +
        '<div id="wf-pdf-pager">' +
        '<button class="wf-pdf-btn" data-act="prev">' + icon('<path d="M14.5 5 8 12l6.5 7"/>') + '</button>' +
        '<div id="wf-pdf-pageno" data-act="jump"></div>' +
        '<input id="wf-pdf-jump" type="text" inputmode="numeric" autocomplete="off" ' +
          'spellcheck="false" style="display:none">' +
        '<button class="wf-pdf-btn" data-act="next">' + icon('<path d="M9.5 5 16 12l-6.5 7"/>') + '</button>' +
        '</div>' +
        '<div id="wf-pdf-cta"></div>' +
        '<div id="wf-pdf-note"></div>' +
      '</div>';
    document.body.appendChild(o);

    var toast = document.createElement('div');
    toast.id = 'wf-pdf-toast';
    document.body.appendChild(toast);

    el = {
      root: o,
      bar: o.querySelector('#wf-pdf-bar'),
      title: o.querySelector('#wf-pdf-title'),
      prog: o.querySelector('#wf-pdf-prog'),
      view: o.querySelector('#wf-pdf-view'),
      row: o.querySelector('#wf-pdf-row'),
      sides: o.querySelectorAll('.wf-pdf-side'),
      menu: o.querySelector('#wf-pdf-menu'),
      pct: o.querySelector('[data-act="pct"]'),
      stage: o.querySelector('#wf-pdf-stage'),
      canvas: o.querySelector('#wf-pdf-canvas'),
      canvas2: o.querySelector('#wf-pdf-canvas2'),
      msg: o.querySelector('#wf-pdf-msg'),
      foot: o.querySelector('#wf-pdf-foot'),
      pager: o.querySelector('#wf-pdf-pager'),
      cta: o.querySelector('#wf-pdf-cta'),
      note: o.querySelector('#wf-pdf-note'),
      pageno: o.querySelector('#wf-pdf-pageno'),
      jump: o.querySelector('#wf-pdf-jump'),
      toast: toast
    };
    el.ctx = el.canvas.getContext('2d', { alpha: false });
    el.ctx2 = el.canvas2.getContext('2d', { alpha: false });

    o.addEventListener('click', onUiClick, false);
    o.addEventListener('dblclick', onDblClick, false);
    el.jump.addEventListener('keydown', onJumpKey, false);
    /* true: Wegtippen ist auf dem Handy die einzige Bestaetigung, die es gibt. */
    el.jump.addEventListener('blur', function () { closeJump(true); }, false);
    el.view.addEventListener('wheel', onWheel, { passive: false });
    el.view.addEventListener('touchstart', onTouchStart, { passive: false });
    el.view.addEventListener('touchmove', onTouchMove, { passive: false });
    el.view.addEventListener('touchend', onTouchEnd, false);
    el.view.addEventListener('touchcancel', onTouchCancel, false);
    label();
  }

  function label() {
    var m = { out: 'zoomOut', 'in': 'zoomIn', pct: 'zoomPct', actual: 'actual', fitpage: 'fitPage', dl: 'download', share: 'share', close: 'close', prev: 'prev', next: 'next', jump: 'jump' };
    var b = el.root.querySelectorAll('[data-act]');
    for (var i = 0; i < b.length; i++) {
      var k = m[b[i].getAttribute('data-act')];
      if (k) { b[i].setAttribute('aria-label', t(k)); b[i].setAttribute('title', t(k)); }
    }
  }

  function pctText(a) {
    var n = Math.round(a * 100);
    return lang() === 'en' ? n + '%' : n + '\u00a0%';
  }

  /* Aktueller Massstab (1 = 100 %) */
  function absNow() { return lastFit ? lastFit * zoom / CSS_UNIT : 0; }

  function zoomUi() {
    if (!el) return;
    var a = absNow();
    el.pct.firstChild.textContent = a ? pctText(a) : '';
    var isAct = zoomMode === 'abs' && Math.abs(zoomAbs - 1) < 0.005;
    el.root.querySelector('[data-act="actual"]').setAttribute('aria-pressed', isAct ? 'true' : 'false');
    el.root.querySelector('[data-act="fitpage"]').setAttribute('aria-pressed', zoomMode === 'page' ? 'true' : 'false');
    if (menuOpen) fillMenu();
  }

  /* ---------- Zoom-Menue (Acrobat: Prozentfeld mit Liste) ---------- */
  function fillMenu() {
    var h = '';
    function item(z, text, key, on) {
      h += '<button type="button" role="menuitemradio" data-act="zoomto" data-z="' + z + '" aria-checked="' +
           (on ? 'true' : 'false') + '"><span>' + text + '</span>' +
           (key ? '<span class="wf-pdf-key">' + key + '</span>' : '') + '</button>';
    }
    item('1', t('actual'), '1', zoomMode === 'abs' && Math.abs(zoomAbs - 1) < 0.005);
    item('page', t('fitPage'), '0', zoomMode === 'page');
    item('width', t('fitWidth'), '2', zoomMode === 'width');
    h += '<hr>';
    for (var i = 0; i < PRESETS.length; i++) {
      var z = PRESETS[i];
      if (z === 1) continue;
      item(String(z), pctText(z), '', zoomMode === 'abs' && Math.abs(zoomAbs - z) < 0.005);
    }
    el.menu.innerHTML = h;
  }

  function openMenu() {
    fillMenu();
    var br = el.pct.getBoundingClientRect(), rr = el.root.getBoundingClientRect();
    el.menu.style.top = Math.round(br.bottom - rr.top + 6) + 'px';
    el.menu.classList.add('is-on');
    var w = el.menu.offsetWidth;
    el.menu.style.left = Math.round(Math.min(br.left - rr.left, rr.width - w - 8)) + 'px';
    el.pct.setAttribute('aria-expanded', 'true');
    menuOpen = true;
  }

  function closeMenu() {
    if (!menuOpen) return;
    el.menu.classList.remove('is-on');
    el.pct.setAttribute('aria-expanded', 'false');
    menuOpen = false;
  }

  /* Grenzen fuer den relativen zoom: Touch wie bisher, Desktop absolut */
  function zMin() { return coarse() || !lastFit ? MIN_ZOOM : Math.min(1, ABS_MIN * CSS_UNIT / lastFit); }
  function zMax() { return coarse() || !lastFit ? MAX_ZOOM : Math.max(1, ABS_MAX * CSS_UNIT / lastFit); }

  /* zoom aus dem Modus, mit den Massstaeben des letzten Renderns */
  function modeZoom() {
    if (!lastFit) return zoom;
    if (zoomMode === 'page') return 1;
    if (zoomMode === 'width') return lastFitW / lastFit;
    return zoomAbs * CSS_UNIT / lastFit;
  }

  function setMode(m) {
    if (m === 'page' || m === 'width') zoomMode = m;
    else { zoomMode = 'abs'; zoomAbs = +m; }
    setZoom(modeZoom(), null, null, false, true);
    zoomUi();
  }

  /* +/-: naechste Stufe wie im Acrobat (Desktop); Touch hat keine Knoepfe */
  function step(dir) {
    var a = absNow();
    if (!a || coarse()) { setZoom(dir > 0 ? zoom * 1.35 : zoom / 1.35); return; }
    var next = null;
    for (var i = 0; i < STEPS.length; i++) {
      var s = STEPS[i];
      if (dir > 0 && s > a + 0.005) { next = s; break; }
      if (dir < 0 && s < a - 0.005) next = s;
    }
    if (next == null) return;
    setMode(next);
  }

  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('is-on');
    setTimeout(function () { el.toast.classList.remove('is-on'); }, 1800);
  }

  /* ---------- PDF.js nachladen ---------- */
  function lib() {
    if (libPromise) return libPromise;
    libPromise = new Promise(function (res, rej) {
      var imp;
      try { imp = new Function('u', 'return import(u)'); }
      catch (e) { rej(e); return; }
      try {
        imp(LIB).then(function (m) {
          m.GlobalWorkerOptions.workerSrc = WORKER;
          pdfjsLib = m;
          res(m);
        }, rej);
      } catch (e2) { rej(e2); }
    });
    return libPromise;
  }

  /* ---------- Doppelseite ---------- */
  function roomForSpread() {
    return window.innerWidth >= SPREAD_MIN_W && window.innerWidth > window.innerHeight;
  }

  function spreadNow() {
    if (!spreadDoc || !roomForSpread()) return false;
    return spreadPref === null ? true : spreadPref;
  }

  function leftOf(n) { return n === 1 ? 1 : (n % 2 === 0 ? n : n - 1); }

  function twoUp() { return spreadNow() && pageNo > 1 && pageNo + 1 <= pageCount; }

  function nextPage() { return spreadNow() ? (pageNo === 1 ? 2 : pageNo + 2) : pageNo + 1; }
  function prevPage() { return spreadNow() ? (pageNo <= 2 ? 1 : pageNo - 2) : pageNo - 1; }

  function syncSpread() {
    var btn = el.root.querySelector('[data-act="spread"]');
    if (!btn) return;
    btn.style.display = (spreadDoc && roomForSpread()) ? 'flex' : 'none';
    var on = spreadNow();
    btn.innerHTML = icon(on
      ? '<rect x="6.5" y="4" width="11" height="16" rx="1"/>'
      : '<rect x="3" y="4" width="8" height="16" rx="1"/><rect x="13" y="4" width="8" height="16" rx="1"/>');
    btn.setAttribute('aria-label', t(on ? 'onePage' : 'twoPage'));
    btn.setAttribute('title', t(on ? 'onePage' : 'twoPage'));
    if (on && pageNo > 1) pageNo = leftOf(pageNo);
  }

  /* Seiten des naechsten Schritts vorholen. disableAutoFetch holt die Bytes
     sonst erst beim Rendern, das kostet beim Blaettern sichtbar Zeit. */
  function prefetch() {
    if (!doc) return;
    var ns = spreadNow() ? (pageNo === 1 ? 2 : pageNo + 2) : pageNo + 1;
    var list = [ns];
    if (spreadNow() && ns > 1) list.push(ns + 1);
    for (var i = 0; i < list.length; i++) {
      var k = list[i];
      if (k >= 1 && k <= pageCount) doc.getPage(k)['catch'](function () {});
    }
  }

  function cancelRender() {
    for (var i = 0; i < renderTasks.length; i++) {
      try { renderTasks[i].cancel(); } catch (e) {}
    }
    renderTasks = [];
  }

  /* ---------- Oeffnen / Schliessen ---------- */
  function openUrl(url, title, view, target) {
    if (!el) build();
    cta = target || null;
    curUrl = url;
    curTitle = title;
    curFile = fileName(url);
    spreadPref = null;
    spreadDoc = view === 'spread' ? true : (view === 'single' ? false : SPREAD_RE.test(curFile));
    pageNo = 1;
    zoom = 1;
    zoomMode = 'page';
    pageCount = 0;
    seq++;

    el.title.textContent = title;
    el.root.classList.add('wf-pdf-1p');   /* waehrend des Ladens keine Knoepfe */
    el.canvas.style.display = 'none';
    el.canvas2.style.display = 'none';
    pendingScroll = pendingAnchor = null;
    el.stage.style.transformOrigin = '';
    el.stage.classList.remove('is-spread');
    el.stage.style.transform = '';
    buildCta();
    footVis(false);
    closeJump(false);
    el.pageno.textContent = '';
    msg(t('loading'));
    label();
    syncSpread();

    lockScroll();
    el.root.classList.add('is-on');
    open = true;
    document.addEventListener('keydown', onKey, false);

    if (window.history && history.pushState) {
      try { history.pushState({ wfPdf: 1 }, ''); histPushed = true; } catch (e) { histPushed = false; }
      window.addEventListener('popstate', onPop, false);
    }

    load(seq);
  }

  /* ---------- Anfrage-Knopf (v1.0.25) ---------- */
  function formHere() { return document.getElementById('anfrage-formular'); }

  /* Positivliste: was hier nicht erkannt wird, bekommt keinen Knopf. */
  function ctaFor(a, href) {
    if (!CTA_ON) return null;
    var en = lang() === 'en';
    var page = en ? '/en/enquiry' : '/anfrage';
    if (a.classList.contains('is-broschuere') && formHere()) return { mode: 'form', trip: true };
    if (a.classList.contains('brosch-card') || a.classList.contains('broschuere-link')) {
      var q = [], land = '', wild = '', art = '', box = null, i;
      var src = document.querySelectorAll('.broschuere-data a.broschuere-link');
      for (i = 0; i < src.length && !box; i++) {
        if (src[i].href === a.href) box = src[i].closest('[data-land]');
      }
      if (box) {
        land = box.getAttribute('data-land') || '';
        wild = box.getAttribute('data-wild') || '';
        art = box.getAttribute('data-jagdart') || '';
      } else {
        var eb = a.querySelector('.brosch-eb');
        land = eb ? eb.textContent : '';
      }
      if (land.trim()) q.push('reiseziel=' + encodeURIComponent(land.trim()));
      /* Mehrere Wildarten: das Formular kennt nur eine, also die erste */
      wild = wild.split(',')[0].trim();
      if (wild) q.push('wildart=' + encodeURIComponent(wild));
      /* Nur die reine Drueckjagd: sie stellt im Formular die Jagdart um */
      if (art.trim() === 'Dr\u00fcckjagd') q.push('jagdart=' + encodeURIComponent('Dr\u00fcckjagd'));
      return { mode: 'link', trip: true, href: page + (q.length ? '?' + q.join('&') : '') };
    }
    if (SPREAD_RE.test(fileName(href))) {
      if (location.pathname.replace(/\/$/, '') === page && formHere()) return { mode: 'form', trip: false };
      return { mode: 'link', trip: false, href: page };
    }
    return null;
  }

  function buildCta() {
    el.foot.classList.toggle('has-cta', !!cta);
    el.cta.textContent = '';
    el.note.textContent = '';
    if (!cta) return;
    /* Sprung auf derselben Seite als <button>: ein Link mit # wuerde den
       Webflow-Scroller ausloesen, waehrend die Seite noch gesperrt ist. */
    var b = document.createElement(cta.mode === 'link' ? 'a' : 'button');
    b.className = 'wf-pdf-cta';
    if (cta.mode === 'link') b.setAttribute('href', cta.href);
    else b.type = 'button';
    var k = cta.trip ? 'ctaTrip' : 'ctaGen';
    var l = document.createElement('span'), s = document.createElement('span');
    l.className = 'wf-pdf-cta-l'; l.textContent = t(k);
    s.className = 'wf-pdf-cta-s'; s.textContent = t(k + 'Short');
    var p = document.createElement('span');
    p.setAttribute('aria-hidden', 'true'); p.textContent = '\u2192';
    b.appendChild(l); b.appendChild(s); b.appendChild(p);
    b.addEventListener('click', onCta, false);
    el.cta.appendChild(b);
    for (var i = 1; i < 3; i++) {
      var z = document.createElement('span');
      z.textContent = t('ctaNote' + i);
      el.note.appendChild(z);
    }
  }

  /* Ohne Knopf wie bisher: die ganze Leiste verschwindet. Mit Knopf bleibt sie
     stehen (auch beim Laden und bei einseitigen PDFs), nur das Blaettern fehlt. */
  function footVis(on) {
    el.foot.style.visibility = on || cta ? 'visible' : 'hidden';
    el.pager.style.visibility = on ? '' : 'hidden';
  }

  function onCta(e) {
    var c = cta;
    if (!c) return;
    try {
      (window.dataLayer = window.dataLayer || []).push({
        event: 'broschuere_anfrage_klick', file_name: curFile,
        download_name: curTitle, ziel: c.mode === 'form' ? 'formular' : 'anfrage'
      });
    } catch (x) {}
    if (c.mode === 'link') {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   /* neuer Tab */
      e.preventDefault();
      /* e.currentTarget.href statt c.href: QuelleLinksV1 haengt beim Klick die
         Herkunft an. replace() ersetzt unseren eigenen History-Eintrag, sonst
         braeuchte es danach zweimal "Zurueck". */
      var url = e.currentTarget.href;
      if (histPushed) location.replace(url); else location.assign(url);
      return;
    }
    closeThen(toForm);
  }

  /* close() geht per history.back() zurueck, und der Browser stellt danach die
     alte Scrollposition wieder her. Erst danach darf gesprungen werden. */
  function closeThen(fn) {
    var wait = histPushed, done = false;
    function run() {
      if (done) return;
      done = true;
      window.removeEventListener('popstate', run, false);
      setTimeout(fn, 30);
    }
    if (wait) { window.addEventListener('popstate', run, false); setTimeout(run, 500); }
    close();
    if (!wait) run();
  }

  function toForm() {
    var f = formHere();
    if (!f) return;
    var touched = false, ev = ['wheel', 'touchstart', 'keydown', 'mousedown'], i;
    function stop() { touched = true; }
    for (i = 0; i < ev.length; i++) window.addEventListener(ev[i], stop, { passive: true, once: true });
    function align() {
      if (touched || open) return;
      var m = parseFloat(getComputedStyle(f).scrollMarginTop) || 0;
      var d = f.getBoundingClientRect().top - m;
      if (Math.abs(d) < 3) return;
      window.scrollTo({ top: (window.pageYOffset || 0) + d, left: 0, behavior: 'instant' });
    }
    align();
    /* Nachziehen, falls Bilder darueber erst jetzt laden und die Seite waechst */
    setTimeout(align, 250); setTimeout(align, 800); setTimeout(align, 1600);
    if (!f.hasAttribute('tabindex')) { f.setAttribute('tabindex', '-1'); f.style.outline = 'none'; }
    try { f.focus({ preventScroll: true }); } catch (x) {}
  }

  /* Eigene Range-Quelle fuer PDF.js (v1.0.18). Liefert einen
     PDFDataRangeTransport oder wirft, dann laedt PDF.js wie bisher per URL. */
  var CHUNK = 65536;                      /* = rangeChunkSize von PDF.js */
  function rangeSource(p, url) {
    if (!window.fetch || !p.PDFDataRangeTransport) return Promise.reject(0);
    function part(b, e) {
      return fetch(url, { headers: { Range: 'bytes=' + b + '-' + (e - 1) } }).then(function (r) {
        if (r.status !== 206) throw new Error('range ' + r.status);
        return r.arrayBuffer();
      });
    }
    return fetch(url, { method: 'HEAD' }).then(function (r) {
      var len = +r.headers.get('content-length');
      if (!r.ok || !(len > 2 * CHUNK)) throw 0;
      return part(0, CHUNK).then(function (buf) {
        if (buf.byteLength !== CHUNK) throw 0;
        var t = new p.PDFDataRangeTransport(len, new Uint8Array(buf));
        t.requestDataRange = function (b, e) {
          part(b, e).then(function (ab) { t.onDataRange(b, new Uint8Array(ab)); })['catch'](function (err) {
            if (window.console) console.warn('[pdf-modal] range', err);
          });
        };
        return t;
      });
    });
  }

  function load(my) {
    lib().then(function (p) {
      if (my !== seq) return;
      busy(true);
      return rangeSource(p, curUrl).then(null, function () { return null; }).then(function (t) {
        if (my !== seq) return;
        var o = {
          isEvalSupported: false,           /* Gegenmassnahme zu CVE-2024-4367 */
          disableStream: true,              /* nicht die ganze Datei streamen ... */
          disableAutoFetch: true,           /* ... sondern nur die Bytes der Seite */
          cMapUrl: PDFJS + 'cmaps/',
          cMapPacked: true,
          standardFontDataUrl: PDFJS + 'standard_fonts/'
        };
        if (t) o.range = t; else o.url = curUrl;
        loadingTask = p.getDocument(o);
        return loadingTask.promise;
      });
    }).then(function (d) {
      if (my !== seq || !d) return;
      doc = d;
      pageCount = d.numPages;
      msg('');
      el.canvas.style.display = 'block';
      footVis(pageCount > 1);
      el.root.classList.toggle('wf-pdf-1p', pageCount <= 1);
      render(my);
    })['catch'](function (e) {
      if (my !== seq) return;
      busy(false);
      fail();
      if (window.console) console.warn('[pdf-modal]', e);
    });
  }

  /* Unbestimmter Balken: beim Range-Laden weiss niemand, wie viel noch fehlt.
     Laeuft auch beim Blaettern, weil jede Seite ihre Bytes selbst holt. */
  function busy(on) {
    if (!el) return;
    el.prog.classList.toggle('is-on', !!on);
  }

  function msg(text) {
    el.msg.textContent = text || '';
    el.msg.style.display = text ? 'block' : 'none';
  }

  function fail() {
    el.canvas.style.display = 'none';
    el.msg.innerHTML = '';
    el.msg.style.display = 'block';
    el.msg.appendChild(document.createTextNode(t('fail')));
    el.msg.appendChild(document.createElement('br'));
    var a = document.createElement('a');
    a.href = curUrl;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = t('openTab');
    el.msg.appendChild(a);
  }

  function close() {
    if (!open) return;
    open = false;
    closeMenu();
    seq++;
    cancelRender();
    if (loadingTask) { try { loadingTask.destroy(); } catch (e) {} loadingTask = null; }
    if (doc) { try { doc.destroy(); } catch (e) {} doc = null; }
    el.canvas.width = el.canvas.height = 0;
    el.canvas2.width = el.canvas2.height = 0;
    busy(false);
    closeJump(false);
    el.root.classList.remove('is-on');
    document.removeEventListener('keydown', onKey, false);
    window.removeEventListener('popstate', onPop, false);
    unlockScroll();
    if (histPushed) {
      histPushed = false;
      try { history.back(); } catch (e) {}
    }
  }

  function onPop() {
    histPushed = false;
    close();
  }

  function lockScroll() {
    scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    var h = document.documentElement;
    if (!h.classList.contains('wf-pdf-lock')) h.classList.add('wf-pdf-lock');
    document.body.style.position = 'fixed';
    document.body.style.top = (-scrollY) + 'px';
    document.body.style.left = '0';
    document.body.style.right = '0';
  }

  function unlockScroll() {
    var h = document.documentElement;
    if (h.classList.contains('wf-pdf-lock')) h.classList.remove('wf-pdf-lock');
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    window.scrollTo(0, scrollY);
  }

  /* ---------- Rendern ---------- */
  function coarse() {
    return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  /* Reicht die vorhandene Bitmap fuer den neuen Zoom? Dann nur die CSS-Groesse
     anpassen: sofort, scharf, ohne Rendern und ohne Tausch. Genau dafuer ist
     der Vorrat da. Pruefen und Anwenden sind getrennt - sonst muesste man die
     Dehnung schon entfernen, bevor feststeht, ob es ohne Rendern geht. */
  function canResize(r) {
    if (!doc || !el.canvas.width) return false;
    var need = Math.min(window.devicePixelRatio || 1, 2);
    var cvs = [el.canvas, el.canvas2];
    var any = false;
    for (var i = 0; i < cvs.length; i++) {
      var c = cvs[i];
      if (!c.width || c.style.display === 'none') continue;
      var w = parseFloat(c.style.width) * r;
      if (!w || c.width / w < need - 0.01) return false;
      any = true;
    }
    return any;
  }

  function doResize(r) {
    var cvs = [el.canvas, el.canvas2];
    for (var i = 0; i < cvs.length; i++) {
      var c = cvs[i];
      if (!c.width || c.style.display === 'none') continue;
      c.style.width = Math.round(parseFloat(c.style.width) * r) + 'px';
      c.style.height = Math.round(parseFloat(c.style.height) * r) + 'px';
    }
  }

  /* Zoompunkt als Anteil der Buehne merken. Anteile bleiben unter gleichmaessiger
     Skalierung gueltig, die Dehnung vom Pinch stoert die Messung also nicht. */
  function anchorOf(ax, ay) {
    var sr = el.stage.getBoundingClientRect();
    var vr = el.view.getBoundingClientRect();
    if (!sr.width || !sr.height) return null;
    return { fx: (vr.left + ax - sr.left) / sr.width,
             fy: (vr.top + ay - sr.top) / sr.height, ax: ax, ay: ay };
  }

  /* Nach dem Umbau nachmessen und die Differenz wegscrollen. Das braucht die
     Zentrierung nicht zu kennen - sie steckt im gemessenen Rechteck. */
  function applyAnchor(a) {
    if (!a) return;
    var sr = el.stage.getBoundingClientRect();
    var vr = el.view.getBoundingClientRect();
    el.view.scrollLeft = Math.max(0, el.view.scrollLeft + (sr.left + a.fx * sr.width) - (vr.left + a.ax));
    el.view.scrollTop = Math.max(0, el.view.scrollTop + (sr.top + a.fy * sr.height) - (vr.top + a.ay));
  }

  /* Platz der beiden Seitenknoepfe samt Abstand. Der Abstand ist weiter der
     gap der Reihe (1.75rem, PdfSeitenknoepfeV1 setzt 2rem), damit Overrides
     wie bisher greifen. 0, wenn die Knoepfe ausgeblendet sind. */
  function sideGap() {
    var g = parseFloat(window.getComputedStyle(el.row).columnGap);
    return g > 0 ? g : 28;
  }
  function sideSpace() {
    var w = el.sides[0].offsetWidth;
    return w ? 2 * (w + sideGap()) : 0;
  }

  /* Knoepfe dorthin, wo sie bei Zoom 1 neben der Seite stehen. Gemessen an
     offsetWidth/-Height der Ansicht, damit eine beim Zoomen auftauchende
     Scrollleiste sie nicht verschiebt. Nie ueber den Fensterrand hinaus. */
  function placeSides(pageW) {
    var w = el.sides[0].offsetWidth;
    if (!w) return;
    var h = el.sides[0].offsetHeight, gap = sideGap();
    var vw = el.view.offsetWidth, vl = el.view.offsetLeft;
    var cx = vl + vw / 2;
    var top = Math.round(el.view.offsetTop + el.view.offsetHeight / 2 - h / 2);
    var min = vl + 8, max = vl + vw - w - 8;
    var lx = Math.round(Math.min(max, Math.max(min, cx - pageW / 2 - gap - w)));
    var rx = Math.round(Math.min(max, Math.max(min, cx + pageW / 2 + gap)));
    el.sides[0].style.left = lx + 'px';
    el.sides[1].style.left = rx + 'px';
    el.sides[0].style.top = el.sides[1].style.top = top + 'px';
  }

  function fitScale(vp1, cols) {
    cols = cols || 1;
    /* Die Knoepfe stehen neben der Seite, ihr Platz gehoert nicht zur Seite -
       sonst waechst die Doppelseite in einem knappen Fenster in den
       Querscroll hinein. Bei ausgeblendeten Knoepfen ist die Differenz 0. */
    var side = sideSpace();
    /* offset statt client: eine Scrollleiste, die erst beim Zoomen kommt,
       darf die Grundgroesse (und damit die Knopfposition) nicht verschieben. */
    var availW = el.view.offsetWidth - 16 - side;
    var availH = el.view.offsetHeight - 32;
    if (availW < 80 || availH < 80) return 1;
    /* Immer die ganze Seite, auch einseitig. Auf Breite fuellen sah auf dem
       Telefon im Hochformat gleich aus - dort ist die Breite ohnehin der
       engere Wert - liess die Seite auf Tablets und im Querformat aber weit
       ueber den Bildrand hinauslaufen. */
    var byW = availW / (vp1.width * cols);
    lastFitW = byW;
    return Math.min(byW, availH / vp1.height);
  }

  function render(my) {
    if (!doc || my !== seq) return;
    cancelRender();
    busy(true);
    var n = pageNo;
    var nums = twoUp() ? [n, n + 1] : [n];
    var jobs = [];
    for (var j = 0; j < nums.length; j++) jobs.push(doc.getPage(nums[j]));

    Promise.all(jobs).then(function (pages) {
      if (my !== seq || n !== pageNo) return;
      var vp1 = pages[0].getViewport({ scale: 1 });
      var cols = pages.length;
      var fit = fitScale(vp1, cols);
      placeSides(vp1.width * fit * cols);
      lastFit = fit;
      /* Modus in den relativen zoom umrechnen: so bleibt 100 % beim
         Aendern der Fenstergroesse 100 %, "einpassen" passt neu ein. */
      zoom = Math.max(zMin(), Math.min(zMax(), modeZoom()));
      zoomUi();
      var zAt = zoom;
      var scale = fit * zAt;
      /* Auf Touch mit Vorrat rendern, damit Pinch-Zoom ohne Neurendern scharf
         bleibt. Auf dem Desktop bringt das nichts: dort aendert der Zoom die
         Layoutgroesse, das laesst sich nicht wegpuffern. */
      var ss = Math.min(window.devicePixelRatio || 1, 2) * (coarse() ? ZOOM_HEAD : 1);
      /* Pixelbudget gilt fuer die ganze Buehne, nicht je Canvas - sonst
         sprengt die Doppelseite auf Retina den iOS-Canvasspeicher. */
      var w = vp1.width * scale * cols, h = vp1.height * scale;
      if (w * h * ss * ss > MAX_PIXELS) ss = Math.max(1, Math.sqrt(MAX_PIXELS / (w * h)));
      /* Abseits rendern. Das alte Bild bleibt stehen - notfalls gedehnt vom
         Pinch - bis das neue vollstaendig da ist. */
      var offs = [];
      var sizes = [];
      var proms = [];
      for (var i = 0; i < cols; i++) {
        var vp = pages[i].getViewport({ scale: scale * ss });
        var off = document.createElement('canvas');
        off.width = Math.max(1, Math.floor(vp.width));
        off.height = Math.max(1, Math.floor(vp.height));
        offs.push(off);
        sizes.push({ w: Math.floor(vp.width / ss), h: Math.floor(vp.height / ss) });
        var task = pages[i].render({
          canvasContext: off.getContext('2d', { alpha: false }),
          viewport: vp
        });
        renderTasks.push(task);
        proms.push(task.promise);
      }

      return Promise.all(proms).then(function () {
        if (my !== seq || n !== pageNo) return;
        /* Zoom hat sich waehrenddessen geaendert (per CSS schon umgesetzt):
           dieses Bild ist veraltet, nicht einsetzen. */
        if (zAt !== zoom) {
          for (var q = 0; q < offs.length; q++) offs[q].width = offs[q].height = 0;
          return;
        }
        shownZoom = zAt;
        /* Ein einziger synchroner Block: Dehnung weg, neue Groessen, Bild
           eingesetzt, Scrollstand gesetzt. Der Browser malt nichts dazwischen,
           deshalb gibt es kein Leerbild. */
        el.stage.style.transform = '';
        el.stage.style.transformOrigin = '';
        el.stage.classList.toggle('is-spread', cols > 1);

        var cvs = [el.canvas, el.canvas2];
        for (var j = 0; j < cvs.length; j++) {
          if (j >= cols) {
            cvs[j].style.display = 'none';
            cvs[j].width = cvs[j].height = 0;
            continue;
          }
          cvs[j].width = offs[j].width;
          cvs[j].height = offs[j].height;
          cvs[j].style.width = sizes[j].w + 'px';
          cvs[j].style.height = sizes[j].h + 'px';
          cvs[j].style.display = 'block';
          (j === 0 ? el.ctx : el.ctx2).drawImage(offs[j], 0, 0);
          offs[j].width = offs[j].height = 0;    /* Speicher sofort zurueckgeben */
        }
        /* Erst jetzt ist der Scrollbereich gross genug, dass der gemerkte
           Stand nicht am alten Maximum gekappt wird. */
        if (pendingScroll) {
          el.view.scrollLeft = Math.max(0, pendingScroll.left);
          el.view.scrollTop = Math.max(0, pendingScroll.top);
          pendingScroll = null;
        } else if (pendingAnchor) {
          applyAnchor(pendingAnchor);
        }
        pendingAnchor = null;
      });
    }).then(function () {
      if (my !== seq) return;
      renderTasks = [];
      busy(false);
      pager();
      prefetch();
    })['catch'](function (e) {
      if (e && e.name === 'RenderingCancelledException') return;
      if (my !== seq) return;
      busy(false);
      if (window.console) console.warn('[pdf-modal] render', e);
    });
  }

  function pager() {
    el.pageno.textContent = (twoUp() ? pageNo + '\u2013' + (pageNo + 1) : pageNo) + ' / ' + pageCount;
    /* Fussleiste und Seitenknoepfe tragen dieselben data-act-Werte - alle
       gleichschalten, sonst bleibt ein Paar aktiv, das nichts mehr tut. */
    var ps = el.root.querySelectorAll('[data-act="prev"]');
    var ns = el.root.querySelectorAll('[data-act="next"]');
    var i;
    for (i = 0; i < ps.length; i++) ps[i].disabled = pageNo <= 1;
    for (i = 0; i < ns.length; i++) ns[i].disabled = nextPage() > pageCount;
    zoomUi();
  }

  function goTo(n) {
    if (!doc || !pageCount) return;
    n = Math.round(n);
    if (!isFinite(n)) return;
    if (n < 1) n = 1;
    if (n > pageCount) n = pageCount;
    /* Im Doppelseitenmodus gibt es nur linke Seiten: 57 landet auf 56|57. */
    if (spreadNow() && n > 1) n = leftOf(n);
    if (n === pageNo) return;
    pageNo = n;
    /* Seit 1.0.19 bleibt der Zoom beim Blaettern stehen; die neue Seite
       beginnt oben links. Nicht sofort auf 0 springen: die alte Seite steht
       noch, bis die neue fertig ist - sie wuerde sonst vor dem Wechsel
       wegrucken. */
    pendingScroll = { left: 0, top: 0 };
    pendingAnchor = null;
    render(seq);
  }

  function go(d) {
    if (!doc) return;
    var n = d > 0 ? nextPage() : prevPage();
    if (n < 1 || n > pageCount) return;
    goTo(n);
  }

  /* ---------- Seite direkt aufrufen ---------- */
  function openJump() {
    if (!doc || !pageCount || jumping) return;
    jumping = true;
    el.jump.value = '';
    el.jump.placeholder = String(pageNo);
    el.jump.setAttribute('aria-label', t('jump'));
    el.pageno.style.display = 'none';
    el.jump.style.display = 'block';
    try { el.jump.focus(); } catch (e) {}
  }

  /* commit=true springt, sofern etwas Sinnvolles im Feld steht: Enter und
     Fokusverlust. commit=false bricht nur ab: Escape und das Aufraeumen beim
     Oeffnen/Schliessen des Overlays. */
  function closeJump(commit) {
    if (!jumping) return;
    var v = el.jump.value;
    jumping = false;
    el.jump.style.display = 'none';
    el.pageno.style.display = '';
    pager();
    if (!commit) return;
    var n = parseInt(v, 10);
    if (!/^\s*\d+\s*$/.test(v) || isNaN(n)) return;   /* Unsinn: nicht springen */
    goTo(n);
  }

  function onJumpKey(e) {
    var k = e.key;
    if (k === 'Enter') { e.preventDefault(); closeJump(true); }
    else if (k === 'Escape') { e.preventDefault(); closeJump(false); }
  }

  function setZoom(z, ax, ay, now, keepMode) {
    z = Math.max(zMin(), Math.min(zMax(), z));
    /* Freies Zoomen (Knopf, Rad, Pinch, Doppelklick) = fester Massstab */
    if (!keepMode && lastFit) { zoomMode = 'abs'; zoomAbs = lastFit * z / CSS_UNIT; }
    if (Math.abs(z - zoom) < 0.005) {
      if (now) { el.stage.style.transform = ''; el.stage.style.transformOrigin = ''; }
      zoomUi();
      return;
    }
    zoom = z;
    zoomUi();
    /* Verhaeltnis zur tatsaechlich gezeigten Groesse, nicht zum letzten
       Zielwert - der kann noch im Rendern stecken. */
    var r = z / shownZoom;
    var cx = (ax == null ? el.view.clientWidth / 2 : ax);
    var cy = (ay == null ? el.view.clientHeight / 2 : ay);
    var anchor = anchorOf(cx, cy);

    /* Deckt der Vorrat den neuen Zoom, ist alles in diesem Block erledigt -
       synchron, also malt der Browser nichts Halbfertiges dazwischen. */
    if (canResize(r)) {
      el.stage.style.transform = '';
      el.stage.style.transformOrigin = '';
      doResize(r);
      shownZoom = z;
      applyAnchor(anchor);
      pendingScroll = pendingAnchor = null;
      clearTimeout(rerenderTimer);
      return;
    }

    /* Sonst neu rendern. Ausgeglichen wird NICHT hier: die Buehne hat noch die
       alte Groesse, der Browser wuerde den Scrollwert am alten Maximum kappen. */
    pendingAnchor = anchor;
    pendingScroll = null;
    clearTimeout(rerenderTimer);
    rerenderTimer = setTimeout(function () { render(seq); }, now ? 0 : 90);
  }

  /* ---------- Download / Teilen ---------- */
  function download() {
    function fallback() { window.open(curUrl, '_blank', 'noopener'); }
    if (!doc || !doc.getData) return fallback();
    doc.getData().then(function (data) {
      var blob = new Blob([data], { type: 'application/pdf' });
      var u = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = u;
      a.download = curFile || 'broschuere.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    })['catch'](fallback);
  }

  function share() {
    var data = { title: curTitle || document.title, url: curUrl };
    if (navigator.share) {
      navigator.share(data)['catch'](function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(curUrl).then(function () { toast(t('copied')); },
        function () { window.open(curUrl, '_blank', 'noopener'); });
      return;
    }
    window.open(curUrl, '_blank', 'noopener');
  }

  /* ---------- Events ---------- */
  function onUiClick(e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    /* Offenes Menue: jeder Klick ausserhalb schliesst nur das Menue */
    if (menuOpen && !(b && (b.getAttribute('data-act') === 'zoomto' || b === el.pct))) {
      closeMenu();
      if (!b) return;
    }
    if (!b) {
      /* Klick auf den Hintergrund schliesst, Klick auf die Seite nicht */
      if (e.target === el.view || e.target === el.root || e.target === el.row) close();
      return;
    }
    e.preventDefault();
    var a = b.getAttribute('data-act');
    if (a === 'close') close();
    else if (a === 'prev') go(-1);
    else if (a === 'next') go(1);
    else if (a === 'in') step(1);
    else if (a === 'out') step(-1);
    else if (a === 'pct') { if (menuOpen) closeMenu(); else openMenu(); }
    else if (a === 'zoomto') { closeMenu(); setMode(b.getAttribute('data-z')); }
    else if (a === 'actual') setMode(1);
    else if (a === 'fitpage') setMode('page');
    else if (a === 'jump') openJump();
    else if (a === 'dl') download();
    else if (a === 'share') share();
    else if (a === 'spread') {
      spreadPref = !spreadNow();
      if (spreadPref && pageNo > 1) pageNo = leftOf(pageNo);
      zoom = 1;
      zoomMode = 'page';
      syncSpread();
      render(seq);
    }
  }

  function onDblClick(e) {
    if (!el.stage.contains(e.target)) return;
    e.preventDefault();
    var r = el.view.getBoundingClientRect();
    if (zoomMode !== 'page') { zoomMode = 'page'; setZoom(1, e.clientX - r.left, e.clientY - r.top, false, true); zoomUi(); }
    else setZoom(DBL_ZOOM, e.clientX - r.left, e.clientY - r.top);
  }

  function onWheel(e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    var r = el.view.getBoundingClientRect();
    setZoom(zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX - r.left, e.clientY - r.top);
  }

  function onKey(e) {
    if (!open) return;
    /* Waehrend der Eingabe hat das Feld Vorrang: Escape bricht nur die Eingabe
       ab, Pfeile gehoeren dem Cursor. Die zweite Bedingung faengt den Moment
       ab, in dem closeJump() das Flag schon zurueckgesetzt hat, die Taste aber
       noch hochblubbert - sonst schliesst dasselbe Escape gleich das Overlay. */
    if (jumping || (el.jump && e.target === el.jump)) return;
    var k = e.key;
    if (k === 'Escape') { e.preventDefault(); if (menuOpen) closeMenu(); else close(); }
    else if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); go(1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(-1); }
    else if (k === '+' || k === '=') { e.preventDefault(); step(1); }
    else if (k === '-') { e.preventDefault(); step(-1); }
    else if (k === '0') { e.preventDefault(); setMode('page'); }
    else if (k === '1') { e.preventDefault(); setMode(1); }
    else if (k === '2') { e.preventDefault(); setMode('width'); }
  }

  /* Touch: 2 Finger = Pinch (Live-Transform, danach scharf neu rendern),
     1 Finger bei Zoom 1 = wischen blaettert - seitwaerts immer, hoch/runter
     nur wenn nichts zu scrollen ist. */
  var tState = null;

  /* Scrollt die Ansicht ueberhaupt vertikal? Wenn ja, gehoert die Geste dem
     Scrollen und nicht dem Blaettern. */
  function scrollable() {
    return el.view.scrollHeight - el.view.clientHeight > 4;
  }

  function dist(a, b) {
    var dx = a.clientX - b.clientX, dy = a.clientY - b.clientY;
    return Math.sqrt(dx * dx + dy * dy) || 1;
  }

  function onTouchStart(e) {
    if (e.touches.length === 2) {
      e.preventDefault();
      var sr = el.stage.getBoundingClientRect();
      var vr = el.view.getBoundingClientRect();
      var mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      var my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      /* Ursprung auf die Fingermitte legen. Vorher lag er in der Buehnenmitte,
         dadurch wanderte das Bild waehrend der Geste unter den Fingern weg. */
      el.stage.style.transformOrigin = (mx - sr.left) + 'px ' + (my - sr.top) + 'px';
      tState = { mode: 'pinch', d0: dist(e.touches[0], e.touches[1]), k: 1,
                 ax: mx - vr.left, ay: my - vr.top };
    } else if (e.touches.length === 1) {
      var v = el.view;
      tState = { mode: 'swipe', x: e.touches[0].clientX, y: e.touches[0].clientY,
                 lx: e.touches[0].clientX, ly: e.touches[0].clientY,
                 /* Lage beim Ansetzen - nur wer schon am Rand steht, blaettert
                    eingezoomt ueber den Rand hinaus */
                 atL: v.scrollLeft <= 2,
                 atR: v.scrollLeft >= v.scrollWidth - v.clientWidth - 2,
                 atT: v.scrollTop <= 2,
                 atB: v.scrollTop >= v.scrollHeight - v.clientHeight - 2 };
    }
  }

  function onTouchMove(e) {
    if (!tState) return;
    if (tState.mode === 'pinch' && e.touches.length === 2) {
      e.preventDefault();
      var k = dist(e.touches[0], e.touches[1]) / tState.d0;
      k = Math.max(zMin() / zoom, Math.min(zMax() / zoom, k));
      tState.k = k;
      el.stage.style.transform = 'scale(' + k + ')';
    } else if (tState.mode === 'swipe' && e.touches.length === 1) {
      /* Letzte Position mitschreiben - bei touchcancel liefert der Browser
         keine brauchbaren Koordinaten mehr. */
      tState.lx = e.touches[0].clientX;
      tState.ly = e.touches[0].clientY;
    }
  }

  /* Der Daumen wischt im Bogen. Eine feste Obergrenze auf der Nebenachse
     verwirft zu viele echte Gesten - entscheidend ist, welche Achse deutlich
     laenger ist. Diagonales bleibt damit weiter wirkungslos. */
  function endSwipe(x, y) {
    var dx = x - tState.x, dy = y - tState.y;
    var ax = Math.abs(dx), ay = Math.abs(dy);
    var horiz = ax > SWIPE_PX && ax >= ay * SWIPE_RATIO;
    var vert = ay > SWIPE_PX && ay >= ax * SWIPE_RATIO;
    if (zoom > 1.05) {
      /* Eingezoomt gehoert die Geste dem Scrollen. Blaettern nur ueber einen
         Rand hinaus, an dem man beim Ansetzen schon stand. */
      if (horiz && dx < 0 && tState.atR) go(1);
      else if (horiz && dx > 0 && tState.atL) go(-1);
      else if (vert && dy < 0 && tState.atB) go(1);
      else if (vert && dy > 0 && tState.atT) go(-1);
      return;
    }
    if (horiz) go(dx < 0 ? 1 : -1);
    else if (vert && !scrollable()) go(dy < 0 ? 1 : -1);
  }

  function onTouchEnd(e) {
    if (!tState) return;
    if (tState.mode === 'pinch') {
      var k = tState.k, ax = tState.ax, ay = tState.ay;
      tState = null;
      /* Transform bleibt stehen, bis das scharfe Rendering da ist. Frueher
         wurde hier zurueckgesetzt - das Bild schrumpfte auf die alte Groesse
         und sprang kurz darauf wieder hoch. */
      if (Math.abs(k - 1) > 0.02) {
        setZoom(zoom * k, ax, ay, true);
      } else {
        el.stage.style.transform = '';
        el.stage.style.transformOrigin = '';
      }
      return;
    }
    if (tState.mode === 'swipe') {
      var ct = (e.changedTouches && e.changedTouches.length === 1) ? e.changedTouches[0] : null;
      endSwipe(ct ? ct.clientX : tState.lx, ct ? ct.clientY : tState.ly);
    }
    tState = null;
  }

  /* Bricht der Browser die Geste ab (Systemgeste, Scrollversuch), kommt kein
     touchend - ohne das hier verfaellt der Wisch stillschweigend. */
  function onTouchCancel() {
    if (!tState) return;
    if (tState.mode === 'pinch') {
      el.stage.style.transform = '';
      el.stage.style.transformOrigin = '';
    } else if (tState.mode === 'swipe') {
      endSwipe(tState.lx, tState.ly);
    }
    tState = null;
  }

  window.addEventListener('resize', function () {
    if (!open || !doc) return;
    clearTimeout(rerenderTimer);
    rerenderTimer = setTimeout(function () { syncSpread(); render(seq); }, 180);
  }, false);

  /* ---------- Klick-Delegation (Bubble-Phase!) ---------- */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('data-no-pdf-modal')) return;
    var href = a.getAttribute('href') || '';
    if (!isPdfHref(href)) return;
    if (!('Promise' in window) || !document.body.closest) return;   /* zu alt: Neuer Tab bleibt */
    e.preventDefault();
    openUrl(a.href, titleFrom(a, href), a.getAttribute('data-pdf-view'), ctaFor(a, href));
  }, false);
})();
