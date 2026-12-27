import { h, icon, setText } from './dom.js';

const SCALE = 110 / 1.02;

export function slider(shell, id, name, label) {
  const input = h('input', { id, type: 'range', min: 0, max: 100, step: 1, 'aria-label': label + ' volume' }), fill = h('i.fill'),
    knob = h('i.knob', {}, icon('knob-rest'), icon('knob-focus')), value = h('output.label', { for: id });
  input.addEventListener('input', () => shell.set(name, Number(input.value)));
  const slide = event => {
    if (event.pointerType !== 'touch') return;
    event.preventDefault();
    const { left, width } = input.getBoundingClientRect(), value = Math.round(((event.clientX - left) / width) * SCALE - SCALE / 2 + 50);
    shell.set(name, Math.max(0, Math.min(100, value)));
  };
  input.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') input.setPointerCapture(event.pointerId);
    slide(event);
  });
  input.addEventListener('pointermove', slide);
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
  const input = h('input', { id, type: 'checkbox', role: 'switch' }), state = h('span.label.state', { 'aria-hidden': 'true' });
  input.addEventListener('input', () => write(input.checked));
  shell.listeners.push(() => {
    input.checked = read();
    setText(state, input.checked ? 'On' : 'Off');
  });
  return h(
    'label.setting',
    {},
    h('span.label', { text: label }),
    note && h('span.text', { text: note }),
    state,
    h(
      'span.switch',
      {},
      input,
      ['off', 'on', 'off-focus', 'on-focus'].map(state => icon('switch-' + state)),
    ),
  );
}

export function choice(shell, id, label, { name, values }) {
  const keys = Object.entries(values).map(([value, text]) =>
    h('button.label', { type: 'button', role: 'radio', id: id + '-' + value, onclick: () => shell.set(name, value) }, h('span', { text })),
  );
  shell.listeners.push(() => {
    for (const key of keys) {
      const on = key.id === id + '-' + shell.settings[name];
      key.setAttribute('aria-checked', on);
      key.tabIndex = on ? 0 : -1;
    }
  });
  return h('div.setting', { id }, h('span.label', { text: label }), h('div.choice', { role: 'radiogroup', 'aria-label': label }, keys), h('span.text', { text: ' ' }));
}

export const sound = (shell, id) => toggle(shell, id, 'Sound', { read: () => !shell.audio.muted, write: () => shell.toggleMute(), note: '' });
