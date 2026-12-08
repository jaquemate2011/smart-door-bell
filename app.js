/* ==========================================================================
   Portero Visor Inteligente por QR — Lógica WebRTC (PeerJS) y Audio PWA
   ========================================================================== */

// Claves de almacenamiento local y servidores STUN públicos (Wi-Fi / 4G / 5G)
const OWNER_ID_STORAGE_KEY = 'portero_qr_owner_id_v1';

const PEER_CONFIG = {
  debug: 1,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' }
    ]
  }
};

/* ==========================================================================
   REGISTRO DEL SERVICE WORKER (PWA)
   ========================================================================== */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch((err) => {
      console.warn('No se pudo registrar el Service Worker:', err);
    });
  });
}

/* ==========================================================================
   MOTOR DE SONIDO Y VIBRACIÓN (WEB AUDIO API — SIN ARCHIVOS MP3 EXTERNOS)
   ========================================================================== */
const SoundEngine = (() => {
  let audioCtx = null;
  let ringInterval = null;
  let isRinging = false;

  function ensureContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function unlock() {
    const ctx = ensureContext();
    if (!ctx) return;
    // Emite un pulso inaudible para desbloquear el audio en iOS/Android
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.02);
    } catch (_) {
      // Ignorar si ya estaba activo
    }
  }

  function playBellTone(freq, startOffset, duration, volume) {
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const compressor = ctx.createDynamicsCompressor();
    compressor.connect(ctx.destination);

    // Armónico principal + sobretono metálico de campana
    const partials = [
      { ratio: 1, gain: volume },
      { ratio: 2, gain: volume * 0.38 },
      { ratio: 3.01, gain: volume * 0.14 }
    ];

    partials.forEach(({ ratio, gain: peak }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = ratio === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * ratio, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(compressor);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  // Timbre clásico fuerte "DING - DONG"
  function playDoorbellChime() {
    ensureContext();
    playBellTone(783.99, 0.0, 0.85, 0.9);   // Sol5 (DING)
    playBellTone(622.25, 0.42, 1.15, 0.9);  // Mi♭5 (DONG)
  }

  // Sonido suave de aviso en el celular del visitante cuando llega un texto rápido
  function playNotificationPing() {
    ensureContext();
    playBellTone(587.33, 0.0, 0.3, 0.35);
    playBellTone(880.0, 0.14, 0.45, 0.35);
  }

  function vibratePattern(pattern) {
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (_) {
        // Algunos navegadores bloquean vibrate sin interacción previa
      }
    }
  }

  function startRingingLoop() {
    if (isRinging) return;
    isRinging = true;

    const triggerOnce = () => {
      playDoorbellChime();
      vibratePattern([450, 180, 450, 650]);
    };

    triggerOnce();
    ringInterval = window.setInterval(triggerOnce, 2200);
  }

  function stopRingingLoop() {
    isRinging = false;
    if (ringInterval) {
      clearInterval(ringInterval);
      ringInterval = null;
    }
    vibratePattern(0);
  }

  return {
    unlock,
    playDoorbellChime,
    playNotificationPing,
    vibratePattern,
    startRingingLoop,
    stopRingingLoop,
    get ringing() {
      return isRinging;
    }
  };
})();

/* ==========================================================================
   UTILIDADES COMUNES
   ========================================================================== */
function stopMediaStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch (_) {}
  });
}

function showElement(el) {
  if (el) el.classList.remove('hidden');
}

function hideElement(el) {
  if (el) el.classList.add('hidden');
}

function checkSecureContext() {
  if (window.isSecureContext) return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

/* ==========================================================================
   ID ÚNICO PERMANENTE POR CASA (localStorage + PARÁMETRO ?id= EN URL)
   ========================================================================== */
const OwnerIdHelper = (() => {
  function generateUniqueId() {
    let suffix = '';
    while (suffix.length < 6) {
      suffix += Math.random().toString(36).substring(2, 8);
    }
    return `timbre-${suffix.substring(0, 6)}`;
  }

  function getOrCreateOwnerId() {
    try {
      const saved = localStorage.getItem(OWNER_ID_STORAGE_KEY);
      if (saved && /^timbre-[a-zA-Z0-9_-]{4,32}$/.test(saved.trim())) {
        return saved.trim();
      }
      const created = generateUniqueId();
      localStorage.setItem(OWNER_ID_STORAGE_KEY, created);
      return created;
    } catch (_) {
      return generateUniqueId();
    }
  }

  function readTargetIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const id = String(params.get('id') || '').trim();
    return /^[a-zA-Z0-9_-]{4,40}$/.test(id) ? id : '';
  }

  return {
    getOrCreateOwnerId,
    readTargetIdFromUrl
  };
})();

/* ==========================================================================
   NOTIFICACIONES URGENTES EN SEGUNDO PLANO (ntfy.sh)
   ========================================================================== */
async function sendNtfyDoorbellAlert(topicId, addressLine, isTest) {
  if (!topicId) return false;
  const panelUrl = new URL('./panel.html?autostart=1', window.location.href).href;
  const endpoint = `https://ntfy.sh/${encodeURIComponent(topicId)}`;

  const title = isTest ? 'Prueba de Portero Visor' : '¡Timbre en tu puerta!';
  const body = isTest
    ? '¡Configuración lista! Recibirás avisos urgentes aquí aunque la app esté cerrada o el celular bloqueado.'
    : addressLine
      ? `Alguien está tocando el timbre en ${addressLine}. Tocá para abrir la cámara en vivo.`
      : 'Alguien está tocando el timbre en tu puerta. Tocá para abrir la cámara en vivo.';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Title': title,
        'Priority': isTest ? 'high' : 'urgent',
        'Tags': isTest ? 'white_check_mark,bell' : 'bell,rotating_light',
        'Click': panelUrl
      },
      body
    });
    return res.ok;
  } catch (err) {
    console.warn('No se pudo enviar aviso a ntfy.sh:', err);
    return false;
  }
}

/* ==========================================================================
   DIRECCIÓN COMPLETA (localStorage + PARÁMETROS URL + FORMATEO SIN VACÍOS)
   ========================================================================== */
const AddressHelper = (() => {
  const STORAGE_KEY = 'portero_qr_address_v1';

  function normalize(raw) {
    const src = raw || {};
    return {
      calle: String(src.calle || '').trim(),
      num: String(src.num || '').trim(),
      piso: String(src.piso || '').trim(),
      depto: String(src.depto || '').trim(),
      loc: String(src.loc || '').trim()
    };
  }

  function loadFromStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return normalize({});
      return normalize(JSON.parse(saved));
    } catch (_) {
      return normalize({});
    }
  }

  function saveToStorage(raw) {
    const addr = normalize(raw);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(addr));
    } catch (_) {}
    return addr;
  }

  function readFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return normalize({
      calle: params.get('calle'),
      num: params.get('num'),
      piso: params.get('piso'),
      depto: params.get('depto'),
      loc: params.get('loc')
    });
  }

  function formatParts(raw) {
    const a = normalize(raw);

    let streetLine = '';
    if (a.calle && a.num) {
      streetLine = `${a.calle} N° ${a.num}`;
    } else if (a.calle) {
      streetLine = a.calle;
    } else if (a.num) {
      streetLine = `N° ${a.num}`;
    }

    const unitParts = [];
    if (a.piso) unitParts.push(`Piso ${a.piso}`);
    if (a.depto) unitParts.push(`Depto ${a.depto}`);
    const unitLine = unitParts.join(', ');

    const localityLine = a.loc;
    const fullLine = [streetLine, unitLine, localityLine].filter(Boolean).join(' - ');

    return {
      streetLine,
      unitLine,
      localityLine,
      fullLine,
      hasAny: Boolean(fullLine)
    };
  }

  function buildDoorUrl(raw, ownerId) {
    const a = normalize(raw);
    const url = new URL('./index.html', window.location.href);
    url.search = '';
    if (ownerId) url.searchParams.set('id', ownerId);
    if (a.calle) url.searchParams.set('calle', a.calle);
    if (a.num) url.searchParams.set('num', a.num);
    if (a.piso) url.searchParams.set('piso', a.piso);
    if (a.depto) url.searchParams.set('depto', a.depto);
    if (a.loc) url.searchParams.set('loc', a.loc);
    return url.href;
  }

  return {
    normalize,
    loadFromStorage,
    saveToStorage,
    readFromUrl,
    formatParts,
    buildDoorUrl
  };
})();

/* ==========================================================================
   RENDERIZADO DE CÓDIGO QR Y CARTEL DESCARGABLE EN ALTA RESOLUCIÓN
   ========================================================================== */
function drawQrMatrix(ctx, text, x, y, size) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);

  if (typeof window.qrcode !== 'function') {
    ctx.fillStyle = '#334155';
    ctx.font = `600 ${Math.round(size * 0.065)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Conectate a internet para generar el QR', x + size / 2, y + size / 2);
    return false;
  }

  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();

  const count = qr.getModuleCount();
  const quietZone = 4;
  const totalModules = count + quietZone * 2;
  const cellSize = Math.floor(size / totalModules);
  const qrPixelSize = cellSize * totalModules;
  const offsetX = x + Math.floor((size - qrPixelSize) / 2);
  const offsetY = y + Math.floor((size - qrPixelSize) / 2);

  ctx.fillStyle = '#0f172a';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        ctx.fillRect(
          offsetX + (col + quietZone) * cellSize,
          offsetY + (row + quietZone) * cellSize,
          cellSize,
          cellSize
        );
      }
    }
  }
  return true;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFittedText(ctx, text, centerX, y, maxWidth, initialFontSize, minFontSize, weight) {
  let fontSize = initialFontSize;
  while (fontSize > minFontSize) {
    ctx.font = `${weight} ${fontSize}px system-ui, -apple-system, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    fontSize -= 2;
  }
  ctx.font = `${weight} ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(text, centerX, y);
  return fontSize;
}

function downloadPosterPng(addr, doorUrl) {
  const parts = AddressHelper.formatParts(addr);
  const W = 1200;
  const H = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fondo blanco base
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Marco exterior del cartel
  const pad = 36;
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 40);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1e3a8a';
  ctx.stroke();

  // Clip interior del marco
  ctx.save();
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 40);
  ctx.clip();

  // Banda superior azul
  const bandHeight = 136;
  const grad = ctx.createLinearGradient(pad, pad, W - pad, pad + bandHeight);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = grad;
  ctx.fillRect(pad, pad, W - pad * 2, bandHeight);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillText('PORTERO INTELIGENTE', W / 2, pad + bandHeight / 2 + 2);

  // Bloque de dirección arriba del QR
  let cursorY = pad + bandHeight + 82;
  const maxTextWidth = W - 160;

  const mainTitle = parts.streetLine || 'Timbre de la puerta';
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const mainSize = drawFittedText(ctx, mainTitle, W / 2, cursorY, maxTextWidth, 74, 40, '900');
  cursorY += Math.round(mainSize * 0.72) + 28;

  if (parts.unitLine) {
    ctx.font = '800 46px system-ui, -apple-system, sans-serif';
    const textW = Math.min(ctx.measureText(parts.unitLine).width, maxTextWidth - 60);
    const pillW = textW + 72;
    const pillH = 74;
    drawRoundedRect(ctx, W / 2 - pillW / 2, cursorY - pillH / 2, pillW, pillH, 37);
    ctx.fillStyle = '#dbeafe';
    ctx.fill();

    ctx.fillStyle = '#1e3a8a';
    drawFittedText(ctx, parts.unitLine, W / 2, cursorY + 2, maxTextWidth - 40, 46, 30, '800');
    cursorY += 70;
  }

  if (parts.localityLine) {
    ctx.fillStyle = '#334155';
    drawFittedText(ctx, parts.localityLine, W / 2, cursorY, maxTextWidth, 44, 28, '700');
    cursorY += 56;
  }

  // Marco y código QR centrado
  const footerHeight = 360;
  const availableForQr = H - pad - footerHeight - cursorY;
  const qrBoxSize = Math.min(680, Math.max(460, availableForQr - 50));
  const qrFramePad = 24;
  const frameTotal = qrBoxSize + qrFramePad * 2;
  const frameX = Math.round((W - frameTotal) / 2);
  const frameY = Math.round(cursorY + (availableForQr - frameTotal) / 2);

  drawRoundedRect(ctx, frameX, frameY, frameTotal, frameTotal, 32);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  drawQrMatrix(ctx, doorUrl, frameX + qrFramePad, frameY + qrFramePad, qrBoxSize);

  // Bloque inferior de instrucciones para el visitante
  const footerTop = H - pad - footerHeight;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(pad, footerTop, W - pad * 2, footerHeight);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pad, footerTop);
  ctx.lineTo(W - pad, footerTop);
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 36px system-ui, -apple-system, sans-serif';
  ctx.fillText('ESCANEÁ EL CÓDIGO QR PARA TOCAR TIMBRE', W / 2, footerTop + 68);

  const steps = [
    '1. Apuntá la cámara de tu celular al código QR.',
    '2. Abrí el enlace y tocá «TOCAR TIMBRE».',
    '3. Aceptá cámara y micrófono para avisar que llegaste.'
  ];
  ctx.fillStyle = '#334155';
  ctx.textAlign = 'left';
  ctx.font = '600 32px system-ui, -apple-system, sans-serif';
  const stepX = pad + 88;
  steps.forEach((line, idx) => {
    ctx.fillText(line, stepX, footerTop + 148 + idx * 62);
  });

  ctx.restore();

  // Nombre del archivo descargado
  const slug = parts.streetLine
    ? parts.streetLine
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    : 'puerta';

  const link = document.createElement('a');
  link.download = `cartel-timbre-${slug || 'puerta'}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/* ==========================================================================
   VISTA 1: VISITANTE EN LA PUERTA (index.html)
   ========================================================================== */
function initVisitorPage() {
  const btnRing = document.getElementById('btn-ring-bell');
  const btnCancel = document.getElementById('btn-visitor-cancel');
  const idleView = document.getElementById('visitor-idle-view');
  const callingView = document.getElementById('visitor-calling-view');
  const localVideo = document.getElementById('visitor-local-video');
  const remoteAudio = document.getElementById('visitor-remote-audio');
  const statusDot = document.getElementById('visitor-status-dot');
  const statusBadge = document.getElementById('visitor-status-badge');
  const subtitle = document.getElementById('visitor-subtitle');
  const callingTitle = document.getElementById('visitor-calling-title');
  const callingSub = document.getElementById('visitor-calling-sub');
  const ownerSpeakingBanner = document.getElementById('owner-speaking-banner');
  const replyCard = document.getElementById('visitor-reply-card');
  const replyText = document.getElementById('visitor-reply-text');
  const errorBox = document.getElementById('visitor-error');
  const privacyFooter = document.getElementById('visitor-privacy-footer');
  const addressBanner = document.getElementById('visitor-address-banner');
  const addressText = document.getElementById('visitor-address-text');

  // Leer el ID único de la casa desde el enlace del código QR (?id=...)
  const targetOwnerId = OwnerIdHelper.readTargetIdFromUrl();

  // Mostrar confirmación de dirección exacta si vino en los parámetros del QR
  const urlAddress = AddressHelper.readFromUrl();
  const formattedAddress = AddressHelper.formatParts(urlAddress);
  if (formattedAddress.hasAny) {
    addressText.textContent = formattedAddress.fullLine;
    showElement(addressBanner);
    document.title = `Portero Visor — ${formattedAddress.fullLine}`;
  }

  let peer = null;
  let localStream = null;
  let mediaCall = null;
  let dataConn = null;
  let ownerAudioCall = null;
  let isCalling = false;
  let isConnectedToOwner = false;
  let retryTimer = null;
  let retryCount = 0;
  const MAX_CONNECT_RETRIES = 20; // ~60 segundos esperando que el dueño abra ntfy

  function showError(message) {
    errorBox.textContent = message;
    showElement(errorBox);
  }

  function clearError() {
    errorBox.textContent = '';
    hideElement(errorBox);
  }

  function setStatus(state, text) {
    statusDot.className = 'status-dot';
    if (state) statusDot.classList.add(state);
    statusBadge.textContent = text;
  }

  if (!targetOwnerId) {
    btnRing.disabled = true;
    setStatus('error', 'QR no detectado');
    showError('Este enlace no contiene un código de puerta válido (?id=...). Escaneá el código QR pegado en la puerta.');
  }

  function attachOwnerAudio(stream) {
    if (!stream) return;
    remoteAudio.srcObject = stream;
    remoteAudio.muted = false;
    remoteAudio.volume = 1;
    remoteAudio.play().catch((err) => {
      console.warn('No se pudo reproducir el audio del dueño automáticamente:', err);
    });
  }

  function showQuickReply(message) {
    replyText.textContent = message;
    // Reinicia la animación de entrada si ya había un mensaje visible
    hideElement(replyCard);
    void replyCard.offsetWidth;
    showElement(replyCard);
    callingTitle.textContent = 'El dueño te respondió';
    callingSub.textContent = 'Mantené esta pantalla abierta por si necesita hablarte.';
    SoundEngine.playNotificationPing();
    SoundEngine.vibratePattern([120, 80, 120]);
  }

  function resetToIdle(noticeMessage) {
    isCalling = false;
    isConnectedToOwner = false;
    retryCount = 0;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }

    if (mediaCall) {
      try { mediaCall.close(); } catch (_) {}
      mediaCall = null;
    }
    if (ownerAudioCall) {
      try { ownerAudioCall.close(); } catch (_) {}
      ownerAudioCall = null;
    }
    if (dataConn) {
      try { dataConn.close(); } catch (_) {}
      dataConn = null;
    }
    if (peer) {
      try { peer.destroy(); } catch (_) {}
      peer = null;
    }

    stopMediaStream(localStream);
    localStream = null;
    localVideo.srcObject = null;
    remoteAudio.srcObject = null;

    hideElement(callingView);
    hideElement(btnCancel);
    hideElement(ownerSpeakingBanner);
    hideElement(replyCard);
    showElement(idleView);
    showElement(privacyFooter);
    btnRing.disabled = false;

    setStatus('', 'Puerta principal');
    subtitle.textContent = 'Tocá el botón para avisar que estás en la puerta.';

    if (noticeMessage) {
      showError(noticeMessage);
    }
  }

  async function requestVisitorMedia() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Tu navegador no permite acceso a la cámara. Asegurate de abrir la página en HTTPS.');
    }

    try {
      return await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'user' },
          width: { ideal: 720 },
          height: { ideal: 1280 }
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
    } catch (firstErr) {
      if (firstErr.name === 'OverconstrainedError' || firstErr.name === 'NotFoundError') {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      }
      throw firstErr;
    }
  }

  async function startRinging() {
    if (isCalling) return;
    clearError();

    if (!targetOwnerId) {
      showError('Este enlace no tiene un código de puerta válido. Escaneá el código QR ubicado en la puerta.');
      return;
    }

    if (!checkSecureContext()) {
      showError('Esta aplicación necesita HTTPS para activar la cámara y el micrófono en el celular.');
      return;
    }

    if (typeof Peer === 'undefined') {
      showError('No se pudo cargar la librería de conexión (PeerJS). Verificá tu conexión a internet.');
      return;
    }

    isCalling = true;
    btnRing.disabled = true;
    SoundEngine.unlock();
    setStatus('ringing', 'Solicitando permisos...');

    try {
      localStream = await requestVisitorMedia();
    } catch (err) {
      console.error('Error al acceder a cámara/micrófono:', err);
      let msg = 'Necesitamos permiso de cámara frontal y micrófono para tocar el timbre.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Permiso denegado. Habilitá la cámara y el micrófono en tu navegador y volvé a tocar el timbre.';
      } else if (err.message) {
        msg = err.message;
      }
      resetToIdle(msg);
      return;
    }

    // Mostrar vista de llamada con preview chico del visitante
    localVideo.srcObject = localStream;
    localVideo.muted = true;
    localVideo.play().catch(() => {});

    hideElement(idleView);
    hideElement(privacyFooter);
    hideElement(ownerSpeakingBanner);
    hideElement(replyCard);
    showElement(callingView);
    showElement(btnCancel);

    callingTitle.textContent = 'Llamando al dueño, por favor aguarde...';
    callingSub.textContent = 'Enviando aviso urgente al celular del dueño...';
    subtitle.textContent = 'Conectado con el portero de la puerta.';
    setStatus('ringing', 'Llamando al dueño...');

    // 1) Enviar notificación urgente en segundo plano a ntfy.sh (para celular bloqueado o app cerrada)
    sendNtfyDoorbellAlert(targetOwnerId, formattedAddress.fullLine, false);

    // 2) Conectar por PeerJS exclusivamente con el ID único del dueño leído de la URL
    peer = new Peer(undefined, PEER_CONFIG);

    function attemptPeerConnection() {
      if (!isCalling || !peer || peer.destroyed) return;

      if (dataConn) {
        try { dataConn.close(); } catch (_) {}
        dataConn = null;
      }
      if (mediaCall) {
        try { mediaCall.close(); } catch (_) {}
        mediaCall = null;
      }

      // Canal de datos para respuestas rápidas y avisos de walkie-talkie
      const currentDataConn = peer.connect(targetOwnerId, { reliable: true });
      dataConn = currentDataConn;

      currentDataConn.on('open', () => {
        if (dataConn !== currentDataConn) return;
        isConnectedToOwner = true;
        retryCount = 0;
        if (retryTimer) {
          clearTimeout(retryTimer);
          retryTimer = null;
        }
        callingSub.textContent = 'Transmitiendo video y audio hacia la casa.';
        currentDataConn.send({ type: 'ring', timestamp: Date.now() });
      });

      currentDataConn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object') return;

        switch (msg.type) {
          case 'owner-answered':
            setStatus('online', 'En comunicación');
            callingTitle.textContent = 'El dueño está viendo la puerta';
            callingSub.textContent = 'Aguardá un instante, puede hablarte o enviarte un mensaje.';
            break;

          case 'owner-speaking':
            if (msg.speaking) {
              setStatus('online', 'Escuchando al dueño');
              showElement(ownerSpeakingBanner);
            } else {
              hideElement(ownerSpeakingBanner);
            }
            break;

          case 'quick-reply':
            setStatus('online', 'Mensaje recibido');
            if (msg.text) showQuickReply(msg.text);
            break;

          case 'hangup':
            resetToIdle('El dueño finalizó la llamada.');
            break;
        }
      });

      currentDataConn.on('close', () => {
        if (isCalling && isConnectedToOwner && dataConn === currentDataConn) {
          resetToIdle('La comunicación finalizó.');
        }
      });

      // Llamada multimedia enviando cámara frontal + micrófono del visitante
      const currentMediaCall = peer.call(targetOwnerId, localStream);
      mediaCall = currentMediaCall;

      currentMediaCall.on('stream', (ownerStream) => {
        // Solo audio del dueño (el dueño nunca envía video)
        attachOwnerAudio(ownerStream);
      });

      currentMediaCall.on('close', () => {
        if (isCalling && isConnectedToOwner && mediaCall === currentMediaCall) {
          resetToIdle('La llamada ha finalizado.');
        }
      });

      currentMediaCall.on('error', (err) => {
        console.error('Error en MediaCall:', err);
        if (isCalling && isConnectedToOwner && mediaCall === currentMediaCall) {
          resetToIdle('Se perdió la conexión de video. Tocá el timbre nuevamente.');
        }
      });
    }

    peer.on('open', () => {
      attemptPeerConnection();
    });

    // Respaldo: si el dueño abre una llamada solo-audio al apretar walkie-talkie
    peer.on('call', (incomingCall) => {
      ownerAudioCall = incomingCall;
      incomingCall.answer();
      incomingCall.on('stream', (ownerStream) => {
        attachOwnerAudio(ownerStream);
      });
    });

    peer.on('error', (err) => {
      console.error('Error de PeerJS (visitante):', err);
      if (err.type === 'peer-unavailable') {
        // Si el dueño tenía el celular bloqueado, le damos tiempo a tocar la notificación de ntfy
        if (!isCalling || isConnectedToOwner) return;
        if (retryTimer) return;

        if (retryCount < MAX_CONNECT_RETRIES) {
          retryCount += 1;
          callingTitle.textContent = 'Llamando al dueño, por favor aguarde...';
          callingSub.textContent = 'Aviso urgente enviado al celular del dueño. Esperando que atienda...';
          retryTimer = window.setTimeout(() => {
            retryTimer = null;
            attemptPeerConnection();
          }, 3000);
        } else {
          resetToIdle('El dueño no respondió en este momento. Podés volver a tocar el timbre.');
        }
      } else if (err.type === 'network' || err.type === 'server-error') {
        resetToIdle('Error de red al conectar con el timbre. Revisá tu señal e intentá de nuevo.');
      } else {
        resetToIdle('No se pudo conectar con el portero. Tocá el botón para reintentar.');
      }
    });
  }

  btnRing.addEventListener('click', startRinging);

  btnCancel.addEventListener('click', () => {
    if (dataConn && dataConn.open) {
      try {
        dataConn.send({ type: 'hangup' });
      } catch (_) {}
    }
    resetToIdle();
  });

  window.addEventListener('beforeunload', () => {
    if (dataConn && dataConn.open) {
      try { dataConn.send({ type: 'hangup' }); } catch (_) {}
    }
    stopMediaStream(localStream);
  });
}

/* ==========================================================================
   VISTA 2: PANEL DEL DUEÑO (panel.html)
   ========================================================================== */
function initOwnerPage() {
  const btnActivate = document.getElementById('btn-activate-system');
  const setupView = document.getElementById('owner-setup-view');
  const standbyView = document.getElementById('owner-standby-view');
  const standbyDetail = document.getElementById('owner-standby-detail');
  const peerIdDisplay = document.getElementById('owner-peer-id-display');
  const statusDot = document.getElementById('owner-status-dot');
  const statusText = document.getElementById('owner-status-text');
  const errorBox = document.getElementById('owner-error');

  const btnTestRing = document.getElementById('btn-test-ring');
  const btnCopyDoorLink = document.getElementById('btn-copy-door-link');
  const btnOpenQrSetup = document.getElementById('btn-open-qr-setup');
  const btnOpenQrStandby = document.getElementById('btn-open-qr-standby');
  const btnScanQrSetup = document.getElementById('btn-scan-qr-setup');
  const btnScanQrStandby = document.getElementById('btn-scan-qr-standby');
  const btnShareAppSetup = document.getElementById('btn-share-app-setup');
  const btnShareAppStandby = document.getElementById('btn-share-app-standby');
  const ntfyChannelCode = document.getElementById('ntfy-channel-code');
  const btnCopyChannel = document.getElementById('btn-copy-channel');
  const btnTestNtfy = document.getElementById('btn-test-ntfy');

  const qrModal = document.getElementById('qr-poster-modal');
  const btnCloseQrModal = document.getElementById('btn-close-qr-modal');
  const inputCalle = document.getElementById('addr-calle');
  const inputNum = document.getElementById('addr-num');
  const inputPiso = document.getElementById('addr-piso');
  const inputDepto = document.getElementById('addr-depto');
  const inputLoc = document.getElementById('addr-loc');
  const addressPreviewLine = document.getElementById('address-preview-line');
  const posterStreetLine = document.getElementById('poster-street-line');
  const posterUnitLine = document.getElementById('poster-unit-line');
  const posterLocalityLine = document.getElementById('poster-locality-line');
  const posterQrCanvas = document.getElementById('poster-qr-canvas');
  const btnDownloadPoster = document.getElementById('btn-download-poster');
  const btnPrintPoster = document.getElementById('btn-print-poster');
  const btnCopyQrUrl = document.getElementById('btn-copy-qr-url');

  const scannerModal = document.getElementById('qr-scanner-modal');
  const btnCloseScannerModal = document.getElementById('btn-close-scanner-modal');
  const btnCancelScanner = document.getElementById('btn-cancel-scanner');
  const scannerStatusText = document.getElementById('scanner-status-text');
  const scannerErrorBox = document.getElementById('scanner-error');

  const callScreen = document.getElementById('owner-call-screen');
  const remoteVideo = document.getElementById('owner-remote-video');
  const callLabel = document.getElementById('owner-call-label');
  const btnSilenceAlarm = document.getElementById('btn-silence-alarm');
  const btnHangup = document.getElementById('btn-owner-hangup');
  const btnPtt = document.getElementById('btn-ptt');
  const btnPttLabel = document.getElementById('btn-ptt-label');
  const sentToast = document.getElementById('owner-sent-toast');
  const quickReplyButtons = document.querySelectorAll('.btn-quick-reply');

  // ID único permanente guardado en localStorage para esta casa
  const ownerPeerId = OwnerIdHelper.getOrCreateOwnerId();
  peerIdDisplay.textContent = ownerPeerId;
  if (ntfyChannelCode) {
    ntfyChannelCode.textContent = ownerPeerId;
  }

  let peer = null;
  let ownerAudioStream = null; // SOLO micrófono (nunca cámara)
  let activeMediaCall = null;
  let activeDataConn = null;
  let activePttCall = null;
  let currentVisitorId = null;
  let isTalking = false;
  let pttPressed = false;
  let wakeLock = null;
  let toastTimeout = null;
  let reconnectTimer = null;
  let systemActivated = false;

  function showError(message) {
    errorBox.textContent = message;
    showElement(errorBox);
  }

  function clearError() {
    errorBox.textContent = '';
    hideElement(errorBox);
  }

  function setOwnerStatus(state, text) {
    statusDot.className = 'status-dot';
    if (state) statusDot.classList.add(state);
    statusText.textContent = text;
  }

  function showToast(text) {
    sentToast.textContent = text;
    showElement(sentToast);
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      hideElement(sentToast);
    }, 2400);
  }

  function sendToVisitor(payload) {
    if (activeDataConn && activeDataConn.open) {
      try {
        activeDataConn.send(payload);
        return true;
      } catch (err) {
        console.warn('No se pudo enviar mensaje al visitante:', err);
      }
    }
    return false;
  }

  function setOwnerMicEnabled(enabled) {
    if (!ownerAudioStream) return;
    ownerAudioStream.getAudioTracks().forEach((track) => {
      track.enabled = enabled;
    });
  }

  // Solicita SOLO micrófono (video: false siempre) y lo deja silenciado por defecto
  async function ensureOwnerMicrophone() {
    if (ownerAudioStream) {
      const liveTrack = ownerAudioStream.getAudioTracks().find((t) => t.readyState === 'live');
      if (liveTrack) return ownerAudioStream;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return null;
    }

    try {
      ownerAudioStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });
      setOwnerMicEnabled(false);
      return ownerAudioStream;
    } catch (err) {
      console.warn('Micrófono del dueño no concedido aún:', err);
      return null;
    }
  }

  async function requestWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => {
        wakeLock = null;
      });
    } catch (_) {
      // No crítico si el navegador no lo permite
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (systemActivated && document.visibilityState === 'visible') {
      requestWakeLock();
      if (peer && peer.disconnected && !peer.destroyed) {
        peer.reconnect();
      }
    }
  });

  function silenceAlarmAndNotify() {
    if (SoundEngine.ringing) {
      SoundEngine.stopRingingLoop();
    }
    hideElement(btnSilenceAlarm);
    callLabel.textContent = 'En vivo — Visitante en la puerta';
    if (remoteVideo.srcObject) {
      remoteVideo.muted = false;
      remoteVideo.play().catch(() => {});
    }
    sendToVisitor({ type: 'owner-answered' });
  }

  function openCallScreen(startAlarm) {
    showElement(callScreen);
    if (startAlarm) {
      showElement(btnSilenceAlarm);
      callLabel.textContent = '¡Timbre sonando!';
      SoundEngine.startRingingLoop();
    }
  }

  function endActiveCall(notifyVisitor) {
    if (notifyVisitor) {
      sendToVisitor({ type: 'hangup' });
    }

    stopTalking(true);
    SoundEngine.stopRingingLoop();
    hideElement(btnSilenceAlarm);
    hideElement(callScreen);
    hideElement(sentToast);

    if (activeMediaCall) {
      try { activeMediaCall.close(); } catch (_) {}
      activeMediaCall = null;
    }
    if (activePttCall) {
      try { activePttCall.close(); } catch (_) {}
      activePttCall = null;
    }
    if (activeDataConn) {
      try { activeDataConn.close(); } catch (_) {}
      activeDataConn = null;
    }

    currentVisitorId = null;
    remoteVideo.srcObject = null;
    setOwnerStatus('online', 'En línea — Esperando visitas');
  }

  async function startTalking(event) {
    if (event) event.preventDefault();
    if (isTalking || !currentVisitorId) return;

    pttPressed = true;
    silenceAlarmAndNotify();

    const hadStreamBefore = Boolean(ownerAudioStream);
    const stream = await ensureOwnerMicrophone();
    if (!pttPressed) return; // El usuario soltó mientras concedía permiso
    if (!stream) {
      pttPressed = false;
      showToast('Activá el permiso de micrófono para hablar');
      return;
    }

    // Si el micrófono se concedió recién ahora (después de contestar la llamada),
    // abrimos un canal de solo audio hacia el visitante para que escuche nuestra voz.
    if (!hadStreamBefore && peer && !peer.destroyed && !activePttCall) {
      try {
        activePttCall = peer.call(currentVisitorId, stream);
      } catch (err) {
        console.warn('No se pudo abrir canal de voz extra:', err);
      }
    }

    isTalking = true;
    setOwnerMicEnabled(true);
    // Reduce levemente el audio entrante mientras habla para evitar acople
    remoteVideo.volume = 0.25;

    btnPtt.classList.add('is-talking');
    btnPttLabel.textContent = 'Hablando... (soltá para terminar)';
    SoundEngine.vibratePattern(35);
    sendToVisitor({ type: 'owner-speaking', speaking: true });
  }

  function stopTalking(silent) {
    pttPressed = false;
    if (!isTalking) return;
    isTalking = false;
    setOwnerMicEnabled(false);
    remoteVideo.volume = 1;

    btnPtt.classList.remove('is-talking');
    btnPttLabel.textContent = 'Mantener presionado para hablar';
    if (!silent) {
      sendToVisitor({ type: 'owner-speaking', speaking: false });
    }
  }

  function connectOwnerPeer() {
    clearError();
    setOwnerStatus('ringing', 'Conectando al servidor...');

    if (peer) {
      try { peer.destroy(); } catch (_) {}
      peer = null;
    }

    peer = new Peer(ownerPeerId, PEER_CONFIG);

    peer.on('open', (id) => {
      peerIdDisplay.textContent = id;
      setOwnerStatus('online', 'En línea — Esperando visitas');
      standbyDetail.textContent = 'Listo. Cuando alguien escanee el QR y toque el timbre, sonará aquí.';
      clearError();
    });

    // Conexión de datos entrante del visitante
    peer.on('connection', (conn) => {
      if (activeDataConn && activeDataConn.peer !== conn.peer) {
        try { activeDataConn.close(); } catch (_) {}
      }
      activeDataConn = conn;
      currentVisitorId = conn.peer;

      conn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'ring') {
          setOwnerStatus('ringing', '¡Alguien toca el timbre!');
          openCallScreen(true);
        } else if (msg.type === 'hangup') {
          endActiveCall(false);
        }
      });

      conn.on('close', () => {
        if (activeDataConn === conn) {
          activeDataConn = null;
          if (!activeMediaCall) {
            endActiveCall(false);
          }
        }
      });
    });

    // Llamada de video/audio entrante del visitante
    peer.on('call', (call) => {
      if (activeMediaCall && activeMediaCall.peer !== call.peer) {
        try { activeMediaCall.close(); } catch (_) {}
      }

      activeMediaCall = call;
      currentVisitorId = call.peer;
      setOwnerStatus('ringing', '¡Visitante en la puerta!');
      openCallScreen(true);

      // Respondemos SIN cámara jamás. Si tenemos micrófono pre-autorizado (en silencio),
      // lo adjuntamos para que el Walkie-Talkie funcione con latencia cero.
      if (ownerAudioStream) {
        setOwnerMicEnabled(false);
        call.answer(ownerAudioStream);
      } else {
        call.answer();
      }

      call.on('stream', (visitorStream) => {
        remoteVideo.srcObject = visitorStream;
        remoteVideo.muted = false;
        remoteVideo.volume = 1;
        remoteVideo.play().catch((err) => {
          console.warn('Reproducción con audio bloqueada inicialmente, intentando mostrar video:', err);
          // Garantiza mostrar el video aunque el navegador exija otro toque para el audio
          remoteVideo.muted = true;
          remoteVideo.play().catch(() => {});
          showToast('Tocá la pantalla o "Silenciar timbre" para activar el audio del visitante');
        });
      });

      call.on('close', () => {
        if (activeMediaCall === call) {
          endActiveCall(false);
        }
      });

      call.on('error', (err) => {
        console.error('Error en llamada entrante:', err);
        if (activeMediaCall === call) {
          endActiveCall(false);
        }
      });
    });

    peer.on('disconnected', () => {
      setOwnerStatus('ringing', 'Reconectando...');
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = window.setTimeout(() => {
        if (peer && !peer.destroyed && peer.disconnected) {
          peer.reconnect();
        }
      }, 2500);
    });

    peer.on('error', (err) => {
      console.error('Error de PeerJS (dueño):', err);
      if (err.type === 'unavailable-id') {
        setOwnerStatus('error', 'ID ocupado temporalmente');
        showError('El ID del portero está ocupado (quizás tenés otra pestaña abierta). Reintentando en 4 segundos...');
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = window.setTimeout(connectOwnerPeer, 4000);
      } else {
        setOwnerStatus('error', 'Error de conexión');
        showError('Error de conexión con el servidor. Verificá internet; reintentando...');
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = window.setTimeout(connectOwnerPeer, 5000);
      }
    });
  }

  // Activación del sistema (manual con botón o automática al venir desde ntfy ?autostart=1)
  async function activateOwnerSystem(fromUserGesture) {
    clearError();

    if (typeof Peer === 'undefined') {
      showError('No se pudo cargar PeerJS desde internet. Verificá tu conexión.');
      return;
    }

    systemActivated = true;
    remoteVideo.muted = false;

    if (fromUserGesture) {
      SoundEngine.unlock();
      SoundEngine.playNotificationPing();
      if (checkSecureContext()) {
        await ensureOwnerMicrophone();
      }
      requestWakeLock();
    }

    hideElement(setupView);
    showElement(standbyView);
    connectOwnerPeer();
  }

  // Botón inicial: Activar Sistema y Sonido
  btnActivate.addEventListener('click', () => activateOwnerSystem(true));

  // Si el dueño tocó la notificación urgente de ntfy.sh, conectamos la cámara automáticamente
  const ownerUrlParams = new URLSearchParams(window.location.search);
  if (ownerUrlParams.get('autostart') === '1') {
    activateOwnerSystem(false);
  }

  // Copiar Código de Canal ntfy (ID de la casa)
  if (btnCopyChannel) {
    btnCopyChannel.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(ownerPeerId);
        const original = btnCopyChannel.textContent;
        btnCopyChannel.textContent = '¡Copiado!';
        window.setTimeout(() => {
          btnCopyChannel.textContent = original;
        }, 2000);
      } catch (_) {
        window.prompt('Copiá tu Código de Canal para pegarlo en la app ntfy:', ownerPeerId);
      }
    });
  }

  // Enviar notificación de prueba a ntfy.sh
  if (btnTestNtfy) {
    btnTestNtfy.addEventListener('click', async () => {
      const original = btnTestNtfy.textContent;
      btnTestNtfy.disabled = true;
      btnTestNtfy.textContent = 'Enviando aviso de prueba...';
      const ok = await sendNtfyDoorbellAlert(ownerPeerId, '', true);
      btnTestNtfy.textContent = ok
        ? '¡Notificación enviada! Revisá tu app ntfy'
        : 'No se pudo enviar (verificá internet)';
      window.setTimeout(() => {
        btnTestNtfy.textContent = original;
        btnTestNtfy.disabled = false;
      }, 3000);
    });
  }

  // Botón: Probar sonido del timbre y vibración
  btnTestRing.addEventListener('click', () => {
    SoundEngine.unlock();
    SoundEngine.playDoorbellChime();
    SoundEngine.vibratePattern([300, 120, 300]);
  });

  // Copiar enlace de index.html con ID único y parámetros de dirección
  async function copyDoorUrlWithFeedback(buttonEl) {
    const doorUrl = AddressHelper.buildDoorUrl(AddressHelper.loadFromStorage(), ownerPeerId);
    try {
      await navigator.clipboard.writeText(doorUrl);
      const original = buttonEl.textContent;
      buttonEl.textContent = '¡Link copiado!';
      window.setTimeout(() => {
        buttonEl.textContent = original;
      }, 2000);
    } catch (_) {
      window.prompt('Copiá este enlace para generar el código QR de tu puerta:', doorUrl);
    }
  }

  btnCopyDoorLink.addEventListener('click', () => copyDoorUrlWithFeedback(btnCopyDoorLink));

  // Generador de cartel QR y dirección editable (localStorage + parámetros URL)
  function getFormAddress() {
    return AddressHelper.normalize({
      calle: inputCalle.value,
      num: inputNum.value,
      piso: inputPiso.value,
      depto: inputDepto.value,
      loc: inputLoc.value
    });
  }

  function updateQrPoster() {
    const addr = AddressHelper.saveToStorage(getFormAddress());
    const parts = AddressHelper.formatParts(addr);
    const doorUrl = AddressHelper.buildDoorUrl(addr, ownerPeerId);

    addressPreviewLine.textContent = parts.hasAny
      ? `Vista en pantalla del visitante: ${parts.fullLine}`
      : 'Completá los campos para mostrar tu dirección exacta en el cartel y al visitante.';

    posterStreetLine.textContent = parts.streetLine || 'Timbre de la puerta';

    if (parts.unitLine) {
      posterUnitLine.textContent = parts.unitLine;
      showElement(posterUnitLine);
    } else {
      posterUnitLine.textContent = '';
      hideElement(posterUnitLine);
    }

    if (parts.localityLine) {
      posterLocalityLine.textContent = parts.localityLine;
      showElement(posterLocalityLine);
    } else {
      posterLocalityLine.textContent = '';
      hideElement(posterLocalityLine);
    }

    const ctx = posterQrCanvas.getContext('2d');
    drawQrMatrix(ctx, doorUrl, 0, 0, posterQrCanvas.width);
  }

  function loadAddressIntoForm() {
    const saved = AddressHelper.loadFromStorage();
    inputCalle.value = saved.calle;
    inputNum.value = saved.num;
    inputPiso.value = saved.piso;
    inputDepto.value = saved.depto;
    inputLoc.value = saved.loc;
    updateQrPoster();
  }

  function openQrModal() {
    loadAddressIntoForm();
    showElement(qrModal);
  }

  function closeQrModal() {
    hideElement(qrModal);
  }

  [inputCalle, inputNum, inputPiso, inputDepto, inputLoc].forEach((inputEl) => {
    inputEl.addEventListener('input', updateQrPoster);
  });

  btnOpenQrSetup.addEventListener('click', openQrModal);
  btnOpenQrStandby.addEventListener('click', openQrModal);
  btnCloseQrModal.addEventListener('click', closeQrModal);

  btnDownloadPoster.addEventListener('click', () => {
    const addr = AddressHelper.saveToStorage(getFormAddress());
    const doorUrl = AddressHelper.buildDoorUrl(addr, ownerPeerId);
    downloadPosterPng(addr, doorUrl);
  });

  btnPrintPoster.addEventListener('click', () => {
    updateQrPoster();
    window.print();
  });

  btnCopyQrUrl.addEventListener('click', () => copyDoorUrlWithFeedback(btnCopyQrUrl));

  // ========================================================================
  // ESCÁNER QR INTEGRADO PARA TOCAR TIMBRE EN OTRA PUERTA (html5-qrcode)
  // ========================================================================
  let html5QrScanner = null;
  let scannerRunning = false;
  let scannerHandlingResult = false;

  function showScannerError(message) {
    scannerErrorBox.textContent = message;
    showElement(scannerErrorBox);
  }

  function clearScannerError() {
    scannerErrorBox.textContent = '';
    hideElement(scannerErrorBox);
  }

  async function stopQrScanner() {
    if (html5QrScanner && scannerRunning) {
      try {
        await html5QrScanner.stop();
      } catch (_) {}
      scannerRunning = false;
    }
    if (html5QrScanner) {
      try {
        html5QrScanner.clear();
      } catch (_) {}
    }
  }

  async function closeScannerModal() {
    await stopQrScanner();
    scannerHandlingResult = false;
    hideElement(scannerModal);
  }

  async function openScannerModal() {
    clearScannerError();
    scannerHandlingResult = false;
    scannerStatusText.textContent = 'Iniciando cámara trasera...';
    showElement(scannerModal);

    if (!checkSecureContext()) {
      showScannerError('Se requiere HTTPS para abrir la cámara del escáner.');
      scannerStatusText.textContent = 'No se pudo iniciar la cámara.';
      return;
    }

    if (typeof window.Html5Qrcode === 'undefined') {
      showScannerError('No se pudo cargar el lector QR (html5-qrcode). Verificá tu conexión a internet.');
      scannerStatusText.textContent = 'Lector QR no disponible.';
      return;
    }

    await stopQrScanner();
    html5QrScanner = new window.Html5Qrcode('qr-reader');

    const config = {
      fps: 10,
      qrbox: { width: 220, height: 220 },
      aspectRatio: 1.0
    };

    const onScanSuccess = async (decodedText) => {
      if (scannerHandlingResult) return;

      let parsedUrl = null;
      try {
        parsedUrl = new URL(decodedText.trim());
      } catch (_) {}

      if (!parsedUrl || (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:')) {
        scannerHandlingResult = true;
        showScannerError('El código QR escaneado no es un enlace de portero válido.');
        window.setTimeout(() => {
          scannerHandlingResult = false;
        }, 1800);
        return;
      }

      scannerHandlingResult = true;
      clearScannerError();
      scannerStatusText.textContent = '¡Código QR detectado! Abriendo timbre...';
      SoundEngine.vibratePattern([80, 50, 80]);
      SoundEngine.playNotificationPing();

      await stopQrScanner();
      window.location.href = parsedUrl.href;
    };

    try {
      await html5QrScanner.start({ facingMode: 'environment' }, config, onScanSuccess, () => {});
      scannerRunning = true;
      scannerStatusText.textContent = 'Apuntá la cámara al código QR de la puerta.';
    } catch (envErr) {
      // Fallback por si el dispositivo solo tiene cámara frontal (ej. notebook)
      try {
        const cameras = await window.Html5Qrcode.getCameras();
        if (cameras && cameras.length > 0) {
          await html5QrScanner.start(cameras[0].id, config, onScanSuccess, () => {});
          scannerRunning = true;
          scannerStatusText.textContent = 'Apuntá la cámara al código QR de la puerta.';
          return;
        }
        throw envErr;
      } catch (err) {
        console.error('Error al iniciar escáner QR:', err);
        scannerStatusText.textContent = 'No se pudo acceder a la cámara.';
        showScannerError('Permití el acceso a la cámara para poder escanear códigos QR.');
      }
    }
  }

  btnScanQrSetup.addEventListener('click', openScannerModal);
  btnScanQrStandby.addEventListener('click', openScannerModal);
  btnCloseScannerModal.addEventListener('click', closeScannerModal);
  btnCancelScanner.addEventListener('click', closeScannerModal);

  // ========================================================================
  // BOTÓN "COMPARTIR APP" POR WHATSAPP
  // ========================================================================
  function shareAppOnWhatsApp() {
    const panelUrl = new URL('./panel.html', window.location.href).href;
    const message =
      `¡Probá este Portero Visor Inteligente con código QR para tu casa! ` +
      `Es gratis, funciona desde tu celular y te genera tu propio cartel QR privado. ` +
      `Abrilo e instalalo acá: ${panelUrl}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    const popup = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    if (!popup) {
      window.location.href = whatsappUrl;
    }
  }

  btnShareAppSetup.addEventListener('click', shareAppOnWhatsApp);
  btnShareAppStandby.addEventListener('click', shareAppOnWhatsApp);

  // Permitir tocar el video para desmutear si el navegador bloqueó el audio inicial
  remoteVideo.addEventListener('click', () => {
    if (remoteVideo.muted) {
      remoteVideo.muted = false;
      remoteVideo.play().catch(() => {});
      showToast('Audio del visitante activado');
    }
  });

  // Botón: Silenciar timbre en llamada
  btnSilenceAlarm.addEventListener('click', silenceAlarmAndNotify);

  // Botón: Cortar llamada
  btnHangup.addEventListener('click', () => endActiveCall(true));

  // Botones de respuesta rápida
  quickReplyButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.getAttribute('data-reply');
      if (!text) return;

      silenceAlarmAndNotify();
      const ok = sendToVisitor({ type: 'quick-reply', text });
      if (ok) {
        showToast(`Enviado: "${text}"`);
        SoundEngine.vibratePattern(30);
      } else {
        showToast('Esperando conexión de datos del visitante...');
      }
    });
  });

  // Eventos del botón Walkie-Talkie (mantener presionado para hablar)
  btnPtt.addEventListener('pointerdown', startTalking);
  btnPtt.addEventListener('pointerup', () => stopTalking(false));
  btnPtt.addEventListener('pointerleave', () => stopTalking(false));
  btnPtt.addEventListener('pointercancel', () => stopTalking(false));
  btnPtt.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => stopTalking(false));

  window.addEventListener('beforeunload', () => {
    endActiveCall(true);
    stopMediaStream(ownerAudioStream);
  });
}

/* ==========================================================================
   INICIALIZACIÓN AUTOMÁTICA SEGÚN PÁGINA
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  if (page === 'visitor') {
    initVisitorPage();
  } else if (page === 'owner') {
    initOwnerPage();
  }
});
