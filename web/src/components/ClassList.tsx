interface Props {
    classes: readonly string[];
    current: string | null;
    onPick: (name: string) => void;
}

/** Everything the models know. Clicking one makes it the thing to draw. */
export function ClassList({classes, current, onPick}: Props) {
    return (
        <section className="known" aria-labelledby="known-title">
            <h2 id="known-title">The {classes.length} things they know</h2>
            <p>Pick one and draw it.</p>
            <ul>
                {classes.map((name) => (
                    <li key={name}>
                        <button type="button" aria-pressed={name === current}
                                onClick={() => onPick(name)}>{name}</button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
