import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {applyFontChoice, getPrivacyChoices} from './privacyChoices';

applyFontChoice(getPrivacyChoices()?.fonts === true);
createRoot(document.getElementById('root')!).render(<App />);
