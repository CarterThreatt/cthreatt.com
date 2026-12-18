import "./FormField.css";

// type is "text", "date", "number", "url", "textarea", "select" or "checkbox".
// value and onChange come from the form that uses it. options is for a select,
// rows for a textarea, hint is a small gray note, error is a red message under the box.
const FormField = (props) => {
    if (props.type == "checkbox") {
        return (
            <label className="form-field form-check">
                <input type="checkbox" name={props.name} checked={props.value} onChange={props.onChange} />
                {props.label}
            </label>
        );
    }

    return (
        <label className={props.error ? "form-field invalid" : "form-field"}>
            {props.label}
            {props.type == "textarea" ? (
                <textarea
                    name={props.name}
                    rows={props.rows || "6"}
                    value={props.value}
                    onChange={props.onChange}></textarea>
            ) : props.type == "select" ? (
                <select
                    name={props.name}
                    value={props.value}
                    onChange={props.onChange}>
                    <option value="">Choose one</option>
                    {props.options.map((option) => (
                        <option key={option} value={option}>{option}</option>
                    ))}
                </select>
            ) : (
                <input
                    type={props.type}
                    name={props.name}
                    value={props.value}
                    onChange={props.onChange} />
            )}
            {props.hint && <span className="form-field-hint">{props.hint}</span>}
            <span className="form-field-error">{props.error}</span>
        </label>
    );
};

export default FormField;
