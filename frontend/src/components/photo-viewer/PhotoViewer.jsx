import "./PhotoViewer.css";
import { useEffect } from "react";
import { imageUrl } from "../../api";

// The full size photo viewer. index is the photo
// that is open, showPhoto changes it and closeViewer hides the viewer. captions is optional.
const PhotoViewer = (props) => {
    const count = props.photos.length;

    const previous = () => {
        props.showPhoto((props.index - 1 + count) % count);
    };

    const next = () => {
        props.showPhoto((props.index + 1) % count);
    };

    // the arrow keys move between photos and Escape closes it
    useEffect(() => {
        document.onkeydown = (e) => {
            if (e.key == "Escape") {
                props.closeViewer();
            } else if (count < 2) {
                return;
            } else if (e.key == "ArrowLeft") {
                props.showPhoto((props.index - 1 + count) % count);
            } else if (e.key == "ArrowRight") {
                props.showPhoto((props.index + 1) % count);
            }
        };
        document.body.style.overflow = "hidden";

        return () => {
            document.onkeydown = null;
            document.body.style.overflow = "";
        };
    }, [props, count]);

    const clickBackground = (e) => {
        if (e.target == e.currentTarget) {
            props.closeViewer();
        }
    };

    return (
        <div className="photo-viewer" onClick={clickBackground} role="dialog" aria-modal="true" aria-label={props.title}>
            <button type="button" className="photo-viewer-close" aria-label="Close" onClick={props.closeViewer}>&times;</button>
            {count > 1 && <button type="button" className="photo-viewer-arrow prev" aria-label="Previous photo" onClick={previous}>&#8249;</button>}
            <img src={imageUrl(props.photos[props.index])} alt={props.title + ", photo " + (props.index + 1)} onClick={clickBackground} />
            {count > 1 && <button type="button" className="photo-viewer-arrow next" aria-label="Next photo" onClick={next}>&#8250;</button>}
            <p className="photo-viewer-count">
                {props.captions && <span className="photo-viewer-caption">{props.captions[props.index]}</span>}
                {count > 1 && props.index + 1 + " of " + count}
            </p>
        </div>
    );
};

export default PhotoViewer;
