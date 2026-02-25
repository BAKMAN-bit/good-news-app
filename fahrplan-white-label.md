# Fahrplan: White-Label-Transformation „One Message Per Day"

## Ausgangslage

**Was existiert (basierend auf Screenshots):**

Ein funktionierender Prototyp mit zwei Ansichten:

1. **Frontend** — Einzelne Nachricht des Tages mit Headline, Fließtext, Quellenangabe mit Link, Share-Button und Initiator-Hinweis. Visuell clean, zentriert, heller Hintergrund, dunkelgrüner CTA. Branding: „GOOD NEWS" als Projekt-Titel, Datumsanzeige, „Eine Initiative der GOODWILLRUN GmbH" im Footer.

2. **Admin-Backend** — Formular zur Nachrichtenerstellung mit: Headline, Text (3–6 Zeilen), Quelle, Quellen-URL, Veröffentlichungsdatum, Status (Geplant). Darunter eine Nachrichtenliste. Navigation zur App-Ansicht. Einfach, funktional, kein Rollen-System erkennbar.

**Was fehlt für White-Label:**

- Konfiguration ist hart codiert (Projektname, Farben, Texte)
- Kein Mandanten-/Projekt-Konzept
- Kein Kontext-Feld („Warum das relevant ist")
- Keine Share-Text-Varianten
- Kein Redaktionskalender
- Keine Vorschau (App + Share)
- Kein Rollen-System
- Keine KI-Unterstützung
- Kein Dark Mode / Barrierefreiheit-Optionen

---

## Architekturentscheidung: Template-Kopie vs. Multi-Tenant

**Empfehlung: Template-Projekt mit Konfigurationsdatei.**

Jede App-Instanz ist ein eigenes Deployment mit einer eigenen `project.config.json` (oder `.ts`). Kein zentrales Multi-Tenant-Backend, keine shared Database. Das hält die Komplexität niedrig, macht jede Instanz unabhängig und entspricht exakt dem Briefing.

**Begründung:**
- Unabhängiges Deployment pro Instanz = kein Single Point of Failure
- Einfaches Onboarding: Repo klonen → Config anpassen → deployen
- Keine Tenant-Routing-Logik, keine DB-Isolation, keine Cross-Tenant-Risiken
- Skalierung über DevOps (z.B. Infrastructure-as-Code), nicht über Applikationslogik

**Risiko:** Bei 50+ Instanzen wird Wartung aufwendig. Mitigation: Gemeinsames Core-Package als npm-Modul, das alle Instanzen importieren. Aber das ist Phase 3+, nicht jetzt.

---

## Fahrplan in 5 Phasen

### Phase 1: Konfigurierbarkeit herstellen (Foundation)
**Ziel:** Alles, was heute hart codiert ist, wird konfigurierbar.
**Dauer:** 1–2 Sprints

**1.1 — Projekt-Konfigurationsdatei einführen**

Eine zentrale `project.config.ts` als Single Source of Truth:

```
projectName: "GOOD NEWS"
claim: "Gute Nachrichten, bitte!"
locale: "de-DE"
theme:
  primaryColor: "#2D5016"
  backgroundColor: "#F5F0EB"
  fontHeadline: "Playfair Display"
  fontBody: "System Default"
accentColor: "#2D5016"
initiator:
  name: "GOODWILLRUN GmbH"
  visible: true
  prefix: "Eine Initiative der"
share:
  defaultText: "Das hat mich heute bewegt:"
  emotionalText: "Eine Nachricht, die Mut macht:"
  neutralText: "Lesenswert:"
meta:
  title: "GOOD NEWS – Deine Nachricht für heute"
  description: "Jeden Tag eine gute Nachricht."
  ogImage: "/og-default.png"
```

**1.2 — Frontend refactoren**

- Alle statischen Strings durch Config-Werte ersetzen
- CSS-Variablen aus Config generieren (Farben, Fonts)
- Initiator-Anzeige konditionell (visible: true/false/custom)
- Datumsformat aus `locale` ableiten

**1.3 — Datenmodell erweitern**

Nachricht bekommt zusätzliche Felder:

| Feld | Typ | Pflicht | Neu? |
|------|-----|---------|------|
| id | UUID | ja | — |
| headline | string | ja | — |
| body | string | ja | — |
| context | string | nein | **ja** |
| source | string | ja | — |
| sourceUrl | string | nein | — |
| publishDate | date | ja | — |
| status | enum | ja | — |
| shareTextShort | string | nein | **ja** |
| shareTextNeutral | string | nein | **ja** |
| shareTextEmotional | string | nein | **ja** |
| createdBy | string | nein | **ja** |
| createdAt | datetime | ja | — |
| updatedAt | datetime | ja | — |

Status-Enum: `draft` → `review` → `scheduled` → `published`

**1.4 — Admin-Backend erweitern**

- Kontext-Feld im Formular ergänzen
- Share-Text-Felder (3 Varianten) ergänzen
- Status-Workflow: Draft → Review → Scheduled → Published
- Nachrichtenliste mit Status-Filter und Suchfeld

**Ergebnis Phase 1:** Die bestehende „GOOD NEWS"-App läuft unverändert weiter, aber jeder Wert kommt aus der Config. Eine zweite Instanz kann durch Kopieren + Config-Anpassung erstellt werden.

---

### Phase 2: Admin-Professionalisierung
**Ziel:** Redaktion kann effizient und fehlerfrei arbeiten.
**Dauer:** 2 Sprints

**2.1 — Redaktionskalender**

- Monatsansicht mit Tagen als Zellen
- Farbcodierung nach Status (Draft=grau, Scheduled=blau, Published=grün, Lücke=rot)
- Klick auf Tag → Nachricht bearbeiten oder neue erstellen
- Sofort sichtbar: Welche Tage sind unbesetzt?

**2.2 — Vorschau-System**

Zwei Vorschau-Modi direkt im Admin:

- **App-Vorschau:** Zeigt die Nachricht exakt so, wie sie im Frontend erscheint (responsive, mit Config-Branding)
- **Share-Vorschau:** Simuliert, wie der geteilte Link auf Social Media / Messenger aussieht (OG-Tags, Bild, Text)

Technisch: Vorschau als iframe oder in-page Rendering mit den echten Frontend-Komponenten.

**2.3 — Einfaches Rollen-System**

Zwei Rollen zum Start:

| Rolle | Rechte |
|-------|--------|
| Editor | Erstellen, Bearbeiten, Status auf Review setzen |
| Admin | Alles + Veröffentlichen + Nutzerverwaltung |

Kein Login für Endnutzer. Login nur für Redaktion/Admin. Implementierung via einfacher Auth (z.B. Session-basiert oder JWT), kein OAuth nötig zum Start.

**2.4 — Validierung und Guardrails**

- Pflichtfeld-Validierung im Formular
- Warnung bei Veröffentlichung ohne Kontext-Feld
- Warnung bei doppelter Belegung eines Tages (Prinzip: eine Nachricht pro Tag)
- Zeichenlimit-Hinweise (nicht erzwungen, aber sichtbar)

**Ergebnis Phase 2:** Ein redaktionsfähiges Backend, mit dem ein kleines Team professionell planen und publizieren kann.

---

### Phase 3: Frontend-Verfeinerung und UX-Qualität
**Ziel:** Das Frontend fühlt sich wertig und ritualhaft an.
**Dauer:** 1–2 Sprints

**3.1 — Visuelle Verfeinerung**

- Subtile Einblend-Animation beim Laden der Tagesnachricht (kein Spinner, sondern weicher Fade-In)
- Typografische Feinarbeit: Zeilenhöhen, Abstände, Lesbarkeit
- Kontext-Feld als aufklappbares Element oder dezent unter dem Haupttext
- Leerstate: Was sieht der Nutzer, wenn heute keine Nachricht vorhanden ist? (z.B. „Morgen wartet eine neue Nachricht auf dich.")

**3.2 — Share-Funktion professionalisieren**

- System-Share-API (Web Share API) als primärer Mechanismus
- Fallback: Copy-to-Clipboard mit Feedback
- Share-Text aus den drei Varianten wählbar oder zufällig
- OG-Meta-Tags dynamisch pro Nachricht generieren

**3.3 — Barrierefreiheit und Optionen**

- Semantisches HTML (article, header, main, footer)
- ARIA-Labels wo nötig
- Dark Mode (via Config aktivierbar, per User-Preference umschaltbar)
- Schriftgrößenanpassung (A-/A+)
- Fokus-Management für Keyboard-Navigation

**3.4 — Offline-Fähigkeit (optional)**

- Service Worker cacht die aktuelle Nachricht
- App bleibt nutzbar ohne Verbindung
- PWA-Manifest für „Add to Homescreen"

**Ergebnis Phase 3:** Eine App, die sich anfühlt wie ein Produkt, nicht wie ein Prototyp.

---

### Phase 4: KI-Unterstützung (kontrolliert)
**Ziel:** Redaktion beschleunigen, ohne Kontrolle abzugeben.
**Dauer:** 1–2 Sprints

**4.1 — KI-Assistenz im Admin**

Alle KI-Funktionen als optionale Buttons, nie automatisch:

| Funktion | Trigger | Output |
|----------|---------|--------|
| Headline vorschlagen | Button bei leerem Headline-Feld | 3 Vorschläge zur Auswahl |
| Text kürzen/umformulieren | Button beim Body-Feld | Überarbeiteter Text als Vorschlag |
| Tonalität anpassen | Button mit Dropdown (sachlich/emotional/motivierend) | Umformulierter Text |
| Share-Texte generieren | Button bei Share-Feldern | 3 Varianten automatisch befüllt |
| Kontext generieren | Button beim Kontext-Feld | Einordnung auf Basis von Headline + Body |

**4.2 — Technische Umsetzung**

- API-Route im Backend, die an einen LLM-Provider weiterleitet (OpenAI, Anthropic, oder self-hosted)
- System-Prompt enthält: Projektname, Tonalität (aus Config), aktuelle Nachricht als Kontext
- KI-Ergebnisse werden nie direkt gespeichert, sondern immer als Vorschlag in das Formular eingefügt
- KI-Nutzung ist per Config abschaltbar (`ai.enabled: false`)

**4.3 — Transparenz**

- Wenn eine Nachricht mit KI-Unterstützung erstellt wurde, wird das intern protokolliert (Metafeld `aiAssisted: true`)
- Ob das dem Endnutzer angezeigt wird, ist per Config steuerbar

**Ergebnis Phase 4:** Die Redaktion kann in Minuten statt Stunden arbeiten, behält aber volle Kontrolle.

---

### Phase 5: Erweiterungspfade (nach Bedarf)
**Ziel:** Optionale Erweiterungen für B2B, Integrationen, Analytics.
**Dauer:** Fortlaufend, nach Priorität

**5.1 — B2B / Geschlossene Bereiche**

- Login-Gate optional vorschaltbar (Config: `access: "public" | "authenticated"`)
- SSO-Integration (SAML/OIDC) für Unternehmens-Instanzen
- Einladungs-basierter Zugang (E-Mail-Link mit Token)

**5.2 — Push und Distributionskanäle**

- Web Push Notifications (mit explizitem Opt-in, keine aggressive Logik)
- E-Mail-Digest: Tägliche Nachricht als E-Mail (Sendgrid/Resend-Integration)
- Slack/Teams-Integration: Tägliche Nachricht in einen Kanal posten (Webhook-basiert)

**5.3 — Analytics (datenschutzkonform)**

- Seitenaufrufe pro Tag (kein Tracking individueller Nutzer)
- Share-Klick-Rate
- Verweildauer (optional)
- Tooling: Plausible, Umami oder eigenes Minimal-Tracking
- Kein Google Analytics, kein Cookie-Banner nötig

**5.4 — Mehrsprachigkeit**

- Config erhält `locales: ["de", "en"]`
- Nachricht kann pro Sprache hinterlegt werden (Feld-Erweiterung: `headline_de`, `headline_en` oder separater Datensatz pro Locale)
- Frontend zeigt basierend auf Browser-Sprache oder manueller Auswahl

**5.5 — Template-Instanz als CLI/Script**

- Setup-Script: `./create-instance.sh "Projekt-Name"` → kopiert Template, setzt Config, initialisiert DB, startet Dev-Server
- Dokumentiertes Runbook für neue Instanzen

---

## Empfohlene Technologie-Entscheidungen

| Bereich | Empfehlung | Begründung |
|---------|-----------|------------|
| Framework | Next.js (App Router) | SSR für SEO/OG-Tags, API-Routes für Backend, ein Projekt |
| Styling | Tailwind CSS + CSS Variables | Config-driven Theming, kein CSS-in-JS-Overhead |
| Datenbank | SQLite (via Prisma oder Drizzle) | Pro Instanz eine DB-Datei, kein externer DB-Server nötig |
| Auth (Admin) | NextAuth.js oder Lucia | Einfach, erweiterbar auf SSO |
| KI | Anthropic API oder OpenAI | Über Backend-Route, nicht clientseitig |
| Hosting | Vercel, Cloudflare Pages, oder Docker | Je nach Instanz und Kundenwunsch |
| Analytics | Plausible / Umami | Privacy-first, kein Cookie-Banner |

**Bewusst vermieden:** Headless CMS (zu viel Overhead), GraphQL (unnötige Abstraktion), Microservices (Overkill für eine Ein-Nachrichten-App).

---

## Ordnerstruktur (Zielzustand)

```
/one-message-template
├── project.config.ts          ← Einzige Datei, die pro Instanz angepasst wird
├── prisma/
│   └── schema.prisma          ← Datenmodell
├── src/
│   ├── app/
│   │   ├── page.tsx           ← Frontend: Nachricht des Tages
│   │   ├── admin/
│   │   │   ├── page.tsx       ← Admin-Dashboard
│   │   │   ├── calendar/      ← Redaktionskalender
│   │   │   └── preview/       ← Vorschau
│   │   └── api/
│   │       ├── message/       ← CRUD für Nachrichten
│   │       ├── auth/          ← Admin-Auth
│   │       └── ai/            ← KI-Assistenz-Endpunkte
│   ├── components/
│   │   ├── core/              ← Wiederverwendbare UI-Komponenten
│   │   ├── admin/             ← Admin-spezifische Komponenten
│   │   └── frontend/          ← Frontend-spezifische Komponenten
│   ├── lib/
│   │   ├── config.ts          ← Config-Loader
│   │   ├── db.ts              ← Datenbank-Client
│   │   ├── ai.ts              ← KI-Service (optional)
│   │   └── share.ts           ← Share-Logik
│   └── styles/
│       └── globals.css        ← Tailwind + CSS-Variablen aus Config
├── public/
│   ├── og-default.png         ← Standard OG-Image (pro Instanz austauschbar)
│   └── favicon.ico
├── scripts/
│   └── create-instance.sh     ← Setup-Script für neue Instanzen
├── docs/
│   ├── SETUP.md               ← Anleitung: Neue Instanz erstellen
│   └── CONFIGURATION.md       ← Alle Config-Optionen dokumentiert
└── package.json
```

---

## Priorisierungs-Empfehlung

| Priorität | Phase | Begründung |
|-----------|-------|------------|
| **Sofort** | Phase 1 | Ohne Konfigurierbarkeit keine White-Label-Fähigkeit |
| **Danach** | Phase 2 | Ohne professionelles Admin kein redaktioneller Betrieb |
| **Parallel möglich** | Phase 3 | Frontend-Polish kann parallel zu Phase 2 laufen |
| **Nach Bedarf** | Phase 4 | KI ist nice-to-have, nicht launch-kritisch |
| **On Demand** | Phase 5 | Nur wenn konkreter Kundenbedarf besteht |

---

## Kritische Risiken

1. **Scope Creep:** Das Briefing ist umfangreich. Jede Zeile, die nicht in Phase 1–2 ist, muss verdient werden durch einen konkreten Use Case. Kein Feature ohne Nutzer.

2. **Verfrühte Generalisierung:** Nicht alles muss von Tag 1 konfigurierbar sein. Erst wenn die zweite Instanz gebaut wird, zeigt sich, was wirklich variabel sein muss.

3. **KI als Zeitfresser:** KI-Integration klingt einfach, ist aber ein eigenes Produkt (Prompt-Engineering, Qualitätssicherung, Kosten). Nicht in Phase 1–2 anfassen.

4. **Deployment-Komplexität:** Jede Instanz braucht eigenes Hosting. Ohne Automatisierung wird das bei 10+ Instanzen zum Bottleneck. Phase 5.5 (CLI-Script) früh auf dem Radar behalten.

---

*Stand: 12. Februar 2026*
*Dokument basiert auf Screenshots (Frontend + Admin) der bestehenden GOOD NEWS-App und dem Produktbriefing.*
