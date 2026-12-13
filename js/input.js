// Toetsenbord: houdt bij welke toetsen ingedrukt zijn.
KH.input = {
  keys: new Set(),
  get noseUp() { return this.keys.has('ArrowLeft') || this.keys.has('ArrowUp') || this.keys.has('KeyA') || this.keys.has('KeyW'); },
  get noseDown() { return this.keys.has('ArrowRight') || this.keys.has('ArrowDown') || this.keys.has('KeyD') || this.keys.has('KeyS'); },
  get boost() { return this.keys.has('Space'); },
  get payload() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyE'); },
};

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  KH.input.keys.add(e.code);
});
window.addEventListener('keyup', (e) => KH.input.keys.delete(e.code));
window.addEventListener('blur', () => KH.input.keys.clear());
