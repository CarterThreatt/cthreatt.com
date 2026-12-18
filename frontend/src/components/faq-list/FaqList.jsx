import "./FaqList.css";
import { useState, useEffect } from "react";
import { loadList } from "../../api";
import { paragraphs } from "../../format";

// The questions from the admin page's Questions tab, each opening to its answer
const FaqList = () => {
    const [faqs, setFaqs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        loadList("/api/faqs", setFaqs, setLoading, setFailed);
    }, []);

    if (loading || failed || faqs.length == 0) {
        return null;
    }

    return (
        <div className="faq-list">
            {faqs.map((faq) => (
                <details key={faq._id} className="faq">
                    <summary>
                        <span>{faq.question}</span>
                        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                    </summary>
                    <div className="faq-answer">
                        {paragraphs(faq.answer).map((text) => <p key={text}>{text}</p>)}
                    </div>
                </details>
            ))}
        </div>
    );
};

export default FaqList;
