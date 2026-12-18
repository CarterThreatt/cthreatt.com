import Header from "./components/header/Header";
import Footer from "./components/footer/Footer";
import AnnouncementBars from "./components/announcement-bar/AnnouncementBars";
import SeoHead from "./components/seo/SeoHead";
import Redirector from "./components/redirects/Redirector";
import ScrollToTop from "./components/scroll-to-top/ScrollToTop";
import EditBar from "./components/editable/EditBar";
import { ContentContext, cachedContent, cacheContent } from "./components/editable/content";
import { authOptions } from "./components/admin/auth";
import { serverMessage } from "./api";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { API_URL } from "./config";
import { FocusContext } from "./components/smart-image/focus";

const Layout = () => {
    // the photo focus boxes, loaded once for every page (see components/smart-image)
    const [boxes, setBoxes] = useState({});

    useEffect(() => {
        const loadBoxes = async () => {
            try {
                const response = await axios.get(API_URL + "/api/focus");
                const byImage = {};
                response.data.forEach((item) => {
                    byImage[item.image] = { x: item.x, y: item.y, w: item.w, h: item.h, z: item.z || 1 };
                });
                setBoxes(byImage);
            } catch (error) {
                // without them, photos are cropped from the middle like before
            }
        };
        loadBoxes();
    }, []);

    // ----- page text and photos changed with "Edit this page" -----
    const location = useLocation();
    const navigate = useNavigate();
    const [saved, setSaved] = useState(cachedContent);
    const [pending, setPending] = useState({});
    const [editing, setEditing] = useState(false);
    // the signed in admin, when they're allowed to change page text and photos
    const [editor, setEditor] = useState(null);
    const photoInput = useRef(null);
    const [photoKey, setPhotoKey] = useState("");

    useEffect(() => {
        const loadContent = async () => {
            try {
                const response = await axios.get(API_URL + "/api/content");
                setSaved(response.data);
                cacheContent(response.data);
            } catch (error) {
                // the pages show the words written in the code
            }
        };
        loadContent();
    }, []);

    // signing in happens on the admin page, so check again when the page changes
    const adminToken = () => {
        try {
            return sessionStorage.getItem("ct-admin-token") || "";
        } catch (error) {
            return "";
        }
    };
    const token = adminToken();
    useEffect(() => {
        if (!token) {
            setEditor(null);
            return;
        }
        if (editor && editor.token == token) {
            return;
        }
        const loadEditor = async () => {
            try {
                const response = await axios.get(API_URL + "/api/me", authOptions(token));
                const me = response.data;
                const allowed = !me.must_change && (me.role == "super" || me.permissions.includes("pages"));
                setEditor(allowed ? { token: token } : null);
            } catch (error) {
                setEditor(null);
            }
        };
        loadEditor();
    }, [token, editor]);

    // ?edit=1 (the admin page's Page Text tab links here) starts edit mode
    useEffect(() => {
        if (editor && new URLSearchParams(location.search).get("edit") == "1") {
            setEditing(true);
            // take ?edit=1 back off, so a refresh doesn't start editing again
            navigate(location.pathname, { replace: true });
        }
    }, [editor, location.search, location.pathname, navigate]);

    useEffect(() => {
        document.body.classList.toggle("is-editing", editing);
    }, [editing]);

    const change = (key, kind, value) => {
        setPending((old) => ({ ...old, [key]: { kind: kind, value: value } }));
    };

    const stopEditing = () => {
        setPending({});
        setEditing(false);
    };

    const savedChanges = (values) => {
        const updated = { ...saved };
        Object.keys(values).forEach((key) => {
            if (values[key]) {
                updated[key] = values[key];
            } else {
                delete updated[key];
            }
        });
        setSaved(updated);
        cacheContent(updated);
        stopEditing();
    };

    const pickPhoto = (key) => {
        setPhotoKey(key);
        photoInput.current.click();
    };

    const uploadPhoto = async (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) {
            return;
        }
        const formData = new FormData();
        formData.append("image", file);
        try {
            const response = await axios.post(API_URL + "/api/content/upload", formData, authOptions(editor.token));
            change(photoKey, "image", response.data.file);
        } catch (error) {
            window.alert(serverMessage(error, "The photo didn’t upload. Please try again."));
        }
    };

    // "Move or zoom photo" saves where a photo sits, and its zoom, as its focus box right away
    const savePhotoBox = async (image, box) => {
        try {
            const response = await axios.put(API_URL + "/api/focus", { image: image, ...box }, authOptions(editor.token));
            setBox(image, { x: response.data.x, y: response.data.y, w: response.data.w, h: response.data.h, z: response.data.z || 1 });
            return true;
        } catch (error) {
            window.alert(serverMessage(error, "The photo’s position didn’t save. Please try again."));
            return false;
        }
    };

    const onAdminPage = location.pathname.startsWith("/admin");

    // the admin Photos tab calls this after saving, so the site updates right away
    const setBox = (image, box) => {
        const updated = { ...boxes };
        if (box) {
            updated[image] = box;
        } else {
            delete updated[image];
        }
        setBoxes(updated);
    };

    return (
        <FocusContext.Provider value={{ boxes: boxes, setBox: setBox }}>
          <ContentContext.Provider value={{ saved: saved, pending: pending, editing: editing && !onAdminPage, change: change, pickPhoto: pickPhoto, savePhotoBox: savePhotoBox }}>
            <div id="content">
                <ScrollToTop />
                <SeoHead />
                <Redirector />
                <Header />
                <AnnouncementBars />
                <Outlet />
                <Footer />
            </div>
            {editor && !onAdminPage && (
                <>
                    <EditBar token={editor.token} onStart={() => setEditing(true)} onStop={stopEditing} onSaved={savedChanges} />
                    <input ref={photoInput} type="file" accept=".jpg,.jpeg,.png,.gif,.webp,.avif" hidden onChange={uploadPhoto} />
                </>
            )}
          </ContentContext.Provider>
        </FocusContext.Provider>
    );
};

export default Layout;
