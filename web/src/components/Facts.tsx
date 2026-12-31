import type { Info, Metrics } from '../models';

const percent = (v: number) => `${(v * 100).toFixed(1)}%`;

const ROWS: [label: string, value: (m: Metrics) => string][] = [
  ['First guess is right', (m) => percent(m.top1)],
  ['Right answer in the top five', (m) => percent(m.top5)],
  ['First guess is right after moving drawings 4 pixels', (m) => percent(m.shifted[4])],
  ['Learned parameters', (m) => m.params.toLocaleString('en')],
];

/** Test results of both models, and the list of classes. */
export function Facts({ classes, metrics }: Info) {
  return (
    <section className="facts" aria-labelledby="facts-title">
      <h2 id="facts-title">On 50,000 test drawings</h2>
      <table>
        <thead>
          <tr><th /><th scope="col">MLP</th><th scope="col">CNN</th></tr>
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
      <details>
        <summary>The 50 things they know</summary>
        <p>{classes.join(', ')}</p>
      </details>
    </section>
  );
}
