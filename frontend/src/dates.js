// Helpers for the "YYYY-MM-DD" dates the server sends

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const longMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// "2027-01-10" turns into a Date at noon so it never slips to the day before
const toDate = (text) => {
    const parts = text.split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12);
};

export const shortMonth = (text) => months[toDate(text).getMonth()];

export const dayNumber = (text) => toDate(text).getDate();

// "Sunday, January 10"
export const longDate = (text) => {
    const date = toDate(text);
    return days[date.getDay()] + ", " + longMonths[date.getMonth()] + " " + date.getDate();
};

// today as "YYYY-MM-DD", so it can be compared to the server's dates
export const today = () => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
};

// true for today and every day after it, past dates hide themselves
export const isUpcoming = (text) => text >= today();

// "February 8, 2026", like the Legal page's effective date
export const fullDate = (text) => {
    const date = toDate(text);
    return longMonths[date.getMonth()] + " " + date.getDate() + ", " + date.getFullYear();
};
