# HabitFlow

En simpel mobil-app til at tracke daglige vaner — bygget med **React Native + Expo** som mit eksamensprojekt i Mobile Development.

Du kan oprette en konto, tilføje vaner, krydse dem af hver dag, se din historik, samle XP og level up, bygge en streak, og tilføje journal-notater med billeder.

---

## Hvad kan appen?

- 👤 **Login** med email og password (Firebase Authentication)
- ✅ **Opret, rediger og slet vaner** — gemmes i skyen
- 📅 **Krydse af** med det samme — grøn checkbox + "+10 XP"-animation
- 📊 **Daglig progress** — hvor mange vaner, procent og progressbar
- ⭐ **XP og levels** — 10 XP pr. vane, 100 XP = 1 level
- 🔥 **Streak** — dage i træk hvor alle vaner er gennemført
- 📖 **Historik** — tryk på en dag og se detaljerne
- 📝 **Journal** — skriv et notat hver dag, med billede fra kamera eller galleri
- ☁️ **Alt gemt per bruger** i Firebase Firestore. Du ser kun dine egne data

Appen virker på **iPhone, Android og web** (via Expo Go eller browser).

---

## Sådan kører du appen

Du skal gøre tre ting første gang: installere pakker, sætte Firebase op, og starte serveren.

### Trin 1 — Installer

```bash
npm install
```

### Trin 2 — Firebase

Appen er **allerede konfigureret** mod mit Firebase-projekt (`src/firebase.ts` indeholder nøglerne). Du kan køre appen direkte og oprette en konto — mine security rules sikrer at du kun kan se dine egne data.

> 💡 Firebase web-nøgler er ikke hemmelige — det er den normale praksis at commit'e dem. Sikkerheden ligger i Firestore Security Rules og Authentication, ikke i nøglerne.

**Vil du bruge dit eget Firebase-projekt i stedet?**

1. Gå til **<https://console.firebase.google.com>** → opret nyt projekt.
2. Tilføj en **Web-app** (ikonet `</>`) → kopiér `firebaseConfig`.
3. I venstremenuen:
   - **Authentication → Sign-in method** → slå **Email/Password** til.
   - **Firestore Database** → opret database i *production mode*.
4. Gå til **Firestore → Rules**, slet alt, og indsæt:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

→ Klik **Publish**.

5. Åbn `src/firebase.ts` og udskift værdierne i `firebaseConfig` med dine egne.

### Trin 3 — Start app'en

```bash
npx expo start --tunnel
```

Installer **Expo Go** på din telefon (App Store / Play Store). Når dev-serveren er klar, scanner du QR-koden:

- **iPhone:** åbn Kamera-appen → peg på QR-koden → tryk på notifikationen
- **Android:** åbn Expo Go → "Scan QR code"

> `--tunnel` bruges så telefonen ikke behøver være på samme WiFi som computeren. Første load tager 30-60 sek.

### Alternativ: kør i browseren

```bash
npx expo start --web
```

Åbner automatisk på `http://localhost:8081`.

---

## Projekt-struktur

```
src/
  app/                  ← alle skærme (hver fil = én rute)
    _layout.tsx         Auth + navigation + redirect til /login
    index.tsx           Home: vaner, progress, XP, streak
    habit.tsx           Opret / rediger vane
    history.tsx         Liste over tidligere dage
    day.tsx             Detaljer for én dag (vaner + journal)
    journal.tsx         Dagens notat + billede
    login.tsx           Login
    register.tsx        Opret konto
  firebase.ts           Firebase init (Auth + Firestore)
  auth.tsx              AuthContext (user, login, register, logout)
  firestore.ts          Al Firestore-logik + XP/streak-beregninger
  types.ts              TypeScript-interfaces
```

## Datamodel (Firestore)

Alt gemmes per bruger under deres `uid`:

```
users/{uid}/habits/{habitId}            → { name, createdAt }
users/{uid}/completions/{YYYY-MM-DD}    → { date, entries, totalHabits }
users/{uid}/journal/{YYYY-MM-DD}        → { date, text, image?, updatedAt }
```

Security rules sikrer at hver bruger kun kan læse og skrive sine egne dokumenter.

---

## Teknologier

- **React Native 0.88** / **Expo SDK 58**
- **TypeScript**
- **Expo Router** (file-based navigation)
- **Firebase JS SDK 13** — Authentication + Firestore
- **expo-image-picker** — kamera og galleri til journal
- **React Native Animated API** — "+10 XP"-animation
- **AsyncStorage** — bruges indirekte af Firebase til at huske login

---

## Kend-begrænsninger

- Ingen "glemt password" eller email-verifikation
- Ingen offline-mode — kræver internet
- Når du sletter en vane, forsvinder den også fra historikken (bevidst valgt efter brugertest)
- Journal-billeder gemmes som base64 i Firestore og må derfor max fylde ~1 MB. Appen komprimerer automatisk
- Ingen automatiske tests — se checklisten nedenfor

---

## Manuel tjekliste før aflevering

Kør disse to kommandoer først:

```bash
npx tsc --noEmit    # ingen TypeScript-fejl
npx expo lint       # ingen lint-fejl
```

Test så dette i appen:

- [ ] Opret konto → Home åbner
- [ ] Log ud → log ind igen → stadig logget ind efter genstart af appen
- [ ] Opret, rediger og slet en vane
- [ ] Kryds af → XP stiger med 10, "+10 XP"-animation vises
- [ ] Fortryd → XP falder med 10, ingen animation
- [ ] Kryds samme vane af flere gange → XP stiger kun én gang om dagen
- [ ] Alle vaner færdige i dag → streak = 1 (eller mere hvis i går var fuldført)
- [ ] Gå til History → tryk på en dag → se detaljer med vaner og journal
- [ ] Skriv et journal-notat → tilføj et billede fra kamera/galleri → gem → kom tilbage → billedet er der
- [ ] Opret konto nr. 2 → ingen data fra konto 1 synlig

---

## Scripts

```bash
npm install            # installer afhængigheder
npx expo start         # start dev-server (lokalt netværk)
npx expo start --tunnel  # start dev-server (virker på alle netværk)
npx expo start --web   # kør i browser
npx tsc --noEmit       # typecheck
npx expo lint          # lint
```
