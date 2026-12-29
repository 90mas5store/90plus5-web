import type { LockerRoomScene } from '@/lib/hero/lockerRoom';

/** Lo que dura cada colección es lo que tarda en llenarse su línea. */
const CLOCK = 'animate-[fill_9s_linear_both]';

interface CollectionTabsProps {
    scenes: LockerRoomScene[];
    index: number;
    isRotating: boolean;
    isPaused: boolean;
    onChoose: (index: number) => void;
    onTimeUp: () => void;
}

/** Las colecciones del hero. La línea roja es el reloj: al llenarse, pasa a la siguiente. */
export default function CollectionTabs({ scenes, index, isRotating, isPaused, onChoose, onTimeUp }: CollectionTabsProps) {
    return (
        <div className="mt-5 flex gap-x-6 overflow-x-auto scrollbar-none wide:mt-8">
            {scenes.map(({ id, title }, position) => {
                const isCurrent = position === index;
                return (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={isCurrent}
                        onClick={() => onChoose(position)}
                        className={`relative min-h-11 shrink-0 whitespace-nowrap text-xs font-bold uppercase tracking-wide transition-colors ${isCurrent ? 'text-white' : 'text-neutral-300 hover:text-white'}`}
                    >
                        {title}
                        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-white/25" />
                        {isCurrent && (
                            <span
                                aria-hidden="true"
                                onAnimationEnd={onTimeUp}
                                style={{ animationPlayState: isPaused ? 'paused' : 'running' }}
                                className={`absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary ${isRotating ? CLOCK : ''}`}
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}
