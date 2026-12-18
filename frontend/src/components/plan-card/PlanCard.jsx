import "./PlanCard.css";
import { Link } from "react-router-dom";
import { lines, priceParts } from "../../format";

// One price card (a website build or a care plan). A plan with a badge is highlighted.
const PlanCard = (props) => {
    const plan = props.plan;
    const price = priceParts(plan);
    const items = lines(plan.includes);
    return (
        <article className={"plan-card" + (plan.badge ? " is-featured" : "")}>
            {plan.badge && <span className="plan-badge">{plan.badge}</span>}
            <h3 className="plan-name">{plan.name}</h3>
            <p className="plan-price">
                {price.before && <span className="plan-price-before">{price.before}</span>}
                <span className="plan-price-amount">{price.amount}</span>
                {price.after && <span className="plan-price-after">{price.after}</span>}
            </p>
            {plan.summary && <p className="plan-summary">{plan.summary}</p>}
            {items.length > 0 && (
                <ul className="plan-includes">
                    {items.map((item) => <li key={item}>{item}</li>)}
                </ul>
            )}
            <div className="plan-foot">
                {plan.timeline && <p className="plan-timeline"><span>Timeline</span>{plan.timeline}</p>}
                {props.button !== false && <Link className={"button " + (plan.badge ? "button-solid" : "button-line")} to={"/start?plan=" + encodeURIComponent(plan.name)}>{props.buttonText || "Start with " + plan.name}</Link>}
            </div>
        </article>
    );
};

export default PlanCard;
