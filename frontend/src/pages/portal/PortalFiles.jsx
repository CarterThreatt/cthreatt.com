import axios from "axios";
import { useState, useRef } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../../components/form-result/FormResult";
import { portalOptions, downloadFile, timeText, sizeText } from "./portalApi";

// Files shared both ways: logos, photos, page wording, signed paperwork
const PortalFiles = (props) => {
    const input = useRef(null);
    const [result, setResult] = useState({ type: "", text: "" });
    const [busy, setBusy] = useState(false);

    const upload = async (e) => {
        const files = [...e.target.files];
        e.target.value = "";
        if (files.length == 0) {
            return;
        }
        setBusy(true);
        for (const file of files) {
            setResult({ type: "pending", text: "Uploading " + file.name + "..." });
            const form = new FormData();
            form.append("file", file);
            try {
                await axios.post(API_URL + "/api/portal/files", form, portalOptions());
            } catch (error) {
                setResult({ type: "error", text: serverMessage(error, file.name + " didn’t upload. Files can be up to 25 MB.").replace("The server said no: ", "") });
                setBusy(false);
                await props.onChanged();
                return;
            }
        }
        setResult({ type: "success", text: files.length == 1 ? "Uploaded." : "Uploaded " + files.length + " files." });
        setBusy(false);
        await props.onChanged();
    };

    const download = async (file) => {
        try {
            await downloadFile("/api/portal/files/" + file._id, file.name);
        } catch (error) {
            setResult({ type: "error", text: "That file didn’t download. Please try again." });
        }
    };

    return (
        <div className="portal-card">
            <div className="portal-files-head">
                <div>
                    <p className="portal-label">Files</p>
                    <h2>Shared files</h2>
                    <p className="portal-muted">Logos, photos, wording, anything for your site. Up to 25 MB each.</p>
                </div>
                <button type="button" className="button button-solid" disabled={busy} onClick={() => input.current.click()}>Upload files</button>
                <input ref={input} type="file" multiple hidden onChange={upload} />
            </div>
            <FormResult type={result.type} text={result.text} />
            {props.data.files.length == 0 && <p className="portal-muted">Nothing shared yet.</p>}
            <ul className="portal-files">
                {props.data.files.map((file) => (
                    <li key={file._id}>
                        <button type="button" onClick={() => download(file)}>{file.name}</button>
                        <span>{sizeText(file.size)} · {file.from == "staff" ? "from " : "uploaded by "}{file.by} · {timeText(file.at)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default PortalFiles;
