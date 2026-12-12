import { useState } from 'react';
import BuscadorPlanIa from './BuscadorPlanIa';
import PlanUpload from './PlanUpload';
import PlanesBaseQuickStart from './PlanesBaseQuickStart';

const PESTANIAS = [
    { id: 'ia', label: 'IA' },
    { id: 'excel', label: 'Excel' },
    { id: 'verificados', label: 'Verificados' },
];

/** Contenido del modal "Importar plan": una pestaña por cada forma de cargar el plan. */
const ImportarPlan = ({ carreras, carreraActualId, onImported }) => {
    const [pestania, setPestania] = useState('ia');

    return (
        <>
            <div className="segmented importar-plan__pestanias" role="radiogroup" aria-label="Origen del plan">
                {PESTANIAS.map(({ id, label }) => (
                    <label key={id} className={`segmented__option ${pestania === id ? 'is-active' : ''}`}>
                        <input type="radio" name="origen-plan" value={id} checked={pestania === id} onChange={() => setPestania(id)} />
                        {label}
                    </label>
                ))}
            </div>
            {pestania === 'ia' && <BuscadorPlanIa carreras={carreras} onImported={onImported} />}
            {pestania === 'excel' && (
                <PlanUpload carreras={carreras} carreraActualId={carreraActualId} onImported={onImported} />
            )}
            {pestania === 'verificados' && <PlanesBaseQuickStart carreras={carreras} onImported={onImported} />}
        </>
    );
};

export default ImportarPlan;
