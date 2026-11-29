// Interface strings are kept together so all three languages expose the same controls.
Object.assign(translations.ru, {
    intro_text: 'Введите или вставьте текст на саха и выберите один из трёх алфавитов. Результат появится сразу.',
    intro_p3: 'В системе Новгородова используются адаптированные формы для некоторых символов. Отображение зависит от шрифта и устройства.',
    faq_a3: 'Символы и сочетания заменяются по правилам выбранного алфавита. Это транслитерация, а не перевод значения слов. Исторические символы могут отображаться в адаптированном виде.',
    input_label: 'Текст на саха (кириллица)', output_label: 'Результат (латиница)',
    special_chars_label: 'Символы саха', translate_btn: 'Конвертировать',
    example_btn: 'Попробовать пример', share_btn: 'Копировать ссылку',
    privacy_note: 'Текст обрабатывается в браузере. В ссылку он попадает только по вашей команде.',
    live_hint: 'Обновляется при вводе', skip_link: 'К конвертеру',
    about_title: 'Об алфавитах и проекте', adaptation_title: 'Как отображаются исторические символы?',
    language_label: 'Язык интерфейса', contact_label: 'Контакты проекта',
    light_theme: 'Светлая тема', dark_theme: 'Тёмная тема',
    toast_link: 'Ссылка с вашим текстом скопирована.',
    toast_copy_failed: 'Не удалось скопировать. Выделите текст и скопируйте его вручную.',
    toast_link_long: 'Текст слишком длинный для ссылки. Скопируйте результат.',
    converted: 'Текст сконвертирован.', cleared: 'Текст очищен.',
});
Object.assign(translations.en, {
    intro_title: 'Sakha Cyrillic to Latin, as you type.',
    intro_text: 'Type or paste your Sakha text and choose one of three alphabets. Your result appears instantly.',
    intro_p3: 'The Novgorodov system uses adapted forms for some historical characters. Their appearance depends on your font and device.',
    faq_a3: 'Characters and combinations are replaced using the selected alphabet’s rules. This is transliteration, not a translation of meaning. Some historical characters use adapted forms.',
    input_label: 'Sakha text (Cyrillic)', output_label: 'Result (Latin)',
    special_chars_label: 'Sakha characters', translate_btn: 'Convert',
    example_btn: 'Try an example', share_btn: 'Copy link',
    privacy_note: 'Text is processed in your browser. It is only added to a link when you choose Copy link.',
    live_hint: 'Updates as you type', skip_link: 'Skip to converter',
    about_title: 'About the alphabets & project', adaptation_title: 'How are historical characters displayed?',
    language_label: 'Interface language', contact_label: 'Project contacts',
    light_theme: 'Light theme', dark_theme: 'Dark theme',
    toast_link: 'Link containing your text copied.',
    toast_copy_failed: 'Could not copy. Select the text and copy it manually.',
    toast_link_long: 'This text is too long for a link. Copy the result instead.',
    converted: 'Text converted.', cleared: 'Text cleared.',
});
Object.assign(translations.sah, {
    intro_text: 'Сахалыы тиэкиһи киллэр уонна алпабыыты тал. Түмүк тута тахсар.',
    intro_p3: 'Новгородов алпабыытыгар сорох бэлиэлэр солбуктарынан көрдөрүллэллэр. Көстүүлэрэ шрифтэн уонна тэрилтэн тутулуктаах.',
    special_chars_label: 'Саха буукубалара',
    example_btn: 'Холобуру көр', share_btn: 'Сигэни куопуйалаа',
    privacy_note: 'Тиэкис браузерга көһөрүллэр. Сигэҕэ бэйэҕит талыыгытыгар эрэ киллэриллэр.',
    live_hint: 'Киллэрэргэ тута көһөрүллэр', skip_link: 'Көһөрөөччүгэ',
    about_title: 'Алпабыыттар уонна тэрил туһунан', adaptation_title: 'Историческай бэлиэлэр хайдах көстөллөрүй?',
    language_label: 'Интерфейс тыла', contact_label: 'Сибээс',
    light_theme: 'Сырдык тиэмэ', dark_theme: 'Хараҥа тиэмэ',
    toast_link: 'Тиэкистээх сигэ куопуйданда.',
    toast_copy_failed: 'Куопуйдаммата. Тиэкиһи бэлиэтээн баран куопуйалаа.',
    toast_link_long: 'Тиэкис сигэҕэ наһаа уһун. Түмүгү куопуйалаа.',
    converted: 'Тиэкис көһөрүлүннэ.', cleared: 'Тиэкис ыраастанна.',
});

const preferences = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* Optional preference. */ } },
};
let currentLang = 'ru';
let toastTimer;

function updateThemeUI() {
    const isDark = document.documentElement.dataset.theme === 'dark';
    document.getElementById('theme-icon').textContent = isDark ? '☀' : '◐';
    document.getElementById('theme-text').textContent = translations[currentLang][isDark ? 'light_theme' : 'dark_theme'];
    document.querySelector('meta[name="theme-color"]').content = isDark ? '#101010' : '#ffffff';
}

function updateSystemDescription() {
    const select = document.getElementById('alphabet-select');
    document.getElementById('system-description').textContent = select.selectedOptions[0].textContent;
}

function updateCharCount() {
    const length = Array.from(document.getElementById('input-text').value).length;
    document.getElementById('char-count').textContent = `${length.toLocaleString(currentLang === 'sah' ? 'ru' : currentLang)} ${translations[currentLang].chars}`;
}

function setLanguage(lang) {
    currentLang = Object.hasOwn(translations, lang) ? lang : 'ru';
    const strings = translations[currentLang];
    document.querySelectorAll('[data-i18n]').forEach(element => {
        const value = strings[element.dataset.i18n];
        if (value === undefined) return;
        if (element.hasAttribute('placeholder')) element.setAttribute('placeholder', value);
        else if (element.tagName === 'META') element.setAttribute('content', value);
        else element.textContent = value;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(element => {
        element.setAttribute('aria-label', strings[element.dataset.i18nAria]);
    });
    document.querySelectorAll('.lang-btn').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.lang === currentLang));
    });
    document.documentElement.lang = currentLang;
    document.title = strings.title;
    document.querySelector('meta[property="og:title"]').content = strings.title;
    document.querySelector('meta[property="og:description"]').content = strings.meta_description;
    preferences.set('language', currentLang);
    updateCharCount();
    updateSystemDescription();
    updateThemeUI();
}

function showToast(key) {
    const toast = document.getElementById('toast');
    clearTimeout(toastTimer);
    toast.textContent = translations[currentLang][key];
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 4500);
}

async function copyText(text, successKey) {
    if (!text) { showToast('toast_nothing'); return; }
    try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(text);
    } catch {
        // Older browsers can still copy after an explicit user gesture.
        const previousFocus = document.activeElement;
        const temporary = document.createElement('textarea');
        temporary.value = text;
        temporary.className = 'sr-only';
        temporary.setAttribute('aria-hidden', 'true');
        document.body.appendChild(temporary);
        temporary.select();
        let copied = false;
        try { copied = document.execCommand?.('copy') === true; } catch { /* Show an honest failure. */ }
        temporary.remove();
        previousFocus?.focus({ preventScroll: true });
        if (!copied) { showToast('toast_copy_failed'); return; }
    }
    showToast(successKey);
}

function restoreSharedState() {
    const url = new URL(window.location.href);
    const fragment = new URLSearchParams(url.hash.slice(1));
    const params = fragment.has('text') ? fragment : url.searchParams;
    const state = {
        text: params.get('text') || '',
        system: params.get('system') || 'novgorodov',
    };
    if (!Object.hasOwn(alphabetSystems, state.system)) state.system = 'novgorodov';
    // Accept old links, then remove their text before any analytics loads.
    if (url.searchParams.has('text') || url.searchParams.has('system') || fragment.has('text')) {
        url.searchParams.delete('text');
        url.searchParams.delete('system');
        if (fragment.has('text')) url.hash = '';
        try { history.replaceState(null, '', url.pathname + url.search + url.hash); } catch { /* Conversion still works. */ }
    }
    return state;
}

function initialiseAnalytics() {
    // Preserve the existing site's analytics without sending shared text in URLs.
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'G-G4NEH7TP8F', {
        page_location: window.location.origin + window.location.pathname,
        page_referrer: document.referrer.split(/[?#]/)[0],
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-G4NEH7TP8F';
    document.head.appendChild(script);
}

document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('input-text');
    const output = document.getElementById('output-text');
    const select = document.getElementById('alphabet-select');
    const clear = document.getElementById('clear-btn');
    const copy = document.getElementById('copy-btn');
    const share = document.getElementById('share-btn');
    const example = document.getElementById('example-btn');
    const status = document.getElementById('conversion-status');
    let composing = false;
    let conversionTimer;

    function convert(announce = false) {
        clearTimeout(conversionTimer);
        output.value = transliterate(input.value, select.value);
        clear.disabled = !input.value;
        copy.disabled = !output.value;
        share.disabled = !input.value;
        example.disabled = Boolean(input.value);
        updateCharCount();
        updateSystemDescription();
        if (announce) status.textContent = translations[currentLang].converted;
    }

    const state = restoreSharedState();
    input.value = state.text;
    select.value = state.system;
    setLanguage(preferences.get('language') || 'ru');
    convert();

    input.addEventListener('input', event => {
        updateCharCount();
        clear.disabled = !input.value;
        if (composing || event.isComposing) return;
        clearTimeout(conversionTimer);
        if (input.value.length > 2000) conversionTimer = setTimeout(convert, 120);
        else convert();
    });
    input.addEventListener('compositionstart', () => { composing = true; clearTimeout(conversionTimer); });
    input.addEventListener('compositionend', () => { composing = false; convert(); });
    input.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !composing) {
            event.preventDefault(); convert(true);
        }
    });
    select.addEventListener('change', () => convert(true));
    document.getElementById('translate-btn').addEventListener('click', () => convert(true));
    clear.addEventListener('click', () => {
        input.value = '';
        // Remove text from a previously opened share link too.
        if (new URLSearchParams(window.location.hash.slice(1)).has('text')) {
            try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* Optional history. */ }
        }
        convert();
        status.textContent = translations[currentLang].cleared;
        input.focus({ preventScroll: true });
    });
    copy.addEventListener('click', () => { convert(); void copyText(output.value, 'toast_copied'); });
    share.addEventListener('click', () => {
        const params = new URLSearchParams({ text: input.value, system: select.value });
        const link = `${window.location.origin}${window.location.pathname}#${params}`;
        if (link.length > 8000) { showToast('toast_link_long'); return; }
        void copyText(link, 'toast_link');
    });
    example.addEventListener('click', () => {
        // Do not silently overwrite the user's work.
        if (input.value) { input.focus({ preventScroll: true }); return; }
        input.value = 'Киэн тутун, эн саха буоларгынан!';
        convert(true);
        input.focus({ preventScroll: true });
    });

    for (const { cyrillic, label } of specialCharacters) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'char-btn';
        button.textContent = label;
        button.lang = 'sah';
        button.addEventListener('click', () => {
            input.setRangeText(cyrillic, input.selectionStart, input.selectionEnd, 'end');
            input.focus({ preventScroll: true });
            convert();
        });
        const grid = cyrillic === cyrillic.toUpperCase() ? 'uppercase' : 'lowercase';
        document.getElementById(`special-chars-grid-${grid}`).appendChild(button);
    }
    document.querySelectorAll('.lang-btn').forEach(button => {
        button.addEventListener('click', () => setLanguage(button.dataset.lang));
    });
    document.getElementById('theme-toggle').addEventListener('click', () => {
        const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = theme;
        preferences.set('theme', theme);
        updateThemeUI();
    });
    const systemTheme = window.matchMedia?.('(prefers-color-scheme: light)');
    systemTheme?.addEventListener?.('change', event => {
        if (['light', 'dark'].includes(preferences.get('theme'))) return;
        document.documentElement.dataset.theme = event.matches ? 'light' : 'dark';
        updateThemeUI();
    });
    initialiseAnalytics();
}, { once: true });
