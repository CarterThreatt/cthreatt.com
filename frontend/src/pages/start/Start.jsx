import "./Start.css";
import "../../components/form-field/FormField.css";
import axios from "axios";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import PageHero from "../../components/page-hero/PageHero";
import FormResult from "../../components/form-result/FormResult";
import Editable from "../../components/editable/Editable";
import site from "../../site";

// the choices (the server's /api/forms/project checks the same ones)
const projectTypes = ["A new website", "A redesign of my current site", "A portal or web app", "Connecting tools I already use", "Help with a site I have", "Just a question"];
const budgets = ["Not sure yet", "Under $2,000", "$2,000 to $5,000", "$5,000 to $10,000", "$10,000 or more"];
const timelines = ["No rush", "In the next 1 to 2 months", "In the next month", "As soon as possible", "By a specific date (I’ll explain)"];

// The Start a Project page. It sends to the inbox through the server
// (where it goes and the confirmation email are set on the admin page's Form Settings tab).
// A link can pick the type, like /start?type=Just%20a%20question, or a plan from the Pricing page, like /start?plan=Organization
const Start = () => {
    const [params] = useSearchParams();
    const pickedType = projectTypes.find((type) => type == params.get("type")) || "";
    const plan = params.get("plan") || "";
    const [values, setValues] = useState({
        name: "", email: "", phone: "", organization: "", topic: pickedType, budget: "", timeline: "", site: "",
        message: plan ? "I’m interested in the " + plan + " plan. " : "",
        website: ""
    });
    const [errors, setErrors] = useState({});
    const [result, setResult] = useState({ type: "", text: "" });
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    const change = (e) => {
        setValues({ ...values, [e.target.name]: e.target.value });
        setErrors({ ...errors, [e.target.name]: "" });
    };

    const submit = async (e) => {
        e.preventDefault();
        const found = {};
        if (values.name.trim().length < 2) {
            found.name = "Please fill in your name.";
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
            found.email = "Please fill in a real email address.";
        }
        if (values.message.trim().length < 10) {
            found.message = "Please tell me a little about the project.";
        }
        setErrors(found);
        if (Object.keys(found).length > 0) {
            setResult({ type: "error", text: "Please fix the fields marked in red." });
            return;
        }
        setSending(true);
        setResult({ type: "pending", text: "Sending..." });
        try {
            await axios.post(API_URL + "/api/forms/project", values);
            setSent(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it didn’t send. Please try again in a moment, or email " + site.email + ".").replace("The server said no: ", "") });
        }
        setSending(false);
    };

    const field = (name, label, input, optional) => (
        <label className={errors[name] ? "form-field invalid" : "form-field"}>
            <span>{label}{optional && <span className="start-optional"> optional</span>}</span>
            {input}
            <span className="form-field-error">{errors[name]}</span>
        </label>
    );

    return (
        <main id="start" className="page">
            <PageHero
                eyebrow={<Editable k="start.eyebrow">Start a project</Editable>}
                title={<Editable k="start.title">Tell me what you’re building</Editable>}
                intro={<Editable k="start.intro">A few questions so I come to our call prepared. I read every one myself and reply within two business days.</Editable>} />

            <section className="content-section content-section-alt start-body">
                <div className="inner start-grid">
                    <div className="start-card">
                        {sent ? (
                            <div className="start-sent">
                                <span className="start-sent-mark" aria-hidden="true">&#10003;</span>
                                <h2>Thanks, {values.name.trim().split(" ")[0]}. It’s on its way.</h2>
                                <p>I’ll reply to <b>{values.email.trim()}</b> within two business days to set up a free 30 minute call. A confirmation email is headed your way now.</p>
                                <p>Before we talk, it helps to gather your logo, a list of the pages you think you need, and links to two or three sites you like.</p>
                            </div>
                        ) : (
                            <form onSubmit={submit} noValidate>
                                <p className="start-section-label">About you</p>
                                <div className="start-row">
                                    {field("name", "Name", <input type="text" name="name" value={values.name} onChange={change} autoComplete="name" />)}
                                    {field("email", "Email", <input type="email" name="email" value={values.email} onChange={change} autoComplete="email" />)}
                                </div>
                                <div className="start-row">
                                    {field("organization", "Business or organization", <input type="text" name="organization" value={values.organization} onChange={change} autoComplete="organization" />, true)}
                                    {field("phone", "Phone", <input type="tel" name="phone" value={values.phone} onChange={change} autoComplete="tel" />, true)}
                                </div>

                                <p className="start-section-label">About the project</p>
                                <div className="start-row">
                                    {field("topic", "What are you looking for?", (
                                        <select name="topic" value={values.topic} onChange={change}>
                                            <option value="">Choose one</option>
                                            {projectTypes.map((type) => <option key={type}>{type}</option>)}
                                        </select>
                                    ), true)}
                                    {field("site", "Your current website", <input type="text" name="site" value={values.site} onChange={change} placeholder="If you have one" autoCapitalize="none" />, true)}
                                </div>
                                <div className="start-row">
                                    {field("budget", "Budget", (
                                        <select name="budget" value={values.budget} onChange={change}>
                                            <option value="">Choose one</option>
                                            {budgets.map((budget) => <option key={budget}>{budget}</option>)}
                                        </select>
                                    ), true)}
                                    {field("timeline", "Timeline", (
                                        <select name="timeline" value={values.timeline} onChange={change}>
                                            <option value="">Choose one</option>
                                            {timelines.map((timeline) => <option key={timeline}>{timeline}</option>)}
                                        </select>
                                    ), true)}
                                </div>
                                {field("message", "Tell me about it", <textarea name="message" rows="7" value={values.message} onChange={change} placeholder="What does your organization do, what should the site do, and what isn’t working today?"></textarea>)}
                                {/* a hidden box only spam bots fill in */}
                                <input className="start-trap" type="text" name="website" value={values.website} onChange={change} tabIndex="-1" autoComplete="off" aria-hidden="true" />
                                <button type="submit" className="button button-solid" disabled={sending}>Send it</button>
                                <FormResult type={result.type} text={result.text} />
                            </form>
                        )}
                    </div>

                    <aside className="start-side">
                        <Editable k="start.next-eyebrow" as="p" className="eyebrow">What happens next</Editable>
                        <ol className="start-next">
                            <li>
                                <b><Editable k="start.next-1-title">I reply within two business days</Editable></b>
                                <Editable k="start.next-1-text" as="span">With a few times for a free 30 minute call.</Editable>
                            </li>
                            <li>
                                <b><Editable k="start.next-2-title">We talk it through</Editable></b>
                                <Editable k="start.next-2-text" as="span">Your goals, your team, and what the site needs to do.</Editable>
                            </li>
                            <li>
                                <b><Editable k="start.next-3-title">You get a written proposal</Editable></b>
                                <Editable k="start.next-3-text" as="span">One fixed price and a timeline, within three business days.</Editable>
                            </li>
                        </ol>
                        <div className="start-direct">
                            <Editable k="start.email-eyebrow" as="p" className="eyebrow">Rather email?</Editable>
                            <a href={"mailto:" + site.email}>{site.email}</a>
                        </div>
                    </aside>
                </div>
            </section>
        </main>
    );
};

export default Start;
