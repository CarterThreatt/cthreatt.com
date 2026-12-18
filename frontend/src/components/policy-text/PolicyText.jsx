import "./PolicyText.css";
import { Fragment } from "react";

// Shows the Legal page, written on the admin page in simple Markdown:
//   ## Big heading        ### Small heading
//   - a bullet (indent two spaces for a bullet under a bullet)
//   **bold**   `code`   [words](https://link)   and plain https:// links become links
//   | a | table |  (a line of |---| under the first row makes it the header row)
// A blank line starts a new paragraph. Everything becomes React elements, never raw HTML,
// so nothing typed here can run as code on the site.

// **bold**, `code`, [text](url) and bare links inside one line
const inline = (text, keyStart) => {
    const parts = [];
    const pattern = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s)<]+[^\s)<.,;:!?'"])/g;
    let last = 0;
    let match;
    let n = 0;
    while ((match = pattern.exec(text))) {
        if (match.index > last) parts.push(text.slice(last, match.index));
        const key = keyStart + "-" + n++;
        if (match[1] !== undefined) {
            parts.push(<strong key={key}>{inline(match[1], key)}</strong>);
        } else if (match[2] !== undefined) {
            parts.push(<code key={key}>{match[2]}</code>);
        } else {
            const label = match[3] !== undefined ? match[3] : match[5];
            const href = match[4] !== undefined ? match[4] : match[5];
            const safe = /^(https?:|mailto:|\/)/i.test(href);
            const outside = /^https?:/i.test(href) && !/^https?:\/\/(www\.)?cthreatt\.com/i.test(href);
            parts.push(safe
                ? <a key={key} href={href} {...(outside ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{label}</a>
                : label);
        }
        last = pattern.lastIndex;
    }
    if (last < text.length) parts.push(text.slice(last));
    return parts;
};

// a paragraph keeps its single line breaks (like an address)
const lines = (text, key) => text.split("\n").map((line, i) => (
    <Fragment key={key + "-l" + i}>{i > 0 && <br />}{inline(line, key + "-l" + i)}</Fragment>
));

const cells = (row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());

// bullets, with one level of bullets under bullets
const list = (rows, key) => {
    const items = [];
    rows.forEach((row) => {
        const nested = /^\s{2,}[-*]\s/.test(row);
        const words = row.replace(/^\s*[-*]\s+/, "");
        if (nested && items.length) {
            items[items.length - 1].children.push(words);
        } else {
            items.push({ words: words, children: [] });
        }
    });
    return (
        <ul key={key}>
            {items.map((item, i) => (
                <li key={i}>
                    {inline(item.words, key + "-" + i)}
                    {item.children.length > 0 && <ul>{item.children.map((child, j) => <li key={j}>{inline(child, key + "-" + i + "-" + j)}</li>)}</ul>}
                </li>
            ))}
        </ul>
    );
};

const PolicyText = (props) => {
    const blocks = String(props.text || "").replace(/\r/g, "").split(/\n\s*\n/).map((block) => block.replace(/^\n+|\s+$/g, "")).filter((block) => block.trim());
    return (
        <div className="policy-text">
            {blocks.map((block, i) => {
                const key = "b" + i;
                const rows = block.split("\n");
                if (/^###\s/.test(block)) return <h3 key={key}>{inline(block.replace(/^###\s+/, ""), key)}</h3>;
                if (/^##\s/.test(block)) return <h2 key={key}>{inline(block.replace(/^##\s+/, ""), key)}</h2>;
                if (/^#\s/.test(block)) return <h2 key={key}>{inline(block.replace(/^#\s+/, ""), key)}</h2>;
                if (rows.every((row) => /^\s*[-*]\s/.test(row))) return list(rows, key);
                if (rows.length > 1 && rows.every((row) => row.trim().startsWith("|"))) {
                    const header = /^\|?\s*:?-{3,}/.test(rows[1].trim()) ? cells(rows[0]) : null;
                    const body = (header ? rows.slice(2) : rows).map(cells);
                    return (
                        <div className="policy-table" key={key}>
                            <table>
                                {header && <thead><tr>{header.map((cell, c) => <th key={c} scope="col">{inline(cell, key + "-h" + c)}</th>)}</tr></thead>}
                                <tbody>
                                    {body.map((row, r) => (
                                        <tr key={r}>{row.map((cell, c) => <td key={c} data-label={header ? header[c] : undefined}>{inline(cell, key + "-" + r + "-" + c)}</td>)}</tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                }
                return <p key={key}>{lines(block, key)}</p>;
            })}
        </div>
    );
};

export default PolicyText;
