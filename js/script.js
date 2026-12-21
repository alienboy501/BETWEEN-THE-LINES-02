const content = window.BETWEEN_THE_LINES_CONTENT || {};

function findContentValue(path) {
  return path.split(".").reduce((value, part) => value?.[part], content);
}

function getContentText(path, fallback, variables = {}) {
  const configuredValue = findContentValue(path);
  const template = typeof configuredValue === "string" && configuredValue.trim()
    ? configuredValue
    : fallback || `[Add ${path} in js/content.js]`;

  return template.replace(/\{([^{}]+)\}/g, (token, key) => {
    if (Object.prototype.hasOwnProperty.call(variables, key)) {
      return String(variables[key]);
    }

    const value = findContentValue(key);
    if (typeof value === "string" && value.trim()) return value;
    if (key === "recipientName") return "[Add recipient's name]";
    if (key === "creatorName") return "[Add creator's name]";
    return `[Add ${key} in js/content.js]`;
  });
}

for (const element of document.querySelectorAll("[data-content-key]")) {
  const configuredValue = findContentValue(element.dataset.contentKey);
  if (element.hasAttribute("data-content-optional")) {
    const hasContent = typeof configuredValue === "string" && configuredValue.trim();
    element.hidden = !hasContent;
    if (!hasContent) continue;
  }

  element.textContent = getContentText(
    element.dataset.contentKey,
    element.dataset.contentFallback,
  );
}

for (const element of document.querySelectorAll("[data-content-aria-label]")) {
  const fallback = element.getAttribute("aria-label") || "[Add an accessible label in js/content.js]";
  element.setAttribute(
    "aria-label",
    getContentText(
      element.dataset.contentAriaLabel,
      element.dataset.contentAriaLabelFallback || fallback,
    ),
  );
}

const chapterSequence = [
  {
    id: "little-things",
    number: getContentText("chapters.littleThings.number", "02"),
    title: getContentText("chapters.littleThings.title", "The Little Things"),
  },
  {
    id: "christmas-letter",
    number: getContentText("chapters.christmasLetter.number", "05"),
    title: getContentText("chapters.christmasLetter.title", "The Christmas Letter"),
  },
  {
    id: "signature",
    number: getContentText("chapters.signature.number", "06"),
    title: getContentText("chapters.signature.title", "The Signature"),
  },
];

const opening = document.querySelector("#opening");
const masthead = document.querySelector(".masthead");
const hero = document.querySelector(".hero");
const footnote = document.querySelector(".footnote");
const arrivalNote = document.querySelector(".arrival-note");
const enterButton = document.querySelector(".enter-button");
const arrivalStatus = document.querySelector("#arrival-status");
const littleThings = document.querySelector("#little-things");
const christmasLetter = document.querySelector("#christmas-letter");
const signatureScene = document.querySelector("#signature");
const chapterNumber = document.querySelector("#chapter-number");
const chapterName = document.querySelector("#chapter-name");
const letterChapterNumber = document.querySelector("#letter-chapter-number");
const letterChapterName = document.querySelector("#letter-chapter-name");
const signatureChapterNumber = document.querySelector("#signature-chapter-number");
const signatureChapterName = document.querySelector("#signature-chapter-name");
const chapterTitle = document.querySelector("#chapter-title");
const roomScene = document.querySelector(".room-scene");
const objectReveal = document.querySelector("#object-reveal");
const revealObject = document.querySelector("#reveal-object");
const revealTitle = document.querySelector("#reveal-title");
const revealDescription = document.querySelector("#reveal-description");
const revealReturnButton = document.querySelector(".object-reveal__return");
const spotifyNowPlaying = document.querySelector("#spotify-now-playing");
const spotifyArtwork = document.querySelector("#spotify-artwork");
const spotifyArtworkFallback = document.querySelector("#spotify-artwork-fallback");
const spotifyEmbed = document.querySelector("#spotify-embed");
const spotifyStatus = document.querySelector("#spotify-status");
const spotifyProgress = document.querySelector("#spotify-progress");
const spotifyTime = document.querySelector("#spotify-time");
const spotifyFallback = document.querySelector("#spotify-fallback");
const spotifyOpenLink = document.querySelector("#spotify-open-link");
const spotifyOpenLabel = document.querySelector("#spotify-open-label");
const letterJourney = document.querySelector("#letter-journey");
const letterInvitation = document.querySelector(".letter-invitation");
const sealedEnvelope = document.querySelector(".sealed-envelope");
const letterPaper = document.querySelector("#christmas-letter-paper");
const letterContinue = document.querySelector(".letter-continue");
const letterReturn = document.querySelector(".letter-return");
const signatureLetter = document.querySelector(".signature-letter");
const signatureInk = document.querySelector(".signature-ink");

const storyState = {
  currentChapter: "arrival",
  isTransitioning: false,
  isOpeningLetter: false,
};

let objectToReturnTo = null;
let roomEnvelopeToReturnTo = null;
let isClosingReveal = false;
const spotifyTrackUri = getContentText(
  "interactiveObjects.musicBox.spotify.uri",
  "spotify:track:4LRPiXqCikLlN15c3yImP7",
);
const spotifyIframeApiUrl = "https://open.spotify.com/embed/iframe-api/v1";
let spotifyIframeApi = null;
let spotifyController = null;
let isSpotifyApiLoading = false;
let spotifyDuration = 0;
let spotifyApiTimeout = null;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function formatPlaybackTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function updateSpotifyPlayback({ duration, position }) {
  if (!spotifyController) return;

  if (Number.isFinite(duration) && duration > 0) {
    spotifyDuration = duration;
    spotifyProgress.max = String(duration);
    spotifyProgress.disabled = false;
  }

  const safePosition = Number.isFinite(position)
    ? Math.max(0, Math.min(position, spotifyDuration))
    : 0;
  spotifyProgress.value = String(safePosition);
  spotifyProgress.style.setProperty(
    "--progress",
    `${spotifyDuration ? (safePosition / spotifyDuration) * 100 : 0}%`,
  );
  spotifyTime.textContent = spotifyDuration
    ? `${formatPlaybackTime(safePosition)} / ${formatPlaybackTime(spotifyDuration)}`
    : "--:-- / --:--";
  spotifyProgress.setAttribute(
    "aria-valuetext",
    spotifyDuration
      ? `${formatPlaybackTime(safePosition)} of ${formatPlaybackTime(spotifyDuration)}`
      : "Playback duration unavailable",
  );
}

function resetSpotifyPlayback() {
  spotifyDuration = 0;
  spotifyProgress.max = "0";
  spotifyProgress.value = "0";
  spotifyProgress.disabled = true;
  spotifyProgress.style.setProperty("--progress", "0%");
  spotifyProgress.setAttribute("aria-valuetext", "Playback duration unavailable");
  spotifyTime.textContent = "--:-- / --:--";
}

function createSpotifyController() {
  if (
    !spotifyIframeApi
    || spotifyController
    || !objectReveal.open
    || objectToReturnTo?.dataset.object !== "music-box"
  ) {
    return;
  }

  const controllerTarget = document.createElement("div");
  spotifyEmbed.replaceChildren(controllerTarget);
  spotifyIframeApi.createController(
    controllerTarget,
    { uri: spotifyTrackUri, width: "100%", height: 152 },
    (controller) => {
      if (!objectReveal.open || objectToReturnTo?.dataset.object !== "music-box") {
        controller.pause();
        controller.destroy();
        return;
      }

      spotifyController = controller;
      spotifyEmbed.querySelector("iframe")?.setAttribute(
        "title",
        getContentText(
          "interactiveObjects.musicBox.spotify.iframeLabel",
          "Spotify player for As It Was by Harry Styles",
        ),
      );
      controller.addListener("ready", () => {
        if (spotifyController !== controller) return;
        spotifyStatus.hidden = true;
        spotifyFallback.hidden = true;
      });
      controller.addListener("playback_update", (event) => {
        if (spotifyController !== controller) return;
        updateSpotifyPlayback(event.data);
      });
    },
  );
}

function loadSpotifyPlayer() {
  resetSpotifyPlayback();
  spotifyFallback.hidden = true;
  spotifyStatus.textContent = "Loading Spotify player…";
  spotifyStatus.hidden = false;

  if (spotifyIframeApi) {
    createSpotifyController();
    return;
  }
  if (isSpotifyApiLoading) return;

  isSpotifyApiLoading = true;
  window.onSpotifyIframeApiReady = (iframeApi) => {
    clearTimeout(spotifyApiTimeout);
    spotifyApiTimeout = null;
    spotifyIframeApi = iframeApi;
    isSpotifyApiLoading = false;
    createSpotifyController();
  };

  const apiScript = document.createElement("script");
  apiScript.src = spotifyIframeApiUrl;
  apiScript.async = true;
  apiScript.addEventListener("error", () => {
    clearTimeout(spotifyApiTimeout);
    spotifyApiTimeout = null;
    isSpotifyApiLoading = false;
    spotifyFallback.hidden = false;
    spotifyStatus.hidden = true;
  }, { once: true });
  document.head.append(apiScript);
  spotifyApiTimeout = window.setTimeout(() => {
    if (spotifyIframeApi || !isSpotifyApiLoading) return;

    isSpotifyApiLoading = false;
    spotifyFallback.hidden = false;
    spotifyStatus.hidden = true;
  }, 12000);
}

function transitionToChapter(chapterId) {
  if (storyState.isTransitioning || storyState.currentChapter !== "arrival") return;

  const chapter = chapterSequence.find((item) => item.id === chapterId);
  if (!chapter || chapter.id !== "little-things") return;

  storyState.isTransitioning = true;
  opening.classList.add("is-entering");
  enterButton.disabled = true;
  hero.inert = true;
  masthead.inert = true;
  footnote.inert = true;
  arrivalStatus.textContent = getContentText(
    "ui.status.enteringChapter",
    "Entering chapter {number}: {title}.",
    { number: chapter.number, title: chapter.title },
  );

  chapterNumber.textContent = chapter.number;
  chapterName.textContent = chapter.title;
  littleThings.hidden = false;
  littleThings.inert = true;
  arrivalNote.setAttribute("aria-hidden", "true");

  window.requestAnimationFrame(() => {
    opening.classList.add("is-chapter-active");

    window.setTimeout(() => {
      littleThings.inert = false;
      storyState.currentChapter = chapter.id;
      storyState.isTransitioning = false;
      arrivalStatus.textContent = getContentText(
        "ui.status.chapter",
        "Chapter {number}: {title}.",
        { number: chapter.number, title: chapter.title },
      );
      chapterTitle.focus({ preventScroll: true });
    }, prefersReducedMotion() ? 0 : 850);
  });
}

function transitionToChristmasLetter(button) {
  if (storyState.isTransitioning || storyState.currentChapter !== "little-things") return;

  const chapter = chapterSequence.find((item) => item.id === "christmas-letter");
  if (!chapter) return;

  storyState.isTransitioning = true;
  roomEnvelopeToReturnTo = button;
  button.setAttribute("aria-expanded", "true");
  button.setAttribute(
    "aria-label",
    getContentText("interactiveObjects.envelope.openedLabel", "The Christmas letter is open"),
  );
  littleThings.inert = true;
  christmasLetter.inert = true;
  resetLetter();
  letterChapterNumber.textContent = chapter.number;
  letterChapterName.textContent = chapter.title;
  christmasLetter.hidden = false;
  arrivalStatus.textContent = getContentText(
    "ui.status.enteringChapter",
    "Entering chapter {number}: {title}.",
    { number: chapter.number, title: chapter.title },
  );

  window.requestAnimationFrame(() => {
    opening.classList.add("is-letter-active");
    const transitionDuration = prefersReducedMotion() ? 0 : 850;

    window.setTimeout(() => {
      storyState.currentChapter = chapter.id;
      storyState.isTransitioning = false;
      christmasLetter.inert = false;
      window.requestAnimationFrame(() => {
        sealedEnvelope.focus({ preventScroll: true });
        arrivalStatus.textContent = getContentText(
          "ui.status.chapter",
          "Chapter {number}: {title}.",
          { number: chapter.number, title: chapter.title },
        );
      });
    }, transitionDuration);
  });
}

function resetLetter() {
  letterJourney.classList.remove("is-opening", "is-emerging", "is-open");
  sealedEnvelope.disabled = false;
  sealedEnvelope.inert = false;
  sealedEnvelope.setAttribute("aria-expanded", "false");
  letterInvitation.hidden = false;
  letterInvitation.inert = false;
  letterInvitation.removeAttribute("aria-hidden");
  letterPaper.hidden = true;
  letterPaper.scrollTop = 0;
  letterContinue.disabled = true;
}

function updateLetterReadProgress() {
  if (letterPaper.hidden || !letterJourney.classList.contains("is-open")) return;

  const isAtEnd = letterPaper.scrollHeight <= letterPaper.clientHeight + 1
    || letterPaper.scrollTop + letterPaper.clientHeight >= letterPaper.scrollHeight - 24;
  const wasDisabled = letterContinue.disabled;
  letterContinue.disabled = !isAtEnd;

  if (wasDisabled && isAtEnd) {
    arrivalStatus.textContent = getContentText(
      "ui.status.letterRead",
      "You’ve reached the end of the letter. Continue when you’re ready.",
    );
  }
}

async function openSealedLetter() {
  if (
    storyState.currentChapter !== "christmas-letter"
    || storyState.isOpeningLetter
    || letterJourney.classList.contains("is-open")
  ) {
    return;
  }

  storyState.isOpeningLetter = true;
  sealedEnvelope.disabled = true;
  letterContinue.disabled = true;
  letterJourney.classList.add("is-opening");
  arrivalStatus.textContent = getContentText(
    "ui.status.waxOpening",
    "The wax seal is opening.",
  );

  await wait(prefersReducedMotion() ? 0 : 320);
  letterPaper.hidden = false;
  letterJourney.classList.add("is-emerging");
  await new Promise((resolve) => window.requestAnimationFrame(resolve));
  await wait(prefersReducedMotion() ? 0 : 300);
  letterJourney.classList.remove("is-emerging");
  letterJourney.classList.add("is-open");
  letterInvitation.inert = true;
  letterInvitation.setAttribute("aria-hidden", "true");

  await wait(prefersReducedMotion() ? 0 : 700);
  storyState.isOpeningLetter = false;
  letterPaper.focus({ preventScroll: true });
  updateLetterReadProgress();
  if (letterContinue.disabled) {
    arrivalStatus.textContent = getContentText(
      "ui.status.letterOpen",
      "The letter is open. Read through to the end to continue.",
    );
  }
}

function returnToLittleThings() {
  if (
    storyState.isTransitioning
    || storyState.isOpeningLetter
    || storyState.currentChapter !== "christmas-letter"
  ) {
    return;
  }

  storyState.isTransitioning = true;
  christmasLetter.inert = true;
  opening.classList.add("is-letter-leaving");
  arrivalStatus.textContent = getContentText(
    "ui.status.returningToRoom",
    "Returning to The Little Things.",
  );

  const transitionDuration = prefersReducedMotion() ? 0 : 850;

  window.setTimeout(() => {
    opening.classList.remove("is-letter-active", "is-letter-leaving");
    christmasLetter.hidden = true;
    christmasLetter.inert = false;
    littleThings.inert = false;
    resetLetter();
    storyState.currentChapter = "little-things";
    storyState.isTransitioning = false;

    const returnTarget = roomEnvelopeToReturnTo;
    if (returnTarget) {
      returnTarget.setAttribute("aria-expanded", "false");
      returnTarget.setAttribute(
        "aria-label",
        getContentText("interactiveObjects.envelope.accessibleLabel", "Read the Christmas letter"),
      );
    }
    roomEnvelopeToReturnTo = null;
    window.requestAnimationFrame(() => {
      returnTarget?.focus({ preventScroll: true });
      arrivalStatus.textContent = getContentText(
        "ui.status.roomRestored",
        "Back in The Little Things.",
      );
    });
  }, transitionDuration);
}

function wait(duration) {
  return new Promise((resolve) => window.setTimeout(resolve, duration));
}

async function transitionToSignature() {
  if (
    storyState.isTransitioning
    || storyState.isOpeningLetter
    || storyState.currentChapter !== "christmas-letter"
    || !letterJourney.classList.contains("is-open")
  ) {
    return;
  }

  const chapter = chapterSequence.find((item) => item.id === "signature");
  if (!chapter) return;

  storyState.isTransitioning = true;
  letterContinue.disabled = true;
  letterReturn.disabled = true;
  christmasLetter.inert = true;
  signatureChapterNumber.textContent = chapter.number;
  signatureChapterName.textContent = chapter.title;
  opening.classList.add("is-signature-transitioning");
  arrivalStatus.textContent = getContentText(
    "ui.status.signatureBeginning",
    "The room grows quiet.",
  );

  signatureScene.hidden = false;
  await new Promise((resolve) => window.requestAnimationFrame(resolve));
  opening.classList.add("is-signature-active");

  await wait(prefersReducedMotion() ? 0 : 1050);

  christmasLetter.hidden = true;
  opening.classList.remove("is-letter-active", "is-signature-transitioning");
  storyState.currentChapter = chapter.id;

  await wait(prefersReducedMotion() ? 0 : 500);
  signatureLetter.classList.add("is-visible");
  signatureScene.inert = false;
  signatureLetter.focus({ preventScroll: true });
  arrivalStatus.textContent = getContentText(
    "chapters.signature.closingMessage",
    "Perhaps someday, you'll understand everything I left between the lines.",
  );

  await wait(prefersReducedMotion() ? 0 : 900);
  signatureInk.classList.add("is-signing");
  await wait(prefersReducedMotion() ? 0 : 2700);
  arrivalStatus.textContent = getContentText(
    "ui.status.signatureComplete",
    "Gerryl's handwritten signature is complete.",
  );
  storyState.isTransitioning = false;
}

function openObject(objectId, button) {
  if (objectReveal.open || isClosingReveal) return;

  const contentKey = objectId === "music-box" ? "musicBox" : objectId;
  const fallbackLabel = objectId === "music-box" ? "Music box" : "object";
  const label = getContentText(
    `interactiveObjects.${contentKey}.label`,
    fallbackLabel,
  );
  const revealLabel = getContentText(
    `interactiveObjects.${contentKey}.revealLabel`,
    label,
  );

  objectToReturnTo = button;
  button.setAttribute("aria-expanded", "true");
  button.setAttribute(
    "aria-label",
    getContentText("ui.closeReveal", "Close {label} reveal", { label }),
  );
  revealObject.textContent = revealLabel;
  revealTitle.textContent = getContentText(
    `interactiveObjects.${contentKey}.title`,
    `[Add a title for ${label} in js/content.js]`,
  );
  revealDescription.textContent = getContentText(
    `interactiveObjects.${contentKey}.description`,
    `[Add a description of this interactive object in js/content.js]`,
  );
  const isMusicBox = objectId === "music-box";
  spotifyNowPlaying.hidden = !isMusicBox;
  objectReveal.classList.toggle("object-reveal--music", isMusicBox);
  if (isMusicBox) {
    const trackUrl = getContentText(
      "interactiveObjects.musicBox.spotify.trackUrl",
      "https://open.spotify.com/track/4LRPiXqCikLlN15c3yImP7",
    );
    const coverUrl = findContentValue("interactiveObjects.musicBox.spotify.coverUrl");
    const hasCover = typeof coverUrl === "string" && Boolean(coverUrl.trim());
    spotifyFallback.textContent = getContentText(
      "interactiveObjects.musicBox.spotify.fallbackMessage",
      "Spotify couldn't load. Listen to the full track on Spotify.",
    );
    spotifyOpenLabel.textContent = getContentText(
      "interactiveObjects.musicBox.spotify.openLabel",
      "Listen on Spotify",
    );
    spotifyOpenLink.href = trackUrl;
    spotifyArtwork.alt = `Cover art for ${revealTitle.textContent} by ${revealDescription.textContent}`;
    spotifyArtwork.removeAttribute("src");
    spotifyArtwork.hidden = !hasCover;
    spotifyArtworkFallback.hidden = Boolean(hasCover);
    if (hasCover) {
      spotifyArtwork.src = coverUrl;
    }
    spotifyFallback.hidden = true;
  }
  objectReveal.showModal();
  if (isMusicBox) loadSpotifyPlayer();
}

function closeObjectReveal() {
  if (!objectReveal.open) return;

  isClosingReveal = true;
  objectReveal.close();
}

enterButton.addEventListener("click", () => {
  transitionToChapter("little-things");
});

roomScene.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest(".room-object");
  if (!button) return;

  if (button.dataset.object === "envelope") {
    transitionToChristmasLetter(button);
  } else {
    openObject(button.dataset.object, button);
  }
});

sealedEnvelope.addEventListener("click", openSealedLetter);
letterPaper.addEventListener("scroll", updateLetterReadProgress, { passive: true });
letterContinue.addEventListener("click", transitionToSignature);
letterReturn.addEventListener("click", returnToLittleThings);
revealReturnButton.addEventListener("click", closeObjectReveal);
objectReveal.addEventListener("cancel", () => {
  isClosingReveal = true;
});

objectReveal.addEventListener("close", () => {
  clearTimeout(spotifyApiTimeout);
  spotifyApiTimeout = null;
  if (!spotifyIframeApi) isSpotifyApiLoading = false;
  if (spotifyController) {
    spotifyController.pause();
    spotifyController.destroy();
    spotifyController = null;
  }
  spotifyEmbed.replaceChildren();
  resetSpotifyPlayback();
  spotifyStatus.hidden = true;
  spotifyFallback.hidden = true;
  spotifyNowPlaying.hidden = true;
  objectReveal.classList.remove("object-reveal--music");

  const returnTarget = objectToReturnTo;
  objectToReturnTo = null;
  isClosingReveal = false;
  if (!returnTarget) return;

  returnTarget.setAttribute("aria-expanded", "false");
  const contentKey = returnTarget.dataset.object === "music-box"
    ? "musicBox"
    : returnTarget.dataset.object;
  returnTarget.setAttribute(
    "aria-label",
    getContentText(
      `interactiveObjects.${contentKey}.accessibleLabel`,
      "Open the music box",
    ),
  );
  returnTarget.focus({ preventScroll: true });
});

spotifyProgress.addEventListener("input", () => {
  const position = Number(spotifyProgress.value);
  spotifyProgress.style.setProperty(
    "--progress",
    `${spotifyDuration ? (position / spotifyDuration) * 100 : 0}%`,
  );
  spotifyTime.textContent = `${formatPlaybackTime(position)} / ${formatPlaybackTime(spotifyDuration)}`;
});

spotifyProgress.addEventListener("change", () => {
  if (spotifyController && spotifyDuration) {
    const position = Number(spotifyProgress.value);
    spotifyController.seek(Math.round(position / 1000));
  }
});

objectReveal.addEventListener("click", (event) => {
  if (event.target === objectReveal) closeObjectReveal();
});

spotifyArtwork.addEventListener("error", () => {
  spotifyArtwork.hidden = true;
  spotifyArtworkFallback.hidden = false;
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !objectReveal.open) return;

  event.preventDefault();
  closeObjectReveal();
});
