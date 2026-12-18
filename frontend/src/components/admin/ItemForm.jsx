import "./ItemForm.css";
import axios from "axios";
import { useState } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormField from "../form-field/FormField";
import FormResult from "../form-result/FormResult";
import ImageField from "./ImageField";
import validateItem from "./validateItem";
import { emptyValues } from "./adminConfig";
import { authOptions } from "./auth";
import { toClock, fromClock } from "../../times";

// "69 Rolandale Ln." -> "69-rolandale-ln"
const slugify = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

// One form for adding and for editing. When an item is passed in, the form starts with
// its values and sends a PUT. Without one it starts empty (plus any preset values,
// like group: "student") and sends a POST.
// A field with showIf only shows (and is only checked and saved) when showIf(values) is true.
// A "time" field shows a clock picker and saves the time like 2:00 PM.
const ItemForm = (props) => {
    const editing = props.item != null;
    const fields = props.config.fields;
    const shows = (field, values) => !field.showIf || field.showIf(values);

    const startValues = () => {
        const values = emptyValues(fields);
        if (!editing && props.preset) {
            Object.keys(props.preset).forEach((name) => {
                values[name] = props.preset[name];
            });
        }
        if (editing) {
            fields.forEach((field) => {
                const value = props.item[field.name];
                if (field.type == "checkbox") {
                    values[field.name] = value == true;
                } else if (value != null) {
                    values[field.name] = String(value);
                }
            });
        }
        // time boxes work in 24 hour time
        fields.filter((field) => field.type == "time").forEach((field) => {
            values[field.name] = toClock(values[field.name]);
        });
        return values;
    };

    const [values, setValues] = useState(startValues);
    // a new photo picked in the form's photo box, sent when the form is saved
    const [photo, setPhoto] = useState(null);
    const [errors, setErrors] = useState({});
    const [sending, setSending] = useState(false);
    const [resultType, setResultType] = useState("");
    const [resultText, setResultText] = useState("");

    // one function for every box, the box's name says which value to change
    const changeValue = (e) => {
        const value = e.target.type == "checkbox" ? e.target.checked : e.target.value;
        // a new project's web address fills itself in from its name ("Ellis Thomas Properties" -> ellis-thomas-properties)
        // until someone types their own (config.slugFrom names the box it follows)
        const from = props.config.slugFrom;
        if (from && e.target.name == from && !editing && (values.slug || "") == slugify(values[from] || "")) {
            setValues({ ...values, [e.target.name]: value, slug: slugify(value) });
            setErrors({ ...errors, [e.target.name]: "", slug: "" });
            return;
        }
        setValues({ ...values, [e.target.name]: value });
        setErrors({ ...errors, [e.target.name]: "" });
    };

    const submitForm = async (e) => {
        e.preventDefault();

        // check everything on this page first, the server checks again with Joi
        const foundErrors = validateItem(fields.filter((field) => shows(field, values)), values);
        setErrors(foundErrors);

        if (Object.keys(foundErrors).length > 0) {
            setResultType("error");
            setResultText("Please fix the fields marked in red and try again.");
            return;
        }

        setSending(true);
        setResultType("pending");
        setResultText("Saving...");

        // trim the text and turn number boxes back into numbers before sending
        const body = {};
        fields.forEach((field) => {
            const value = values[field.name];
            if (!shows(field, values)) {
                // a box that isn't showing is saved empty
                body[field.name] = field.type == "checkbox" ? false : "";
            } else if (field.type == "time") {
                body[field.name] = fromClock(value);
            } else if (field.type == "checkbox") {
                body[field.name] = value;
            } else if (field.type == "number") {
                // an empty number box is sent empty (not 0), so it stays blank on the site
                body[field.name] = String(value).trim() == "" ? "" : Number(value);
            } else {
                body[field.name] = String(value).trim();
            }
        });

        // the sign in token goes with every change, the server turns the request away without it
        const options = authOptions(props.token);

        // with a new photo, everything is sent as form data so the file can go along.
        // The server saves the file and puts its name in the photo field.
        let sendData = body;
        if (photo) {
            sendData = new FormData();
            Object.keys(body).forEach((name) => {
                // a list (like products) goes as JSON text, the server turns it back into a list
                sendData.append(name, Array.isArray(body[name]) ? JSON.stringify(body[name]) : body[name]);
            });
            sendData.append("image", photo);
            setResultText("Uploading the photo and saving...");
        }

        try {
            const response = editing
                ? await axios.put(API_URL + props.config.path + "/" + props.item._id, sendData, options)
                : await axios.post(API_URL + props.config.path, sendData, options);

            // the page puts the saved item into its list, no refresh needed
            props.onSaved(response.data);
        } catch (error) {
            setResultType("error");
            setResultText(serverMessage(error, "Sorry, it could not be saved. Please try again."));
            setSending(false);
        }
    };

    return (
        <form className="item-form" onSubmit={submitForm} noValidate>
            {fields.filter((field) => shows(field, values)).map((field) => field.type == "image" ? (
                <ImageField
                    key={field.name}
                    label={field.label}
                    hint={field.hint}
                    value={values[field.name]}
                    file={photo}
                    onPick={setPhoto}
                    onRemove={() => {
                        setPhoto(null);
                        setValues({ ...values, [field.name]: "" });
                    }} />
            ) : (
                <FormField
                    key={field.name}
                    label={field.label}
                    name={field.name}
                    type={field.type}
                    rows={field.rows}
                    options={field.options}
                    hint={field.hint}
                    value={values[field.name]}
                    error={errors[field.name]}
                    onChange={changeValue} />
            ))}

            <div className="item-form-actions">
                <button type="submit" className="button button-solid" disabled={sending}>{editing ? "Save Changes" : "Add " + props.config.singular}</button>
                <button type="button" className="button button-line" disabled={sending} onClick={props.onCancel}>Cancel</button>
            </div>
            <FormResult type={resultType} text={resultText} />
        </form>
    );
};

export default ItemForm;
