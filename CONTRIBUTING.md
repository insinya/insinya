# Helping Insinya

Thank you for wanting to help. Insinya is made for teachers, so the most useful help is a teacher telling us what works and what does not.

## Reporting a problem or an idea

1. Go to **Issues** and choose **New issue**.
2. Say what you were doing, what you expected, and what happened instead.
3. Add the app's version, from **Help → About Insinya**, and your device and browser.

**Never post student data.** No names, school IDs, codes, scores, attendance or screenshots that show any of them. Cover or crop them out first.

## Sending a change

Changes are welcome as pull requests.

- Keep each change small and focused on one thing.
- Everything you send is licensed under the GNU AGPL v3 or later, like the rest of Insinya.
- Sign off each commit to confirm you wrote the change, or have the right to send it, and agree to that licence. Add this line at the end of the commit message (with `git commit -s`, or by hand):

  ```
  Signed-off-by: Your Name <your.email@example.com>
  ```

  This follows the Developer Certificate of Origin (https://developercertificate.org).

## Checks

Every pull request runs the checks in `.github/workflows/checks.yml`. To run them on your own computer: `npm ci`, then `npx playwright install`, then `npm test`. The security rules checks also need Java 21 and download the Firebase emulator the first time.

A check that fails is a reason to stop, not to retry: the browser checks never retry on purpose.

## Security

If you find a problem that could expose student data, **do not open a public issue**. Contact the maintainer privately through the contact link on the [vision page](https://insinya.github.io/).
