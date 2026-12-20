(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const DEFAULT_ENABLED = true;
  const COOLDOWN_MS = 1500;
  const END_THRESHOLD_SECONDS = 0.35;

  let enabled = DEFAULT_ENABLED;
  let lastAdvanceAt = 0;

  async function loadSetting() {
    try {
      const data = await api.storage.sync.get({ enabled: DEFAULT_ENABLED });
      enabled = Boolean(data.enabled);
    } catch (_) {
      enabled = DEFAULT_ENABLED;
    }
  }

  function isShortsPage() {
    return location.pathname.startsWith("/shorts/");
  }

  function isActiveVideo(video) {
    const renderer = video.closest("ytd-reel-video-renderer");
    if (!renderer) return true;
    return renderer.hasAttribute("is-active");
  }

  function getNextButton() {
    const selectors = [
      "#navigation-button-down button",
      "ytd-shorts .navigation-container #navigation-button-down button",
      "button[aria-label='Next video']",
      "button[aria-label='Следующее видео']"
    ];

    for (const selector of selectors) {
      const button = document.querySelector(selector);
      if (button) return button;
    }

    return null;
  }

  function goToNextShort() {
    const now = Date.now();
    if (now - lastAdvanceAt < COOLDOWN_MS) return;
    lastAdvanceAt = now;

    const nextButton = getNextButton();
    if (nextButton) {
      nextButton.click();
      return;
    }

    window.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        code: "ArrowDown",
        keyCode: 40,
        which: 40,
        bubbles: true
      })
    );
  }

  function attach(video) {
    if (!(video instanceof HTMLVideoElement)) return;
    if (video.dataset.nextshortAttached === "true") return;
    video.dataset.nextshortAttached = "true";

    let wasNearEnd = false;

    const check = () => {
      if (!enabled || !isShortsPage()) return;
      if (!isActiveVideo(video)) return;
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;

      const remaining = video.duration - video.currentTime;

      if (remaining <= END_THRESHOLD_SECONDS) {
        wasNearEnd = true;
      }

      if (wasNearEnd && video.currentTime < END_THRESHOLD_SECONDS) {
        wasNearEnd = false;
        goToNextShort();
      }
    };

    video.addEventListener("timeupdate", check);

    video.addEventListener("ended", () => {
      if (!enabled || !isShortsPage()) return;
      if (!isActiveVideo(video)) return;
      wasNearEnd = false;
      goToNextShort();
    });

    video.addEventListener("seeked", () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      if (video.duration - video.currentTime > 1) {
        wasNearEnd = false;
      }
    });
  }

  function scan() {
    if (!isShortsPage()) return;
    document.querySelectorAll("ytd-reel-video-renderer video, ytd-shorts video").forEach(attach);
  }

  function handleStorageChange(changes, area) {
    if (area !== "sync" || !changes.enabled) return;
    enabled = Boolean(changes.enabled.newValue);
  }

  loadSetting();
  scan();

  if (api.storage && api.storage.onChanged) {
    api.storage.onChanged.addListener(handleStorageChange);
  }

  const observer = new MutationObserver(() => {
    if (isShortsPage()) scan();
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener("yt-navigate-finish", () => {
    if (isShortsPage()) scan();
  });
})();
