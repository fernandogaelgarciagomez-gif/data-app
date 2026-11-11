import { createRequire } from 'node:module';
const require = createRequire(new URL('../../package.json', import.meta.url));
export const { Midi } = require('@tonejs/midi');
