// Config dinâmica do Expo: herda tudo de app.json e injeta metadados da build
// (hash do commit e perfil) para exibir na tela de login e controlar versões.
const appJson = require('./app.json');
const { execSync } = require('child_process');

function gitCommit() {
  // Em build EAS, o hash vem da variável de ambiente; localmente, lê do git.
  if (process.env.EAS_BUILD_GIT_COMMIT_HASH) {
    return process.env.EAS_BUILD_GIT_COMMIT_HASH.slice(0, 7);
  }
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'local';
  }
}

module.exports = () => ({
  ...appJson.expo,
  extra: {
    ...appJson.expo.extra,
    gitCommit: gitCommit(),
    buildProfile: process.env.EAS_BUILD_PROFILE || 'dev',
  },
});
