/** Los planes curados se revisaron a mano; los generados con IA se muestran con un aviso. */
export const esCurado = (plan) => plan.origen !== 'IA';

/** "Universidad … · Plan 2023", omitiendo lo que no se conoce. */
export const datosDelPlan = (plan) => [plan.universidad, plan.plan].filter(Boolean).join(' · ');
