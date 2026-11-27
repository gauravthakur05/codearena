export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#171717",
        panel: "#202020",
        card: "#262626",
        raised: "#303030",
        line: "#383838",
        ink: { DEFAULT: "#F2F2F2", soft: "#A3A3A3", muted: "#737373" },
        accent: "#D4D4D4",
        // Verdict tones are the only chroma in the UI, kept desaturated.
        verdict: { ok: "#8FB996", bad: "#C98A86", warn: "#C9B584" },
      },
      fontFamily: {
        sans: ["Geist", "Inter", "system-ui", "sans-serif"],
        mono: ["Geist Mono", "ui-monospace", "monospace"],
      },
      borderRadius: { DEFAULT: "4px", md: "6px" },
    },
  },
};
