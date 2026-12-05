'use client';

export type DetectedCardBrand = 'VISA' | 'MASTERCARD' | 'AMEX' | null;

export function VisaLogo({ className = 'h-5 w-auto' }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 48 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            aria-label="Visa"
            role="img"
        >
            <rect width="48" height="32" rx="6" fill="#1434CB" />
            <path
                d="M20.72 21.14H18.06L19.72 10.86H22.38L20.72 21.14ZM15.83 10.86L13.28 17.92L12.98 16.4L12.08 11.78C12.08 11.78 11.97 10.86 10.82 10.86H6.59L6.54 11.08C6.54 11.08 7.83 11.35 9.35 12.26L11.68 21.14H14.45L18.68 10.86H15.83ZM36.73 21.14H39.17L37.04 10.86H34.9C33.92 10.86 33.66 11.62 33.66 11.62L29.68 21.14H32.45L33 19.62H36.39L36.73 21.14ZM33.76 17.52L35.16 13.66L35.95 17.52H33.76ZM29.97 13.34L30.35 11.14C30.35 11.14 29.18 10.7 27.96 10.7C26.64 10.7 23.5 11.28 23.5 14.08C23.5 16.72 27.18 16.75 27.18 18.14C27.18 19.53 23.88 19.28 22.8 18.42L22.4 20.72C22.4 20.72 23.59 21.3 25.4 21.3C27.21 21.3 29.94 20.36 29.94 17.78C29.94 15.13 26.23 14.88 26.23 13.72C26.23 12.56 28.82 12.71 29.97 13.34Z"
                fill="#FFFFFF"
            />
        </svg>
    );
}

export function MastercardLogo({ className = 'h-5 w-auto' }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 48 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            aria-label="Mastercard"
            role="img"
        >
            <rect width="48" height="32" rx="6" fill="#1A1D24" />
            <circle cx="19.5" cy="16" r="8.2" fill="#EB001B" />
            <circle cx="28.5" cy="16" r="8.2" fill="#F79E1B" />
            <path
                d="M24 9.57C25.95 11.07 27.2 13.39 27.2 16C27.2 18.61 25.95 20.93 24 22.43C22.05 20.93 20.8 18.61 20.8 16C20.8 13.39 22.05 11.07 24 9.57Z"
                fill="#FF5F00"
            />
        </svg>
    );
}

interface CardBrandLogosProps {
    activeBrand?: DetectedCardBrand;
    size?: 'sm' | 'md';
}

export function CardBrandLogos({ activeBrand = null, size = 'md' }: CardBrandLogosProps) {
    const heightClass = size === 'sm' ? 'h-5 w-auto' : 'h-6 w-auto';

    return (
        <div className="inline-flex items-center gap-1.5 shrink-0">
            <span
                className={`transition-all duration-200 ${
                    activeBrand && activeBrand !== 'VISA' ? 'opacity-25 scale-95' : 'opacity-100'
                }`}
            >
                <VisaLogo className={heightClass} />
            </span>
            <span
                className={`transition-all duration-200 ${
                    activeBrand && activeBrand !== 'MASTERCARD' ? 'opacity-25 scale-95' : 'opacity-100'
                }`}
            >
                <MastercardLogo className={heightClass} />
            </span>
        </div>
    );
}
