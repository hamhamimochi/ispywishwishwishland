/* ---------- Settings ---------- */

function readSetting(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveSetting(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {}
}

/* ---------- Theme ---------- */

const deviceDark = window.matchMedia("(prefers-color-scheme: dark)");

function getDeviceTheme() {
  return deviceDark.matches ? "dark" : "light";
}

function applyTheme() {
  document.documentElement.dataset.theme = readSetting("theme") || getDeviceTheme();
}

function toggleTheme() {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  saveSetting("theme", root.dataset.theme === getDeviceTheme() ? null : root.dataset.theme);
}

deviceDark.addEventListener("change", applyTheme);
applyTheme();

/* ---------- Elements ---------- */

function createImage(src, alt, className = "") {
  const image = document.createElement("img");
  if (className) image.className = className;
  image.src = src;
  image.alt = alt;
  return image;
}

function createNewTabLink(url, ...content) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.append(...content);
  return link;
}
