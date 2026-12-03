import type { Config } from 'tailwindcss';
const config: Config = { content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'], theme: { extend: { colors: { ink:'#090b0e', panel:'#0f1216', line:'#252a30', muted:'#858c95', lime:'#d7dce1' }, fontFamily: { sans:['var(--font-inter)','sans-serif'], mono:['var(--font-mono)','monospace'] } } }, plugins: [] };
export default config;
