import { findChrome } from '../dist-test/src/render/chrome.js';

const chrome = await findChrome();
console.log(`chrome ready: ${chrome.executablePath}`);
