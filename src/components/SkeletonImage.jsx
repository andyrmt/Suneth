import { useState } from "react";

function ImageWithSkeleton({ src, alt = "", ...props }) {
    const [done, setDone] = useState(false);

    return (
        <>
            <img
                /* Le navigateur décode l'image hors du fil principal :
                   le défilement ne saccade plus quand une image arrive */
                decoding="async"
                {...props}
                src={src}
                alt={alt}
                onLoad={() => setDone(true)}
                onError={() => setDone(true)}
            />

            {/* Visible tant que l'image n'est pas chargée */}
            {!done && <span className="skeleton" aria-hidden="true" />}
        </>
    );
}

/* key : le skeleton revient quand l'image change */
export default function SkeletonImage(props) {
    return <ImageWithSkeleton key={props.src} {...props} />;
}