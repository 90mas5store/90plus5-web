import { Facebook, Instagram } from 'lucide-react';
import { TikTokIcon } from '@/components/icons/TikTokIcon';
import type { SocialNetworkId } from '@/lib/config/socialLinks';

export default function SocialIcon({ network, size = 22 }: { network: SocialNetworkId; size?: number }) {
    if (network === 'instagram') return <Instagram size={size} aria-hidden="true" />;
    if (network === 'facebook') return <Facebook size={size} aria-hidden="true" />;
    return <TikTokIcon size={size - 2} />;
}
