import "./Admin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import AdminLogin from "../../components/admin/AdminLogin";
import AdminSection from "../../components/admin/AdminSection";
import UsersAdmin from "../../components/admin/UsersAdmin";
import PhotosAdmin from "../../components/admin/PhotosAdmin";
import AnnouncementsAdmin from "../../components/admin/AnnouncementsAdmin";
import FormsAdmin from "../../components/admin/FormsAdmin";
import SeoAdmin from "../../components/admin/SeoAdmin";
import PagesAdmin from "../../components/admin/PagesAdmin";
import Dashboard from "../../components/admin/Dashboard";
import ActivityAdmin from "../../components/admin/ActivityAdmin";
import RedirectsAdmin from "../../components/admin/RedirectsAdmin";
import LegalAdmin from "../../components/admin/LegalAdmin";
import FormSettingsAdmin from "../../components/admin/FormSettingsAdmin";
import SiteImagesAdmin from "../../components/admin/SiteImagesAdmin";
import ClientsAdmin from "../../components/admin/ClientsAdmin";
import AdminMenu from "../../components/admin/AdminMenu";
import LockedSection from "../../components/admin/LockedSection";
import ChangePassword from "../../components/admin/ChangePassword";
import FirstPassword from "../../components/admin/FirstPassword";
import Dialog from "../../components/dialog/Dialog";
import adminConfig from "../../components/admin/adminConfig";
import { authOptions } from "../../components/admin/auth";

// The sign in token is kept in sessionStorage so a refresh does not sign you out,
// but closing the browser tab does
const savedToken = () => {
    try {
        return sessionStorage.getItem("ct-admin-token") || "";
    } catch (error) {
        return "";
    }
};

const Admin = () => {
    const [token, setToken] = useState(savedToken);
    const [me, setMe] = useState(null);
    const [tab, setTab] = useState("");
    // on phones the menu is a button that opens the list
    const [menuOpen, setMenuOpen] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);
    // the password they just signed in with, for the "choose your password" screen
    const [loginPassword, setLoginPassword] = useState("");

    // after a refresh, ask the server who the token belongs to (and their latest permissions)
    useEffect(() => {
        if (token == "" || me) {
            return;
        }
        const loadMe = async () => {
            try {
                const response = await axios.get(API_URL + "/api/me", authOptions(token));
                setMe(response.data);
            } catch (error) {
                logout();
            }
        };
        loadMe();
    }, [token, me]);

    const login = (newToken, user, password) => {
        setLoginPassword(password || "");
        try {
            sessionStorage.setItem("ct-admin-token", newToken);
        } catch (error) {
            // private browsing can block storage, signing in still works for this visit
        }
        setToken(newToken);
        setMe(user);
    };

    const logout = () => {
        try {
            sessionStorage.removeItem("ct-admin-token");
        } catch (error) {
            // nothing to remove
        }
        setToken("");
        setMe(null);
        setTab("");
        setLoginPassword("");
    };

    // everyone sees every tab. The ones they can't use are locked, and let them ask for access.
    // Super admins get every tab plus Users.
    // the Dashboard comes first and is where everyone starts
    const tabs = me ? [{ key: "dashboard", tab: "Dashboard", group: "", keywords: "home overview" }, ...adminConfig.map((section) => ({ ...section, locked: me.role != "super" && !me.permissions.includes(section.section) }))] : [];
    if (me && me.role == "super") {
        tabs.push({ key: "users", tab: "Users", group: "Admin", keywords: "accounts permissions access invite admins" });
        tabs.push({ key: "activity", tab: "Activity", group: "Admin", keywords: "history log changes who" });
    }
    const locked = tabs.filter((section) => section.locked);
    // start on the first tab they can use
    const current = tabs.find((section) => section.key == tab) || tabs[0];

    const pick = (key) => {
        setTab(key);
        setMenuOpen(false);
    };

    return (
        <main id="admin" className="page">
            <section className="content-section content-section-alt admin-page">
                <div className="inner">
                    {token == "" && <AdminLogin onLogin={login} />}

                    {token != "" && !me && <p className="no-results">Signing you in...</p>}

                    {me && me.must_change && (
                        <FirstPassword
                            name={me.name}
                            token={token}
                            currentPassword={loginPassword}
                            onDone={(user) => {
                                setMe(user);
                                setLoginPassword("");
                            }}
                            onSignOut={logout} />
                    )}

                    {me && !me.must_change && (
                        <>
                            <div className="admin-top">
                                <div>
                                    <p className="eyebrow">Website Admin</p>
                                    <h1>Update the site</h1>
                                    <p className="admin-who">Signed in as <b>{me.name}</b>{me.role == "super" ? " · Super admin" : ""}</p>
                                </div>
                                <div className="admin-account">
                                    <button type="button" onClick={() => setChangingPassword(true)}>Change password</button>
                                    <button type="button" onClick={logout}>Sign out</button>
                                </div>
                            </div>

                            {locked.length == tabs.length - 1 && (
                                <p className="admin-hint">Your account can’t change anything yet. Pick anything in the menu to ask for access.</p>
                            )}
                            {tabs.length > 0 && (
                                <div className="admin-layout">
                                    <AdminMenu tabs={tabs} current={current} onPick={pick} open={menuOpen} setOpen={setMenuOpen} />

                                    <div className="admin-main">
                                    {current.key == "dashboard" && <Dashboard token={token} me={me} onGo={(key) => setTab(key)} />}
                                    {current.locked && <LockedSection key={current.key} section={current} locked={locked} me={me} token={token} onRequested={setMe} />}
                                    {!current.locked && current.key == "users" && <UsersAdmin token={token} me={me} />}
                                    {current.key == "activity" && <ActivityAdmin token={token} />}
                                    {!current.locked && current.key == "photos" && <PhotosAdmin token={token} />}
                                    {!current.locked && current.key == "announcements" && <AnnouncementsAdmin config={current} token={token} />}
                                    {!current.locked && current.key == "forms" && <FormsAdmin token={token} me={me} />}
                                    {!current.locked && current.key == "seo" && <SeoAdmin token={token} />}
                                    {!current.locked && current.key == "pages" && <PagesAdmin token={token} />}
                                    {!current.locked && current.key == "redirects" && <RedirectsAdmin token={token} />}
                                    {!current.locked && current.key == "legal" && <LegalAdmin token={token} />}
                                    {!current.locked && current.key == "form-settings" && <FormSettingsAdmin token={token} />}
                                    {!current.locked && current.key == "site-images" && <SiteImagesAdmin token={token} />}
                                    {!current.locked && current.key == "clients" && <ClientsAdmin token={token} />}
                                    {!current.locked && !["users", "photos", "announcements", "forms", "seo", "pages", "dashboard", "activity", "redirects", "legal", "form-settings", "site-images", "clients"].includes(current.key) && <AdminSection key={current.key} config={current} token={token} />}
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                    {changingPassword && (
                        <Dialog eyebrow="Your Account" title="Change your password" closeDialog={() => setChangingPassword(false)}>
                            <ChangePassword token={token} onClose={() => setChangingPassword(false)} />
                        </Dialog>
                    )}
                </div>
            </section>
        </main>
    );
};

export default Admin;
