import type { CSSProperties, UIEvent } from 'react';
import DraggablePhoto, { type DraggablePhotoProps } from '@/components/admin/preview/DraggablePhoto';
import CollectionStage from '@/components/hero/CollectionStage';
import CollectionTabs from '@/components/hero/CollectionTabs';
import { REVEAL_SCREENS } from '@/hooks/useHangingMotion';
import type { LockerRoomScene } from '@/lib/hero/lockerRoom';

const START = { '--shift': 0, '--reveal': 0 } as CSSProperties;
const ignore = () => undefined;

/** Lo que tapa la tienda por encima del hero: encabezado y marquesina. */
function StoreTop() {
    return (
        <div aria-hidden="true">
            <div className="h-[65px] border-b border-white/5 bg-[#0a0a0a] md:h-[73px]" />
            <div className="h-[41px] border-b border-white/5 bg-primary/10" />
        </div>
    );
}

interface HomePreviewProps extends Omit<DraggablePhotoProps, 'children'> {
    /** Las colecciones que se verían en la portada, con la que se edita incluida. */
    scenes: LockerRoomScene[];
    index: number;
    showVideo: boolean;
}

/** La primera pantalla de la portada. Al bajar se descubren las camisas, como en la tienda. */
export default function HomePreview({ scenes, index, showVideo, ...photo }: HomePreviewProps) {
    const reveal = ({ currentTarget }: UIEvent<HTMLDivElement>) => {
        const progress = Math.min(1, currentTarget.scrollTop / (currentTarget.clientHeight * REVEAL_SCREENS));
        currentTarget.style.setProperty('--reveal', progress.toFixed(2));
    };
    return (
        <div onScroll={reveal} style={START} className="h-dvh overflow-y-auto scrollbar-none [&_*]:!animate-none">
            <DraggablePhoto {...photo}>
                <StoreTop />
                <CollectionStage scenes={[scenes[index]]} index={0} showVideo={showVideo}>
                    {scenes.length > 1 && <CollectionTabs scenes={scenes} index={index} isRotating={false} isPaused onChoose={ignore} onTimeUp={ignore} />}
                </CollectionStage>
            </DraggablePhoto>
        </div>
    );
}
