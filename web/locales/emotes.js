// Emote texts (English, Portuguese and Spanish): the wheel's labels and the pose messages of web/emotes.js.
// Loads after en.js, pt.js and es.js and before i18n.js; merged into translation.emotes.
(() => {
  'use strict';
  const L = window.ASTRO_LOCALES || (window.ASTRO_LOCALES = {});
  const put = (code, value) => { const pack = L[code]; if (pack) pack.translation.emotes = value; };

  put('en', {
    labels: {
      wave: 'Wave',
      salute: 'Salute',
      walk: 'Walk',
      idle: 'Idle',
      helena: 'Tinker',
      lucas: 'Computer',
      oscar: 'Antenna',
      maya: 'Sample',
      pose_reach: 'Lunge',
      pose_horns: 'Horns',
      pose_lean: 'Laugh',
      duo_frame: 'Frame',
      duo_lean: 'Lean in',
      duo_cross: 'Fists up',
    },
    duoTag: 'Duo',
    unlocked: 'The alien kittens taught you a pose: {{name}}',
    unlockedDuo: 'The alien kittens taught you a duo pose: {{name}}. Do it next to another astronaut.',
    needPartner: '{{name}} is a duo pose: get close to another astronaut',
    partnerBusy: '{{name}} is busy right now',
    duoWaiting: 'Waiting for {{name}} to join {{emote}}...',
    duoInvite: 'Join {{name}} · {{emote}}',
    learnedFromPlayer: 'You learned a duo pose from {{name}}: {{emote}}',
  });

  put('pt', {
    labels: {
      wave: 'Acenar',
      salute: 'Continência',
      walk: 'Andar',
      idle: 'Parado',
      helena: 'Ferramenta',
      lucas: 'Computador',
      oscar: 'Antena',
      maya: 'Amostra',
      pose_reach: 'Avanço',
      pose_horns: 'Chifrinho',
      pose_lean: 'Gargalhada',
      duo_frame: 'Enquadro',
      duo_lean: 'Apoio',
      duo_cross: 'Punhos',
    },
    duoTag: 'Dupla',
    unlocked: 'Os gatinhos alienígenas te ensinaram uma pose: {{name}}',
    unlockedDuo: 'Os gatinhos alienígenas te ensinaram uma pose em dupla: {{name}}. Faça perto de outro astronauta.',
    needPartner: '{{name}} é uma pose em dupla: chegue perto de outro astronauta',
    partnerBusy: '{{name}} está ocupado agora',
    duoWaiting: 'Aguardando {{name}} entrar em {{emote}}...',
    duoInvite: 'Fazer {{emote}} com {{name}}',
    learnedFromPlayer: 'Você aprendeu uma pose em dupla com {{name}}: {{emote}}',
  });

  put('es', {
    labels: {
      wave: 'Saludar',
      salute: 'Saludo',
      walk: 'Caminar',
      idle: 'Reposo',
      helena: 'Reparar',
      lucas: 'Ordenador',
      oscar: 'Antena',
      maya: 'Muestra',
      pose_reach: 'Estocada',
      pose_horns: 'Cuernos',
      pose_lean: 'Carcajada',
      duo_frame: 'Encuadre',
      duo_lean: 'Apoyo',
      duo_cross: 'Puños',
    },
    duoTag: 'Dúo',
    unlocked: 'Los gatitos alienígenas te enseñaron una pose: {{name}}',
    unlockedDuo: 'Los gatitos alienígenas te enseñaron una pose en dúo: {{name}}. Hazla junto a otro astronauta.',
    needPartner: '{{name}} es una pose en dúo: acércate a otro astronauta',
    partnerBusy: '{{name}} está ocupado ahora',
    duoWaiting: 'Esperando a que {{name}} se una a {{emote}}...',
    duoInvite: 'Hacer {{emote}} con {{name}}',
    learnedFromPlayer: 'Aprendiste una pose en dúo de {{name}}: {{emote}}',
  });
})();
