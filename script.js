const MARKDOWN_FILE = "./chat/다들뭐해 3e6ae0090c798034ba3fc6e0aa09aabb.md";

// 聊天圖片／影片都放在 images/，md 裡只寫檔名就好；http 開頭的網址則維持原樣
function resolveMediaPath(fileName) {
  return /^https?:\/\//.test(fileName) ? fileName : `./images/${fileName}`;
}

const AVATAR_IMAGES = {
  SION: "sion-lover-boy.JPG",
  RIKU: "riku-lover-boy.JPG",
  YUSHI: "yushi-lover-boy.JPG",
  JAEHEE: "jaehee-lover-boy.JPG",
  RYO: "ryo-lover-boy.JPG",
  SAKUYA: "sakuya-lover-boy.JPG"
};

// 找出「成員名稱＋日期時間」的標題行
const HEADER_REGEX =
  /^\s*\*\*([A-Z]+)\s+(20\d{2}\/\d{1,2}\/\d{1,2}[^*\n]+)\*\*\s*$/gm;

// 依原始順序處理圖片與文字連結
const TOKEN_REGEX =
  /!\[([^\]]*)\]\(([^)\n]+)\)|\[([\s\S]*?)\]\((https?:\/\/[^)\s]+)\)/g;

/* ---------- 建立訊息的小工具 ---------- */

function createAvatar(username) {
  const avatar = document.createElement("div");
  avatar.className = "avatar";

  const avatarFile = AVATAR_IMAGES[username.toUpperCase()];
  if (avatarFile) {
    const img = document.createElement("img");
    img.src = `./avatars/${avatarFile}`;
    img.alt = username;
    avatar.append(img);
  } else {
    avatar.textContent = username.charAt(0);
  }
  return avatar;
}

function createInfo(username, timestamp) {
  const info = document.createElement("div");
  info.className = "message-info";

  const name = document.createElement("span");
  name.className = "username";
  name.textContent = username;

  const time = document.createElement("span");
  time.className = "timestamp";
  time.textContent = timestamp;

  info.append(name, time);
  return info;
}

function createText(text) {
  text = text.trim();
  if (!text) return null;

  const el = document.createElement("div");
  el.className = "message-text";
  el.style.whiteSpace = "pre-wrap"; // 保留文字藝術的換行與空白
  el.textContent = text;
  return el;
}

function createMedia(alt, fileName) {
  const extension = fileName.split(".").pop().toLowerCase();

  if (["mov", "mp4", "webm"].includes(extension)) {
    const video = document.createElement("video");
    video.className = "message-image";
    video.src = resolveMediaPath(fileName);
    video.controls = true;
    video.preload = "metadata";
    return video;
  }

  const image = document.createElement("img");
  image.className = "message-image";
  image.src = resolveMediaPath(fileName);
  image.alt = alt || "聊天圖片";
  return image;
}

function createLink(linkText, linkUrl) {
  // 連結文字本身是圖片 Markdown → 可點擊的預覽圖
  const imageMatch = linkText.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);

  if (imageMatch) {
    const image = document.createElement("img");
    image.className = "message-image";
    image.src = resolveMediaPath(imageMatch[2].trim());
    image.alt = imageMatch[1] || "聊天圖片";

    const link = document.createElement("a");
    link.href = linkUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(image);
    return link;
  }

  // 特定 Google Drive 連結 → 改用本機 gif
  if (linkUrl.includes("drive.google.com/file/d/1LgVqW2z1ur3rzaysvCNsV3KIzHIhDsy0")) {
    const image = document.createElement("img");
    image.className = "message-image";
    image.src = "./images/이게뭔데.gif";
    image.alt = "이게뭔데.gif";
    return image;
  }

  const link = document.createElement("a");
  link.href = linkUrl;
  link.textContent = linkText;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.style.color = "#00a8fc";
  link.style.textDecoration = "none";
  return link;
}

/* ---------- 把一則訊息的內容轉成 DOM ---------- */

function renderContent(content, messageContent) {
  let lastIndex = 0;
  let match;

  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(content)) !== null) {
    const textEl = createText(content.slice(lastIndex, match.index));
    if (textEl) messageContent.append(textEl);

    if (match[1] !== undefined) {
      messageContent.append(createMedia(match[1], match[2].trim()));
    } else {
      messageContent.append(createLink(match[3], match[4]));
    }

    lastIndex = TOKEN_REGEX.lastIndex;
  }

  const rest = createText(content.slice(lastIndex));
  if (rest) messageContent.append(rest);
}

/* ---------- 讀取 Markdown 並顯示 ---------- */

async function loadMarkdown() {
  const response = await fetch(MARKDOWN_FILE);

  if (!response.ok) {
    throw new Error("Markdown 檔案讀取失敗：" + response.status);
  }

  const markdown = await response.text();
  const container = document.getElementById("markdown-messages");
  container.replaceChildren();

  const headers = [...markdown.matchAll(HEADER_REGEX)];

  headers.forEach((header, index) => {
    const username = header[1];
    const timestamp = header[2].trim().replace(/\\?\*+$/g, "").trim();

    const start = header.index + header[0].length;
    const end =
      index + 1 < headers.length ? headers[index + 1].index : markdown.length;

    const content = markdown.slice(start, end).trim();
    if (!content) return;

    const message = document.createElement("div");
    message.className = "message";

    const messageContent = document.createElement("div");
    messageContent.className = "message-content";
    messageContent.append(createInfo(username, timestamp));
    renderContent(content, messageContent);

    message.append(createAvatar(username), messageContent);
    container.append(message);
  });

  console.log("解析到的成員訊息數量：", headers.length);
}

loadMarkdown().catch((error) => {
  console.error(error);
});

/* ---------- 側邊欄互動 ---------- */

const menuToggle = document.getElementById("menu-toggle");
const sidebar = document.querySelector(".sidebar");

// 手機版：開關選單
menuToggle.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

// 點頻道：切換高亮，並收起手機選單
document.querySelectorAll(".sidebar .channel").forEach((channel) => {
  channel.addEventListener("click", () => {
    document
      .querySelectorAll(".sidebar .channel")
      .forEach((item) => item.classList.remove("active"));

    channel.classList.add("active");
    sidebar.classList.remove("open");
  });
});

// 點分類標題：收合／展開
document.querySelectorAll(".channel-group .category").forEach((category) => {
  category.addEventListener("click", () => {
    category.closest(".channel-group").classList.toggle("collapsed");
  });
});