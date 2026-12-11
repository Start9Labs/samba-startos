import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

const debianAdvisory = 'https://www.debian.org/security/2026/dsa-6701'

export const current = VersionInfo.of({
  version: '4.22.11:1',
  releaseNotes: {
    en_US: `Fixes security issues in Samba. SMB signing no longer supports AES-128-GMAC.

[Debian security advisory](${debianAdvisory})`,
    es_ES: `Corrige problemas de seguridad en Samba. La firma SMB ya no admite AES-128-GMAC.

[Aviso de seguridad de Debian](${debianAdvisory})`,
    de_DE: `Behebt Sicherheitslücken in Samba. Für SMB-Signaturen wird AES-128-GMAC nicht mehr unterstützt.

[Debian-Sicherheitshinweis](${debianAdvisory})`,
    pl_PL: `Usuwa luki w zabezpieczeniach Samby. Podpisywanie SMB nie obsługuje już AES-128-GMAC.

[Komunikat bezpieczeństwa Debiana](${debianAdvisory})`,
    fr_FR: `Corrige des failles de sécurité dans Samba. La signature SMB ne prend plus en charge AES-128-GMAC.

[Avis de sécurité Debian](${debianAdvisory})`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
