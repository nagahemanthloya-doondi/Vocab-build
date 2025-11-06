import React, { useEffect, useRef } from 'react';

declare global {
    interface Window {
        YG: {
            Widget: new (id: string, options: any) => any;
        };
    }
}

interface YouglishWidgetProps {
    word: string;
    theme: 'light' | 'dark';
}

export const YouglishWidget: React.FC<YouglishWidgetProps> = ({ word, theme }) => {
    const widgetContainerRef = useRef<HTMLDivElement>(null);
    const [widgetId] = React.useState(`yg-widget-${Math.random().toString(36).substr(2, 9)}`);

    useEffect(() => {
        if (!word || !widgetContainerRef.current) return;

        // Clear previous content to avoid multiple widgets
        widgetContainerRef.current.innerHTML = '';
        
        const anchor = document.createElement('a');
        anchor.id = widgetId;
        widgetContainerRef.current.appendChild(anchor);

        // Check if YouGlish script is loaded and ready
        const createWidget = () => {
            if (window.YG && window.YG.Widget) {
                try {
                    new window.YG.Widget(widgetId, {
                        components: 8415,
                        query: word,
                        lang: 'english',
                        bkg_color: `theme_${theme}`,
                    });
                } catch (e) {
                    console.error("YouGlish widget error:", e);
                    anchor.textContent = "Could not load YouGlish widget.";
                }
            }
        };

        if (window.YG) {
            createWidget();
        } else {
            // If the script hasn't loaded, we can wait for it.
            // This is a simple fallback. For production, a more robust event-based loader would be better.
            setTimeout(createWidget, 500);
        }

    }, [word, theme, widgetId]);

    if (!word) {
        return null;
    }

    return <div ref={widgetContainerRef} className="mt-4 w-full" />;
};
