import { h, icon, setText } from './dom.js';

export function slider(shell, id, name, label) {
  const input = h('input', { id, type: 'range', min: 0, max: 100, step: 1, 'aria-label': label + ' volume' }), fill = h('i.fill'),
    knob = h('i.knob', {}, icon('knob-rest'), icon('knob-focus')), value = h('output.label', { for: id });
  input.addEventListener('input', () => shell.set(name, Number(input.value)));
  shell.listeners.push(() => {
    const level = shell.settings[name];
    input.value = level;
    fill.style.width = Math.round(level * 1.02) + 'px';
    knob.style.left = Math.round(level * 1.02) - 3 + 'px';
    setText(value, level);
  });
  return h('label.setting', {}, h('span.label', { text: label }), h('span.slider', {}, h('i.track'), fill, knob, input), value);
}

export function toggle(shell, id, label, { name, read = () => shell.settings[name], write = value => shell.set(name, value), note } = {}) {
  const input = h('input', { id, type: 'checkbox', role: 'switch' });
  input.addEventListener('input', () => write(input.checked));
  shell.listeners.push(() => {
    input.checked = read();
  });
  return h(
    'label.setting',
    {},
    h('span.label', { text: label }),
    note && h('span.text', { text: note }),
    h(
      'span.switch',
      {},
      input,
      ['off', 'on', 'off-focus', 'on-focus'].map(state => icon('switch-' + state)),
    ),
  );
}

export const sound = (shell, id) => toggle(shell, id, 'Sound', { read: () => !shell.audio.muted, write: () => shell.toggleMute(), note: '' });
