// Pilot controls: keyboard held-state polled every frame, mouse steering
// as a gentle alternative, and tap callbacks for menus and camera swaps.
// Round two adds the landing-light key (L) and a flare key (Space is
// still boost; F now drops throttle fast for the night approach, where
// floating down the lit strip matters more than raw speed).

import { clamp } from './config.js';

const PREVENTED = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

export class PilotInput {
  constructor(canvas, onTap) {
    this.held = new Set();
    this.pointerX = 0;
    this.pointerY = 0;
    this.pointerActive = false;
    this.onTap = onTap;

    window.addEventListener('keydown', (event) => {
      if (PREVENTED.includes(event.code)) event.preventDefault();
      if (!event.repeat) this.onTap(event.code);
      this.held.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
      this.pointerActive = false;
    });
    canvas.addEventListener('mousemove', (event) => {
      const box = canvas.getBoundingClientRect();
      this.pointerX = ((event.clientX - box.left) / box.width) * 2 - 1;
      this.pointerY = ((event.clientY - box.top) / box.height) * 2 - 1;
      this.pointerActive = true;
    });
    canvas.addEventListener('mouseleave', () => {
      this.pointerActive = false;
    });
    canvas.addEventListener('mousedown', () => this.onTap('MouseDown'));
  }

  isDown(...codes) {
    return codes.some((code) => this.held.has(code));
  }

  // pitch +1 pulls the nose up, roll +1 banks right, throttle is a rate.
  readControls() {
    let pitch = 0;
    let roll = 0;
    let yaw = 0;
    let throttleRate = 0;
    if (this.isDown('KeyW', 'ArrowUp')) pitch -= 1;
    if (this.isDown('KeyS', 'ArrowDown')) pitch += 1;
    if (this.isDown('KeyA', 'ArrowLeft')) roll -= 1;
    if (this.isDown('KeyD', 'ArrowRight')) roll += 1;
    if (this.isDown('KeyQ')) yaw -= 1;
    if (this.isDown('KeyE')) yaw += 1;
    if (this.isDown('ShiftLeft', 'ShiftRight', 'KeyR')) throttleRate += 1;
    if (this.isDown('ControlLeft', 'ControlRight')) throttleRate -= 1;
    if (this.isDown('KeyF')) throttleRate -= 2.4;
    if (this.pointerActive && pitch === 0 && roll === 0) {
      roll = clamp(this.pointerX * 1.6, -1, 1);
      pitch = clamp(this.pointerY * 1.4, -1, 1);
    }
    return {
      pitch,
      roll,
      yaw,
      throttleRate,
      boost: this.isDown('Space'),
    };
  }
}
