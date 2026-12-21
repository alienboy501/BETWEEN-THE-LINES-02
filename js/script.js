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
const revealMessage = document.querySelector("#reveal-message");
const youtubePlayerCard = document.querySelector("#youtube-player");
const youtubeEmbed = document.querySelector("#youtube-embed");
const youtubeStatus = document.querySelector("#youtube-status");
const youtubeProgress = document.querySelector("#youtube-progress");
const youtubeTime = document.querySelector("#youtube-time");
const youtubeTrack = document.querySelector("#youtube-track");
const youtubeArtwork = document.querySelector("#youtube-artwork");
const youtubePlaybackState = document.querySelector(".youtube-player__now-playing");
const youtubeFallbackLink = document.querySelector(".youtube-player__fallback");
const revealReturnButton = document.querySelector(".object-reveal__return");
const letterJourney = document.querySelector("#letter-journey");
const letterInvitation = document.querySelector(".letter-invitation");
const sealedEnvelope = document.querySelector(".sealed-envelope");
const letterPaper = document.querySelector("#christmas-letter-paper");
const letterContinue = document.querySelector(".letter-continue");
const letterReturn = document.querySelector(".letter-return");
const signatureLetter = document.querySelector(".signature-letter");
const signatureInk = document.querySelector(".signature-ink");
const endingScene = document.querySelector("#ending-scene");
const endingEnvelope = document.querySelector(".closing-envelope");
const endingMessage = document.querySelector(".ending-message");
const storyState = {
  currentChapter: "arrival",
  isTransitioning: false,
  isOpeningLetter: false,
};

let objectToReturnTo = null;
let roomEnvelopeToReturnTo = null;
let isClosingReveal = false;
const youtubeVideoId = getContentText(
  "interactiveObjects.musicBox.youtube.videoId",
  "mpxEUex3dek",
);
const youtubeIframeApiUrl = "https://www.youtube.com/iframe_api";
let youtubePlayer = null;
let isYouTubeApiLoading = false;
let youtubeDuration = 0;
let youtubeApiTimeout = null;
let youtubeProgressTimer = null;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function formatPlaybackTime(seconds) {
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainder = totalSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function updateYouTubePlayback() {
  if (!youtubePlayer) return;

  const duration = youtubePlayer.getDuration();
  const position = youtubePlayer.getCurrentTime();
  if (Number.isFinite(duration) && duration > 0) {
    youtubeDuration = duration;
    youtubeProgress.max = String(duration);
    youtubeProgress.disabled = false;
  }

  const safePosition = Number.isFinite(position)
    ? Math.max(0, Math.min(position, youtubeDuration))
    : 0;
  youtubeProgress.value = String(safePosition);
  youtubeProgress.style.setProperty(
    "--progress",
    `${youtubeDuration ? (safePosition / youtubeDuration) * 100 : 0}%`,
  );
  youtubeTime.textContent = youtubeDuration
    ? `${formatPlaybackTime(safePosition)} / ${formatPlaybackTime(youtubeDuration)}`
    : "--:-- / --:--";
  youtubeProgress.setAttribute(
    "aria-valuetext",
    youtubeDuration
      ? `${formatPlaybackTime(safePosition)} of ${formatPlaybackTime(youtubeDuration)}`
      : "Playback duration unavailable",
  );
}

function resetYouTubePlayback() {
  youtubeDuration = 0;
  youtubeProgress.max = "0";
  youtubeProgress.value = "0";
  youtubeProgress.disabled = true;
  youtubeProgress.style.setProperty("--progress", "0%");
  youtubeProgress.setAttribute("aria-valuetext", "Playback duration unavailable");
  youtubeTime.textContent = "--:-- / --:--";
}

function createYouTubePlayer() {
  if (
    !window.YT?.Player
    || youtubePlayer
    || !objectReveal.open
    || objectToReturnTo?.dataset.object !== "music-box"
  ) {
    return;
  }

  const iframe = document.createElement("iframe");
  const embedUrl = new URL(`https://www.youtube.com/embed/${encodeURIComponent(youtubeVideoId)}`);
  embedUrl.searchParams.set("enablejsapi", "1");
  embedUrl.searchParams.set("autoplay", "0");
  embedUrl.searchParams.set("controls", "1");
  embedUrl.searchParams.set("playsinline", "1");
  embedUrl.searchParams.set("rel", "0");
  if (window.location.origin !== "null") {
    embedUrl.searchParams.set("origin", window.location.origin);
  }
  iframe.className = "youtube-player__frame";
  iframe.title = getContentText(
    "interactiveObjects.musicBox.youtube.iframeLabel",
    "YouTube player",
  );
  iframe.setAttribute("type", "text/html");
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.allow = "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.allowFullscreen = true;
  iframe.src = embedUrl.toString();
  youtubeEmbed.replaceChildren(iframe);
  youtubePlayer = new window.YT.Player(iframe, {
    events: {
      onReady: (event) => {
        if (youtubePlayer !== event.target) return;
        event.target.getIframe().title = getContentText(
          "interactiveObjects.musicBox.youtube.iframeLabel",
          "YouTube player",
        );
        event.target.getIframe().referrerPolicy = "strict-origin-when-cross-origin";
        youtubeStatus.hidden = true;
        youtubePlaybackState.textContent = "Ready to play";
        updateYouTubePlayback();
        youtubeProgressTimer = window.setInterval(updateYouTubePlayback, 500);
      },
      onStateChange: (event) => {
        const states = window.YT.PlayerState;
        if (event.data === states.PLAYING) {
          youtubePlaybackState.textContent = "Now playing";
        } else if (event.data === states.PAUSED) {
          youtubePlaybackState.textContent = "Paused";
        } else if (event.data === states.ENDED) {
          youtubePlaybackState.textContent = "Track complete";
        } else if (event.data === states.CUED) {
          youtubePlaybackState.textContent = "Ready to play";
        }
        updateYouTubePlayback();
      },
      onError: (event) => {
        if (youtubePlayer !== event.target) return;
        if (youtubeProgressTimer !== null) {
          clearInterval(youtubeProgressTimer);
          youtubeProgressTimer = null;
        }
        youtubeStatus.textContent = "This video can't play here. Open it on YouTube instead.";
        youtubeStatus.hidden = false;
        youtubePlaybackState.textContent = "Unavailable";
      },
    },
  });
}

function loadYouTubePlayer() {
  resetYouTubePlayback();
  youtubeStatus.textContent = "Loading the YouTube player…";
  youtubeStatus.hidden = false;
  youtubePlaybackState.textContent = "Ready to play";

  if (window.YT?.Player) {
    createYouTubePlayer();
    return;
  }
  if (isYouTubeApiLoading) return;

  isYouTubeApiLoading = true;
  window.onYouTubeIframeAPIReady = () => {
    clearTimeout(youtubeApiTimeout);
    youtubeApiTimeout = null;
    isYouTubeApiLoading = false;
    createYouTubePlayer();
  };

  const apiScript = document.createElement("script");
  apiScript.src = youtubeIframeApiUrl;
  apiScript.async = true;
  apiScript.addEventListener("error", () => {
    clearTimeout(youtubeApiTimeout);
    youtubeApiTimeout = null;
    isYouTubeApiLoading = false;
    youtubeStatus.textContent = "The YouTube player could not load. Try opening the track on YouTube instead.";
    youtubeStatus.hidden = false;
  }, { once: true });
  document.head.append(apiScript);
  youtubeApiTimeout = window.setTimeout(() => {
    if (window.YT?.Player || !isYouTubeApiLoading) return;

    isYouTubeApiLoading = false;
    youtubeStatus.textContent = "YouTube is taking too long to load. Try opening the track on YouTube instead.";
    youtubeStatus.hidden = false;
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
  sealedEnvelope.removeAttribute("aria-busy");
  letterReturn.disabled = false;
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
  sealedEnvelope.setAttribute("aria-expanded", "true");
  sealedEnvelope.setAttribute("aria-busy", "true");
  letterReturn.disabled = true;
  letterContinue.disabled = true;
  letterJourney.classList.add("is-opening");
  arrivalStatus.textContent = getContentText(
    "ui.status.waxOpening",
    "The wax seal is opening.",
  );

  await wait(prefersReducedMotion() ? 0 : 320);
  letterPaper.hidden = false;
  const revealElements = letterPaper.querySelectorAll(
    ".letter-greeting, .letter-main-message, .letter-closing, .letter-final-sentence, .letter-signature, .letter-sender",
  );
  revealElements.forEach((element, index) => {
    element.style.setProperty("--reveal-delay", `${Math.min(index * 45, 420)}ms`);
  });
  letterJourney.classList.add("is-emerging");
  await new Promise((resolve) => window.requestAnimationFrame(resolve));
  await wait(prefersReducedMotion() ? 0 : 300);
  letterJourney.classList.remove("is-emerging");
  letterJourney.classList.add("is-open");
  letterInvitation.inert = true;
  letterInvitation.setAttribute("aria-hidden", "true");

  await wait(prefersReducedMotion() ? 0 : 700);
  storyState.isOpeningLetter = false;
  sealedEnvelope.removeAttribute("aria-busy");
  letterReturn.disabled = false;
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
  if (storyState.isOpeningLetter) {
    await wait(prefersReducedMotion() ? 50 : 800);
  }
  if (storyState.isTransitioning) {
    await wait(prefersReducedMotion() ? 50 : 900);
  }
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

  if (!prefersReducedMotion()) {
    await wait(1200);
    signatureLetter.classList.add("is-folding");
    await wait(1050);
  }

  signatureScene.hidden = true;
  signatureScene.inert = true;
  endingScene.hidden = false;
  endingScene.inert = true;
  window.requestAnimationFrame(() => {
    endingScene.classList.add("is-visible");
  });

  await wait(prefersReducedMotion() ? 0 : 900);
  endingEnvelope.classList.add("is-closing");
  await wait(prefersReducedMotion() ? 0 : 1200);
  endingEnvelope.classList.add("is-sealed");
  endingMessage.classList.add("is-visible");
  endingScene.inert = false;
  endingScene.classList.add("is-finished");
  endingMessage.setAttribute("tabindex", "-1");
  endingMessage.focus({ preventScroll: true });
  signatureLetter.classList.remove("is-folding", "is-visible");
  signatureInk.classList.remove("is-signing");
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
  revealMessage.textContent = getContentText(
    `hiddenMessages.${contentKey}`,
    `[Add a hidden message for ${label} in js/content.js]`,
  );
  const isMusicBox = objectId === "music-box";
  youtubePlayerCard.hidden = !isMusicBox;
  objectReveal.classList.toggle("object-reveal--music-box", isMusicBox);
  if (isMusicBox) {
    const trackTitle = getContentText("interactiveObjects.musicBox.youtube.title", "her");
    const trackArtist = getContentText("interactiveObjects.musicBox.youtube.artist", "JVKE");
    const coverUrl = findContentValue("interactiveObjects.musicBox.youtube.coverUrl");

    youtubeTrack.replaceChildren(
      document.createTextNode(`${trackTitle} `),
      Object.assign(document.createElement("span"), { textContent: "·" }),
      document.createTextNode(` ${trackArtist}`),
    );
    if (typeof coverUrl === "string" && coverUrl.trim()) {
      youtubeArtwork.src = coverUrl;
      youtubeArtwork.hidden = false;
    } else {
      youtubeArtwork.removeAttribute("src");
      youtubeArtwork.hidden = true;
    }
    if (youtubeFallbackLink) {
      youtubeFallbackLink.href = `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeVideoId)}`;
    }
  }
  objectReveal.showModal();
  if (isMusicBox) loadYouTubePlayer();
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
  clearTimeout(youtubeApiTimeout);
  youtubeApiTimeout = null;
  if (!window.YT?.Player) isYouTubeApiLoading = false;
  if (youtubeProgressTimer !== null) {
    clearInterval(youtubeProgressTimer);
    youtubeProgressTimer = null;
  }
  if (youtubePlayer) {
    youtubePlayer.destroy();
    youtubePlayer = null;
  }
  youtubeEmbed.replaceChildren();
  resetYouTubePlayback();
  youtubeStatus.hidden = true;
  youtubePlayerCard.hidden = true;
  objectReveal.classList.remove("object-reveal--music-box");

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

youtubeProgress.addEventListener("input", () => {
  const position = Number(youtubeProgress.value);
  youtubeProgress.style.setProperty(
    "--progress",
    `${youtubeDuration ? (position / youtubeDuration) * 100 : 0}%`,
  );
  youtubeTime.textContent = `${formatPlaybackTime(position)} / ${formatPlaybackTime(youtubeDuration)}`;
});

youtubeProgress.addEventListener("change", () => {
  if (youtubePlayer && youtubeDuration) {
    youtubePlayer.seekTo(Number(youtubeProgress.value), true);
  }
});

objectReveal.addEventListener("click", (event) => {
  if (event.target === objectReveal) closeObjectReveal();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !objectReveal.open) return;

  event.preventDefault();
  closeObjectReveal();
});
