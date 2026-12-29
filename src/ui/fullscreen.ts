// TypeScript nie zna screen.orientation.lock, bo nie wspierają go wszystkie przeglądarki.
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape') => Promise<void>;
};

/**
 * Prosi o pełny ekran i poziomą orientację.
 * Trzeba to wywołać w reakcji na dotyk, inaczej przeglądarka odmówi.
 * Odmowa nie jest błędem: gra działa też w zwykłej karcie.
 */
export async function enterFullscreen(): Promise<void> {
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    const orientation: LockableOrientation = screen.orientation;
    await orientation.lock?.('landscape');
  } catch (error) {
    console.info('Gra bez pełnego ekranu lub blokady orientacji:', error);
  }
}
