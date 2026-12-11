/**
 * Safe sound helper (expo-audio — thay cho expo-av đã ngừng hỗ trợ từ Expo SDK 58).
 * Giữ nguyên API cũ: loadSoundAsync / playSoundAsync / unloadSoundAsync.
 * Nếu module audio native không có (vd. môi trường lạ) thì im lặng bỏ qua, không crash app.
 */
let createAudioPlayer = null;
try {
  ({ createAudioPlayer } = require('expo-audio'));
} catch (e) {
  // expo-audio không khả dụng → tắt âm thanh, không làm crash runtime
}

export const loadSoundAsync = async (source) => {
  try {
    if (!createAudioPlayer) return null;
    return createAudioPlayer(source);
  } catch (err) {
    return null;
  }
};

export const playSoundAsync = async (player) => {
  try {
    if (player && typeof player.play === 'function') {
      await player.seekTo(0);
      player.play();
    }
  } catch (_) {}
};

export const unloadSoundAsync = async (player) => {
  try {
    if (player && typeof player.remove === 'function') {
      player.remove();
    }
  } catch (_) {}
};
