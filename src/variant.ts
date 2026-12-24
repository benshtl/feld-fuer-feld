/* Variante: 3D-Testversion („Feld für Feld 3D“). Wird beim Bauen festgelegt. */
declare const __FX3D__: boolean;
export const FX3D: boolean = typeof __FX3D__ !== 'undefined' && __FX3D__;
/** Eigener Speicherbereich der Testversion, damit die normale App unberührt bleibt */
export const KEY_SUFFIX = FX3D ? '-3d' : '';
