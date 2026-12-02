/* ============================================================
   GORDON TATTOO — PROMO WHEEL (ROLETA DE PROMOÇÃO)
   ============================================================ */
(function () {
  'use strict';

  const WHATSAPP_NUMBER = '5511947511462';
  const STORAGE_KEY = 'gordon_promo_wheel_v1';

  const SLICES = [
    {
      id: 'off10',
      label: '10% OFF',
      sublabel: 'Tattoo +R$1.000',
      title: '10% de Desconto',
      whatsappLabel: '10% de Desconto (para tatuagens acima de R$ 1.000)',
      rule: 'Válido para tatuagens acima de R$ 1.000.',
      codePrefix: 'GORDON10',
      weight: 30,
      bg: '#121212',
      textColor: '#f5f5f0',
      accentColor: '#c9a84c',
      neverWin: false
    },
    {
      id: 'extra',
      label: '+1 RODADA',
      sublabel: 'Gire de novo',
      title: 'Ganhou +1 Tentativa!',
      whatsappLabel: '+1 Tentativa',
      rule: 'Você quase caiu no Vale Tattoo de R$ 800! Use sua tentativa extra agora.',
      codePrefix: null,
      weight: 22,
      bg: '#1c1810',
      textColor: '#e8cc6e',
      accentColor: '#d4b85a',
      isExtraSpin: true,
      neverWin: false
    },
    {
      id: 'vale800',
      label: 'VALE R$800',
      sublabel: 'Tattoo Grátis',
      title: 'Vale Tattoo de R$ 800',
      whatsappLabel: 'Vale Tattoo R$ 800',
      rule: 'Prêmio máximo.',
      codePrefix: 'VALE800',
      weight: 0,
      bg: '#c9a84c',
      textColor: '#050505',
      accentColor: '#050505',
      neverWin: true
    },
    {
      id: 'off20',
      label: '20% OFF',
      sublabel: 'Tattoo +R$1.000',
      title: '20% de Desconto',
      whatsappLabel: '20% de Desconto (para tatuagens acima de R$ 1.000)',
      rule: 'Válido para tatuagens acima de R$ 1.000.',
      codePrefix: 'GORDON20',
      weight: 22,
      bg: '#141414',
      textColor: '#f5f5f0',
      accentColor: '#c9a84c',
      neverWin: false
    },
    {
      id: 'flash150',
      label: 'FLASH R$150',
      sublabel: 'Pague 1, Ganhe +1',
      title: 'Flash R$ 150: Pague 1 e Ganhe +1!',
      whatsappLabel: 'Pague 1 Flash de R$ 150 e Ganhe Mais 1',
      rule: 'Pague um flash de R$ 150 e ganhe mais um flash.',
      codePrefix: 'FLASH150',
      weight: 16,
      bg: '#1b160d',
      textColor: '#e8cc6e',
      accentColor: '#c9a84c',
      neverWin: false
    },
    {
      id: 'off30',
      label: '30% OFF',
      sublabel: 'Tattoo +R$1.000',
      title: '30% de Desconto',
      whatsappLabel: '30% de Desconto (para tatuagens acima de R$ 1.000)',
      rule: 'Válido para tatuagens acima de R$ 1.000.',
      codePrefix: 'GORDON30',
      weight: 10,
      bg: '#101010',
      textColor: '#f5f5f0',
      accentColor: '#e8cc6e',
      neverWin: false
    }
  ];

  const SLICE_COUNT = SLICES.length;
  const SLICE_ANGLE = (Math.PI * 2) / SLICE_COUNT;
  const POINTER_ANGLE = -Math.PI / 2;

  const canvas = document.getElementById('promo-wheel-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const spinBtn = document.getElementById('wheel-spin-btn');
  const spinBtnText = document.getElementById('wheel-spin-btn-text');
  const centerBtn = document.getElementById('wheel-center-btn');
  const pointerEl = document.getElementById('wheel-pointer');
  const attemptsEl = document.getElementById('wheel-attempts-count');
  const mascotEl = document.getElementById('promo-mascot');
  const mascotTagEl = mascotEl ? mascotEl.querySelector('.promo-mascot__tag') : null;

  const resultEl = document.getElementById('wheel-result');
  const resultBadgeEl = document.getElementById('wheel-result-badge');
  const resultTitleEl = document.getElementById('wheel-result-title');
  const resultSubtitleEl = document.getElementById('wheel-result-subtitle');
  const codeBoxEl = document.getElementById('wheel-code-box');
  const codeValueEl = document.getElementById('wheel-code-value');
  const copyBtnEl = document.getElementById('wheel-copy-btn');
  const waBtnEl = document.getElementById('wheel-wa-btn');
  const extraBtnEl = document.getElementById('wheel-extra-btn');

  let state = loadState();
  let currentRotation = -Math.PI / 2 - SLICE_ANGLE * 0.5;
  let isSpinning = false;
  let lastTickIndex = -1;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.attemptsLeft === 'number') {
          return parsed;
        }
      }
    } catch (_) {}
    return {
      attemptsLeft: 1,
      extraSpinsGranted: 0,
      wonSliceId: null,
      wonCode: null
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function generateCode(prefix) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `${prefix}-${suffix}`;
  }

  function buildWhatsAppUrl(slice, code) {
    const text =
      `Olá Gordon Tattoo! Girei a roleta promocional do site e ganhei: *${slice.whatsappLabel}*.\n` +
      `Meu código exclusivo é: *${code}*\n` +
      `(${slice.rule})`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  function drawWheel(rotation) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displaySize = canvas.clientWidth || 436;
    const targetSize = Math.round(displaySize * dpr);

    if (canvas.width !== targetSize || canvas.height !== targetSize) {
      canvas.width = targetSize;
      canvas.height = targetSize;
    }

    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 4 * dpr;

    ctx.clearRect(0, 0, size, size);

    for (let i = 0; i < SLICE_COUNT; i++) {
      const slice = SLICES[i];
      const startAngle = rotation + i * SLICE_ANGLE;
      const endAngle = startAngle + SLICE_ANGLE;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = slice.bg;
      ctx.fill();

      ctx.lineWidth = 2 * dpr;
      ctx.strokeStyle = 'rgba(201, 168, 76, 0.55)';
      ctx.stroke();

      // Slice text
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + SLICE_ANGLE / 2);

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = slice.textColor;
      ctx.font = `600 ${Math.round(size * 0.047)}px "Bebas Neue", sans-serif`;
      ctx.fillText(slice.label, radius * 0.86, -size * 0.018);

      ctx.fillStyle = slice.neverWin ? 'rgba(5, 5, 5, 0.8)' : slice.accentColor;
      ctx.font = `500 ${Math.round(size * 0.024)}px "Space Grotesk", sans-serif`;
      ctx.fillText(slice.sublabel, radius * 0.86, size * 0.025);

      ctx.restore();

      // Outer rim peg
      const pegX = cx + Math.cos(startAngle) * (radius - 7 * dpr);
      const pegY = cy + Math.sin(startAngle) * (radius - 7 * dpr);
      ctx.beginPath();
      ctx.arc(pegX, pegY, 3.2 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = '#e8cc6e';
      ctx.fill();
    }
  }

  function pickWinningSliceIndex() {
    const eligible = SLICES.map((s, index) => ({ s, index })).filter(({ s }) => {
      if (s.neverWin || s.weight <= 0) return false;
      if (s.isExtraSpin && state.extraSpinsGranted >= 1) return false;
      return true;
    });

    const totalWeight = eligible.reduce((sum, item) => sum + item.s.weight, 0);
    let roll = Math.random() * totalWeight;

    for (const item of eligible) {
      roll -= item.s.weight;
      if (roll <= 0) return item.index;
    }
    return eligible[0].index;
  }

  function getOffsetInsideSlice(sliceIndex) {
    // Near-miss effect around Vale R$800 (index 2):
    // Index 1 (+1 Rodada) ends right before index 2 -> land near its end edge
    if (sliceIndex === 1) {
      return SLICE_ANGLE * (0.86 + Math.random() * 0.07);
    }
    // Index 3 (20% OFF) starts right after index 2 -> land near its start edge
    if (sliceIndex === 3) {
      return SLICE_ANGLE * (0.07 + Math.random() * 0.07);
    }
    return SLICE_ANGLE * (0.22 + Math.random() * 0.56);
  }

  function triggerPointerTick(rotation) {
    const rel = ((POINTER_ANGLE - rotation) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const idx = Math.floor(rel / SLICE_ANGLE);
    if (idx !== lastTickIndex) {
      lastTickIndex = idx;
      if (pointerEl) {
        pointerEl.classList.add('is-ticking');
        setTimeout(() => pointerEl.classList.remove('is-ticking'), 75);
      }
    }
  }

  function updateControlsUI() {
    if (attemptsEl) {
      attemptsEl.textContent = String(state.attemptsLeft);
    }

    const canSpin = !isSpinning && state.attemptsLeft > 0 && !state.wonCode;
    if (spinBtn) spinBtn.disabled = !canSpin;
    if (centerBtn) centerBtn.disabled = !canSpin;

    if (spinBtnText) {
      if (state.wonCode) {
        spinBtnText.textContent = 'Prêmio Resgatado';
      } else if (isSpinning) {
        spinBtnText.textContent = 'Girando...';
      } else {
        spinBtnText.textContent = 'Girar Roleta';
      }
    }
  }

  function showPrizeResult(slice, code, shouldAutoOpenWhatsApp) {
    if (!resultEl) return;

    resultEl.hidden = false;

    if (slice.isExtraSpin) {
      resultBadgeEl.textContent = 'Tentativa Extra';
      resultTitleEl.textContent = slice.title;
      resultSubtitleEl.textContent = slice.rule;
      codeBoxEl.hidden = true;
      waBtnEl.hidden = true;
      extraBtnEl.hidden = false;
      return;
    }

    const waUrl = buildWhatsAppUrl(slice, code);
    resultBadgeEl.textContent = 'Código Gerado';
    resultTitleEl.textContent = slice.title;
    resultSubtitleEl.textContent = `${slice.rule} Envie seu código abaixo para validar no WhatsApp do estúdio.`;

    codeValueEl.textContent = code;
    codeBoxEl.hidden = false;

    waBtnEl.href = waUrl;
    waBtnEl.hidden = false;
    extraBtnEl.hidden = true;

    if (shouldAutoOpenWhatsApp) {
      try {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      } catch (_) {}
    }
  }

  function spin() {
    if (isSpinning || state.attemptsLeft <= 0 || state.wonCode) return;

    isSpinning = true;
    state.attemptsLeft -= 1;
    if (resultEl) resultEl.hidden = true;
    if (mascotEl) mascotEl.classList.add('is-hyped');
    if (mascotTagEl) mascotTagEl.textContent = 'VAI LÁ!';
    updateControlsUI();

    const winningIndex = pickWinningSliceIndex();
    const winningSlice = SLICES[winningIndex];
    const offset = getOffsetInsideSlice(winningIndex);

    const targetMod = (((POINTER_ANGLE - (winningIndex * SLICE_ANGLE + offset)) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const currentMod = ((currentRotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const deltaMod = ((targetMod - currentMod) + Math.PI * 2) % (Math.PI * 2);

    const extraTurns = 6 + Math.floor(Math.random() * 2);
    const startRotation = currentRotation;
    const totalDelta = extraTurns * Math.PI * 2 + deltaMod;
    const duration = 5200;
    const startTime = performance.now();

    function easeOutQuint(t) {
      return 1 - Math.pow(1 - t, 5);
    }

    function frame(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutQuint(progress);

      currentRotation = startRotation + totalDelta * eased;
      drawWheel(currentRotation);
      triggerPointerTick(currentRotation);

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        isSpinning = false;
        if (winningSlice.isExtraSpin) {
          state.attemptsLeft += 1;
          state.extraSpinsGranted += 1;
          saveState();
          updateControlsUI();
          if (mascotEl) mascotEl.classList.remove('is-hyped');
          if (mascotTagEl) mascotTagEl.textContent = '+1 RODADA!';
          showPrizeResult(winningSlice, null, false);
        } else {
          const code = generateCode(winningSlice.codePrefix);
          state.wonSliceId = winningSlice.id;
          state.wonCode = code;
          saveState();
          updateControlsUI();
          if (mascotTagEl) mascotTagEl.textContent = 'GANHOU!';
          showPrizeResult(winningSlice, code, true);
        }
      }
    }

    requestAnimationFrame(frame);
  }

  if (spinBtn) spinBtn.addEventListener('click', spin);
  if (centerBtn) centerBtn.addEventListener('click', spin);
  if (extraBtnEl) extraBtnEl.addEventListener('click', spin);

  if (copyBtnEl) {
    copyBtnEl.addEventListener('click', () => {
      const code = codeValueEl.textContent;
      if (!code) return;
      navigator.clipboard?.writeText(code).then(() => {
        copyBtnEl.innerHTML = '<i class="fas fa-check"></i>';
        setTimeout(() => {
          copyBtnEl.innerHTML = '<i class="far fa-copy"></i>';
        }, 1600);
      }).catch(() => {});
    });
  }

  window.addEventListener('resize', () => drawWheel(currentRotation));

  // Initial render & restore any saved prize
  drawWheel(currentRotation);
  updateControlsUI();

  if (state.wonSliceId && state.wonCode) {
    const savedSlice = SLICES.find((s) => s.id === state.wonSliceId);
    if (savedSlice) {
      showPrizeResult(savedSlice, state.wonCode, false);
    }
  }
})();
