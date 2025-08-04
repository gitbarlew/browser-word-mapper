
// options.js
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

const elMapping = document.getElementById('mapping');
const elSave = document.getElementById('save');
const elReset = document.getElementById('reset');
const elStatus = document.getElementById('status');
const elCase = document.getElementById('caseSensitive');

function showStatus(msg, ok=true) {
  elStatus.textContent = msg;
  elStatus.className = ok ? 'ok' : 'err';
  setTimeout(() => { elStatus.textContent = ''; elStatus.className = '' }, 1500);
}

function load() {
  chrome.storage.sync.get({ mapping: DEFAULT_MAPPING, caseSensitive: false }, (res) => {
    elMapping.value = JSON.stringify(res.mapping, null, 2);
    elCase.checked = !!res.caseSensitive;
  });
}

function save() {
  try {
    const parsed = JSON.parse(elMapping.value || "{}");
    if (typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error("Root must be an object");
    for (const k in parsed) {
      if (!Array.isArray(parsed[k])) throw new Error(`Value for key "${k}" must be an array`);
      parsed[k] = parsed[k].map(String);
    }
    chrome.storage.sync.set({ mapping: parsed, caseSensitive: elCase.checked }, () => {
      showStatus('Saved.');
    });
  } catch (e) {
    showStatus(e.message, false);
  }
}

function reset() {
  elMapping.value = JSON.stringify(DEFAULT_MAPPING, null, 2);
  elCase.checked = false;
  save();
}

elSave.addEventListener('click', save);
elReset.addEventListener('click', reset);
document.addEventListener('DOMContentLoaded', load);
