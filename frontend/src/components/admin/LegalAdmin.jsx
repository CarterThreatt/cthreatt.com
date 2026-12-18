import PrivacyAdmin from "./PrivacyAdmin";

// The Legal Pages tab. It needs the Legal Pages permission (separate from Page Text, since these are legal documents).
// Right now that's the Legal page (terms, cookies and privacy). A second legal page would be added here,
// with a switch at the top to pick which one you're editing.
const LegalAdmin = (props) => {
    return (
        <div className="legal-admin">
            <PrivacyAdmin token={props.token} />
        </div>
    );
};

export default LegalAdmin;
