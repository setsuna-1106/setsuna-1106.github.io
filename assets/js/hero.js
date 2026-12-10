"use strict";
(() => {
  const { $, palette, canvas2d, animate, icon } = Site;
  const canvas = $('#hero-canvas');
  const slider = $('#hero-phase');
  const ampBadge = $('#wave-amplitude');
  let phase = Number(slider.value), time = 0;

  // Equal-amplitude waves travelling in the same direction. At Δφ = π,
  // their sum vanishes for every x and t, not just at a single instant.
  function draw(delta) {
    time += delta;
    const { ctx, width, height } = canvas2d(canvas), colors = palette();
    const left = 44, right = 18, w = Math.max(1, width - left - right);
    const row = height / 3, amplitude = Math.min(22, row * .24);
    const styles = [colors.coral, colors.draft, colors.accent];
    const labels = ['ψ₁', 'ψ₂', 'Σ'];
    const probeX = left + w * .5;

    ctx.save();
    // Subtle vertical phase probe guide at the center of the wave sheet
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = .9;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(probeX, 10);
    ctx.lineTo(probeX, height - 10);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = 'italic 13px Georgia, serif';
    ctx.textBaseline = 'middle';

    for (let component = 0; component < 3; component++) {
      const baseline = row * (component + .5);
      // Baseline axis
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = .75;
      ctx.beginPath();
      ctx.moveTo(left, baseline);
      ctx.lineTo(left + w, baseline);
      ctx.stroke();

      // Row label
      ctx.fillStyle = styles[component];
      ctx.fillText(labels[component], 10, baseline);

      const samples = 140;
      const points = Array.from({ length: samples }, (_, i) => {
        const x = i / (samples - 1) * w;
        const theta = x / w * Math.PI * 4 - time * .95;
        const first = Math.sin(theta), second = Math.sin(theta + phase);
        const val = component === 0 ? first : component === 1 ? second : first + second;
        return [left + x, baseline - amplitude * val];
      });

      // Soft translucent wave-area fill under the resultant Σ wave
      if (component === 2 && Math.abs(Math.cos(phase / 2)) > .02) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(left, baseline);
        points.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.lineTo(left + w, baseline);
        ctx.closePath();
        ctx.fillStyle = styles[component];
        ctx.globalAlpha = .11;
        ctx.fill();
        ctx.restore();
      }

      // Crisp smooth waveform stroke
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = styles[component];
      ctx.lineWidth = component === 2 ? 2.4 : 1.55;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (component === 2) {
        ctx.shadowColor = styles[component];
        ctx.shadowBlur = 4;
      }
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
      ctx.restore();

      // Instantaneous probe dot at x = center so the user sees ψ₁ + ψ₂ = Σ directly
      const probeTheta = .5 * Math.PI * 4 - time * .95;
      const p1 = Math.sin(probeTheta), p2 = Math.sin(probeTheta + phase);
      const pVal = component === 0 ? p1 : component === 1 ? p2 : p1 + p2;
      const py = baseline - amplitude * pVal;
      ctx.beginPath();
      ctx.fillStyle = colors.surface;
      ctx.strokeStyle = styles[component];
      ctx.lineWidth = 2;
      ctx.arc(probeX, py, component === 2 ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  const clock = animate($('.wave-sheet'), draw, running => icon($('#hero-play'), running ? 'pause' : 'play', running ? '暂停波场' : '播放波场'));
  function updatePhase(value) {
    phase = value;
    slider.value = String(value);
    const ratio = phase / Math.PI;
    $('#phase-value').value = `${ratio.toFixed(2)}π`;
    slider.setAttribute('aria-valuetext', `${ratio.toFixed(2)} π 弧度`);
    const ampRatio = Math.abs(2 * Math.cos(phase / 2));
    if (ampBadge) ampBadge.textContent = `|Σ| = ${ampRatio.toFixed(2)}A`;
    document.querySelectorAll('[data-phase]').forEach(button => button.setAttribute('aria-pressed', String(Math.abs(Number(button.dataset.phase) - phase) < .02)));
    $('#wave-observation').textContent = Math.abs(phase - Math.PI) < .02
      ? '反相（Δφ = π）：两列波处处抵消，合成振幅降为零。'
      : Math.min(phase, Math.PI * 2 - phase) < .02
        ? '同相（Δφ = 0）：两列波完全叠加增强，合成振幅达到 2A。'
        : Math.abs(phase - Math.PI / 2) < .02 || Math.abs(phase - 3 * Math.PI / 2) < .02
          ? '正交相位（Δφ = π/2）：能量线性相加，合成振幅为 √2 A ≈ 1.41A。'
          : '同频、同向、等振幅；拖动滑块观察中心探针处 ψ₁ + ψ₂ = Σ。';
    clock.redraw();
  }
  $('#hero-play').addEventListener('click', () => clock.toggle());
  slider.addEventListener('input', () => updatePhase(Number(slider.value)));
  document.querySelectorAll('[data-phase]').forEach(button => button.addEventListener('click', () => updatePhase(Number(button.dataset.phase))));
  document.addEventListener('toolsready', () => clock.redraw());
  document.fonts?.ready.then(() => clock.redraw());
  updatePhase(phase);
})();
