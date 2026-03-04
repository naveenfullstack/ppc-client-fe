"use client";

import React from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Keyboard } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { HiOutlineX as XIcon } from 'react-icons/hi';

interface MediaSliderModalProps {
    isOpen: boolean;
    onClose: () => void;
    mediaItems: Array<{ type: string; src: string; alt?: string; }>;
    initialIndex: number;
}

export default function MediaSliderModal({ isOpen, onClose, mediaItems, initialIndex }: MediaSliderModalProps) {
    if (!isOpen || !mediaItems.length) return null;

    return (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-50" onClick={onClose}>
            {/* Close button at top right of screen */}
            <button
                onClick={onClose}
                className="fixed top-6 right-6 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 z-[60] transition-colors"
            >
                <XIcon className="w-8 h-8" />
            </button>

            <div className="w-full h-full" onClick={(e) => e.stopPropagation()}>
                <Swiper
                    modules={[Navigation, Pagination, Keyboard]}
                    initialSlide={initialIndex}
                    spaceBetween={50}
                    slidesPerView={1}
                    navigation
                    pagination={{ clickable: true }}
                    keyboard={{ enabled: true }}
                    className="w-full h-full"
                    style={{
                        '--swiper-navigation-color': '#fff',
                        '--swiper-pagination-color': '#fff',
                        '--swiper-navigation-size': '40px',
                    } as React.CSSProperties}
                >
                    {mediaItems.map((item, index) => (
                        <SwiperSlide key={index} className="!flex items-center justify-center h-full w-full p-[100px] box-border">
                            <div className="w-full h-full flex items-center justify-center">
                                {item.type === 'image' ? (
                                    <img 
                                        src={item.src} 
                                        alt={item.alt || ''} 
                                        className="max-w-full max-h-full rounded-lg object-contain" 
                                    />
                                ) : (
                                    <iframe
                                        src={`${item.src}`}
                                        title="YouTube video player"
                                        frameBorder="0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                        allowFullScreen
                                        className="aspect-video rounded-lg max-h-full shadow-2xl"
                                    ></iframe>
                                )}
                            </div>
                        </SwiperSlide>
                    ))}
                </Swiper>
            </div>
        </div>
    );
}
