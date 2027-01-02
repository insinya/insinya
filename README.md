<p align="center"><img src="assets/insinya-wordmark.png" alt="Insinya" width="420"></p>

<p align="center"><b>A class record you can trust.</b><br>Made in Bohol, for teachers.</p>

<p align="center"><a href="https://github.com/insinya/insinya/actions/workflows/checks.yml"><img src="https://github.com/insinya/insinya/actions/workflows/checks.yml/badge.svg" alt="Checks"></a></p>

Insinya is a class record that runs in your browser, on a phone or a computer. It keeps roll call, scores, grades and stamps in one place, adds them up for you, and gives each student a private code to check their own standing. It keeps working when the signal drops.

It was built by a teacher, so that the hours paperwork takes can go back to teaching. Read the story behind it on the **[vision page](https://insinya.github.io/)**.

## Start using Insinya

1. Open **https://insinya.github.io/insinya/admin.html**.
2. Follow the set-up screen. It shows you how to create your own free Firebase project for your class, step by step, and which web address to add under **Authorized domains**.
3. Sign in with Google and connect. You do this once on each device. To add another device later, go to **Tools → Backup → Copy set-up code** and paste the code on the new device.
4. Open **Help** in the app any time. It answers most questions and has a set-up checklist.

Your class list, scores and attendance stay in **your own** Firebase account. Nobody else can see them, including the developer.

## Privacy

[`PRIVACY.md`](PRIVACY.md) says what Insinya keeps, where, who can see it, and how to delete it. Read it, and ask your school, before you use real student records.

## What you need

- A recent **Chrome, Edge, Safari or Firefox**, on a phone or a computer.
- A Google account, for the free Firebase project.
- Internet the first time. After that the app opens and records without signal, and sends the changes when the signal is back.

Insinya adds up the grades, but you submit them. **Check the grades against your own records before you submit.**

## Does it cost anything?

No. Insinya costs teachers nothing, and that is on purpose. Firebase's free plan is enough for a class.
Keeping Insinya maintained and growing takes time, so support is welcome but always voluntary: see the [vision page](https://insinya.github.io/#support).

## What is in this repository

| File | What it is |
|---|---|
| `admin.html` | The whole app for teachers |
| `index.html` | The students' page, where students check their record |
| `sw.js` | Lets the app open without signal |
| `version.txt` | The version of these files |
| `PRIVACY.md` | What is kept, where, and who can see it |
| `LICENSE` | The GNU AGPL v3 licence |
| `THIRD-PARTY-NOTICES.md` | The libraries and fonts Insinya uses, and their licences |
| `tests/` | The checks that run on every change (see below) |

## How Insinya is checked

Every change runs these checks automatically on GitHub (the **Checks** mark above):

| Check | What it proves |
|---|---|
| Security rules | Against the real Firestore rules engine: only the teacher's own verified Google account can read or change grades, attendance and stamps. A student, a stranger or a look-alike email cannot. |
| Browsers | The app and the students' page work in Chrome, Safari and Firefox, on phones and computers, including the real decryption of a student's record. Test data is fictional. |
| Accessibility and speed | axe-core and Lighthouse find problems for people using screen readers, low vision or slow phones. |
| Data guard and leak scanner | No class data, backups, student codes or private keys can be added to this repository. |

To run them yourself: `npm ci`, then `npm test` (the security rules need Java and the Firebase emulator).

## Licence

Insinya is free and open-source software: Copyright (C) 2026 Ryan Greg, licensed under the **GNU Affero General Public License, version 3 or later** (`AGPL-3.0-or-later`).

In plain words: anyone may use, study, share and improve Insinya. If you share a changed version, or run one for other people over the internet, you must share your changes under the same licence. That way no one can take Insinya and close it off from teachers. The full terms are in [`LICENSE`](LICENSE).

The name **Insinya** and its logo identify this project. Please do not use them for a changed version in a way that suggests it is this project.

## Helping

Ideas and problem reports are welcome under **Issues**. Before you write, read [`CONTRIBUTING.md`](CONTRIBUTING.md), and **never include student names, codes, scores or screenshots of student records**.
