import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig({
    plugins: [react()],
    base: './', // works under a sub-path, such as GitHub Pages
});
