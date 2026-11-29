const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const axe = require('axe-core');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

async function site(t, options = {}) {
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error));
    const dom = new JSDOM(html, {
        url: options.url || 'https://sakhalatin.vercel.app/',
        runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole,
    });
    t.after(() => dom.window.close());
    const w = dom.window;
    const copies = [];
    w.matchMedia = () => ({ matches: options.light || false, addEventListener() {} });
    if (options.language) w.localStorage.setItem('language', options.language);
    if (options.theme) w.localStorage.setItem('theme', options.theme);
    if (options.noStorage) Object.defineProperty(w, 'localStorage', { get() { throw new Error('Storage denied'); } });
    if (!options.noClipboard) Object.defineProperty(w.navigator, 'clipboard', { value: {
        async writeText(text) { if (options.denyClipboard) throw new Error('Denied'); copies.push(text); },
    } });
    w.document.execCommand = () => Boolean(options.fallbackCopy);
    for (const file of ['theme.js', 'script.js', 'app.js']) vm.runInContext(read(file), dom.getInternalVMContext(), { filename: file });
    await new Promise(resolve => w.document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    assert.deepEqual(errors, [], 'No initialization errors');
    const element = id => w.document.getElementById(id);
    const type = text => { element('input-text').value = text; element('input-text').dispatchEvent(new w.Event('input')); };
    return { w, element, type, copies, errors };
}

test('preserves existing transliteration rules across representative text and all systems', async t => {
    const { w } = await site(t);
    // Captured from GitHub main at 28b9bf6; historical mappings stay intentional.
    for (const { input, expected } of JSON.parse(read('tests/fixtures/transliteration.json'))) {
        for (const [system, output] of Object.entries(expected)) assert.equal(w.transliterate(input, system), output);
    }
    assert.equal(w.transliterate('и\u0306', 'yanalif'), 'j', 'Decomposed Cyrillic normalizes correctly');
    assert.equal(w.transliterate('саха', '__proto__'), 'саха', 'Prototype names cannot crash the engine');
});

test('typing and alphabet selection refresh output without changing the URL', async t => {
    const { w, element, type } = await site(t);
    type('күн саха');
    assert.equal(element('output-text').value, 'kyn saqa');
    element('alphabet-select').value = 'vengeritsa';
    element('alphabet-select').dispatchEvent(new w.Event('change'));
    assert.equal(element('output-text').value, 'kün saqa');
    assert.equal(w.location.href, 'https://sakhalatin.vercel.app/');
    assert.equal(element('copy-btn').disabled, false);
});

test('Convert button and keyboard shortcut both perform conversion', async t => {
    const { w, element } = await site(t);
    element('input-text').value = 'саха';
    element('translate-btn').click();
    assert.equal(element('output-text').value, 'saqa');
    element('input-text').value = 'күн';
    element('input-text').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, cancelable: true }));
    assert.equal(element('output-text').value, 'kyn');
});

test('special characters replace the selection, update the result, and retain caret focus', async t => {
    const { w, element, type } = await site(t);
    type('кун');
    element('input-text').setSelectionRange(1, 2);
    [...w.document.querySelectorAll('.char-btn')].find(button => button.textContent === 'ү').click();
    assert.equal(element('input-text').value, 'күн');
    assert.equal(element('output-text').value, 'kyn');
    assert.equal(element('char-count').textContent, '3 симв.');
    assert.equal(element('input-text').selectionStart, 2);
    assert.equal(w.document.activeElement, element('input-text'));
});

test('composition input waits for the committed text', async t => {
    const { w, element } = await site(t);
    const input = element('input-text');
    input.dispatchEvent(new w.Event('compositionstart'));
    input.value = 'саха';
    input.dispatchEvent(new w.InputEvent('input', { isComposing: true }));
    assert.equal(element('output-text').value, '');
    input.dispatchEvent(new w.Event('compositionend'));
    assert.equal(element('output-text').value, 'saqa');
});

test('large text is debounced and Copy always uses the latest result', async t => {
    const { element, type, copies } = await site(t);
    type('саха');
    type('күн '.repeat(1000));
    element('copy-btn').click();
    await tick();
    assert.equal(copies[0], 'kyn '.repeat(1000));
    assert.equal(element('output-text').value, copies[0]);
});

test('invalid stored settings and blocked storage do not prevent conversion', async t => {
    for (const options of [{ language: '__proto__', theme: 'bad', light: true }, { noStorage: true }]) {
        const { w, element, type } = await site(t, options);
        type('саха');
        assert.equal(element('output-text').value, 'saqa');
        assert.equal(w.document.documentElement.lang, 'ru');
        element('theme-toggle').click();
        assert.match(w.document.documentElement.dataset.theme, /^(light|dark)$/);
    }
});

test('all three languages translate visible controls, accessible labels and theme controls', async t => {
    const { w, element, type } = await site(t);
    type('саха');
    for (const lang of ['en', 'sah', 'ru']) {
        w.document.querySelector(`[data-lang="${lang}"]`).click();
        assert.equal(w.document.documentElement.lang, lang);
        assert.equal(w.document.querySelectorAll('.lang-btn[aria-pressed="true"]').length, 1);
        assert.equal(element('output-text').value, 'saqa');
        for (const item of w.document.querySelectorAll('[data-i18n]')) {
            const key = item.dataset.i18n;
            assert.equal(w.eval(`Object.hasOwn(translations['${lang}'], '${key}')`), true, `${lang}: ${key}`);
        }
    }
    w.document.querySelector('[data-lang="en"]').click();
    element('theme-toggle').click();
    assert.equal(element('theme-text').textContent, 'Dark theme');
});

test('copy failure is reported honestly when both clipboard paths are denied', async t => {
    const { element, type } = await site(t, { denyClipboard: true });
    type('саха'); element('copy-btn').click(); await tick();
    assert.match(element('toast').textContent, /Не удалось/);
    assert.doesNotMatch(element('toast').textContent, /Скопировано/);
});

test('missing clipboard API can use the legacy user-gesture fallback', async t => {
    const { element, type } = await site(t, { noClipboard: true, fallbackCopy: true });
    type('саха'); element('copy-btn').click(); await tick();
    assert.match(element('toast').textContent, /Скопировано/);
});

test('sharing is explicit, uses a fragment, and restores in a fresh page', async t => {
    const first = await site(t);
    first.type('күн саха');
    assert.equal(first.copies.length, 0);
    first.element('share-btn').click(); await tick();
    const link = new URL(first.copies[0]);
    assert.equal(link.search, '');
    assert.equal(new URLSearchParams(link.hash.slice(1)).get('text'), 'күн саха');
    const second = await site(t, { url: link.href });
    assert.equal(second.element('input-text').value, 'күн саха');
    assert.equal(second.element('output-text').value, 'kyn saqa');
    assert.equal(second.w.location.hash, '', 'Imported share text is removed from the address bar');
    second.element('clear-btn').click();
    assert.equal(second.w.location.hash, '');
    assert.equal(second.element('copy-btn').disabled, true);
    assert.equal(second.element('example-btn').disabled, false);
});

test('legacy query links are scrubbed and malicious alphabet values cannot break initialization', async t => {
    for (const system of ['__proto__', '"]<img src=x onerror=alert(1)>', 'constructor']) {
        const url = new URL('https://sakhalatin.vercel.app/');
        url.search = new URLSearchParams({ text: 'саха', system, utm_source: 'test' });
        const { w, element } = await site(t, { url: url.href });
        assert.equal(element('output-text').value, 'saqa');
        assert.equal(w.location.search, '?utm_source=test');
        const config = w.dataLayer.find(args => args[0] === 'config')[2];
        assert.equal(config.page_location, 'https://sakhalatin.vercel.app/');
        assert.equal(w.document.querySelectorAll('img[onerror]').length, 0);
    }
});

test('sample does not replace user input and character count handles emoji', async t => {
    const { element, type } = await site(t);
    element('example-btn').click();
    assert.ok(element('output-text').value);
    type('😀саха');
    element('example-btn').click();
    assert.equal(element('input-text').value, '😀саха');
    assert.equal(element('char-count').textContent, '5 симв.');
});

test('long share links are not silently truncated or copied', async t => {
    const { element, type, copies } = await site(t);
    type('саха '.repeat(1000));
    element('translate-btn').click();
    element('share-btn').click(); await tick();
    assert.equal(copies.length, 0);
    assert.match(element('toast').textContent, /слишком длинный/);
});

test('HTML assets resolve, FAQ uses native disclosure, and controls have visible labels', async t => {
    const { w } = await site(t);
    for (const element of w.document.querySelectorAll('[src], link[href]')) {
        const url = element.getAttribute('src') || element.getAttribute('href');
        if (/^https?:/.test(url)) continue;
        assert.ok(fs.existsSync(path.join(root, url)), `Missing asset: ${url}`);
    }
    assert.equal(w.document.querySelectorAll('details > summary').length, 5);
    for (const id of ['input-text', 'output-text', 'alphabet-select']) assert.ok(w.document.querySelector(`label[for="${id}"]`));
    for (const button of w.document.querySelectorAll('button')) assert.ok(button.textContent.trim());
});

test('automated accessibility rules pass in every interface language', async t => {
    const { w } = await site(t);
    w.eval(axe.source);
    for (const lang of ['ru', 'en', 'sah']) {
        w.setLanguage(lang);
        const result = await w.axe.run(w.document, { rules: { 'color-contrast': { enabled: false } } });
        assert.deepEqual(Array.from(result.violations, violation => `${violation.id}: ${violation.description}`), []);
    }
});

test('text and focus palettes meet contrast thresholds in both themes', () => {
    function luminance(hex) {
        const rgb = hex.match(/[a-f\d]{2}/gi).map(channel => parseInt(channel, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
        return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
    }
    function contrast(a, b) { const values = [luminance(a), luminance(b)].sort((a, b) => b - a); return (values[0] + .05) / (values[1] + .05); }
    const css = read('style.css');
    for (const block of css.matchAll(/:root(?:\[data-theme="light"\])?\s*\{([^}]+)\}/g)) {
        const colors = Object.fromEntries([...block[1].matchAll(/--([\w-]+):\s*(#[a-f\d]{6})/g)].map(match => [match[1], match[2]]));
        for (const background of ['page', 'surface', 'field', 'output', 'hover']) {
            for (const foreground of ['text', 'muted', 'link']) assert.ok(contrast(colors[foreground], colors[background]) >= 4.5, `${foreground} on ${background}`);
            assert.ok(contrast(colors.focus, colors[background]) >= 3, `focus on ${background}`);
        }
        for (const background of ['field', 'output', 'surface']) assert.ok(contrast(colors['control-line'], colors[background]) >= 3, `control boundary on ${background}`);
        assert.ok(contrast(colors['accent-text'], colors.accent) >= 4.5, 'primary button');
    }
});
