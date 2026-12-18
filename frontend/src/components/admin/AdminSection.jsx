import "./AdminSection.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import { isUpcoming } from "../../dates";
import Dialog from "../dialog/Dialog";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import ItemForm from "./ItemForm";
import { authOptions } from "./auth";

// The list for one collection with Add, Edit and Delete. config comes from adminConfig.js.
// Extra things a config can ask for:
//   yearTabs  - one year at a time, with a "Start a new year" button (copy: true copies the last year in)
//   groups    - lists inside the page (like two kinds of team member), each with its own Add button
//   sortable  - drag rows by the handle to change their order
const AdminSection = (props) => {
    const config = props.config;
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    // "new" when adding, the item when editing, null when the form is closed
    const [editing, setEditing] = useState(null);
    // values a new item starts with, like { group: "student", year: 2027 } from that list's Add button
    const [preset, setPreset] = useState(null);
    // the _id of the item that is asking "are you sure?"
    const [confirmId, setConfirmId] = useState(null);
    const [message, setMessage] = useState({ type: "", text: "" });
    const [showPast, setShowPast] = useState(false);
    // (kept for the shared admin code: a Photos window, unused on this site)
    const [photosFor, setPhotosFor] = useState(null);
    const [year, setYear] = useState(0);
    // years made with "Start a new year" that have nothing saved in them yet
    const [extraYears, setExtraYears] = useState([]);
    const [newYearOpen, setNewYearOpen] = useState(false);
    // the row being dragged, and the row it is over
    const [dragId, setDragId] = useState(null);
    const [overId, setOverId] = useState(null);
    // the groups (like two kinds of team member) that are open. They start closed.
    const [openGroups, setOpenGroups] = useState([]);

    const toggleGroup = (label) => {
        setOpenGroups(openGroups.includes(label) ? openGroups.filter((item) => item != label) : [...openGroups, label]);
    };

    const loadItems = async () => {
        try {
            // the sign in goes along, so lists with hidden items (like Work) send those too
            const response = await axios.get(API_URL + config.path, authOptions(props.token));
            setItems(response.data);
            setFailed(false);
        } catch (error) {
            setFailed(true);
        }
        setLoading(false);
    };

    // load the list again every time a different tab is picked
    useEffect(() => {
        setLoading(true);
        loadItems();
        setMessage({ type: "", text: "" });
        setShowPast(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [config]);

    // ----- years -----
    const years = [...extraYears];
    if (config.yearTabs) {
        items.forEach((item) => {
            if (item.year && !years.includes(item.year)) {
                years.push(item.year);
            }
        });
        years.sort((a, b) => b - a);
    }
    const shownYear = year || years[0] || new Date().getFullYear();
    const inYear = config.yearTabs ? items.filter((item) => item.year == shownYear) : items;

    // the form calls this after the server saved: swap the item in, or add it to the list
    const saved = (item) => {
        const found = items.some((old) => old._id == item._id);
        const updated = found ? items.map((old) => (old._id == item._id ? item : old)) : [...items, item];

        // keep dated lists in date order, and ordered lists in their order
        if (item.date && config.allDates) {
            updated.sort((a, b) => (a.date < b.date ? 1 : -1));
        } else if (item.date) {
            updated.sort((a, b) => (a.date > b.date ? 1 : -1));
        } else if (config.sortable) {
            updated.sort((a, b) => (a.order || 0) - (b.order || 0));
        }

        setItems(updated);
        setEditing(null);
        if (config.yearTabs && item.year) {
            setYear(item.year);
        }
        // open the group the saved item is in, so it can be seen
        if (config.groups) {
            const group = config.groups.find((option) => option.match(item));
            if (group && !openGroups.includes(group.label)) {
                setOpenGroups([...openGroups, group.label]);
            }
        }
        setMessage({ type: "success", text: (found ? "Saved the changes to " : "Added ") + config.title(item) + "." });
    };

    // the Photos window calls this after every upload or removal so the photo count stays right
    const photosChanged = (item) => {
        setItems(items.map((old) => (old._id == item._id ? item : old)));
    };

    const deleteItem = async (item) => {
        try {
            await axios.delete(API_URL + config.path + "/" + item._id, authOptions(props.token));
            setItems(items.filter((old) => old._id != item._id));
            setMessage({ type: "success", text: "Deleted " + config.title(item) + "." });
        } catch (error) {
            setMessage({ type: "error", text: serverMessage(error, "Sorry, it could not be deleted. Please try again.") });
        }
        setConfirmId(null);
    };

    // lists with config.toggle ("active") get a quick On / Off button on each row
    const toggleItem = async (item) => {
        const field = config.toggle;
        try {
            const response = await axios.put(API_URL + config.path + "/" + item._id, { ...item, [field]: !item[field] }, authOptions(props.token));
            setItems(items.map((old) => (old._id == item._id ? response.data : old)));
            setMessage({ type: "success", text: config.title(item) + (response.data[field] ? " is on." : " is off. It stays saved here to turn back on later.") });
        } catch (error) {
            setMessage({ type: "error", text: serverMessage(error, "Sorry, that didn’t save. Please try again.") });
        }
    };

    // "an announcement", "a notice"
    const article = /^[aeiou]/i.test(config.singular || "") ? "an" : "a";

    const startAdding = (values) => {
        setPreset({ ...(config.yearTabs ? { year: shownYear } : {}), ...(props.newPreset || {}), ...(values || {}) });
        setEditing("new");
    };

    const yearMade = async (newYear, copyFrom) => {
        setNewYearOpen(false);
        if (copyFrom) {
            try {
                const response = await axios.post(API_URL + config.path + "/copy", { from: copyFrom, to: newYear }, authOptions(props.token));
                await loadItems();
                setMessage({ type: "success", text: "Copied " + response.data.copied + " from " + copyFrom + " into " + newYear + ". Now remove anyone who isn’t back and add the new ones." });
            } catch (error) {
                setMessage({ type: "error", text: serverMessage(error, "Sorry, the year could not be copied.") });
                return;
            }
        } else {
            setExtraYears([...extraYears, newYear]);
            setMessage({ type: "", text: "" });
        }
        setYear(newYear);
    };

    // ----- drag and drop -----
    // dropping a row puts it where the row under it is, then the new order of that list is saved
    const dropOn = async (list, target) => {
        const dragged = list.find((item) => item._id == dragId);
        setDragId(null);
        setOverId(null);
        if (!dragged || dragged._id == target._id) {
            return;
        }
        // dragging down lands it after the row it's dropped on, dragging up lands it before
        const movingDown = list.indexOf(dragged) < list.indexOf(target);
        const reordered = list.filter((item) => item._id != dragged._id);
        reordered.splice(reordered.indexOf(target) + (movingDown ? 1 : 0), 0, dragged);
        await saveOrder(reordered);
    };

    // the arrow buttons do the same thing, for phones and tablets where dragging doesn't work
    const nudge = async (list, item, direction) => {
        const index = list.indexOf(item);
        const swap = list[index + direction];
        if (!swap) {
            return;
        }
        const reordered = [...list];
        reordered[index] = swap;
        reordered[index + direction] = item;
        await saveOrder(reordered);
    };

    const saveOrder = async (reordered) => {
        const orders = {};
        reordered.forEach((item, index) => {
            orders[item._id] = index + 1;
        });
        // show the new order right away, then save it
        const updated = items.map((item) => (orders[item._id] ? { ...item, order: orders[item._id] } : item));
        updated.sort((a, b) => (a.order || 0) - (b.order || 0));
        setItems(updated);
        try {
            await axios.post(API_URL + config.path + "/reorder", { ids: reordered.map((item) => item._id) }, authOptions(props.token));
            setMessage({ type: "success", text: "The new order is saved." });
        } catch (error) {
            setMessage({ type: "error", text: serverMessage(error, "Sorry, the new order could not be saved. Please try again.") });
            loadItems();
        }
    };

    // dated lists hide past items unless "show past" is checked
    const dated = !config.allDates && inYear.length > 0 && inYear[0].date != null;
    const shown = dated && !showPast ? inYear.filter((item) => isUpcoming(item.date)) : inYear;

    // one list per group (like two kinds of team member), or one list of everything
    const lists = config.groups
        ? config.groups.map((group) => ({ ...group, items: shown.filter(group.match) }))
        : [{ label: "", items: shown }];

    const itemRow = (list, item, index) => (
        <li
            key={item._id}
            className={"admin-item" + (dated && !isUpcoming(item.date) ? " admin-item-past" : "") + (dragId == item._id ? " is-dragging" : "") + (overId == item._id && dragId != item._id ? (list.items.findIndex((row) => row._id == dragId) < index ? " is-over-below" : " is-over") : "")}
            draggable={config.sortable ? true : undefined}
            onDragStart={config.sortable ? () => setDragId(item._id) : undefined}
            onDragOver={config.sortable ? (e) => {
                e.preventDefault();
                setOverId(item._id);
            } : undefined}
            onDragEnd={config.sortable ? () => {
                setDragId(null);
                setOverId(null);
            } : undefined}
            onDrop={config.sortable ? (e) => {
                e.preventDefault();
                dropOn(list.items, item);
            } : undefined}>
            {config.sortable && (
                <div className="admin-handle" title="Drag to change the order" aria-hidden="true">
                    <svg viewBox="0 0 12 18"><circle cx="3" cy="3" r="1.6" /><circle cx="9" cy="3" r="1.6" /><circle cx="3" cy="9" r="1.6" /><circle cx="9" cy="9" r="1.6" /><circle cx="3" cy="15" r="1.6" /><circle cx="9" cy="15" r="1.6" /></svg>
                </div>
            )}
            <div className="admin-item-text">
                <p className="admin-item-title">{config.title(item)}{item.featured && <span className="admin-star">Highlighted</span>}{item.hidden && <span className="admin-star admin-star-quiet">Hidden</span>}</p>
                <p className="admin-item-detail">{config.detail(item)}</p>
            </div>
            {confirmId == item._id ? (
                <div className="admin-item-buttons">
                    <span className="admin-sure">Delete for good?</span>
                    <button type="button" className="admin-btn admin-btn-danger" onClick={() => deleteItem(item)}>Yes, delete</button>
                    <button type="button" className="admin-btn" onClick={() => setConfirmId(null)}>No</button>
                </div>
            ) : (
                <div className="admin-item-buttons">
                    {config.sortable && (
                        <span className="admin-nudge">
                            <button type="button" className="sa-arrow" aria-label="Move up" disabled={index == 0} onClick={() => nudge(list.items, item, -1)}>&#8593;</button>
                            <button type="button" className="sa-arrow" aria-label="Move down" disabled={index == list.items.length - 1} onClick={() => nudge(list.items, item, 1)}>&#8595;</button>
                        </span>
                    )}
                    {config.toggle && (
                        <button type="button" className={item[config.toggle] ? "admin-switch is-on" : "admin-switch"} aria-pressed={item[config.toggle] == true} onClick={() => toggleItem(item)}>
                            <span></span>{item[config.toggle] ? "On" : "Off"}
                        </button>
                    )}
                    {config.photos && <button type="button" className="admin-btn admin-btn-photos" onClick={() => setPhotosFor(item)}>Photos</button>}
                    <button type="button" className="admin-btn" onClick={() => setEditing(item)}>Edit</button>
                    <button type="button" className="admin-btn" onClick={() => setConfirmId(item._id)}>Delete</button>
                </div>
            )}
        </li>
    );

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                {props.embedded ? <p className="admin-hint">{config.intro}</p> : <h2>{config.tab}</h2>}
                <div className="button-row">
                    {config.yearTabs && <button type="button" className="button button-line" onClick={() => setNewYearOpen(true)}>Start a new year</button>}
                    {!config.groups && <button type="button" className="button button-solid" onClick={() => startAdding()}>Add {article} {config.singular}</button>}
                </div>
            </div>

            {config.yearTabs && years.length > 0 && (
                <div className="sa-years">
                    {years.map((item) => (
                        <button type="button" key={item} className={item == shownYear ? "admin-tab active" : "admin-tab"} onClick={() => setYear(item)}>{item}</button>
                    ))}
                </div>
            )}

            {dated && (
                <label className="admin-past">
                    <input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} />
                    Show past {config.singular}s too
                </label>
            )}

            <FormResult type={message.type} text={message.text} />

            {config.sortable && !loading && !failed && <p className="admin-hint">Drag a row by its dots (or use the arrows) to change the order on the website.</p>}

            {loading && <StatusMessage kind="loading" title="Loading..." text="Just a moment." />}
            {failed && <StatusMessage kind="error" title="This list did not load" text="Check your connection and refresh the page to try again." />}

            {!loading && !failed && !config.groups && shown.length == 0 && <p className="no-results">Nothing here yet. Use the button above to add one.</p>}

            {!loading && !failed && lists.map((list) => (
                <div className="admin-group" key={list.label || "all"}>
                    {list.label && (
                        <div className="admin-group-head">
                            <button type="button" className="admin-group-toggle" aria-expanded={openGroups.includes(list.label)} onClick={() => toggleGroup(list.label)}>
                                <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5 7.5 6 4 9.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                <h3>{list.label}<span>{list.items.length}</span></h3>
                            </button>
                            {list.add && <button type="button" className="admin-btn admin-btn-photos" onClick={() => startAdding(list.preset)}>+ {list.add}</button>}
                        </div>
                    )}
                    {(!list.label || openGroups.includes(list.label)) && (
                        <>
                            {list.items.length == 0 && list.label && <p className="admin-group-empty">No one here yet.</p>}
                            <ul className="admin-list">
                                {list.items.map((item, index) => itemRow(list, item, index))}
                            </ul>
                        </>
                    )}
                </div>
            ))}

            {editing && (
                <Dialog
                    eyebrow={config.tab}
                    title={editing == "new" ? "Add " + article + " " + config.singular : "Edit " + config.title(editing)}
                    closeDialog={() => setEditing(null)}>
                    <ItemForm
                        config={config}
                        item={editing == "new" ? null : editing}
                        preset={editing == "new" ? preset : null}
                        token={props.token}
                        onSaved={saved}
                        onCancel={() => setEditing(null)} />
                </Dialog>
            )}

            {/* projects have one picture each, set in their form, so there is no Photos window here */}

            {newYearOpen && (
                <Dialog eyebrow={config.tab} title="Start a new year" closeDialog={() => setNewYearOpen(false)}>
                    <NewYearForm years={years} copy={config.yearTabs.copy} what={config.yearTabs.what} onDone={yearMade} onCancel={() => setNewYearOpen(false)} />
                </Dialog>
            )}
        </section>
    );
};

// picks the new year, and for lists that carry over (like a team), whether to copy an earlier year in
export const NewYearForm = (props) => {
    const newest = props.years[0] || new Date().getFullYear();
    const [newYear, setNewYear] = useState(String(newest + 1));
    const [copyFrom, setCopyFrom] = useState(props.copy && props.years.length > 0 ? String(newest) : "");
    const [error, setError] = useState("");

    const submitForm = (e) => {
        e.preventDefault();
        const number = Number(newYear);
        if (!Number.isInteger(number) || number < 2024 || number > 2100) {
            setError("Type a year, like " + (newest + 1) + ".");
            return;
        }
        if (props.years.includes(number)) {
            setError(number + " already exists. Pick it from the years at the top.");
            return;
        }
        props.onDone(number, copyFrom ? Number(copyFrom) : 0);
    };

    return (
        <form className="item-form" onSubmit={submitForm} noValidate>
            <label className="form-field">
                New year
                <input type="number" value={newYear} onChange={(e) => setNewYear(e.target.value)} />
            </label>
            {props.copy && (
                <label className="form-field">
                    Start with
                    <select value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
                        {props.years.map((item) => <option key={item} value={item}>Everyone from {item} ({props.what})</option>)}
                        <option value="">An empty list</option>
                    </select>
                    <span className="form-field-hint">Copying is the quickest way to start. Then just remove who isn’t back.</span>
                </label>
            )}
            <FormResult type={error ? "error" : ""} text={error} />
            <div className="item-form-actions">
                <button type="submit" className="button button-solid">Start {newYear}</button>
                <button type="button" className="button button-line" onClick={props.onCancel}>Cancel</button>
            </div>
        </form>
    );
};

export default AdminSection;
