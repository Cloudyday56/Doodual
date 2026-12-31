import type {Info, Metrics} from '../models/load';

const percent = (v: number) => `${(v * 100).toFixed(1)}%`;

const ROWS: [label: string, value: (m: Metrics) => string][] = [
    ['Top guess is right', (m) => percent(m.top1)],
    ['Right answer in the top five', (m) => percent(m.top5)],
    ['Top guess is right when the drawing is off-center*', (m) => percent(m.shifted[4])],
    ['Learned parameters', (m) => m.params.toLocaleString('en')],
];

/** Test results of both models, folded away until asked for. */
export function Facts({metrics}: Pick<Info, 'metrics'>) {
    return (
        <details className="facts">
            <summary>How accurate are they?</summary>
            <table>
                <caption>Model performance on 50,000 drawings they had never seen</caption>
                <thead>
                <tr>
                    <th/>
                    <th scope="col">MLP</th>
                    <th scope="col">CNN</th>
                </tr>
                </thead>
                <tbody>
                {ROWS.map(([label, value]) => (
                    <tr key={label}>
                        <th scope="row">{label}</th>
                        <td>{value(metrics.mlp)}</td>
                        <td>{value(metrics.cnn)}</td>
                    </tr>
                ))}
                </tbody>
            </table>
            <p className="note">* Moved 4 pixels to the right in the 28 × 28 image.</p>
        </details>
    );
}
