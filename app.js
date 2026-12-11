/* ==========================================================================
   Portero Visor Inteligente por QR — Lógica WebRTC (PeerJS), PWA, ntfy,
   Planes Premium, Historial IndexedDB y Multi-Idioma Automático (ES/EN/PT)
   ========================================================================== */

const OWNER_ID_STORAGE_KEY = 'portero_qr_owner_id_v1';
const PLAN_STORAGE_KEY = 'portero_qr_plan_v1';
const LANG_STORAGE_KEY = 'portero_qr_lang_v1';
const DELIVERY_STORAGE_KEY = 'portero_qr_delivery_v1';
const PRICES_STORAGE_KEY = 'portero_qr_prices_usd_v1';
const BETA_STORAGE_KEY = 'portero_qr_beta_access_v1';

// Servidores STUN públicos para atravesar NAT entre Wi-Fi y datos móviles (4G/5G)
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
   MOTOR MULTI-IDIOMA AUTOMÁTICO (ESPAÑOL, INGLÉS Y PORTUGUÉS)
   ========================================================================== */
const I18n = (() => {
  const SUPPORTED = ['es', 'en', 'pt'];
  const LOCALES = { es: 'es-AR', en: 'en-US', pt: 'pt-BR' };

  const DICT = {
    es: {
      'page.visitorTitle': 'Portero Visor — Tocar Timbre',
      'page.ownerTitle': 'Panel Dueño — Portero Visor',
      'addr.numPrefix': 'N°',
      'addr.floor': 'Piso',
      'addr.apt': 'Depto',

      'visitor.addressKicker': 'Estás tocando timbre en',
      'visitor.badgeIdle': 'Puerta principal',
      'visitor.badgeNoQr': 'QR no detectado',
      'visitor.badgePerms': 'Solicitando permisos...',
      'visitor.badgeCalling': 'Llamando al dueño...',
      'visitor.badgeConnected': 'En comunicación',
      'visitor.badgeListening': 'Escuchando al dueño',
      'visitor.badgeReply': 'Mensaje recibido',
      'visitor.title': 'Portero Inteligente',
      'visitor.subtitleIdle': 'Tocá el botón para avisar que estás en la puerta.',
      'visitor.subtitleConnected': 'Conectado con el portero de la puerta.',
      'visitor.visitRole': 'VISITA',
      'visitor.ringButton': 'TOCAR TIMBRE',
      'visitor.yourCamera': 'Tu cámara',
      'visitor.callingTitle': 'Llamando al dueño, por favor aguarde...',
      'visitor.callingSubSending': 'Enviando aviso urgente al celular del dueño...',
      'visitor.callingSubWaitingNtfy': 'Aviso urgente enviado al celular del dueño. Esperando que atienda...',
      'visitor.callingSubStreaming': 'Transmitiendo video y audio hacia la casa.',
      'visitor.callingSubKeepOpen': 'Mantené esta pantalla abierta.',
      'visitor.ownerViewingTitle': 'El dueño está viendo la puerta',
      'visitor.ownerViewingSub': 'Aguardá un instante, puede hablarte o enviarte un mensaje.',
      'visitor.ownerRepliedTitle': 'El dueño te respondió',
      'visitor.ownerRepliedSub': 'Mantené esta pantalla abierta por si necesita hablarte.',
      'visitor.ownerSpeaking': 'El dueño está hablando...',
      'visitor.ownerMessageLabel': 'Mensaje del dueño',
      'visitor.cancelCall': 'Cancelar llamada',
      'visitor.permissionTip': '💡 Tocá el botón verde y elegí "Permitir" cuando tu teléfono pida usar la cámara para que puedan atenderte.',
      'visitor.privacyFooter': 'Al tocar el timbre se solicitará acceso a tu cámara frontal y micrófono para que el dueño pueda verte y escucharte.',
      'visitor.errMissingId': 'Este enlace no contiene un código de puerta válido (?id=...). Escaneá el código QR pegado en la puerta.',
      'visitor.errHttps': 'Esta aplicación necesita HTTPS para activar la cámara y el micrófono en el celular.',
      'visitor.errPeerLib': 'No se pudo cargar la librería de conexión (PeerJS). Verificá tu conexión a internet.',
      'visitor.errMediaGeneric': 'Necesitamos permiso de cámara frontal y micrófono para tocar el timbre.',
      'visitor.errMediaDenied': 'Permiso denegado. Habilitá la cámara y el micrófono en tu navegador y volvé a tocar el timbre.',
      'visitor.errNoMediaApi': 'Tu navegador no permite acceso a la cámara. Asegurate de abrir la página en HTTPS.',
      'visitor.errOwnerEnded': 'El dueño finalizó la llamada.',
      'visitor.errCommEnded': 'La comunicación finalizó.',
      'visitor.errCallEnded': 'La llamada ha finalizado.',
      'visitor.errVideoLost': 'Se perdió la conexión de video. Tocá el timbre nuevamente.',
      'visitor.errNoAnswer': 'El dueño no respondió en este momento. Podés volver a tocar el timbre.',
      'visitor.errNetwork': 'Error de red al conectar con el timbre. Revisá tu señal e intentá de nuevo.',
      'visitor.errConnect': 'No se pudo conectar con el portero. Tocá el botón para reintentar.',

      'owner.statusIdle': 'Sistema en espera',
      'owner.statusConnecting': 'Conectando al servidor...',
      'owner.statusOnline': 'En línea — Esperando visitas',
      'owner.statusRinging': '¡Alguien toca el timbre!',
      'owner.statusVisitor': '¡Visitante en la puerta!',
      'owner.statusReconnecting': 'Reconectando...',
      'owner.statusIdBusy': 'ID ocupado temporalmente',
      'owner.statusConnErr': 'Error de conexión',
      'owner.title': 'Panel del Dueño',
      'owner.subtitle': 'Portero visor unidireccional. Vos ves al visitante, pero nunca se comparte tu cámara.',
      'owner.setupTitle': 'Habilitá el portero',
      'owner.setupDesc': 'Tocá el botón para activar el sonido del timbre, la vibración y recibir llamadas desde la puerta.',
      'owner.btnActivate': 'Activar Sistema y Sonido',
      'owner.btnCreateQr': 'Crear / Imprimir Cartel QR',
      'owner.btnHistory': 'Historial de Visitas',
      'owner.btnScanOther': 'Escanear QR de otra puerta',
      'owner.btnShareApp': 'Compartir App',
      'owner.standbyTitle': 'Portero activo',
      'owner.standbyWaiting': 'Esperando que alguien toque el timbre desde el código QR.',
      'owner.standbyReady': 'Listo. Cuando alguien escanee el QR y toque el timbre, sonará aquí.',
      'owner.uniqueIdLabel': 'ID único:',
      'owner.btnTestRing': 'Probar timbre',
      'owner.btnCopyQrLink': 'Copiar link QR',
      'owner.btnQrAndAddress': 'Cartel QR y Dirección',
      'owner.copiedLink': '¡Link copiado!',
      'owner.promptCopyLink': 'Copiá este enlace para generar el código QR de tu puerta:',
      'owner.errPeerLib': 'No se pudo cargar PeerJS desde internet. Verificá tu conexión.',
      'owner.errIdBusy': 'El ID del portero está ocupado (quizás tenés otra pestaña abierta). Reintentando en 4 segundos...',
      'owner.errServer': 'Error de conexión con el servidor. Verificá internet; reintentando...',
      'owner.footer': 'Mantené esta app abierta para recibir alertas al instante. Podés instalarla desde el menú del navegador ("Agregar a pantalla de inicio").',
      'owner.btnCheckUpdates': 'Buscar actualizaciones',
      'owner.checkingUpdates': 'Limpiando caché y actualizando...',

      'ntfy.badge': '2° PLANO',
      'ntfy.title': 'Recibí el timbre con el celular bloqueado',
      'ntfy.channelLabel': 'Código de Canal (ID de tu casa)',
      'ntfy.btnCopy': 'Copiar',
      'ntfy.copied': '¡Copiado!',
      'ntfy.promptCopyChannel': 'Copiá tu Código de Canal para pegarlo en la app ntfy:',
      'ntfy.step1': 'Instalá la app gratuita <strong>ntfy</strong> en tu celular (disponible en Google Play y App Store).',
      'ntfy.step2': 'Abrí <strong>ntfy</strong>, tocá <strong>+</strong> (Suscribirse) y pegá este <strong>Código de Canal</strong>. Cuando alguien toque tu puerta te sonará una alerta urgente aunque la app esté cerrada.',
      'ntfy.btnTest': 'Enviar notificación de prueba a ntfy',
      'ntfy.testing': 'Enviando aviso de prueba...',
      'ntfy.testOk': '¡Notificación enviada! Revisá tu app ntfy',
      'ntfy.testFail': 'No se pudo enviar (verificá internet)',
      'ntfy.alertTitle': '¡Timbre en tu puerta!',
      'ntfy.alertBodyAddr': 'Alguien está tocando el timbre en {{addr}}. Tocá para abrir la cámara en vivo.',
      'ntfy.alertBodyGeneric': 'Alguien está tocando el timbre en tu puerta. Tocá para abrir la cámara en vivo.',
      'ntfy.courierAlertTitle': '¡Llegó tu envío de {{courier}}!',
      'ntfy.courierAlertBodyAddr': 'Repartidor de {{courier}} en {{addr}}. Tocá para abrir la cámara en vivo.',
      'ntfy.courierAlertBodyGeneric': 'Repartidor de {{courier}} en tu puerta. Tocá para abrir la cámara en vivo.',
      'ntfy.testTitle': 'Prueba de Portero Visor',
      'ntfy.testBody': '¡Configuración lista! Recibirás avisos urgentes aquí aunque la app esté cerrada o el celular bloqueado.',

      'plans.kicker': 'PLAN DEL SERVICIO',
      'plans.chooseTitle': 'Elegí tu plan',
      'plans.freeLabel': 'Gratis',
      'plans.freePrice': 'Gratis ($ 0)',
      'plans.midBadge': 'FOTO AUTO',
      'plans.proBadge': 'FULL',
      'plans.mostPopular': 'MÁS ELEGIDO',
      'plans.basicName': 'Básico',
      'plans.basicPill': 'BÁSICO',
      'plans.basicFeat1': 'Timbre en vivo con alerta sonora',
      'plans.basicFeat2': 'Video unidireccional (sin mostrar tu cámara)',
      'plans.basicFeat3': 'Walkie-talkie y respuestas rápidas',
      'plans.intermedioName': 'Intermedio',
      'plans.intermedioPill': 'INTERMEDIO',
      'plans.intermedioFeat1': 'Todo lo del Plan Básico',
      'plans.intermedioFeat2': 'Foto automática JPEG a los 2 segundos',
      'plans.intermedioFeat3': 'Historial de visitas por 30 días',
      'plans.premiumName': 'Premium',
      'plans.premiumPill': 'PREMIUM',
      'plans.premiumFeat1': 'Todo lo del Plan Intermedio',
      'plans.premiumFeat2': 'Video automático de 8 segundos por visita',
      'plans.premiumFeat3': 'Descarga y compartir por WhatsApp',
      'plans.premiumFeat4': 'Desbloqueo exclusivo de Entrega Programada (Paquetería)',
      'plans.btnActive': 'Activo',
      'plans.btnSelectBasic': 'Seleccionar',
      'plans.btnBuyIntermedio': 'Contratar Intermedio',
      'plans.btnBuyPremium': 'Contratar Premium',
      'plans.rateLiveNote': 'Cotización dólar oficial BCRA hoy: $ {{rate}} ARS (actualizada en vivo).',
      'plans.rateFallbackNote': 'Cotización dólar oficial de referencia: $ {{rate}} ARS.',

      'license.modalTitle': 'Activar Licencia',
      'license.selectedPlanLabel': 'Plan elegido',
      'license.amountLabel': 'Monto a abonar',
      'license.houseIdLabel': 'ID único de tu casa',
      'license.bindingNote': 'La clave de activación queda vinculada exclusivamente al ID único de esta casa y no funciona en otro teléfono.',
      'license.btnRequestWa': 'Pedir Clave por WhatsApp',
      'license.keyInputLabel': '¿Ya recibiste tu clave? Pegala acá:',
      'license.keyPh': 'Ej: PRM-XXXX-XXXX',
      'license.btnActivate': 'Activar Licencia',
      'license.waRequestMsg': '¡Hola! Quiero contratar el Plan {{plan}} de Portero Visor QR.\n• ID de mi casa: {{id}}\n• Monto: {{price}}\n¿Me pasás los datos para abonar y recibir mi clave de activación?',
      'license.errEmpty': 'Pegá tu clave de activación para continuar.',
      'license.errInvalid': 'Clave inválida para este ID de casa ({{id}}). Verificá que la copiaste correctamente.',
      'license.activatedOk': '¡Plan {{plan}} activado correctamente en esta casa!',

      'admin.modalTitle': 'Modo Administrador',
      'admin.passLabel': 'Contraseña maestra',
      'admin.btnEnter': 'Ingresar',
      'admin.errWrongPass': 'Contraseña incorrecta.',
      'admin.genTitle': 'Generador de Licencias Únicas',
      'admin.clientIdLabel': 'ID de casa del cliente',
      'admin.clientPlanLabel': 'Plan a habilitar',
      'admin.btnGenerate': 'Generar Clave Única',
      'admin.generatedLabel': 'Clave generada para este ID',
      'admin.btnCopyKey': 'Copiar Clave',
      'admin.copiedKey': '¡Clave copiada!',
      'admin.btnSendWa': 'Enviar WhatsApp',
      'admin.errClientId': 'Ingresá un ID de casa válido (ej: timbre-abc123).',
      'admin.waSendKeyMsg': '¡Gracias por activar tu Portero Visor QR!\n• Plan: {{plan}}\n• ID de tu casa: {{id}}\n• Tu Clave Única de Activación: {{key}}\nPegala en "Contratar {{plan}}" dentro de tu app.',
      'admin.pricesTitle': 'Ajuste de Precios Base (USD)',
      'admin.priceMidLabel': 'Intermedio (USD)',
      'admin.priceProLabel': 'Premium (USD)',
      'admin.btnSavePrices': 'Guardar Precios',
      'admin.pricesSaved': 'Precios actualizados correctamente.',

      'poster.modalTitle': 'Cartel QR para la puerta',
      'poster.labelStreet': 'Calle',
      'poster.phStreet': 'Ej: Calle 30',
      'poster.labelNumber': 'Número',
      'poster.phNumber': 'Ej: 1234',
      'poster.labelFloor': 'Piso (opcional)',
      'poster.phFloor': 'Ej: 2',
      'poster.labelApt': 'Depto (opcional)',
      'poster.phApt': 'Ej: B',
      'poster.labelCity': 'Localidad',
      'poster.phCity': 'Ej: Verónica',
      'poster.previewPrefix': 'Vista en pantalla del visitante: {{addr}}',
      'poster.previewEmpty': 'Completá los campos para mostrar tu dirección exacta en el cartel y al visitante.',
      'poster.topBand': 'PORTERO INTELIGENTE',
      'poster.defaultTitle': 'Timbre de la puerta',
      'poster.cta': 'ESCANEÁ EL CÓDIGO QR PARA TOCAR TIMBRE',
      'poster.step1': 'Apuntá la cámara de tu celular al QR',
      'poster.step2': 'Tocá el botón TIMBRE y aceptá el permiso de cámara',
      'poster.step3': 'Aguardá mirando la pantalla',
      'poster.btnDownload': 'Descargar Cartel',

      'help.btnOpen': '❓ ¿Cómo funciona?',
      'help.modalTitle': '¿Cómo funciona?',
      'help.intro': 'En 3 pasos simples ya tenés tu portero visor funcionando:',
      'help.step1Title': 'Pegá el QR en tu puerta',
      'help.step1Text': 'Tocá "Crear Cartel QR", escribí tu dirección, imprimilo y pegalo afuera.',
      'help.step2Title': 'Activá tu celular',
      'help.step2Text': 'Tocá "Activar Sistema y Sonido" para recibir llamados (y activá las alertas en 2° plano para que suene con la pantalla bloqueada).',
      'help.step3Title': 'Atendé sin que te vean',
      'help.step3Text': 'Cuando toquen, vas a ver en vivo quién es. Mantené apretado el micrófono para hablar o tocá una respuesta rápida.',
      'help.installAndroid': '<strong>📲 Android:</strong> abrí en Chrome → menú (⋮) → <strong>"Agregar a pantalla principal"</strong>.',
      'help.installIphone': '<strong>🍎 iPhone:</strong> abrí en Safari → Compartir (⬆️) → <strong>"Agregar a inicio"</strong>.',
      'help.btnGotIt': 'Entendido, ¡empezar!',

      'beta.gateTitle': '🔒 Acceso Privado - Versión de Prueba 30 días',
      'beta.gateDesc': 'Ingresá tu Código de Invitación personal para desbloquear el panel con todas las funciones del Plan Premium durante 30 días.',
      'beta.expiredTitle': '⏳ Prueba gratuita finalizada',
      'beta.expiredMsg': '⏳ Tu mes de prueba gratuita ha finalizado. ¡Muchas gracias por tu devolución! Contactanos para activar tu licencia definitiva.',
      'beta.btnContactWa': 'Contactar por WhatsApp',
      'beta.contactWaMsg': '¡Hola! Finalizó mi mes de prueba gratuita en Portero Visor QR (ID: {{id}}). ¡Quiero activar mi licencia definitiva!',
      'beta.inputLabel': 'Código de Invitación',
      'beta.inputLabelExpired': 'Ingresá tu Licencia Definitiva o código VIP',
      'beta.inputPh': 'Ej: SDB-0000',
      'beta.btnUnlock': 'Desbloquear Acceso',
      'beta.errInvalid': 'Código de invitación inválido. Pedí tu código personal para acceder.',
      'beta.errAlreadyExpired': 'Este código de prueba ya cumplió sus 30 días. Contactanos para activar tu licencia definitiva.',
      'beta.bannerPlural': 'Prueba Beta: quedan {{days}} días',
      'beta.bannerSingular': 'Prueba Beta: queda 1 día',
      'poster.btnPrint': 'Imprimir',
      'poster.btnCopyUrl': 'Copiar enlace del QR',
      'poster.qrOffline': 'Conectate a internet para generar el QR',

      'scanner.title': 'Escanear QR de otra puerta',
      'scanner.starting': 'Iniciando cámara trasera...',
      'scanner.pointCamera': 'Apuntá la cámara trasera al código QR de la puerta.',
      'scanner.btnCancel': 'Cancelar',
      'scanner.errHttps': 'Se requiere HTTPS para abrir la cámara del escáner.',
      'scanner.errNoCam': 'No se pudo iniciar la cámara.',
      'scanner.errLib': 'No se pudo cargar el lector QR (html5-qrcode). Verificá tu conexión a internet.',
      'scanner.errUnavailable': 'Lector QR no disponible.',
      'scanner.errInvalidQr': 'El código QR escaneado no es un enlace de portero válido.',
      'scanner.detected': '¡Código QR detectado! Abriendo timbre...',
      'scanner.errPerm': 'Permití el acceso a la cámara para poder escanear códigos QR.',
      'scanner.errAccess': 'No se pudo acceder a la cámara.',

      'share.whatsappMsg': '¡Probá este Portero Visor Inteligente con código QR para tu casa! Es gratis, funciona desde tu celular y te genera tu propio cartel QR privado. Abrilo e instalalo acá: {{url}}',

      'history.title': 'Historial de Visitas',
      'history.noticeBasic': 'Plan actual: Básico (sin captura automática). Contratá Intermedio o Premium en "Plan del Servicio".',
      'history.noticeActive': 'Plan activo: {{plan}} — las capturas se guardan automáticamente en este dispositivo.',
      'history.empty': 'Todavía no hay visitas registradas. Con Plan Intermedio o Premium se guardarán aquí automáticamente cada vez que toquen tu timbre.',
      'history.btnClearAll': 'Vaciar todo el historial',
      'history.confirmClear': '¿Querés eliminar todas las fotos y videos del Historial de Visitas?',
      'history.tagPhoto': 'FOTO',
      'history.tagVideo': 'VIDEO',
      'history.btnDlPhoto': 'Descargar Foto',
      'history.btnDlVideo': 'Descargar Video',
      'history.btnDelete': 'Eliminar registro',
      'history.timeSuffix': ' hs',

      'call.visitorAtDoor': 'Visitante en la puerta',
      'call.ringingLabel': '¡Timbre sonando!',
      'call.liveLabel': 'En vivo — Visitante en la puerta',
      'call.btnHangup': 'Cortar',
      'call.btnSilence': 'Silenciar timbre',
      'call.quick1': '¡Ya salgo!',
      'call.quick2': 'Un momento por favor',
      'call.quick3': 'Dejalo en la puerta',
      'call.quick4': 'Ya te abro',
      'call.pttHold': 'Mantener presionado para hablar',
      'call.pttTalking': 'Hablando... (soltá para terminar)',
      'call.privacyNote': 'Tu cámara nunca se activa — el visitante no puede verte.',
      'call.toastMicNeeded': 'Activá el permiso de micrófono para hablar',
      'call.toastTapAudio': 'Tocá la pantalla o "Silenciar timbre" para activar el audio del visitante',
      'call.toastAudioOn': 'Audio del visitante activado',
      'call.toastSent': 'Enviado: "{{text}}"',
      'call.toastWaitData': 'Esperando conexión de datos del visitante...',
      'call.toastPhotoSaved': 'Foto de visita guardada automáticamente',
      'call.toastVideoSaved': 'Clip de video (8s) guardado en Historial',
      'call.courierAtDoor': '📦 Envío: {{courier}}',

      'delivery.visitorSectionTitle': '📦 ¿Traés un paquete? Tocá tu empresa:',
      'delivery.confirmedTitle': 'Entrega confirmada para este domicilio',
      'delivery.codeDisplayLabel': 'Código / Clave de entrega',
      'delivery.instructionDisplayLabel': 'Instrucción del dueño',
      'delivery.expectedCourierTag': 'Envío esperado: {{courier}}',
      'delivery.callingCourierSub': 'Avisando al dueño que llegó tu envío de {{courier}}...',
      'delivery.premiumBadge': 'EXCLUSIVO PREMIUM',
      'delivery.panelTitle': '📦 Entrega Programada (Paquetería)',
      'delivery.activePill': 'ACTIVA',
      'delivery.lockedMsg': 'Disponible exclusivamente en el Plan Premium. Contratá el Plan Premium arriba para mostrar tu código automáticamente al repartidor.',
      'delivery.toggleLabel': 'Estoy esperando un paquete',
      'delivery.courierLabel': 'Empresa de paquetería',
      'delivery.codeLabel': 'Clave de entrega / PIN o N° de envío',
      'delivery.codePh': 'Ej: 4829',
      'delivery.instructionLabel': 'Instrucción para el repartidor',
      'delivery.instructionPh': 'Ej: Dejalo en el portón, ¡gracias!',
      'delivery.btnClear': 'Borrar datos de entrega',
      'delivery.clearedFeedback': 'Datos de entrega borrados'
    },

    en: {
      'page.visitorTitle': 'Smart Doorbell — Ring Bell',
      'page.ownerTitle': 'Owner Panel — Smart Doorbell',
      'addr.numPrefix': '#',
      'addr.floor': 'Floor',
      'addr.apt': 'Apt',

      'visitor.addressKicker': 'Ringing doorbell at',
      'visitor.badgeIdle': 'Front door',
      'visitor.badgeNoQr': 'QR not detected',
      'visitor.badgePerms': 'Requesting permissions...',
      'visitor.badgeCalling': 'Calling the owner...',
      'visitor.badgeConnected': 'Connected',
      'visitor.badgeListening': 'Owner is speaking',
      'visitor.badgeReply': 'Message received',
      'visitor.title': 'Smart Doorbell',
      'visitor.subtitleIdle': 'Tap the button to let the owner know you are at the door.',
      'visitor.subtitleConnected': 'Connected to the front doorbell.',
      'visitor.visitRole': 'VISITOR',
      'visitor.ringButton': 'RING DOORBELL',
      'visitor.yourCamera': 'Your camera',
      'visitor.callingTitle': 'Calling the owner, please wait...',
      'visitor.callingSubSending': 'Sending urgent alert to the owner\'s phone...',
      'visitor.callingSubWaitingNtfy': 'Urgent alert sent to the owner\'s phone. Waiting for answer...',
      'visitor.callingSubStreaming': 'Streaming live video and audio to the house.',
      'visitor.callingSubKeepOpen': 'Please keep this screen open.',
      'visitor.ownerViewingTitle': 'The owner is viewing the door',
      'visitor.ownerViewingSub': 'Please hold on, they may speak or send you a message.',
      'visitor.ownerRepliedTitle': 'The owner replied',
      'visitor.ownerRepliedSub': 'Keep this screen open in case they talk to you.',
      'visitor.ownerSpeaking': 'The owner is speaking...',
      'visitor.ownerMessageLabel': 'Message from owner',
      'visitor.cancelCall': 'Cancel call',
      'visitor.permissionTip': '💡 Tap the green button and choose "Allow" when your phone asks to use the camera so the owner can answer.',
      'visitor.privacyFooter': 'Ringing the doorbell requests access to your front camera and microphone so the owner can see and hear you.',
      'visitor.errMissingId': 'This link does not contain a valid door code (?id=...). Please scan the QR code posted on the door.',
      'visitor.errHttps': 'This app requires HTTPS to enable the camera and microphone on mobile devices.',
      'visitor.errPeerLib': 'Could not load the connection library (PeerJS). Please check your internet connection.',
      'visitor.errMediaGeneric': 'Front camera and microphone permissions are required to ring the doorbell.',
      'visitor.errMediaDenied': 'Permission denied. Enable camera and microphone in your browser and tap again.',
      'visitor.errNoMediaApi': 'Your browser does not support camera access. Make sure the page is open over HTTPS.',
      'visitor.errOwnerEnded': 'The owner ended the call.',
      'visitor.errCommEnded': 'The call has ended.',
      'visitor.errCallEnded': 'The call has ended.',
      'visitor.errVideoLost': 'Video connection was lost. Please ring the doorbell again.',
      'visitor.errNoAnswer': 'The owner did not answer right now. You can try ringing again.',
      'visitor.errNetwork': 'Network error connecting to the doorbell. Check your signal and try again.',
      'visitor.errConnect': 'Could not connect to the doorbell. Tap the button to try again.',

      'owner.statusIdle': 'System on standby',
      'owner.statusConnecting': 'Connecting to server...',
      'owner.statusOnline': 'Online — Waiting for visitors',
      'owner.statusRinging': 'Someone is ringing the bell!',
      'owner.statusVisitor': 'Visitor at the door!',
      'owner.statusReconnecting': 'Reconnecting...',
      'owner.statusIdBusy': 'ID temporarily busy',
      'owner.statusConnErr': 'Connection error',
      'owner.title': 'Owner Panel',
      'owner.subtitle': 'One-way video doorbell. You see the visitor, while your camera is never shared.',
      'owner.setupTitle': 'Enable your doorbell',
      'owner.setupDesc': 'Tap the button to enable doorbell sound, vibration, and receive live calls from your door.',
      'owner.btnActivate': 'Activate System & Sound',
      'owner.btnCreateQr': 'Create / Print QR Sign',
      'owner.btnHistory': 'Visit History',
      'owner.btnScanOther': 'Scan Another Door QR',
      'owner.btnShareApp': 'Share App',
      'owner.standbyTitle': 'Doorbell active',
      'owner.standbyWaiting': 'Waiting for someone to scan the QR code and ring.',
      'owner.standbyReady': 'Ready. When someone scans your QR and rings, it will chime here.',
      'owner.uniqueIdLabel': 'Unique ID:',
      'owner.btnTestRing': 'Test chime',
      'owner.btnCopyQrLink': 'Copy QR link',
      'owner.btnQrAndAddress': 'QR Sign & Address',
      'owner.copiedLink': 'Link copied!',
      'owner.promptCopyLink': 'Copy this link to generate your door QR code:',
      'owner.errPeerLib': 'Could not load PeerJS from the internet. Check your connection.',
      'owner.errIdBusy': 'This doorbell ID is busy (another tab may be open). Retrying in 4 seconds...',
      'owner.errServer': 'Server connection error. Check your internet; retrying...',
      'owner.footer': 'Keep this app open for instant alerts. You can install it from your browser menu ("Add to Home Screen").',
      'owner.btnCheckUpdates': 'Check for updates',
      'owner.checkingUpdates': 'Clearing cache and updating...',

      'ntfy.badge': 'BACKGROUND',
      'ntfy.title': 'Get doorbell alerts with screen locked',
      'ntfy.channelLabel': 'Channel Code (Your home ID)',
      'ntfy.btnCopy': 'Copy',
      'ntfy.copied': 'Copied!',
      'ntfy.promptCopyChannel': 'Copy your Channel Code to paste in the ntfy app:',
      'ntfy.step1': 'Install the free <strong>ntfy</strong> app on your phone (Google Play & App Store).',
      'ntfy.step2': 'Open <strong>ntfy</strong>, tap <strong>+</strong> (Subscribe) and paste this <strong>Channel Code</strong>. You will get an urgent ring alert even if the app is closed.',
      'ntfy.btnTest': 'Send test notification to ntfy',
      'ntfy.testing': 'Sending test alert...',
      'ntfy.testOk': 'Notification sent! Check your ntfy app',
      'ntfy.testFail': 'Could not send (check internet)',
      'ntfy.alertTitle': 'Doorbell at your door!',
      'ntfy.alertBodyAddr': 'Someone is ringing the doorbell at {{addr}}. Tap to open live camera.',
      'ntfy.alertBodyGeneric': 'Someone is ringing your front doorbell. Tap to open live camera.',
      'ntfy.courierAlertTitle': 'Your {{courier}} delivery arrived!',
      'ntfy.courierAlertBodyAddr': '{{courier}} driver is at {{addr}}. Tap to open live camera.',
      'ntfy.courierAlertBodyGeneric': '{{courier}} driver is at your door. Tap to open live camera.',
      'ntfy.testTitle': 'Smart Doorbell Test',
      'ntfy.testBody': 'All set! You will receive urgent alerts here even when the app is closed or screen is locked.',

      'plans.kicker': 'SERVICE PLAN',
      'plans.chooseTitle': 'Choose your plan',
      'plans.freeLabel': 'Free',
      'plans.freePrice': 'Free ($0)',
      'plans.midBadge': 'AUTO PHOTO',
      'plans.proBadge': 'FULL',
      'plans.mostPopular': 'MOST POPULAR',
      'plans.basicName': 'Basic',
      'plans.basicPill': 'BASIC',
      'plans.basicFeat1': 'Live doorbell with loud chime alert',
      'plans.basicFeat2': 'One-way video (your camera stays private)',
      'plans.basicFeat3': 'Walkie-talkie and quick replies',
      'plans.intermedioName': 'Intermediate',
      'plans.intermedioPill': 'INTERMEDIATE',
      'plans.intermedioFeat1': 'Everything in Basic Plan',
      'plans.intermedioFeat2': 'Automatic JPEG photo after 2 seconds',
      'plans.intermedioFeat3': '30-day visit history',
      'plans.premiumName': 'Premium',
      'plans.premiumPill': 'PREMIUM',
      'plans.premiumFeat1': 'Everything in Intermediate Plan',
      'plans.premiumFeat2': 'Automatic 8-second video clip per visit',
      'plans.premiumFeat3': 'Download & WhatsApp sharing',
      'plans.premiumFeat4': 'Exclusive unlock for Scheduled Delivery (Packages)',
      'plans.btnActive': 'Active',
      'plans.btnSelectBasic': 'Select',
      'plans.btnBuyIntermedio': 'Get Intermediate',
      'plans.btnBuyPremium': 'Get Premium',
      'plans.rateLiveNote': 'Official USD/ARS rate: $ {{rate}} ARS (live).',
      'plans.rateFallbackNote': 'Reference USD/ARS rate: $ {{rate}} ARS.',

      'license.modalTitle': 'Activate License',
      'license.selectedPlanLabel': 'Selected plan',
      'license.amountLabel': 'Amount',
      'license.houseIdLabel': 'Your unique home ID',
      'license.bindingNote': 'Your activation key is mathematically tied to this home ID and will not work on another phone.',
      'license.btnRequestWa': 'Request Key via WhatsApp',
      'license.keyInputLabel': 'Already have your key? Paste it here:',
      'license.keyPh': 'e.g. PRM-XXXX-XXXX',
      'license.btnActivate': 'Activate License',
      'license.waRequestMsg': 'Hi! I would like to subscribe to the {{plan}} Plan for Smart QR Doorbell.\n• Home ID: {{id}}\n• Price: {{price}}\nPlease send me payment details and my activation key.',
      'license.errEmpty': 'Please paste your activation key.',
      'license.errInvalid': 'Invalid key for this home ID ({{id}}). Please double-check your license code.',
      'license.activatedOk': '{{plan}} Plan activated successfully for this home!',

      'admin.modalTitle': 'Administrator Mode',
      'admin.passLabel': 'Master password',
      'admin.btnEnter': 'Sign in',
      'admin.errWrongPass': 'Incorrect password.',
      'admin.genTitle': 'Unique License Generator',
      'admin.clientIdLabel': 'Client home ID',
      'admin.clientPlanLabel': 'Plan to enable',
      'admin.btnGenerate': 'Generate Unique Key',
      'admin.generatedLabel': 'Generated key for this ID',
      'admin.btnCopyKey': 'Copy Key',
      'admin.copiedKey': 'Key copied!',
      'admin.btnSendWa': 'Send WhatsApp',
      'admin.errClientId': 'Enter a valid home ID (e.g. timbre-abc123).',
      'admin.waSendKeyMsg': 'Thank you for activating Smart QR Doorbell!\n• Plan: {{plan}}\n• Home ID: {{id}}\n• Your Unique Activation Key: {{key}}\nPaste it inside the app under "{{plan}}".',
      'admin.pricesTitle': 'Base Price Settings (USD)',
      'admin.priceMidLabel': 'Intermediate (USD)',
      'admin.priceProLabel': 'Premium (USD)',
      'admin.btnSavePrices': 'Save Prices',
      'admin.pricesSaved': 'Prices updated successfully.',

      'poster.modalTitle': 'Door QR Sign',
      'poster.labelStreet': 'Street',
      'poster.phStreet': 'e.g. Main St',
      'poster.labelNumber': 'Number',
      'poster.phNumber': 'e.g. 1234',
      'poster.labelFloor': 'Floor (optional)',
      'poster.phFloor': 'e.g. 2',
      'poster.labelApt': 'Apt (optional)',
      'poster.phApt': 'e.g. B',
      'poster.labelCity': 'City / Town',
      'poster.phCity': 'e.g. Austin',
      'poster.previewPrefix': 'Shown to visitor: {{addr}}',
      'poster.previewEmpty': 'Fill in the fields to show your exact address on the sign and visitor screen.',
      'poster.topBand': 'SMART DOORBELL',
      'poster.defaultTitle': 'Front Doorbell',
      'poster.cta': 'SCAN THE QR CODE TO RING THE DOORBELL',
      'poster.step1': 'Point your phone camera at the QR',
      'poster.step2': 'Tap the DOORBELL button and allow camera access',
      'poster.step3': 'Wait while looking at the screen',
      'poster.btnDownload': 'Download Sign',

      'help.btnOpen': '❓ How does it work?',
      'help.modalTitle': 'How does it work?',
      'help.intro': 'Your smart video doorbell is ready in 3 easy steps:',
      'help.step1Title': 'Stick the QR on your door',
      'help.step1Text': 'Tap "Create / Print QR Sign", enter your address, print it, and stick it outside.',
      'help.step2Title': 'Activate your phone',
      'help.step2Text': 'Tap "Activate System & Sound" to receive calls (and enable background alerts so it rings even with the screen locked).',
      'help.step3Title': 'Answer without being seen',
      'help.step3Text': 'When someone rings, you\'ll see them live. Hold the microphone button to talk or tap a quick reply.',
      'help.installAndroid': '<strong>📲 Android:</strong> open in Chrome → menu (⋮) → <strong>"Add to Home screen"</strong>.',
      'help.installIphone': '<strong>🍎 iPhone:</strong> open in Safari → Share (⬆️) → <strong>"Add to Home Screen"</strong>.',
      'help.btnGotIt': 'Got it, let\'s start!',

      'beta.gateTitle': '🔒 Private Access - 30-Day Trial Version',
      'beta.gateDesc': 'Enter your personal Invitation Code to unlock the owner panel with all Premium Plan features free for 30 days.',
      'beta.expiredTitle': '⏳ Free trial ended',
      'beta.expiredMsg': '⏳ Your 30-day free trial has ended. Thank you so much for your feedback! Contact us to activate your permanent license.',
      'beta.btnContactWa': 'Contact via WhatsApp',
      'beta.contactWaMsg': 'Hi! My 30-day free trial of Smart QR Doorbell ended (ID: {{id}}). I would like to activate my permanent license!',
      'beta.inputLabel': 'Invitation Code',
      'beta.inputLabelExpired': 'Enter your Permanent License or VIP code',
      'beta.inputPh': 'e.g. SDB-0000',
      'beta.btnUnlock': 'Unlock Access',
      'beta.errInvalid': 'Invalid invitation code. Please request your personal code to access.',
      'beta.errAlreadyExpired': 'This trial code has already reached its 30-day limit. Contact us to activate your permanent license.',
      'beta.bannerPlural': 'Active Beta Trial: {{days}} days left',
      'beta.bannerSingular': 'Active Beta Trial: 1 day left',
      'poster.btnPrint': 'Print',
      'poster.btnCopyUrl': 'Copy QR link',
      'poster.qrOffline': 'Connect to internet to generate QR',

      'scanner.title': 'Scan Another Door QR',
      'scanner.starting': 'Starting rear camera...',
      'scanner.pointCamera': 'Point the rear camera at the door QR code.',
      'scanner.btnCancel': 'Cancel',
      'scanner.errHttps': 'HTTPS is required to open the scanner camera.',
      'scanner.errNoCam': 'Could not start camera.',
      'scanner.errLib': 'Could not load QR scanner (html5-qrcode). Check your internet connection.',
      'scanner.errUnavailable': 'QR scanner unavailable.',
      'scanner.errInvalidQr': 'The scanned QR code is not a valid doorbell link.',
      'scanner.detected': 'QR code detected! Opening doorbell...',
      'scanner.errPerm': 'Please allow camera access to scan QR codes.',
      'scanner.errAccess': 'Could not access the camera.',

      'share.whatsappMsg': 'Check out this Smart QR Video Doorbell for your home! It is free, works right from your phone, and generates your own private QR door sign. Open and install it here: {{url}}',

      'history.title': 'Visit History',
      'history.noticeBasic': 'Current plan: Basic (no auto-recording). Upgrade to Intermediate or Premium in "Service Plan".',
      'history.noticeActive': 'Active plan: {{plan}} — captures are saved automatically on this device.',
      'history.empty': 'No visits recorded yet. With Intermediate or Premium Plan, visits will be saved here automatically whenever someone rings.',
      'history.btnClearAll': 'Clear all history',
      'history.confirmClear': 'Delete all photos and videos from Visit History?',
      'history.tagPhoto': 'PHOTO',
      'history.tagVideo': 'VIDEO',
      'history.btnDlPhoto': 'Download Photo',
      'history.btnDlVideo': 'Download Video',
      'history.btnDelete': 'Delete entry',
      'history.timeSuffix': '',

      'call.visitorAtDoor': 'Visitor at the door',
      'call.ringingLabel': 'Doorbell ringing!',
      'call.liveLabel': 'Live — Visitor at the door',
      'call.btnHangup': 'Hang up',
      'call.btnSilence': 'Silence chime',
      'call.quick1': 'Coming right out!',
      'call.quick2': 'One moment please',
      'call.quick3': 'Leave it at the door',
      'call.quick4': 'Opening the door now',
      'call.pttHold': 'Hold to talk',
      'call.pttTalking': 'Speaking... (release to stop)',
      'call.privacyNote': 'Your camera is never activated — the visitor cannot see you.',
      'call.toastMicNeeded': 'Allow microphone permission to talk',
      'call.toastTapAudio': 'Tap the screen or "Silence chime" to enable visitor audio',
      'call.toastAudioOn': 'Visitor audio enabled',
      'call.toastSent': 'Sent: "{{text}}"',
      'call.toastWaitData': 'Waiting for visitor data connection...',
      'call.toastPhotoSaved': 'Visitor photo saved automatically',
      'call.toastVideoSaved': 'Video clip (8s) saved to History',
      'call.courierAtDoor': '📦 Delivery: {{courier}}',

      'delivery.visitorSectionTitle': '📦 Delivering a package? Tap your courier:',
      'delivery.confirmedTitle': 'Delivery confirmed for this address',
      'delivery.codeDisplayLabel': 'Delivery Code / PIN',
      'delivery.instructionDisplayLabel': 'Owner instructions',
      'delivery.expectedCourierTag': 'Expected delivery: {{courier}}',
      'delivery.callingCourierSub': 'Alerting owner that your {{courier}} delivery arrived...',
      'delivery.premiumBadge': 'PREMIUM ONLY',
      'delivery.panelTitle': '📦 Scheduled Delivery (Packages)',
      'delivery.activePill': 'ACTIVE',
      'delivery.lockedMsg': 'Exclusively unlocked on the Premium Plan. Upgrade to Premium above to automatically display your delivery code to drivers.',
      'delivery.toggleLabel': 'I am expecting a package',
      'delivery.courierLabel': 'Courier / Carrier',
      'delivery.codeLabel': 'Delivery Code / PIN or Tracking #',
      'delivery.codePh': 'e.g. 4829',
      'delivery.instructionLabel': 'Instructions for the driver',
      'delivery.instructionPh': 'e.g. Leave it by the gate, thanks!',
      'delivery.btnClear': 'Clear delivery details',
      'delivery.clearedFeedback': 'Delivery details cleared'
    },

    pt: {
      'page.visitorTitle': 'Porteiro Inteligente — Tocar Campainha',
      'page.ownerTitle': 'Painel do Morador — Porteiro Inteligente',
      'addr.numPrefix': 'Nº',
      'addr.floor': 'Andar',
      'addr.apt': 'Apto',

      'visitor.addressKicker': 'Você está tocando a campainha em',
      'visitor.badgeIdle': 'Porta principal',
      'visitor.badgeNoQr': 'QR não detectado',
      'visitor.badgePerms': 'Solicitando permissões...',
      'visitor.badgeCalling': 'Chamando o morador...',
      'visitor.badgeConnected': 'Conectado',
      'visitor.badgeListening': 'Morador falando',
      'visitor.badgeReply': 'Mensagem recebida',
      'visitor.title': 'Porteiro Inteligente',
      'visitor.subtitleIdle': 'Toque no botão para avisar que você está na porta.',
      'visitor.subtitleConnected': 'Conectado ao porteiro da porta.',
      'visitor.visitRole': 'VISITA',
      'visitor.ringButton': 'TOCAR CAMPAINHA',
      'visitor.yourCamera': 'Sua câmera',
      'visitor.callingTitle': 'Chamando o morador, por favor aguarde...',
      'visitor.callingSubSending': 'Enviando alerta urgente para o celular do morador...',
      'visitor.callingSubWaitingNtfy': 'Alerta urgente enviado ao celular do morador. Aguardando atendimento...',
      'visitor.callingSubStreaming': 'Transmitindo vídeo e áudio ao vivo para a casa.',
      'visitor.callingSubKeepOpen': 'Mantenha esta tela aberta.',
      'visitor.ownerViewingTitle': 'O morador está vendo a porta',
      'visitor.ownerViewingSub': 'Aguarde um instante, ele pode falar ou enviar uma mensagem.',
      'visitor.ownerRepliedTitle': 'O morador respondeu',
      'visitor.ownerRepliedSub': 'Mantenha esta tela aberta caso ele precise falar com você.',
      'visitor.ownerSpeaking': 'O morador está falando...',
      'visitor.ownerMessageLabel': 'Mensagem do morador',
      'visitor.cancelCall': 'Cancelar chamada',
      'visitor.permissionTip': '💡 Toque no botão verde e escolha "Permitir" quando seu celular pedir para usar a câmera para poderem atender você.',
      'visitor.privacyFooter': 'Ao tocar a campainha será solicitado acesso à sua câmera frontal e microfone para que o morador possa ver e ouvir você.',
      'visitor.errMissingId': 'Este link não contém um código de porta válido (?id=...). Escaneie o QR Code na porta.',
      'visitor.errHttps': 'Este aplicativo precisa de HTTPS para ativar a câmera e o microfone no celular.',
      'visitor.errPeerLib': 'Não foi possível carregar a biblioteca de conexão (PeerJS). Verifique sua internet.',
      'visitor.errMediaGeneric': 'Precisamos de permissão da câmera frontal e microfone para tocar a campainha.',
      'visitor.errMediaDenied': 'Permissão negada. Libere a câmera e o microfone no navegador e toque novamente.',
      'visitor.errNoMediaApi': 'Seu navegador não suporta acesso à câmera. Abra a página em HTTPS.',
      'visitor.errOwnerEnded': 'O morador encerrou a chamada.',
      'visitor.errCommEnded': 'A comunicação foi encerrada.',
      'visitor.errCallEnded': 'A chamada foi encerrada.',
      'visitor.errVideoLost': 'A conexão de vídeo caiu. Toque a campainha novamente.',
      'visitor.errNoAnswer': 'O morador não respondeu no momento. Você pode tocar novamente.',
      'visitor.errNetwork': 'Erro de rede ao conectar à campainha. Verifique seu sinal e tente de novo.',
      'visitor.errConnect': 'Não foi possível conectar ao porteiro. Toque no botão para tentar novamente.',

      'owner.statusIdle': 'Sistema em espera',
      'owner.statusConnecting': 'Conectando ao servidor...',
      'owner.statusOnline': 'Online — Aguardando visitas',
      'owner.statusRinging': 'Alguém está tocando a campainha!',
      'owner.statusVisitor': 'Visitante na porta!',
      'owner.statusReconnecting': 'Reconectando...',
      'owner.statusIdBusy': 'ID ocupado temporariamente',
      'owner.statusConnErr': 'Erro de conexão',
      'owner.title': 'Painel do Morador',
      'owner.subtitle': 'Porteiro unidirecional. Você vê o visitante, mas sua câmera nunca é compartilhada.',
      'owner.setupTitle': 'Ative o porteiro',
      'owner.setupDesc': 'Toque no botão para ativar o som da campainha, vibração e receber chamadas da porta.',
      'owner.btnActivate': 'Ativar Sistema e Som',
      'owner.btnCreateQr': 'Criar / Imprimir Cartaz QR',
      'owner.btnHistory': 'Histórico de Visitas',
      'owner.btnScanOther': 'Escanear QR de outra porta',
      'owner.btnShareApp': 'Compartilhar App',
      'owner.standbyTitle': 'Porteiro ativo',
      'owner.standbyWaiting': 'Aguardando alguém escanear o QR Code e tocar a campainha.',
      'owner.standbyReady': 'Pronto. Quando alguém escanear o QR e tocar, vai tocar aqui.',
      'owner.uniqueIdLabel': 'ID único:',
      'owner.btnTestRing': 'Testar toque',
      'owner.btnCopyQrLink': 'Copiar link QR',
      'owner.btnQrAndAddress': 'Cartaz QR e Endereço',
      'owner.copiedLink': 'Link copiado!',
      'owner.promptCopyLink': 'Copie este link para gerar o QR Code da sua porta:',
      'owner.errPeerLib': 'Não foi possível carregar o PeerJS. Verifique sua conexão.',
      'owner.errIdBusy': 'O ID do porteiro está ocupado (talvez haja outra aba aberta). Tentando em 4 segundos...',
      'owner.errServer': 'Erro de conexão com o servidor. Verifique a internet; reconectando...',
      'owner.footer': 'Mantenha este app aberto para alertas imediatos. Você pode instalá-lo pelo menu do navegador ("Adicionar à tela inicial").',
      'owner.btnCheckUpdates': 'Buscar atualizações',
      'owner.checkingUpdates': 'Limpando cache e atualizando...',

      'ntfy.badge': '2º PLANO',
      'ntfy.title': 'Receba a campainha com o celular bloqueado',
      'ntfy.channelLabel': 'Código do Canal (ID da sua casa)',
      'ntfy.btnCopy': 'Copiar',
      'ntfy.copied': 'Copiado!',
      'ntfy.promptCopyChannel': 'Copie seu Código do Canal para colar no app ntfy:',
      'ntfy.step1': 'Instale o app gratuito <strong>ntfy</strong> no seu celular (Google Play e App Store).',
      'ntfy.step2': 'Abra o <strong>ntfy</strong>, toque em <strong>+</strong> (Inscrever-se) e cole este <strong>Código do Canal</strong>. Você receberá um alerta urgente mesmo com o app fechado.',
      'ntfy.btnTest': 'Enviar notificação de teste para ntfy',
      'ntfy.testing': 'Enviando alerta de teste...',
      'ntfy.testOk': 'Notificação enviada! Confira seu app ntfy',
      'ntfy.testFail': 'Não foi possível enviar (verifique a internet)',
      'ntfy.alertTitle': 'Campainha na sua porta!',
      'ntfy.alertBodyAddr': 'Alguém está tocando a campainha em {{addr}}. Toque para abrir a câmera ao vivo.',
      'ntfy.alertBodyGeneric': 'Alguém está tocando a campainha na sua porta. Toque para abrir a câmera ao vivo.',
      'ntfy.courierAlertTitle': 'Chegou sua entrega: {{courier}}!',
      'ntfy.courierAlertBodyAddr': 'Entregador ({{courier}}) em {{addr}}. Toque para abrir a câmera ao vivo.',
      'ntfy.courierAlertBodyGeneric': 'Entregador ({{courier}}) na sua porta. Toque para abrir a câmera ao vivo.',
      'ntfy.testTitle': 'Teste do Porteiro Inteligente',
      'ntfy.testBody': 'Tudo pronto! Você receberá alertas urgentes aqui mesmo com o app fechado ou a tela bloqueada.',

      'plans.kicker': 'PLANO DO SERVIÇO',
      'plans.chooseTitle': 'Escolha seu plano',
      'plans.freeLabel': 'Grátis',
      'plans.freePrice': 'Grátis ($ 0)',
      'plans.midBadge': 'FOTO AUTO',
      'plans.proBadge': 'FULL',
      'plans.mostPopular': 'MAIS ESCOLHIDO',
      'plans.basicName': 'Básico',
      'plans.basicPill': 'BÁSICO',
      'plans.basicFeat1': 'Campainha ao vivo com toque forte',
      'plans.basicFeat2': 'Vídeo unidirecional (sua câmera fica oculta)',
      'plans.basicFeat3': 'Walkie-talkie e respostas rápidas',
      'plans.intermedioName': 'Intermediário',
      'plans.intermedioPill': 'INTERMEDIÁRIO',
      'plans.intermedioFeat1': 'Tudo do Plano Básico',
      'plans.intermedioFeat2': 'Foto automática JPEG após 2 segundos',
      'plans.intermedioFeat3': 'Histórico de visitas por 30 dias',
      'plans.premiumName': 'Premium',
      'plans.premiumPill': 'PREMIUM',
      'plans.premiumFeat1': 'Tudo do Plano Intermediário',
      'plans.premiumFeat2': 'Vídeo automático de 8 segundos por visita',
      'plans.premiumFeat3': 'Download e compartilhamento no WhatsApp',
      'plans.premiumFeat4': 'Desbloqueio exclusivo de Entrega Programada (Encomendas)',
      'plans.btnActive': 'Ativo',
      'plans.btnSelectBasic': 'Selecionar',
      'plans.btnBuyIntermedio': 'Contratar Intermediário',
      'plans.btnBuyPremium': 'Contratar Premium',
      'plans.rateLiveNote': 'Cotação oficial USD/ARS: $ {{rate}} ARS (ao vivo).',
      'plans.rateFallbackNote': 'Cotação de referência USD/ARS: $ {{rate}} ARS.',

      'license.modalTitle': 'Ativar Licença',
      'license.selectedPlanLabel': 'Plano escolhido',
      'license.amountLabel': 'Valor',
      'license.houseIdLabel': 'ID único da sua casa',
      'license.bindingNote': 'A chave de ativação é vinculada exclusivamente ao ID desta casa e não funciona em outro celular.',
      'license.btnRequestWa': 'Solicitar Chave pelo WhatsApp',
      'license.keyInputLabel': 'Já recebeu sua chave? Cole aqui:',
      'license.keyPh': 'Ex: PRM-XXXX-XXXX',
      'license.btnActivate': 'Ativar Licença',
      'license.waRequestMsg': 'Olá! Quero contratar o Plano {{plan}} do Porteiro Inteligente QR.\n• ID da minha casa: {{id}}\n• Valor: {{price}}\nPode me enviar os dados para pagamento e a chave de ativação?',
      'license.errEmpty': 'Cole sua chave de ativação para continuar.',
      'license.errInvalid': 'Chave inválida para este ID de casa ({{id}}). Confira o código digitado.',
      'license.activatedOk': 'Plano {{plan}} ativado com sucesso nesta casa!',

      'admin.modalTitle': 'Modo Administrador',
      'admin.passLabel': 'Senha mestra',
      'admin.btnEnter': 'Entrar',
      'admin.errWrongPass': 'Senha incorreta.',
      'admin.genTitle': 'Gerador de Licenças Únicas',
      'admin.clientIdLabel': 'ID de casa do cliente',
      'admin.clientPlanLabel': 'Plano a liberar',
      'admin.btnGenerate': 'Gerar Chave Única',
      'admin.generatedLabel': 'Chave gerada para este ID',
      'admin.btnCopyKey': 'Copiar Chave',
      'admin.copiedKey': 'Chave copiada!',
      'admin.btnSendWa': 'Enviar WhatsApp',
      'admin.errClientId': 'Digite um ID de casa válido (ex: timbre-abc123).',
      'admin.waSendKeyMsg': 'Obrigado por ativar seu Porteiro Inteligente QR!\n• Plano: {{plan}}\n• ID da casa: {{id}}\n• Sua Chave Única de Ativação: {{key}}\nCole esta chave no app em "{{plan}}".',
      'admin.pricesTitle': 'Ajuste de Preços Base (USD)',
      'admin.priceMidLabel': 'Intermediário (USD)',
      'admin.priceProLabel': 'Premium (USD)',
      'admin.btnSavePrices': 'Salvar Preços',
      'admin.pricesSaved': 'Preços atualizados com sucesso.',

      'poster.modalTitle': 'Cartaz QR para a porta',
      'poster.labelStreet': 'Rua',
      'poster.phStreet': 'Ex: Rua das Flores',
      'poster.labelNumber': 'Número',
      'poster.phNumber': 'Ex: 1234',
      'poster.labelFloor': 'Andar (opcional)',
      'poster.phFloor': 'Ex: 2',
      'poster.labelApt': 'Apto (opcional)',
      'poster.phApt': 'Ex: B',
      'poster.labelCity': 'Cidade / Bairro',
      'poster.phCity': 'Ex: São Paulo',
      'poster.previewPrefix': 'Exibido para o visitante: {{addr}}',
      'poster.previewEmpty': 'Preencha os campos para mostrar o endereço exato no cartaz e para o visitante.',
      'poster.topBand': 'PORTEIRO INTELIGENTE',
      'poster.defaultTitle': 'Campainha da Porta',
      'poster.cta': 'ESCANEIE O QR CODE PARA TOCAR A CAMPAINHA',
      'poster.step1': 'Aponte a câmera do celular para o QR',
      'poster.step2': 'Toque no botão CAMPAINHA e permita a câmera',
      'poster.step3': 'Aguarde olhando para a tela',
      'poster.btnDownload': 'Baixar Cartaz',

      'help.btnOpen': '❓ Como funciona?',
      'help.modalTitle': 'Como funciona?',
      'help.intro': 'Em 3 passos simples seu porteiro inteligente já funciona:',
      'help.step1Title': 'Cole o QR na sua porta',
      'help.step1Text': 'Toque em "Criar / Imprimir Cartaz QR", digite seu endereço, imprima e cole do lado de fora.',
      'help.step2Title': 'Ative seu celular',
      'help.step2Text': 'Toque em "Ativar Sistema e Som" para receber chamadas (e ative os alertas em 2º plano para tocar com a tela bloqueada).',
      'help.step3Title': 'Atenda sem ser visto',
      'help.step3Text': 'Quando tocarem, você verá ao vivo quem é. Segure o microfone para falar ou toque em uma resposta rápida.',
      'help.installAndroid': '<strong>📲 Android:</strong> abra no Chrome → menu (⋮) → <strong>"Adicionar à tela inicial"</strong>.',
      'help.installIphone': '<strong>🍎 iPhone:</strong> abra no Safari → Compartilhar (⬆️) → <strong>"Adicionar à Tela de Início"</strong>.',
      'help.btnGotIt': 'Entendi, começar!',

      'beta.gateTitle': '🔒 Acesso Privado - Versão de Teste (30 dias)',
      'beta.gateDesc': 'Digite seu Código de Convite pessoal para liberar o painel com todos os recursos do Plano Premium grátis por 30 dias.',
      'beta.expiredTitle': '⏳ Período de teste encerrado',
      'beta.expiredMsg': '⏳ Seu mês de teste gratuito terminou. Muito obrigado pelo seu retorno! Entre em contato para ativar sua licença definitiva.',
      'beta.btnContactWa': 'Falar pelo WhatsApp',
      'beta.contactWaMsg': 'Olá! Meu mês de teste gratuito do Porteiro Inteligente QR terminou (ID: {{id}}). Quero ativar minha licença definitiva!',
      'beta.inputLabel': 'Código de Convite',
      'beta.inputLabelExpired': 'Digite sua Licença Definitiva ou código VIP',
      'beta.inputPh': 'Ex: SDB-0000',
      'beta.btnUnlock': 'Desbloquear Acesso',
      'beta.errInvalid': 'Código de convite inválido. Solicite seu código pessoal para acessar.',
      'beta.errAlreadyExpired': 'Este código de teste já completou os 30 dias. Entre em contato para ativar sua licença definitiva.',
      'beta.bannerPlural': 'Teste Beta ativo: restam {{days}} dias',
      'beta.bannerSingular': 'Teste Beta ativo: resta 1 dia',
      'poster.btnPrint': 'Imprimir',
      'poster.btnCopyUrl': 'Copiar link do QR',
      'poster.qrOffline': 'Conecte-se à internet para gerar o QR',

      'scanner.title': 'Escanear QR de outra porta',
      'scanner.starting': 'Iniciando câmera traseira...',
      'scanner.pointCamera': 'Aponte a câmera traseira para o QR Code da porta.',
      'scanner.btnCancel': 'Cancelar',
      'scanner.errHttps': 'É necessário HTTPS para abrir a câmera do leitor.',
      'scanner.errNoCam': 'Não foi possível iniciar a câmera.',
      'scanner.errLib': 'Não foi possível carregar o leitor QR (html5-qrcode). Verifique sua internet.',
      'scanner.errUnavailable': 'Leitor QR indisponível.',
      'scanner.errInvalidQr': 'O QR Code escaneado não é um link de porteiro válido.',
      'scanner.detected': 'QR Code detectado! Abrindo campainha...',
      'scanner.errPerm': 'Permita o acesso à câmera para escanear QR Codes.',
      'scanner.errAccess': 'Não foi possível acessar a câmera.',

      'share.whatsappMsg': 'Conheça este Porteiro Inteligente com QR Code para sua casa! É grátis, funciona no celular e cria seu próprio cartaz QR privado. Abra e instale aqui: {{url}}',

      'history.title': 'Histórico de Visitas',
      'history.noticeBasic': 'Plano atual: Básico (sem captura automática). Contrate Intermediário ou Premium em "Plano do Serviço".',
      'history.noticeActive': 'Plano ativo: {{plan}} — as capturas são salvas automaticamente neste dispositivo.',
      'history.empty': 'Ainda não há visitas registradas. Com Plano Intermediário ou Premium, as visitas serão salvas aqui automaticamente.',
      'history.btnClearAll': 'Limpar todo o histórico',
      'history.confirmClear': 'Deseja excluir todas as fotos e vídeos do Histórico de Visitas?',
      'history.tagPhoto': 'FOTO',
      'history.tagVideo': 'VÍDEO',
      'history.btnDlPhoto': 'Baixar Foto',
      'history.btnDlVideo': 'Baixar Vídeo',
      'history.btnDelete': 'Excluir registro',
      'history.timeSuffix': '',

      'call.visitorAtDoor': 'Visitante na porta',
      'call.ringingLabel': 'Campainha tocando!',
      'call.liveLabel': 'Ao vivo — Visitante na porta',
      'call.btnHangup': 'Encerrar',
      'call.btnSilence': 'Silenciar toque',
      'call.quick1': 'Já estou saindo!',
      'call.quick2': 'Um momento por favor',
      'call.quick3': 'Pode deixar na porta',
      'call.quick4': 'Já vou abrir',
      'call.pttHold': 'Segure para falar',
      'call.pttTalking': 'Falando... (solte para parar)',
      'call.privacyNote': 'Sua câmera nunca é ativada — o visitante não pode ver você.',
      'call.toastMicNeeded': 'Permita o acesso ao microfone para falar',
      'call.toastTapAudio': 'Toque na tela ou em "Silenciar toque" para ativar o áudio do visitante',
      'call.toastAudioOn': 'Áudio do visitante ativado',
      'call.toastSent': 'Enviado: "{{text}}"',
      'call.toastWaitData': 'Aguardando conexão de dados do visitante...',
      'call.toastPhotoSaved': 'Foto da visita salva automaticamente',
      'call.toastVideoSaved': 'Vídeo (8s) salvo no Histórico',
      'call.courierAtDoor': '📦 Entrega: {{courier}}',

      'delivery.visitorSectionTitle': '📦 Trazendo uma entrega? Toque na transportadora:',
      'delivery.confirmedTitle': 'Entrega confirmada para este endereço',
      'delivery.codeDisplayLabel': 'Código / Senha de entrega',
      'delivery.instructionDisplayLabel': 'Instrução do morador',
      'delivery.expectedCourierTag': 'Entrega aguardada: {{courier}}',
      'delivery.callingCourierSub': 'Avisando ao morador que chegou a entrega ({{courier}})...',
      'delivery.premiumBadge': 'EXCLUSIVO PREMIUM',
      'delivery.panelTitle': '📦 Entrega Programada (Encomendas)',
      'delivery.activePill': 'ATIVA',
      'delivery.lockedMsg': 'Disponível exclusivamente no Plano Premium. Contrate o Plano Premium acima para exibir seu código automaticamente ao entregador.',
      'delivery.toggleLabel': 'Estou esperando uma encomenda',
      'delivery.courierLabel': 'Transportadora',
      'delivery.codeLabel': 'Código de entrega / PIN ou Nº de rastreio',
      'delivery.codePh': 'Ex: 4829',
      'delivery.instructionLabel': 'Instrução para o entregador',
      'delivery.instructionPh': 'Ex: Pode deixar no portão, obrigado!',
      'delivery.btnClear': 'Limpar dados de entrega',
      'delivery.clearedFeedback': 'Dados de entrega apagados'
    }
  };

  let currentLang = detectInitialLang();
  const listeners = [];

  function detectInitialLang() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && SUPPORTED.includes(saved)) {
        return saved;
      }
    } catch (_) {}

    const navLang = String(
      (navigator.languages && navigator.languages[0]) || navigator.language || ''
    ).toLowerCase();

    if (navLang.startsWith('es')) return 'es';
    if (navLang.startsWith('pt')) return 'pt';
    if (navLang.startsWith('en')) return 'en';
    return 'en'; // Inglés por defecto para cualquier otro idioma
  }

  function t(key, vars) {
    const table = DICT[currentLang] || DICT.en;
    let text = Object.prototype.hasOwnProperty.call(table, key)
      ? table[key]
      : (DICT.en[key] || key);

    if (vars && typeof vars === 'object') {
      Object.keys(vars).forEach((k) => {
        text = text.split(`{{${k}}}`).join(String(vars[k]));
      });
    }
    return text;
  }

  function applyDomTranslations() {
    document.documentElement.lang = currentLang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (key) el.innerHTML = t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    document.querySelectorAll('[data-reply-key]').forEach((btn) => {
      const key = btn.getAttribute('data-reply-key');
      if (!key) return;
      const translated = t(key);
      btn.textContent = translated;
      btn.setAttribute('data-reply', translated);
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      const isActive = btn.getAttribute('data-lang') === currentLang;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function setLang(lang) {
    if (!SUPPORTED.includes(lang)) return;
    currentLang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch (_) {}
    applyDomTranslations();
    listeners.forEach((cb) => {
      try { cb(currentLang); } catch (_) {}
    });
  }

  function initSwitcher() {
    applyDomTranslations();
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.getAttribute('data-lang');
        if (lang) setLang(lang);
      });
    });
  }

  function onChange(cb) {
    if (typeof cb === 'function') listeners.push(cb);
  }

  return {
    t,
    setLang,
    initSwitcher,
    onChange,
    get lang() {
      return currentLang;
    },
    get locale() {
      return LOCALES[currentLang] || 'en-US';
    }
  };
})();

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
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.02);
    } catch (_) {}
  }

  function playBellTone(freq, startOffset, duration, volume) {
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const compressor = ctx.createDynamicsCompressor();
    compressor.connect(ctx.destination);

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

  function playDoorbellChime() {
    ensureContext();
    playBellTone(783.99, 0.0, 0.85, 0.9);
    playBellTone(622.25, 0.42, 1.15, 0.9);
  }

  function playNotificationPing() {
    ensureContext();
    playBellTone(587.33, 0.0, 0.3, 0.35);
    playBellTone(880.0, 0.14, 0.45, 0.35);
  }

  function vibratePattern(pattern) {
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (_) {}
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
async function sendNtfyDoorbellAlert(topicId, addressLine, isTest, courierName) {
  if (!topicId) return false;
  const panelUrl = new URL('./panel.html?autostart=1', window.location.href).href;
  const endpoint = `https://ntfy.sh/${encodeURIComponent(topicId)}`;

  const cleanCourier = String(courierName || '').trim();
  const safeCourierHeader = cleanCourier.replace(/[^\x20-\xFF]/g, '');

  let title;
  let body;
  let tags;

  if (isTest) {
    title = I18n.t('ntfy.testTitle');
    body = I18n.t('ntfy.testBody');
    tags = 'white_check_mark,bell';
  } else if (cleanCourier) {
    title = I18n.t('ntfy.courierAlertTitle', { courier: safeCourierHeader || cleanCourier });
    body = addressLine
      ? I18n.t('ntfy.courierAlertBodyAddr', { courier: cleanCourier, addr: addressLine })
      : I18n.t('ntfy.courierAlertBodyGeneric', { courier: cleanCourier });
    tags = 'package,bell';
  } else {
    title = I18n.t('ntfy.alertTitle');
    body = addressLine
      ? I18n.t('ntfy.alertBodyAddr', { addr: addressLine })
      : I18n.t('ntfy.alertBodyGeneric');
    tags = 'bell,rotating_light';
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Title': title,
        'Priority': isTest ? 'high' : 'urgent',
        'Tags': tags,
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
   COTIZACIÓN OFICIAL BCRA (dolarapi.com) Y PRECIOS EDITABLES EN USD
   ========================================================================== */
const PricingHelper = (() => {
  const DOLAR_API_URL = 'https://dolarapi.com/v1/dolares/oficial';
  const DEFAULT_PRICES = { intermedio: 5, premium: 10 };
  const FALLBACK_RATE = 1650;

  let currentRate = FALLBACK_RATE;
  let rateIsLive = false;

  function getUsdPrices() {
    try {
      const saved = localStorage.getItem(PRICES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const intermedio = Number(parsed.intermedio);
        const premium = Number(parsed.premium);
        return {
          intermedio: Number.isFinite(intermedio) && intermedio > 0 ? intermedio : DEFAULT_PRICES.intermedio,
          premium: Number.isFinite(premium) && premium > 0 ? premium : DEFAULT_PRICES.premium
        };
      }
    } catch (_) {}
    return { ...DEFAULT_PRICES };
  }

  function saveUsdPrices(intermedioUsd, premiumUsd) {
    const mid = Math.max(1, Number(intermedioUsd) || DEFAULT_PRICES.intermedio);
    const pro = Math.max(1, Number(premiumUsd) || DEFAULT_PRICES.premium);
    const payload = { intermedio: mid, premium: pro };
    try {
      localStorage.setItem(PRICES_STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {}
    return payload;
  }

  async function fetchOfficialRate() {
    try {
      const res = await fetch(DOLAR_API_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const rate = Number(data && (data.venta || data.compra));
      if (Number.isFinite(rate) && rate > 100) {
        currentRate = rate;
        rateIsLive = true;
        return { rate: currentRate, isLive: true };
      }
    } catch (err) {
      console.warn('Usando cotización oficial de respaldo:', err);
    }
    currentRate = FALLBACK_RATE;
    rateIsLive = false;
    return { rate: currentRate, isLive: false };
  }

  function formatUsdNumber(value) {
    return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.00$/, '');
  }

  function formatArsNumber(value) {
    return Math.round(value).toLocaleString('es-AR');
  }

  function formatPlanPrice(planId, lang) {
    const activeLang = lang || I18n.lang;
    if (planId === 'basic') {
      return I18n.t('plans.freePrice');
    }

    const prices = getUsdPrices();
    const usd = planId === 'premium' ? prices.premium : prices.intermedio;
    const usdStr = formatUsdNumber(usd);

    if (activeLang === 'es') {
      const ars = formatArsNumber(usd * currentRate);
      return `$ ${ars} ARS / mes (US$ ${usdStr})`;
    }
    return `US$ ${usdStr} / mo`;
  }

  return {
    getUsdPrices,
    saveUsdPrices,
    fetchOfficialRate,
    formatPlanPrice,
    formatArsNumber,
    get rate() {
      return currentRate;
    },
    get isLive() {
      return rateIsLive;
    }
  };
})();

/* ==========================================================================
   SISTEMA DE PLANES Y LICENCIAS ÚNICAS VINCULADAS AL ID DE CASA
   ========================================================================== */
const PlanHelper = (() => {
  const LICENSE_SECRET = 'PVQR-BCRA-SECRET-9472';
  const ADMIN_MASTER_PASS = 'admin1234';

  const PLAN_META = {
    basic: {
      id: 'basic',
      nameKey: 'plans.basicName',
      pillKey: 'plans.basicPill',
      pillClass: 'plan-basic',
      photo: false,
      video: false,
      delivery: false,
      retentionDays: 0
    },
    intermedio: {
      id: 'intermedio',
      nameKey: 'plans.intermedioName',
      pillKey: 'plans.intermedioPill',
      pillClass: 'plan-intermedio',
      photo: true,
      video: false,
      delivery: false,
      retentionDays: 30
    },
    premium: {
      id: 'premium',
      nameKey: 'plans.premiumName',
      pillKey: 'plans.premiumPill',
      pillClass: 'plan-premium',
      photo: true,
      video: true,
      delivery: true,
      retentionDays: 365
    }
  };

  function hashFnv1a(str, seed) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function generateLicenseKey(houseId, planId) {
    const cleanId = String(houseId || '').trim().toLowerCase();
    const cleanPlan = planId === 'premium' ? 'premium' : 'intermedio';
    if (!cleanId) return '';

    const part1Hash = hashFnv1a(`${LICENSE_SECRET}|${cleanId}|${cleanPlan}`, 0x811c9dc5);
    const part2Hash = hashFnv1a(`${cleanPlan}#${cleanId}#${LICENSE_SECRET}#V2`, 0x9e3779b1);

    const seg1 = (part1Hash % 1679616).toString(36).toUpperCase().padStart(4, '0');
    const seg2 = (part2Hash % 1679616).toString(36).toUpperCase().padStart(4, '0');
    const prefix = cleanPlan === 'premium' ? 'PRM' : 'INT';
    return `${prefix}-${seg1}-${seg2}`;
  }

  function mapLegacyPlanId(saved) {
    if (saved === 'photo') return 'intermedio';
    if (saved === 'video' || saved === 'full') return 'premium';
    if (PLAN_META[saved]) return saved;
    return 'basic';
  }

  function resolvePlan(id) {
    const meta = PLAN_META[mapLegacyPlanId(id)] || PLAN_META.basic;
    return {
      id: meta.id,
      name: I18n.t(meta.nameKey),
      pill: I18n.t(meta.pillKey),
      pillClass: meta.pillClass,
      photo: meta.photo,
      video: meta.video,
      delivery: meta.delivery,
      retentionDays: meta.retentionDays
    };
  }

  function getCurrentPlan() {
    try {
      const saved = localStorage.getItem(PLAN_STORAGE_KEY);
      if (saved) {
        return resolvePlan(saved);
      }
    } catch (_) {}
    return resolvePlan('basic');
  }

  function setPlan(planId) {
    const normalized = mapLegacyPlanId(planId);
    try {
      localStorage.setItem(PLAN_STORAGE_KEY, normalized);
    } catch (_) {}
    return resolvePlan(normalized);
  }

  function verifyAndActivateLicense(rawKey, houseId) {
    const key = String(rawKey || '').trim().toUpperCase();
    const cleanId = String(houseId || '').trim();
    if (!key) {
      return { ok: false, message: I18n.t('license.errEmpty') };
    }

    const expectedPremium = generateLicenseKey(cleanId, 'premium');
    const expectedIntermedio = generateLicenseKey(cleanId, 'intermedio');

    if (key === expectedPremium) {
      const plan = setPlan('premium');
      return {
        ok: true,
        plan,
        message: I18n.t('license.activatedOk', { plan: plan.name })
      };
    }

    if (key === expectedIntermedio) {
      const plan = setPlan('intermedio');
      return {
        ok: true,
        plan,
        message: I18n.t('license.activatedOk', { plan: plan.name })
      };
    }

    return {
      ok: false,
      message: I18n.t('license.errInvalid', { id: cleanId })
    };
  }

  function checkAdminPassword(pass) {
    return String(pass || '').trim() === ADMIN_MASTER_PASS;
  }

  return {
    getCurrentPlan,
    setPlan,
    generateLicenseKey,
    verifyAndActivateLicense,
    checkAdminPassword
  };
})();

/* ==========================================================================
   ACCESO BETA PRIVADO (15 CÓDIGOS DE 30 DÍAS + CÓDIGO MAESTRO VIP)
   ========================================================================== */
const BetaGateHelper = (() => {
  const BETA_DURATION_DAYS = 30;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const BETA_DURATION_MS = BETA_DURATION_DAYS * DAY_MS;
  const VIP_CODE = 'MARIANO-VIP';
  const BETA_CODES = new Set([
    'SDB-8492', 'SDB-3710', 'SDB-9254', 'SDB-1608', 'SDB-5381',
    'SDB-7049', 'SDB-2916', 'SDB-6435', 'SDB-4827', 'SDB-9513',
    'SDB-3174', 'SDB-8062', 'SDB-5790', 'SDB-2468', 'SDB-6931'
  ]);

  function loadRecord() {
    try {
      const raw = localStorage.getItem(BETA_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function saveRecord(record) {
    try {
      localStorage.setItem(BETA_STORAGE_KEY, JSON.stringify(record));
    } catch (_) {}
    return record;
  }

  function getStatus(nowTs) {
    const now = typeof nowTs === 'number' ? nowTs : Date.now();
    const rec = loadRecord();
    if (!rec || !rec.code) {
      return { state: 'locked', isBetaMode: false, isVip: false, daysLeft: 0 };
    }

    if (rec.isVip || rec.code === VIP_CODE) {
      return { state: 'vip', isBetaMode: false, isVip: true, daysLeft: Infinity, code: rec.code };
    }

    if (rec.isPermanentLicense) {
      return { state: 'licensed', isBetaMode: false, isVip: false, daysLeft: Infinity, code: rec.code };
    }

    // Revocar automáticamente cualquier código anterior que ya no esté en la lista vigente
    if (!BETA_CODES.has(String(rec.code).trim().toUpperCase())) {
      return { state: 'locked', isBetaMode: false, isVip: false, daysLeft: 0 };
    }

    const activatedAt = Number(rec.activatedAt || 0);
    const remainingMs = (activatedAt + BETA_DURATION_MS) - now;
    if (remainingMs <= 0) {
      return { state: 'expired', isBetaMode: true, isVip: false, daysLeft: 0, code: rec.code };
    }

    const daysLeft = Math.max(1, Math.ceil(remainingMs / DAY_MS));
    return { state: 'beta_active', isBetaMode: true, isVip: false, daysLeft, code: rec.code };
  }

  function redeemCode(rawCode, houseId, nowTs) {
    const now = typeof nowTs === 'number' ? nowTs : Date.now();
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      return { ok: false, message: I18n.t('beta.errInvalid') };
    }

    // 1) Código maestro sin vencimiento
    if (code === VIP_CODE) {
      saveRecord({ code: VIP_CODE, activatedAt: now, isVip: true });
      PlanHelper.setPlan('premium');
      return { ok: true, mode: 'vip' };
    }

    // 2) Uno de los 15 códigos Beta individuales de 30 días
    if (BETA_CODES.has(code)) {
      const existing = loadRecord();
      if (existing && existing.code === code && !existing.isVip) {
        const remaining = (Number(existing.activatedAt || 0) + BETA_DURATION_MS) - now;
        if (remaining <= 0) {
          return { ok: false, message: I18n.t('beta.errAlreadyExpired') };
        }
      }
      saveRecord({ code, activatedAt: now, isVip: false });
      // Regalo: habilita automáticamente Plan Premium completo durante los 30 días
      PlanHelper.setPlan('premium');
      return { ok: true, mode: 'beta' };
    }

    // 3) Si el usuario ya recibió una Licencia Única definitiva para su casaId, también desbloquea
    if (houseId) {
      const lic = PlanHelper.verifyAndActivateLicense(code, houseId);
      if (lic.ok) {
        saveRecord({ code, activatedAt: now, isVip: false, isPermanentLicense: true });
        return { ok: true, mode: 'licensed', plan: lic.plan };
      }
    }

    return { ok: false, message: I18n.t('beta.errInvalid') };
  }

  function markPermanentLicense(rawKey) {
    const existing = loadRecord();
    if (existing && existing.isVip) return existing;
    return saveRecord({
      code: String(rawKey || 'LICENSE').trim().toUpperCase(),
      activatedAt: Date.now(),
      isVip: false,
      isPermanentLicense: true
    });
  }

  return {
    BETA_CODES,
    VIP_CODE,
    BETA_DURATION_DAYS,
    getStatus,
    redeemCode,
    markPermanentLicense
  };
})();

/* ==========================================================================
   ENTREGA PROGRAMADA / PAQUETERÍA DINÁMICA POR IDIOMA (EXCLUSIVO PREMIUM)
   ========================================================================== */
const DeliveryHelper = (() => {
  const COURIERS_BY_LANG = {
    es: [
      { id: 'mercadolibre', name: 'Mercado Libre', brandClass: 'courier-mercadolibre', icon: '🤝' },
      { id: 'amazon', name: 'Amazon', brandClass: 'courier-amazon', icon: '📦' },
      { id: 'correoargentino', name: 'Correo Argentino', brandClass: 'courier-correoargentino', icon: '✉️' },
      { id: 'andreani', name: 'Andreani', brandClass: 'courier-andreani', icon: '🚚' },
      { id: 'other', name: 'Otro Courier / Envío', brandClass: 'courier-other', icon: '📬' }
    ],
    en: [
      { id: 'amazon', name: 'Amazon', brandClass: 'courier-amazon', icon: '📦' },
      { id: 'ups', name: 'UPS', brandClass: 'courier-ups', icon: '🛡️' },
      { id: 'fedex', name: 'FedEx', brandClass: 'courier-fedex', icon: '⚡' },
      { id: 'uspsdhl', name: 'USPS / DHL', brandClass: 'courier-uspsdhl', icon: '✈️' },
      { id: 'other', name: 'Other Courier', brandClass: 'courier-other', icon: '🚚' }
    ],
    pt: [
      { id: 'mercadolivre', name: 'Mercado Livre', brandClass: 'courier-mercadolivre', icon: '🤝' },
      { id: 'amazon', name: 'Amazon', brandClass: 'courier-amazon', icon: '📦' },
      { id: 'correios', name: 'Correios', brandClass: 'courier-correios', icon: '✉️' },
      { id: 'loggijadlog', name: 'Loggi / Jadlog', brandClass: 'courier-loggijadlog', icon: '🚚' },
      { id: 'other', name: 'Outro Entregador', brandClass: 'courier-other', icon: '📬' }
    ]
  };

  function getCouriers(lang) {
    const active = lang || I18n.lang;
    return COURIERS_BY_LANG[active] || COURIERS_BY_LANG.en;
  }

  function normalize(raw) {
    const src = raw || {};
    return {
      enabled: Boolean(src.enabled),
      courierId: String(src.courierId || '').trim(),
      courierName: String(src.courierName || '').trim(),
      code: String(src.code || '').trim(),
      instruction: String(src.instruction || '').trim()
    };
  }

  function load() {
    try {
      const saved = localStorage.getItem(DELIVERY_STORAGE_KEY);
      if (!saved) return normalize({});
      return normalize(JSON.parse(saved));
    } catch (_) {
      return normalize({});
    }
  }

  function save(raw) {
    const data = normalize(raw);
    try {
      localStorage.setItem(DELIVERY_STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
    return data;
  }

  function clear() {
    return save({
      enabled: false,
      courierId: '',
      courierName: '',
      code: '',
      instruction: ''
    });
  }

  function isPremiumActive() {
    return PlanHelper.getCurrentPlan().id === 'premium';
  }

  function getActivePayload() {
    if (!isPremiumActive()) return null;
    const data = load();
    if (!data.enabled) return null;
    return data;
  }

  return {
    getCouriers,
    load,
    save,
    clear,
    isPremiumActive,
    getActivePayload
  };
})();

/* ==========================================================================
   HISTORIAL DE VISITAS EN INDEXEDDB (SOPORTA FOTOS Y VIDEOS GRANDES)
   ========================================================================== */
const VisitHistoryDB = (() => {
  const DB_NAME = 'portero_qr_visits_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'visits';
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB unavailable.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open error.'));
    });
    return dbPromise;
  }

  async function addVisit(record) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).add(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getVisit(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function updateVisit(record) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getAllVisits() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result) ? req.result : [];
        items.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteVisit(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function clearAll() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  return {
    addVisit,
    getVisit,
    updateVisit,
    getAllVisits,
    deleteVisit,
    clearAll
  };
})();

function pickSupportedVideoMimeType() {
  if (typeof window.MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4'
  ];
  for (const mime of candidates) {
    try {
      if (window.MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch (_) {}
  }
  return '';
}

function captureVideoFrameAsJpeg(videoEl) {
  return new Promise((resolve) => {
    if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
      resolve(null);
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoEl.videoWidth;
      canvas.height = videoEl.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => resolve(blob || null), 'image/jpeg', 0.88);
    } catch (err) {
      console.warn('Error al capturar foto desde video:', err);
      resolve(null);
    }
  });
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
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
    const numPrefix = I18n.t('addr.numPrefix');
    const floorWord = I18n.t('addr.floor');
    const aptWord = I18n.t('addr.apt');

    let streetLine = '';
    if (a.calle && a.num) {
      streetLine = `${a.calle} ${numPrefix} ${a.num}`;
    } else if (a.calle) {
      streetLine = a.calle;
    } else if (a.num) {
      streetLine = `${numPrefix} ${a.num}`;
    }

    const unitParts = [];
    if (a.piso) unitParts.push(`${floorWord} ${a.piso}`);
    if (a.depto) unitParts.push(`${aptWord} ${a.depto}`);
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
    ctx.font = `600 ${Math.round(size * 0.06)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(I18n.t('poster.qrOffline'), x + size / 2, y + size / 2);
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

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const pad = 36;
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 40);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1e3a8a';
  ctx.stroke();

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
  drawFittedText(ctx, I18n.t('poster.topBand'), W / 2, pad + bandHeight / 2 + 2, W - 160, 44, 30, '900');

  // Bloque de dirección arriba del QR
  let cursorY = pad + bandHeight + 82;
  const maxTextWidth = W - 160;

  const mainTitle = parts.streetLine || I18n.t('poster.defaultTitle');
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

  // Bloque inferior de instrucciones traducido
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
  drawFittedText(ctx, I18n.t('poster.cta'), W / 2, footerTop + 68, W - 160, 36, 24, '900');

  const steps = [
    I18n.t('poster.step1'),
    I18n.t('poster.step2'),
    I18n.t('poster.step3')
  ];
  const circleX = pad + 102;
  const textX = pad + 150;
  const maxStepW = W - pad * 2 - 200;

  steps.forEach((line, idx) => {
    const rowY = footerTop + 148 + idx * 70;

    // Círculo azul numerado grande (1, 2, 3)
    ctx.beginPath();
    ctx.arc(circleX, rowY, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#1d4ed8';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(idx + 1), circleX, rowY + 1);

    // Texto grande y en negrita legible desde lejos
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'left';
    let fontSize = 36;
    while (fontSize > 24) {
      ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
      if (ctx.measureText(line).width <= maxStepW) break;
      fontSize -= 2;
    }
    ctx.fillText(line, textX, rowY + 2);
  });

  ctx.restore();

  const slug = parts.streetLine
    ? parts.streetLine
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    : 'door';

  const link = document.createElement('a');
  link.download = `qr-doorbell-${slug || 'door'}.png`;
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
  const courierGrid = document.getElementById('visitor-courier-grid');
  const deliveryCard = document.getElementById('visitor-delivery-card');
  const deliveryCourierTag = document.getElementById('visitor-delivery-courier-tag');
  const deliveryCodeBox = document.getElementById('visitor-delivery-code-box');
  const deliveryCodeText = document.getElementById('visitor-delivery-code');
  const deliveryInstructionBox = document.getElementById('visitor-delivery-instruction-box');
  const deliveryInstructionText = document.getElementById('visitor-delivery-instruction');

  const targetOwnerId = OwnerIdHelper.readTargetIdFromUrl();
  const urlAddress = AddressHelper.readFromUrl();

  let peer = null;
  let localStream = null;
  let mediaCall = null;
  let dataConn = null;
  let ownerAudioCall = null;
  let isCalling = false;
  let isConnectedToOwner = false;
  let retryTimer = null;
  let retryCount = 0;
  let selectedCourier = null;
  let receivedDeliveryData = null;
  const MAX_CONNECT_RETRIES = 20;

  let currentBadgeKey = 'visitor.badgeIdle';
  let currentSubtitleKey = 'visitor.subtitleIdle';
  let currentCallingTitleKey = 'visitor.callingTitle';
  let currentCallingSubKey = 'visitor.callingSubKeepOpen';
  let currentCallingSubVars = null;
  let currentErrorKey = '';

  function renderVisitorCourierGrid() {
    if (!courierGrid) return;
    courierGrid.innerHTML = '';
    const couriers = DeliveryHelper.getCouriers(I18n.lang);
    couriers.forEach((courier) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn-courier ${courier.brandClass}`;
      btn.disabled = !targetOwnerId || isCalling;

      const iconSpan = document.createElement('span');
      iconSpan.className = 'courier-icon-badge';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = courier.icon;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = courier.name;

      btn.appendChild(iconSpan);
      btn.appendChild(nameSpan);
      btn.addEventListener('click', () => startRinging(courier));
      courierGrid.appendChild(btn);
    });
  }

  function renderConfirmedDeliveryCard(delivery) {
    if (!delivery || !delivery.enabled || !selectedCourier) {
      hideElement(deliveryCard);
      return;
    }

    receivedDeliveryData = delivery;

    if (delivery.courierName) {
      deliveryCourierTag.textContent = I18n.t('delivery.expectedCourierTag', {
        courier: delivery.courierName
      });
      showElement(deliveryCourierTag);
    } else {
      hideElement(deliveryCourierTag);
    }

    if (delivery.code) {
      deliveryCodeText.textContent = delivery.code;
      showElement(deliveryCodeBox);
    } else {
      hideElement(deliveryCodeBox);
    }

    if (delivery.instruction) {
      deliveryInstructionText.textContent = delivery.instruction;
      showElement(deliveryInstructionBox);
    } else {
      hideElement(deliveryInstructionBox);
    }

    showElement(deliveryCard);
  }

  function renderVisitorDynamicTexts() {
    const formatted = AddressHelper.formatParts(urlAddress);
    if (formatted.hasAny) {
      addressText.textContent = formatted.fullLine;
      showElement(addressBanner);
      document.title = `${I18n.t('visitor.title')} — ${formatted.fullLine}`;
    } else {
      document.title = I18n.t('page.visitorTitle');
    }

    statusBadge.textContent = I18n.t(currentBadgeKey);
    subtitle.textContent = I18n.t(currentSubtitleKey);
    callingTitle.textContent = I18n.t(currentCallingTitleKey);
    callingSub.textContent = I18n.t(currentCallingSubKey, currentCallingSubVars);
    if (currentErrorKey) {
      errorBox.textContent = I18n.t(currentErrorKey);
    }
    renderVisitorCourierGrid();
    if (receivedDeliveryData && selectedCourier) {
      renderConfirmedDeliveryCard(receivedDeliveryData);
    }
  }

  function showErrorKey(key, rawMessage) {
    currentErrorKey = key || '';
    errorBox.textContent = key ? I18n.t(key) : (rawMessage || '');
    showElement(errorBox);
  }

  function clearError() {
    currentErrorKey = '';
    errorBox.textContent = '';
    hideElement(errorBox);
  }

  function setStatus(state, badgeKey) {
    currentBadgeKey = badgeKey;
    statusDot.className = 'status-dot';
    if (state) statusDot.classList.add(state);
    statusBadge.textContent = I18n.t(badgeKey);
  }

  function setCallingTexts(titleKey, subKey, subVars) {
    currentCallingTitleKey = titleKey;
    currentCallingSubKey = subKey;
    currentCallingSubVars = subVars || null;
    callingTitle.textContent = I18n.t(titleKey);
    callingSub.textContent = I18n.t(subKey, currentCallingSubVars);
  }

  I18n.onChange(renderVisitorDynamicTexts);
  renderVisitorDynamicTexts();

  if (!targetOwnerId) {
    btnRing.disabled = true;
    setStatus('error', 'visitor.badgeNoQr');
    showErrorKey('visitor.errMissingId');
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
    hideElement(replyCard);
    void replyCard.offsetWidth;
    showElement(replyCard);
    setCallingTexts('visitor.ownerRepliedTitle', 'visitor.ownerRepliedSub');
    SoundEngine.playNotificationPing();
    SoundEngine.vibratePattern([120, 80, 120]);
  }

  function resetToIdle(noticeKey, rawNotice) {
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
    hideElement(deliveryCard);
    showElement(idleView);
    showElement(privacyFooter);
    selectedCourier = null;
    receivedDeliveryData = null;
    btnRing.disabled = !targetOwnerId;
    renderVisitorCourierGrid();

    currentSubtitleKey = 'visitor.subtitleIdle';
    subtitle.textContent = I18n.t(currentSubtitleKey);
    setStatus('', 'visitor.badgeIdle');

    if (noticeKey || rawNotice) {
      showErrorKey(noticeKey, rawNotice);
    }
  }

  async function requestVisitorMedia() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error(I18n.t('visitor.errNoMediaApi'));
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

  async function startRinging(courier) {
    if (isCalling) return;
    clearError();

    if (!targetOwnerId) {
      showErrorKey('visitor.errMissingId');
      return;
    }

    if (!checkSecureContext()) {
      showErrorKey('visitor.errHttps');
      return;
    }

    if (typeof Peer === 'undefined') {
      showErrorKey('visitor.errPeerLib');
      return;
    }

    selectedCourier = courier && courier.name ? courier : null;
    receivedDeliveryData = null;
    isCalling = true;
    btnRing.disabled = true;
    renderVisitorCourierGrid();
    SoundEngine.unlock();
    setStatus('ringing', 'visitor.badgePerms');

    try {
      localStream = await requestVisitorMedia();
    } catch (err) {
      console.error('Error al acceder a cámara/micrófono:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        resetToIdle('visitor.errMediaDenied');
      } else if (err.message) {
        resetToIdle('', err.message);
      } else {
        resetToIdle('visitor.errMediaGeneric');
      }
      return;
    }

    localVideo.srcObject = localStream;
    localVideo.muted = true;
    localVideo.play().catch(() => {});

    hideElement(idleView);
    hideElement(privacyFooter);
    hideElement(ownerSpeakingBanner);
    hideElement(replyCard);
    hideElement(deliveryCard);
    showElement(callingView);
    showElement(btnCancel);

    currentSubtitleKey = 'visitor.subtitleConnected';
    subtitle.textContent = I18n.t(currentSubtitleKey);
    if (selectedCourier) {
      setCallingTexts('visitor.callingTitle', 'delivery.callingCourierSub', {
        courier: selectedCourier.name
      });
    } else {
      setCallingTexts('visitor.callingTitle', 'visitor.callingSubSending');
    }
    setStatus('ringing', 'visitor.badgeCalling');

    // 1) Enviar notificación urgente en segundo plano a ntfy.sh (indicando empresa si es paquetería)
    const formattedAddress = AddressHelper.formatParts(urlAddress);
    sendNtfyDoorbellAlert(
      targetOwnerId,
      formattedAddress.fullLine,
      false,
      selectedCourier ? selectedCourier.name : ''
    );

    // 2) Conectar por PeerJS exclusivamente con el ID único del dueño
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
        setCallingTexts('visitor.callingTitle', 'visitor.callingSubStreaming');
        currentDataConn.send({
          type: 'ring',
          timestamp: Date.now(),
          isCourier: Boolean(selectedCourier),
          courierId: selectedCourier ? selectedCourier.id : '',
          courierName: selectedCourier ? selectedCourier.name : ''
        });
      });

      currentDataConn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object') return;

        switch (msg.type) {
          case 'scheduled-delivery':
            if (msg.delivery && msg.delivery.enabled && selectedCourier) {
              renderConfirmedDeliveryCard(msg.delivery);
              SoundEngine.playNotificationPing();
              SoundEngine.vibratePattern([100, 60, 100]);
            }
            break;

          case 'owner-answered':
            setStatus('online', 'visitor.badgeConnected');
            setCallingTexts('visitor.ownerViewingTitle', 'visitor.ownerViewingSub');
            break;

          case 'owner-speaking':
            if (msg.speaking) {
              setStatus('online', 'visitor.badgeListening');
              showElement(ownerSpeakingBanner);
            } else {
              hideElement(ownerSpeakingBanner);
            }
            break;

          case 'quick-reply':
            setStatus('online', 'visitor.badgeReply');
            if (msg.text) showQuickReply(msg.text);
            break;

          case 'hangup':
            resetToIdle('visitor.errOwnerEnded');
            break;
        }
      });

      currentDataConn.on('close', () => {
        if (isCalling && isConnectedToOwner && dataConn === currentDataConn) {
          resetToIdle('visitor.errCommEnded');
        }
      });

      const currentMediaCall = peer.call(targetOwnerId, localStream);
      mediaCall = currentMediaCall;

      currentMediaCall.on('stream', (ownerStream) => {
        attachOwnerAudio(ownerStream);
      });

      currentMediaCall.on('close', () => {
        if (isCalling && isConnectedToOwner && mediaCall === currentMediaCall) {
          resetToIdle('visitor.errCallEnded');
        }
      });

      currentMediaCall.on('error', (err) => {
        console.error('Error en MediaCall:', err);
        if (isCalling && isConnectedToOwner && mediaCall === currentMediaCall) {
          resetToIdle('visitor.errVideoLost');
        }
      });
    }

    peer.on('open', () => {
      attemptPeerConnection();
    });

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
        if (!isCalling || isConnectedToOwner) return;
        if (retryTimer) return;

        if (retryCount < MAX_CONNECT_RETRIES) {
          retryCount += 1;
          setCallingTexts('visitor.callingTitle', 'visitor.callingSubWaitingNtfy');
          retryTimer = window.setTimeout(() => {
            retryTimer = null;
            attemptPeerConnection();
          }, 3000);
        } else {
          resetToIdle('visitor.errNoAnswer');
        }
      } else if (err.type === 'network' || err.type === 'server-error') {
        resetToIdle('visitor.errNetwork');
      } else {
        resetToIdle('visitor.errConnect');
      }
    });
  }

  btnRing.addEventListener('click', () => startRinging(null));

  btnCancel.addEventListener('click', () => {
    if (dataConn && dataConn.open) {
      try { dataConn.send({ type: 'hangup' }); } catch (_) {}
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

  const btnOpenHistorySetup = document.getElementById('btn-open-history-setup');
  const btnOpenHistoryStandby = document.getElementById('btn-open-history-standby');
  const historyCountBadges = document.querySelectorAll('.history-count-badge');
  const historyModal = document.getElementById('history-modal');
  const btnCloseHistoryModal = document.getElementById('btn-close-history-modal');
  const historyPlanNotice = document.getElementById('history-plan-notice');
  const historyList = document.getElementById('history-list');
  const historyEmptyState = document.getElementById('history-empty-state');
  const btnClearHistory = document.getElementById('btn-clear-history');

  const ownerPanelTitle = document.getElementById('owner-panel-title');
  const betaGateOverlay = document.getElementById('beta-gate-overlay');
  const betaGateIcon = document.getElementById('beta-gate-icon');
  const betaGateTitle = document.getElementById('beta-gate-title');
  const betaGateDesc = document.getElementById('beta-gate-desc');
  const betaExpiredBox = document.getElementById('beta-expired-box');
  const btnBetaContactWa = document.getElementById('btn-beta-contact-wa');
  const betaInputLabel = document.getElementById('beta-input-label');
  const betaGateForm = document.getElementById('beta-gate-form');
  const betaCodeInput = document.getElementById('beta-code-input');
  const betaGateError = document.getElementById('beta-gate-error');
  const betaStatusBanner = document.getElementById('beta-status-banner');
  const betaStatusText = document.getElementById('beta-status-text');

  const btnOpenHelpGuide = document.getElementById('btn-open-help-guide');
  const helpGuideModal = document.getElementById('help-guide-modal');
  const btnCloseHelpModal = document.getElementById('btn-close-help-modal');
  const btnHelpGotIt = document.getElementById('btn-help-got-it');
  const btnCheckUpdates = document.getElementById('btn-check-updates');
  const planStatusPill = document.getElementById('plan-status-pill');
  const plansRateNote = document.getElementById('plans-rate-note');
  const tierCardBasic = document.getElementById('tier-card-basic');
  const tierCardIntermedio = document.getElementById('tier-card-intermedio');
  const tierCardPremium = document.getElementById('tier-card-premium');
  const tierPriceBasic = document.getElementById('tier-price-basic');
  const tierPriceIntermedio = document.getElementById('tier-price-intermedio');
  const tierPricePremium = document.getElementById('tier-price-premium');
  const btnPlanBasic = document.getElementById('btn-plan-basic');
  const btnPlanIntermedio = document.getElementById('btn-plan-intermedio');
  const btnPlanPremium = document.getElementById('btn-plan-premium');

  const licenseModal = document.getElementById('license-modal');
  const btnCloseLicenseModal = document.getElementById('btn-close-license-modal');
  const licensePlanName = document.getElementById('license-plan-name');
  const licenseAmountValue = document.getElementById('license-amount-value');
  const licenseHouseId = document.getElementById('license-house-id');
  const btnRequestLicenseWa = document.getElementById('btn-request-license-wa');
  const licenseActivateForm = document.getElementById('license-activate-form');
  const licenseKeyInput = document.getElementById('license-key-input');
  const licenseFeedback = document.getElementById('license-feedback');

  const adminModal = document.getElementById('admin-modal');
  const btnCloseAdminModal = document.getElementById('btn-close-admin-modal');
  const adminAuthForm = document.getElementById('admin-auth-form');
  const adminPassInput = document.getElementById('admin-pass-input');
  const adminAuthError = document.getElementById('admin-auth-error');
  const adminToolsPanel = document.getElementById('admin-tools-panel');
  const adminClientIdInput = document.getElementById('admin-client-id');
  const adminClientPlanSelect = document.getElementById('admin-client-plan');
  const btnAdminGenerate = document.getElementById('btn-admin-generate');
  const adminGeneratedBox = document.getElementById('admin-generated-box');
  const adminGeneratedKey = document.getElementById('admin-generated-key');
  const btnAdminCopyKey = document.getElementById('btn-admin-copy-key');
  const btnAdminSendWa = document.getElementById('btn-admin-send-wa');
  const adminPricesForm = document.getElementById('admin-prices-form');
  const adminRateInfo = document.getElementById('admin-rate-info');
  const adminPriceIntermedio = document.getElementById('admin-price-intermedio');
  const adminPricePremium = document.getElementById('admin-price-premium');
  const adminPricesFeedback = document.getElementById('admin-prices-feedback');

  const deliveryCard = document.getElementById('delivery-card');
  const deliveryLockedMsg = document.getElementById('delivery-locked-msg');
  const deliveryControls = document.getElementById('delivery-controls');
  const deliveryActivePill = document.getElementById('delivery-active-pill');
  const deliveryToggle = document.getElementById('delivery-enabled-toggle');
  const deliveryCourierSelect = document.getElementById('delivery-courier-select');
  const deliveryCodeInput = document.getElementById('delivery-code-input');
  const deliveryInstructionInput = document.getElementById('delivery-instruction-input');
  const btnClearDelivery = document.getElementById('btn-clear-delivery');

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
  const ownerRecBadge = document.getElementById('owner-rec-badge');
  const btnSilenceAlarm = document.getElementById('btn-silence-alarm');
  const btnHangup = document.getElementById('btn-owner-hangup');
  const btnPtt = document.getElementById('btn-ptt');
  const btnPttLabel = document.getElementById('btn-ptt-label');
  const sentToast = document.getElementById('owner-sent-toast');
  const quickReplyButtons = document.querySelectorAll('.btn-quick-reply');

  const ownerPeerId = OwnerIdHelper.getOrCreateOwnerId();
  peerIdDisplay.textContent = ownerPeerId;
  if (ntfyChannelCode) {
    ntfyChannelCode.textContent = ownerPeerId;
  }

  let peer = null;
  let ownerAudioStream = null;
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
  let currentCaptureSession = null;
  let activeHistoryObjectUrls = [];

  let currentOwnerStatusKey = 'owner.statusIdle';
  let currentStandbyDetailKey = 'owner.standbyWaiting';
  let currentCallLabelKey = 'call.visitorAtDoor';
  let currentCallCourierName = '';
  let currentOwnerErrorKey = '';
  let pendingLicensePlanId = 'premium';
  let adminAuthenticated = false;
  let lastGeneratedLicense = null;

  function renderOwnerDynamicTexts() {
    document.title = I18n.t('page.ownerTitle');
    statusText.textContent = I18n.t(currentOwnerStatusKey);
    standbyDetail.textContent = I18n.t(currentStandbyDetailKey);
    callLabel.textContent = currentCallCourierName
      ? I18n.t('call.courierAtDoor', { courier: currentCallCourierName })
      : I18n.t(currentCallLabelKey);
    btnPttLabel.textContent = isTalking ? I18n.t('call.pttTalking') : I18n.t('call.pttHold');
    if (currentOwnerErrorKey) {
      errorBox.textContent = I18n.t(currentOwnerErrorKey);
    }
    refreshPlanUI();
    refreshDeliveryUI();
    applyBetaGateUI();
    if (licenseModal && !licenseModal.classList.contains('hidden')) {
      renderLicenseModalContent();
    }
    if (adminModal && !adminModal.classList.contains('hidden')) {
      refreshAdminRateInfo();
    }
    if (!qrModal.classList.contains('hidden')) {
      updateQrPoster();
    }
    if (!historyModal.classList.contains('hidden')) {
      renderHistoryModal();
    }
  }

  function showErrorKey(key) {
    currentOwnerErrorKey = key;
    errorBox.textContent = I18n.t(key);
    showElement(errorBox);
  }

  function clearError() {
    currentOwnerErrorKey = '';
    errorBox.textContent = '';
    hideElement(errorBox);
  }

  function setOwnerStatus(state, statusKey) {
    currentOwnerStatusKey = statusKey;
    statusDot.className = 'status-dot';
    if (state) statusDot.classList.add(state);
    statusText.textContent = I18n.t(statusKey);
  }

  function setCallLabel(labelKey) {
    currentCallLabelKey = labelKey;
    callLabel.textContent = currentCallCourierName
      ? I18n.t('call.courierAtDoor', { courier: currentCallCourierName })
      : I18n.t(labelKey);
  }

  function refreshDeliveryUI() {
    if (!deliveryCard) return;
    const isPremium = DeliveryHelper.isPremiumActive();
    const couriers = DeliveryHelper.getCouriers(I18n.lang);
    const saved = DeliveryHelper.load();

    // Poblar selector con las empresas del idioma activo
    deliveryCourierSelect.innerHTML = '';
    couriers.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.icon} ${c.name}`;
      deliveryCourierSelect.appendChild(opt);
    });

    const match = couriers.find((c) => c.id === saved.courierId) || couriers[0];
    if (match) {
      deliveryCourierSelect.value = match.id;
    }

    deliveryToggle.checked = saved.enabled;
    deliveryCodeInput.value = saved.code;
    deliveryInstructionInput.value = saved.instruction;

    deliveryCard.classList.toggle('is-locked', !isPremium);
    deliveryControls.classList.toggle('is-disabled', !isPremium);

    if (isPremium) {
      hideElement(deliveryLockedMsg);
      if (saved.enabled) {
        showElement(deliveryActivePill);
      } else {
        hideElement(deliveryActivePill);
      }
    } else {
      showElement(deliveryLockedMsg);
      hideElement(deliveryActivePill);
    }
  }

  function saveDeliveryFromForm() {
    const couriers = DeliveryHelper.getCouriers(I18n.lang);
    const selected = couriers.find((c) => c.id === deliveryCourierSelect.value) || couriers[0];
    const updated = DeliveryHelper.save({
      enabled: deliveryToggle.checked,
      courierId: selected ? selected.id : '',
      courierName: selected ? selected.name : '',
      code: deliveryCodeInput.value,
      instruction: deliveryInstructionInput.value
    });

    if (DeliveryHelper.isPremiumActive() && updated.enabled) {
      showElement(deliveryActivePill);
    } else {
      hideElement(deliveryActivePill);
    }
  }

  function sendScheduledDeliveryIfActive(conn) {
    if (!conn || !conn.open) return;
    const payload = DeliveryHelper.getActivePayload();
    if (!payload) return;
    try {
      conn.send({
        type: 'scheduled-delivery',
        delivery: payload
      });
    } catch (err) {
      console.warn('No se pudo enviar la entrega programada por PeerJS:', err);
    }
  }

  function showToast(text) {
    sentToast.textContent = text;
    showElement(sentToast);
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      hideElement(sentToast);
    }, 2400);
  }

  // ========================================================================
  // CONTROL DE ACCESO BETA PRIVADO (30 DÍAS + PREMIUM + OCULTAR COMPARTIR)
  // ========================================================================
  function applyBetaGateUI() {
    if (!betaGateOverlay) return;
    const status = BetaGateHelper.getStatus();

    if (status.state === 'locked') {
      betaGateIcon.textContent = '🔒';
      betaGateTitle.textContent = I18n.t('beta.gateTitle');
      betaInputLabel.textContent = I18n.t('beta.inputLabel');
      showElement(betaGateDesc);
      hideElement(betaExpiredBox);
      showElement(betaGateOverlay);
      hideElement(betaStatusBanner);
      hideElement(btnShareAppSetup);
      hideElement(btnShareAppStandby);
      return;
    }

    if (status.state === 'expired') {
      betaGateIcon.textContent = '⏳';
      betaGateTitle.textContent = I18n.t('beta.expiredTitle');
      betaInputLabel.textContent = I18n.t('beta.inputLabelExpired');
      hideElement(betaGateDesc);
      showElement(betaExpiredBox);
      showElement(betaGateOverlay);
      hideElement(betaStatusBanner);
      hideElement(btnShareAppSetup);
      hideElement(btnShareAppStandby);
      return;
    }

    hideElement(betaGateOverlay);

    if (status.state === 'beta_active') {
      betaStatusText.textContent =
        status.daysLeft === 1
          ? I18n.t('beta.bannerSingular')
          : I18n.t('beta.bannerPlural', { days: status.daysLeft });
      showElement(betaStatusBanner);
      // Ocultar "Compartir App" durante la prueba Beta para evitar reenvíos sin permiso
      hideElement(btnShareAppSetup);
      hideElement(btnShareAppStandby);
    } else {
      // Acceso VIP (MARIANO-VIP) o Licencia Definitiva
      hideElement(betaStatusBanner);
      showElement(btnShareAppSetup);
      showElement(btnShareAppStandby);
    }
  }

  // ========================================================================
  // GESTIÓN DE PLANES (3 TARJETAS + BCRA), LICENCIAS ÚNICAS E HISTORIAL
  // ========================================================================
  function refreshPlanUI() {
    const plan = PlanHelper.getCurrentPlan();
    planStatusPill.textContent = plan.pill;
    planStatusPill.className = `plan-status-pill ${plan.pillClass}`;

    // Precios en vivo según idioma y cotización oficial BCRA
    tierPriceBasic.textContent = PricingHelper.formatPlanPrice('basic', I18n.lang);
    tierPriceIntermedio.textContent = PricingHelper.formatPlanPrice('intermedio', I18n.lang);
    tierPricePremium.textContent = PricingHelper.formatPlanPrice('premium', I18n.lang);

    if (plansRateNote) {
      if (I18n.lang === 'es') {
        const rateStr = PricingHelper.formatArsNumber(PricingHelper.rate);
        plansRateNote.textContent = PricingHelper.isLive
          ? I18n.t('plans.rateLiveNote', { rate: rateStr })
          : I18n.t('plans.rateFallbackNote', { rate: rateStr });
        showElement(plansRateNote);
      } else {
        hideElement(plansRateNote);
      }
    }

    // Marcar tarjeta activa y estado de botones
    tierCardBasic.classList.toggle('is-current-plan', plan.id === 'basic');
    tierCardIntermedio.classList.toggle('is-current-plan', plan.id === 'intermedio');
    tierCardPremium.classList.toggle('is-current-plan', plan.id === 'premium');

    btnPlanBasic.textContent = plan.id === 'basic' ? I18n.t('plans.btnActive') : I18n.t('plans.btnSelectBasic');
    btnPlanBasic.disabled = plan.id === 'basic';

    btnPlanIntermedio.textContent = plan.id === 'intermedio' ? I18n.t('plans.btnActive') : I18n.t('plans.btnBuyIntermedio');
    btnPlanIntermedio.disabled = plan.id === 'intermedio';

    btnPlanPremium.textContent = plan.id === 'premium' ? I18n.t('plans.btnActive') : I18n.t('plans.btnBuyPremium');
    btnPlanPremium.disabled = plan.id === 'premium';

    if (historyPlanNotice) {
      historyPlanNotice.textContent =
        plan.id === 'basic'
          ? I18n.t('history.noticeBasic')
          : I18n.t('history.noticeActive', { plan: plan.name });
    }
  }

  function renderLicenseModalContent() {
    const planLabel = pendingLicensePlanId === 'premium'
      ? I18n.t('plans.premiumName')
      : I18n.t('plans.intermedioName');
    const formattedPrice = PricingHelper.formatPlanPrice(pendingLicensePlanId, I18n.lang);

    licensePlanName.textContent = planLabel;
    licenseAmountValue.textContent = formattedPrice;
    licenseHouseId.textContent = ownerPeerId;
  }

  function openLicenseModal(planId) {
    pendingLicensePlanId = planId === 'premium' ? 'premium' : 'intermedio';
    licenseKeyInput.value = '';
    hideElement(licenseFeedback);
    renderLicenseModalContent();
    showElement(licenseModal);
  }

  function closeLicenseModal() {
    hideElement(licenseModal);
  }

  function refreshAdminRateInfo() {
    if (!adminRateInfo) return;
    const rateStr = PricingHelper.formatArsNumber(PricingHelper.rate);
    adminRateInfo.textContent = PricingHelper.isLive
      ? I18n.t('plans.rateLiveNote', { rate: rateStr })
      : I18n.t('plans.rateFallbackNote', { rate: rateStr });
  }

  function openAdminModal() {
    hideElement(adminAuthError);
    hideElement(adminPricesFeedback);
    adminPassInput.value = '';

    const prices = PricingHelper.getUsdPrices();
    adminPriceIntermedio.value = prices.intermedio;
    adminPricePremium.value = prices.premium;
    refreshAdminRateInfo();

    if (adminAuthenticated) {
      hideElement(adminAuthForm);
      showElement(adminToolsPanel);
    } else {
      showElement(adminAuthForm);
      hideElement(adminToolsPanel);
    }
    showElement(adminModal);
  }

  function closeAdminModal() {
    hideElement(adminModal);
  }

  async function refreshHistoryCount() {
    try {
      const allVisits = await VisitHistoryDB.getAllVisits();
      const plan = PlanHelper.getCurrentPlan();
      const cutoff = plan.id === 'intermedio' ? Date.now() - 30 * 24 * 60 * 60 * 1000 : 0;
      const visits = cutoff ? allVisits.filter((v) => (v.timestamp || 0) >= cutoff) : allVisits;
      historyCountBadges.forEach((badge) => {
        badge.textContent = String(visits.length);
      });
      return visits;
    } catch (err) {
      console.warn('No se pudo leer el historial de visitas:', err);
      return [];
    }
  }

  function revokeHistoryObjectUrls() {
    activeHistoryObjectUrls.forEach((url) => {
      try { URL.revokeObjectURL(url); } catch (_) {}
    });
    activeHistoryObjectUrls = [];
  }

  function formatVisitFileStamp(ts) {
    const d = new Date(ts);
    const pad2 = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
  }

  async function renderHistoryModal() {
    refreshPlanUI();
    revokeHistoryObjectUrls();
    historyList.innerHTML = '';

    const visits = await refreshHistoryCount();
    if (!visits.length) {
      showElement(historyEmptyState);
      hideElement(btnClearHistory);
      return;
    }

    hideElement(historyEmptyState);
    showElement(btnClearHistory);

    const locale = I18n.locale;
    const timeSuffix = I18n.t('history.timeSuffix');

    visits.forEach((visit) => {
      const d = new Date(visit.timestamp || Date.now());
      const dateStr = d.toLocaleDateString(locale, {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      const timeStr = d.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      const stamp = formatVisitFileStamp(visit.timestamp || Date.now());

      const card = document.createElement('article');
      card.className = 'visit-card';

      const header = document.createElement('div');
      header.className = 'visit-card-header';

      const dtWrap = document.createElement('div');
      dtWrap.className = 'visit-datetime';
      const dateEl = document.createElement('span');
      dateEl.className = 'visit-date';
      dateEl.textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
      const timeEl = document.createElement('span');
      timeEl.className = 'visit-time';
      timeEl.textContent = `${timeStr}${timeSuffix}`;
      dtWrap.appendChild(dateEl);
      dtWrap.appendChild(timeEl);

      const tagsWrap = document.createElement('div');
      tagsWrap.className = 'visit-media-tags';
      if (visit.photoBlob) {
        const tagPhoto = document.createElement('span');
        tagPhoto.className = 'visit-tag';
        tagPhoto.textContent = I18n.t('history.tagPhoto');
        tagsWrap.appendChild(tagPhoto);
      }
      if (visit.videoBlob) {
        const tagVideo = document.createElement('span');
        tagVideo.className = 'visit-tag video';
        tagVideo.textContent = I18n.t('history.tagVideo');
        tagsWrap.appendChild(tagVideo);
      }

      header.appendChild(dtWrap);
      header.appendChild(tagsWrap);
      card.appendChild(header);

      const mediaStack = document.createElement('div');
      mediaStack.className = 'visit-media-stack';

      if (visit.photoBlob) {
        const photoUrl = URL.createObjectURL(visit.photoBlob);
        activeHistoryObjectUrls.push(photoUrl);
        const img = document.createElement('img');
        img.className = 'visit-photo-preview';
        img.src = photoUrl;
        img.alt = `${dateStr} ${timeStr}`;
        mediaStack.appendChild(img);
      }

      if (visit.videoBlob) {
        const videoUrl = URL.createObjectURL(visit.videoBlob);
        activeHistoryObjectUrls.push(videoUrl);
        const vid = document.createElement('video');
        vid.className = 'visit-video-preview';
        vid.src = videoUrl;
        vid.controls = true;
        vid.playsInline = true;
        vid.preload = 'metadata';
        mediaStack.appendChild(vid);
      }

      card.appendChild(mediaStack);

      const actions = document.createElement('div');
      actions.className = 'visit-actions';

      if (visit.photoBlob) {
        const btnDlPhoto = document.createElement('button');
        btnDlPhoto.type = 'button';
        btnDlPhoto.className = 'btn btn-primary';
        btnDlPhoto.textContent = I18n.t('history.btnDlPhoto');
        btnDlPhoto.addEventListener('click', () => {
          triggerBlobDownload(visit.photoBlob, `visit-photo-${stamp}.jpg`);
        });
        actions.appendChild(btnDlPhoto);
      }

      if (visit.videoBlob) {
        const btnDlVideo = document.createElement('button');
        btnDlVideo.type = 'button';
        btnDlVideo.className = 'btn btn-success';
        btnDlVideo.textContent = I18n.t('history.btnDlVideo');
        btnDlVideo.addEventListener('click', () => {
          const ext = visit.videoExt || 'webm';
          triggerBlobDownload(visit.videoBlob, `visit-video-${stamp}.${ext}`);
        });
        actions.appendChild(btnDlVideo);
      }

      const btnDelete = document.createElement('button');
      btnDelete.type = 'button';
      btnDelete.className = 'btn btn-danger btn-visit-delete';
      btnDelete.textContent = I18n.t('history.btnDelete');
      btnDelete.addEventListener('click', async () => {
        await VisitHistoryDB.deleteVisit(visit.id);
        await renderHistoryModal();
      });
      actions.appendChild(btnDelete);

      card.appendChild(actions);
      historyList.appendChild(card);
    });
  }

  function stopCurrentCapture() {
    if (!currentCaptureSession) return;
    const session = currentCaptureSession;
    session.stopped = true;
    if (session.photoTimer) {
      clearTimeout(session.photoTimer);
      session.photoTimer = null;
    }
    if (session.videoTimer) {
      clearTimeout(session.videoTimer);
      session.videoTimer = null;
    }
    if (session.recorder && session.recorder.state === 'recording') {
      try { session.recorder.stop(); } catch (_) {}
    }
    hideElement(ownerRecBadge);
    currentCaptureSession = null;
  }

  function startAutomaticVisitCapture(visitorStream) {
    stopCurrentCapture();

    const plan = PlanHelper.getCurrentPlan();
    if (!plan.photo && !plan.video) return;

    const session = {
      visitRecordId: null,
      recordQueue: Promise.resolve(),
      timestamp: Date.now(),
      planId: plan.id,
      photoTimer: null,
      videoTimer: null,
      recorder: null,
      stopped: false
    };
    currentCaptureSession = session;

    function upsertVisitPatch(patch) {
      session.recordQueue = session.recordQueue
        .then(async () => {
          if (session.visitRecordId === null) {
            session.visitRecordId = await VisitHistoryDB.addVisit({
              timestamp: session.timestamp,
              planAtCapture: session.planId,
              photoBlob: null,
              videoBlob: null,
              videoExt: '',
              ...patch
            });
          } else {
            const existing = await VisitHistoryDB.getVisit(session.visitRecordId);
            if (existing) {
              await VisitHistoryDB.updateVisit({ ...existing, ...patch });
            }
          }
          await refreshHistoryCount();
          if (!historyModal.classList.contains('hidden')) {
            await renderHistoryModal();
          }
        })
        .catch((err) => {
          console.warn('Error al guardar registro de visita en IndexedDB:', err);
        });
      return session.recordQueue;
    }

    if (plan.photo) {
      const attemptPhoto = async (allowRetry) => {
        if (session.stopped) return;
        const photoBlob = await captureVideoFrameAsJpeg(remoteVideo);
        if (photoBlob) {
          await upsertVisitPatch({ photoBlob });
          if (!session.stopped) {
            showToast(I18n.t('call.toastPhotoSaved'));
          }
        } else if (allowRetry && !session.stopped) {
          session.photoTimer = window.setTimeout(() => attemptPhoto(false), 1200);
        }
      };

      session.photoTimer = window.setTimeout(() => attemptPhoto(true), 2000);
    }

    if (plan.video && typeof window.MediaRecorder !== 'undefined') {
      try {
        const mimeType = pickSupportedVideoMimeType();
        const options = mimeType ? { mimeType } : undefined;
        const recorder = options
          ? new window.MediaRecorder(visitorStream, options)
          : new window.MediaRecorder(visitorStream);

        const chunks = [];
        session.recorder = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunks.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          hideElement(ownerRecBadge);
          if (!chunks.length) return;
          const finalMime = recorder.mimeType || mimeType || 'video/webm';
          const videoBlob = new Blob(chunks, { type: finalMime });
          const videoExt = finalMime.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
          await upsertVisitPatch({ videoBlob, videoExt });
          if (!callScreen.classList.contains('hidden')) {
            showToast(I18n.t('call.toastVideoSaved'));
          }
        };

        recorder.onerror = (err) => {
          console.warn('Error en MediaRecorder:', err);
          hideElement(ownerRecBadge);
        };

        recorder.start(500);
        showElement(ownerRecBadge);

        session.videoTimer = window.setTimeout(() => {
          if (recorder.state === 'recording') {
            try { recorder.stop(); } catch (_) {}
          }
        }, 8000);
      } catch (err) {
        console.warn('No se pudo iniciar la grabación automática de video:', err);
        hideElement(ownerRecBadge);
      }
    }
  }

  // ========================================================================
  // WEBRTC / AUDIO / WALKIE-TALKIE DEL DUEÑO
  // ========================================================================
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
    } catch (_) {}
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
    setCallLabel('call.liveLabel');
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
      setCallLabel('call.ringingLabel');
      SoundEngine.startRingingLoop();
    }
  }

  function endActiveCall(notifyVisitor) {
    if (notifyVisitor) {
      sendToVisitor({ type: 'hangup' });
    }

    stopCurrentCapture();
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
    currentCallCourierName = '';
    remoteVideo.srcObject = null;
    setOwnerStatus('online', 'owner.statusOnline');
  }

  async function startTalking(event) {
    if (event) event.preventDefault();
    if (isTalking || !currentVisitorId) return;

    pttPressed = true;
    silenceAlarmAndNotify();

    const hadStreamBefore = Boolean(ownerAudioStream);
    const stream = await ensureOwnerMicrophone();
    if (!pttPressed) return;
    if (!stream) {
      pttPressed = false;
      showToast(I18n.t('call.toastMicNeeded'));
      return;
    }

    if (!hadStreamBefore && peer && !peer.destroyed && !activePttCall) {
      try {
        activePttCall = peer.call(currentVisitorId, stream);
      } catch (err) {
        console.warn('No se pudo abrir canal de voz extra:', err);
      }
    }

    isTalking = true;
    setOwnerMicEnabled(true);
    remoteVideo.volume = 0.25;

    btnPtt.classList.add('is-talking');
    btnPttLabel.textContent = I18n.t('call.pttTalking');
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
    btnPttLabel.textContent = I18n.t('call.pttHold');
    if (!silent) {
      sendToVisitor({ type: 'owner-speaking', speaking: false });
    }
  }

  function connectOwnerPeer() {
    clearError();
    setOwnerStatus('ringing', 'owner.statusConnecting');

    if (peer) {
      try { peer.destroy(); } catch (_) {}
      peer = null;
    }

    peer = new Peer(ownerPeerId, PEER_CONFIG);

    peer.on('open', (id) => {
      peerIdDisplay.textContent = id;
      setOwnerStatus('online', 'owner.statusOnline');
      currentStandbyDetailKey = 'owner.standbyReady';
      standbyDetail.textContent = I18n.t(currentStandbyDetailKey);
      clearError();
    });

    peer.on('connection', (conn) => {
      if (activeDataConn && activeDataConn.peer !== conn.peer) {
        try { activeDataConn.close(); } catch (_) {}
      }
      activeDataConn = conn;
      currentVisitorId = conn.peer;

      conn.on('open', () => {
        sendScheduledDeliveryIfActive(conn);
      });

      conn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'ring') {
          currentCallCourierName = msg.isCourier && msg.courierName ? String(msg.courierName) : '';
          setOwnerStatus('ringing', 'owner.statusRinging');
          openCallScreen(true);
          sendScheduledDeliveryIfActive(conn);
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

    peer.on('call', (call) => {
      if (activeMediaCall && activeMediaCall.peer !== call.peer) {
        try { activeMediaCall.close(); } catch (_) {}
      }

      activeMediaCall = call;
      currentVisitorId = call.peer;
      setOwnerStatus('ringing', 'owner.statusVisitor');
      openCallScreen(true);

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
          remoteVideo.muted = true;
          remoteVideo.play().catch(() => {});
          showToast(I18n.t('call.toastTapAudio'));
        });

        if (!call._captureStarted) {
          call._captureStarted = true;
          startAutomaticVisitCapture(visitorStream);
        }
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
      setOwnerStatus('ringing', 'owner.statusReconnecting');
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
        setOwnerStatus('error', 'owner.statusIdBusy');
        showErrorKey('owner.errIdBusy');
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = window.setTimeout(connectOwnerPeer, 4000);
      } else {
        setOwnerStatus('error', 'owner.statusConnErr');
        showErrorKey('owner.errServer');
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = window.setTimeout(connectOwnerPeer, 5000);
      }
    });
  }

  async function activateOwnerSystem(fromUserGesture) {
    clearError();

    if (typeof Peer === 'undefined') {
      showErrorKey('owner.errPeerLib');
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

  btnActivate.addEventListener('click', () => activateOwnerSystem(true));

  const ownerUrlParams = new URLSearchParams(window.location.search);
  const initialBetaStatus = BetaGateHelper.getStatus();
  if (
    ownerUrlParams.get('autostart') === '1' &&
    initialBetaStatus.state !== 'locked' &&
    initialBetaStatus.state !== 'expired'
  ) {
    activateOwnerSystem(false);
  }

  // Eventos de la pantalla de bloqueo Beta Privado
  if (betaGateForm) {
    betaGateForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = BetaGateHelper.redeemCode(betaCodeInput.value, ownerPeerId);
      if (res.ok) {
        betaCodeInput.value = '';
        hideElement(betaGateError);
        refreshPlanUI();
        refreshDeliveryUI();
        applyBetaGateUI();
        SoundEngine.vibratePattern([60, 40, 60]);
      } else {
        betaGateError.textContent = res.message;
        showElement(betaGateError);
      }
    });
  }

  if (btnBetaContactWa) {
    btnBetaContactWa.addEventListener('click', () => {
      const msg = I18n.t('beta.contactWaMsg', { id: ownerPeerId });
      const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
      const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!popup) window.location.href = waUrl;
    });
  }

  // Copiar Código de Canal ntfy
  if (btnCopyChannel) {
    btnCopyChannel.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(ownerPeerId);
        btnCopyChannel.textContent = I18n.t('ntfy.copied');
        window.setTimeout(() => {
          btnCopyChannel.textContent = I18n.t('ntfy.btnCopy');
        }, 2000);
      } catch (_) {
        window.prompt(I18n.t('ntfy.promptCopyChannel'), ownerPeerId);
      }
    });
  }

  // Probar notificación ntfy
  if (btnTestNtfy) {
    btnTestNtfy.addEventListener('click', async () => {
      btnTestNtfy.disabled = true;
      btnTestNtfy.textContent = I18n.t('ntfy.testing');
      const ok = await sendNtfyDoorbellAlert(ownerPeerId, '', true);
      btnTestNtfy.textContent = ok ? I18n.t('ntfy.testOk') : I18n.t('ntfy.testFail');
      window.setTimeout(() => {
        btnTestNtfy.textContent = I18n.t('ntfy.btnTest');
        btnTestNtfy.disabled = false;
      }, 3000);
    });
  }

  // Probar timbre
  btnTestRing.addEventListener('click', () => {
    SoundEngine.unlock();
    SoundEngine.playDoorbellChime();
    SoundEngine.vibratePattern([300, 120, 300]);
  });

  // Copiar enlace QR
  async function copyDoorUrlWithFeedback(buttonEl, labelKey) {
    const doorUrl = AddressHelper.buildDoorUrl(AddressHelper.loadFromStorage(), ownerPeerId);
    try {
      await navigator.clipboard.writeText(doorUrl);
      buttonEl.textContent = I18n.t('owner.copiedLink');
      window.setTimeout(() => {
        buttonEl.textContent = I18n.t(labelKey);
      }, 2000);
    } catch (_) {
      window.prompt(I18n.t('owner.promptCopyLink'), doorUrl);
    }
  }

  btnCopyDoorLink.addEventListener('click', () =>
    copyDoorUrlWithFeedback(btnCopyDoorLink, 'owner.btnCopyQrLink')
  );

  // Generador de cartel QR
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
      ? I18n.t('poster.previewPrefix', { addr: parts.fullLine })
      : I18n.t('poster.previewEmpty');

    posterStreetLine.textContent = parts.streetLine || I18n.t('poster.defaultTitle');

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

  btnCopyQrUrl.addEventListener('click', () =>
    copyDoorUrlWithFeedback(btnCopyQrUrl, 'poster.btnCopyUrl')
  );

  // Escáner QR integrado (html5-qrcode)
  let html5QrScanner = null;
  let scannerRunning = false;
  let scannerHandlingResult = false;

  function showScannerError(key) {
    scannerErrorBox.textContent = I18n.t(key);
    showElement(scannerErrorBox);
  }

  function clearScannerError() {
    scannerErrorBox.textContent = '';
    hideElement(scannerErrorBox);
  }

  async function stopQrScanner() {
    if (html5QrScanner && scannerRunning) {
      try { await html5QrScanner.stop(); } catch (_) {}
      scannerRunning = false;
    }
    if (html5QrScanner) {
      try { html5QrScanner.clear(); } catch (_) {}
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
    scannerStatusText.textContent = I18n.t('scanner.starting');
    showElement(scannerModal);

    if (!checkSecureContext()) {
      showScannerError('scanner.errHttps');
      scannerStatusText.textContent = I18n.t('scanner.errNoCam');
      return;
    }

    if (typeof window.Html5Qrcode === 'undefined') {
      showScannerError('scanner.errLib');
      scannerStatusText.textContent = I18n.t('scanner.errUnavailable');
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
        showScannerError('scanner.errInvalidQr');
        window.setTimeout(() => {
          scannerHandlingResult = false;
        }, 1800);
        return;
      }

      scannerHandlingResult = true;
      clearScannerError();
      scannerStatusText.textContent = I18n.t('scanner.detected');
      SoundEngine.vibratePattern([80, 50, 80]);
      SoundEngine.playNotificationPing();

      await stopQrScanner();
      window.location.href = parsedUrl.href;
    };

    try {
      await html5QrScanner.start({ facingMode: 'environment' }, config, onScanSuccess, () => {});
      scannerRunning = true;
      scannerStatusText.textContent = I18n.t('scanner.pointCamera');
    } catch (envErr) {
      try {
        const cameras = await window.Html5Qrcode.getCameras();
        if (cameras && cameras.length > 0) {
          await html5QrScanner.start(cameras[0].id, config, onScanSuccess, () => {});
          scannerRunning = true;
          scannerStatusText.textContent = I18n.t('scanner.pointCamera');
          return;
        }
        throw envErr;
      } catch (err) {
        console.error('Error al iniciar escáner QR:', err);
        scannerStatusText.textContent = I18n.t('scanner.errAccess');
        showScannerError('scanner.errPerm');
      }
    }
  }

  btnScanQrSetup.addEventListener('click', openScannerModal);
  btnScanQrStandby.addEventListener('click', openScannerModal);
  btnCloseScannerModal.addEventListener('click', closeScannerModal);
  btnCancelScanner.addEventListener('click', closeScannerModal);

  // Compartir App por WhatsApp
  function shareAppOnWhatsApp() {
    const panelUrl = new URL('./panel.html', window.location.href).href;
    const message = I18n.t('share.whatsappMsg', { url: panelUrl });
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    const popup = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    if (!popup) {
      window.location.href = whatsappUrl;
    }
  }

  btnShareAppSetup.addEventListener('click', shareAppOnWhatsApp);
  btnShareAppStandby.addEventListener('click', shareAppOnWhatsApp);

  // ========================================================================
  // EVENTOS DE 3 TARJETAS DE PLANES, LICENCIA ÚNICA Y MODO ADMINISTRADOR
  // ========================================================================
  btnPlanBasic.addEventListener('click', () => {
    PlanHelper.setPlan('basic');
    refreshPlanUI();
    refreshDeliveryUI();
    SoundEngine.vibratePattern(30);
  });

  btnPlanIntermedio.addEventListener('click', () => openLicenseModal('intermedio'));
  btnPlanPremium.addEventListener('click', () => openLicenseModal('premium'));
  btnCloseLicenseModal.addEventListener('click', closeLicenseModal);

  btnRequestLicenseWa.addEventListener('click', () => {
    const planLabel = pendingLicensePlanId === 'premium'
      ? I18n.t('plans.premiumName')
      : I18n.t('plans.intermedioName');
    const formattedPrice = PricingHelper.formatPlanPrice(pendingLicensePlanId, I18n.lang);
    const msg = I18n.t('license.waRequestMsg', {
      plan: planLabel,
      id: ownerPeerId,
      price: formattedPrice
    });
    const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!popup) window.location.href = waUrl;
  });

  licenseActivateForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const enteredKey = licenseKeyInput.value;
    const result = PlanHelper.verifyAndActivateLicense(enteredKey, ownerPeerId);
    licenseFeedback.textContent = result.message;
    licenseFeedback.className = `plan-feedback ${result.ok ? 'ok' : 'err'}`;
    showElement(licenseFeedback);

    if (result.ok) {
      BetaGateHelper.markPermanentLicense(enteredKey);
      licenseKeyInput.value = '';
      refreshPlanUI();
      refreshDeliveryUI();
      applyBetaGateUI();
      refreshHistoryCount();
      SoundEngine.vibratePattern([60, 40, 60]);
      window.setTimeout(() => {
        closeLicenseModal();
      }, 1100);
    }
  });

  // Activador secreto: 5 toques seguidos en "Panel del Dueño" o ?admin=1
  let adminTapCount = 0;
  let adminTapTimer = null;
  if (ownerPanelTitle) {
    ownerPanelTitle.addEventListener('click', () => {
      adminTapCount += 1;
      if (adminTapTimer) clearTimeout(adminTapTimer);
      if (adminTapCount >= 5) {
        adminTapCount = 0;
        openAdminModal();
      } else {
        adminTapTimer = window.setTimeout(() => {
          adminTapCount = 0;
        }, 2200);
      }
    });
  }

  if (ownerUrlParams.get('admin') === '1') {
    openAdminModal();
  }

  btnCloseAdminModal.addEventListener('click', closeAdminModal);

  adminAuthForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (PlanHelper.checkAdminPassword(adminPassInput.value)) {
      adminAuthenticated = true;
      hideElement(adminAuthError);
      hideElement(adminAuthForm);
      showElement(adminToolsPanel);
      if (!adminClientIdInput.value.trim()) {
        adminClientIdInput.value = ownerPeerId;
      }
    } else {
      adminAuthError.textContent = I18n.t('admin.errWrongPass');
      showElement(adminAuthError);
    }
  });

  btnAdminGenerate.addEventListener('click', () => {
    const clientId = String(adminClientIdInput.value || '').trim();
    if (!clientId || clientId.length < 4) {
      adminGeneratedKey.textContent = I18n.t('admin.errClientId');
      showElement(adminGeneratedBox);
      lastGeneratedLicense = null;
      return;
    }

    const planId = adminClientPlanSelect.value === 'premium' ? 'premium' : 'intermedio';
    const key = PlanHelper.generateLicenseKey(clientId, planId);
    lastGeneratedLicense = { clientId, planId, key };
    adminGeneratedKey.textContent = key;
    showElement(adminGeneratedBox);
    SoundEngine.vibratePattern(35);
  });

  btnAdminCopyKey.addEventListener('click', async () => {
    if (!lastGeneratedLicense) return;
    try {
      await navigator.clipboard.writeText(lastGeneratedLicense.key);
      btnAdminCopyKey.textContent = I18n.t('admin.copiedKey');
      window.setTimeout(() => {
        btnAdminCopyKey.textContent = I18n.t('admin.btnCopyKey');
      }, 2000);
    } catch (_) {
      window.prompt(I18n.t('admin.generatedLabel'), lastGeneratedLicense.key);
    }
  });

  btnAdminSendWa.addEventListener('click', () => {
    if (!lastGeneratedLicense) return;
    const planLabel = lastGeneratedLicense.planId === 'premium'
      ? I18n.t('plans.premiumName')
      : I18n.t('plans.intermedioName');
    const msg = I18n.t('admin.waSendKeyMsg', {
      plan: planLabel,
      id: lastGeneratedLicense.clientId,
      key: lastGeneratedLicense.key
    });
    const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!popup) window.location.href = waUrl;
  });

  adminPricesForm.addEventListener('submit', (e) => {
    e.preventDefault();
    PricingHelper.saveUsdPrices(adminPriceIntermedio.value, adminPricePremium.value);
    refreshPlanUI();
    adminPricesFeedback.textContent = I18n.t('admin.pricesSaved');
    showElement(adminPricesFeedback);
    window.setTimeout(() => hideElement(adminPricesFeedback), 2500);
  });

  // Modal Guía Rápida Visual ("¿Cómo funciona?")
  if (btnOpenHelpGuide && helpGuideModal) {
    const closeHelp = () => hideElement(helpGuideModal);
    btnOpenHelpGuide.addEventListener('click', () => showElement(helpGuideModal));
    if (btnCloseHelpModal) btnCloseHelpModal.addEventListener('click', closeHelp);
    if (btnHelpGotIt) btnHelpGotIt.addEventListener('click', closeHelp);
  }

  // Botón al pie: Buscar actualizaciones (limpia caché del SW y recarga)
  if (btnCheckUpdates) {
    btnCheckUpdates.addEventListener('click', async () => {
      btnCheckUpdates.disabled = true;
      btnCheckUpdates.textContent = I18n.t('owner.checkingUpdates');
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
        }
      } catch (err) {
        console.warn('Error al limpiar caché para actualizar:', err);
      }
      window.location.reload();
    });
  }

  // Consultar cotización oficial del dólar BCRA al iniciar (con respaldo 1650)
  PricingHelper.fetchOfficialRate().then(() => {
    refreshPlanUI();
    refreshAdminRateInfo();
    if (licenseModal && !licenseModal.classList.contains('hidden')) {
      renderLicenseModalContent();
    }
  });

  // Eventos de Entrega Programada (Paquetería Premium)
  if (deliveryToggle) {
    deliveryToggle.addEventListener('change', saveDeliveryFromForm);
  }
  if (deliveryCourierSelect) {
    deliveryCourierSelect.addEventListener('change', saveDeliveryFromForm);
  }
  if (deliveryCodeInput) {
    deliveryCodeInput.addEventListener('input', saveDeliveryFromForm);
  }
  if (deliveryInstructionInput) {
    deliveryInstructionInput.addEventListener('input', saveDeliveryFromForm);
  }
  if (btnClearDelivery) {
    btnClearDelivery.addEventListener('click', () => {
      DeliveryHelper.clear();
      refreshDeliveryUI();
      SoundEngine.vibratePattern(30);
    });
  }

  async function openHistoryModal() {
    showElement(historyModal);
    await renderHistoryModal();
  }

  function closeHistoryModal() {
    hideElement(historyModal);
    revokeHistoryObjectUrls();
    historyList.innerHTML = '';
  }

  if (btnOpenHistorySetup) btnOpenHistorySetup.addEventListener('click', openHistoryModal);
  if (btnOpenHistoryStandby) btnOpenHistoryStandby.addEventListener('click', openHistoryModal);
  if (btnCloseHistoryModal) btnCloseHistoryModal.addEventListener('click', closeHistoryModal);

  if (btnClearHistory) {
    btnClearHistory.addEventListener('click', async () => {
      const confirmed = window.confirm(I18n.t('history.confirmClear'));
      if (!confirmed) return;
      await VisitHistoryDB.clearAll();
      await renderHistoryModal();
    });
  }

  // Controles de videollamada
  remoteVideo.addEventListener('click', () => {
    if (remoteVideo.muted) {
      remoteVideo.muted = false;
      remoteVideo.play().catch(() => {});
      showToast(I18n.t('call.toastAudioOn'));
    }
  });

  btnSilenceAlarm.addEventListener('click', silenceAlarmAndNotify);
  btnHangup.addEventListener('click', () => endActiveCall(true));

  quickReplyButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.getAttribute('data-reply');
      if (!text) return;

      silenceAlarmAndNotify();
      const ok = sendToVisitor({ type: 'quick-reply', text });
      if (ok) {
        showToast(I18n.t('call.toastSent', { text }));
        SoundEngine.vibratePattern(30);
      } else {
        showToast(I18n.t('call.toastWaitData'));
      }
    });
  });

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

  I18n.onChange(renderOwnerDynamicTexts);
  renderOwnerDynamicTexts();
  refreshHistoryCount();
}

/* ==========================================================================
   INICIALIZACIÓN AUTOMÁTICA SEGÚN PÁGINA
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  I18n.initSwitcher();
  const page = document.body.dataset.page;
  if (page === 'visitor') {
    initVisitorPage();
  } else if (page === 'owner') {
    initOwnerPage();
  }
});
