import type { Catalog } from '@/lib/i18n';

/** What every page shares: the top bar, the footer, dialogs, pack cards and statuses. */
export default {
    // The top bar.
    Home: 'Inicio',
    Packs: 'Packs',
    Catalog: 'Catálogo',
    Guide: 'Guía',
    Overview: 'Resumen',
    Reviews: 'Revisiones',
    Messages: 'Mensajes',
    Creators: 'Creadores',
    Guest: 'Visitante',
    Visitor: 'Sin cuenta',
    Creator: 'Creador',
    Owner: 'Dueño',
    'Switch to light mode': 'Cambiar a modo claro',
    'Switch to dark mode': 'Cambiar a modo oscuro',
    'Show the studio in {language}': 'Ver el estudio en {language}',
    'Sign out': 'Cerrar sesión',

    // The footer.
    'About LUMA': 'Acerca de LUMA',
    'For artists': 'Para artistas',
    'Feedback and bugs': 'Comentarios y errores',
    Privacy: 'Privacidad',

    // Dialogs and statuses.
    Close: 'Cerrar',
    Cancel: 'Cancelar',
    Draft: 'Borrador',
    'In review': 'En revisión',
    Approved: 'Aprobado',
    'Changes requested': 'Cambios pedidos',
    Published: 'Publicado',

    // Packs and sprites in a list.
    'Nothing drawn yet': 'Nada dibujado todavía',
    'by {author}': 'de {author}',
    '{count} sprite': '{count} sprite',
    '{count} sprites': '{count} sprites',
    '{count} frame': '{count} fotograma',
    '{count} frames': '{count} fotogramas',

    // A new pack.
    'New pack': 'Pack nuevo',
    Name: 'Nombre',
    'Autumn island': 'Isla de otoño',
    '2 to 32 letters, numbers, spaces, hyphens or underscores.':
        'De 2 a 32 letras, números, espacios, guiones o guiones bajos.',
    'What is it about? (optional)': '¿De qué se trata? (opcional)',
    'Warm colours and falling leaves': 'Colores cálidos y hojas que caen',
    'Create pack': 'Crear pack',
} satisfies Catalog;
