// Checks a form's values using the fields from adminConfig.js. Returns an object of
// field name -> message. An empty object means everything is good.
const validateItem = (fields, values) => {
    const errors = {};

    fields.forEach((field) => {
        if (field.type == "checkbox" || field.type == "image") {
            return;
        }

        const text = String(values[field.name] == null ? "" : values[field.name]).trim();

        if (text.length == 0) {
            if (field.required) {
                errors[field.name] = field.label + " is required.";
            }
            return;
        }

        if (field.min && text.length < field.min) {
            errors[field.name] = field.label + " needs at least " + field.min + " characters.";
        } else if (field.max && text.length > field.max) {
            errors[field.name] = field.label + " can be at most " + field.max + " characters.";
        } else if (field.type == "date" && !/^\d{4}-\d{2}-\d{2}$/.test(text)) {
            errors[field.name] = "Pick a date.";
        } else if (field.type == "number" && isNaN(Number(text))) {
            errors[field.name] = field.label + " must be a number.";
        } else if (field.url && !text.startsWith("http") && !text.startsWith("/")) {
            errors[field.name] = "The link must start with https://, or with / for a page on this site";
        } else if (field.type == "select" && !field.options.includes(text)) {
            errors[field.name] = "Pick a " + field.label.toLowerCase() + ".";
        }
    });

    return errors;
};

export default validateItem;
