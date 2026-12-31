import '@fontsource-variable/fredoka';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {App} from './App';
import {loadCnn, loadInfo, loadMlp} from './models/load';
import './style.css';

// Start every download now, once, rather than when a component mounts.
// The guesses need the class names, so both models wait for them too.
const info = loadInfo();
const mlp = info.then(loadMlp);
const cnn = Promise.all([loadCnn(), info]).then(([predict]) => predict);

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App info={info} mlp={mlp} cnn={cnn}/>
    </StrictMode>,
);
