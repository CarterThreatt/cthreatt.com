import "./ThemeToggle.css";
import { useState } from "react";
import { getChoice, setChoice } from "../../theme";

// The Auto / Light / Dark switch at the bottom of every page. Auto follows the visitor's phone or computer.
const choices = [
    { key: "auto", name: "Auto" },
    { key: "light", name: "Light" },
    { key: "dark", name: "Dark" }
];

const ThemeToggle = () => {
    const [choice, setPicked] = useState(getChoice());

    const pick = (key) => {
        setChoice(key);
        setPicked(key);
    };

    return (
        <div className="theme-toggle" role="group" aria-label="Color mode">
            {choices.map((each) => (
                <button
                    key={each.key}
                    type="button"
                    className={choice == each.key ? "theme-toggle-on" : ""}
                    aria-pressed={choice == each.key}
                    onClick={() => pick(each.key)}>
                    {each.name}
                </button>
            ))}
        </div>
    );
};

export default ThemeToggle;
