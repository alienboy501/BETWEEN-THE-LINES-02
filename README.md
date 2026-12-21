# Between the Lines

Between the Lines is a small, cinematic Christmas friendship experience. Visitors enter a quiet winter scene, explore a Christmas room, open a letter and music box, then continue through a handwritten SVG signature reveal to a final closing scene.

The site is built as a static website. It has no server-side application, package manager dependencies, or compilation step.

## Technologies

- HTML5 for the page structure and accessible controls.
- CSS for the Christmas atmosphere, artwork, responsive layouts, and animations.
- Vanilla JavaScript for content loading, interactions, and scene transitions.
- Inline SVG for the room illustrations and the drawn signature.
- Native browser APIs, including the HTML dialog, focus management, and reduced-motion preference detection.

There are no third-party runtime dependencies, downloaded fonts, or external image assets. Typography uses system-font fallbacks.

## Project structure

```text
.
├── index.html       # Page structure and scene markup
├── css/
│   └── style.css    # Visual design, animation, and responsive styles
├── js/
│   ├── content.js   # Editable story copy, labels, and chapter data
│   └── script.js    # Content rendering and interaction/state logic
├── .gitignore       # Common local and generated files excluded from Git
└── README.md        # Project and maintenance documentation
```

## Install and run locally

### Requirements

- Git to clone the repository.
- A modern browser with support for HTML dialog elements and the `inert` attribute.
- Python 3 or another static-file server for local preview.

Node.js is optional and is only needed for the JavaScript syntax-check command below. No `npm install` is required.

### Get the source

```sh
git clone https://github.com/alienboy501/BETWEEN-THE-LINES.git
cd BETWEEN-THE-LINES
```

### Start a local preview

From the project root, run:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/> in a browser. Stop the server with `Ctrl+C`.

Alternatively, open `index.html` directly. Serving over HTTP is recommended because it more closely matches the deployed website.

## Production build

There is no production build command: the project is already static HTML, CSS, and JavaScript. GitHub Pages serves the files directly from the configured branch and repository root. Do not run `npm install` or expect a `dist/` output directory.

Before publishing a change, check JavaScript syntax (requires Node.js) and whitespace:

```sh
node --check js/content.js
node --check js/script.js
git diff --check
```

These are source checks, not a full automated test suite. The repository does not currently include configured unit tests or browser-test scripts.

## Scenes and interactions

The implemented visitor path is:

1. **Opening:** The visitor selects **Enter**.
2. **The Little Things:** The Christmas room offers an envelope and a music box.
3. **Christmas Letter:** Selecting the room envelope leads to a sealed envelope. Opening it reveals the letter; the reader can scroll and continue after reaching its end, or return to the room.
4. **The Signature:** Continuing from the end of the letter transitions to the final message and animated SVG signature.
5. **The Ending:** The signature folds into a closing envelope before the final message settles into the scene.

The music box opens a native modal dialog. It can be dismissed with its return button, Escape, or the dialog backdrop; focus returns to the object that opened it.

The music box uses YouTube’s official IFrame Player API and controls. The configured video is **As It Was** by Harry Styles; playback starts only when the visitor presses play. The player displays progress and seeking, and provides a direct YouTube link if embedded playback is unavailable. Track details and artwork are configured under `interactiveObjects.musicBox.youtube` in `js/content.js`.

The Unwritten Pages/journal has placeholder data in `js/content.js`, but it does not currently have a rendered scene or a navigation path. It is not part of the visitor flow.

## Where to make changes

| Feature | File(s) | Notes |
| --- | --- | --- |
| Christmas letter and music-box wording | `js/content.js` | Update the existing content values. Keep the letter wording and paragraph order intentional. |
| Music-box artwork and YouTube track details | `js/content.js` | Keep the artwork, video ID, and accessible player label together under `interactiveObjects.musicBox.youtube`. |
| Opening and chapter copy, labels, and status messages | `js/content.js` | Text and accessible labels are keyed under `opening`, `chapters`, `interactiveObjects`, `hiddenMessages`, and `ui`. |
| Page structure and scene markup | `index.html` | Contains the opening, room, letter, signature, ending, and music-box dialog. Keep IDs referenced by JavaScript and ARIA attributes consistent. |
| Snow, distant lights, fireplace glow, and room artwork styling | `css/style.css` | The atmospheric layers and CSS keyframes are near the start of the stylesheet; the room scene and object styles follow. Room illustrations are inline SVG in `index.html`. |
| Sealed-envelope appearance and opening animation | `css/style.css` and `js/script.js` | CSS controls the flap, seal, and paper presentation. JavaScript controls the opening sequence and when the letter becomes available. |
| Letter reading progress and return behavior | `js/script.js` | The Continue button is enabled when the paper fits without scrolling or the reader reaches its end. |
| Scene transitions and interaction state | `js/script.js` | `transitionToChapter`, `transitionToChristmasLetter`, `returnToLittleThings`, and `transitionToSignature` manage the implemented journey. |
| Handwritten signature shape | `index.html` | The signature is an inline SVG `<path>` with an accessible SVG title. Edit the path only if you intend to change the signature artwork. |
| Signature reveal timing and stroke animation | `js/script.js` and `css/style.css` | JavaScript sequences the reveal; the `signature-write` CSS animation draws the SVG path. The displayed SVG accessible name is also in `index.html`. |
| Final fold-to-envelope ending | `index.html`, `js/script.js`, and `css/style.css` | The markup provides the ending scene, JavaScript sequences the fold and closing envelope, and CSS animates the fold, seal, and final message. |
| Responsive layouts | `css/style.css` | Review the media queries near the end of the file, including small-width, tablet, short-height, and reduced-motion rules. |
| Accessibility and motion preferences | `index.html`, `js/script.js`, `css/style.css` | Semantic sections and controls, ARIA labels/status, focus restoration, `inert` scene handling, visible focus styles, and reduced-motion handling are implemented across these files. |

### Editing content safely

Most visitor-facing text is populated from `js/content.js` by elements marked with `data-content-key` in `index.html`. Preserve those keys when changing markup. Accessible labels use `data-content-aria-label`.

The final SVG signature’s visible shape and its accessible name are in `index.html`; `creatorName` in `js/content.js` is also present in client-side source. Content delivered to a visitor’s browser should not be treated as secret.

## Accessibility and responsive behavior

- Interactive controls are native buttons or links and can be used with a keyboard.
- The music-box dialog supports keyboard dismissal and returns focus to its opener.
- Scene changes move focus to the new scene’s heading or content and announce progress through a live status region.
- Focus indicators are styled in `css/style.css`.
- The site checks `prefers-reduced-motion` in JavaScript and also reduces CSS animation and transition durations.
- The room illustrations are decorative and hidden from assistive technology; the interactive room objects have accessible labels.
- Responsive layouts and reduced-motion styles are in `css/style.css`.

After changing a scene or interaction, verify both keyboard use and the reduced-motion setting in your browser. The repository does not currently configure automated accessibility checks.

## Check changes before deployment

1. Make a change on a working branch or in a reviewed working tree.
2. Run the local preview and follow the complete implemented path: opening, room, music box, envelope, full letter, return, signature, and ending.
3. Check keyboard navigation, focus visibility, Escape handling, and reduced-motion behavior.
4. Check for horizontal overflow and clipped text at narrow mobile, tablet, and desktop sizes.
5. Inspect the browser console and Network panel for errors or failed CSS/JavaScript requests.
6. Run the syntax and diff checks shown under [Production build](#production-build).
7. Review `git status` and `git diff` before staging; stage only the intended files.

There is no automated browser matrix in this repository. When a change affects layout or interaction, manually test the browsers and devices you intend to support.

## Deployment

The current GitHub Pages configuration is **Deploy from a branch**, using branch `master` and the repository root (`/`). HTTPS is enforced. There is no checked-in Pages workflow or separate publishing directory.

The published site is:

<https://alienboy501.github.io/BETWEEN-THE-LINES/>

To publish a future update:

1. Review and test the intended changes locally.
2. Confirm the Git working tree and inspect the exact diff:

   ```sh
   git status --short
   git diff
   ```

3. Stage and commit only the reviewed files, then push the approved update to `master`:

   ```sh
   git add README.md
   git commit -m "Describe the documentation change"
   git push origin master
   ```

   Replace the example staging path and commit message with the actual files and purpose of your change. Do not use `git add .` unless you have checked every change in the working tree.
4. Check the repository’s **Actions** or **Settings → Pages** deployment status. Wait for the Pages build/deployment to complete, then open the public URL and verify the update.

Pushing to the configured branch publishes changes to the public site. Do not push until you intend to release them.

## Troubleshooting

| Problem | Checks |
| --- | --- |
| Styles or scripts do not load | Serve from the repository root and preserve the relative paths `css/style.css`, `js/content.js`, and `js/script.js`. Check browser Network and Console panels. |
| Text remains blank or shows a fallback | Confirm the `data-content-key` in `index.html` matches the nested key in `js/content.js`, and check for spelling or capitalization differences. |
| A room object or button does not respond | Confirm the relevant `data-object` value and element selector still match the event handling in `js/script.js`; check the console for errors. |
| Continue remains disabled | The letter is intentionally gated until its paper is fully read. Scroll the paper container to its end. |
| Content or style changes do not appear online | Confirm the push reached `master`, the Pages deployment succeeded, and then reload without using a stale cached page. |
| Deployment reports an error | Check the Pages build/deployment status and verify Pages still uses `master` and `/(root)`. |
| A new browser behaves differently | Test the native dialog and `inert` support, inspect the console, and test with reduced motion enabled. No separate compatibility polyfills are currently included. |
