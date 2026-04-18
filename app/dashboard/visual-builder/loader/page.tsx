'use client';

export default function Loader() {
    return (
        <div className="p-2 absolute bg-[#181919] w-screen h-screen z-99 flex justify-center items-center">
            <div className="space-y-6">
                <div className="flex justify-center items-center gap-4">
                    <img src="/images/logo/fav-fav.png" className="w-[70px]" />
                </div>
                <div className="flex justify-center items-center gap-2">
                    <div className="bg-white/10 w-[300px] h-1 rounded-full relative">
                        <div
                            className="bg-blue-500 w-[8%] h-full rounded-full absolute left-0 top-0 duration-300"
                            style={{
                                boxShadow: '0 0 8px 2px rgba(71, 131, 226, 0.8), 0 0 20px 4px rgba(59, 130, 246, 0.5)',
                            }}
                        />
                    </div>
                    <p className="text-white/80 text-xs">35%</p>
                </div>
                <div className="flex justify-center items-center">
                    <p className="text-white/80 text-sm animate-pulse">Loading Editor</p>
                </div>
            </div>
        </div>
    );
}