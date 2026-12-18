import { useState, useRef, useLayoutEffect } from "react";
import { useContent } from "./content";

// A piece of page text that can be changed with "Edit this page".
//   k       its key, like "about.intro" (page name first)
//   rich    paragraphs that can have bold, italics, links and lists. Without it, it's one plain line.
//   as      the tag to use (div for rich, span for plain unless given)
// The children are the words written here in the code. They show until someone saves a change.
const Editable = (props) => {
    const { saved, editing, change } = useContent();
    const element = useRef(null);
    // what it looked like when edit mode started. The browser handles typing from there,
    // so React never redraws it mid-edit (that would move the cursor).
    const [start, setStart] = useState(null);
    const Tag = props.as || (props.rich ? "div" : "span");
    const value = saved[props.k];

    useLayoutEffect(() => {
        setStart(editing && element.current ? element.current.innerHTML : null);
    }, [editing]);

    if (editing && start !== null) {
        const typed = (e) => {
            change(props.k, props.rich ? "rich" : "plain", props.rich ? e.currentTarget.innerHTML : e.currentTarget.innerText);
        };
        // pasting keeps only the words, so fonts and colors from Word or a website don't come along
        const paste = (e) => {
            e.preventDefault();
            document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        };
        const keyDown = (e) => {
            if (!props.rich && e.key == "Enter") {
                e.preventDefault();
                e.currentTarget.blur();
            }
        };
        return (
            <Tag
                key="editing"
                ref={element}
                className={(props.className ? props.className + " " : "") + "editable" + (props.rich ? " editable-rich" : "")}
                contentEditable
                suppressContentEditableWarning
                spellCheck
                onInput={typed}
                onPaste={paste}
                onKeyDown={keyDown}
                dangerouslySetInnerHTML={{ __html: start }} />
        );
    }

    if (value && props.rich) {
        return <Tag key="saved" ref={element} className={props.className} dangerouslySetInnerHTML={{ __html: value }} />;
    }
    return <Tag key="view" ref={element} className={props.className}>{value || props.children}</Tag>;
};

export default Editable;
