import React, { useState } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import TurndownService from "turndown";

// Define the props interface
interface UploadDescriptionEditorProps {
    onContentChange: (content: string) => void;
}

const UploadDescriptionEditor: React.FC<UploadDescriptionEditorProps> = ({ onContentChange }) => {
    const [htmlValue, setHtmlValue] = useState("");
    const turndownService = new TurndownService();

    const handleChange = (value: string) => {
        setHtmlValue(value);

        const markdown = turndownService.turndown(value);
        onContentChange(markdown);
    };

    return (
        <div className="container rounded-md border border-gray-300">
            <ReactQuill
                className="border-none text-gray-300"
                placeholder="Description..."
                value={htmlValue}
                onChange={handleChange}
                theme="snow"
            />
        </div>
    );
};

export default UploadDescriptionEditor;