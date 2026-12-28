/** @type {import('tailwindcss').Config} */
module.exports = {
  // ✅ Escaneo completo de archivos relevantes
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "./src/context/**/*.{js,ts,jsx,tsx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],

  // ✅ Fijar modo oscuro (no depende de preferencias del sistema)
  darkMode: "class",

  theme: {
    extend: {
      colors: {
        primary: "#E50914", // rojo 90+5
        secondary: "#000000",
        accent: "#651FFF",
        background: "#0A0A0A",
        surface: "#111111", // Color de tarjetas/superficies
        "surface-highlight": "#222222", // Color de bordes/hovers
        textLight: "#FFFFFF",
        textDark: "#111111",
        textMuted: "#9CA3AF", // gray-400
      },

      fontFamily: {
        sans: ["var(--font-satoshi)", "system-ui", "sans-serif"],
        satoshi: ["var(--font-satoshi)", "system-ui", "sans-serif"],
        mono: ["var(--font-satoshi)", "system-ui", "sans-serif"],
      },

      // Escala de radios amplia y suave (estilo Apple): tarjetas 24px, controles 14px,
      // etiquetas 10px. Radios concéntricos: el control interior siempre más chico que su tarjeta.
      borderRadius: {
        card: "1.5rem",
        control: "0.875rem",
        tag: "0.625rem",
      },

      // Avance de la línea de carga: rápida al inicio y nunca llega sola al final
      keyframes: {
        appear: { from: { opacity: "0" }, to: { opacity: "1" } },
        // Hero: entrada del texto, camisa que llega por el tubo, vaivén en reposo, acercamiento de la foto y avance
        rise: { from: { opacity: "0", transform: "translateY(18px)" }, to: { opacity: "1", transform: "none" } },
        hang: {
          "0%": { opacity: "0", transform: "translateX(70px) rotate(-11deg)" },
          "55%": { opacity: "1", transform: "translateX(0) rotate(5deg)" },
          "78%": { transform: "rotate(-2deg)" },
          "100%": { transform: "none" },
        },
        sway: { from: { transform: "rotate(-0.9deg)" }, to: { transform: "rotate(0.9deg)" } },
        drift: { from: { transform: "scale(1.12)" }, to: { transform: "scale(1)" } },
        fill: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        navigation: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(0.9)" } },
      },
      animation: {
        rise: "rise 600ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        hang: "hang 1100ms cubic-bezier(0.3, 0.7, 0.2, 1) both",
        sway: "sway 3.2s ease-in-out infinite alternate",
        drift: "drift 14s ease-out both",
        navigation: "navigation 8s cubic-bezier(0.05, 0.8, 0.1, 1) both",
      },

      // Sombras neutras de profundidad (sin glows de color): las superficies grandes
      // se leen más "gruesas" con una sombra más profunda que los chips pequeños.
      boxShadow: {
        card: "0 10px 30px rgba(0,0,0,0.5)",
        raised: "0 20px 50px rgba(0,0,0,0.6)",
      },

      // 🌌 Gradientes suaves reutilizables para fondo de aura
      backgroundImage: {
        "aura-90plus5":
          "linear-gradient(to bottom, rgba(229,9,20,0.25), rgba(0,0,0,0.9))",
        "aura-olimpia":
          "linear-gradient(to bottom, rgba(255,255,255,0.1), rgba(229,9,20,0.35))",
        "aura-barcelona":
          "linear-gradient(to bottom, rgba(0,77,152,0.4), rgba(165,0,68,0.4), rgba(0,0,0,0.85))",
      },
    },
  },

  // wide: según el ancho del contenedor, no de la pantalla (así la vista previa del admin es fiel)
  plugins: [({ addVariant }) => addVariant("wide", "@container (min-width: 48rem)")],
};

