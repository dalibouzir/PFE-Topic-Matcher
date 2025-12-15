import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './lib/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        ink: '#0f172a',
        sky: '#38bdf8',
        sand: '#f8fafc'
      },
      boxShadow: {
        card: '0 10px 35px rgba(15, 23, 42, 0.08)'
      }
    }
  },
  plugins: []
};

export default config;
