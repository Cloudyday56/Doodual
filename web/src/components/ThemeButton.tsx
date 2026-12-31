import {useEffect, useState} from 'react';

// Each theme's colors are in style.css, under [data-theme='...'].
const THEMES = ['sides', 'paper', 'party'];
const STORAGE_KEY = 'doodual-theme';

/** Switches to the next theme, and remembers it for the next visit. */
export function ThemeButton() {
    const [theme, setTheme] = useState(savedTheme);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
    }, [theme]);

    const next = () => {
        const name = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
        setTheme(name);
        try {
            localStorage.setItem(STORAGE_KEY, name);
        } catch {
            // Storage can be blocked; the theme then lasts until the page is closed.
        }
    };

    return (
        <button type="button" className="theme" onClick={next} aria-label="Change theme" title="Change theme">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path
                    d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-1.3-1-1.6-1-2.7 0-.9.7-1.5 1.7-1.5H17a4 4 0 0 0 4-4c0-4.5-4-8-9-8Z"
                    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"
                />
                <circle cx="7.5" cy="12" r="1.5" fill="#c2410c"/>
                <circle cx="10" cy="7.7" r="1.5" fill="#d99a00"/>
                <circle cx="15" cy="7.7" r="1.5" fill="#1c62bd"/>
            </svg>
        </button>
    );
}

function savedTheme(): string {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && THEMES.includes(saved)) return saved;
    } catch {
        // fall through to the default
    }
    return THEMES[0];
}
