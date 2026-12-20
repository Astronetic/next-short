(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const DEFAULT_ENABLED = true;
  const COOLDOWN_MS = 1500;
  const END_WINDOW_SECONDS = 1;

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

  function isVisible(element) {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isActiveVideo(video) {
    const renderer = video.closest("ytd-reel-video-renderer");
    if (renderer) {
      if (renderer.hasAttribute("is-active")) return true;
      const rect = renderer.getBoundingClientRect();
      const inView = rect.top >= -rect.height / 2 && rect.top <= window.innerHeight / 2;
      return inView && isVisible(video);
    }
    return isVisible(video);
  }

  function clickNextButton() {
    const selectors = [
      "#navigation-button-down button",
      "ytd-shorts #navigation-button-down button",
      "button[aria-label='Next video']",
      "button[aria-label='Next reel']",
      "button[aria-label='Следующее видео']",
      "button[aria-label='Następny film']"
    ];

    for (const selector of selectors) {
      const button = document.querySelector(selector);
      if (button) {
        button.click();
        return true;
      }
    }

    const renderer = document.querySelector("ytd-reel-video-renderer[is-active]");
    if (renderer) {
      const nextRenderer = renderer.nextElementSibling;
      if (nextRenderer) {
        const link = nextRenderer.querySelector("a[href^='/shorts/']");
        if (link) {
          link.click();
          return true;
        }
      }
    }

    return false;
  }

  function pressDownArrow() {
    const eventInit = {
      key: "ArrowDown",
      code: "ArrowDown",
      keyCode: 40,
      which: 40,
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window
    };

    const targets = [window, document, document.body, document.documentElement];
    for (const target of targets) {
      target.dispatchEvent(new KeyboardEvent("keydown", eventInit));
      target.dispatchEvent(new KeyboardEvent("keyup", eventInit));
    }
  }

  function scrollShortsContainer() {
    const containers = [
      document.querySelector("ytd-shorts #shorts-container"),
      document.querySelector("#shorts-inner-container"),
      document.querySelector("ytd-shorts"),
      document.scrollingElement
    ].filter(Boolean);

    for (const container of containers) {
      if (typeof container.scrollBy === "function") {
        container.scrollBy({ top: window.innerHeight, behavior: "smooth" });
      }
    }
  }

  function goToNextShort() {
    const now = Date.now();
    if (now - lastAdvanceAt < COOLDOWN_MS) return;
    if (!isShortsPage() || !enabled) return;
    lastAdvanceAt = now;

    const clicked = clickNextButton();
    pressDownArrow();

    if (!clicked) {
      scrollShortsContainer();
    }
  }

  function attach(video) {
    if (!(video instanceof HTMLVideoElement)) return;
    if (video.dataset.nextshortAttached === "true") return;
    video.dataset.nextshortAttached = "true";

    let lastTime = 0;
    let triggeredForLoop = false;

    const maybeAdvance = (reason) => {
      if (!enabled || !isShortsPage()) return;
      if (!isActiveVideo(video)) return;
      goToNextShort();
      // keep a small marker for debugging in DevTools
      video.dataset.nextshortLastAdvance = `${reason}:${Date.now()}`;
    };

    const check = () => {
      if (!enabled || !isShortsPage()) return;
      if (!isActiveVideo(video)) return;
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;

      const currentTime = video.currentTime;
      const duration = video.duration;
      const nearEnd = lastTime >= duration - END_WINDOW_SECONDS;
      const jumpedToStart = currentTime <= END_WINDOW_SECONDS && currentTime < lastTime;

      if (nearEnd && jumpedToStart && !triggeredForLoop) {
        triggeredForLoop = true;
        maybeAdvance("loop");
      }

      if (currentTime > END_WINDOW_SECONDS + 0.2 && currentTime < duration - END_WINDOW_SECONDS) {
        triggeredForLoop = false;
      }

      lastTime = currentTime;
    };

    video.addEventListener("timeupdate", check);

    video.addEventListener("ended", () => {
      triggeredForLoop = false;
      maybeAdvance("ended");
    });

    video.addEventListener("loadedmetadata", () => {
      lastTime = 0;
      triggeredForLoop = false;
    });
  }

  function scan() {
    if (!isShortsPage()) return;
    document.querySelectorAll("video").forEach(attach);
  }

  function handleStorageChange(changes, area) {
    const enabledChange = changes.enabled;
    if ((area === "sync" || area === "local") && enabledChange) {
      enabled = Boolean(enabledChange.newValue);
    }
  }

  loadSetting().then(scan);

  if (api && api.storage && api.storage.onChanged) {
    api.storage.onChanged.addListener(handleStorageChange);
  }

  const observer = new MutationObserver(() => {
    if (isShortsPage()) scan();
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener("yt-navigate-finish", () => {
    if (isShortsPage()) scan();
  });

  setInterval(scan, 1000);
})();
