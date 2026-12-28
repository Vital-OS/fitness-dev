const path = require("path")
const fs = require("fs")

// Journal/Habits/Learn werden per @journal/@habits/@learn-Alias aus Sibling-Repos
// importiert (siehe vite.config.js) statt aus src/ — Tailwind muss deren Dateien
// zusätzlich scannen, sonst werden dort verwendete Utility-Klassen rausgepurged.
// Siblings existieren je nach Checkout-Kontext unter -dev (Home-Root) oder -app
// (vitalos-Submodule) — zur Build-Zeit prüfen, welches tatsächlich da ist.
function siblingGlob(devName, appName) {
  for (const parent of ["..", "../..", "../../.."]) {
    for (const name of [appName.replace(/-app$/, ""), appName, devName]) {
      const dir = path.resolve(__dirname, parent, name)
      if (fs.existsSync(dir)) return `${dir}/src/**/*.{js,jsx}`
    }
  }
  return `${path.resolve(__dirname, "..", devName)}/src/**/*.{js,jsx}`
}

/** @type {import('tailwindcss').Config} */
// Plan: Nachbar-Checkout. 6Pack/Skills: direkter sibling oder bestehender Nested-/Plan-Fallback.
function miniAppDir(siblings) {
  if (siblings.includes('6pack-dev')) {
    const directSixpack = path.resolve(__dirname, '..', '6pack')
    if (fs.existsSync(path.join(directSixpack, 'catalogContent.mjs'))) return directSixpack
    // Marker-Datei statt Ordner: ein nicht initialisiertes Submodul (CI) ist ein leerer Ordner.
    const localSixpack = path.resolve(__dirname, 'training/6pack')
    if (fs.existsSync(path.join(localSixpack, 'catalogContent.mjs'))) return localSixpack
    // Fallback (CI ohne initialisiertes Submodul): 6Pack aus dem Plan-Checkout.
    for (const name of ['plan', 'plan-app', 'plan-dev']) {
      const under = path.resolve(__dirname, '..', name, 'training/6pack')
      if (fs.existsSync(under)) return under
    }
    const pinnedSixpack = path.resolve(__dirname, 'apps/plan/training/6pack')
    if (fs.existsSync(pinnedSixpack)) return pinnedSixpack
  }
  for (const name of siblings) {
    const dir = path.resolve(__dirname, "..", name)
    if (fs.existsSync(dir)) return dir
  }
  if (siblings.includes('plan')) {
    const pinnedPlan = path.resolve(__dirname, 'apps/plan')
    if (fs.existsSync(pinnedPlan)) return pinnedPlan
  }
  throw new Error(`Mini-App-Checkout fehlt: ${siblings.map((n) => path.resolve(__dirname, "..", n)).join(" | ")}`)
}

module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
    // Plan und 6Pack (inklusive skills/) kommen aus Nachbar-Checkouts (src/views/{Plan,SixPack,Skills}
    // sind nicht mehr eingecheckt) — ihre Klassen müssen direkt aus dem Checkout gescannt werden.
    path.join(miniAppDir(["plan", "plan-app", "plan-dev"]), "src/views/Plan/**/*.{js,jsx,ts,tsx}"),
    path.join(miniAppDir(["6pack-app", "6pack-dev"]), "**/*.{js,jsx,ts,tsx}"),
    "!" + path.join(miniAppDir(["6pack-app", "6pack-dev"]), "node_modules/**"),
    "!" + path.join(miniAppDir(["6pack-app", "6pack-dev"]), "android/**"),
    siblingGlob("journal-dev", "journal-app"),
    siblingGlob("habits-dev", "habit-app"),
    siblingGlob("learn-dev", "learn-app"),
  ],
  safelist: [
    'lg:flex',
    'lg:hidden',
    'lg:ml-[280px]',
    'justify-around',
    'flex-col',
  ],
  theme: {
    extend: {
      colors: {
        fit: {
          bg:    'var(--bg)',
          bg2:   'var(--bg2)',
          card:  'var(--card)',
          cardh: 'var(--card-hover)',
          line:  'var(--line)',
          ink:   'var(--ink)',
          muted: 'var(--muted)',
          dim:   'var(--dim)',
          accent:'var(--accent)',
          green: 'var(--green)',
          red:   'var(--red)',
          orange:'var(--orange)',
          scrim: 'var(--scrim)',
          selected: 'var(--surface-selected)',
          accentSubtle: 'var(--accent-subtle)',
          accentSubtleHover: 'var(--accent-subtle-hover)',
          accentBorder: 'var(--accent-border)',
        },
        forge: {
          bg:     'var(--card)',
          panel:  'var(--bg2)',
          border: 'var(--line)',
          ink:    'var(--ink)',
          muted:  'var(--muted)',
          accent: 'var(--accent)',
          red:    'var(--red)',
          green:  'var(--green)',
        }
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
}
