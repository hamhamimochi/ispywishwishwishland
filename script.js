/* ---------- Settings ---------- */

const CHANNELS = [
  { match: "사용설명서", file: "./chat/WISH LAND 使用說明書.md" },
  { match: "다들뭐해", file: "./chat/다들뭐해.md" },
  { match: "SION", file: "./chat/SION.md" },
  { match: "RIKU", file: "./chat/RIKU.md" },
  { match: "YUSHI", file: "./chat/YUSHI.md" },
  { match: "JAEHEE", file: "./chat/JAEHEE.md" },
  { match: "RYO", file: "./chat/RYO.md" },
  { match: "SAKUYA", file: "./chat/SAKUYA.md" }
];

const AVATAR_IMAGES = {
  "WISH LAND": "wish-land.jpg",
  SION: "sion-lover-boy.JPG",
  RIKU: "riku-lover-boy.JPG",
  YUSHI: "yushi-lover-boy.JPG",
  JAEHEE: "jaehee-lover-boy.JPG",
  RYO: "ryo-lover-boy.JPG",
  SAKUYA: "sakuya-lover-boy.JPG"
};

function resolveMediaPath(fileName) {
  if (/^https?:\/\//.test(fileName)) return fileName;
  return `./images/${fileName.split("/").pop()}`;
}

/* ---------- Parsing ---------- */

const HEADER_REGEX =
  /^\s*\[?\*\*([^*\n]+?)\s+@?(20\d{2}(?:\/|年)\d{1,2}(?:\/|月)\d{1,2}[^*\n]*)\*\*\]?(?:\([^)\n]*\))?\s*$/gm;

const REPLY_REGEX =
  /^\s*↪[ \t]*(.+?)[ \t]+(20\d{2}[\/年]\d{1,2}[\/月]\d{1,2}日?[\/\s,]*(?:上午|下午)?\s*\d{1,2}:\d{2}(?:[ \t]*(?:AM|PM))?)[ \t]*/i;

const TOKEN_REGEX =
  /!\[([^\]]*)\]\(([^)\n]+)\)|\[(?!!)([^\]\n]*)\]\(((?!https?:)[^)\s]+\.(?:mov|mp4|webm|m4v|gif|jpe?g|png|webp))\)|\[([\s\S]*?)\]\((https?:\/\/[^)\s]+)\)|^(>[^\n]*(?:\n>[^\n]*)*)/gm;

const NOTE_REGEX = /^（[\s\S]*?）[ \t]*$/gm;

const EVERYONE_REGEX = /^\s*(?:\[@everyone[^\]]*\]\([^)\n]*\)|(?:\*\*)?@everyone)[^\n]*/;

const EMOJI_LINE_REGEX =
  /^[ \t]*(?:(?:\p{Emoji_Presentation}|[\u{1f000}-\u{1faff}]|\p{Extended_Pictographic}\ufe0f)(?:[\u{1f3fb}-\u{1f3ff}\ufe0f]|\u200d\p{Extended_Pictographic})*[ \t]*)+$/gmu;

const DRIVE_ARCHIVES = {
  "1K0CSuhEWZuSRrZT9J8ZVOZ1Xb6eRpd3h": "프사모음.zip"
};

/* First photo of each photo group outside WISH LAND messages, and how many it holds */
const PHOTO_GROUPS = {
  "8b7bc27ab45f3c96.jpg": 2,
  "909212406eb66c39.jpg": 2,
  "selfie.jpg": 2,
  "9edf928bbd7e3c72.jpg": 2,
  "59ee2a16d316beb4.jpg": 2,
  "어스파ㅎ.jpg": 3,
  "이런건어때.jpg": 2,
  "ㅎㅋㅋ.jpg": 2,
  "으악.jpg": 2,
  "IMG_3213.jpg": 2,
  "진지해.jpg": 2,
  "어눈마주쳤다.jpg": 2
};

const NAME_MATCH_URL = "https://confusedlove.com/";
const DRIVE_FILE_REGEX = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/;

function unescapeMd(text) {
  return text.replace(/\\([\\`*_{}\[\]()#+\-.!|~>])/g, "$1");
}

function normalizeContent(content) {
  return content
    .replace(/!\\\[/g, "![")
    .replace(
      /\\?\[\[([^\]]+)\]\([^)]*\)\]\(([^)]*)\)/g,
      (_, text, url) => `[${unescapeMd(text)}](${unescapeMd(url)})`
    )
    .replace(
      /!?\[([^\]\n]*)\]\(([^)\n]*)\)\][ \t]*\r?\n?[ \t]*\(([^)\n]+)\)/g,
      (_, text, inner, outer) =>
        /^https?:/i.test(outer) ? `[![${text}](${inner})](${outer})` : `![${text}](${inner})`
    )
    .replace(/^\s*\\?-{3,}\s*$/gm, "");
}

function formatTimestamp(raw) {
  const text = raw.trim().replace(/\\?\*+$/g, "").trim();
  const match = text.match(
    /(\d{4})[\/年]\s*(\d{1,2})[\/月]\s*(\d{1,2})日?[\/\s,]*(上午|下午|AM|PM)?\s*(\d{1,2}):(\d{2})\s*(AM|PM)?/i
  );
  if (!match) return text;

  const [, year, month, day, zhPeriod, hourText, minute, enPeriod] = match;
  const hour = Number(hourText);

  let period = (zhPeriod || enPeriod || "").toUpperCase();
  if (period === "上午") period = "AM";
  else if (period === "下午") period = "PM";
  else if (!period) period = hour >= 12 ? "PM" : "AM";

  return `${year}/${Number(month)}/${Number(day)}, ${hour % 12 || 12}:${minute} ${period}`;
}

/* ---------- Channel matching ---------- */

function toKey(text) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase()
    .normalize("NFC");
}

function findChannel(text) {
  const key = toKey(text);
  if (!key) return undefined;
  return [...document.querySelectorAll(".sidebar .channel")].find(
    (channel) => toKey(channel.textContent) === key
  );
}

/* ---------- DOM helpers ---------- */

function createAvatar(username, className = "avatar") {
  const avatar = document.createElement("div");
  avatar.className = className;

  const avatarFile = AVATAR_IMAGES[username.toUpperCase()];
  if (avatarFile) {
    const img = createImage(`./avatars/${avatarFile}`, username);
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

  const image = createImage(resolveMediaPath(fileName), alt || "聊天圖片", "message-image zoomable");
  image.tabIndex = 0;
  image.setAttribute("role", "button");
  image.addEventListener("click", () => openPhoto(image));
  image.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    openPhoto(image);
  });
  return image;
}

const photoViewer = document.createElement("dialog");
photoViewer.className = "photo-viewer";
photoViewer.addEventListener("click", () => photoViewer.close());
document.body.append(photoViewer);

function openPhoto(image) {
  const close = document.createElement("button");
  close.type = "button";
  close.className = "photo-close";
  close.setAttribute("aria-label", "關閉");
  close.textContent = "✕";
  photoViewer.replaceChildren(createImage(image.src, image.alt), close);
  photoViewer.showModal();
}

function createMention(text) {
  const mention = document.createElement("span");
  mention.className = "mention";
  mention.textContent = text;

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

const PLAIN_MENTION_REGEX = /[@#][\p{L}\p{N}_]+/gu;

function appendWithMentions(parent, text) {
  let last = 0;

  for (const match of text.matchAll(PLAIN_MENTION_REGEX)) {
    const before = text[match.index - 1];
    if (before && /[\p{L}\p{N}]/u.test(before)) continue;
    if (!findChannel(match[0]) && !/^@(everyone|here)$/i.test(match[0])) continue;

    if (match.index > last) parent.append(document.createTextNode(text.slice(last, match.index)));
    parent.append(createMention(match[0]));
    last = match.index + match[0].length;
  }

  if (last < text.length) parent.append(document.createTextNode(text.slice(last)));
}

function appendInline(parent, text) {
  let last = 0;

  for (const bold of text.matchAll(/\*\*([^*\n]+)\*\*/g)) {
    appendWithMentions(parent, text.slice(last, bold.index));
    const strong = document.createElement("strong");
    appendWithMentions(strong, bold[1]);
    parent.append(strong);
    last = bold.index + bold[0].length;
  }

  appendWithMentions(parent, text.slice(last));
}

function createMentionFragment(linkText) {
  const text = unescapeMd(linkText).trim();
  const fragment = document.createDocumentFragment();

  if (text.startsWith("**#") || text.startsWith("**@")) {
    const chips = [...text.matchAll(/\*\*([^*]+)\*\*/g)];
    if (chips.length) {
      chips.forEach((chip, i) => {
        if (i) fragment.append(document.createTextNode("  "));
        fragment.append(createMention(chip[1].trim()));
      });
      return fragment;
    }
  }

  const match = text.match(/^([@#]\S*)([\s\S]*)$/);
  if (!match) return null;

  fragment.append(createMention(match[1]));
  if (match[2]) fragment.append(document.createTextNode(match[2]));
  return fragment;
}

function createLink(linkText, linkUrl) {
  const imageMatch = linkText.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);

  if (imageMatch) {
    const localSrc = resolveMediaPath(unescapeMd(imageMatch[2].trim()));
    const alt = imageMatch[1].replace(/^!\[/, "") || "聊天圖片";
    const driveFile = linkUrl.match(DRIVE_FILE_REGEX);
    if (!driveFile) {
      return { node: createNewTabLink(linkUrl, createImage(localSrc, alt, "message-image")), block: true };
    }

    const image = document.createElement("img");
    image.className = "message-image";
    image.alt = alt;
    image.referrerPolicy = "no-referrer";
    image.onerror = () => {
      image.onerror = null;
      image.src = localSrc;
    };
    image.src = `https://drive.google.com/thumbnail?id=${driveFile[1]}&sz=w800`;
    return { node: createNewTabLink(linkUrl, image), block: true };
  }

  if (linkUrl.includes("drive.google.com/file/d/1LgVqW2z1ur3rzaysvCNsV3KIzHIhDsy0")) {
    return { node: createImage("./images/이게뭔데.gif", "이게뭔데.gif", "message-image"), block: true };
  }

  const drive = linkUrl.match(DRIVE_FILE_REGEX);
  if (drive) {
    const frame = document.createElement("iframe");
    frame.className = "message-embed";
    frame.src = `https://drive.google.com/file/d/${drive[1]}/preview`;
    frame.title = "Google Drive 影片";
    frame.allow = "autoplay; fullscreen";
    frame.allowFullscreen = true;
    frame.loading = "lazy";
    return { node: frame, block: true };
  }

  if (linkUrl.startsWith("https://drive.google.com/")) {
    return { node: createFileCard(unescapeMd(linkText), linkUrl), block: true };
  }

  if (linkUrl === NAME_MATCH_URL) return { node: createNameMatchCard(), block: true };

  const mention = createMentionFragment(linkText);
  if (mention) return { node: mention, block: false };

  return { node: createNewTabLink(linkUrl, unescapeMd(linkText)), block: false };
}

function createFileCard(linkText, linkUrl) {
  const archiveName = DRIVE_ARCHIVES[linkUrl.match(/\/folders\/([\w-]+)/)?.[1]];
  const card = createNewTabLink(linkUrl);
  card.className = "card file-card";
  card.innerHTML = `
    <svg class="file-icon" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="5" />
      <path d="M6.5 8.5h9M6.5 17h21M6.5 25.5h21" />
    </svg>
    <span class="file-info">
      <span class="card-title message-text"></span>
      <span class="file-source">Google Drive</span>
    </span>`;
  card.querySelector(".card-title").textContent =
    archiveName || linkText.replace(/\s*-\s*Google Drive\s*$/i, "").trim();
  return card;
}

function createNameMatchCard() {
  const pageUrl = "./name-match.html";
  const siteName = "두근두근위시닷컴";

  const title = createNewTabLink(pageUrl, siteName);
  title.className = "card-title";
  const text = document.createElement("p");
  text.className = "card-text";
  text.textContent = `${siteName}♡ 너와 나의 이름 궁합은 몇 점일까?`;
  const image = createImage("./images/match-card.png", siteName, "card-image");

  const card = document.createElement("div");
  card.className = "card link-card";
  card.append(title, text, createNewTabLink(pageUrl, image));

  const wrapper = document.createElement("div");
  wrapper.className = "message-text";
  wrapper.append(createNewTabLink(pageUrl, NAME_MATCH_URL), card);
  return wrapper;
}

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

/* ---------- Content rendering ---------- */

function renderContent(rawContent, messageContent) {
  const content = normalizeContent(rawContent);
  let paragraph = null;

  function ensureParagraph() {
    if (!paragraph) {
      paragraph = document.createElement("div");
      paragraph.className = "message-text";
      paragraph.style.whiteSpace = "pre-wrap";
    }
    return paragraph;
  }

  function addPlain(text) {
    if (!paragraph) text = text.replace(/^\s+/, "");
    if (!text) return;

    let last = 0;
    for (const line of text.matchAll(EMOJI_LINE_REGEX)) {
      appendInline(ensureParagraph(), text.slice(last, line.index));
      const emoji = document.createElement("span");
      emoji.className = "big-emoji";
      emoji.textContent = line[0].trim();
      ensureParagraph().append(emoji);
      last = line.index + line[0].length;
    }
    appendInline(ensureParagraph(), text.slice(last));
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
    const gap = content.slice(lastIndex, match.index);
    const previousBlock = paragraph ? null : messageContent.lastElementChild;
    addText(gap);

    if (match[1] !== undefined) {
      addBlock(createMedia(match[1], match[2].trim()));
    } else if (match[3] !== undefined) {
      addBlock(createMedia(match[3], match[4].trim()));
    } else if (match[6] !== undefined) {
      const { node, block } = createLink(match[5], match[6]);
      if (block) addBlock(node);
      else ensureParagraph().append(node);
    } else {
      const quote = createQuote(match[7]);
      if (quote) addBlock(quote);
    }

    /* Photos written on the same line are shown side by side */
    const block = messageContent.lastElementChild;
    if (/^[ \t]*$/.test(gap) && previousBlock && block !== previousBlock) {
      block.dataset.sameLine = "";
    }

    lastIndex = TOKEN_REGEX.lastIndex;
  }

  addText(content.slice(lastIndex));
  closeParagraph();
}

/* ---------- Replies ---------- */

function previewText(content) {
  const firstLine =
    normalizeContent(content)
      .split("\n")
      .map((line) => line.trim())
      .find(Boolean) || "";

  if (!firstLine || firstLine.startsWith("![") || /^\[[^\]]*\]\((?!https?:)[^)]*\)$/.test(firstLine)) {
    return "點擊查看附件";
  }

  return (
    unescapeMd(firstLine.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*/g, "")) ||
    "點擊查看附件"
  );
}

function createReply(replyTo, original, onJump) {
  const reply = document.createElement("div");
  reply.className = "reply";

  const name = document.createElement("span");
  name.className = "reply-name";
  name.textContent = `@${replyTo.name}`;

  const text = document.createElement("span");
  text.className = "reply-text";
  text.textContent = original ? previewText(original.content) : "（找不到原訊息）";

  reply.append(createAvatar(replyTo.name, "reply-avatar"), name, text);
  if (original) reply.addEventListener("click", onJump);
  return reply;
}

/* ---------- Messages ---------- */

function parseMessages(markdown) {
  const headers = [...markdown.matchAll(HEADER_REGEX)];
  const messages = [];

  headers.forEach((header, index) => {
    const start = header.index + header[0].length;
    const end = index + 1 < headers.length ? headers[index + 1].index : markdown.length;
    let content = markdown.slice(start, end).trim();

    let replyTo = null;
    const reply = content.match(REPLY_REGEX);
    if (reply) {
      replyTo = { name: reply[1].trim(), timestamp: formatTimestamp(reply[2]) };
      content = content.slice(reply[0].length).trim();
    }

    if (!content) return;

    messages.push({
      username: header[1].trim(),
      timestamp: formatTimestamp(header[2]),
      content,
      replyTo
    });
  });

  return messages;
}

function createIntro(channelName) {
  const intro = document.createElement("div");
  intro.className = "channel-intro";
  const title = document.createElement("h1");
  title.textContent = `${channelName}에 오신 걸 환영합니다!`;
  const text = document.createElement("p");
  text.textContent = `${channelName} 채널의 시작이에요.`;
  intro.append(title, text);
  return intro;
}

function createDateDivider(date) {
  const [year, month, day] = date.split("/").map(Number);
  const divider = document.createElement("div");
  divider.className = "date-divider";
  divider.textContent = new Date(year, month - 1, day).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
  return divider;
}

function groupImages(messageContent, pairAll) {
  const getImage = (node) =>
    node?.matches("img.message-image") ? node : node?.querySelector(":scope > .message-image");

  [...messageContent.children].forEach((node) => {
    const image = node.parentNode === messageContent && getImage(node);
    if (!image) return;

    let sameLine = 1;
    let next = node.nextElementSibling;
    while (getImage(next) && next.dataset.sameLine !== undefined) {
      sameLine += 1;
      next = next.nextElementSibling;
    }

    let size = pairAll ? 2 : PHOTO_GROUPS[image.alt.normalize("NFC")];
    if (sameLine > 1) size = sameLine === 3 ? 3 : 2;
    const group = [node];
    while (group.length < size && getImage(group.at(-1).nextElementSibling)) {
      group.push(group.at(-1).nextElementSibling);
    }
    if (group.length < 2) return;

    const row = document.createElement("div");
    row.className = group.length === 3 ? "image-row image-trio" : "image-row";
    node.before(row);
    row.append(...group);
  });
}

function renderMessages(markdown, container, channelName) {
  container.replaceChildren(createIntro(channelName));

  const messages = parseMessages(markdown);
  const elements = [];

  messages.forEach((msg, index) => {
    const date = msg.timestamp.split(",")[0];
    const previousDate = messages[index - 1]?.timestamp.split(",")[0];
    if (previousDate && previousDate !== date) container.append(createDateDivider(date));

    const message = document.createElement("div");
    message.className = "message";

    const messageContent = document.createElement("div");
    messageContent.className = "message-content";

    if (msg.replyTo) {
      message.classList.add("has-reply");

      const targetIndex = messages.findIndex(
        (other, i) =>
          i !== index &&
          other.username.toUpperCase() === msg.replyTo.name.toUpperCase() &&
          other.timestamp === msg.replyTo.timestamp
      );

      messageContent.append(
        createReply(msg.replyTo, messages[targetIndex], () => {
          const target = elements[targetIndex];
          if (!target) return;
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.classList.remove("flash");
          void target.offsetWidth;
          target.classList.add("flash");
        })
      );
    }

    messageContent.append(createInfo(msg.username, msg.timestamp));
    message.append(createAvatar(msg.username), messageContent);
    container.append(message);
    elements.push(message);

    const everyone = !msg.replyTo && msg.content.match(EVERYONE_REGEX);
    let lastContent = messageContent;
    if (everyone) {
      message.classList.add("is-everyone");
      renderContent(everyone[0], messageContent);

      const rest = msg.content.slice(everyone[0].length).trim();
      if (rest) {
        const continued = document.createElement("div");
        continued.className = "message continued";
        lastContent = document.createElement("div");
        lastContent.className = "message-content";
        renderContent(rest, lastContent);
        continued.append(lastContent);
        container.append(continued);
      }
    } else {
      renderContent(msg.content, messageContent);
    }

    const fromServer = msg.username === "WISH LAND";
    message.classList.toggle("from-server", fromServer);
    groupImages(lastContent, fromServer);
  });
}

/* ---------- Channels ---------- */

const app = document.querySelector(".app");
const messagesContainer = document.getElementById("markdown-messages");
const chatMessages = document.querySelector(".chat-messages");
const chatHeader = document.querySelector(".chat-header");

let loadToken = 0;
let language = readSetting("language") === "ko" ? "ko" : "zh";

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

const searchInput = document.getElementById("search-input");
const searchBox = searchInput.closest(".search-box");
const searchState = { hits: [], index: -1 };

function makeButton(label, text, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "nav-btn";
  button.setAttribute("aria-label", label);
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

const searchCount = document.createElement("span");
searchCount.className = "search-count";

const searchNav = document.createElement("div");
searchNav.className = "search-nav";
searchNav.hidden = true;
searchNav.append(
  searchCount,
  makeButton("Previous match", "▲", () => showHit(searchState.index - 1)),
  makeButton("Next match", "▼", () => showHit(searchState.index + 1)),
  makeButton("Clear search", "✕", () => resetSearch())
);
chatHeader.append(searchNav);

function normalizeWithMap(text) {
  let norm = "";
  const starts = [];
  const ends = [];
  let i = 0;

  for (const char of text) {
    const chunk = char.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC").toLowerCase();
    if (!chunk) {
      if (ends.length) ends[ends.length - 1] = i + char.length;
    } else {
      for (let k = 0; k < chunk.length; k++) {
        starts.push(i);
        ends.push(i + char.length);
      }
      norm += chunk;
    }
    i += char.length;
  }

  return { norm, starts, ends };
}

function highlightMatches(query) {
  const hits = [];
  const roots = messagesContainer.querySelectorAll(".username, .message-text, .message-quote");

  roots.forEach((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach((node) => {
      const { norm, starts, ends } = normalizeWithMap(node.data);
      const ranges = [];
      let from = 0;
      let at;

      while ((at = norm.indexOf(query, from)) !== -1) {
        ranges.push([starts[at], ends[at + query.length - 1]]);
        from = at + query.length;
      }

      const marks = [];
      for (let r = ranges.length - 1; r >= 0; r--) {
        const range = document.createRange();
        range.setStart(node, ranges[r][0]);
        range.setEnd(node, ranges[r][1]);
        const mark = document.createElement("mark");
        mark.className = "search-hit";
        range.surroundContents(mark);
        marks.unshift(mark);
      }
      hits.push(...marks);
    });
  });

  return hits;
}

function clearHighlights() {
  messagesContainer.querySelectorAll("mark.search-hit").forEach((mark) => {
    const parent = mark.parentNode;
    mark.replaceWith(...mark.childNodes);
    parent.normalize();
  });
  searchState.hits = [];
  searchState.index = -1;
}

function updateSearchNav() {
  const hasQuery = searchInput.value.trim() !== "";
  const { hits, index } = searchState;

  searchNav.hidden = !hasQuery;
  searchCount.textContent = hits.length ? `${index + 1}/${hits.length}` : "0/0";
  searchNav.querySelectorAll(".nav-btn").forEach((button, i) => {
    button.disabled = i < 2 && !hits.length;
  });
}

function showHit(index) {
  const { hits } = searchState;
  if (!hits.length) return;

  searchState.index = (index + hits.length) % hits.length;
  hits.forEach((mark, i) => mark.classList.toggle("current", i === searchState.index));
  hits[searchState.index].scrollIntoView({ behavior: "smooth", block: "center" });
  updateSearchNav();
}

function runSearch() {
  clearHighlights();
  searchBox.classList.toggle("has-value", searchInput.value !== "");

  const query = normalizeWithMap(searchInput.value.trim()).norm;
  if (query) searchState.hits = highlightMatches(query);

  if (searchState.hits.length) showHit(0);
  else updateSearchNav();
}

function resetSearch() {
  searchInput.value = "";
  runSearch();
}

async function fetchChat(file) {
  if (language === "ko") {
    const response = await fetch(file.replace("./chat/", "./chat/ko/"));
    if (response.ok) return response;
  }
  return fetch(file);
}

async function loadChannel(channel) {
  const token = ++loadToken;
  const name = channel.textContent.replace(/\s+/g, " ").trim();
  setHeaderTitle(name);
  resetSearch();

  const config = CHANNELS.find((item) =>
    name.normalize("NFC").includes(item.match.normalize("NFC"))
  );
  if (!config) {
    showNotice("這個房間還沒有內容");
    return;
  }

  try {
    const response = await fetchChat(config.file);
    if (!response.ok) {
      throw new Error("Markdown 檔案讀取失敗：" + response.status);
    }
    const markdown = await response.text();
    if (token !== loadToken) return;

    renderMessages(markdown, messagesContainer, name.replace(/^#\s*/, "#"));
    chatMessages.scrollTop = 0;
    window.scrollTo(0, 0);
  } catch (error) {
    console.error(error);
    if (token === loadToken) {
      showNotice(`內容讀取失敗\n找不到檔案：${config.file}\n請確認檔名和資料夾位置`);
    }
  }
}

/* ---------- Sidebar ---------- */

document.getElementById("menu-toggle").addEventListener("click", () => {
  app.classList.toggle("menu-open");
});

app.addEventListener("click", (event) => {
  if (event.target === app) app.classList.remove("menu-open");
});

document.querySelectorAll(".sidebar .channel").forEach((channel) => {
  channel.addEventListener("click", () => {
    document
      .querySelectorAll(".sidebar .channel")
      .forEach((item) => item.classList.remove("active"));

    channel.classList.add("active");
    app.classList.remove("menu-open");
    loadChannel(channel);
  });
});

searchInput.addEventListener("input", runSearch);

searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") resetSearch();

  if (event.key === "Enter") {
    if (app.classList.contains("menu-open")) {
      app.classList.remove("menu-open");
      searchInput.blur();
      showHit(searchState.index);
    } else {
      showHit(searchState.index + (event.shiftKey ? -1 : 1));
    }
  }
});

document.querySelectorAll(".channel-group .category").forEach((category) => {
  category.addEventListener("click", () => {
    category.closest(".channel-group").classList.toggle("collapsed");
  });
});

/* ---------- Theme ---------- */

document.getElementById("theme-toggle").addEventListener("click", toggleTheme);

/* ---------- Language ---------- */

const langToggle = document.getElementById("lang-toggle");

function updateLangToggle() {
  langToggle.querySelectorAll("span").forEach((item) => {
    item.classList.toggle("active", item.dataset.lang === language);
  });
}

langToggle.addEventListener("click", () => {
  language = language === "ko" ? "zh" : "ko";
  saveSetting("language", language);
  updateLangToggle();
  app.classList.remove("menu-open");
  loadChannel(document.querySelector(".sidebar .channel.active"));
});

updateLangToggle();

const activeChannel = document.querySelector(".sidebar .channel.active");
if (activeChannel) loadChannel(activeChannel);
