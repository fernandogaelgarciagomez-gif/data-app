// Basic Pitch con TensorFlow.js en su propio archivo (1 MB): se descarga la primera vez que se convierte un audio, o con
// el botón de Ajustes → Sin internet. vite.config.ts lo reconoce por el nombre de este archivo: no lo cambies solo aquí.
export { BasicPitch, noteFramesToTime, outputToNotesPoly } from '@spotify/basic-pitch';
