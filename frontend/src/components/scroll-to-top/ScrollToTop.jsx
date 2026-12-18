import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Going to a new page starts at the top of it instead of where the last page was scrolled to
const ScrollToTop = () => {
    const location = useLocation();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [location.pathname]);

    return null;
};

export default ScrollToTop;
