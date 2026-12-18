import "./Header.css";
import Logo from "./Logo";
import Nav from "./Nav";

const Header = () => {
    return (
        <header className="header">
            <div className="header-inner">
                <Logo />
                <Nav />
            </div>
        </header>
    );
};

export default Header;
