/* =====================================================
   設定區：之後要新增頻道、成員，只要改這裡
   ===================================================== */

// 頻道名稱裡包含 match 的字，就會讀取對應的 md 檔
const CHANNELS = [
  { match: "사용설명서", file: "./chat/WISH LAND 使用說明書.md" },
  { match: "다들뭐해", file: "./chat/다들뭐해 3e6ae0090c798034ba3fc6e0aa09aabb.md" }
];

// 發話者名稱（大寫）對應的頭像，放在 avatars/ 資料夾
const AVATAR_IMAGES = {
  "WISH LAND": "wish-land.jpg",
  SION: "sion-lover-boy.JPG",
  RIKU: "riku-lover-boy.JPG",
  YUSHI: "yushi-lover-boy.JPG",
  JAEHEE: "jaehee-lover-boy.JPG",
  RYO: "ryo-lover-boy.JPG",
  SAKUYA: "sakuya-lover-boy.JPG"
};

// Google Drive 檔案 id → 放在 images/ 裡的檔名
// 把 Drive 上的檔案下載下來放進 images/，再把檔名填在右邊（留空的就會用 Drive 嵌入播放器）
// id 就是網址 drive.google.com/file/d/【這一段】/view 中間的那串
const DRIVE_LOCAL_FILES = {
  "1LgVqW2z1ur3rzaysvCNsV3KIzHIhDsy0": "이게뭔데.gif",
  "1xg9oo7GQwhZSlXdfy-caNTi7lhtoZh9S": "", // 公告 10/2 第 1 個
  "18Ti4Ss6Ae1o2SmOleUxBq4dRHsIVgXSb": "", // 第 2 個
  "1P86vhxSV9g_xG9mqSYhWPf8-MKOQHPNr": "", // 第 3 個
  "1QtcKnI5dBmwIKCtyLoDOYqD4EOnl9zZ0": "", // 第 4 個
  "1YCLtV46SqDIysI_4z9a_CCSBwpIyEH7L": "", // 第 5 個
  "1RiXqubve3-hFwaKQRqaYlY9qE5Vcc809": ""  // 第 6 個
};

// 聊天圖片／影片都放在 images/，md 裡只寫檔名就好；http 開頭的網址則維持原樣
function resolveMediaPath(fileName) {
  return /^https?:\/\//.test(fileName) ? fileName : `./images/${fileName}`;
}

/* =====================================================
   解析用的正則
   ===================================================== */

// 訊息標題：**名字 日期時間**
// 同時支援：
//   **RIKU 2026/9/25 下午4:14**
//   [**WISH LAND @2026年9月20日 下午11:00**](連結)
//   **WISH LAND 2026年9月30日 下午9:00**
const HEADER_REGEX =
  /^\s*\[?\*\*([^*\n]+?)\s+@?(20\d{2}(?:\/|年)\d{1,2}(?:\/|月)\d{1,2}[^*\n]*)\*\*\]?(?:\([^)\n]*\))?\s*$/gm;

// 內容裡的三種特殊東西：圖片／影片、連結、引用區塊
//   1,2 = 圖片（alt, 路徑）  3,4 = 連結（文字, 網址）  5 = 引用
const TOKEN_REGEX =
  /!\[([^\]]*)\]\(([^)\n]+)\)|\[([\s\S]*?)\]\((https?:\/\/[^)\s]+)\)|^(>[^\n]*(?:\n>[^\n]*)*)/gm;

// 整段用全形括號包起來的說明文字（以「（」開頭、行尾是「）」）→ 灰底
const NOTE_REGEX = /^（[\s\S]*?）[ \t]*$/gm;

// Google Drive 檔案網址，取出檔案 id
const DRIVE_FILE_REGEX = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/;

// Notion 匯出時會把符號加上反斜線（\_ \* \[ ...），顯示前要還原
function unescapeMd(text) {
  return text.replace(/\\([\\`*_{}\[\]()#+\-.!|~>])/g, "$1");
}

// 解析前先整理一下 md
function normalizeContent(content) {
  return content
    // \![ → ![
    .replace(/!\\\[/g, "![")
    // \[[網址](網址)](網址)  →  [網址](網址)
    .replace(
      /\\\[\[([^\]]+)\]\([^)]*\)\]\(([^)]*)\)/g,
      (_, text, url) => `[${unescapeMd(text)}](${unescapeMd(url)})`
    )
    // 分隔線 \---
    .replace(/^\s*\\?-{3,}\s*$/gm, "");
}

/* =====================================================
   建立畫面元素的小工具
   ===================================================== */

function createAvatar(username) {
  const avatar = document.createElement("div");
  avatar.className = "avatar";

  const avatarFile = AVATAR_IMAGES[username.toUpperCase()];
  if (avatarFile) {
    const img = document.createElement("img");
    img.src = `./avatars/${avatarFile}`;
    img.alt = username;
    // 找不到圖片時，退回顯示名字第一個字
    img.onerror = () => {
      avatar.replaceChildren();
      avatar.textContent = username.charAt(0);
    };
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

function createMedia(alt, fileName) {
  fileName = unescapeMd(fileName);
  alt = unescapeMd(alt);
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

// 把「@SION」「#다들뭐해」「#ṡ̵ḯ̴ȍ̷n̵（亂碼）」都化成純文字小寫（sion、다들뭐해），方便跟頻道名稱比對
function toKey(text) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "") // 去掉亂碼用的疊加符號
    .replace(/[^\p{L}\p{N}]/gu, "") // 只留文字和數字
    .toLowerCase()
    .normalize("NFC");
}

// 找出側邊欄裡對應的頻道（找不到就回傳 undefined）
function findChannel(text) {
  const key = toKey(text);
  if (!key) return undefined;
  return [...document.querySelectorAll(".sidebar .channel")].find(
    (channel) => toKey(channel.textContent) === key
  );
}

function createMention(text) {
  const mention = document.createElement("span");
  mention.className = "mention";
  mention.textContent = text;

  // 有對應頻道的話，點下去就跳過去
  if (findChannel(text)) {
    mention.classList.add("is-link");
    mention.setAttribute("role", "link");
    mention.tabIndex = 0;

    const go = () => {
      const channel = findChannel(text);
      if (!channel) return;
      channel.closest(".channel-group")?.classList.remove("collapsed");
      channel.click();
    };
    mention.addEventListener("click", go);
    mention.addEventListener("keydown", (event) => {
      if (event.key === "Enter") go();
    });
  }

  return mention;
}

// @成員、#頻道 這類連結 → 藍紫色標籤。不是提及的話回傳 null
function createMentionFragment(linkText) {
  const text = unescapeMd(linkText).trim();
  const fragment = document.createDocumentFragment();

  // 一個連結裡包了好幾個 **#頻道**
  if (text.startsWith("**#") || text.startsWith("**@")) {
    const chips = [...text.matchAll(/\*\*([^*]+)\*\*/g)];
    if (chips.length) {
      chips.forEach((chip) => fragment.append(createMention(chip[1].trim())));
      return fragment;
    }
  }

  // @everyone\n後面還有文字，或單純的 @SION、#다들뭐해
  const match = text.match(/^([@#]\S*)([\s\S]*)$/);
  if (!match) return null;

  fragment.append(createMention(match[1]));
  if (match[2]) fragment.append(document.createTextNode(match[2]));
  return fragment;
}

// 回傳 { node, block }：block 為 true 代表要獨立一行（例如圖片）
function createLink(linkText, linkUrl) {
  // 連結文字本身是圖片 Markdown → 可點擊的預覽圖
  const imageMatch = linkText.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);

  if (imageMatch) {
    const image = document.createElement("img");
    image.className = "message-image";
    image.src = resolveMediaPath(unescapeMd(imageMatch[2].trim()));
    image.alt = imageMatch[1] || "聊天圖片";

    const link = document.createElement("a");
    link.href = linkUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(image);
    return { node: link, block: true };
  }

  const drive = linkUrl.match(DRIVE_FILE_REGEX);
  if (drive) {
    // 有放在 images/ 的本機檔案 → 直接顯示（gif 當圖片，mp4/mov/webm 當影片）
    const localFile = DRIVE_LOCAL_FILES[drive[1]];
    if (localFile) {
      return { node: createMedia(localFile, localFile), block: true };
    }

    // 沒有本機檔案 → 退回 Drive 嵌入播放器（只會顯示縮圖，要點進去才播放）
    const frame = document.createElement("iframe");
    frame.className = "message-embed";
    frame.src = `https://drive.google.com/file/d/${drive[1]}/preview`;
    frame.title = "Google Drive 影片";
    frame.allow = "autoplay; fullscreen";
    frame.allowFullscreen = true;
    frame.loading = "lazy";
    return { node: frame, block: true };
  }

  // @成員、#頻道 → 提及標籤
  const mention = createMentionFragment(linkText);
  if (mention) return { node: mention, block: false };

  // 一般連結
  const link = document.createElement("a");
  link.href = linkUrl;
  link.textContent = unescapeMd(linkText);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return { node: link, block: false };
}

// 「> **About WISH LAND**」這種引用區塊
function createQuote(raw) {
  const lines = raw
    .split("\n")
    .map((line) => line.replace(/^>\s?/, "").replace(/[\\*]/g, "").trim())
    .filter(Boolean);

  if (!lines.length) return null;

  const quote = document.createElement("div");
  quote.className = "message-quote";
  quote.textContent = lines.join("\n");
  return quote;
}

/* =====================================================
   把一則訊息的內容轉成 DOM
   文字、提及標籤、連結會排在同一個段落裡；圖片、引用則獨立一塊
   ===================================================== */

function renderContent(rawContent, messageContent) {
  const content = normalizeContent(rawContent);
  let paragraph = null;

  function addPlain(text) {
    if (!paragraph) text = text.replace(/^\s+/, "");
    if (!text) return;
    ensureParagraph().append(document.createTextNode(text));
  }

  function addText(text) {
    text = unescapeMd(text);
    let last = 0;

    for (const note of text.matchAll(NOTE_REGEX)) {
      addPlain(text.slice(last, note.index));

      const span = document.createElement("span");
      span.className = "note";
      span.textContent = note[0].trim();
      ensureParagraph().append(span);

      last = note.index + note[0].length;
    }

    addPlain(text.slice(last));
  }

  function ensureParagraph() {
    if (!paragraph) {
      paragraph = document.createElement("div");
      paragraph.className = "message-text";
      paragraph.style.whiteSpace = "pre-wrap"; // 保留文字藝術的換行與空白
    }
    return paragraph;
  }

  function closeParagraph() {
    if (!paragraph) return;
    const last = paragraph.lastChild;
    if (last && last.nodeType === Node.TEXT_NODE) {
      last.textContent = last.textContent.replace(/\s+$/, "");
      if (!last.textContent) last.remove();
    }
    if (paragraph.childNodes.length) messageContent.append(paragraph);
    paragraph = null;
  }

  function addBlock(node) {
    closeParagraph();
    messageContent.append(node);
  }

  let lastIndex = 0;
  let match;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(content)) !== null) {
    addText(content.slice(lastIndex, match.index));

    if (match[1] !== undefined) {
      addBlock(createMedia(match[1], match[2].trim()));
    } else if (match[4] !== undefined) {
      const { node, block } = createLink(match[3], match[4]);
      if (block) addBlock(node);
      else ensureParagraph().append(node);
    } else {
      const quote = createQuote(match[5]);
      if (quote) addBlock(quote);
    }

    lastIndex = TOKEN_REGEX.lastIndex;
  }

  addText(content.slice(lastIndex));
  closeParagraph();
}

function cleanTimestamp(raw) {
  return raw
    .trim()
    .replace(/\\?\*+$/g, "")
    .replace(/(\d{4})年(\d{1,2})月(\d{1,2})日/, "$1/$2/$3") // 2026年9月20日 → 2026/9/20
    .replace(/(\d)\/\s/, "$1 ") // 修正 md 裡多打的斜線：「9/25/ 下午」→「9/25 下午」
    .trim();
}

function renderMessages(markdown, container) {
  container.replaceChildren();

  const headers = [...markdown.matchAll(HEADER_REGEX)];

  headers.forEach((header, index) => {
    const username = header[1].trim();
    const timestamp = cleanTimestamp(header[2]);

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

  console.log("解析到的訊息數量：", headers.length);
}

/* =====================================================
   切換頻道、讀取對應的 md
   ===================================================== */

const messagesContainer = document.getElementById("markdown-messages");
const chatMessages = document.querySelector(".chat-messages");
const chatHeader = document.querySelector(".chat-header");

let loadToken = 0; // 連續快速切換時，只採用最後一次的結果

function setHeaderTitle(text) {
  const textNode = [...chatHeader.childNodes].find(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
  );
  if (textNode) textNode.textContent = text;
  else chatHeader.append(document.createTextNode(text));
}

function showNotice(text) {
  messagesContainer.replaceChildren();
  const notice = document.createElement("div");
  notice.className = "empty-notice";
  notice.textContent = text;
  messagesContainer.append(notice);
}

async function loadChannel(channel) {
  const token = ++loadToken;
  const name = channel.textContent.trim();
  setHeaderTitle(name);

  // 韓文有「組合字」和「拆開字」兩種寫法，看起來一樣但不相等，比對前先統一
  const config = CHANNELS.find((item) =>
    name.normalize("NFC").includes(item.match.normalize("NFC"))
  );
  if (!config) {
    showNotice("這個房間還沒有內容");
    return;
  }

  try {
    const response = await fetch(config.file);
    if (!response.ok) {
      throw new Error("Markdown 檔案讀取失敗：" + response.status);
    }
    const markdown = await response.text();
    if (token !== loadToken) return;

    renderMessages(markdown, messagesContainer);
    chatMessages.scrollTop = 0; // 電腦版：聊天區自己捲
    window.scrollTo(0, 0); // 手機版：整個網頁捲
  } catch (error) {
    console.error(error);
    if (token === loadToken) {
      showNotice(`內容讀取失敗\n找不到檔案：${config.file}\n請確認檔名和資料夾位置`);
    }
  }
}

/* =====================================================
   側邊欄互動
   ===================================================== */

const menuToggle = document.getElementById("menu-toggle");
const sidebar = document.querySelector(".sidebar");

// 手機版：開關選單
menuToggle.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

// 點頻道：切換高亮、收起手機選單、載入內容
document.querySelectorAll(".sidebar .channel").forEach((channel) => {
  channel.addEventListener("click", () => {
    document
      .querySelectorAll(".sidebar .channel")
      .forEach((item) => item.classList.remove("active"));

    channel.classList.add("active");
    sidebar.classList.remove("open");
    loadChannel(channel);
  });
});

// 點分類標題：收合／展開
document.querySelectorAll(".channel-group .category").forEach((category) => {
  category.addEventListener("click", () => {
    category.closest(".channel-group").classList.toggle("collapsed");
  });
});

// 一進來就載入目前高亮的頻道
const activeChannel = document.querySelector(".sidebar .channel.active");
if (activeChannel) loadChannel(activeChannel);
