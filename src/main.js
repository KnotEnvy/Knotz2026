import { Game } from './game.js';
import { AudioEngine } from './audio/engine.js';
import { Renderer } from './gfx/renderer.js';
import { Layout } from './ui/layout.js';
import { Shell } from './shell.js';

const $ = id => document.getElementById(id);
const layout = new Layout($('stage'));
const game = new Game();
const audio = new AudioEngine();
const renderer = new Renderer($('game'), layout);
renderer.trouble = shown => {
  $('trouble').hidden = !shown;
};
try {
  await Promise.all([
    renderer.load(k => {
      $('bootFill').style.width = Math.round(k * 116) + 'px';
    }),
    ...['Text', 'Label', 'Numeral', 'Display', 'Titling', 'Keys'].map(face => document.fonts.load('16px "Atlas ' + face + '"')),
  ]);
} catch (error) {
  $('bootNote').setAttribute('role', 'alert');
  $('bootNote').textContent = error.message;
  throw error;
}
const shell = new Shell({ game, audio, renderer, layout });
shell.start();
audio.warm();
// DEV REVIEW HOOKS BEGIN
Object.assign(window, { __game: game, __renderer: renderer, __audio: audio, __shell: shell });
// DEV REVIEW HOOKS END
