import type { Catalog } from '@/lib/i18n';
import admin from './admin';
import catalog from './catalog';
import common from './common';
import editor from './editor';
import landing from './landing';
import landscapes from './landscapes';
import pack from './pack';
import server from './server';
import tours from './tours';

/** The studio in Spanish: every English phrase and what is shown in its place, kept by the part of the studio that shows it. */
const spanish: Catalog = {
    ...common,
    ...server,
    ...catalog,
    ...landing,
    ...tours,
    ...admin,
    ...editor,
    ...pack,
    ...landscapes,
};

export default spanish;
