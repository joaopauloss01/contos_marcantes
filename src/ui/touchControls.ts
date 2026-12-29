/**
 * Faz os botões de habilidade responderem assim que o dedo encosta.
 *
 * O navegador não gera `click` para o segundo dedo, então sem isto não dá para
 * pular ou se abaixar enquanto o outro dedo está no joystick. Vale para todo
 * `.skill-btn` dentro de `#hud-skill-bar`, inclusive os de fases novas.
 * Mouse e teclado não são afetados.
 */
export function enableTouchSkills(): void {
  const bar = document.getElementById('hud-skill-bar');
  if (!bar) return;
  let handledByTouch: Element | null = null;

  bar.addEventListener('pointerdown', (ev) => {
    handledByTouch = null;
    if (ev.pointerType !== 'touch') return;
    const btn = (ev.target as Element).closest<HTMLButtonElement>('.skill-btn');
    if (!btn) return;
    btn.click();
    handledByTouch = btn;
  });

  // Ignora o clique que o navegador gera ao soltar o dedo (a ação já aconteceu).
  bar.addEventListener(
    'click',
    (ev) => {
      if (!ev.isTrusted || ev.detail === 0 || !handledByTouch) return;
      if (handledByTouch.contains(ev.target as Node)) ev.stopPropagation();
      handledByTouch = null;
    },
    { capture: true }
  );
}
