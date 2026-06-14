import * as Application from 'expo-application';
import Constants from 'expo-constants';

// Versão (do app.json, que controlamos) e número da build nativa (incrementa a cada build EAS).
const version = Constants.expoConfig?.version ?? Application.nativeApplicationVersion ?? '?';
const build = Application.nativeBuildVersion ?? '—';

// Metadados injetados em build time pelo app.config.js.
const extra = Constants.expoConfig?.extra as { gitCommit?: string; buildProfile?: string } | undefined;
const commit = extra?.gitCommit ?? 'local';
const profile = extra?.buildProfile ?? 'dev';

/** Ex.: "v1.0.0 (7) · production · a1b2c3d" — para controlar/diferenciar builds. */
export const APP_VERSION_LABEL = `v${version} (${build}) · ${profile} · ${commit}`;
