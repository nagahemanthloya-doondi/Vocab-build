
import React from 'react';

export const MicrophoneIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        fill="none" 
        viewBox="0 0 24 24" 
        strokeWidth={1.5} 
        stroke="currentColor" 
        className={className}
    >
        <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            d="M12 18.75a6 6 0 006-6v-1.5a6 6 0 00-12 0v1.5a6 6 0 006 6z" 
        />
        <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            d="M12 12.75V18.75m0 0A3.375 3.375 0 0015.375 12m-3.375 6A3.375 3.375 0 018.625 12m3.375 6v-6m0 0V6.375m0-3v1.5m0 0A3.375 3.375 0 0015.375 9m-3.375-1.5A3.375 3.375 0 018.625 9m3.375-1.5v1.5m0 0V9" 
        />
    </svg>
);