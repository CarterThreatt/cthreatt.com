// The line icons for services (the admin page's Services tab picks one by name)
const paths = {
    Browser: (
        <>
            <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
            <path d="M3 9h18" />
            <path d="M6 6.8h.01M8.5 6.8h.01" strokeLinecap="round" />
            <path d="M7 13h6M7 16h4" strokeLinecap="round" />
        </>
    ),
    Keys: (
        <>
            <circle cx="8" cy="15" r="4" />
            <path d="m11 12 8.5-8.5M16 7l2.5 2.5M13.5 9.5 16 12" strokeLinecap="round" />
        </>
    ),
    Portal: (
        <>
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
            <path d="M17 14v6M14 17h6" strokeLinecap="round" />
        </>
    ),
    Plug: (
        <>
            <path d="M9 3v4M15 3v4" strokeLinecap="round" />
            <path d="M6.5 7h11v3.5a5.5 5.5 0 0 1-11 0z" />
            <path d="M12 16v5" strokeLinecap="round" />
        </>
    ),
    Shield: (
        <>
            <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z" />
            <path d="m8.8 12.2 2.3 2.3 4.2-4.6" strokeLinecap="round" />
        </>
    ),
    Mail: (
        <>
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="m3.8 6.5 8.2 6.3 8.2-6.3" strokeLinecap="round" />
        </>
    )
};

const ServiceIcon = (props) => {
    return (
        <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
            {paths[props.name] || paths.Browser}
        </svg>
    );
};

export default ServiceIcon;
