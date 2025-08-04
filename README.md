
# Highlight Alternatives (Chrome Extension, MV3)

Select text on any webpage and a small popup appears with alternative phrasings based on a key/value mapping you control. Click a suggestion to replace the selected text; Alt+Click to copy it to the clipboard instead.

## Install (Developer Mode)
1. Download and unzip the folder.
2. Open **chrome://extensions** (or in Edge: **edge://extensions**).
3. Enable **Developer mode** (top-right).
4. Click **Load unpacked** and choose the unzipped folder.

## Usage
- Select any text on a page.
- If the selected text matches a key in your mapping, a popup shows suggestions.
- Click a suggestion to replace the selection. **Alt+Click** to copy it.
- The popup auto-closes on Esc, click outside, or scroll.

## Edit Suggestions
- Right-click the extension icon and open **Options**, or visit the extension's **Options** page.
- Edit the JSON mapping: keys are text you highlight; values are arrays of suggestions.
- Toggle case sensitivity if desired.

## Notes
- Replacing inside inputs, textareas, or contenteditable fields is supported.
- Replacing text in normal web page content modifies the page's DOM text node for your local view.
- No network calls are made; everything is local.
