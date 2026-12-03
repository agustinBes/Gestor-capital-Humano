let alertAudio: HTMLAudioElement | null = null;

export function preloadAlertAudio(src = '/alerta.mp3') {
  if (typeof window === 'undefined') return;

  if (!alertAudio) {
    alertAudio = new Audio(src);
    alertAudio.preload = 'auto';
  }

  alertAudio.load();
}

export async function playAlertSmooth(
  src = '/alerta.mp3',
  inicioSegundos = 1.76,
  duracionMs = 1500
) {
  if (typeof window === 'undefined') return;

  try {
    if (!alertAudio) {
      alertAudio = new Audio(src);
      alertAudio.preload = 'auto';
    }

    alertAudio.volume = 1;
    alertAudio.currentTime = inicioSegundos;
    await alertAudio.play();

    setTimeout(() => {
      const fade = setInterval(() => {
        if (!alertAudio) return clearInterval(fade);
        if (alertAudio.volume > 0.1) {
          alertAudio.volume = Math.max(0, alertAudio.volume - 0.1);
        } else {
          alertAudio.pause();
          alertAudio.volume = 1;
          clearInterval(fade);
        }
      }, 30);
    }, duracionMs);
  } catch (error) {
    console.warn('No se pudo reproducir el audio:', error);
  }
}
