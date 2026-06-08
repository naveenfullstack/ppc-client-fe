"use client";

import { useState, useEffect } from 'react';
import { MdCall, MdCallEnd } from 'react-icons/md';

export type CallState = 'ringing' | 'calling' | 'in-call' | null;

export interface CallWidgetProps {
    isOpen: boolean;
    state: CallState;
    contactName: string;
    contactNumber?: string;
    isIncoming?: boolean;
    onAnswer: () => void;
    onDecline: () => void;
    onHangup?: () => void;
    onMute?: () => void;
}

const CallWidget = ({
    isOpen,
    state,
    contactName,
    contactNumber,
    isIncoming = false,
    onAnswer,
    onDecline,
    onHangup,
    onMute,
}: CallWidgetProps) => {
    const [elapsedTime, setElapsedTime] = useState(0);
    const [isMuted, setIsMuted] = useState(false);

    useEffect(() => {
        if (state !== 'in-call') {
            setElapsedTime(0);
            return;
        }

        const interval = setInterval(() => {
            setElapsedTime((prev) => prev + 1);
        }, 1000);

        return () => clearInterval(interval);
    }, [state]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    if (!isOpen || !state) return null;

    const isInCallState = state === 'in-call';
    const initials = contactName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase();

    return (
        <div className="border rounded border-gray-300 absolute top-4 right-4 z-50 bg-white min-w-[320px]">
            {/* Contact Info */}
            <div className="flex gap-4 p-3">
                <p className="bg-gray-300 rounded-full p-2 shrink-0 w-10 h-10 text-center font-medium text-sm">
                    {initials}
                </p>
                <div className="flex-1">
                    <p className="font-medium text-gray-900">{contactNumber || contactName}</p>
                    <p className="text-sm text-gray-500">
                        {isInCallState ? formatTime(elapsedTime) : state === 'ringing' ? 'Ringing...' : state === 'calling' ? 'Calling...' : ''}
                    </p>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex w-full border-t border-gray-300">
                {isInCallState ? (
                    <>
                        {/* Mute Button */}
                        <button
                            type="button"
                            onClick={() => {
                                setIsMuted(!isMuted);
                                onMute?.();
                            }}
                            className={`flex-1 p-2 flex items-center gap-2 justify-center border-r border-gray-300 transition ${
                                isMuted
                                    ? 'bg-gray-100 text-gray-600'
                                    : 'text-gray-600 hover:bg-gray-50'
                            }`}
                            title={isMuted ? 'Unmute' : 'Mute'}
                        >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                                <path d="M17 16.91c-1.25.69-2.89 1.1-4.65 1.1-2.38 0-4.56-.82-6.31-2.17l1.09-1.08c1.42.89 3.11 1.41 5.22 1.41 1.45 0 2.84-.33 4.08-.91l1.57 1.65zM20.76 5.24l-2.5 2.5c.05.29.08.59.08.9v1c0 .59-.46 1.07-1.05 1.09-.59.02-1.05-.46-1.05-1.05v-1c0-.32-.03-.62-.09-.91l-2.5 2.5c.76 1.08 1.29 2.48 1.29 4.01 0 3.59-2.91 6.5-6.5 6.5-1.53 0-2.93-.53-4.01-1.29l-2.5 2.5c1.25.69 2.89 1.1 4.65 1.1 2.38 0 4.56-.82 6.31-2.17l3.8 3.8c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L2.81 2.81c-.39-.39-1.02-.39-1.41 0-.39.39-.39 1.02 0 1.41l3.8 3.8c1.42.89 3.11 1.41 5.22 1.41 1.45 0 2.84-.33 4.08-.91l1.57 1.65z" />
                            </svg>
                            <p className="text-sm font-medium">{isMuted ? 'Unmute' : 'Mute'}</p>
                        </button>

                        {/* Hangup Button */}
                        <button
                            type="button"
                            onClick={onHangup || onDecline}
                            className="flex-1 p-2 flex items-center gap-2 text-red-600 justify-center hover:bg-red-50 transition"
                            title="End call"
                        >
                            <MdCallEnd className="text-lg" />
                            <p className="text-sm font-medium">End Call</p>
                        </button>
                    </>
                ) : isIncoming ? (
                    <>
                        {/* Accept Button */}
                        <button
                            type="button"
                            onClick={onAnswer}
                            className="flex-1 p-2 flex items-center gap-2 text-green-600 justify-center border-r border-gray-300 hover:bg-green-50 transition"
                            title="Accept"
                        >
                            <MdCall className="text-lg" />
                            <p className="text-sm font-medium">Accept</p>
                        </button>

                        {/* Decline Button */}
                        <button
                            type="button"
                            onClick={onDecline}
                            className="flex-1 p-2 flex items-center gap-2 text-red-600 justify-center hover:bg-red-50 transition"
                            title="Decline"
                        >
                            <MdCallEnd className="text-lg" />
                            <p className="text-sm font-medium">Decline</p>
                        </button>
                    </>
                ) : (
                    <>
                        {/* Decline Button Only for Outgoing Calls */}
                        <button
                            type="button"
                            onClick={onDecline}
                            className="w-full p-2 flex items-center gap-2 text-red-600 justify-center hover:bg-red-50 transition"
                            title="Decline"
                        >
                            <MdCallEnd className="text-lg" />
                            <p className="text-sm font-medium">Decline</p>
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default CallWidget;
