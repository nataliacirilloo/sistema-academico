import { useId, useState } from 'react';
import { FileSpreadsheet, Upload } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../utils/apiError';
import Banner from '../ui/Banner';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Input from '../ui/Input';
import Select from '../ui/Select';

const EXTENSIONES = ['.xlsx', '.xls'];
const COLUMNAS = ['Año', 'Cuatrimestre', 'Código', 'Materia', 'Correlativas'];

const esExcel = (archivo) => EXTENSIONES.some((ext) => archivo.name.toLowerCase().endsWith(ext));

function formatearTamano(bytes) {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const PlanUpload = ({ carreras, carreraActualId, primerPlan, onImported }) => {
    const toast = useToast();
    const inputId = useId();
    const [modo, setModo] = useState(carreras.length > 0 ? 'existente' : 'nueva');
    const [carreraId, setCarreraId] = useState(String(carreraActualId ?? carreras[0]?.id ?? ''));
    const [nombreNueva, setNombreNueva] = useState('');
    const [archivo, setArchivo] = useState(null);
    const [arrastrando, setArrastrando] = useState(false);
    const [error, setError] = useState('');
    const [enviando, setEnviando] = useState(false);

    const elegirArchivo = (seleccionado) => {
        setError('');
        if (!seleccionado) return;
        if (!esExcel(seleccionado)) {
            setArchivo(null);
            setError('El archivo debe ser un Excel (.xlsx o .xls).');
            return;
        }
        setArchivo(seleccionado);
    };

    const nombreCarrera = modo === 'nueva'
        ? nombreNueva.trim()
        : carreras.find((c) => String(c.id) === carreraId)?.nombre ?? '';

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!archivo) {
            setError('Elegí el archivo del plan de estudios.');
            return;
        }
        if (!nombreCarrera) {
            setError('Indicá el nombre de la carrera.');
            return;
        }

        const formData = new FormData();
        formData.append('file', archivo);
        formData.append('carrera', nombreCarrera);

        setEnviando(true);
        setError('');
        try {
            const { data } = await api.post('/plan/upload', formData);
            toast.success(
                `${data.carrera}: ${data.materiasCreadas} nuevas, ${data.materiasActualizadas} actualizadas, ${data.materiasEliminadas} eliminadas.`
            );
            onImported(data);
        } catch (err) {
            setError(getErrorMessage(err, 'No se pudo importar el plan.'));
            setEnviando(false);
        }
    };

    return (
        <Card
            className="plan-upload"
            title={primerPlan ? 'Empezá importando tu plan de estudios' : 'Importar plan de estudios'}
            subtitle={primerPlan
                ? 'Subí el Excel de tu carrera y vas a ver tu avance, correlativas y promedios.'
                : 'Si la carrera ya existe se actualiza: se conservan los estados y las notas cargadas.'}
        >
            <form className="plan-upload__form" onSubmit={handleSubmit}>
                {carreras.length > 0 && (
                    <fieldset className="segmented-field">
                        <legend className="field__label">¿A qué carrera corresponde?</legend>
                        <div className="segmented">
                            <label className={`segmented__option ${modo === 'existente' ? 'is-active' : ''}`}>
                                <input type="radio" name="modo" value="existente" checked={modo === 'existente'} onChange={() => setModo('existente')} />
                                Una existente
                            </label>
                            <label className={`segmented__option ${modo === 'nueva' ? 'is-active' : ''}`}>
                                <input type="radio" name="modo" value="nueva" checked={modo === 'nueva'} onChange={() => setModo('nueva')} />
                                Una nueva
                            </label>
                        </div>
                    </fieldset>
                )}

                {modo === 'existente' ? (
                    <Select label="Carrera" value={carreraId} onChange={(e) => setCarreraId(e.target.value)}>
                        {carreras.map((c) => (
                            <option key={c.id} value={c.id}>{c.nombre}</option>
                        ))}
                    </Select>
                ) : (
                    <Input
                        label="Nombre de la carrera"
                        placeholder="Por ejemplo: Ingeniería en Sistemas"
                        value={nombreNueva}
                        maxLength={255}
                        onChange={(e) => setNombreNueva(e.target.value)}
                        required
                    />
                )}

                <label
                    htmlFor={inputId}
                    className={`dropzone ${arrastrando ? 'is-dragging' : ''} ${archivo ? 'has-file' : ''}`}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setArrastrando(true);
                    }}
                    onDragLeave={() => setArrastrando(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setArrastrando(false);
                        elegirArchivo(e.dataTransfer.files?.[0]);
                    }}
                >
                    <input
                        id={inputId}
                        type="file"
                        accept={EXTENSIONES.join(',')}
                        className="visually-hidden"
                        onChange={(e) => elegirArchivo(e.target.files?.[0])}
                    />
                    <span className="dropzone__icon">
                        <FileSpreadsheet size={20} aria-hidden="true" />
                    </span>
                    {archivo ? (
                        <span className="dropzone__text">
                            <strong>{archivo.name}</strong>
                            <span className="text-muted num">{formatearTamano(archivo.size)} · tocá para cambiarlo</span>
                        </span>
                    ) : (
                        <span className="dropzone__text">
                            <strong>Elegí el archivo Excel</strong>
                            <span className="text-muted">o arrastralo acá · .xlsx o .xls</span>
                        </span>
                    )}
                </label>

                <div className="plan-upload__format">
                    <p className="field__label">Formato esperado (primera hoja, con fila de encabezado)</p>
                    <ol className="columnas">
                        {COLUMNAS.map((columna, i) => (
                            <li key={columna}>
                                <span className="columnas__letra num">{String.fromCharCode(65 + i)}</span>
                                {columna}
                            </li>
                        ))}
                    </ol>
                    <p className="field__hint">Correlativas: códigos separados por coma, o “-” si no tiene.</p>
                </div>

                {error && <Banner tone="error">{error}</Banner>}

                <div className="plan-upload__actions">
                    <Button type="submit" icon={Upload} loading={enviando}>
                        {enviando ? 'Importando…' : 'Importar plan'}
                    </Button>
                </div>
            </form>
        </Card>
    );
};

export default PlanUpload;
