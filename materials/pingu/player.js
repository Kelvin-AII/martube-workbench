import {materials} from './materials.js';

export {materials as pinguMaterials};
export const pinguItem = {
  id: 'pingu-squish',
  kind: 'pingu',
  group: 'interaction',
  name: 'Pingu 3D 捏捏球',
  description: '六款可揉捏的 3D 球体。按住球体拖动，或拖动空白处旋转。',
  guide: '按住球体揉捏，拖动空白处旋转。A 换球，B 复位。',
  image: materials[5].image,
};

export function pinguMaterial(id) {
  return materials.find(material => material.id === id) || materials[5];
}

export async function createPinguPlayer(canvas, signal, onPress) {
  const {createSquishEngine} = await import('./engine.js');
  if (signal.aborted) return null;
  const engine = createSquishEngine(canvas, {
    onPress({presses}) {
      canvas.dataset.presses = presses;
      onPress();
    },
  });
  return {
    setMaterial(id) {
      const material = pinguMaterial(id);
      engine.setMaterial(material);
      canvas.dataset.material = material.id;
      canvas.dataset.presses = '0';
    },
    setActive: engine.setActive,
    setSound(enabled) {
      let volume = 1;
      try {
        const stored = localStorage.getItem('nienie-volume');
        if (stored !== null && Number.isFinite(Number(stored))) volume = Math.max(0, Math.min(1, Number(stored)));
      } catch {}
      engine.setVolume(enabled ? volume : 0);
      engine.setSound(enabled && volume > 0);
    },
    reset() {
      engine.reset();
      canvas.dataset.presses = '0';
    },
    destroy: engine.destroy,
  };
}
