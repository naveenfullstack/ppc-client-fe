import { useState } from "react";
import { IoChevronDownOutline } from "react-icons/io5";
import { AVAILABLE_STATES } from "../../hook/useStates";
import Properties from "./properties";

// Style components
import Padding from "./styles/padding";
import Margin from "./styles/margin";
import Display from "./styles/display";
import Size from "./styles/size";
import Borders from "./styles/borders";
import Background from "./styles/background";
import Transitions from "./styles/transitions";
import Typography from "./styles/typography";
import Effects from "./styles/effects";

export default function RightPanel({ selectedData, editorRef, activeBreakpoint }: { selectedData: any, editorRef: any, activeBreakpoint?: any }) {
    const [active, setActive] = useState("styles");
    const [stateType, setStateType] = useState("state");

    const units = ["px", "%", "em", "rem", "vw", "vh"];

    const dropdownSections = [
        {
            id: "layout",
            label: "Layout",
            defaultOpen: false,
            content: <Display units={units} selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} stateType={stateType} />,
        },
        {
            id: "typography",
            label: "Typography",
            defaultOpen: false,
            content: (
                <>
                    <Typography units={units} selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} stateType={stateType} />
                </>
            ),
        },
        {
            id: "spacing",
            label: "Spacing",
            defaultOpen: false,
            content: (
                <>
                    <Padding units={units} selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} stateType={stateType} />
                    <Margin units={units} selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} stateType={stateType} />
                </>
            ),
        },
        {
            id: "size",
            label: "Size",
            defaultOpen: false,
            content: (
                <>
                    <Size units={units} selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} stateType={stateType} />
                </>
            ),
        },
        {
            id: "borders",
            label: "Borders",
            defaultOpen: false,
            content: (
                <>
                    <Borders units={units} selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} stateType={stateType} />
                </>
            ),
        },
        {
            id: "background",
            label: "Background",
            defaultOpen: false,
            content: (
                <>
                    <Background units={units} selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} stateType={stateType} />
                </>
            ),
        },
        {
            id: "transitions",
            label: "Transitions",
            defaultOpen: false,
            content: (
                <>
                    <Transitions units={units} selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} stateType={stateType} />
                </>
            ),
        },
        {
            id: "effects",
            label: "Effects",
            defaultOpen: false,
            content: (
                <>
                    <Effects units={units} selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} stateType={stateType} />
                </>
            ),
        }
    ];

    // Initialize with all sections that have defaultOpen: true
    const initialOpen = dropdownSections.filter(s => s.defaultOpen).map(s => s.id);
    const [itemDropdown, setItemDropdown] = useState<string[]>(initialOpen);

    const toggleDropdown = (section: string) => {
        setItemDropdown((prev) =>
            prev.includes(section)
                ? prev.filter(s => s !== section)
                : [...prev, section]
        );
    };

    if (!selectedData?.elementId) {
        return (
            <div className="bg-black/90 min-w-[220px] flex items-center justify-center">
                <div className="px-2 mt-2 space-y-2">
                    <p className="text-gray-500 text-xs">Select an element</p>
                </div>
            </div >
        );
    }

    return (
        <div className="bg-black/90 w-full max-w-[248px] flex-shrink-0 max-h-screen overflow-y-auto">
            <style>{`
                input[type="number"]::-webkit-outer-spin-button,
                input[type="number"]::-webkit-inner-spin-button {
                    -webkit-appearance: none;
                    margin: 0;
                }
                input[type="number"] {
                    -moz-appearance: textfield;
                }
            `}</style>
            <div className="pb-2 flex items-center text-white/60 sticky top-0 z-10 bg-[#181919]">
                <p
                    onClick={() => setActive("styles")}
                    className={`hover:cursor-pointer text-xs font-semibold w-full text-center border-b py-2 border-b ${active === "styles" ? "text-purple-400 border-purple-400" : "border-white/15"}`}
                >
                    Styles
                </p>
                <p
                    onClick={() => setActive("properties")}
                    className={`hover:cursor-pointer text-xs font-semibold w-full text-center border-b py-2 border-b ${active === "properties" ? "text-purple-400 border-purple-400" : "border-white/15"}`}
                >
                    Properties
                </p>
            </div>

            {active === "styles" && (
                <div className="text-xs text-white/60">
                    <div className="sticky top-[41px] z-10 bg-[#181919]">
                        <div className="flex justify-between w-full items-center mb-2 px-1">
                            <p className="px-1 text-gray-400 mb-1">Selection</p>
                            <select
                                value={stateType}
                                onChange={(e) => setStateType(e.target.value)}
                                className="outline-none px-2 text-white/60 border border-white/15 rounded text-white placeholder:text-gray-500 p-0.5">
                                {AVAILABLE_STATES.map(state => (
                                  <option key={state.id} className="bg-black/80" value={state.id}>
                                    {state.label}
                                  </option>
                                ))}
                            </select>
                        </div>

                        <div className="border border-white/15 rounded p-0.5 mb-2 mx-1">
                            <p className="text-gray-400 bg-blue-500 w-fit text-white rounded px-3 py-0.5">{selectedData?.tagName?.toLowerCase()}</p>
                        </div>
                    </div>

                    {dropdownSections.map((section) => (
                        <div key={section.id}>
                            <div onClick={() => toggleDropdown(section.id)} className="flex items-center justify-between bg-white/10 p-1 px-2 cursor-pointer border-b border-white/10">
                                <p className="text-gray-400 mb-1">{section.label}</p>
                                <IoChevronDownOutline className={`${itemDropdown.includes(section.id) ? "rotate-180" : ""} duration-300`} />
                            </div>
                            {itemDropdown.includes(section.id) && section.content}
                        </div>
                    ))}
                </div>
            )}

            {active === "properties" && (
                <Properties selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} />
            )}
        </div>
    );
}
