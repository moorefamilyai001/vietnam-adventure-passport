# Vietnam Adventure Passport

A mobile-first static app with no dependencies, accounts, or paid services. Each traveller has separate progress, ratings, and journal text on the current browser. The JSON backup contains all traveller data and should be stored privately. Photo challenges are checklists. Photos can be kept in the phone’s camera roll.

## Booklet content

The app follows the 36-page A5 Lao Tzu edition, with interactive checklists, ratings and writing prompts. It includes the seven flight routes and excludes flight dates, times, numbers and destination dates to keep the family's travel schedule private. Seat entries are saved locally. The last page’s Rumi attribution is legible, and its quote text is incomplete in the PDF.

Keep the source PDF and backups outside the repository. Use stable activity IDs when editing booklet.js so existing progress still maps to the same activities. Change the service-worker cache version whenever a shipped asset changes.

## Test locally

From this folder run python -m http.server 8765 from its parent folder, then open http://localhost:8765/vietnam-adventure-passport/. The subdirectory matches GitHub Pages hosting. Wait for “Ready to use offline” before disconnecting. Add travellers, switch profiles, edit the journal, export a backup, turn off the network, and reload. Tick an activity, rate it, and answer a booklet prompt offline. Then reload and restore the backup. Test on iPhone Safari and Android Chrome before the trip.

## Deploy with GitHub Pages

The project repository is private. GitHub Free offers Pages for public repositories. Get explicit approval before making any repository or site public. Commit only the files in this folder, then push to main. In Settings → Pages, pick Deploy from a branch, select main and / (root), then save. Open the HTTPS URL shown by GitHub after deployment. Load it once online and wait for “Ready to use offline” before adding it to the home screen. On iPhone use Safari’s Share menu, then Add to Home Screen. On Android use Chrome’s Install or Add to home screen menu when offered.

[GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
