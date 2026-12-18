import "./Split.css";

// Words on one side, a photo or video on the other. On phones the media sits under the words.
//   media    what goes on the other side (a SmartImage, a PhotoPair or a YouTubeCard)
//   flip     puts the media on the left on computers
const Split = (props) => {
    return (
        <div className={"split" + (props.flip ? " split-flip" : "")}>
            <div className="split-text">{props.children}</div>
            <div className="split-media">{props.media}</div>
        </div>
    );
};

export default Split;
