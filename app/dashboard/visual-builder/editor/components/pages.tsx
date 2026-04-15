import { GoPlus } from "react-icons/go";
import { IoDocumentTextOutline } from "react-icons/io5";

export default function PagesTab() {
    return (
        <div className="flex items-center justify-between border-b border-white/15 pb-2">
            <div className="flex items-center gap-1 pl-2"><IoDocumentTextOutline /><p className="text-xs">Pages</p></div>
            <div className="flex items-center gap-1 pr-2"><GoPlus /></div>
        </div>
    )
}