/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#0B0F19',
        card: '#111827',
        'card-border': '#1F2937',
        primary: {
          DEFAULT: '#3B82F6',
          hover: '#2563EB',
          glow: '#60A5FA',
        },
        cyan: {
          accent: '#06B6D4',
        },
        accent: {
          purple: '#8B5CF6',
        },
        risk: {
          low: '#10B981',
          moderate: '#F59E0B',
          high: '#F97316',
          critical: '#EF4444',
        }
      },
    },
  },
  plugins: [],
}
