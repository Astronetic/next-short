const api = globalThis.browser ?? globalThis.chrome;
const toggle = document.getElementById("auto-next");
const DEFAULT_ENABLED = true;

async function load() {
  try {
    const data = await api.storage.sync.get({ enabled: DEFAULT_ENABLED });
    toggle.setAttribute("aria-checked", String(data.enabled));
  } catch (_) {
    toggle.setAttribute("aria-checked", String(DEFAULT_ENABLED));
  }
}

toggle.addEventListener("click", async () => {
  const enabled = toggle.getAttribute("aria-checked") !== "true";
  toggle.setAttribute("aria-checked", String(enabled));

  try {
    await api.storage.sync.set({ enabled });
  } catch (_) {
    // Ignore storage errors and keep the local UI state.
  }
});

load();
