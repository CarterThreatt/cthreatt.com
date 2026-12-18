// The admin page sends the signed in person's token with every change.
// The server checks it and turns the request away if it is missing, old, or not allowed.
export const authOptions = (token) => ({ headers: { Authorization: "Bearer " + token } });
