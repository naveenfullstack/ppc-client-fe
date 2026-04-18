export default function Size({ selectedData, editorRef, activeBreakpoint, stateType, units }: { selectedData: any, editorRef: any, activeBreakpoint?: any, stateType: string, units: string[] }) {
    return (
        <div className="space-y-2 px-2 pt-2">
            <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                    <p className="text-xs">Width</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        >
                            {units.map((unit) => (
                                <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                    {unit}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-xs">Height</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        >
                            {units.map((unit) => (
                                <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                    {unit}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-xs">Min Width</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        >
                            {units.map((unit) => (
                                <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                    {unit}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-xs">Min Height</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        >
                            {units.map((unit) => (
                                <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                    {unit}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-xs">Max Width</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        >
                            {units.map((unit) => (
                                <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                    {unit}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-xs">Max Hight</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        >
                            {units.map((unit) => (
                                <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                    {unit}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-2">
                    <p className="text-xs">Overflow</p>
                    <select
                        className={`w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none`}
                    >
                        <option selected className="bg-[#18181B] text-white">
                            Select
                        </option>
                        <option className="bg-[#18181B] text-white">
                            None
                        </option>
                        <option className="bg-[#18181B] text-white">
                            Auto
                        </option>
                    </select>
                </div>

                <div className="space-y-2 col-span-2">
                    <p className="text-xs">Overflow Vertical</p>
                    <select
                        className={`w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none`}
                    >
                        <option selected className="bg-[#18181B] text-white">
                            Select
                        </option>
                        <option className="bg-[#18181B] text-white">
                            None
                        </option>
                        <option className="bg-[#18181B] text-white">
                            Auto
                        </option>
                    </select>
                </div>

                <div className="space-y-2 col-span-2">
                    <p className="text-xs">Overflow Horizontal</p>
                    <select
                        className={`w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none`}
                    >
                        <option selected className="bg-[#18181B] text-white">
                            Select
                        </option>
                        <option className="bg-[#18181B] text-white">
                            None
                        </option>
                        <option className="bg-[#18181B] text-white">
                            Auto
                        </option>
                    </select>
                </div>
            </div>
        </div>
    );
}