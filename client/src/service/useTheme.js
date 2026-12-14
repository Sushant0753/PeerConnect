import { useEffect, useState } from "react";

const themeKey = "peerconnect-theme";
const darkModeQuery = "(prefers-color-scheme: dark)";

export function useTheme() {
    const [themeOverride, setThemeOverride] = useState(() => {
        const savedTheme = localStorage.getItem(themeKey);
        return savedTheme === "light" || savedTheme === "dark" ? savedTheme : undefined;
    });
    const [systemIsDark, setSystemIsDark] = useState(() => window.matchMedia(darkModeQuery).matches);
    const theme = themeOverride ?? (systemIsDark ? "dark" : "light");

    useEffect(() => {
        const media = window.matchMedia(darkModeQuery);
        const updateTheme = () => setSystemIsDark(media.matches);
        media.addEventListener("change", updateTheme);
        return () => media.removeEventListener("change", updateTheme);
    }, []);

    function toggleTheme() {
        const nextTheme = theme === "dark" ? "light" : "dark";
        localStorage.setItem(themeKey, nextTheme);
        setThemeOverride(nextTheme);
    }

    return { theme, toggleTheme };
}
