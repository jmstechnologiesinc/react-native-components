import { useRef, useState } from 'react';

/**
 * Which of a scrollable dialog body's dividers to draw: MD3 draws the one above the content only once it has scrolled
 * away from its start, and the one below only while more content waits below (m3.material.io, Dialogs › Specs:
 * «Dividers ... appear only when the content scrolls»); Paper's `Dialog.ScrollArea` always draws both.
 *
 * @returns {{top: boolean, bottom: boolean, scrollProps: object}} `scrollProps` go on the ScrollView or FlatList
 */
export const useScrollDividers = () => {
    const [dividers, setDividers] = useState({ top: false, bottom: false });
    const measured = useRef({ offset: 0, content: 0, layout: 0 });

    const update = () => {
        const { offset, content, layout } = measured.current;
        const top = offset > 0;
        const bottom = offset + layout < content - 1;
        setDividers((current) => (current.top === top && current.bottom === bottom ? current : { top, bottom }));
    };

    const scrollProps = {
        onScroll: (event) => {
            measured.current.offset = event.nativeEvent.contentOffset.y;
            update();
        },
        scrollEventThrottle: 16,
        onLayout: (event) => {
            measured.current.layout = event.nativeEvent.layout.height;
            update();
        },
        onContentSizeChange: (_width, height) => {
            measured.current.content = height;
            update();
        },
    };

    return { ...dividers, scrollProps };
};

export default useScrollDividers;
