import { FaEnvelope, FaGithub, FaGlobe, FaInstagram, FaLinkedin } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';

/**
 * Single source of truth for social links rendered in BOTH the Hero section and the Footer.
 * Zero hardcoded URL fallbacks — everything is controlled from Admin Panel -> Profile.
 */
export function getSocialLinks(profile) {
  if (!profile) return [];
  const socials = profile.socials || {};
  const showEmail = profile.showEmailInSocials !== false;
  const email = String(profile.email || '').trim();

  return [
    socials.github?.trim()
      ? { key: 'github', label: 'GitHub', href: socials.github.trim(), Icon: FaGithub, external: true }
      : null,
    socials.linkedin?.trim()
      ? { key: 'linkedin', label: 'LinkedIn', href: socials.linkedin.trim(), Icon: FaLinkedin, external: true }
      : null,
    socials.instagram?.trim()
      ? { key: 'instagram', label: 'Instagram', href: socials.instagram.trim(), Icon: FaInstagram, external: true }
      : null,
    socials.twitter?.trim()
      ? { key: 'twitter', label: 'X / Twitter', href: socials.twitter.trim(), Icon: FaXTwitter, external: true }
      : null,
    socials.website?.trim()
      ? { key: 'website', label: 'Website', href: socials.website.trim(), Icon: FaGlobe, external: true }
      : null,
    showEmail && email
      ? { key: 'email', label: 'Email', href: `mailto:${email}`, Icon: FaEnvelope, external: false }
      : null,
  ].filter(Boolean);
}
