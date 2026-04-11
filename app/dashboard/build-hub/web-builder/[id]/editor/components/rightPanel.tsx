import { useState } from "react";

export default function RightPanel() {
    const [active, setActive] = useState("styles");

    return (
        <div className="bg-black/90 min-w-[220px]">
            <div className="pb-2 flex items-center text-white/60">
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

            {active && (
                <div
                    id="traits-container"
                    className={`p-2 text-xs ${active === "properties" ? "" : "hidden"}`}
                />
            )}
            {active === "styles" && (
                <div className="p-2 text-xs">
                    <p className="text-white/60 mb-2">
                        No styles available for this element.
                    </p>
                </div>
            )}
        </div>
    );
}
