/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * When set to "GOD_MODE", all levels are unlocked in the level-select screen.
   * May be absent entirely in production builds — always check with === 'GOD_MODE'.
   */
  readonly GAME_MODE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
