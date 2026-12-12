import { useState } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import api, { PLANTILLA_EXCEL_URL } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../utils/apiError';
import Banner from '../ui/Banner';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import ZonaArchivo from '../ui/ZonaArchivo';

const EXTENSIONES = ['.xlsx', '.xls'];

const esExcel = (archivo) => EXTENSIONES.some((ext) => archivo.name.toLowerCase().endsWith(ext));

const PlanUpload = ({ carreras, carreraActualId, onImported }) => {
    const toast = useToast();
    const [modo, setModo] = useState(carreras.length > 0 ? 'existente' : 'nueva');
    const [carreraId, setCarreraId] = useState(String(carreraActualId ?? carreras[0]?.id ?? ''));
    const [nombreNueva, setNombreNueva] = useState('');
    const [archivo, setArchivo] = useState(null);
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
            setError('Elegí el archivo.');
            return;
        }
        if (!nombreCarrera) {
            setError('Indicá la carrera.');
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
        <section className="plan-upload" aria-label="Importar Excel">
            <form className="plan-upload__form" onSubmit={handleSubmit}>
                {carreras.length > 0 && (
                    <fieldset className="segmented-field" aria-label="Carrera">
                        <div className="segmented">
                            <label className={`segmented__option ${modo === 'existente' ? 'is-active' : ''}`}>
                                <input type="radio" name="modo" value="existente" checked={modo === 'existente'} onChange={() => setModo('existente')} />
                                Existente
                            </label>
                            <label className={`segmented__option ${modo === 'nueva' ? 'is-active' : ''}`}>
                                <input type="radio" name="modo" value="nueva" checked={modo === 'nueva'} onChange={() => setModo('nueva')} />
                                Nueva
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
                        label="Carrera"
                        value={nombreNueva}
                        maxLength={255}
                        onChange={(e) => setNombreNueva(e.target.value)}
                        required
                    />
                )}

                <ZonaArchivo
                    accept={EXTENSIONES.join(',')}
                    archivo={archivo}
                    icono={FileSpreadsheet}
                    titulo="Excel"
                    onArchivo={elegirArchivo}
                />

                {error && <Banner tone="error">{error}</Banner>}

                <div className="plan-upload__actions">
                    <a className="btn btn--ghost" href={PLANTILLA_EXCEL_URL} download>
                        <Download size={16} aria-hidden="true" /> Plantilla
                    </a>
                    <Button type="submit" icon={Upload} loading={enviando}>
                        Importar
                    </Button>
                </div>
            </form>
        </section>
    );
};

export default PlanUpload;
