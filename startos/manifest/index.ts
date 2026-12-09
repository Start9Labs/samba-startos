import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'samba',
  title: 'Samba',
  license: 'GPL-3.0',
  packageRepo: 'https://github.com/Start9Labs/samba-startos',
  upstreamRepo: 'https://gitlab.com/samba-team/samba',
  marketingUrl: 'https://www.samba.org',
  donationUrl: 'https://www.samba.org/samba/donations.html',
  description: { short, long },
  volumes: ['main'],
  sharedVolumes: true,
  images: {
    // Built from Debian stable's samba package; the version pins live in the
    // Dockerfile. See UPDATING.md.
    samba: {
      source: { dockerBuild: {} },
      arch: ['x86_64', 'aarch64'],
    },
  },
})
