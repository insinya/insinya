# Keeping Insinya running

For Ryan, or anyone helping him. You do not need to be a programmer for sections 1 to 6.

**The short version**

- Insinya keeps working by itself. If you change nothing, your classes keep running.
- If something breaks right after an upload, put the previous version back first (section 2). Find the cause later.
- A red check is a warning. It does **not** switch the site off, and it does **not** stop an upload to `main` from going live. So test a new version on a side branch first (section 6).
- Never upload class data to GitHub: no backups, student codes, grade sheets or photos of students' papers.

## 1. Is it urgent?

| What you see | Urgent? | Do this |
|---|---|---|
| The app or the students' page is blank, or will not open, for everyone | **Yes, now** | If you uploaded today: section 2. If not: run Live sites (section 3) to see what is down |
| Scores or roll calls are not saving | **Yes, now** | Write the scores on paper for the moment. If you uploaded today: section 2. If not: section 4 |
| Scores look wrong after an update | **Yes, today** | Stop entering scores, download a backup (**Tools → Backup → Download backup**), then section 2 |
| Class data was uploaded to GitHub by mistake | **Yes, now** | Section 7 |
| **Live sites** or **Live site** is red | **Today** | Section 3 |
| **Checks** is red just after an upload | **Today** | Section 3. If the app itself works, teachers are not affected yet |
| **Checks**, **Safari and Firefox** or **Real Firestore** is red on a Sunday or Monday, and you changed nothing | This week | Section 3. Something outside Insinya probably changed |
| **Stress tests** is red | Can wait | These are the hardest photos on purpose. Look at the Summary page when you have time |
| A feature request, or a small thing that looks odd | Can wait | Add it to your list for the next planned month |

## 2. Undo a bad version

GitHub keeps every version you ever uploaded, so you can always go back. Do the class app first, because your students use it.

1. Open `insinya/class` on GitHub and click **Commits** (the clock icon above the file list).
2. Find the last upload **before** the bad one. On that line, click the **< >** icon (Browse repository at this point).
3. Open `version.txt` there and check that it names the version you want.
4. Click the green **Code** button, then **Download ZIP**. This is the whole app as it was at that moment. Unzip it.
5. Go back to the main page of `insinya/class`, click **Add file → Upload files**, and drag in `admin.html`, `sw.js` and `version.txt` from the ZIP. Click **Commit changes**.
6. Wait two minutes. On each of your devices, close Insinya completely and open it again with internet.
7. If the teachers' copy is bad too, do the same in `insinya/insinya` with four files: `admin.html`, `index.html`, `sw.js` and `version.txt`.

**What to expect afterwards**

- The app does not show "A newer version of Insinya is ready" when you go back, because it only offers higher numbers. Closing and reopening it with internet is enough.
- In `insinya/insinya`, the check called *The test kit is complete and matches the app* turns red, because the app is now older than the tests. That is normal and does not affect teachers. It turns green with your next good version.
- Undoing the app does not undo the data. If the bad version saved wrong scores, first download a fresh backup, then use **Tools → Backup → Restore** with a backup or an automatic copy from before the problem. Restoring replaces **everything**, including scores entered since then.

## 3. What a red check means

Open the repository, click **Actions**, click the red run, and read the **Summary** page. It says what failed and what it most likely means.

If you changed nothing, click **Re-run jobs → Re-run failed jobs** once. GitHub's computers sometimes have a bad moment. If it is red twice in the same place, it is real.

### Checks (after every upload, and Mondays 4:17 am)

| Red job | What it means | What to do |
|---|---|---|
| **The test kit is complete and matches the app** | An upload is missing files, or the app and the tests are different versions. Everything after it is skipped on purpose | Do exactly what the message says. It names the missing file or the part to upload |
| **No class data or private details** | A file looks like a backup, student codes or a spreadsheet, or the app has a real email or class project in it | Section 7 if it is real student data. If you uploaded your **class** app here by mistake, upload the shared copy instead |
| **No leaked passwords or keys (Gitleaks)** | Something that looks like a password or secret key was uploaded | Cancel that key where it came from, then make a new one. Deleting the file is not enough, because GitHub keeps the history |
| **Security rules** | The rules that protect grades changed, or no longer block strangers | Do not use this version. Section 2, then get help |
| **Chrome, Safari and Firefox, phone and computer** | A page no longer opens or works in one of the browsers | Open the app in that browser yourself. If it is broken there too, section 2 |
| **Accessibility and speed (Lighthouse)** | The pages became slower or harder to use | Can wait |
| **App, quick checks** | Something teachers use every day changed | Read the failed checks in the Summary. If you just uploaded, section 2 |
| **App on a slow phone** | Something became too slow | Re-run once. If it is red again, it can wait unless the app feels slow |
| **App, every function (part 1, 2 or 3)** | One feature changed | Read which test it is. If you just uploaded and you need that feature, section 2 |

### The others

| Workflow | When it runs by itself | When it is red |
|---|---|---|
| **Live sites** (in `insinya/insinya`) and **Live site** (in `insinya/class`) | After an app upload, and Monday mornings | See below |
| **Stress tests** | Sundays 8:37 pm | Can wait. If it says answers were read **wrong without being asked about**, do not trust the scanner for that kind of sheet until it is fixed: check those papers by hand |
| **Safari and Firefox** | Sundays 9:13 pm | Try the same thing on an iPhone or in Firefox. If it works there, the test may need the fix, not the app |
| **Real Firestore** | Sundays 9:43 pm | Saving or the security rules may be affected. Check that you can save a score and see it on another device. If you cannot, treat it as urgent |

### What Live sites tells you

| Message | What to do |
|---|---|
| *"After 10 minutes the site still shows …"* | GitHub has not published the upload yet. Open the run called *pages build and deployment* on the Actions tab. If it is red, re-run it |
| *"version.txt says … but the app says …"* | You uploaded only some of the files. Upload them all again together |
| *"The offline copy (sw.js) is … but the app is …"* | `sw.js` is from another version. Upload the one that came with this version |
| *"… outside file(s) the app loads did not load"* | Google's or Cloudflare's servers had a problem. Run it again in an hour. Devices that already opened Insinya keep their own copy, so most teachers will not notice. If it is still red the next day, get help: the address of that file must be changed |
| *"… in Chrome: …"* | The page opens with an error. If you just uploaded, section 2 |

## 4. Saving stopped, but you changed nothing

Check these in order:

1. **Internet.** Insinya keeps your entries on the device and sends them when the connection is back. Do not clear the browser's data in the meantime.
2. **The right account.** Sign in with the Google account your class belongs to.
3. **Firebase's daily limit.** Open the [Firebase console](https://console.firebase.google.com), choose your project, then **Firestore Database → Usage**. The free plan has a daily limit, and the count starts again at 4 pm Philippine time (3 pm from about mid-March to early November).
4. **Firebase itself.** Look at [status.firebase.google.com](https://status.firebase.google.com). If Google has a problem, wait.
5. **The rules.** If the app says the rules refused something, follow the steps it shows. They are always the right rules for that version.

## 5. Ten minutes a month

**This matters most in the months you change nothing.** GitHub switches off the weekly checks of a public repository when nothing has been uploaded or edited there for 60 days. Step 4 prevents that.

1. In Insinya: **Tools → Backup → Download backup**. Keep it in Google Drive, never on GitHub. Every week or two is better.
2. Open the **Actions** tab of `insinya/insinya`. Is the newest run of each workflow green?
3. If you see *"This scheduled workflow is disabled"*, click **Enable workflow**.
4. Open this file on GitHub, click the pencil, add one line to the log in section 10, and commit. That edit counts as activity, and it also runs all the Checks.
5. Open the class app on your phone and check one student's record on the students' page.

**Do these once, now:**

- Turn on 2-Step Verification for your GitHub and Google accounts, and keep the recovery codes on paper. Everything depends on these accounts.
- Keep the files of every version in one folder, here and in Google Drive.

## 6. Upload without surprises

- **When:** a weekend. Never in an exam week or a week when grades are due.
- **Before:** download a backup of your class.
- **Where:** start from the repository's **main page**, where you can see `admin.html`. If you are inside another folder, GitHub puts the files in there.
- **How many:** GitHub's upload page takes at most 100 files at a time. That is why the test kit comes in two parts.
- **All together:** upload the files of one version in one go. A mix of two versions is the most common mistake.
- **An upload to `main` is live in about two minutes**, green or red. That is why you test it on a branch first.

**The safe way, for a new version in `insinya/insinya`:**

1. Main page → **Add file → Upload files**. Drag in the files.
2. Before you commit, choose **Create a new branch for this commit and start a pull request**. Name it after the version, like `v103`. Click **Propose changes**, then **Create pull request**.
3. If there are more files (the test kit's second part), switch to the branch `v103` with the branch button on the main page, and upload them there. Commit straight to that branch.
4. The Checks run on the pull request. Teachers still have the old version. Wait for the last run to be green.
5. Upload your class app to `insinya/class` and use it yourself first. A week is good for a new feature; a day is enough for a small fix.
6. If it works, click **Merge pull request**. Now the other teachers get it. Check that **Live sites** turns green.

If the Checks are red, nothing happened to anyone. Fix it on the same branch, or close the pull request.

| What | Goes to | Files |
|---|---|---|
| The teachers' shared copy | `insinya/insinya`, main page | `admin.html`, `index.html`, `sw.js`, `version.txt` |
| Your class app | `insinya/class`, main page | `admin.html`, `sw.js`, `version.txt`. Leave its `index.html` alone |
| The test kit | `insinya/insinya`, main page | The `tests` folder of part 1, then of part 2 |

Never swap the two apps. Your class app holds your own Firebase project and email address.

## 7. Student data was uploaded by mistake

Deleting the file is **not** enough: GitHub keeps old versions.

1. In that repository: **Settings → General**, scroll to **Danger Zone → Change visibility → Make private**. This may also take its website offline, which is the right choice until the data is gone. Afterwards, make it public again and check **Settings → Pages**.
2. If the file had students' lookup codes in it, or was a backup, someone could open students' records with it. Insinya cannot change the codes yet. Until that is fixed, hide the grades: **Setup → Cards & lookup**, untick every term and the final rating, then **Publish to students**. Students will still see their attendance.
3. Get help removing the file from the history: GitHub's guide is called *Removing sensitive data from a repository*.
4. Tell the school's data protection officer. Under the Data Privacy Act, some leaks must be reported within 72 hours.

## 8. Make a change and release it

For a student developer, or for you with a free AI tool. You need [Node](https://nodejs.org) (the LTS version) and a copy of this repository (**Code → Download ZIP**).

1. **Change `admin.html`.** The whole app is in that one file. Write plain, older-style JavaScript like the code around it: no `const`, `let` or arrow functions, because old phones must run it.
2. **Make the release.** In a terminal, inside the repository folder:

   ```
   node tools/release.js --edited admin.html --class "C:\Insinya\class\admin.html" --version 103
   ```

   `--class` is your own class app, any version. The tool reads only your settings from it. It makes a new folder beside the repository, called `insinya-release-v103`, with everything to upload for both apps. It stops if it finds a mistake in the code, an old version number, or your private settings in the public copy.
3. **Test it on a branch.** Upload everything inside `1 upload to insinya-insinya` to a new branch, the safe way in section 6. GitHub runs all the Checks for you, so you do not need to install anything else. For a scanner change, also run **Stress tests**: on the Actions tab, **Run workflow**, and choose your branch.
4. **Use it yourself first.** When the Checks are green, upload `2 upload to insinya-class` to `insinya/class` and teach with it for a week.
5. **Then merge** the pull request, so the other teachers get it too.

To run the quick tests on your own computer as well: `npm ci`, then `npx playwright install`, then `npm run test:app:quick`.

Every release needs a higher number, even a tiny fix. Phones offer an update only when the number goes up.

**When a test fails, do not change the test to make it pass.** First find out which one is wrong. Change the test only if the app is meant to work differently now.

**Leave these to someone experienced:** the answer-sheet reader (everything whose name starts with `om`), the security rules, and how student records are locked (`derive`). A small mistake there gives wrong scores or exposes records.

## 9. Asking a free AI tool for help

`admin.html` is too big to paste into a free AI chat. Find the part that matters and paste only that, with this:

> I maintain Insinya, a class record app for teachers. It is one HTML file with plain ES5 JavaScript (no const, let or arrow functions) and no build step. Data is in Firestore.
>
> What should happen: …
> What happens instead: …
> The failed test and its message: …
> The function involved: (paste it)
>
> Give me the smallest change, as the exact old lines and the new lines that replace them. Explain in simple words what it does and what else it could affect. Do not rewrite anything else.

To find the part: open `admin.html` in [VS Code](https://code.visualstudio.com), press Ctrl+F, and search for the words you see on the screen.

**Never paste:** a backup, student names, IDs, codes, scores, or photos of answer sheets.

Then release it as in section 8. The tests, not the AI's word, tell you whether it works.

## 10. Monthly check log

Add a line each month. No student information here: this page is public.

| Date | Checks | Live sites | Backup downloaded | Notes |
|---|---|---|---|---|
| 2027-01-01 | Green | | | Guide written, v102 |
