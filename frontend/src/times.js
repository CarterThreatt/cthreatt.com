// Times are saved the way people read them ("2:00 PM"), but a time box works in 24 hour time ("14:00").
// These turn one into the other.

// "2:00 PM", "2 pm" or "14:00" -> "14:00"; "" when it can't be read
export const toClock = (text) => {
    const value = String(text || "").trim();
    const twelve = value.match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m?\.?$/i);
    if (twelve) {
        let hour = Number(twelve[1]) % 12;
        if (twelve[3].toLowerCase() == "p") {
            hour += 12;
        }
        return String(hour).padStart(2, "0") + ":" + (twelve[2] || "00");
    }
    const twentyFour = value.match(/^(\d{1,2}):(\d{2})$/);
    if (twentyFour && Number(twentyFour[1]) < 24) {
        return twentyFour[1].padStart(2, "0") + ":" + twentyFour[2];
    }
    return "";
};

// "14:00" -> "2:00 PM"
export const fromClock = (value) => {
    const match = String(value || "").match(/^(\d{1,2}):(\d{2})/);
    if (!match) {
        return String(value || "");
    }
    const hour = Number(match[1]);
    return ((hour % 12) || 12) + ":" + match[2] + (hour < 12 ? " AM" : " PM");
};
