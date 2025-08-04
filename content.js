
// content.js
// Shows a floating popup with alternative text suggestions based on the user's selection.
// Click a suggestion to copy or replace the selection.

(function() {
  const EXT_ID = "highlight-alternatives";
  const POPUP_ID = "__ha_popup";
  const POPUP_MAX_WIDTH = 360;

  // Default mapping used on first install; editable via Options (chrome.storage.sync).
  const DEFAULT_MAPPING = {
    "ASAP": ["as soon as possible", "when you have a moment", "at your earliest convenience"],
    "optimize": ["improve", "tune", "refine", "streamline"],
    "quick": ["brief", "short", "concise"],
    "bug": ["defect", "issue", "problem"],
    "fix": ["address", "resolve", "remediate"],
    "Hello": ["Hi", "Hey", "Hello there"],
    "thanks": ["thank you", "much appreciated", "many thanks"],
    "0": ["zero", "none", "nil"],
    "1": ["one", "single"],
    "2": ["two", "a pair of"]
  };

  let mappingCache = null;
  let lastMouseUp = {x: 0, y: 0};

  function ensureDefaults() {
    chrome.storage.sync.get({ mapping: null }, (res) => {
      if (!res.mapping) {
        chrome.storage.sync.set({ mapping: DEFAULT_MAPPING });
      }
    });
  }

  ensureDefaults();

  function getMapping() {
    return new Promise((resolve) => {
      if (mappingCache) return resolve(mappingCache);
      chrome.storage.sync.get({ mapping: DEFAULT_MAPPING, caseSensitive: false }, (res) => {
        mappingCache = res;
        resolve(mappingCache);
      });
    });
  }

  function createPopup() {
    let popup = document.getElementById(POPUP_ID);
    if (popup) popup.remove();

    popup = document.createElement('div');
    popup.id = POPUP_ID;
    popup.style.position = 'fixed';
    popup.style.zIndex = 2147483647;
    popup.style.maxWidth = POPUP_MAX_WIDTH + 'px';
    popup.setAttribute('data-ext', EXT_ID);
    popup.className = 'ha-popup';
    document.documentElement.appendChild(popup);
    return popup;
  }

  function hidePopup() {
    const popup = document.getElementById(POPUP_ID);
    if (popup) popup.remove();
  }

  function getSelectionTextAndRange() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const text = sel.toString().trim();
    if (!text) return null;
    return { text, range: sel.getRangeAt(0), selection: sel };
  }

  function isInEditable(el) {
    if (!el) return false;
    if (el.nodeType === Node.TEXT_NODE) el = el.parentElement;
    if (!el) return false;
    const tag = el.tagName ? el.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea") return true;
    if (el.isContentEditable) return true;
    return false;
  }

  function getCaretClientRect() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0).cloneRange();
    // Collapse to end so the popup doesn't cover the selected region
    range.collapse(false);
    let rects = range.getClientRects();
    if (rects && rects.length > 0) {
      return rects[0];
    }
    // Fallback: create a temporary marker
    const span = document.createElement("span");
    span.appendChild(document.createTextNode("\u200b")); // zero-width space
    range.insertNode(span);
    const rect = span.getBoundingClientRect();
    span.parentNode.removeChild(span);
    return rect;
  }

  function withinViewport(x, y, width, height) {
    const vw = Math.max(document.documentElement.clientWidth, window.innerWidth || 0);
    const vh = Math.max(document.documentElement.clientHeight, window.innerHeight || 0);
    return {
      left: Math.min(Math.max(8, x), vw - width - 8),
      top: Math.min(Math.max(8, y), vh - height - 8)
    };
  }

  function buildPopup({text, suggestions, replaceHandler, copyHandler}) {
    const popup = createPopup();
    popup.innerHTML = "";

    const container = document.createElement("div");
    container.className = "ha-popup-container";

    const header = document.createElement("div");
    header.className = "ha-popup-header";
    header.textContent = `Alternatives for: "${text}"`;

    const list = document.createElement("div");
    list.className = "ha-popup-list";

    if (!suggestions || suggestions.length === 0) {
      const empty = document.createElement("div");
      empty.className = "ha-empty";
      empty.textContent = "No suggestions in your mapping.";
      list.appendChild(empty);
    } else {
      suggestions.forEach((s) => {
        const item = document.createElement("button");
        item.className = "ha-item";
        item.type = "button";
        item.textContent = s;

        item.addEventListener("click", (ev) => {
          ev.stopPropagation();
          // Default click: replace; Alt-click: copy only
          if (ev.altKey) {
            copyHandler(s);
          } else {
            replaceHandler(s);
          }
        });

        list.appendChild(item);
      });
    }

    const help = document.createElement("div");
    help.className = "ha-help";
    help.textContent = "Click to replace selection. Alt+Click to copy.";

    container.appendChild(header);
    container.appendChild(list);
    container.appendChild(help);
    popup.appendChild(container);

    // Position near caret or last mouseup
    const caretRect = getCaretClientRect();
    let x = (caretRect ? caretRect.left : lastMouseUp.x);
    let y = (caretRect ? caretRect.bottom : lastMouseUp.y);
    // Offset a bit
    x += 6; y += 8;

    // Temporarily render off-screen to measure
    popup.style.left = "0px";
    popup.style.top = "-9999px";
    requestAnimationFrame(() => {
      const rect = popup.getBoundingClientRect();
      const pos = withinViewport(x, y, rect.width, rect.height);
      popup.style.left = pos.left + "px";
      popup.style.top = pos.top + "px";
    });

    // Dismiss on outside click/esc/scroll
    function onDocClick(e) {
      if (!popup.contains(e.target)) {
        cleanup();
      }
    }
    function onEsc(e) {
      if (e.key === "Escape") cleanup();
    }
    function onScroll() {
      cleanup();
    }
    function cleanup() {
      document.removeEventListener("mousedown", onDocClick, true);
      document.removeEventListener("keydown", onEsc, true);
      window.removeEventListener("scroll", onScroll, true);
      hidePopup();
    }
    document.addEventListener("mousedown", onDocClick, true);
    document.addEventListener("keydown", onEsc, true);
    window.addEventListener("scroll", onScroll, true);
  }

  function replaceInEditable(selectionText, replacement) {
    const active = document.activeElement;
    if (!active) return false;
    const tag = active.tagName ? active.tagName.toLowerCase() : "";
    if (tag === "textarea" || (tag === "input" && active.type === "text")) {
      const start = active.selectionStart;
      const end = active.selectionEnd;
      if (start == null || end == null) return false;
      const before = active.value.slice(0, start);
      const after = active.value.slice(end);
      active.value = before + replacement + after;
      const caret = before.length + replacement.length;
      active.setSelectionRange(caret, caret);
      active.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    }
    if (active.isContentEditable) {
      document.execCommand("insertText", false, replacement);
      return true;
    }
    return false;
  }

  function replaceInRange(range, replacement) {
    if (!range) return;
    range.deleteContents();
    const textNode = document.createTextNode(replacement);
    range.insertNode(textNode);
    // Move caret to end of inserted text
    const sel = window.getSelection();
    sel.removeAllRanges();
    const newRange = document.createRange();
    newRange.setStartAfter(textNode);
    newRange.collapse(true);
    sel.addRange(newRange);
  }

  async function onSelection() {
    const info = getSelectionTextAndRange();
    if (!info) { hidePopup(); return; }

    const { text, range, selection } = info;
    const anchorEl = selection.anchorNode;
    const editable = isInEditable(anchorEl);

    const { mapping, caseSensitive } = await getMapping();

    // Find suggestions; support exact and case-insensitive match
    let key = text;
    let suggestions = mapping[key];
    if (!suggestions && !caseSensitive) {
      // try case-insensitive
      const lower = key.toLowerCase();
      for (const k in mapping) {
        if (k.toLowerCase() === lower) {
          suggestions = mapping[k];
          break;
        }
      }
    }

    buildPopup({
      text,
      suggestions: Array.isArray(suggestions) ? suggestions : [],
      replaceHandler: (replacement) => {
        if (editable) {
          if (!replaceInEditable(text, replacement)) {
            replaceInRange(range, replacement);
          }
        } else {
          replaceInRange(range, replacement);
        }
      },
      copyHandler: async (replacement) => {
        try {
          await navigator.clipboard.writeText(replacement);
        } catch(e) {
          // ignore
        }
      }
    });
  }

  document.addEventListener("mouseup", (e) => {
    lastMouseUp = {x: e.clientX, y: e.clientY};
    // Wait a tick so selection API updates
    setTimeout(onSelection, 10);
  });

  // Also trigger on keyboard selection changes
  document.addEventListener("keyup", (e) => {
    const keys = ["Shift", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (keys.includes(e.key)) {
      setTimeout(onSelection, 10);
    }
  });

})();
